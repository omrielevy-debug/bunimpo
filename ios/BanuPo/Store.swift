import Foundation
import SwiftUI

/// The address the person searched for, with what the city's data says about it
struct Home: Equatable {
    let label: String
    let lon: Double
    let lat: Double
    let match: Feat?
    let plan: PlanInfo?
    let sig: SigInfo?
    static func == (a: Home, b: Home) -> Bool { a.label == b.label && a.lon == b.lon && a.lat == b.lat }
    var coord: (lon: Double, lat: Double) { (lon, lat) }
}

enum Sheet: Equatable { case building, project(Feat) }

@MainActor
final class Store: ObservableObject {
    @Published private(set) var data: AppData?
    @Published private(set) var index: AddressIndex?
    @Published private(set) var loadError: String?
    @Published var home: Home?
    @Published var sheet: Sheet?
    @Published var suggestions: [Suggestion] = []
    @Published var showingRecent = false
    @Published var message: String?

    private var rowInfo: [Int: [Int]] = [:]

    // MARK: loading (fresh from the web, or the last copy kept on the phone when offline)

    /// the two files fit together (app.json's address rows point into this very addresses.json)
    private(set) var rowsMatch = false

    func load() async {
        loadError = nil
        // downloading, decoding and indexing happen off the main thread, so the app does not freeze
        let (a, f, ix) = await Task.detached(priority: .userInitiated) { () -> (AppData?, AddressFile?, AddressIndex?) in
            async let app: AppData? = Store.fetch("data/app.json")
            async let addr: AddressFile? = Store.fetch("data/addresses.json")
            let (a, f) = await (app, addr)
            return (a, f, f.map { AddressIndex(file: $0) })
        }.value
        if let a { data = a }
        if let ix { index = ix }
        rowsMatch = a != nil && f != nil && a?.addrUpdated != nil && a?.addrUpdated == f?.updated
        rowInfo = rowsMatch ? Dictionary((a?.addr ?? []).map { ($0[0], $0) }, uniquingKeysWith: { x, _ in x }) : [:]
        if a == nil || f == nil { loadError = "לא הצלחתי לטעון את נתוני העירייה. בדקו את החיבור לאינטרנט ונסו שוב." }
    }

    nonisolated private static func fetch<T: Decodable>(_ path: String) async -> T? {
        let cache = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent(path.replacingOccurrences(of: "/", with: "_"))
        let dec = JSONDecoder(); dec.keyDecodingStrategy = .convertFromSnakeCase
        var req = URLRequest(url: Remote.url(path)); req.cachePolicy = .reloadRevalidatingCacheData; req.timeoutInterval = 25
        if let (d, r) = try? await URLSession.shared.data(for: req), (r as? HTTPURLResponse)?.statusCode == 200, let v = try? dec.decode(T.self, from: d) {
            try? d.write(to: cache, options: .atomic)
            return v
        }
        if let d = try? Data(contentsOf: cache) { return try? dec.decode(T.self, from: d) }
        return nil
    }

    /// how fresh the city's data is; a warning after 3 days without an update
    var updatedDate: Date? { data?.updated.flatMap { ISO8601DateFormatter.flexible.date(from: $0) ?? ISO8601DateFormatter().date(from: $0) } }
    var stale: Bool { updatedDate.map { Date().timeIntervalSince($0) > 3 * 86_400 } ?? false }

    // MARK: search

    func typed(_ q: String) {
        let v = q.trimmingCharacters(in: .whitespaces)
        if v.count < 2 { suggestions = v.isEmpty ? recent : []; showingRecent = v.isEmpty && !recent.isEmpty; return }
        showingRecent = false
        suggestions = index?.suggest(v) ?? []
    }

    /// what to do with a finished query (typed and sent, or said aloud)
    @discardableResult
    func submit(_ q: String) -> Bool {
        guard let index else { message = "רשימת הכתובות עוד נטענת…"; return false }
        switch index.resolve(q) {
        case .found(let s): go(s); return true
        case .street(let s): suggestions = []; message = "איזה מספר בית ב\(s.label)?"; return false
        case .alternatives(let alts): suggestions = alts; message = "המספר הזה לא נמצא ברחוב. התכוונתם לאחד מאלה?"; return false
        case .none: suggestions = []; message = "לא מצאתי את הכתובת \"\(q)\" בתל אביב-יפו."; return false
        }
    }

    func go(_ picked: Suggestion) {
        guard let data, let index else { message = "נתוני העירייה עוד נטענים…"; return }
        guard picked.full else { suggestions = []; message = "איזה מספר בית ב\(picked.label)?"; return }
        // a saved search: find the address again in today's list (its row may have moved)
        let s = index.find(label: picked.label, lon: picked.lon, lat: picked.lat) ?? picked
        let info = s.row.flatMap { rowInfo[$0] }
        var m = info.flatMap { $0[1] >= 0 ? data.feats[safe: $0[1]] : nil }
        let p = info.flatMap { $0[2] >= 0 ? data.plans[safe: $0[2]] : nil }
        let g = info.flatMap { $0[3] >= 0 ? data.sigs[safe: $0[3]] : nil }
        if !rowsMatch {
            // the two files are from different days (a few minutes after the daily update): the project within 30 m, as on the website
            let c = (lon: s.lon, lat: s.lat)
            m = data.feats.filter { $0.kind != "plan" }.map { ($0, Geo.dist(c, $0.coord)) }.filter { $0.1 < 30 }.min { $0.1 < $1.1 }?.0
            message = "המידע מתעדכן עכשיו. שלב החתימות ותכנית הפינוי בינוי יופיעו בעוד כמה דקות."
        }
        home = Home(label: s.label, lon: s.lon, lat: s.lat, match: m, plan: p, sig: g)
        suggestions = []
        if rowsMatch { message = nil }
        addRecent(s)
        sheet = .building
    }

    // MARK: last 3 searches, kept on this phone only

    var recent: [Suggestion] {
        guard let d = UserDefaults.standard.data(forKey: "recent"), let r = try? JSONDecoder().decode([Suggestion].self, from: d) else { return [] }
        return r
    }
    private func addRecent(_ s: Suggestion) {
        let r = [s] + recent.filter { $0.id != s.id && $0.label != s.label }
        if let d = try? JSONEncoder().encode(Array(r.prefix(3))) { UserDefaults.standard.set(d, forKey: "recent") }
    }

    // MARK: the map

    /// the project nearest to home in 15–300 m: the distance rings take its colour
    var ringColor: String {
        guard let h = home, let f = data?.feats else { return Pal.neu }
        let near = f.filter { $0.kind != "plan" }.map { ($0, Geo.dist(h.coord, $0.coord)) }.filter { $0.1 >= 15 && $0.1 <= 300 }.min { $0.1 < $1.1 }
        return near.map { Pal.line($0.0.ty) } ?? Pal.neu
    }

    func open(_ f: Feat) {
        if let h = home, f == h.match { sheet = .building } else { sheet = .project(f) }
    }

    func distance(to f: Feat) -> Double? { home.map { Geo.dist($0.coord, f.coord) } }
}

extension Array {
    subscript(safe i: Int) -> Element? { indices.contains(i) ? self[i] : nil }
}

extension ISO8601DateFormatter {
    static let flexible: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f
    }()
}

extension DateFormatter {
    /// 29.12.2026, as dates are written in Israel
    static let he: DateFormatter = {
        let f = DateFormatter(); f.locale = Locale(identifier: "he_IL"); f.dateFormat = "d.M.yyyy"; return f
    }()
}
