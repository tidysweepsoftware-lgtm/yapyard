// Records and plays a call with Apple's voice processing (it takes away echo and noise), as an app that shares the sound:
// other apps go on playing and are turned down as little as possible. It also has a volume for the own microphone.
import AVFoundation
import AudioToolbox
import UIKit
import WebRTC

/// A sound device of a call with a volume for the microphone (1 is as it is).
protocol CallDevice: RTCAudioDevice { var gain: Float { get set } }

final class PhoneDevice: NSObject, CallDevice {
    static let rate = 48000.0
    var gain: Float = 1
    /// For the trial: how often the phone brought sound from the microphone and asked for sound to play.
    private(set) var recorded = 0, played = 0, fault = ""
    private var unit: AudioUnit?, to: RTCAudioDeviceDelegate?, deliver: RTCAudioDeviceDeliverRecordedDataBlock?, fetch: RTCAudioDeviceGetPlayoutDataBlock?, hardware = 0.0
    private static let most = 8192
    private let input = UnsafeMutablePointer<Int16>.allocate(capacity: PhoneDevice.most)
    private var session: AVAudioSession { .sharedInstance() }
    deinit { input.deallocate() }

    var deviceInputSampleRate: Double { Self.rate }
    var deviceOutputSampleRate: Double { Self.rate }
    var inputIOBufferDuration: TimeInterval { session.ioBufferDuration }
    var outputIOBufferDuration: TimeInterval { session.ioBufferDuration }
    var inputNumberOfChannels: Int { 1 }
    var outputNumberOfChannels: Int { 1 }
    var inputLatency: TimeInterval { session.inputLatency }
    var outputLatency: TimeInterval { session.outputLatency }
    private(set) var isInitialized = false, isPlayoutInitialized = false, isPlaying = false, isRecordingInitialized = false, isRecording = false

