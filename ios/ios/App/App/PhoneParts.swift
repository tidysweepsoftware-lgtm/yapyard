// The parts of Yapyard that a web page cannot do on an iPhone. They have the same names and answers as the Android ones
// (android/probe/.../CallPlugin.java and so on), so the shared screens and core in ../android call them unchanged.
import AVFoundation
import Capacitor
import CryptoKit
import Network
import Security
import UIKit
import WebKit

/// The page's own controller: Capacitor's, with these parts added.
class PhoneController: CAPBridgeViewController, UIGestureRecognizerDelegate {
    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let c = super.webViewConfiguration(for: instanceConfiguration)
        if #available(iOS 17.0, *) { c.preferences.inactiveSchedulingPolicy = .none } // a call goes on while the page is not on the screen
        #if targetEnvironment(simulator)
        // The simulator on the cloud Mac has no microphone. WebKit's own test microphone stands in for it, so calls are tested with a real recording.
        if c.preferences.responds(to: NSSelectorFromString("_setMockCaptureDevicesEnabled:")) { c.preferences.setValue(true, forKey: "mockCaptureDevicesEnabled") }
        #endif
        return c
    }
    override func capacitorDidLoad() {
        for p in [CallPlugin(), StreamPlugin(), WebPlugin(), DeviceKeyPlugin(), PrivateCopyPlugin(), SaveFilePlugin()] as [CAPPlugin] { bridge?.registerPluginInstance(p) }
        let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(swipedBack)); edge.edges = .left; edge.delegate = self; webView?.addGestureRecognizer(edge)
        if let w = webView { Self.noFieldBar(w) }
    }
    /// iOS puts a bar with arrows and a check mark above the keyboard of a web page. An app has none, and the chat needs the room.
    private static func noFieldBar(_ w: WKWebView) {
        guard let content = w.scrollView.subviews.first(where: { NSStringFromClass(type(of: $0)).hasPrefix("WKContent") }), let base = object_getClass(content) else { return }
        let none: @convention(block) (AnyObject) -> UIView? = { _ in nil }
        var made: AnyClass? = NSClassFromString("YapyardContentView")
        if made == nil, let new = objc_allocateClassPair(base, "YapyardContentView", 0) {
            class_addMethod(new, #selector(getter: UIResponder.inputAccessoryView), imp_implementationWithBlock(none), "@@:"); objc_registerClassPair(new); made = new
        }
        if let made { object_setClass(content, made) }
    }
    /// A swipe from the left edge goes one step back, like Android's back gesture.
    @objc private func swipedBack(_ g: UIScreenEdgePanGestureRecognizer) {
        guard g.state == .ended, g.translation(in: view).x > 60 || g.velocity(in: view).x > 500 else { return }
        webView?.evaluateJavaScript("window.yapBack && window.yapBack()", completionHandler: nil)
    }
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}

private func promised(_ name: String) -> CAPPluginMethod { CAPPluginMethod(name: name, returnType: CAPPluginReturnPromise) }

