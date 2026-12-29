import XCTest
@testable import BanuPo

final class AddressTests: XCTestCase {
    private func index() throws -> AddressIndex {
        let json = """
        {"streets":["דיזנגוף","רחוב אחד העם","שדרות רוטשילד"],
         "a":[[0,100,null,34.774,32.078],[0,100,"א",34.7741,32.0781],[0,102,null,34.7742,32.0782],[0,10,null,34.77,32.07],
              [1,51,null,34.775,32.064],[2,37,null,34.776,32.063]]}
        """
        let f = try JSONDecoder().decode(AddressFile.self, from: Data(json.utf8))
        return AddressIndex(file: f)
    }

    func testNormStreet() {
        XCTAssertEqual(AddressIndex.normSt("רחוב אחד העם"), "אחדהעם")
        XCTAssertEqual(AddressIndex.normSt("שד' רוטשילד"), "רוטשילד")
        XCTAssertEqual(AddressIndex.normSt("בן-יהודה"), "בןיהודה")
    }

    func testParse() {
        let p = AddressIndex.parseQ("דיזנגוף 100א")
        XCTAssertEqual(p.st, "דיזנגוף")
        XCTAssertEqual(p.num, "100א")
        XCTAssertNil(AddressIndex.parseQ("דיזנגוף").num)
        XCTAssertEqual(AddressIndex.parseQ("דיזנגוף 100 תל אביב").st, "דיזנגוף")
        XCTAssertEqual(AddressIndex.parseQ("דיזנגוף 100, תל אביב-יפו").num, "100")
        XCTAssertEqual(AddressIndex.parseQ("דרך יפו").st, "דרך יפו")
    }

    func testSuggestAndResolve() throws {
        let ix = try index()
        XCTAssertEqual(ix.suggest("דיזנ 10").first?.label, "דיזנגוף 10")
        XCTAssertEqual(ix.suggest("דיזנגוף 100").map(\.label).prefix(2), ["דיזנגוף 100", "דיזנגוף 100א"])
        XCTAssertEqual(ix.resolve("אחד העם 51"), .found(Suggestion(label: "רחוב אחד העם 51", lon: 34.775, lat: 32.064, full: true, row: 4)))
        if case .alternatives(let a) = ix.resolve("דיזנגוף 98") { XCTAssertEqual(a.first?.label, "דיזנגוף 100") } else { XCTFail("expected nearby numbers") }
        if case .street = ix.resolve("רוטשילד") {} else { XCTFail("expected a street") }
        XCTAssertEqual(ix.resolve("רחוב שלא קיים 5"), .none)
    }
}

final class WordsTests: XCTestCase {
    func testDistance() {
        XCTAssertEqual(Geo.fmtM(143), "140 מ׳")
        XCTAssertEqual(Geo.fmtM(2460), "2.5 ק״מ")
        let d = Geo.dist((34.774, 32.078), (34.775, 32.078))
        XCTAssertEqual(d, 94.3, accuracy: 1)
    }

    func testTint() {
        XCTAssertEqual(Pal.tint("#E0A800", 1), "#E0A800")
        XCTAssertEqual(Pal.tint("#E0A800", 0), "#FFFFFF")
    }

    func testAppDataDecodes() throws {
        let json = """
        {"v":1,"updated":"2026-12-29T03:00:00.000Z","feats":[{"id":"p1","c":[34.77,32.07],"kind":"permit","ty":"tama","lv":0,
          "kind_t":"תמ״א 38 · תוספת קומות וחיזוק","stage":"הוגשה בקשה להיתר","stage_t":"הוגשה בקשה להיתר: להוסיף קומות ולחזק את הבניין (תמ״א 38)",
          "short_addr":"דיזנגוף 100","track":0,"est":{"t":"2029–2031","guess":true},"details":[{"t":"יתווספו 2.5 קומות","n":"חצי קומה היא קומת גג קטנה יותר"}]}],
         "plans":[],"sigs":[{"i":3,"top":{"line":"הוגשה בקשה להיתר.","src":"לפי עיריית תל אביב-יפו","d":"5.2025","url":null}}],"addr":[[0,0,-1,0]]}
        """
        let dec = JSONDecoder(); dec.keyDecodingStrategy = .convertFromSnakeCase
        let a = try dec.decode(AppData.self, from: Data(json.utf8))
        XCTAssertEqual(a.feats.first?.kindT, "תמ״א 38 · תוספת קומות וחיזוק")
        XCTAssertEqual(a.feats.first?.details?.first?.n, "חצי קומה היא קומת גג קטנה יותר")
        XCTAssertEqual(a.sigs.first?.i, 3)
    }
}
