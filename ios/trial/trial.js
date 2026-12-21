(() => {
  // ios/kit/trial.js
  var lines = [];
  var P = () => window.Capacitor?.Plugins ?? {};
  var late = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(what + " took too long")), ms))]);
  var put = (ok, name, d) => {
    const l = `TRIAL ${ok ? "ok" : "FAIL"} ${name}${d ? ": " + d : ""}`;
    lines.push(l.slice(6));
    console.log(l);
    document.getElementById("o").textContent = lines.join("\n");
  };
  var t = async (name, f, ms = 12e3) => {
    try {
      put(true, name, String(await late(Promise.resolve().then(f), ms, name) ?? ""));
    } catch (e) {
      put(false, name, `${e?.name ?? ""} ${e?.message ?? e}`);
    }
  };
  var must = (x, m) => {
    if (!x) throw new Error(m);
  };
  (async () => {
    await t("engine", () => `${navigator.userAgent} | ${location.origin} | secure ${isSecureContext} | ${innerWidth}x${innerHeight}`);
    await t("worker", async () => {
      const w = new Worker("trial-worker.js", { type: "module" });
      const r = await new Promise((ok, no) => {
        w.onmessage = (e) => ok(e.data);
        w.onerror = (e) => no(new Error(e.message || "worker did not start"));
      });
      for (const [k, [ok, d]] of Object.entries(r)) put(ok, k, d);
    });
    await t("connection (WebRTC data)", async () => {
      const a = new RTCPeerConnection(), b = new RTCPeerConnection();
      a.onicecandidate = (e) => e.candidate && b.addIceCandidate(e.candidate);
      b.onicecandidate = (e) => e.candidate && a.addIceCandidate(e.candidate);
      const got = new Promise((r) => {
        b.ondatachannel = (e) => {
          e.channel.onmessage = (m2) => r(m2.data);
        };
      }), c = a.createDataChannel("x");
      c.onopen = () => c.send("hello");
      await a.setLocalDescription();
      await b.setRemoteDescription(a.localDescription);
      await b.setLocalDescription();
      await a.setRemoteDescription(b.localDescription);
      const m = await got;
      a.close();
      b.close();
      return m;
    });
    await t("stream formats", () => [...new Set(RTCRtpReceiver.getCapabilities("video").codecs.map((c) => c.mimeType.slice(6)))].join(", "));
    await t("sound formats", () => [...new Set(RTCRtpReceiver.getCapabilities("audio").codecs.map((c) => c.mimeType.slice(6)))].join(", "));
    await t("sound worklet", () => {
      const c = new AudioContext();
      must(c.audioWorklet, "missing");
      return `${c.sampleRate} Hz, ${c.state}, choose speaker ${"setSinkId" in c}`;
    });
    await t("WebAssembly", async () => {
      await WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
      return `simd ${WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]))}`;
    });
    await t("microphone can be asked for", () => must(navigator.mediaDevices?.getUserMedia, "getUserMedia missing"));
    await t("saved settings", () => {
      localStorage.trial = "1";
      must(localStorage.trial === "1", "not kept");
    });
    await t("part Call", async () => {
      const v = await P().Call.version(), o = await P().Call.outputs();
      return `${v.id} ${v.name} | ${o.list.map((x) => x.kind).join(", ")} | now ${o.now}`;
    });
    await t("part Stream", async () => JSON.stringify(await P().Stream.network()));
    await t("part DeviceKey", async () => {
      const a = await P().DeviceKey.create({}), b = await P().DeviceKey.open({ wrapped: a.wrapped });
      must(a.key === b.key && a.wrapped.length === 96, "the key did not come back");
    });
    await t("part Web", async () => {
      const l = await P().Web.lookup({ host: "example.com" }), g = await P().Web.get({ url: "https://example.com/", max: 1e5 });
      must(l.addresses.length && g.status === 200 && atob(g.body).includes("Example"), JSON.stringify(g).slice(0, 80));
      return `${l.addresses.length} addresses`;
    }, 2e4);
    await t("part PrivateCopy", () => P().PrivateCopy.copy({ text: "trial" }));
    console.log("TRIAL done");
  })();
})();
