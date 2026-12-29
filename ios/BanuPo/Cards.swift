import SwiftUI

// The cards, with the wording approved for the website (made by the website's own code in data/app.json).

private let ink = Color(hex: Pal.ink), mut = Color(hex: Pal.mut), teal = Color(hex: Pal.teal)

struct BuildingCard: View {
    @ObservedObject var store: Store
    let home: Home

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(home.label + (home.match?.file.map { " · תיק בניין \($0)" } ?? ""))
                    .font(.subheadline).foregroundStyle(mut)
                if let m = home.match {
                    ProjectBody(store: store, f: m, distance: nil)
                } else {
                    // nothing requested here: a happy home, then the signature stage and sharing
                    VStack(spacing: 8) {
                        Image(systemName: "house").font(.system(size: 40, weight: .light)).foregroundStyle(teal.opacity(0.7))
                        Text("פה גרים בכיף").font(.title2.weight(.heavy)).foregroundStyle(ink)
                        Text("לא נמצאה בקשה לבנייה בבניין הזה בנתוני העירייה ובפרוטוקולים של ועדת התכנון.")
                            .font(.footnote).foregroundStyle(mut).multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                }
                SignatureView(sig: home.sig, color: sigColor)
                ShareLink(item: shareText) { Label("לשתף", systemImage: "square.and.arrow.up") }
                    .buttonStyle(.bordered).tint(teal)
                if home.match != nil {
                    Divider()
                    Row(label: "פינוי בינוי", value: home.plan?.status ?? "לא נמצאה תכנית", sub: home.plan?.name)
                    if let d = home.plan?.docs, let u = URL(string: d) { Link("מסמכי תכנית הפינוי בינוי ↗", destination: u).font(.footnote).tint(teal) }
                }
            }
            .padding(20)
        }
    }

    private var sigColor: String {
        if let m = home.match { return Pal.of(m.ty == "neu" ? "tama" : m.ty) }
        return home.plan != nil ? Pal.pinui : Pal.tama
    }

    private var shareText: String {
        var t = "\(home.label)\n"
        if let m = home.match { t += "\(m.kindT) · \(m.stageT)" } else { t += "פה גרים בכיף: לא נמצאה בקשה לבנייה בבניין בנתוני העירייה" }
        return t + "\n\nBanuPo? · \(Remote.base.absoluteString)"
    }
}

struct ProjectCard: View {
    @ObservedObject var store: Store
    let f: Feat
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(f.kindT).font(.caption.weight(.bold)).padding(.horizontal, 10).padding(.vertical, 4)
                    .background(Color(hex: Pal.of(f.ty))).foregroundStyle(f.ty == "tama" ? Color(hex: "#3D2E00") : .white)
                    .clipShape(Capsule())
                ProjectBody(store: store, f: f, distance: store.distance(to: f))
            }
            .padding(20)
        }
    }
}

/// what a project is and where it stands
struct ProjectBody: View {
    @ObservedObject var store: Store
    let f: Feat
    let distance: Double?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if distance == nil { Text(f.kindT).font(.subheadline.weight(.bold)).foregroundStyle(ink) }
            if let s = f.sub { Text(s).font(.footnote).foregroundStyle(mut) }
            Text(f.stageT + (distance.map { " · \(Geo.fmtM($0)) מהבית" } ?? "")).font(.body).foregroundStyle(ink)
            if let a = f.addr {
                Text(a.head).font(.footnote).foregroundStyle(mut)
                VStack(alignment: .leading, spacing: 2) { ForEach(Array(a.list.enumerated()), id: \.offset) { Text("• " + $0.element).font(.footnote) } }
            } else if distance != nil, let a = f.shortAddr, !a.isEmpty {
                Text(a).font(.footnote).foregroundStyle(mut)
            }
            if let t = f.track { Tracker(steps: Words.stages, at: t, colors: Array(repeating: Pal.of(f.ty), count: 5)) }
            if let p = f.proto {
                Text("לפי פרוטוקול \(p.body)\(p.date.flatMap(dateText).map { " מ־\($0)" } ?? ""). הבקשה עוד לא מופיעה במפת ההיתרים של העירייה.")
                    .font(.footnote).foregroundStyle(mut)
                if let d = p.doc, let u = URL(string: d) { Link("לפרוטוקול ↗", destination: u).font(.footnote).tint(teal) }
            }
            if let e = f.est {
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text("צפי לאכלוס: \(e.t)").font(.subheadline.weight(.bold))
                        if e.guess { Text("הערכה").font(.caption2.weight(.bold)).padding(.horizontal, 6).padding(.vertical, 2).background(Color(hex: "#F2C46D")).clipShape(Capsule()) }
                    }
                    if let h = e.hist { Text(h).font(.caption).foregroundStyle(mut) }
                }
                .padding(12).frame(maxWidth: .infinity, alignment: .leading).background(Color.white.opacity(0.6)).clipShape(RoundedRectangle(cornerRadius: 12))
            }
            if let d = f.details, !d.isEmpty {
                VStack(alignment: .leading, spacing: 4) {
                    Text("מה ביקשו").font(.subheadline.weight(.bold))
                    ForEach(Array(d.enumerated()), id: \.offset) { _, x in
                        VStack(alignment: .leading, spacing: 1) {
                            Text("• " + x.t).font(.footnote)
                            if let n = x.n { Text(n).font(.caption2).foregroundStyle(mut).padding(.leading, 12) }
                        }
                    }
                }
                .padding(12).frame(maxWidth: .infinity, alignment: .leading).background(Color.white.opacity(0.6)).clipShape(RoundedRectangle(cornerRadius: 12))
            }
            if f.kind != "proto" { SourceLine(store: store, last: f.last) }
            ForEach(f.links ?? [], id: \.self) { l in if let u = URL(string: l.u) { Link(l.t + " ↗", destination: u).font(.footnote).tint(teal) } }
        }
    }

    private func dateText(_ s: String) -> String? {
        (ISO8601DateFormatter.flexible.date(from: s) ?? ISO8601DateFormatter().date(from: s)).map { DateFormatter.he.string(from: $0) } ?? String(s.prefix(10))
    }
}

