import Foundation
import WebKit

/// Serves the app's own copy of the website at banupo://app/…
/// The city's data (banupo://app/data/…) comes fresh from the website and is kept for when there is no internet.
final class AppScheme: NSObject, WKURLSchemeHandler {
    static let scheme = "banupo"
    static let start = URL(string: "banupo://app/index.html")!   // swiftlint:disable:this force_unwrapping
    static let site = URL(string: "https://omrielevy-debug.github.io/bunimpo/")!   // swiftlint:disable:this force_unwrapping

    private let root: URL
    private let cacheDir: URL
    private let session: URLSession
    private var stopped = Set<ObjectIdentifier>()   // tasks the page gave up on (main thread only)

    init(root: URL = Bundle.main.bundleURL.appendingPathComponent("Web", isDirectory: true),
         cacheDir: URL = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("site-data", isDirectory: true),
         session: URLSession = .shared) {
        self.root = root
        self.cacheDir = cacheDir
        self.session = session
    }

    // MARK: paths

    /// a file inside the app's copy of the website, or nil when the path points outside it
    static func localFile(root: URL, path: String) -> URL? {
        var p = path.removingPercentEncoding ?? path
        if p.isEmpty || p == "/" { p = "/index.html" }
        let rel = String(p.drop { $0 == "/" })
        guard !rel.isEmpty else { return nil }
        let file = root.appendingPathComponent(rel).standardizedFileURL
        let base = root.standardizedFileURL.path
        return file.path.hasPrefix(base.hasSuffix("/") ? base : base + "/") ? file : nil
    }

    /// the city's data: always read from the website
    static func isData(_ path: String) -> Bool { path.hasPrefix("/data/") && path.count > 6 }

    static func mime(_ ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json", "geojson": return "application/json; charset=utf-8"
        case "woff2": return "font/woff2"
        case "png": return "image/png"
        case "svg": return "image/svg+xml"
        case "txt", "md": return "text/plain; charset=utf-8"
        default: return "application/octet-stream"
        }
    }

    // MARK: WKURLSchemeHandler

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        if Self.isData(url.path) { fetchData(url: url, task: task); return }
        guard let file = Self.localFile(root: root, path: url.path), let data = try? Data(contentsOf: file) else {
            respond(task, url: url, status: 404, data: Data(), mime: "text/plain")
            return
        }
        respond(task, url: url, status: 200, data: data, mime: Self.mime(file.pathExtension))
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        stopped.insert(ObjectIdentifier(task))
    }

    // MARK: data from the website

    private func fetchData(url: URL, task: WKURLSchemeTask) {
        let name = url.lastPathComponent
        let remote = Self.site.appendingPathComponent("data").appendingPathComponent(name)
        let saved = cacheDir.appendingPathComponent(name), tagFile = cacheDir.appendingPathComponent(name + ".etag")
        let hasCopy = FileManager.default.fileExists(atPath: saved.path)
        // with a saved copy: ask only whether it changed, and do not wait long on a weak signal
        var req = URLRequest(url: remote, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: hasCopy ? 6 : 20)
        if hasCopy, let tag = try? String(contentsOf: tagFile, encoding: .utf8) { req.setValue(tag, forHTTPHeaderField: "If-None-Match") }
        session.dataTask(with: req) { [weak self] data, resp, _ in
            let http = resp as? HTTPURLResponse
            DispatchQueue.main.async {
                guard let self else { return }
                if http?.statusCode == 200, let data {
                    try? FileManager.default.createDirectory(at: self.cacheDir, withIntermediateDirectories: true)
                    try? data.write(to: saved, options: .atomic)
                    if let tag = http?.value(forHTTPHeaderField: "ETag") { try? tag.write(to: tagFile, atomically: true, encoding: .utf8) }
                    self.respond(task, url: url, status: 200, data: data, mime: Self.mime(saved.pathExtension))
                } else if let old = try? Data(contentsOf: saved) {
                    // not changed (304), or no internet: the saved copy
                    self.respond(task, url: url, status: 200, data: old, mime: Self.mime(saved.pathExtension))
                } else {
                    self.respond(task, url: url, status: 404, data: Data(), mime: "text/plain")
                }
            }
        }.resume()
    }

    private func respond(_ task: WKURLSchemeTask, url: URL, status: Int, data: Data, mime: String) {
        let id = ObjectIdentifier(task)
        if stopped.remove(id) != nil { return }   // the page no longer wants it
        let headers = ["Content-Type": mime, "Content-Length": "\(data.count)", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store"]
        guard let resp = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers) else { return }
        task.didReceive(resp)
        task.didReceive(data)
        task.didFinish()
    }
}
