import SwiftUI
import WebKit

@main struct Studio: App {
    var body: some Scene {
        WindowGroup("Infinite Canvas") {
            Artboard().ignoresSafeArea()
            #if os(macOS)
                .frame(minWidth: 760, minHeight: 540)
            #endif
        }
    }
}

private func browser() -> WKWebView {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .default()
    let web = WKWebView(frame: .zero, configuration: config)
    #if os(iOS)
    web.scrollView.bounces = false
    web.scrollView.contentInsetAdjustmentBehavior = .never
    #endif
    if let url = Bundle.main.url(forResource: "index", withExtension: "html") {
        web.loadFileURL(url, allowingReadAccessTo: url)
    }
    return web
}
#if os(macOS)
struct Artboard: NSViewRepresentable {
    func makeNSView(context: Context) -> WKWebView { browser() }
    func updateNSView(_ view: WKWebView, context: Context) {}
}
#else
struct Artboard: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView { browser() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
#endif
