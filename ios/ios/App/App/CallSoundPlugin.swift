// What the page (app/src/ui/voice-phone.js) asks of the call's sound.
import AVFoundation
import Capacitor
import UIKit

@objc(CallSoundPlugin)
class CallSoundPlugin: CAPPlugin, CAPBridgedPlugin, AVAudioPlayerDelegate {
    let identifier = "CallSoundPlugin", jsName = "CallSound"
    let pluginMethods: [CAPPluginMethod] = ["start", "answer", "stop", "volume", "master", "mic", "talk", "play", "hush", "loud"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
    private var sound: CallSound?, timer: Timer?, players: [String: AVAudioPlayer] = [:], held = false

    override func load() { NotificationCenter.default.addObserver(self, selector: #selector(hold), name: UIApplication.didBecomeActiveNotification, object: nil) }

    @objc func start(_ call: CAPPluginCall) {
        let audio = AVAudioSession.sharedInstance()
        let go = { DispatchQueue.main.async {
            self.end()
            #if targetEnvironment(simulator)
            self.sound = CallSound(device: ToneDevice()) // the simulator on the cloud Mac has no microphone
            #else
            self.sound = CallSound(device: PhoneDevice())
            #endif
            self.hold()
            self.timer = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
                self?.sound?.levels { l in var lines = l; let mic = lines.removeValue(forKey: "mic") ?? 0; lines["in"] = nil; lines["out"] = nil; self?.notifyListeners("levels", data: ["mic": mic, "lines": lines]) }
            }
            call.resolve(["mic": audio.recordPermission == .granted])
        } }
        guard audio.recordPermission == .undetermined else { go(); return }
        audio.requestRecordPermission { _ in go() }
    }
    /// WebKit runs a page behind another app at full speed only while it plays or records by itself, or while the app waits for its answer.
    /// This question is answered when the call ends. It counts only when asked while Yapyard is in front.
    @objc private func hold() {
        guard sound != nil, !held, UIApplication.shared.applicationState != .background, let w = webView else { return }; held = true
        w.callAsyncJavaScript("window.callOver?.(); await new Promise((r) => { window.callOver = r; })", arguments: [:], in: nil, in: .page) { [weak self] _ in self?.held = false }
    }
    @objc func answer(_ call: CAPPluginCall) {
        let sdp = call.getString("sdp") ?? ""
        DispatchQueue.main.async {
            guard let s = self.sound else { call.reject("The call has ended."); return }
            s.answer(sdp) { r in switch r { case .success(let a): call.resolve(["sdp": a]); case .failure(let e): call.reject("The call sound could not start: \(e.localizedDescription)") } }
        }
    }
    private func end() {
        timer?.invalidate(); timer = nil; sound?.close(); sound = nil; players.values.forEach { $0.stop() }; players = [:]
        if held { webView?.evaluateJavaScript("window.callOver?.(); 1") }
    }
    @objc func stop(_ call: CAPPluginCall) { DispatchQueue.main.async { self.end(); call.resolve() } }
    @objc func volume(_ call: CAPPluginCall) { let m = call.getString("mid") ?? "", v = call.getDouble("v") ?? 1; DispatchQueue.main.async { self.sound?.volume(m, v); call.resolve() } }
    @objc func master(_ call: CAPPluginCall) { let v = call.getDouble("v") ?? 1; DispatchQueue.main.async { self.sound?.master(v); call.resolve() } }
    @objc func mic(_ call: CAPPluginCall) { let v = call.getDouble("v") ?? 1; DispatchQueue.main.async { self.sound?.mic(v); call.resolve() } }
    @objc func talk(_ call: CAPPluginCall) { let on = call.getBool("on") ?? false; DispatchQueue.main.async { self.sound?.talk(on); call.resolve() } }

    /// Soundboard and tones.
    @objc func play(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let d = Data(base64Encoded: call.getString("wav") ?? "") else { call.reject("No sound."); return }
        let v = Float(call.getDouble("vol") ?? 1)
        DispatchQueue.main.async {
            do { let p = try AVAudioPlayer(data: d); p.volume = v; p.delegate = self; self.players[id] = p; guard p.play() else { self.players[id] = nil; call.reject("The sound could not be played."); return }; call.resolve() } catch { call.reject(error.localizedDescription) }
        }
    }
    @objc func hush(_ call: CAPPluginCall) { let id = call.getString("id") ?? ""; DispatchQueue.main.async { self.players.removeValue(forKey: id)?.stop(); call.resolve() } }
    @objc func loud(_ call: CAPPluginCall) { let id = call.getString("id") ?? "", v = Float(call.getDouble("v") ?? 1); DispatchQueue.main.async { self.players[id]?.volume = v; call.resolve() } }
    func audioPlayerDidFinishPlaying(_ p: AVAudioPlayer, successfully: Bool) { DispatchQueue.main.async { if let id = self.players.first(where: { $0.value === p })?.key { self.players[id] = nil; self.notifyListeners("played", data: ["id": id]) } } }
}
