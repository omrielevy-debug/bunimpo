import XCTest

/// Opens the app on a simulator and takes pictures of the screen, to compare with the prototype.
final class BanuPoUITests: XCTestCase {
    override func setUp() { continueAfterFailure = true }

    func testScreens() {
        let app = XCUIApplication()
        app.launch()
        sleep(15)                                           // the map and the city's data load
        shot("1-start")

        let go = app.webViews.buttons["חיפוש"].firstMatch
        guard go.waitForExistence(timeout: 20) else { shot("x-no-search-button"); return }
        go.tap()
        sleep(2)
        shot("2-search-open")

        let field = app.webViews.searchFields.firstMatch.exists ? app.webViews.searchFields.firstMatch : app.webViews.textFields.firstMatch
        guard field.waitForExistence(timeout: 5) else { shot("x-no-field"); return }
        field.tap()
        field.typeText("דיזנגוף 50")
        sleep(3)
        shot("3-typing")
        field.typeText("\n")
        sleep(14)                                           // flies to the address and opens the building card
        shot("4-address")
    }

    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }
}
