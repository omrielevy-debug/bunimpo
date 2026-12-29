import SwiftUI

@main
struct BanuPoApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .environment(\.layoutDirection, .rightToLeft)
                .environment(\.locale, Locale(identifier: "he_IL"))
        }
    }
}

struct ContentView: View {
    @StateObject private var store = Store()
    @StateObject private var voice = Voice()
    @State private var query = ""
    @FocusState private var focused: Bool
    @State private var detent: PresentationDetent = .fraction(0.45)
    @AppStorage("voiceAsked") private var voiceAsked = false
    @Environment(\.scenePhase) private var scenePhase

    private let teal = Color(hex: Pal.teal), ink = Color(hex: Pal.ink), mut = Color(hex: Pal.mut)

    var body: some View {
        ZStack(alignment: .top) {
            MapView(store: store).ignoresSafeArea()
            VStack(spacing: 10) {
                logo
                searchBar
                if focused || !store.suggestions.isEmpty || store.message != nil { suggestionList }
                if case .listening = voice.state { listeningBubble }
                if case .speaking = voice.state { listeningBubble }
                if case .denied(let why) = voice.state { note(why) }
                if let e = store.loadError {
                    HStack { Text(e).font(.footnote).foregroundStyle(ink); Spacer(); Button("לנסות שוב") { Task { await store.load() } }.font(.footnote.weight(.bold)).tint(teal) }
                        .padding(12).background(.regularMaterial).clipShape(RoundedRectangle(cornerRadius: 16))
                }
            }
            .padding(.horizontal, 16)
        }
        .sheet(isPresented: Binding(get: { store.sheet != nil }, set: { if !$0 { store.sheet = nil } })) {
            Group {
                switch store.sheet {
                case .building: if let h = store.home { BuildingCard(store: store, home: h) }
                case .project(let f): ProjectCard(store: store, f: f)
                case nil: EmptyView()
                }
            }
            .environment(\.layoutDirection, .rightToLeft)
            .presentationDetents([.fraction(0.2), .fraction(0.45), .large], selection: $detent)
            .presentationBackgroundInteraction(.enabled(upThrough: .fraction(0.45)))
            .presentationBackground(.regularMaterial)
        }
        .onChange(of: scenePhase) { _, p in
            if p != .active { voice.stop() }
            if p == .active, store.loadError != nil { Task { await store.load() } }
        }
        .task {
            await store.load()
            // from the second time on (permissions already given): ask for the address aloud as soon as the app opens
            if voiceAsked, voice.allowed, store.home == nil { listen() }
        }
    }

    private var logo: some View {
        HStack(spacing: 2) {
            Text("BanuPo").font(.system(size: 40, weight: .black)).foregroundStyle(ink)
            Text("?").font(.system(size: 40, weight: .black)).foregroundStyle(teal)
        }
        .environment(\.layoutDirection, .leftToRight)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, 8)
    }

    private var searchBar: some View {
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass").foregroundStyle(mut)
            // search only on the person's own typing (not when the app fills the box itself)
            TextField("כתובת בתל אביב-יפו", text: Binding(get: { query }, set: { query = $0; store.message = nil; store.typed($0) }))
                .focused($focused)
                .submitLabel(.search)
                .onChange(of: focused) { _, f in if f { store.typed(query) } }
                .onSubmit { if store.submit(query) { done() } }
            if !query.isEmpty {
                Button { query = ""; store.typed("") } label: { Image(systemName: "xmark.circle.fill").foregroundStyle(mut) }
                    .accessibilityLabel("ניקוי")
            }
            if voice.available {
                Button { listen() } label: {
                    Image(systemName: isListening ? "waveform" : "mic.fill").foregroundStyle(.white)
                        .frame(width: 36, height: 36).background(teal).clipShape(Circle())
                }
                .accessibilityLabel("חיפוש בקול")
            }
        }
        .padding(.horizontal, 14).padding(.vertical, 8)
        .background(.regularMaterial).clipShape(Capsule())
        .shadow(color: .black.opacity(0.12), radius: 10, y: 4)
    }

    private var isListening: Bool { voice.state == .listening || voice.state == .speaking }

    private var suggestionList: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let m = store.message { Text(m).font(.footnote).foregroundStyle(mut).padding(12) }
            ForEach(store.suggestions) { s in
                Button {
                    if s.full { query = s.label; store.go(s); done() } else { query = s.label + " "; store.typed(query) }
                } label: {
                    HStack {
                        Image(systemName: store.showingRecent ? "clock" : s.full ? "house" : "mappin").foregroundStyle(mut)
                        Text(s.label).foregroundStyle(ink)
                        Spacer()
                        if !s.full { Text("הוסיפו מספר בית").font(.caption).foregroundStyle(mut) }
                    }
                    .padding(.horizontal, 14).padding(.vertical, 11)
                }
                Divider().opacity(s == store.suggestions.last ? 0 : 1)
            }
        }
        .background(.regularMaterial).clipShape(RoundedRectangle(cornerRadius: 18))
    }

    private var listeningBubble: some View {
        HStack {
            Image(systemName: "waveform").foregroundStyle(teal)
            Text(voice.state == .speaking ? "מה הכתובת שלך?" : (voice.heard.isEmpty ? "מקשיבה…" : voice.heard)).foregroundStyle(ink)
            Spacer()
            Button("עצירה") { voice.stop() }.font(.footnote).tint(teal)
        }
        .padding(12).background(.regularMaterial).clipShape(RoundedRectangle(cornerRadius: 16))
    }

    private func note(_ t: String) -> some View {
        Text(t).font(.footnote).foregroundStyle(ink).padding(12).frame(maxWidth: .infinity, alignment: .leading)
            .background(.regularMaterial).clipShape(RoundedRectangle(cornerRadius: 16))
    }

    private func listen() {
        if isListening { voice.stop(); return }
        voiceAsked = true
        focused = false
        voice.ask { text in
            query = text
            if store.submit(text) { done() } else { store.typed(text) }
        }
    }

    private func done() {
        focused = false
        detent = .fraction(0.45)
    }
}