/// where the facts come from and how fresh they are
struct SourceLine: View {
    @ObservedObject var store: Store
    let last: String?
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(["לפי עיריית תל אביב-יפו", last.flatMap(day).map { "שינוי אחרון בתיק: \($0)" }, store.updatedDate.map { "נבדק: \(DateFormatter.he.string(from: $0))" }].compactMap { $0 }.joined(separator: " · "))
                .font(.caption).foregroundStyle(mut)
            if store.stale, let u = store.updatedDate {
                Text("שימו לב: נתוני העירייה לא התעדכנו מאז \(DateFormatter.he.string(from: u)). ייתכן שחלק מהמידע לא עדכני.")
                    .font(.caption.weight(.semibold)).foregroundStyle(Color(hex: "#A33"))
            }
        }
    }
    private func day(_ s: String) -> String? {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
        return f.date(from: String(s.prefix(10))).map { DateFormatter.he.string(from: $0) }
    }
}

/// steps with the done ones coloured
struct Tracker: View {
    let steps: [String]
    let at: Int
    let colors: [String]
    var body: some View {
        HStack(alignment: .top, spacing: 4) {
            ForEach(steps.indices, id: \.self) { k in
                VStack(spacing: 4) {
                    Capsule().fill(k <= at ? Color(hex: colors[k]) : Color.black.opacity(0.08)).frame(height: 6)
                    Text(steps[k]).font(.system(size: 10, weight: k == at ? .bold : .regular)).foregroundStyle(k <= at ? ink : mut)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
            }
        }
    }
}

/// the building's signature stage: shades of the project's colour, weak to strong
struct SignatureView: View {
    let sig: SigInfo?
    let color: String
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("שלב חתימות").font(.subheadline.weight(.bold))
            Tracker(steps: Words.sig, at: sig?.i ?? -1, colors: (0..<5).map { Pal.tint(color, 0.3 + 0.7 * Double($0) / 4) })
            if let s = sig {
                Text(s.top.line).font(.footnote)
                evidence(s.top)
                if let m = s.maya ?? (s.mayaIsTop == true ? s.top : nil), let pct = m.pct, let req = m.req {
                    GeometryReader { g in
                        // fills from the right, like the website (leading = right in Hebrew)
                        ZStack(alignment: .leading) {
                            Capsule().fill(Color.black.opacity(0.08))
                            Capsule().fill(Color(hex: color)).frame(width: g.size.width * min(1, pct / 100))
                            Rectangle().fill(ink).frame(width: 2).padding(.leading, g.size.width * req / 100)
                        }
                    }
                    .frame(height: 8)
                    HStack { Text("\(Int(pct))% חתמו"); Spacer(); Text("הרוב הנדרש: \(Int(req))%") }.font(.caption)
                    if s.maya != nil { evidence(m) }
                }
            } else {
                Text("אין מידע רשמי על חתימות בבניין הזה.").font(.footnote).foregroundStyle(mut)
            }
        }
    }
    @ViewBuilder private func evidence(_ e: SigEvidence) -> some View {
        HStack(spacing: 4) {
            Text(e.src + (e.d.isEmpty ? "" : " · \(e.d)")).font(.caption).foregroundStyle(mut)
            if let s = e.url, let u = URL(string: s) { Link("למקור ↗", destination: u).font(.caption).tint(teal) }
        }
    }
}

struct Row: View {
    let label: String
    let value: String
    var sub: String?
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack { Text(label).foregroundStyle(mut); Spacer(); Text(value).fontWeight(.semibold) }.font(.subheadline)
            if let sub, !sub.isEmpty { Text(sub).font(.caption).foregroundStyle(mut) }
        }
    }
}