/* ---- calls ---- */
/// start({ mic }) puts the phone's sound in call mode, so a call goes on with the screen locked (with "audio" in
/// UIBackgroundModes); stop() ends it. outputs() and use({ kind }): where the call is heard. Event "outputs".
/// iPhones have no call notification like Android's; update() keeps the same shape and does nothing yet.
@objc(CallPlugin)
class CallPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "CallPlugin", jsName = "Call"
    let pluginMethods: [CAPPluginMethod] = ["start", "update", "stop", "outputs", "use", "battery", "batterySettings", "version", "openWeb"].map(promised)
    private var inCall = false, chosen: String?, micWatch: NSKeyValueObservation?, tries = 0, silence: AVAudioPlayer?, report: Timer?, notBefore = Date.distantPast
    /// How the app holds the call sound. The simulator tests try others: 0 silent player, 1 the same but mixing with other sound, 2 the web view alone, 3 no silent player.
    private var way = 0
    private var audio: AVAudioSession { .sharedInstance() }

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(routeChanged), name: AVAudioSession.routeChangeNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(leftScreen), name: UIApplication.didEnterBackgroundNotification, object: nil)
        // The web view may mute the microphone once the app is behind another one or the screen is locked. A call wants it on: asked again a few times.
        micWatch = webView?.observe(\.microphoneCaptureState, options: [.new]) { [weak self] _, _ in DispatchQueue.main.async { self?.keepMic() } }
    }
    @objc private func leftScreen() {
        #if targetEnvironment(simulator)
        let pause = 9.0 // the tests first look at what happens by itself
        #else
        let pause = 1.0
        #endif
        tries = 0; notBefore = Date().addingTimeInterval(pause)
        for n in 0..<5 { DispatchQueue.main.asyncAfter(deadline: .now() + pause + 0.1 + Double(n) * 3) { self.keepMic() } }
    }
    private func keepMic() {
        guard inCall, tries < 5, UIApplication.shared.applicationState == .background, Date() > notBefore, let w = webView, w.microphoneCaptureState != .active else { return }
        tries += 1; print("CALL microphone off in the background, state", w.microphoneCaptureState.rawValue, ", turning it on again")
        w.setMicrophoneCaptureState(.muted) { w.setMicrophoneCaptureState(.active) { print("CALL microphone now", w.microphoneCaptureState.rawValue) } }
    }

    @objc func start(_ call: CAPPluginCall) {
        let go = { [weak self] in
            guard let self else { return }
            do { try self.take(); self.inCall = true; self.route(); call.resolve(self.state()) } catch { call.reject("The call sound could not start: \(error.localizedDescription)") }
        }
        guard call.getBool("mic") == true, audio.recordPermission == .undetermined else { DispatchQueue.main.async(execute: go); return }
        audio.requestRecordPermission { _ in DispatchQueue.main.async(execute: go) }
    }
    private func take() throws {
        defer { watch() }
        if way == 2 { return }
        try audio.setCategory(.playAndRecord, mode: .videoChat, options: way == 1 ? [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker, .mixWithOthers] : [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker])
        try audio.setActive(true)
        if way == 3 { return }
        // The page's sound runs in processes of its own. This silent one belongs to the app, so iOS does not put the app to sleep in a call.
        if silence == nil { silence = try? AVAudioPlayer(data: Self.nothing()); silence?.numberOfLoops = -1 }
        if silence?.isPlaying != true { silence?.play() }
    }
    /// Simulator only: writes down every three seconds how the call is doing.
    private func watch() {
        #if targetEnvironment(simulator)
        if report == nil { report = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in
            guard let self else { return }
            print("CALL way", self.way, "app", UIApplication.shared.applicationState.rawValue, "mic", self.webView?.microphoneCaptureState.rawValue ?? -1, "silence", self.silence?.isPlaying ?? false)
            self.webView?.evaluateJavaScript("JSON.stringify([document.visibilityState, navigator.audioSession?.type, navigator.audioSession?.state, yap.voice.mixing()?.state, yap.voice.levels(), yap.voice.now.talking.size])") { v, e in print("CALL page", v ?? "-", e?.localizedDescription ?? "") }
        } }
        #endif
    }
    /// One second of silence as a WAV file.
    private static func nothing() -> Data {
        let n = 16000; var d = Data("RIFF".utf8)
        func put<T: FixedWidthInteger>(_ x: T) { withUnsafeBytes(of: x.littleEndian) { d.append(contentsOf: $0) } }
        put(UInt32(36 + n)); d.append(Data("WAVEfmt ".utf8)); put(UInt32(16)); put(UInt16(1)); put(UInt16(1)); put(UInt32(8000)); put(UInt32(16000)); put(UInt16(2)); put(UInt16(16)); d.append(Data("data".utf8)); put(UInt32(n)); d.append(Data(count: n))
        return d
    }
    @objc func update(_ call: CAPPluginCall) { call.resolve() }
    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.silence?.stop(); self.silence = nil; self.report?.invalidate(); self.report = nil
            if self.inCall { self.inCall = false; self.chosen = nil; try? self.audio.overrideOutputAudioPort(.none); try? self.audio.setActive(false, options: .notifyOthersOnDeactivation) }
            call.resolve()
        }
    }
    @objc func outputs(_ call: CAPPluginCall) { DispatchQueue.main.async { call.resolve(self.state()) } }
    @objc func use(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? ""
        DispatchQueue.main.async {
            #if targetEnvironment(simulator)
            if kind.hasPrefix("way") { self.way = Int(kind.dropFirst(3)) ?? 0; call.resolve(); return }
            #endif
            guard self.kinds().contains(where: { $0.kind == kind }) else { call.reject("This output is not there."); return }
            self.chosen = kind; self.route(); call.resolve(self.state())
        }
    }

    private static func kind(_ p: AVAudioSession.Port) -> String? {
        switch p {
        case .builtInSpeaker: return "speaker"
        case .builtInReceiver: return "earpiece"
        case .headphones, .headsetMic, .lineOut: return "wired"
        case .usbAudio: return "usb"
        case .bluetoothHFP, .bluetoothA2DP, .bluetoothLE, .carAudio: return "bluetooth"
        default: return nil
        }
    }
    /// The speaker is always there; an iPhone also has the earpiece; headsets are the ones it can record from or plays on now.
    private func kinds() -> [(kind: String, name: String)] {
        var l = [(kind: "speaker", name: "Speaker")]
        if UIDevice.current.userInterfaceIdiom == .phone { l.append((kind: "earpiece", name: "Earpiece")) }
        for p in (audio.availableInputs ?? []) + audio.currentRoute.outputs {
            if let k = Self.kind(p.portType), !l.contains(where: { $0.kind == k }) { l.append((kind: k, name: p.portName)) }
        }
        return l
    }
    /// The person's pick while it is there, else a headset, else the speaker.
    private func route() {
        if way == 2 { return }
        let have = kinds().map(\.kind)
        let want = chosen.flatMap { have.contains($0) ? $0 : nil } ?? ["bluetooth", "usb", "wired", "speaker"].first(where: have.contains) ?? "speaker"
        do {
            let input = (audio.availableInputs ?? []).first { want == "speaker" || want == "earpiece" ? $0.portType == .builtInMic : Self.kind($0.portType) == want }
            if let input { try audio.setPreferredInput(input) }
            try audio.overrideOutputAudioPort(want == "speaker" ? .speaker : .none)
        } catch { CAPLog.print("call route", error.localizedDescription) }
    }
    private func state() -> [String: Any] {
        ["list": kinds().map { ["kind": $0.kind, "name": $0.name] }, "now": audio.currentRoute.outputs.first.flatMap { Self.kind($0.portType) } ?? NSNull(),
         "inCall": inCall, "mic": audio.recordPermission == .granted]
    }
    @objc private func routeChanged(_ n: Notification) {
        let why = (n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt).flatMap(AVAudioSession.RouteChangeReason.init)
        DispatchQueue.main.async {
            guard self.inCall else { return }
            if why == .newDeviceAvailable { self.chosen = nil; self.route() } else if why == .oldDeviceUnavailable { self.route() }
            self.notifyListeners("outputs", data: self.state())
        }
    }
    /// After a phone call or an alarm the sound comes back by itself.
    @objc private func interrupted(_ n: Notification) {
        print("CALL interruption", n.userInfo ?? [:])
        guard (n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init) == .ended else { return }
        DispatchQueue.main.async { if self.inCall { try? self.take(); self.route(); self.tries = 0; self.keepMic() } }
    }

    /// iPhones have no battery list for apps, so there is nothing to set.
    @objc func battery(_ call: CAPPluginCall) { call.resolve(["free": true, "maker": "Apple"]) }
    @objc func batterySettings(_ call: CAPPluginCall) { call.resolve() }
    /// "ios" at the end: the screens look for Android updates only in the real Android app.
    @objc func version(_ call: CAPPluginCall) {
        let i = Bundle.main.infoDictionary
        call.resolve(["id": "com.tidysweepsoftware.yapyard.ios", "code": Int(i?["CFBundleVersion"] as? String ?? "") ?? 0, "name": i?["CFBundleShortVersionString"] as? String ?? ""])
    }
    @objc func openWeb(_ call: CAPPluginCall) {
        guard let u = URL(string: call.getString("url") ?? ""), u.scheme == "https" else { call.reject("Not a web address."); return }
        DispatchQueue.main.async { UIApplication.shared.open(u) { $0 ? call.resolve() : call.reject("No browser could open it.") } }
    }
}

