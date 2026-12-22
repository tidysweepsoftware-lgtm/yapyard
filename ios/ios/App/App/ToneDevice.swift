// A made-up sound device for tests in the simulator: its microphone gives a steady tone, and what should be played is only measured.
#if targetEnvironment(simulator)
import AVFoundation
import WebRTC
final class ToneDevice: NSObject, CallDevice {
    var gain: Float = 1
    let deviceInputSampleRate = 48000.0, inputIOBufferDuration = 0.01, inputNumberOfChannels = 1, inputLatency = 0.0, deviceOutputSampleRate = 48000.0, outputIOBufferDuration = 0.01, outputNumberOfChannels = 1, outputLatency = 0.0
    private(set) var isInitialized = false, isPlayoutInitialized = false, isPlaying = false, isRecordingInitialized = false, isRecording = false
    private var to: RTCAudioDeviceDelegate?, thread: Thread?, phase = 0.0
    /// How strong the tone is in what would be played (0 to 1), and how many pieces were asked for.
    private(set) var heard = 0.0, pieces = 0
    func initialize(with delegate: RTCAudioDeviceDelegate) -> Bool { to = delegate; isInitialized = true; return true }
    func terminateDevice() -> Bool { isInitialized = false; isPlaying = false; isRecording = false; to = nil; return true }
    func initializePlayout() -> Bool { isPlayoutInitialized = true; return true }
    func startPlayout() -> Bool { isPlaying = true; run(); return true }
    func stopPlayout() -> Bool { isPlaying = false; isPlayoutInitialized = false; return true }
    func initializeRecording() -> Bool { isRecordingInitialized = true; return true }
    func startRecording() -> Bool { isRecording = true; run(); return true }
    func stopRecording() -> Bool { isRecording = false; isRecordingInitialized = false; return true }
    private func run() {
        guard thread == nil else { return }
        let t = Thread { [weak self] in
            let n = 480, buf = UnsafeMutablePointer<Int16>.allocate(capacity: n); var next = CACurrentMediaTime(), at = 0.0
            while let self, self.isPlaying || self.isRecording {
                var flags = AudioUnitRenderActionFlags(), ts = AudioTimeStamp(); ts.mSampleTime = at; ts.mHostTime = mach_absolute_time(); ts.mFlags = [.sampleTimeValid, .hostTimeValid]; at += Double(n)
                var l = AudioBufferList(mNumberBuffers: 1, mBuffers: AudioBuffer(mNumberChannels: 1, mDataByteSize: UInt32(n * 2), mData: buf))
                if self.isRecording, let to = self.to { for i in 0..<n { buf[i] = Int16(sin(self.phase) * 8000); self.phase += 2 * .pi * 330 / 48000 }; CallGain.apply(self.gain, buf, n); _ = to.deliverRecordedData(&flags, &ts, 1, UInt32(n), &l, nil, nil) }
                if self.isPlaying, let to = self.to {
                    memset(buf, 0, n * 2); _ = to.getPlayoutData(&flags, &ts, 0, UInt32(n), &l); var a = 0.0, b = 0.0
                    for i in 0..<n { let x = Double(buf[i]) / 32768, w = 2 * .pi * 330 * Double(i) / 48000; a += x * sin(w); b += x * cos(w) }
                    self.heard = self.heard * 0.9 + (a * a + b * b).squareRoot() * 2 / Double(n) * 0.1; self.pieces += 1
                }
                next += 0.01; let d = next - CACurrentMediaTime(); if d > 0 { Thread.sleep(forTimeInterval: d) } else if d < -0.5 { next = CACurrentMediaTime() }
            }
            buf.deallocate(); self?.thread = nil
        }
        t.qualityOfService = .userInteractive; thread = t; t.start()
    }
}
#endif
