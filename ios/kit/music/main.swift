// A stand-in for YouTube or a music app in the simulator: plays a tone on its own, starts again when it is interrupted, and writes down how that went.
import UIKit; import AVFoundation
class Music: UIResponder, UIApplicationDelegate {
    var window: UIWindow?; var player: AVAudioPlayer?, stops = 0, tries = 0, good = 0, all = 0, events: [String] = []; let start = Date()
    func note(_ s: String) { if events.count < 80 { events.append(String(format: "%.1f ", Date().timeIntervalSince(start)) + s) } }
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds); let c = UIViewController(); c.view.backgroundColor = .systemOrange; window?.rootViewController = c; window?.makeKeyAndVisible()
        let n = 88200; var d = Data("RIFF".utf8); func put<T: FixedWidthInteger>(_ x: T) { withUnsafeBytes(of: x.littleEndian) { d.append(contentsOf: $0) } }
        put(UInt32(36 + n)); d.append(Data("WAVEfmt ".utf8)); put(UInt32(16)); put(UInt16(1)); put(UInt16(1)); put(UInt32(44100)); put(UInt32(88200)); put(UInt16(2)); put(UInt16(16)); d.append(Data("data".utf8)); put(UInt32(n)); for i in 0..<(n / 2) { put(Int16(sin(Double(i) * 2 * .pi * 220 / 44100) * 6000)) }
        NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] m in
            guard let self else { return }; let began = (m.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt) == AVAudioSession.InterruptionType.began.rawValue
            if began { self.stops += 1; self.note("interrupted") } else { self.note("free again"); self.play() }
        }
        player = try? AVAudioPlayer(data: d); player?.numberOfLoops = -1; play(); var last = 0
        Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
            guard let self else { return }; self.all += 1; if self.player?.isPlaying == true { self.good += 1; last = self.all } else if self.all - last > 2 { last = self.all; self.play() }
            let r: [String: Any] = ["stops": self.stops, "tries": self.tries, "good": self.good, "all": self.all, "events": self.events]
            try? JSONSerialization.data(withJSONObject: r).write(to: FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("music.json"))
        }
        return true
    }
    func play() { tries += 1; let s = AVAudioSession.sharedInstance(); do { try s.setCategory(.playback, mode: .moviePlayback); try s.setActive(true); note(player?.play() == true ? "plays" : "cannot play") } catch { note("no sound: \(error.localizedDescription)") } }
}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(Music.self))
