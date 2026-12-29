@testable import BanuPo
import XCTest

final class BanuPoTests: XCTestCase {

    // MARK: what was said → what is searched

    func testVoiceTextCleansDictation() {
        XCTAssertEqual(VoiceText.clean("דיזנגוף 50."), "דיזנגוף 50")
        XCTAssertEqual(VoiceText.clean("בן\u{05BE}יהודה 12"), "בן יהודה 12")
        XCTAssertEqual(VoiceText.clean("\u{200F}אבן גבירול 30\u{200F}"), "אבן גבירול 30")
        XCTAssertEqual(VoiceText.clean("ברחוב דיזנגוף 50 בתל אביב"), "רחוב דיזנגוף 50")
        XCTAssertEqual(VoiceText.clean("שלמה המלך 5 תל אביב יפו"), "שלמה המלך 5")
        XCTAssertEqual(VoiceText.clean("הכתובת שלי היא שינקין 8"), "שינקין 8")
        XCTAssertEqual(VoiceText.clean("קינג ג'ורג' 20"), "קינג ג'ורג' 20")
        XCTAssertEqual(VoiceText.clean("  ארלוזורוב ,  17 "), "ארלוזורוב 17")
        XCTAssertEqual(VoiceText.clean("אני גר בדיזנגוף 50"), "דיזנגוף 50")
        XCTAssertEqual(VoiceText.clean("אני גרה בבלפור 5"), "בלפור 5")
        XCTAssertEqual(VoiceText.clean("בלפור 5"), "בלפור 5")
        XCTAssertEqual(VoiceText.clean("דרך יפו 30 ביפו"), "דרך יפו 30")
        XCTAssertEqual(VoiceText.clean("דרך יפו"), "דרך יפו")
        XCTAssertEqual(VoiceText.clean("דיזנגוף חמישים תל אביב"), "דיזנגוף 50")
    }

    func testVoiceTextNumberWords() {
        XCTAssertEqual(VoiceText.clean("דיזנגוף חמישים"), "דיזנגוף 50")
        XCTAssertEqual(VoiceText.clean("אלנבי מאה עשרים ושלוש"), "אלנבי 123")
        XCTAssertEqual(VoiceText.clean("הרצל שבע עשרה"), "הרצל 17")
        XCTAssertEqual(VoiceText.clean("יפת שלוש מאות"), "יפת 300")
        XCTAssertEqual(VoiceText.clean("מאה שערים"), "מאה שערים")      // a street's name, not a number
        XCTAssertEqual(VoiceText.clean("חמישים"), "חמישים")            // no street before it: unchanged
    }

    // MARK: the app's copy of the website

    func testPathsStayInsideTheCopy() {
        let root = URL(fileURLWithPath: "/tmp/Web", isDirectory: true)
        XCTAssertEqual(AppScheme.localFile(root: root, path: "/index.html")?.path, "/tmp/Web/index.html")
        XCTAssertEqual(AppScheme.localFile(root: root, path: "/")?.path, "/tmp/Web/index.html")
        XCTAssertEqual(AppScheme.localFile(root: root, path: "/vendor/maplibre-gl.js")?.path, "/tmp/Web/vendor/maplibre-gl.js")
        XCTAssertNil(AppScheme.localFile(root: root, path: "/../etc/passwd"))
        XCTAssertNil(AppScheme.localFile(root: root, path: "/%2e%2e/secret"))
        XCTAssertTrue(AppScheme.isData("/data/projects.json"))
        XCTAssertFalse(AppScheme.isData("/app.js"))
        XCTAssertEqual(AppScheme.mime("js"), "text/javascript; charset=utf-8")
        XCTAssertEqual(AppScheme.mime("geojson"), "application/json; charset=utf-8")
    }

    func testWebsiteIsInsideTheApp() throws {
        let web = Bundle.main.bundleURL.appendingPathComponent("Web")
        let html = try String(contentsOf: web.appendingPathComponent("index.html"), encoding: .utf8)
        XCTAssertTrue(html.contains("vendor/maplibre-gl.js"))
        XCTAssertTrue(html.contains("ios.js"))
        XCTAssertFalse(html.contains("unpkg.com"))
        XCTAssertFalse(html.contains("fonts.googleapis"))
        let js = try String(contentsOf: web.appendingPathComponent("app.js"), encoding: .utf8)
        XCTAssertFalse(js.contains("unpkg.com"))
        for f in ["style.css", "ios.css", "ios.js", "vendor/maplibre-gl.css", "vendor/suncalc.js", "vendor/mapbox-gl-rtl-text.js", "vendor/heebo.css"] {
            XCTAssertTrue(FileManager.default.fileExists(atPath: web.appendingPathComponent(f).path), f)
        }
    }

    func testJavaScriptStringsAreSafe() {
        XCTAssertEqual(Bridge.lit("דיזנגוף 50"), "\"דיזנגוף 50\"")
        XCTAssertEqual(Bridge.lit("a'b\"c\n"), "\"a'b\\\"c\\n\"")
    }
}
