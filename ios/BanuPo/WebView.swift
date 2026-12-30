import Combine
import SafariServices
import SwiftUI
import UIKit
import WebKit

/// The prototype itself, run from inside the app (not from the website).
struct WebView: UIViewRepresentable {
    let bridge: Bridge
    func makeUIView(context: Context) -> WKWebView { bridge.makeWebView() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

/// Between the page and the iPhone: voice, the share sheet, and links that open outside the app.
@MainActor
final class Bridge: NSObject, ObservableObject {
    static let land = UIColor(red: 0xF2 / 255, green: 0xEE / 255, blue: 0xE4 / 255, alpha: 1)

    let voice = Voice()
    private let scheme = AppScheme()
    private weak var web: WKWebView?
    private var subs = Set<AnyCancellable>()
    private var askedOnOpen = false

    func makeWebView() -> WKWebView {
        if let web { return web }
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(scheme, forURLScheme: AppScheme.scheme)
        cfg.userContentController.add(WeakHandler(self), name: "banupo")
        cfg.allowsInlineMediaPlayback = true
        cfg.applicationNameForUserAgent = "BanuPo/0.2 (iPhone; +https://omrielevy-debug.github.io/bunimpo/)"   // the address services ask apps to say who they are
        let w = WKWebView(frame: .zero, configuration: cfg)
        w.navigationDelegate = self
        w.uiDelegate = self
        w.isOpaque = false
        w.backgroundColor = Self.land
        w.scrollView.backgroundColor = Self.land
        w.scrollView.isScrollEnabled = false            // the page itself never scrolls; its cards scroll inside
        w.scrollView.bounces = false
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.scrollView.pinchGestureRecognizer?.isEnabled = false
        w.allowsLinkPreview = false
        w.allowsBackForwardNavigationGestures = false
        #if DEBUG
        w.isInspectable = true                          // Safari on the Mac can look inside while developing
        #endif
        w.load(URLRequest(url: AppScheme.start))
        web = w
        watchVoice()
        return w
    }

    // MARK: voice

    private func watchVoice() {
        voice.$state.removeDuplicates().sink { [weak self] s in
            switch s {
            case .idle: self?.js("banupoVoice.state('idle')")
            case .speaking: self?.js("banupoVoice.state('speaking')")
            case .listening: self?.js("banupoVoice.state('listening')")
            case .denied(let why): self?.js("banupoVoice.state('denied', \(Self.lit(why)))")
            }
        }.store(in: &subs)
        voice.$heard.removeDuplicates().sink { [weak self] t in
            guard let self, self.voice.state == .listening, !t.isEmpty else { return }
            self.js("banupoVoice.partial(\(Self.lit(t)))")
        }.store(in: &subs)
    }

    func listen() {
        if voice.state == .listening || voice.state == .speaking { voice.stop(); return }
        UserDefaults.standard.set(true, forKey: "voiceAsked")
        voice.ask { [weak self] text in
            self?.js("banupoVoice.heard(\(Self.lit(VoiceText.clean(text))))")
        }
    }

    /// from the second time on (permissions already given): the app asks for the address as soon as it opens
    private func askOnOpen() {
        guard !askedOnOpen else { return }
        askedOnOpen = true
        guard UserDefaults.standard.bool(forKey: "voiceAsked"), voice.allowed else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in self?.listen() }
    }

    // MARK: helpers

    private func js(_ code: String) {
        web?.evaluateJavaScript("window.banupoVoice && \(code)", completionHandler: nil)
    }

    /// a Swift string as a JavaScript string
    nonisolated static func lit(_ s: String) -> String {
        guard let d = try? JSONEncoder().encode(s), let t = String(data: d, encoding: .utf8) else { return "''" }
        return t
    }

    private var top: UIViewController? {
        var vc = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows).first { $0.isKeyWindow }?.rootViewController
        while let p = vc?.presentedViewController { vc = p }
        return vc
    }

    func open(_ url: URL) {
        let scheme = url.scheme?.lowercased() ?? ""
        guard ["http", "https", "tel", "mailto"].contains(scheme) else { return }
        let maps = url.host?.hasSuffix("google.com") == true && url.path.hasPrefix("/maps")
        if ["http", "https"].contains(scheme), !maps {
            let sf = SFSafariViewController(url: url)
            sf.preferredControlTintColor = UIColor(red: 0x0E / 255, green: 0x6E / 255, blue: 0x73 / 255, alpha: 1)
            top?.present(sf, animated: true)
        } else {
            UIApplication.shared.open(url)
        }
    }

    private func share(text: String?, url: String?, files: [[String: Any]]) {
        var items: [Any] = files.compactMap { f in
            (f["data"] as? String).flatMap { Data(base64Encoded: $0) }.flatMap { UIImage(data: $0) }
        }
        if let text, !text.isEmpty { items.append(text) } else if let url, let u = URL(string: url) { items.append(u) }
        guard !items.isEmpty, let top else { return }
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = top.view
        top.present(sheet, animated: true)
    }

    fileprivate func received(_ body: Any) {
        guard let m = body as? [String: Any], let type = m["type"] as? String else { return }
        switch type {
        case "voice": listen()
        case "ready": askOnOpen()
        case "open": if let s = m["url"] as? String, let u = URL(string: s) { open(u) }
        case "share": share(text: m["text"] as? String, url: m["url"] as? String, files: m["files"] as? [[String: Any]] ?? [])
        default: break
        }
    }
}

extension Bridge: WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        switch url.scheme?.lowercased() {
        case AppScheme.scheme, "about", "blob", "data": return .allow
        default:
            // the website, the city's archive, a phone number… (only when the page itself asks, never from inside a frame)
            if action.targetFrame?.isMainFrame != false { open(url) }
            return .cancel
        }
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { open(url) }
        return nil
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: AppScheme.start))   // iOS closed the page to free memory: open it again
    }
}

/// so the page's message channel does not keep the bridge alive forever
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var bridge: Bridge?
    init(_ b: Bridge) { bridge = b }
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        let body = message.body
        MainActor.assumeIsolated { bridge?.received(body) }
    }
}
