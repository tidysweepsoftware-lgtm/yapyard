// A trial: do voices get from the app to the page, on to a friend and back, while another app plays its own sound and this one is behind it?
import UIKit; import WebKit; import AVFoundation
let REAL = CommandLine.arguments.contains("real"), RUDE = CommandLine.arguments.contains("rude")
let PAGE = """
<body style="background:#123"><script>
const say = (x) => webkit.messageHandlers.say.postMessage(String(x)), errs = (e) => say('page fault ' + (e.stack || e.message || e)); onerror = (m) => say('page fault ' + m); onunhandledrejection = (e) => errs(e.reason);
const L = new RTCPeerConnection(), F1 = new RTCPeerConnection(), F2 = new RTCPeerConnection(); L.onconnectionstatechange = () => say('loop ' + L.connectionState); F2.onconnectionstatechange = () => say('friend ' + F2.connectionState);
F1.onicecandidate = (e) => e.candidate && F2.addIceCandidate(e.candidate).catch(errs); F2.onicecandidate = (e) => e.candidate && F1.addIceCandidate(e.candidate).catch(errs);
let answered; window.answer = (sdp) => { answered(sdp); return 1; };
const agree = async () => { const got = new Promise((r) => { answered = r; }); await L.setLocalDescription(); webkit.messageHandlers.offer.postMessage(L.localDescription.sdp); await L.setRemoteDescription({ type: 'answer', sdp: await got }); };
(async () => {
  const own = L.addTransceiver('audio', { direction: 'recvonly' }), ways = [L.addTransceiver('audio', { direction: 'sendonly' }), L.addTransceiver('audio', { direction: 'sendonly' })];
  const heard = new Promise((r) => { F2.ontrack = (e) => r(e.track); }); await agree(); say('agreed, lines ' + ways.map((w) => w.mid)); const mic = own.receiver.track; say('own voice in the page: ' + mic.readyState + ', muted ' + mic.muted);
  F1.addTrack(mic, new MediaStream([mic])); await F1.setLocalDescription(); await F2.setRemoteDescription(F1.localDescription); await F2.setLocalDescription(); await F1.setRemoteDescription(F2.localDescription);
  await ways[0].sender.replaceTrack(await heard); say('the friend\\'s voice goes back'); document.addEventListener('visibilitychange', () => say('hidden ' + document.hidden));
})().catch(errs);
</script>
"""
class App: UIResponder, UIApplicationDelegate, WKScriptMessageHandler {
    var window: UIWindow?, web: WKWebView!, sound: CallSound!, silence: AVAudioPlayer?; let tone = ToneDevice(), real = PhoneDevice(), start = Date()
    func say(_ s: String) { print(String(format: "LOOP %5.1f ", Date().timeIntervalSince(start)) + s); fflush(stdout) }
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let c = WKWebViewConfiguration(); if #available(iOS 17.0, *) { c.preferences.inactiveSchedulingPolicy = .none }; c.userContentController.add(self, name: "say"); c.userContentController.add(self, name: "offer")
        web = WKWebView(frame: UIScreen.main.bounds, configuration: c); let v = UIViewController(); v.view = web; window = UIWindow(frame: UIScreen.main.bounds); window?.rootViewController = v; window?.makeKeyAndVisible()
        let s = AVAudioSession.sharedInstance()
        do { try s.setCategory(.playAndRecord, mode: .videoChat, options: [.mixWithOthers, .defaultToSpeaker, .allowBluetooth]); try s.setActive(true) } catch { say("no session: \(error)") }
        if !REAL { var d = Data("RIFF".utf8); func put<T: FixedWidthInteger>(_ x: T) { withUnsafeBytes(of: x.littleEndian) { d.append(contentsOf: $0) } }; put(UInt32(16036)); d.append(Data("WAVEfmt ".utf8)); put(UInt32(16)); put(UInt16(1)); put(UInt16(1)); put(UInt32(8000)); put(UInt32(16000)); put(UInt16(2)); put(UInt16(16)); d.append(Data("data".utf8)); put(UInt32(16000)); d.append(Data(count: 16000)); silence = try? AVAudioPlayer(data: d); silence?.numberOfLoops = -1; silence?.play() }
        NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in self?.say("INTERRUPTED \(n.userInfo?[AVAudioSessionInterruptionTypeKey] ?? "")") }
        if RUDE { // the control: takes the sound for itself every two seconds, as the old version may have done
            Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in do { try s.setCategory(.playAndRecord, mode: .videoChat, options: [.defaultToSpeaker]); try s.setActive(true); self?.silence?.play(); self?.say("took the sound") } catch { self?.say("could not take the sound: \(error.localizedDescription)") } }; return true
        }
        sound = CallSound(device: REAL ? real : tone)
        Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in guard let self else { return }; self.sound.levels { l in self.say("behind \(UIApplication.shared.applicationState == .background) tone back \(String(format: "%.3f", self.tone.heard)) pieces \(self.tone.pieces) real \(self.real.recorded)/\(self.real.played) \(self.real.fault) levels \(l.map { "\($0.key)=\(String(format: "%.3f", $0.value))" }.sorted().joined(separator: " ")) \(s.category.rawValue.suffix(13)) mix \(s.categoryOptions.contains(.mixWithOthers))") } }
        web.loadHTMLString(PAGE, baseURL: URL(string: "https://localhost/")); return true
    }
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let x = m.body as? String else { return }; if m.name == "say" { say(x); return }
        // WebKit keeps a page at full speed while the app waits for its answer. This one comes when the call ends. It has to be asked while the app is in front.
        web.callAsyncJavaScript("await new Promise((r) => { window.callOver = r; })", arguments: [:], in: nil, in: .page) { _ in self.say("the page answered") }
        sound.answer(x) { r in switch r { case .success(let sdp): self.web.callAsyncJavaScript("return answer(sdp)", arguments: ["sdp": sdp], in: nil, in: .page) { _ in }; case .failure(let e): self.say("no answer: \(e)") } }
    }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(App.self))