/* ---- streams ---- */
/// network(): { mobile, metered, online } and the event "network"; event "front" { on, pip }. The small window for a
/// stream (picture in picture) and hiding the bars are not made yet: pip() and full() answer and do nothing.
@objc(StreamPlugin)
class StreamPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "StreamPlugin", jsName = "Stream"
    let pluginMethods: [CAPPluginMethod] = ["network", "pip", "full"].map(promised)
    private let watch = NWPathMonitor()

    override func load() {
        watch.pathUpdateHandler = { [weak self] p in self?.notifyListeners("network", data: Self.net(p)) }
        watch.start(queue: DispatchQueue(label: "yapyard.network"))
        let c = NotificationCenter.default
        c.addObserver(self, selector: #selector(shown), name: UIApplication.didBecomeActiveNotification, object: nil)
        c.addObserver(self, selector: #selector(hidden), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }
    private static func net(_ p: NWPath) -> [String: Any] {
        ["mobile": p.usesInterfaceType(.cellular) && !p.usesInterfaceType(.wifi), "metered": p.isExpensive, "online": p.status == .satisfied]
    }
    @objc func network(_ call: CAPPluginCall) { call.resolve(Self.net(watch.currentPath)) }
    @objc func pip(_ call: CAPPluginCall) { call.resolve() }
    @objc func full(_ call: CAPPluginCall) { call.resolve() }
    @objc private func shown() { notifyListeners("front", data: ["on": true, "pip": false], retainUntilConsumed: true) }
    @objc private func hidden() { notifyListeners("front", data: ["on": false, "pip": false], retainUntilConsumed: true) }
}

/* ---- link previews ---- */
/// lookup gives every address of a name (the core refuses home and work addresses); get reads one address without
/// following redirects (the core checks each step itself), without cookies, at most `max` bytes.
@objc(WebPlugin)
class WebPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "WebPlugin", jsName = "Web"
    let pluginMethods: [CAPPluginMethod] = ["lookup", "get"].map(promised)
    private let pool = DispatchQueue(label: "yapyard.web", attributes: .concurrent)

    @objc func lookup(_ call: CAPPluginCall) {
        let host = call.getString("host") ?? ""
        pool.async {
            var hints = addrinfo(), res: UnsafeMutablePointer<addrinfo>?
            hints.ai_socktype = SOCK_STREAM
            guard !host.isEmpty, getaddrinfo(host, nil, &hints, &res) == 0 else { call.reject("lookup failed"); return }
            defer { freeaddrinfo(res) }
            var list: [String] = [], at = res
            while let a = at {
                var name = [CChar](repeating: 0, count: Int(NI_MAXHOST))
                if getnameinfo(a.pointee.ai_addr, a.pointee.ai_addrlen, &name, socklen_t(name.count), nil, 0, NI_NUMERICHOST) == 0 {
                    let ip = String(String(cString: name).prefix { $0 != "%" }); if !list.contains(ip) { list.append(ip) }
                }
                at = a.pointee.ai_next
            }
            call.resolve(["addresses": list])
        }
    }
    @objc func get(_ call: CAPPluginCall) {
        guard let u = URL(string: call.getString("url") ?? ""), u.scheme == "http" || u.scheme == "https" else { call.reject("not a web address"); return }
        var r = URLRequest(url: u, cachePolicy: .reloadIgnoringLocalAndRemoteCacheData, timeoutInterval: Double(call.getInt("timeout") ?? 6000) / 1000)
        r.setValue(call.getString("accept") ?? "*/*", forHTTPHeaderField: "accept"); r.setValue("en", forHTTPHeaderField: "accept-language")
        r.setValue("Mozilla/5.0 (compatible; LinkPreview/1.0)", forHTTPHeaderField: "user-agent")
        PageReader(max: call.getInt("max") ?? 8_000_000) { answer, error in
            if let answer { call.resolve(answer) } else { call.reject("read failed: \(error ?? "")") }
        }.read(r)
    }
}

/// Reads one page into memory and stops at `max` bytes. The session keeps it alive until it is done.
private final class PageReader: NSObject, URLSessionDataDelegate {
    private let max: Int, done: ([String: Any]?, String?) -> Void
    private var body = Data(), cut = false, head: HTTPURLResponse?
    init(max: Int, done: @escaping ([String: Any]?, String?) -> Void) { self.max = max; self.done = done }
    func read(_ r: URLRequest) {
        let c = URLSessionConfiguration.ephemeral; c.httpCookieStorage = nil; c.httpShouldSetCookies = false; c.urlCache = nil; c.timeoutIntervalForResource = 20
        let s = URLSession(configuration: c, delegate: self, delegateQueue: nil); s.dataTask(with: r).resume(); s.finishTasksAndInvalidate()
    }
    func urlSession(_ s: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
    func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive response: URLResponse, completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) { head = response as? HTTPURLResponse; completionHandler(.allow) }
    func urlSession(_ s: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        guard !cut, let h = head, (200..<300).contains(h.statusCode) else { return }
        if body.count + data.count > max { body.append(data.prefix(max - body.count)); cut = true; dataTask.cancel() } else { body.append(data) }
    }
    func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let h = head, error == nil || cut else { done(nil, error.map { String(($0 as NSError).code) }); return }
        done(["status": h.statusCode, "type": h.value(forHTTPHeaderField: "content-type") ?? "", "location": h.value(forHTTPHeaderField: "location") ?? "", "cut": cut, "body": body.base64EncodedString()], nil)
    }
}

