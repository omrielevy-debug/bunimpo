import Foundation

/// What was said aloud, made ready for the address search: the same text a person would type.
/// The iPhone's dictation sometimes writes things a typed search does not have (a maqaf, a full stop,
/// invisible direction marks, "ברחוב …", the city's name, or the house number in words).
enum VoiceText {
    static func clean(_ raw: String) -> String {
        var t = raw
        // invisible direction marks
        t = t.replacingOccurrences(of: "[\u{200E}\u{200F}\u{202A}-\u{202E}\u{2066}-\u{2069}]", with: "", options: .regularExpression)
        // maqaf and dashes: "בן־יהודה" is typed "בן יהודה"
        t = t.replacingOccurrences(of: "[\u{05BE}\u{2010}-\u{2015}]", with: " ", options: .regularExpression)
        // punctuation that is not part of a street's name (geresh stays: ז'בוטינסקי)
        t = t.replacingOccurrences(of: "[.,!?;:…]", with: " ", options: .regularExpression)
        t = squeeze(t)
        // "הכתובת שלי היא …"; "אני גר בדיזנגוף 50" → "דיזנגוף 50"
        t = t.replacingOccurrences(of: #"^(הכתובת( שלי| שלנו)?( היא| זה)?)\s+"#, with: "", options: .regularExpression)
        let lives = t.replacingOccurrences(of: #"^(אני גרה?|אנחנו גרים)\s+"#, with: "", options: .regularExpression)
        if lives != t {
            t = lives
            if t.hasPrefix("ב"), t.split(separator: " ").first.map({ $0.count > 2 }) == true { t.removeFirst() }
        }
        t = t.replacingOccurrences(of: #"^ב(רחוב|רח'|שדרות|שד')\s"#, with: "$1 ", options: .regularExpression)
        return withoutCity(numberWords(withoutCity(squeeze(t))))
    }

    /// the city's name after the house number ("דיזנגוף 50 תל אביב"); "דרך יפו" keeps its name
    private static func withoutCity(_ s: String) -> String {
        var w = s.split(separator: " ").map(String.init)
        for city in [["תל", "אביב", "יפו"], ["תל", "אביב"], ["יפו"]] where w.count > city.count {
            var tail = Array(w.suffix(city.count))
            if let f = tail.first, f.count > city[0].count, f.hasPrefix("ב") || f.hasPrefix("ל") { tail[0].removeFirst() }
            guard tail == city else { continue }
            let before = w[w.count - city.count - 1]
            guard before.range(of: #"\d"#, options: .regularExpression) != nil || value(before) != nil else { continue }
            w.removeLast(city.count)
            return w.joined(separator: " ")
        }
        return s
    }

    private static func squeeze(_ s: String) -> String {
        s.replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces)
    }

    // MARK: house number said in words ("דיזנגוף חמישים" → "דיזנגוף 50")

    private static let units: [String: Int] = [
        "אחת": 1, "אחד": 1, "שתיים": 2, "שניים": 2, "שתי": 2, "שני": 2, "שלוש": 3, "שלושה": 3, "ארבע": 4, "ארבעה": 4,
        "חמש": 5, "חמישה": 5, "שש": 6, "שישה": 6, "שבע": 7, "שבעה": 7, "שמונה": 8, "תשע": 9, "תשעה": 9
    ]
    private static let tens: [String: Int] = [
        "עשר": 10, "עשרה": 10, "עשרים": 20, "שלושים": 30, "ארבעים": 40, "חמישים": 50, "שישים": 60, "שבעים": 70, "שמונים": 80, "תשעים": 90
    ]
    private static let hundreds: [String: Int] = ["מאה": 100, "מאתיים": 200, "מאות": 100]

    private static func value(_ w: String) -> (Int, String)? {
        let word = w.hasPrefix("ו") && w.count > 2 && (units[String(w.dropFirst())] != nil || tens[String(w.dropFirst())] != nil || hundreds[String(w.dropFirst())] != nil) ? String(w.dropFirst()) : w
        if let u = units[word] { return (u, "u") }
        if let x = tens[word] { return (x, "t") }
        if let h = hundreds[word] { return (h, word == "מאות" ? "m" : "h") }
        return nil
    }

    /// trailing number words become digits, only when no digits were said and a street name comes first
    static func numberWords(_ s: String) -> String {
        guard s.range(of: #"\d"#, options: .regularExpression) == nil else { return s }
        let words = s.split(separator: " ").map(String.init)
        var start = words.count
        while start > 0, value(words[start - 1]) != nil { start -= 1 }
        guard start > 0, start < words.count else { return s }
        var total = 0, last = 0
        for w in words[start...] {
            guard let (v, kind) = value(w) else { return s }
            switch kind {
            case "m": total += max(last, 1) * 100 - last; last = 0   // "שלוש מאות"
            case "t" where v == 10 && last > 0 && last < 10: total += 10; last = 0   // "שבע עשרה"
            default: total += v; last = kind == "u" ? v : 0
            }
        }
        guard total > 0 else { return s }
        return (words[..<start] + ["\(total)"]).joined(separator: " ")
    }
}