    func initialize(with delegate: RTCAudioDeviceDelegate) -> Bool {
        to = delegate; deliver = delegate.deliverRecordedData; fetch = delegate.getPlayoutData; isInitialized = true; let c = NotificationCenter.default
        c.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
        c.addObserver(self, selector: #selector(changed), name: AVAudioSession.routeChangeNotification, object: nil)
        c.addObserver(self, selector: #selector(changed), name: UIApplication.didBecomeActiveNotification, object: nil)
        c.addObserver(self, selector: #selector(lost), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)
        return true
    }
    func terminateDevice() -> Bool { NotificationCenter.default.removeObserver(self); isPlaying = false; isRecording = false; end(); isInitialized = false; to = nil; deliver = nil; fetch = nil; return true }
    func initializePlayout() -> Bool { isPlayoutInitialized = true; return true }
    func startPlayout() -> Bool { isPlaying = true; run(); return true }
    func stopPlayout() -> Bool { isPlaying = false; isPlayoutInitialized = false; run(); return true }
    func initializeRecording() -> Bool { isRecordingInitialized = true; return true }
    func startRecording() -> Bool { isRecording = true; run(); return true }
    func stopRecording() -> Bool { isRecording = false; isRecordingInitialized = false; run(); return true }

    /// Everything about the unit happens on WebRTC's own thread.
    private func later(_ f: @escaping () -> Void) { to?.dispatchAsync(f) }
    @objc private func interrupted(_ n: Notification) {
        guard (n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt) == AVAudioSession.InterruptionType.ended.rawValue else { return }
        later { self.end(); self.run() }
    }
    @objc private func lost() { later { self.end(); self.run() } }
    /// Another headset or a phone call may stop the unit or change its speed.
    @objc private func changed() { later { guard let u = self.unit else { self.run(); return }; var on: UInt32 = 0, n = UInt32(4); AudioUnitGetProperty(u, kAudioOutputUnitProperty_IsRunning, kAudioUnitScope_Global, 0, &on, &n); if on == 0 || self.session.sampleRate != self.hardware { self.end(); self.run() } } }

    private func run() { if isPlaying || isRecording { if unit == nil { begin() } } else { end() } }
    private func end() { guard let u = unit else { return }; AudioOutputUnitStop(u); AudioUnitUninitialize(u); AudioComponentInstanceDispose(u); unit = nil }
    private func begin() {
        let s = session
        if s.category != .playAndRecord { try? s.setCategory(.playAndRecord, mode: .videoChat, options: [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker, .mixWithOthers]) }
        try? s.setPreferredSampleRate(Self.rate); try? s.setPreferredIOBufferDuration(0.02)
        do { try s.setActive(true) } catch { fault = "session: \(error.localizedDescription)" }
        hardware = s.sampleRate
        var what = AudioComponentDescription(componentType: kAudioUnitType_Output, componentSubType: kAudioUnitSubType_VoiceProcessingIO, componentManufacturer: kAudioUnitManufacturer_Apple, componentFlags: 0, componentFlagsMask: 0), made: AudioUnit?
        guard let c = AudioComponentFindNext(nil, &what), AudioComponentInstanceNew(c, &made) == noErr, let u = made else { fault = "no unit"; return }
        var one: UInt32 = 1, ears: UInt32 = s.recordPermission == .granted ? 1 : 0, most = UInt32(Self.most), f = AudioStreamBasicDescription(mSampleRate: Self.rate, mFormatID: kAudioFormatLinearPCM, mFormatFlags: kLinearPCMFormatFlagIsSignedInteger | kLinearPCMFormatFlagIsPacked, mBytesPerPacket: 2, mFramesPerPacket: 1, mBytesPerFrame: 2, mChannelsPerFrame: 1, mBitsPerChannel: 16, mReserved: 0)
        let size = UInt32(MemoryLayout<AudioStreamBasicDescription>.size), me = Unmanaged.passUnretained(self).toOpaque(), cb = UInt32(MemoryLayout<AURenderCallbackStruct>.size)
        var rec = AURenderCallbackStruct(inputProc: PhoneDevice.onRecord, inputProcRefCon: me), play = AURenderCallbackStruct(inputProc: PhoneDevice.onPlay, inputProcRefCon: me)
        let steps: [(String, OSStatus)] = [
            ("microphone", AudioUnitSetProperty(u, kAudioOutputUnitProperty_EnableIO, kAudioUnitScope_Input, 1, &ears, 4)),
            ("speaker", AudioUnitSetProperty(u, kAudioOutputUnitProperty_EnableIO, kAudioUnitScope_Output, 0, &one, 4)),
            ("format in", AudioUnitSetProperty(u, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Output, 1, &f, size)),
            ("format out", AudioUnitSetProperty(u, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Input, 0, &f, size)),
            ("size", AudioUnitSetProperty(u, kAudioUnitProperty_MaximumFramesPerSlice, kAudioUnitScope_Global, 0, &most, 4)),
            ("record", AudioUnitSetProperty(u, kAudioOutputUnitProperty_SetInputCallback, kAudioUnitScope_Global, 1, &rec, cb)),
            ("play", AudioUnitSetProperty(u, kAudioUnitProperty_SetRenderCallback, kAudioUnitScope_Input, 0, &play, cb)),
        ]
        if #available(iOS 17.0, *) { // { no advanced ducking, the lowest level (10) }: YouTube and music stay as loud as Apple allows
            var duck: (UInt32, UInt32) = (0, 10); AudioUnitSetProperty(u, kAUVoiceIOProperty_OtherAudioDuckingConfiguration, kAudioUnitScope_Global, 0, &duck, 8)
        }
        fault = steps.filter { $0.1 != noErr }.map { "\($0.0) \($0.1)" }.joined(separator: ", "); unit = u
        let a = AudioUnitInitialize(u), b = a == noErr ? AudioOutputUnitStart(u) : a
        if b != noErr { fault += " start \(b)"; AudioComponentInstanceDispose(u); unit = nil }
    }

    private static let onRecord: AURenderCallback = { me, flags, time, _, n, _ in
        let d = Unmanaged<PhoneDevice>.fromOpaque(me).takeUnretainedValue()
        guard d.isRecording, let u = d.unit, let deliver = d.deliver, n <= PhoneDevice.most else { return noErr }
        var l = AudioBufferList(mNumberBuffers: 1, mBuffers: AudioBuffer(mNumberChannels: 1, mDataByteSize: n * 2, mData: d.input))
        let r = AudioUnitRender(u, flags, time, 1, n, &l); guard r == noErr else { return r }
        d.recorded += 1; CallGain.apply(d.gain, d.input, Int(n))
        return deliver(flags, time, 1, n, &l, nil, nil)
    }
    private static let onPlay: AURenderCallback = { me, flags, time, _, n, out in
        let d = Unmanaged<PhoneDevice>.fromOpaque(me).takeUnretainedValue(); guard let out else { return noErr }
        guard d.isPlaying, let fetch = d.fetch else { for b in UnsafeMutableAudioBufferListPointer(out) { if let p = b.mData { memset(p, 0, Int(b.mDataByteSize)) } }; flags.pointee.insert(.unitRenderAction_OutputIsSilence); return noErr }
        d.played += 1; return fetch(flags, time, 0, n, out)
    }
}
enum CallGain {
    /// Louder than the format allows is bent softly, so a high setting never crackles in the ears of friends.
    static func apply(_ g: Float, _ p: UnsafeMutablePointer<Int16>, _ n: Int) {
        guard g != 1 else { return }
        for i in 0..<n { let x = Float(p[i]) / 32768 * g, a = abs(x); p[i] = Int16(max(-1, min(1, a <= 0.8 ? x : (x < 0 ? -1 : 1) * (0.8 + 0.2 * tanhf((a - 0.8) / 0.2)))) * 32767) }
    }
}