/* ---- the key of the account ---- */
/// The account stays in the core's worker; only a random file key crosses this bridge. It is sealed with a key in this
/// iPhone's Keychain that never leaves the device (not in backups). Same 72 bytes as on Android: 12 IV, 44 text, 16 tag.
@objc(DeviceKeyPlugin)
class DeviceKeyPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DeviceKeyPlugin", jsName = "DeviceKey"
    let pluginMethods: [CAPPluginMethod] = ["create", "open"].map(promised)
    private static let name = "yapyard.account.wrap.v1"
    private struct Fault: Error {}

    private static func key(make: Bool) throws -> SymmetricKey {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: name, kSecAttrAccount as String: "local"]
        var out: CFTypeRef?
        let st = SecItemCopyMatching(q.merging([kSecReturnData as String: true]) { $1 } as CFDictionary, &out)
        if st == errSecSuccess, let d = out as? Data, d.count == 32 { return SymmetricKey(data: d) }
        guard st == errSecItemNotFound, make else { throw Fault() } // never replace a key that is only locked right now
        let k = SymmetricKey(size: .bits256), d = k.withUnsafeBytes { Data($0) }
        guard SecItemAdd(q.merging([kSecValueData as String: d, kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]) { $1 } as CFDictionary, nil) == errSecSuccess else { throw Fault() }
        return k
    }
    @objc func create(_ call: CAPPluginCall) {
        do {
            var raw = Data(count: 32)
            guard raw.withUnsafeMutableBytes({ SecRandomCopyBytes(kSecRandomDefault, 32, $0.baseAddress!) }) == errSecSuccess else { throw Fault() }
            let text = raw.base64EncodedString()
            guard let box = try AES.GCM.seal(Data(text.utf8), using: Self.key(make: true), authenticating: Data(Self.name.utf8)).combined, box.count == 72 else { throw Fault() }
            call.resolve(["wrapped": box.base64EncodedString(), "key": text])
        } catch { call.reject("This iPhone could not protect this account.") }
    }
    @objc func open(_ call: CAPPluginCall) {
        do {
            guard let w = call.getString("wrapped"), w.count == 96, let d = Data(base64Encoded: w) else { throw Fault() }
            let plain = try AES.GCM.open(AES.GCM.SealedBox(combined: d), using: Self.key(make: false), authenticating: Data(Self.name.utf8))
            call.resolve(["key": String(decoding: plain, as: UTF8.self)])
        } catch { call.reject("This iPhone could not open this account.") }
    }
}

