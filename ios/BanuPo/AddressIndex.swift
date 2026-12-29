import Foundation

/// One address the person can pick
struct Suggestion: Identifiable, Hashable, Codable {
    var id: String { label }
    let label: String
    let lon: Double
    let lat: Double
    /// true for a full address (street and number); false for a street only
    let full: Bool
    /// row in addresses.json, to find the address's project, plan and signature stage
    let row: Int?
}

/// The city's address list, searched on the phone: instant suggestions in Hebrew, no outside service.
/// Same rules as the website (normSt, parseQ, streetsFor, localSuggest, localResolve in app.js).
final class AddressIndex {
    struct Row { let num: Int; let letter: String; let lon: Double; let lat: Double; let index: Int }
    struct Street { let name: String; let key: String; var rows: [Row] }

    private(set) var streets: [Street] = []

    init(file: AddressFile) {
        var s = file.streets.map { Street(name: $0, key: AddressIndex.normSt($0), rows: []) }
        for (i, r) in file.a.enumerated() {
            guard r.count >= 5, let si = r[0].double, let num = r[1].double, let lon = r[3].double, let lat = r[4].double else { continue }
            let k = Int(si)
            guard s.indices.contains(k) else { continue }
            s[k].rows.append(Row(num: Int(num), letter: r[2].string, lon: lon, lat: lat, index: i))
        }
        for i in s.indices { s[i].rows.sort { $0.num != $1.num ? $0.num < $1.num : $0.letter < $1.letter } }
        streets = s.filter { !$0.rows.isEmpty }
    }

    /// street names compared loosely: no quotes, geresh, "רחוב", spaces or dashes
    static func normSt(_ t: String) -> String {
        var s = t.trimmingCharacters(in: .whitespaces)
        for p in ["רחוב ", "רח' ", "רח׳ ", "רח ", "שדרות ", "שד' ", "שד׳ "] where s.hasPrefix(p) {
            s = String(s.dropFirst(p.count)); break
        }
        let drop = Set("\"'׳״-. ")
        return String(s.filter { !drop.contains($0) && !$0.isWhitespace })
    }

    /// "דיזנגוף 100א" → street "דיזנגוף", number "100א"
    static func parseQ(_ q: String) -> (st: String, num: String?) {
        guard let r = q.range(of: #"\d+[א-ת]?"#, options: .regularExpression) else {
            return (q.replacingOccurrences(of: ",", with: " ").trimmingCharacters(in: .whitespaces), nil)
        }
        let num = String(q[r])
        var st = q; st.removeSubrange(r)
        return (st.replacingOccurrences(of: ",", with: " ").trimmingCharacters(in: .whitespaces), num)
    }

    func streetsFor(_ st: String) -> [Street] {
        let want = AddressIndex.normSt(st)
        guard !want.isEmpty else { return [] }
        return streets.filter { $0.key.hasPrefix(want) } + streets.filter { !$0.key.hasPrefix(want) && $0.key.contains(want) }
    }

    private func item(_ s: Street, _ r: Row) -> Suggestion {
        Suggestion(label: "\(s.name) \(r.num)\(r.letter)", lon: r.lon, lat: r.lat, full: true, row: r.index)
    }

    func suggest(_ q: String, max: Int = 5) -> [Suggestion] {
        let (st, num) = AddressIndex.parseQ(q)
        let sts = streetsFor(st)
        guard !sts.isEmpty else { return [] }
        guard let num else {
            return sts.prefix(max).compactMap { s in s.rows.first.map { Suggestion(label: s.name, lon: $0.lon, lat: $0.lat, full: false, row: nil) } }
        }
        let n = String(Int(num.prefix { $0.isNumber }) ?? 0), letter = String(num.drop { $0.isNumber })
        var out: [(Street, Row, Int)] = []
        for s in sts { for r in s.rows where String(r.num).hasPrefix(n) && (letter.isEmpty || r.letter == letter) { out.append((s, r, String(r.num) == n ? 0 : 1)) } }
        return out.sorted { ($0.2, $0.1.num, $0.1.letter, $0.0.name) < ($1.2, $1.1.num, $1.1.letter, $1.0.name) }.prefix(max).map { item($0.0, $0.1) }
    }

    enum Resolved: Equatable { case found(Suggestion), street(Suggestion), alternatives([Suggestion]), none }

    func resolve(_ q: String) -> Resolved {
        let (st, num) = AddressIndex.parseQ(q)
        let sts = streetsFor(st)
        guard let s = sts.first(where: { $0.key == AddressIndex.normSt(st) }) ?? sts.first, let first = s.rows.first else { return .none }
        guard let num else { return .street(Suggestion(label: s.name, lon: first.lon, lat: first.lat, full: false, row: nil)) }
        let n = Int(num.prefix { $0.isNumber }) ?? 0, letter = String(num.drop { $0.isNumber })
        if let hit = s.rows.first(where: { $0.num == n && $0.letter == letter }) ?? (letter.isEmpty ? s.rows.first(where: { $0.num == n }) : nil) {
            return .found(item(s, hit))
        }
        // that number is not on the street: offer the nearest numbers that are
        return .alternatives(s.rows.sorted { (abs($0.num - n), $0.num, $0.letter) < (abs($1.num - n), $1.num, $1.letter) }.prefix(5).map { item(s, $0) })
    }
}
