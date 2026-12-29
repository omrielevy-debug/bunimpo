import SwiftUI

@main
struct BanuPoApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

/// The whole screen is the prototype (its own code, inside the app); the iPhone adds voice, sharing and links.
struct ContentView: View {
    @StateObject private var bridge = Bridge()
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        WebView(bridge: bridge)
            .ignoresSafeArea()
            .background(Color(uiColor: Bridge.land).ignoresSafeArea())
            .onChange(of: scenePhase) { _, phase in
                if phase != .active { bridge.voice.stop() }
            }
    }
}