/* ---- received files ---- */
/// save({ name, data }) opens the iPhone's share sheet for a file: into Files, Photos or another app. The copy for the sheet is removed after it.
@objc(SaveFilePlugin)
class SaveFilePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "SaveFilePlugin", jsName = "SaveFile"
    let pluginMethods: [CAPPluginMethod] = ["save"].map(promised)
    @objc func save(_ call: CAPPluginCall) {
        let name = (call.getString("name") ?? "").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "\0", with: "")
        guard !name.isEmpty, name != ".", name != "..", let d = Data(base64Encoded: call.getString("data") ?? "") else { call.reject("Cannot save this file."); return }
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true), file = dir.appendingPathComponent(name)
        do { try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true); try d.write(to: file, options: .completeFileProtection) } catch { call.reject("Cannot save this file."); return }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { call.reject("Cannot save this file."); return }
            let s = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            s.popoverPresentationController?.sourceView = vc.view; s.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.maxY - 40, width: 1, height: 1)
            s.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: dir) }
            vc.present(s, animated: true) { call.resolve() }
        }
    }
}

/* ---- copied codes ---- */
/// Copies a code or key only on this iPhone (not to other Apple devices); iOS itself clears it after 60 seconds.
@objc(PrivateCopyPlugin)
class PrivateCopyPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PrivateCopyPlugin", jsName = "PrivateCopy"
    let pluginMethods: [CAPPluginMethod] = ["copy"].map(promised)
    @objc func copy(_ call: CAPPluginCall) {
        guard let t = call.getString("text"), !t.isEmpty, t.count <= 16384 else { call.reject("Cannot copy this text."); return }
        DispatchQueue.main.async {
            UIPasteboard.general.setItems([["public.utf8-plain-text": t]], options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(60)])
            call.resolve()
        }
    }
}
