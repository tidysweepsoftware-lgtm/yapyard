// The sound of a call on the iPhone, made by the app itself and not by the web view: only so can YouTube, TikTok or music play beside a call.
// The web view cannot share the phone's sound, so it only carries the voices: one connection inside the phone ("loop") brings the own voice to the
// page and the voices of friends back here. The page passes them on to and from the friends as they are.
import AVFoundation
import WebRTC

final class CallSound: NSObject, RTCPeerConnectionDelegate {
    private let factory: RTCPeerConnectionFactory, device: RTCAudioDevice?
    private var pc: RTCPeerConnection?, mic: RTCAudioTrack?, ready: (() -> Void)?
    /// Volumes by the line ("mid") a voice comes in on: 1 is as it is, 0 silent.
    private var volumes: [String: Double] = [:]
    private static let empty = RTCMediaConstraints(mandatoryConstraints: nil, optionalConstraints: nil)

    /// With a device of its own (only in tests) nothing here touches the phone's sound.
    init(device: RTCAudioDevice? = nil) {
        self.device = device
        RTCInitializeSSL()
        if let device { factory = RTCPeerConnectionFactory(encoderFactory: nil, decoderFactory: nil, audioDevice: device) } else { factory = RTCPeerConnectionFactory() }
        let o = RTCPeerConnectionFactoryOptions(); o.ignoreLoopbackNetworkAdapter = false; factory.setOptions(o)
        super.init()
    }
    /// What the phone's sound is set to: a call that mixes with other apps.
    static func share(toEar ear: Bool) {
        let c = RTCAudioSessionConfiguration.webRTC()
        c.category = AVAudioSession.Category.playAndRecord.rawValue; c.mode = (ear ? AVAudioSession.Mode.voiceChat : .videoChat).rawValue
        c.categoryOptions = ear ? [.allowBluetooth, .allowBluetoothA2DP, .mixWithOthers] : [.allowBluetooth, .allowBluetoothA2DP, .defaultToSpeaker, .mixWithOthers]
        RTCAudioSessionConfiguration.setWebRTC(c)
    }
    /// Answers the page. The answer has all addresses in it, so the page needs nothing more.
    func answer(_ offer: String, done: @escaping (Result<String, Error>) -> Void) {
        if pc == nil {
            let c = RTCConfiguration(); c.sdpSemantics = .unifiedPlan; c.continualGatheringPolicy = .gatherOnce; c.iceServers = []
            pc = factory.peerConnection(with: c, constraints: Self.empty, delegate: self)
            mic = factory.audioTrack(with: factory.audioSource(with: Self.empty), trackId: "mic")
        }
        guard let pc else { done(.failure(NSError(domain: "CallSound", code: 1))); return }
        pc.setRemoteDescription(RTCSessionDescription(type: .offer, sdp: offer)) { [weak self] e in DispatchQueue.main.async {
            guard let self else { return }; if let e { done(.failure(e)); return }
            if let t = pc.transceivers.first, t.sender.track == nil { t.sender.track = self.mic; var x: NSError?; t.setDirection(.sendRecv, error: &x) }
            pc.answer(for: Self.empty) { a, e in
                guard let a else { DispatchQueue.main.async { done(.failure(e ?? NSError(domain: "CallSound", code: 2))) }; return }
                pc.setLocalDescription(a) { e in DispatchQueue.main.async {
                    if let e { done(.failure(e)); return }
                    var told = false; let tell = { guard !told else { return }; told = true; self.ready = nil; self.setVolumes(); done(.success(pc.localDescription?.sdp ?? a.sdp)) }
                    if pc.iceGatheringState == .complete { tell() } else { self.ready = tell; DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: tell) }
                } }
            }
        } }
    }
    func talk(_ on: Bool) { mic?.isEnabled = on }
    func volume(_ mid: String, _ v: Double) { volumes[mid] = v; setVolumes() }
    private func setVolumes() { for t in pc?.transceivers ?? [] { if let v = volumes[t.mid] { (t.receiver.track as? RTCAudioTrack)?.source.volume = v } } }
    /// How loud everybody is right now (0 to 1), the own voice as "mic", and how much came in and went out.
    func levels(_ done: @escaping ([String: Double]) -> Void) {
        guard let pc else { done([:]); return }
        pc.statistics { r in
            var o: [String: Double] = [:]
            for s in r.statistics.values {
                let v = s.values
                if s.type == "media-source", let l = v["audioLevel"] as? NSNumber { o["mic"] = l.doubleValue }
                if s.type == "inbound-rtp", let l = v["audioLevel"] as? NSNumber, let m = v["mid"] as? String { o[m] = l.doubleValue; o["in"] = (o["in"] ?? 0) + ((v["packetsReceived"] as? NSNumber)?.doubleValue ?? 0) }
                if s.type == "outbound-rtp" { o["out"] = (o["out"] ?? 0) + ((v["packetsSent"] as? NSNumber)?.doubleValue ?? 0) }
            }
            DispatchQueue.main.async { done(o) }
        }
    }
    func close() { pc?.close(); pc = nil; mic = nil; ready = nil; volumes = [:] }

    func peerConnection(_ p: RTCPeerConnection, didChange s: RTCIceGatheringState) { if s == .complete { DispatchQueue.main.async { self.ready?() } } }
    func peerConnection(_ p: RTCPeerConnection, didChange s: RTCSignalingState) {}
    func peerConnection(_ p: RTCPeerConnection, didAdd s: RTCMediaStream) {}
    func peerConnection(_ p: RTCPeerConnection, didRemove s: RTCMediaStream) {}
    func peerConnectionShouldNegotiate(_ p: RTCPeerConnection) {}
    func peerConnection(_ p: RTCPeerConnection, didChange s: RTCIceConnectionState) {}
    func peerConnection(_ p: RTCPeerConnection, didGenerate c: RTCIceCandidate) {}
    func peerConnection(_ p: RTCPeerConnection, didRemove c: [RTCIceCandidate]) {}
    func peerConnection(_ p: RTCPeerConnection, didOpen d: RTCDataChannel) {}
}
