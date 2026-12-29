import AVFoundation
import Foundation
import Speech

/// Address search by voice: the app asks "מה הכתובת שלך?" aloud, listens, and hands back what was said.
/// Uses the iPhone's own speech recognition (Apple); nothing is kept.
@MainActor
final class Voice: NSObject, ObservableObject {
    enum State: Equatable { case idle, speaking, listening, denied(String) }

    @Published private(set) var state: State = .idle
    @Published private(set) var heard = ""

    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "he-IL"))
    private let synth = AVSpeechSynthesizer()
    private let engine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var silence: Timer?
    private var onDone: ((String) -> Void)?

    override init() {
        super.init()
        synth.delegate = self
        NotificationCenter.default.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
    }

    /// both permissions were already given (so the app may ask and listen as soon as it opens)
    var allowed: Bool {
        SFSpeechRecognizer.authorizationStatus() == .authorized && AVAudioApplication.shared.recordPermission == .granted
    }
    var available: Bool { recognizer?.isAvailable ?? false }

    /// ask the question aloud, then listen; `done` gets the text that was said
    func ask(_ done: @escaping (String) -> Void) {
        onDone = done
        state = .idle   // so a second refusal is shown again
        Task {
            guard await requestPermissions() else { return }
            stop()
            heard = ""
            do {
                let s = AVAudioSession.sharedInstance()
                try s.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .duckOthers])
                try s.setActive(true, options: .notifyOthersOnDeactivation)
            } catch { state = .idle; return }
            let u = AVSpeechUtterance(string: "מה הכתובת שלך?")
            u.voice = AVSpeechSynthesisVoice(language: "he-IL")
            u.rate = AVSpeechUtteranceDefaultSpeechRate
            state = .speaking
            synth.speak(u)
        }
    }

    private func requestPermissions() async -> Bool {
        let speech = await withCheckedContinuation { c in SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0) } }
        guard speech == .authorized else { state = .denied("כדי לחפש בקול צריך לאשר זיהוי דיבור בהגדרות של האייפון."); return false }
        let mic = await AVAudioApplication.requestRecordPermission()
        guard mic else { state = .denied("כדי לחפש בקול צריך לאשר גישה למיקרופון בהגדרות של האייפון."); return false }
        return true
    }

    private func listen() {
        guard let recognizer, recognizer.isAvailable else { stop(); return }
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        req.contextualStrings = ["תל אביב", "רחוב", "שדרות"]
        request = req
        let input = engine.inputNode
        let fmt = input.outputFormat(forBus: 0)
        guard fmt.channelCount > 0, fmt.sampleRate > 0 else { stop(); return }   // no microphone input (e.g. during a call)
        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: fmt) { [weak req] buf, _ in req?.append(buf) }
        engine.prepare()
        do { try engine.start() } catch { stop(); return }
        state = .listening
        armSilence(after: 6)   // nothing said at all: stop after a few seconds
        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            Task { @MainActor in
                guard let self else { return }
                if let result {
                    self.heard = result.bestTranscription.formattedString
                    if result.isFinal { self.finish(); return }
                    self.armSilence(after: 1.4)   // a short pause after speaking = done
                }
                if error != nil { self.finish() }
            }
        }
    }

    private func armSilence(after s: TimeInterval) {
        silence?.invalidate()
        let t = Timer(timeInterval: s, repeats: false) { [weak self] _ in Task { @MainActor in self?.finish() } }
        RunLoop.main.add(t, forMode: .common)   // keeps counting while the map is being dragged
        silence = t
    }

    private func finish() {
        guard state == .listening else { return }
        let text = heard.trimmingCharacters(in: .whitespacesAndNewlines)
        stop()
        if !text.isEmpty { onDone?(text) }
    }

    func stop() {
        silence?.invalidate(); silence = nil
        if engine.isRunning { engine.stop(); engine.inputNode.removeTap(onBus: 0) }
        request?.endAudio(); request = nil
        task?.cancel(); task = nil
        if synth.isSpeaking { synth.stopSpeaking(at: .immediate) }
        state = .idle
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}

extension Voice {
    /// a call or another app took the audio: stop listening
    @objc nonisolated func interrupted(_ n: Notification) { Task { @MainActor in self.stop() } }
}

extension Voice: AVSpeechSynthesizerDelegate {
    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor in if self.state == .speaking { self.listen() } }
    }
}
