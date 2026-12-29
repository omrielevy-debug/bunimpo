import Foundation
import SwiftUI

// MARK: - Where the data lives (the same files the website reads; refreshed every day)

enum Remote {
    static let base = URL(string: "https://omrielevy-debug.github.io/bunimpo/")!   // swiftlint:disable:this force_unwrapping
    static func url(_ path: String) -> URL { base.appendingPathComponent(path) }
}

// MARK: - data/app.json (made by scripts/app-data.mjs with the website's own code)

struct AppData: Decodable {
    let v: Int
    let updated: String?
    /// the addresses.json this file was made from (rows below are positions in it)
    let addrUpdated: String?
    let feats: [Feat]
    let plans: [PlanInfo]
    let sigs: [SigInfo]
    /// [address row, project index or -1, plan index or -1, signature index or -1]
    let addr: [[Int]]
}

struct Feat: Decodable, Identifiable, Equatable {
    let id: String
    let c: [Double]
    let kind: String          // permit, site, proto, plan
    let ty: String            // tama, pinui, neu
    let lv: Int               // 0 request, 1 permit, 2 building
    let kindT: String
    let stage: String
    let stageT: String
    let sub: String?
    let file: String?
    let addr: AddrBlock?
    let shortAddr: String?
    let track: Int?
    let proto: ProtoInfo?
    let est: Estimate?
    let details: [Detail]?
    let last: String?
    let links: [LinkInfo]?

    var coord: (lon: Double, lat: Double) { (c[0], c[1]) }
    static func == (a: Feat, b: Feat) -> Bool { a.id == b.id }
}

struct AddrBlock: Decodable { let head: String; let list: [String] }
struct ProtoInfo: Decodable { let body: String; let date: String?; let doc: String? }
struct Estimate: Decodable { let t: String; let guess: Bool; let hist: String? }
struct Detail: Decodable, Hashable { let t: String; let n: String? }
struct LinkInfo: Decodable, Hashable { let t: String; let u: String }
struct PlanInfo: Decodable { let status: String; let name: String; let docs: String? }

struct SigInfo: Decodable {
    let i: Int
    let top: SigEvidence
    let maya: SigEvidence?
    let mayaIsTop: Bool?
}

struct SigEvidence: Decodable {
    let line: String
    let src: String
    let d: String
    let url: String?
    let pct: Double?
    let req: Double?
}

// MARK: - data/addresses.json: the city's address list

struct AddressFile: Decodable {
    let updated: String?
    let streets: [String]
    let a: [[Mixed]]
}

/// A value in an address row: number, text or empty
enum Mixed: Decodable {
    case num(Double), text(String), none
    init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if c.decodeNil() { self = .none } else if let d = try? c.decode(Double.self) { self = .num(d) } else if let s = try? c.decode(String.self) { self = .text(s) } else { self = .none }
    }
    var double: Double? { if case .num(let d) = self { return d }; return nil }
    var string: String { switch self { case .text(let s): return s; case .num(let d): return d == d.rounded() ? String(Int(d)) : String(d); case .none: return "" } }
}

// MARK: - Colours (the website's palette: turquoise for the app itself, a project by its kind)

extension Color {
    init(hex: String) {
        let v = UInt64(hex.dropFirst(), radix: 16) ?? 0
        self.init(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
    }
}

enum Pal {
    static let teal = "#0E6E73", tama = "#E0A800", tamaD = "#B88700", pinui = "#C2410C", neu = "#A2A8A3"
    static let land = "#E3E6E2", ink = "#16211F", mut = "#5E6A66", bld = "#D0D5CF"
    static func of(_ ty: String) -> String { ty == "pinui" ? pinui : ty == "neu" ? neu : tama }
    static func line(_ ty: String) -> String { ty == "tama" ? tamaD : of(ty) }
    /// a colour toward white: a = 1 is the colour itself
    static func tint(_ hex: String, _ a: Double) -> String {
        let v = UInt64(hex.dropFirst(), radix: 16) ?? 0
        let ch = [(v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff].map { Int((255 - (255 - Double($0)) * a).rounded()) }
        return "#" + ch.map { String(format: "%02X", $0) }.joined()
    }
}

// MARK: - Small helpers shared with the website's wording

enum Geo {
    static func dist(_ a: (lon: Double, lat: Double), _ b: (lon: Double, lat: Double)) -> Double {
        let r = 6_371_000.0, rad = Double.pi / 180
        let dLat = (b.lat - a.lat) * rad, dLng = (b.lon - a.lon) * rad
        let h = sin(dLat / 2) * sin(dLat / 2) + cos(a.lat * rad) * cos(b.lat * rad) * sin(dLng / 2) * sin(dLng / 2)
        return 2 * r * asin(min(1, sqrt(h)))
    }
    /// "140 מ׳" or "1.2 ק״מ" (as on the website)
    static func fmtM(_ m: Double) -> String {
        m < 1000 ? "\(Int((m / 10).rounded()) * 10) מ׳" : String(format: "%.1f ק״מ", m / 1000)
    }
    /// a circle of r metres around c, for the distance rings
    static func circle(_ c: (lon: Double, lat: Double), _ r: Double, n: Int = 72) -> [(Double, Double)] {
        let kx = 6_371_000.0 * cos(c.lat * .pi / 180) * .pi / 180, ky = 6_371_000.0 * .pi / 180
        return (0...n).map { i in
            let t = Double(i) / Double(n) * 2 * .pi
            return (c.lon + r * cos(t) / kx, c.lat + r * sin(t) / ky)
        }
    }
}

enum Words {
    static let stages = ["הוגשה בקשה", "התקבל היתר", "בבנייה", "גמר בנייה", "אכלוס"]
    static let sig = ["התארגנות", "חתימות", "תכנית", "היתר", "בנייה"]
}
