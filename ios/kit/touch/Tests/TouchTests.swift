// A finger on the installed Yapyard: the keyboard, sending, swiping back, holding a message, turning the phone. Pictures go to $OUT on the Mac.
import XCTest

final class TouchTests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.tidysweepsoftware.yapyard")
    let out = ProcessInfo.processInfo.environment["OUT"] ?? NSTemporaryDirectory()
    func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: out).appendingPathComponent(n + ".png")) }
    func button(_ s: String) -> XCUIElement { app.buttons.matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@", s, s + " ")).firstMatch }
    func see(_ e: XCUIElement, _ what: String, _ t: TimeInterval = 15) { if !e.waitForExistence(timeout: t) { shot("fail-touch"); print("TOUCH tree", app.debugDescription.prefix(6000)); XCTFail("not on the screen: " + what) } }
    func text(_ s: String) -> XCUIElement { app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", s)).firstMatch }

    func testFinger() {
        continueAfterFailure = false
        app.launch()
        let name = app.textFields.firstMatch; see(name, "the name field", 60); name.tap()
        see(app.keyboards.firstMatch, "the keyboard"); sleep(1); shot("t1-name-keyboard"); app.typeText("Touch Tester")
        let go = button("Continue"); see(go, "Continue"); XCTAssertTrue(go.isHittable, "Continue is behind the keyboard"); go.tap()
        see(text("How should Yapyard connect you?"), "the choice how to connect"); sleep(1); let on = button("Continue"); for _ in 0..<4 where !on.isHittable { app.swipeUp() }; on.tap()
        var missed = 0
        for n in 1...5 { // a new server each time: the first tap on its message box has to bring the keyboard
            see(button("Add a server"), "home"); button("Add a server").tap(); see(button("Create"), "the add sheet"); sleep(1); button("Create").tap(); sleep(1)
            let all = app.textFields.allElementsBoundByIndex; if n == 1 { print("TOUCH fields", all.map { "\($0.label)|\($0.placeholderValue ?? "")" }) }; let server = all.last ?? app.textFields.firstMatch; see(server, "the server name"); server.tap()
            if !app.keyboards.firstMatch.waitForExistence(timeout: 5) { missed += 1; print("TOUCH KEYBOARD missed at the server name", n); server.tap() }; see(app.keyboards.firstMatch, "the keyboard"); sleep(1); if n == 1 { shot("t2-server-keyboard") }; app.typeText("Touch Server"); button("Create server").tap()
            see(button("general"), "the channel"); button("general").tap(); see(app.textViews.firstMatch, "the message box"); app.textViews.firstMatch.tap()
            if !app.keyboards.firstMatch.waitForExistence(timeout: 5) { missed += 1; print("TOUCH KEYBOARD missed at the message box", n); shot("keyboard-missed-\(n)"); app.textViews.firstMatch.tap(); see(app.keyboards.firstMatch, "the keyboard after a second tap") }
            if n < 5 { sleep(1); app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.35)).tap(); for _ in 0..<10 where app.keyboards.firstMatch.exists { usleep(300000) }; XCTAssertFalse(app.keyboards.firstMatch.exists, "a tap outside does not close the keyboard"); button("Back").tap(); sleep(1) }
        }
        let box = app.textViews.firstMatch
        print("TOUCH KEYBOARD missed", missed, "of 10"); XCTAssertEqual(missed, 0, "the keyboard did not come with the first tap"); sleep(1); app.typeText("Typed with the keyboard"); sleep(1); shot("t3-chat-keyboard")
        let gap = app.keyboards.firstMatch.frame.minY - box.frame.maxY; print("TOUCH space between the message box and the keyboard:", gap); XCTAssertTrue(gap >= 0 && gap < 110, "the message box is at the wrong height: \(gap)")
        button("Send").tap(); see(text("Typed with the keyboard"), "the message"); sleep(1); shot("t4-sent")
        text("Typed with the keyboard").press(forDuration: 0.8); sleep(1); shot("t5-held")
        let edge = { self.app.coordinate(withNormalizedOffset: CGVector(dx: 0.002, dy: 0.45)).press(forDuration: 0.05, thenDragTo: self.app.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.45))); sleep(1) }
        edge(); shot("t6-swipe-1"); edge(); shot("t7-swipe-2"); see(text("Text channels"), "the channel list after swiping back"); XCTAssertFalse(app.textViews.firstMatch.exists && app.textViews.firstMatch.isHittable, "the chat is still open")
        XCUIDevice.shared.orientation = .landscapeLeft; sleep(2); shot("t8-sideways"); XCUIDevice.shared.orientation = .portrait; sleep(2); shot("t9-upright")
        print("TOUCH ALL OK")
    }
}
