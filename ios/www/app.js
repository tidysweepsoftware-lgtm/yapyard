(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all2) => {
    for (var name2 in all2)
      __defProp(target, name2, { get: all2[name2], enumerable: true });
  };

  // app/src/ui/file-privacy.js
  async function stagePicked(host4, file, ask4 = (message) => window.confirm(message)) {
    const stage = async (mode) => await host4.stage(file, mode) ?? host4.stageBytes(new Uint8Array(await file.arrayBuffer()), file.name || "picture.png", mode);
    const first = await stage("check");
    if (!first.needsOriginal) return first;
    if (!ask4("Yapyard could not remove private details from this photo. The original may include your location, date and camera details.\n\nSend the original file \u201C" + file.name + "\u201D?"))
      throw Error("Photo skipped. Private details could not be removed.");
    return stage("original");
  }
  function warningText(kind2) {
    if (kind2 === "program-content") return "This file looks like a program, even if its name suggests otherwise.";
    if (kind2 === "archive") return "This archive may contain programs.";
    if (kind2 === "active-document") return "This document may contain active content.";
    return "This file can run commands or install software.";
  }
  function allowAttachment(file, ask4 = (message) => window.confirm(message)) {
    return !file.warning || ask4(warningText(file.warning) + "\nOnly continue if you expected this file and trust the sender.\n\nContinue with \u201C" + file.n + "\u201D?");
  }

  // android/core/host.js
  var worker = new Worker(new URL("./core-worker.js", document.baseURI), { type: "module" });
  var n = 0;
  var waiting = /* @__PURE__ */ new Map();
  var subs = {};
  var ask = (m3, transfer) => new Promise((ok, no) => {
    const id = ++n;
    waiting.set(id, { ok, no });
    worker.postMessage({ ...m3, id }, transfer ?? []);
  });
  var on = (ch) => (fn) => {
    (subs[ch] ??= []).push(fn);
  };
  var emit = (ch, ...a4) => {
    for (const f4 of subs[ch] ?? []) try {
      f4(...a4);
    } catch (e3) {
      console.error(ch, e3);
    }
  };
  worker.onmessage = async ({ data: m3 }) => {
    if (m3.t === "res") {
      const w2 = waiting.get(m3.id);
      waiting.delete(m3.id);
      if (!w2) return;
      if (m3.error !== void 0) w2.no(new Error(m3.error));
      else w2.ok(m3.ok);
    } else if (m3.t === "ev") {
      if (m3.ch === "reload") return location.reload();
      emit(m3.ch, ...m3.a);
    } else if (m3.t === "plugin") {
      try {
        worker.postMessage({ t: "plugin", id: m3.id, ok: await window.Capacitor.Plugins[m3.plugin][m3.name](m3.args) });
      } catch (e3) {
        worker.postMessage({ t: "plugin", id: m3.id, error: String(e3?.message ?? e3) });
      }
    }
  };
  worker.onerror = (e3) => console.error("core worker", e3.message);
  window.host = {
    phone: true,
    linux: false,
    call: (name2, ...args) => ask({ t: "call", name: name2, args }),
    /** A picked file is read into memory for now; big files will be streamed into storage by the app first. */
    stage: async (file, photo = "check") => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      return ask({ t: "stage", o: { bytes, photo, name: String(file.name) } }, [bytes.buffer]);
    },
    stageBytes: (bytes, name2) => ask({ t: "stage", o: { bytes, name: String(name2) } }),
    // The test app (…probe) starts in Direct like the PC's test copies, so older tests need no first-start choice;
    // a test sets localStorage.yapMode = 'ask' to see it, or 'hidden'. The real app always asks the person.
    ready: async () => {
      const id = (await window.Capacitor?.Plugins?.Call?.version?.().catch(() => null))?.id ?? "";
      return ask({ t: "ready", test: id.endsWith(".probe") ? localStorage.yapMode ?? "direct" : null });
    },
    sign: async (bytes) => ask({ t: "sign", bytes }),
    net: (m3) => worker.postMessage({ t: "net", m: m3 }),
    settled: () => ask({ t: "settle" }),
    onNet: on("net"),
    onChanged: on("changed"),
    onLink: on("link"),
    onKey: on("key"),
    onProtect: on("protect"),
    onAudio: on("audio"),
    onHangup: on("hangup"),
    onFront: on("front"),
    onGoto: on("goto"),
    onChime: on("chime"),
    onNews: on("news"),
    onNote: on("note")
  };

  // app/src/ui/presence.js
  var MODES = [["on", "Online"], ["away", "Away"], ["dnd", "Do not disturb"], ["off", "Appear offline"]];
  var NAME = { away: "Away", dnd: "Do not disturb" };
  var there = (p3) => !p3.online ? "Offline" : NAME[p3.state] ?? "Online";
  var line = (p3) => !p3.online || !p3.status ? there(p3) : p3.state ? `${there(p3)} \xB7 ${p3.status}` : p3.status;
  var mine = (me4) => me4.hide ? "Appearing offline" : line({ ...me4, online: true });

  // app/node_modules/preact/dist/preact.mjs
  var n2;
  var t;
  var r;
  var i;
  var f;
  var u;
  var o;
  var e;
  var l;
  var c;
  var a;
  var s;
  var h = /* @__PURE__ */ Symbol.for("pv");
  var p = {};
  var y = [];
  var v = /^m(i|n|o|s|text|space)$/;
  var w = Array.isArray;
  var d = y.slice;
  var _ = Object.assign;
  function g(n4) {
    n4 && n4.parentNode && n4.remove();
  }
  function m(r3, i3, f4, u3, o4) {
    var e3 = { type: r3, props: i3, key: f4, ref: u3, __k: null, __: null, __b: 0, __e: null, __c: null, constructor: h, __v: o4 || ++t, __i: -1, __u: 0 };
    return !o4 && n2.vnode && n2.vnode(e3), e3;
  }
  function $(n4) {
    return n4.children;
  }
  function x(n4, t3) {
    this.props = n4, this.context = t3, this.__g = 0;
  }
  function S(n4, t3) {
    if (null != t3) {
      for (var r3; t3 < n4.__k.length; t3++) if ((r3 = n4.__k[t3]) && r3.__e) return r3.__e;
      if ("function" != typeof n4.type || n4.props.__P) return null;
    }
    return n4.__ && S(n4.__, n4.__i + 1);
  }
  function C(t3) {
    (8 & t3.__g || (t3.__g |= 8, i.push(t3), u++)) && f == n2.debounceRendering || ((f = n2.debounceRendering) || queueMicrotask)(j);
  }
  function j() {
    try {
      for (var t3, r3, e3, l3, c3, a4, s3, p3 = 1; i.length; ) if (n2.__k && n2.__k(), i.length > p3 && i.sort(o), t3 = i.shift(), p3 = i.length, t3 && 8 & t3.__g && (c3 = t3.__P) && (l3 = (r3 = t3.__v).__e, a4 = [], s3 = [], (e3 = _({ constructor: h }, r3)).__v = r3.__v + 1, n2.vnode && n2.vnode(e3), N(c3, e3, r3, t3.__n, c3.namespaceURI, 32 & r3.__u ? [l3] : null, a4, l3 || S(r3), 32 & r3.__u, s3), e3.__v = r3.__v, e3.__.__k[e3.__i] = e3, B(a4, e3, s3), r3.__ = r3.__e = null, e3.__e != l3)) for (; (e3 = e3.__) && e3.__c && !e3.props.__P; ) e3.__e = null, e3.__k.some(function(n4) {
        return n4 && (e3.__e = n4.__e);
      });
    } finally {
      (u = i.length) && (f || queueMicrotask)(j);
    }
  }
  function L(n4, t3, r3, i3, f4, u3, o4, e3, l3, c3, a4) {
    var s3, h3, v3, d3, _3, g3, k2, b = i3.__k || y;
    for (w(t3) || (t3 = [t3]), l3 = H(r3, t3, b, l3, g3 = t3.length), s3 = 0; s3 < g3; s3++) null != (v3 = r3.__k[s3]) && (h3 = ~v3.__i && b[v3.__i] || p, v3.__i = s3, k2 = N(n4, v3, h3, f4, u3, o4, e3, l3, c3, a4), d3 = v3.__e, (h3.ref != v3.ref || 8 & h3.__u) && (h3.ref && E(h3.ref, null, v3, h3), v3.ref && a4.push(v3.ref, v3.__c || d3, v3)), _3 = _3 || d3, !(4 & v3.__u) || v3.__v && l3 && l3 == h3.__e && "function" == typeof v3.type ? "function" == typeof v3.type && void 0 !== k2 ? l3 = k2 : d3 && (l3 = d3.nextSibling) : l3 = I(v3, l3, n4, !h3.__v), h3.__ && (h3.__ = h3.__e = null), v3.__u &= -21);
    return r3.__e = _3, l3;
  }
  function H(n4, t3, r3, i3, f4) {
    var u3, o4, e3, l3, c3, a4, s3, p3, y3, v3 = r3.length, d3 = v3, _3 = 0, g3 = 0, k2 = n4.__k = Array(f4);
    for (u3 = 0; u3 < f4; u3++) null != (o4 = t3[u3]) && "boolean" != typeof o4 && "function" != typeof o4 ? ("object" != typeof o4 || o4.constructor === String ? o4 = k2[u3] = m(null, o4) : w(o4) ? o4 = k2[u3] = m($, { children: o4 }) : o4.constructor === h && o4.__b ? o4 = k2[u3] = m(o4.type, o4.props, o4.key, o4.ref, o4.__v) : k2[u3] = o4, l3 = u3 + _3, o4.__ = n4, o4.__b = n4.__b + 1, e3 = null, ~(c3 = o4.__i = A(o4, r3, l3, d3)) && (d3--, (e3 = r3[c3]) && (e3.__u |= 2)), e3 && e3.__v ? (o4.__u |= 16, c3 == l3 - 1 ? _3-- : c3 == l3 + 1 ? _3++ : c3 != l3 && (c3 > l3 ? _3-- : _3++, g3 = 1)) : (~c3 || (f4 > v3 ? _3-- : f4 < v3 && _3++), "function" != typeof o4.type && (o4.__u |= 4))) : k2[u3] = null;
    if (g3) {
      for (a4 = [], s3 = [], u3 = 0; u3 < f4; u3++) if ((o4 = k2[u3]) && 16 & o4.__u) {
        for (_3 = 0, p3 = a4.length; _3 < p3; ) a4[y3 = _3 + p3 >> 1] < o4.__i ? _3 = y3 + 1 : p3 = y3;
        a4[_3] = o4.__i, s3[u3] = _3 + 1;
      }
      for (_3 = a4.length; u3--; ) s3[u3] && (s3[u3] == _3 ? _3-- : k2[u3].__u |= 4);
    }
    if (d3) for (u3 = 0; u3 < v3; u3++) !(e3 = r3[u3]) || 2 & e3.__u || (e3.__e == i3 && (i3 = S(e3)), F(e3, e3));
    return i3;
  }
  function I(n4, t3, r3, i3) {
    var f4, u3, o4, e3, l3;
    if ("function" == typeof n4.type) {
      if (n4.props.__P) return t3;
      if (f4 = n4.__k) for (u3 = 0; u3 < f4.length; u3++) (o4 = f4[u3]) && (o4.__ = n4, t3 = I(o4, t3, r3, false));
      return t3;
    }
    for (t3 && !t3.parentNode && (t3 = S(n4)) && !t3.parentNode && (t3 = null), e3 = n4.__e, l3 = t3; l3 && 8 == l3.nodeType; ) l3 = l3.nextSibling;
    for (e3 != l3 && (!i3 && r3.moveBefore && e3.parentNode ? r3.moveBefore(e3, t3) : r3.insertBefore(e3, t3 || null)), t3 = e3; (t3 = t3 && t3.nextSibling) && 8 == t3.nodeType && !t3.data.startsWith("$s"); ) ;
    return t3;
  }
  function A(n4, t3, r3, i3) {
    var f4, u3 = n4.key, o4 = n4.type, e3 = t3[r3], l3 = e3 && !(2 & e3.__u);
    if (null === e3 && null == u3 || l3 && u3 == e3.key && o4 == e3.type) return r3;
    if (i3 > (l3 ? 1 : 0)) {
      for (f4 = r3 - 1; f4 >= 0; f4--) if ((e3 = t3[f4]) && !(2 & e3.__u) && u3 == e3.key && o4 == e3.type) return f4;
      for (f4 = r3 + 1; f4 < t3.length; f4++) if ((e3 = t3[f4]) && !(2 & e3.__u) && u3 == e3.key && o4 == e3.type) return f4;
    }
    return -1;
  }
  function O(n4, t3, r3) {
    null == r3 && (r3 = ""), "-" == t3[0] ? n4.setProperty(t3, r3) : n4[t3] = r3;
  }
  function P(n4, t3, r3, i3, f4) {
    var u3, o4;
    if ("style" == t3) if ("string" == typeof r3) n4.style.cssText = r3;
    else {
      if ("string" == typeof i3 && (n4.style.cssText = i3 = ""), i3) for (t3 in i3) r3 && t3 in r3 || O(n4.style, t3);
      if (r3) for (t3 in r3) i3 && r3[t3] === i3[t3] || O(n4.style, t3, r3[t3]);
    }
    else if ("o" == t3[0] && "n" == t3[1]) "function" != typeof r3 && (r3 = null), (n4.__e || (n4.__e = {}))[t3] = r3, r3 && "function" == typeof i3 || (o4 = a[t3] || (a[t3] = T(t3)), (n4.__a || (n4.__a = {}))[t3] = c, u3 = t3 != (t3 = t3.replace(l, "$1")), (t3 = t3.slice(2))[0] < "a" && (t3 = t3.toLowerCase()), r3 ? n4.addEventListener(t3, o4, u3) : n4.removeEventListener(t3, o4, u3));
    else {
      if ("http://www.w3.org/2000/svg" == f4) t3 = t3.replace(/xlink(H|:h)/, "h").replace(/sName$/, "s");
      else if ("width" != t3 && "height" != t3 && "href" != t3 && "list" != t3 && "form" != t3 && "tabIndex" != t3 && "download" != t3 && "rowSpan" != t3 && "colSpan" != t3 && "role" != t3 && "popover" != t3 && t3 in n4) try {
        return void (n4[t3] = null == r3 ? "" : r3);
      } catch (n5) {
      }
      if ("function" == typeof r3) return;
      null == r3 || false === r3 && "-" != t3[4] ? n4.removeAttribute(t3) : n4.setAttribute(t3, "popover" == t3 && 1 == r3 ? "" : r3);
    }
  }
  function T(t3) {
    return function(r3) {
      var i3 = this.__e;
      if (i3) {
        if (i3 = i3[t3], null == r3[e]) r3[e] = c++;
        else if (r3[e] < this.__a[t3]) return;
        return i3(n2.event ? n2.event(r3) : r3);
      }
    };
  }
  function N(t3, r3, i3, f4, u3, o4, e3, l3, c3, a4) {
    var s3, p3, v3, w2, d3, k2, b, m3, M2, C3, j2, H2, I3, q, A3, O3, P6, T2, N3 = r3.type;
    if (r3.constructor !== h) return null;
    128 & i3.__u && (c3 = 32 & i3.__u, s3 = i3.__c.__z) && (r3.__u |= c3, p3 = o4 = [], 8 == s3.nodeType ? l3 = V(s3, o4) : o4.push(s3), l3 = o4[0] || l3), (s3 = n2.__b) && s3(r3);
    n: if ("function" == typeof N3) {
      v3 = e3.length;
      try {
        if (m3 = r3.props, M2 = (s3 = N3.prototype) && s3.render, C3 = (s3 = N3.contextType) && f4[s3.__c], j2 = s3 ? C3 ? C3.props.value : s3.__ : f4, (w2 = i3.__c) ? (r3.__c = w2, 2 & w2.__g && (w2.__g |= 1)) : (M2 ? r3.__c = w2 = new N3(m3, j2) : (r3.__c = w2 = new x(m3, j2), w2.constructor = N3, w2.render = G), C3 && C3.sub(w2), w2.state || (w2.state = {}), w2.__n = f4, w2.__g |= 8, w2.__h = [], w2.__k = []), M2 && (w2.__s || (w2.__s = w2.state), N3.getDerivedStateFromProps && (w2.__s == w2.state && (w2.__s = _({}, w2.__s)), _(w2.__s, N3.getDerivedStateFromProps(m3, w2.__s)))), d3 = w2.props, k2 = w2.state, w2.__v = r3, i3.__c) {
          if (m3 !== d3 && M2 && !N3.getDerivedStateFromProps && w2.componentWillReceiveProps && w2.componentWillReceiveProps(m3, j2), r3.__v == i3.__v && !(8 & w2.__g) || !(4 & w2.__g) && w2.shouldComponentUpdate && false === w2.shouldComponentUpdate(m3, w2.__s, j2)) {
            r3.__v != i3.__v && (w2.props = m3, w2.state = w2.__s, w2.__g &= -9), r3.__e = i3.__e, r3.__k = i3.__k, r3.__k.some(function(n4) {
              n4 && (n4.__ = r3);
            }), y.push.apply(w2.__h, w2.__k), w2.__k = [], w2.__h.length && e3.push(w2), l3 = S(i3);
            break n;
          }
          w2.componentWillUpdate && w2.componentWillUpdate(m3, w2.__s, j2), M2 && w2.componentDidUpdate && w2.__h.push(function() {
            w2.componentDidUpdate(d3, k2, b);
          });
        } else M2 && !N3.getDerivedStateFromProps && w2.componentWillMount && w2.componentWillMount(), M2 && w2.componentDidMount && w2.__h.push(w2.componentDidMount);
        w2.context = j2, w2.props = m3, w2.__P = t3, w2.__g &= -5, H2 = n2.__r, I3 = M2 ? 1 : 25;
        do {
          w2.__g &= -9, H2 && H2(r3), s3 = w2.render(w2.props, w2.state = w2.__s, w2.context);
        } while (8 & w2.__g && --I3);
        M2 && (y.push.apply(w2.__h, w2.__k), w2.__k = []), w2.state = w2.__s, w2.getChildContext && (f4 = _({}, f4, w2.getChildContext())), M2 && i3.__c && w2.getSnapshotBeforeUpdate && (b = w2.getSnapshotBeforeUpdate(d3, k2)), q = s3 && s3.type === $ && null == s3.key ? s3.props.children : s3, m3.__P && (s3 = l3, u3 = (t3 = m3.__P).namespaceURI, c3 = o4 = null, i3.props && i3.props.__P != t3 && (i3.__k.some(function(n4) {
          n4 && F(n4, n4);
        }), i3.__k = null), l3 = i3.__k && S(i3, 0)), l3 = L(t3, q, r3, i3, f4, u3, o4, e3, l3, c3, a4), m3.__P && (r3.__e = null, l3 = s3), r3.__u &= -161, p3 && p3.some(g), w2.__h.length && e3.push(w2), 1 & w2.__g && (w2.__g &= -4);
      } catch (t4) {
        if (e3.length = v3, r3.__v = null, c3 || o4) if (t4 && t4.then) {
          if (r3.__u |= 128 | c3, o4) {
            for (~(P6 = o4.indexOf(l3 || void 0)) || (P6 = o4.length); (T2 = o4[P6 - 1]) && 8 == T2.nodeType; ) P6--;
            for (; P6 < o4.length; P6++) if (T2 = o4[P6]) if (o4[P6] = null, A3) {
              if (T2 == O3) break;
            } else {
              if (8 != T2.nodeType) break;
              T2.data.startsWith("$s") && (O3 = V(A3 = T2));
            }
          }
          if (!A3) {
            for (; l3 && 8 == l3.nodeType && l3.nextSibling; ) l3 = l3.nextSibling;
            A3 = l3;
          }
          (s3 = V(A3 = r3.__c.__z || (r3.__c.__z = A3))) ? (r3.__e = A3, l3 = s3) : r3.__e = l3, l3 = l3 && l3.nextSibling;
        } else o4 && o4.some(g);
        else r3.__e = i3.__e;
        r3.__k || (r3.__k = i3.__k || []), r3.__k.some(function(n4) {
          n4 && (n4.__ = r3);
        }), t4 && t4.then || z(r3), (s3 = i3.__c) && s3.__v != r3 && ((r3.__c = s3).__v = r3), n2.__e(t4, r3, i3);
      }
    } else l3 = r3.__e = D(i3.__e, r3, i3, f4, u3, o4, e3, c3, a4, t3);
    return (s3 = n2.diffed) && s3(r3), l3;
  }
  function V(n4, t3) {
    if (n4 && 8 == n4.nodeType && n4.data.startsWith("$s")) for (var r3 = 1; n4 = n4.nextSibling; ) {
      if (8 == n4.nodeType) {
        if (n4.data.startsWith("$s")) r3++;
        else if (n4.data.startsWith("/$s") && !--r3) return n4;
      }
      t3 && t3.push(n4);
    }
  }
  function z(n4) {
    n4 && (n4.__c && (n4.__c.__g |= 4), n4.__k && n4.__k.some(z));
  }
  function B(t3, r3, i3) {
    for (var f4 = 0; f4 < i3.length; ) E(i3[f4++], i3[f4++], i3[f4++]);
    n2.__c && n2.__c(r3, t3), t3.some(function(r4) {
      try {
        t3 = r4.__h, r4.__h = [], t3.some(function(n4) {
          n4.call(r4);
        });
      } catch (t4) {
        n2.__e(t4, r4.__v);
      }
    });
  }
  function D(t3, r3, i3, f4, u3, o4, e3, l3, c3, a4) {
    var s3, h3, y3, w2, _3, k2, b, m3, M2 = i3.props || p, $2 = r3.props, x3 = r3.type;
    if ("svg" == x3 ? u3 = "http://www.w3.org/2000/svg" : "math" == x3 ? u3 = "http://www.w3.org/1998/Math/MathML" : u3 || (u3 = "http://www.w3.org/1999/xhtml"), o4) {
      for (s3 = 0; s3 < o4.length; s3++) if ((_3 = o4[s3]) && (x3 ? _3.localName == x3 : 3 == _3.nodeType)) {
        t3 = _3, o4[s3] = null;
        break;
      }
    }
    if (!t3) {
      if (m3 = a4.ownerDocument || document, !x3) return m3.createTextNode($2);
      t3 = m3.createElementNS(u3, x3, $2.is ? $2 : a4), l3 && (n2.__m && n2.__m(r3, o4), l3 = false), o4 = null;
    }
    if (x3) {
      if (a4 = "template" == x3 && t3.content || t3, o4 = "textarea" == x3 && null != $2.defaultValue ? null : o4 && d.call(a4.childNodes), !l3 && o4) for (M2 = {}, s3 = 0; s3 < t3.attributes.length; s3++) M2[(_3 = t3.attributes[s3]).name] = _3.value;
      for (s3 in M2) _3 = M2[s3], "dangerouslySetInnerHTML" == s3 ? y3 = _3 : "children" == s3 || s3 in $2 || "value" == s3 && "defaultValue" in $2 || "checked" == s3 && "defaultChecked" in $2 || P(t3, s3, null, _3, u3);
      for (s3 in $2) _3 = $2[s3], "children" == s3 ? w2 = _3 : "dangerouslySetInnerHTML" == s3 ? h3 = _3 : "value" == s3 ? k2 = _3 : "checked" == s3 ? b = _3 : l3 && "function" != typeof _3 || M2[s3] === _3 || P(t3, s3, _3, M2[s3], u3);
      h3 ? (l3 || y3 && (h3.__html == y3.__html || h3.__html == t3.innerHTML) || (t3.innerHTML = h3.__html), r3.__k = []) : (y3 && (t3.textContent = ""), ("foreignObject" == x3 || "http://www.w3.org/1998/Math/MathML" == u3 && v.test(x3)) && (u3 = "http://www.w3.org/1999/xhtml"), L(a4, w2, r3, i3, f4, u3, o4, e3, o4 ? o4[0] : i3.__k && S(i3, 0), l3, c3), o4 && o4.some(g)), l3 && "textarea" != x3 || (s3 = "value", "progress" == x3 && null == k2 ? t3.removeAttribute(s3) : null == k2 || k2 === t3[s3] && ("progress" != x3 || k2) || P(t3, s3, k2, M2[s3], u3), s3 = "checked", null != b && b != t3[s3] && P(t3, s3, b, M2[s3], u3));
    } else M2 === $2 || l3 && t3.data == $2 || (t3.data = $2);
    return t3;
  }
  function E(t3, r3, i3, f4) {
    try {
      "function" == typeof t3 ? r3 ? r3.__x = t3(r3) || 1 : f4 && (f4 = f4.__c || f4.__e) && (r3 = f4.__x) && (f4.__x = null, "function" == typeof r3 ? r3() : t3(null)) : t3.current = r3;
    } catch (t4) {
      n2.__e(t4, i3);
    }
  }
  function F(t3, r3, i3) {
    var f4, u3, o4, e3;
    if (n2.unmount && n2.unmount(t3), !(f4 = t3.ref) || f4.current && f4.current != t3.__e || E(f4, null, r3, t3), f4 = t3.__c) {
      if (f4.componentWillUnmount) try {
        f4.componentWillUnmount();
      } catch (t4) {
        n2.__e(t4, r3);
      }
      f4.__P = f4.__n = null;
    }
    if (f4 = t3.__k) for (e3 = 0; e3 < f4.length; e3++) f4[e3] && F(f4[e3], r3, "function" != typeof t3.type || i3 && !t3.props.__P);
    i3 || ((f4 = t3.__c) && (f4 = f4.__z) && (u3 = V(f4, o4 = [])) && (f4 == t3.__e && o4.some(g), g(u3), g(f4)), g(t3.__e)), t3.__e = t3.__c = t3.__ = null;
  }
  function G(n4, t3, r3) {
    return this.constructor(n4, r3);
  }
  function J(t3, r3) {
    var i3, f4, u3, o4;
    n2.__ && n2.__(t3, r3), 9 == r3.nodeType && (r3 = r3.documentElement), f4 = (i3 = t3 && 32 & t3.__u) ? null : r3.__k, r3.__k = m($, { children: [t3] }), u3 = [], o4 = [], N(r3, r3.__k, f4 || p, p, r3.namespaceURI, f4 ? null : r3.firstChild ? d.call(r3.childNodes) : null, u3, f4 ? f4.__e : r3.firstChild, i3, o4), B(u3, r3.__k, o4), r3.__k.props.children = null;
  }
  n2 = { __e: function(n4, t3, r3, i3) {
    for (var f4, o4, e3; t3 = t3.__; ) if ((f4 = t3.__c) && (t3 = f4.__v) && !(1 & f4.__g)) {
      f4.__g |= 4;
      try {
        if ((e3 = (o4 = f4.constructor) && o4.getDerivedStateFromError) && f4.setState(o4.getDerivedStateFromError(n4)), f4.componentDidCatch && (f4.componentDidCatch(n4, i3 || {}), e3 = 1), e3 && 8 & f4.__g) return void (f4.__g |= 2);
      } catch (t4) {
        n4 = t4;
      }
    }
    throw u = 0, n4;
  } }, t = 0, r = function(n4) {
    return null != n4 && n4.constructor === h;
  }, x.prototype.setState = function(n4, t3) {
    var r3 = this.__s;
    r3 && r3 != this.state || (r3 = this.__s = _({}, this.state)), "function" == typeof n4 && (n4 = n4(_({}, r3), this.props)), n4 && (_(r3, n4), this.__v && (t3 && this.__k.push(t3), C(this)));
  }, x.prototype.forceUpdate = function(n4) {
    this.__v && (this.__g |= 4, n4 && this.__h.push(n4), C(this));
  }, x.prototype.render = $, i = [], u = 0, o = function(n4, t3) {
    return n4.__v.__b - t3.__v.__b;
  }, e = /* @__PURE__ */ Symbol(), l = /(PointerCapture)$|Capture$/i, c = 0, a = {}, s = 0;

  // app/node_modules/preact/hooks/dist/hooks.mjs
  var t2;
  var r2;
  var u2;
  var o2 = Object.is;
  var i2 = 0;
  var f2 = [];
  var c2 = [];
  var e2 = n2;
  var a2 = e2.__r;
  var v2 = e2.diffed;
  var l2 = e2.__c;
  var h2 = e2.unmount;
  function m2(n4) {
    var u3 = t2++;
    e2.__h && e2.__h(r2, u3, i2 || n4), i2 = 0;
    var o4 = r2.__H || (r2.__H = { __: [], __h: [] });
    return o4.__[u3] || (o4.__[u3] = {});
  }
  function s2(n4) {
    return i2 = 1, p2(D2, n4);
  }
  function p2(n4, t3, u3) {
    var i3, f4 = m2(2);
    return f4.t = n4, f4.__c || (f4.__ = [u3 ? u3(t3) : D2(void 0, t3), function(n5) {
      var t4 = (f4.__N || f4.__)[0], r3 = f4.t(t4, n5);
      o2(t4, r3) || (f4.__N = [r3, f4.__[1]], f4.__c.setState({}));
    }], f4.__c = r2, r2.__f || (r2.__f = true, r2.shouldComponentUpdate = (i3 = r2.shouldComponentUpdate, function(n5, t4, r3) {
      var u4 = this.__H;
      if (!u4) return true;
      var f5 = false, c3 = this.props != n5;
      if (u4.__.some(function(n6) {
        n6.__N && (f5 = true, o2(n6.__[0], n6.__N[0]) || (c3 = true));
      }), i3) {
        var e3 = i3.call(this, n5, t4, r3);
        return f5 ? e3 || c3 : e3;
      }
      return !f5 || c3;
    }))), f4.__;
  }
  function y2(n4, t3) {
    var u3 = m2(3);
    !e2.__s && C2(u3.__H, t3) && (u3.__P = true, u3.__ = n4, u3.u = t3, r2.__H.__h.push(u3));
  }
  function d2(n4, t3) {
    var u3 = m2(4);
    !e2.__s && C2(u3.__H, t3) && (u3.__P = false, u3.__ = n4, u3.u = t3, r2.__h.push(u3));
  }
  function _2(n4) {
    return i2 = 5, A2(function() {
      return { current: n4 };
    }, []);
  }
  function A2(n4, t3) {
    var r3 = m2(7);
    return C2(r3.__H, t3) && (r3.__ = n4(), r3.__H = t3), r3.__;
  }
  function x2(n4) {
    for (var t3, r3 = [], u3 = function() {
      try {
        z2(t3);
      } catch (u4) {
        n4 ? e2.__e(u4, { __: (t3 = t3.__P) && t3.__v }) : (t3.__c = function() {
          throw u4;
        }, r3.push(t3));
      }
    }; t3 = c2.shift(); ) u3();
    c2 = r3;
  }
  function O2() {
    var n4;
    do {
      for (x2(1); n4 = f2.shift(); ) {
        var t3 = n4.__H;
        if (n4.__P && t3) try {
          t3.__h.some(z2), t3.__h.some(B2), t3.__h = [];
        } catch (r3) {
          t3.__h = [], e2.__e(r3, n4.__v);
        }
      }
    } while (c2.length);
  }
  e2.__k = x2, e2.__r = function(n4) {
    a2 && a2(n4);
    var u3 = n4.__c, o4 = u3.__H;
    o4 && (r2 == u3 ? u3.__h = [] : (o4.__h.some(z2), o4.__h.some(B2)), o4.__h = [], o4.__.some(function(n5) {
      n5.__N && (n5.__ = n5.__N), n5.u = n5.__N = void 0;
    })), r2 = u3, t2 = 0;
  }, e2.diffed = function(n4) {
    v2 && v2(n4);
    var t3 = n4.__c;
    t3 && t3.__H && (t3.__H.__h.length && k(f2.push(t3)), t3.__H.__.some(function(n5) {
      n5.u && (n5.__H = n5.u);
    })), r2 = null;
  }, e2.__c = function(n4, t3) {
    t3.some(function(n5) {
      try {
        n5.__h.some(z2), n5.__h = n5.__h.filter(function(n6) {
          return !n6.__ || B2(n6);
        });
      } catch (t4) {
        n5.__h = [function() {
          throw t4;
        }];
      }
    }), l2 && l2(n4, t3);
  }, e2.unmount = function(n4) {
    h2 && h2(n4);
    var t3, r3, u3 = n4.__c;
    u3 && u3.__H && (u3.__H.__.some(function(u4) {
      try {
        if (u4.__P && u4.__c) {
          if (void 0 === r3) {
            for (r3 = n4.__; r3 && (!r3.__c || !r3.__c.__P); ) r3 = r3.__;
            r3 = r3 && r3.__c;
          }
          u4.__P = r3, k(c2.push(u4));
        } else z2(u4);
      } catch (n5) {
        t3 = n5;
      }
    }), u3.__H = void 0, t3 && e2.__e(t3, u3.__v));
  };
  var P2 = "function" == typeof requestAnimationFrame;
  function g2(n4) {
    var t3 = function() {
      clearTimeout(r3), P2 && cancelAnimationFrame(u3), setTimeout(n4);
    }, r3 = setTimeout(t3, 35), u3 = P2 && requestAnimationFrame(t3);
  }
  function k(n4) {
    1 != n4 && u2 == e2.requestAnimationFrame || ((u2 = e2.requestAnimationFrame) || g2)(O2);
  }
  function z2(n4) {
    var t3 = n4.__c;
    "function" == typeof t3 && (n4.__c = void 0, t3());
  }
  function B2(n4) {
    n4.__c = n4.__();
  }
  function C2(n4, t3) {
    return !n4 || n4.length != t3.length || t3.some(function(t4, r3) {
      return !o2(t4, n4[r3]);
    });
  }
  function D2(n4, t3) {
    return "function" == typeof t3 ? t3(n4) : t3;
  }

  // app/src/core/format.js
  var ESC = /(?:[\x1b\u241b]|\\e|\\u001b|\\x1b|\\033)\[([\d;]{0,40})m/g;
  var URL_ = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]'*~|]/;
  var MARKS = new RegExp(["\\\\([*_~`|\\\\])", "`([^`\\n]+)`", `(${URL_.source})`, "\\|\\|([^|]+(?:\\|[^|]+)*)\\|\\|", "\\*\\*([^*]+(?:\\*[^*]+)*?\\*?)\\*\\*(?!\\*)", "__([^_]+(?:_[^_]+)*?_?)__(?!_)", "~~([^~]+)~~", "\\*(?![\\s*])([^*\\n]*[^\\s*])\\*(?!\\*)", "(?<![\\w_])_(?![\\s_])([^_\\n]*[^\\s_])_(?![\\w_])"].join("|"), "g");
  var KINDS = [null, "esc", "code", "a", "spoiler", "b", "u", "s", "i", "i"];
  function ansi(x3) {
    const out = [];
    let now8 = {}, at2 = 0;
    const put = (t3) => {
      if (t3) out.push({ ...now8, x: t3 });
    };
    for (const m3 of x3.matchAll(ESC)) {
      put(x3.slice(at2, m3.index));
      at2 = m3.index + m3[0].length;
      for (const n4 of (m3[1] || "0").split(";").map(Number)) {
        if (n4 === 0) now8 = {};
        else if (n4 === 1) now8 = { ...now8, b: true };
        else if (n4 === 4) now8 = { ...now8, u: true };
        else if (n4 === 22) now8 = { ...now8, b: false };
        else if (n4 === 24) now8 = { ...now8, u: false };
        else if (n4 === 39) now8 = { ...now8, c: void 0 };
        else if (n4 === 49) now8 = { ...now8, bg: void 0 };
        else if (n4 >= 30 && n4 <= 37 || n4 >= 90 && n4 <= 97) now8 = { ...now8, c: n4 % 10 };
        else if (n4 >= 40 && n4 <= 47 || n4 >= 100 && n4 <= 107) now8 = { ...now8, bg: n4 % 10 };
      }
    }
    put(x3.slice(at2));
    return out;
  }
  function inline(x3, deep = 0) {
    if (deep > 5) return [x3];
    const out = [];
    let at2 = 0;
    for (const m3 of x3.matchAll(MARKS)) {
      if (m3.index > at2) out.push(x3.slice(at2, m3.index));
      at2 = m3.index + m3[0].length;
      const i3 = m3.findIndex((v3, k2) => k2 > 0 && v3 !== void 0), t3 = KINDS[i3];
      out.push(t3 === "esc" ? m3[i3] : t3 === "code" || t3 === "a" ? { t: t3, x: m3[i3] } : { t: t3, kids: inline(m3[i3], deep + 1) });
    }
    if (at2 < x3.length) out.push(x3.slice(at2));
    return out;
  }
  function lines(x3) {
    const out = [];
    let run = [], quote = [];
    const flush = () => {
      if (run.length) out.push(...inline(run.join("\n")));
      run = [];
    }, endQuote = () => {
      if (quote.length) out.push({ t: "q", kids: inline(quote.join("\n")) });
      quote = [];
    };
    for (const l3 of x3.split("\n")) {
      const q = /^> (.*)$/.exec(l3), h3 = /^(#{1,3}) +(\S.*)$/.exec(l3);
      if (q) {
        flush();
        quote.push(q[1]);
      } else {
        endQuote();
        if (h3) {
          flush();
          out.push({ t: "h" + h3[1].length, kids: inline(h3[2]) });
        } else run.push(l3);
      }
    }
    flush();
    endQuote();
    return out;
  }
  function parse(x3) {
    const out = [];
    let at2 = 0;
    for (const m3 of x3.matchAll(/```(?:([\w+#.-]{1,20})\n)?([\s\S]*?)```/g)) {
      const body = m3[2].replace(/^\n+|\s+$/g, "");
      if (!body) continue;
      const before2 = x3.slice(at2, m3.index).replace(/\n$/, "");
      if (before2) out.push(...lines(before2));
      const lang = (m3[1] ?? "").toLowerCase();
      out.push({ t: "pre", lang, kids: lang === "ansi" ? ansi(body) : [{ x: body }] });
      at2 = m3.index + m3[0].length;
      if (x3[at2] === "\n") at2++;
    }
    if (at2 < x3.length) out.push(...lines(x3.slice(at2)));
    return out;
  }
  var atNames = (names) => new RegExp(`(?<![\\p{L}\\p{N}_@.])@(${[...new Set(names), "everyone"].filter(Boolean).sort((a4, b) => b.length - a4.length).map((n4) => n4.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&")).join("|")})(?![\\p{L}\\p{N}_])`, "giu");

  // app/node_modules/preact/jsx-runtime/dist/jsxRuntime.mjs
  var f3 = /* @__PURE__ */ Symbol.for("pv");
  var o3 = 0;
  function a3(t3, e3, n4, u3, a4, i3) {
    e3 || (e3 = {});
    var c3, l3, p3 = e3;
    if ("ref" in p3 && "function" != typeof t3) for (l3 in p3 = {}, e3) "ref" == l3 ? c3 = e3[l3] : p3[l3] = e3[l3];
    var s3 = { type: t3, props: p3, key: n4, ref: c3, __k: null, __: null, __b: 0, __e: null, __c: null, constructor: f3, __v: --o3, __i: -1, __u: 0 };
    return (a4 || i3) && (s3.__source = a4, s3.__self = i3), n2.vnode && n2.vnode(s3), s3;
  }

  // app/src/ui/base.jsx
  var host2 = window.host;
  var call = host2.call;
  var LINUX = !!host2.linux;
  var OS = LINUX ? "Linux" : "Windows";
  var OWN_SOUND = "Yapyard computer sound";
  var COLORS = ["#d98a5b", "#5b9bd9", "#6bb58a", "#c97fb5", "#c9b45b", "#8d86d6", "#d97070", "#5bb8bd"];
  var SRV = ["#b4552d", "#3f6f8f", "#6a4a9c", "#3f7d58", "#9c3f5d", "#7a6a2c"];
  var hash = (s3) => {
    let h3 = 7;
    for (const c3 of s3) h3 = h3 * 31 + c3.charCodeAt(0) >>> 0;
    return h3;
  };
  var faces = /* @__PURE__ */ new Map();
  var pics = /* @__PURE__ */ new Map();
  var setFaces = (v3) => {
    for (const d3 of v3.dms) faces.set(d3.pub, d3.pic);
    for (const [pub, w2] of Object.entries(v3.server?.who ?? {})) faces.set(pub, w2.pic);
    faces.set(v3.me.pub, v3.me.pic);
  };
  var picUrl = (raw) => "data:image/webp;base64," + raw;
  function usePic(h3) {
    const [, again2] = s2(0);
    y2(() => {
      if (!h3 || pics.has(h3)) return;
      let live2 = true;
      call("picture", h3).then((r3) => {
        if (r3) {
          pics.set(h3, picUrl(r3));
          if (live2) again2((n4) => n4 + 1);
        }
      });
      return () => {
        live2 = false;
      };
    }, [h3]);
    return h3 ? pics.get(h3) ?? "" : "";
  }
  function SrvIcon({ x: x3, s: s3 = 44 }) {
    const src = usePic(x3.pic);
    return /* @__PURE__ */ a3("b", { class: "si", style: { background: src ? void 0 : SRV[hash(x3.id) % SRV.length], "--s": s3 + "px" }, children: src ? /* @__PURE__ */ a3("img", { src, alt: "", draggable: false }) : x3.name ? initials(x3.name) : "\u2026" });
  }
  function Avatar({ id, color = 0, s: s3 = 40, drawn, src }) {
    const pic = usePic(drawn || src !== void 0 ? "" : faces.get(id)), url = src || pic;
    if (url && !drawn) return /* @__PURE__ */ a3("span", { class: "av", style: { "--s": s3 + "px" }, children: /* @__PURE__ */ a3("img", { src: url, alt: "", draggable: false }) });
    const h3 = hash(id || "x"), r3 = h3 % 33 - 16, y3 = (h3 >> 6) % 4, m3 = (h3 >> 9) % 2 ? 4 : 2;
    return /* @__PURE__ */ a3("span", { class: "av", style: { "--s": s3 + "px" }, children: /* @__PURE__ */ a3("svg", { viewBox: "0 0 40 40", "aria-hidden": "true", children: [
      /* @__PURE__ */ a3("rect", { width: "40", height: "40", fill: COLORS[color] ?? COLORS[0] }),
      /* @__PURE__ */ a3("g", { transform: `rotate(${r3} 20 20)`, children: [
        /* @__PURE__ */ a3("rect", { x: "6", y: 9 + y3, width: "29", height: "40", rx: 11 + y3, fill: "#1b1720", opacity: ".82" }),
        /* @__PURE__ */ a3("circle", { cx: "16", cy: 20 + y3, r: "2.3", fill: "#fff" }),
        /* @__PURE__ */ a3("circle", { cx: "26", cy: 20 + y3, r: "2.3", fill: "#fff" }),
        /* @__PURE__ */ a3("path", { d: `M17 ${25.5 + y3}q4 ${m3} 8 0`, stroke: "#fff", "stroke-width": "1.8", fill: "none", "stroke-linecap": "round" })
      ] })
    ] }) });
  }
  var initials = (n4) => {
    const w2 = n4.split(/\s+/).map((x3) => x3.match(/[\p{L}\p{N}]/gu)).filter(Boolean);
    return w2.length ? (w2[0][0] + (w2[1]?.[0] ?? w2[0][1] ?? "")).toUpperCase() : [...new Intl.Segmenter().segment(n4.trim())][0]?.segment ?? "?";
  };
  var time = (t3) => new Date(t3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  var dayKey = (t3) => new Date(t3).toDateString();
  var dayName = (t3) => {
    const d3 = dayKey(t3), n4 = Date.now();
    return d3 === dayKey(n4) ? "Today" : d3 === dayKey(n4 - 864e5) ? "Yesterday" : new Date(t3).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  };
  var Spoiler = ({ children }) => {
    const [on2, setOn] = s2(false);
    return on2 ? /* @__PURE__ */ a3("span", { class: "spo on", children }) : /* @__PURE__ */ a3("button", { type: "button", class: "spo", "aria-label": "Spoiler. Click to show", onClick: () => setOn(true), children: /* @__PURE__ */ a3("span", { "aria-hidden": "true", children }) });
  };
  var tags = (x3, at2) => {
    if (!at2 || !x3.includes("@")) return x3;
    const out = [];
    let n4 = 0;
    for (const m3 of x3.matchAll(at2.re ??= atNames(at2.names))) {
      const k2 = m3[1].toLowerCase();
      out.push(x3.slice(n4, m3.index), /* @__PURE__ */ a3("span", { class: `tag-at ${k2 === "everyone" || k2 === at2.me?.toLowerCase() ? "mine" : ""}`, children: m3[0] }));
      n4 = m3.index + m3[0].length;
    }
    out.push(x3.slice(n4));
    return out;
  };
  var part = (at2) => (p3) => {
    if (typeof p3 === "string") return tags(p3, at2);
    const k2 = p3.kids?.map(p3.t === "pre" ? (c3) => /* @__PURE__ */ a3("span", { class: [c3.c !== void 0 && "c" + c3.c, c3.bg !== void 0 && "k" + c3.bg, c3.b && "cb", c3.u && "cu"].filter(Boolean).join(" ") || void 0, children: c3.x }) : part(at2));
    switch (p3.t) {
      case "a":
        return /* @__PURE__ */ a3("a", { href: p3.x, onClick: (e3) => {
          e3.preventDefault();
          call("open", p3.x);
        }, children: p3.x });
      case "code":
        return /* @__PURE__ */ a3("code", { children: p3.x });
      case "pre":
        return /* @__PURE__ */ a3("code", { class: "pre", children: k2 });
      case "spoiler":
        return /* @__PURE__ */ a3(Spoiler, { children: k2 });
      case "q":
        return /* @__PURE__ */ a3("span", { class: "quo", children: k2 });
      case "h1":
      case "h2":
      case "h3":
        return /* @__PURE__ */ a3("strong", { class: "hd " + p3.t, children: k2 });
      default:
        return /* @__PURE__ */ a3(p3.t, { children: k2 });
    }
  };
  function Text({ x: x3, at: at2 }) {
    return A2(() => parse(x3).map(part(at2)), [x3, at2]);
  }
  var TTL = [[0, "Off"], [3600, "1 hour"], [86400, "1 day"], [604800, "7 days"]];
  var ttlName = (v3) => TTL.find((x3) => x3[0] === v3)?.[1] ?? "Off";
  var TTL_HELP = "New messages disappear for everyone this long after they are sent, with their files. Messages already here keep their own time. Anyone can still take a screenshot or save a file first, and people on an older Yapyard keep them.";
  var writer = (srv, m3) => m3.old !== void 0 ? { id: "discord " + m3.old, name: m3.old, color: hash(m3.old) % COLORS.length, old: true } : { id: m3.by, ...srv.who[m3.by] ?? { name: "?", color: 0 } };

  // app/node_modules/@trystero-p2p/core/dist/primitives.mjs
  var encoder = /* @__PURE__ */ new TextEncoder();
  var decoder = /* @__PURE__ */ new TextDecoder();
  var libName = "Trystero";
  var libId = "trystero";
  var domainTag = (name2, version) => `${libId}:${name2}:v${version}`;
  var socketInitialFailureSymbol = /* @__PURE__ */ Symbol.for(`${libId}.socketInitialFailure`);
  var pluginSlotSymbol = /* @__PURE__ */ Symbol.for(`${libId}.slot`);
  var mkErr = (msg) => /* @__PURE__ */ new Error(`${libName}: ${msg}`);
  var unreachable = (x3) => {
    throw mkErr(x3);
  };
  var toJson = JSON.stringify;
  var fromJson = (s3) => {
    try {
      return JSON.parse(s3);
    } catch {
      throw mkErr(`failed to parse JSON (${s3.length} bytes)`);
    }
  };
  var encodeBytes = (txt) => encoder.encode(txt);
  var encodeBytesInto = (txt, dest) => encoder.encodeInto(txt, dest);
  var utf8ByteLength = (txt) => {
    let bytes = 0;
    for (let i3 = 0; i3 < txt.length; i3++) {
      const code = txt.charCodeAt(i3);
      if (code < 128) bytes += 1;
      else if (code < 2048) bytes += 2;
      else if (code >= 55296 && code <= 56319 && i3 + 1 < txt.length && (txt.charCodeAt(i3 + 1) & 64512) === 56320) {
        bytes += 4;
        i3++;
      } else bytes += 3;
    }
    return bytes;
  };
  var decodeBytes = (buf) => decoder.decode(buf);
  var b64UrlEncodeOpts = {
    alphabet: "base64url",
    omitPadding: true
  };
  var b64UrlDecodeOpts = { alphabet: "base64url" };
  var nativeToBase64 = Uint8Array.prototype.toBase64;
  var nativeFromBase64 = Uint8Array.fromBase64;
  var toBase64Url = typeof nativeToBase64 === "function" ? (bytes) => nativeToBase64.call(bytes, b64UrlEncodeOpts) : (bytes) => {
    let bin = "";
    for (let i3 = 0; i3 < bytes.byteLength; i3++) bin += String.fromCharCode(bytes[i3]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  };
  var fromBase64Url = typeof nativeFromBase64 === "function" ? (b64url) => nativeFromBase64(b64url, b64UrlDecodeOpts) : (b64url) => {
    const padded = b64url.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(padded + "=".repeat((4 - padded.length % 4) % 4));
    const out = new Uint8Array(bin.length);
    for (let i3 = 0; i3 < bin.length; i3++) out[i3] = bin.charCodeAt(i3);
    return out;
  };
  var base62Alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  var base64UrlRe = /^[A-Za-z0-9_-]+$/;
  var bytesToBigInt = (bytes) => {
    let res = 0n;
    for (const b of bytes) res = res << 8n | BigInt(b);
    return res;
  };
  var bytesMatch = (a4, b) => {
    if (a4.byteLength !== b.byteLength) return false;
    for (let i3 = 0; i3 < a4.byteLength; i3++) if (a4[i3] !== b[i3]) return false;
    return true;
  };
  var hash32 = (str) => {
    const bytes = encodeBytes(str);
    let h3 = 2166136261;
    for (let i3 = 0; i3 < bytes.byteLength; i3++) h3 = Math.imul(h3 ^ bytes[i3], 16777619);
    h3 ^= h3 >>> 16;
    h3 = Math.imul(h3, 2246822507);
    h3 ^= h3 >>> 13;
    h3 = Math.imul(h3, 3266489909);
    return (h3 ^ h3 >>> 16) >>> 0;
  };
  var createBoundedCache = (maxSize = 4096) => {
    const map = /* @__PURE__ */ new Map();
    return {
      get size() {
        return map.size;
      },
      get: (key2) => {
        if (!map.has(key2)) return;
        const value = map.get(key2);
        map.delete(key2);
        map.set(key2, value);
        return value;
      },
      has: (key2) => map.has(key2),
      set: (key2, value) => {
        if (map.has(key2)) map.delete(key2);
        else if (map.size >= maxSize) {
          const oldest = map.keys().next().value;
          if (oldest !== void 0) map.delete(oldest);
        }
        map.set(key2, value);
      },
      delete: (key2) => map.delete(key2),
      clear: () => map.clear(),
      keys: () => [...map.keys()],
      entries: () => [...map.entries()]
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/emitter.mjs
  var noOp = () => {
  };
  var logHandlerErr = (kind2, err) => console.error(`${libName} ${kind2} error:`, err);
  var createEventEmitter = (kind2, onActiveChange) => {
    const subs8 = /* @__PURE__ */ new Set();
    let clearEpoch = 0;
    const invoke = (handler, args) => {
      try {
        const res = handler(...args);
        if (res && typeof res.then === "function") Promise.resolve(res).catch((err) => logHandlerErr(kind2, err));
      } catch (err) {
        logHandlerErr(kind2, err);
      }
    };
    return [
      (handler, options, getReplayItems) => {
        if (typeof handler !== "function") throw mkErr(`${kind2.endsWith("handler") ? kind2 : `${kind2} handler`} must be a function`);
        const signal = options?.signal;
        if (signal?.aborted) return noOp;
        const once = Boolean(options?.once);
        const abortCleanup = signal ? new AbortController() : null;
        let state3;
        const unsub = () => {
          switch (state3.phase) {
            case "closed":
              return;
            case "replaying": {
              const cleanup = state3.abortCleanup;
              state3 = { phase: "closed" };
              cleanup?.abort();
              return;
            }
            case "live": {
              const { entry: liveEntry, abortCleanup: cleanup } = state3;
              state3 = { phase: "closed" };
              cleanup?.abort();
              if (subs8.delete(liveEntry) && subs8.size === 0) onActiveChange?.(false);
              return;
            }
            default:
              unreachable(state3);
          }
        };
        const entry = [(...args) => {
          if (state3.phase !== "live") return;
          if (once) unsub();
          invoke(handler, args);
        }, unsub];
        const activateAfterReplay = () => {
          switch (state3.phase) {
            case "replaying": {
              if (state3.epoch !== clearEpoch) {
                unsub();
                return;
              }
              const wasEmpty = subs8.size === 0;
              state3 = {
                phase: "live",
                entry,
                abortCleanup: state3.abortCleanup
              };
              subs8.add(entry);
              if (wasEmpty) onActiveChange?.(true);
              return;
            }
            case "live":
            case "closed":
              return;
            default:
              unreachable(state3);
          }
        };
        state3 = {
          phase: "replaying",
          epoch: clearEpoch,
          abortCleanup
        };
        if (abortCleanup && signal) signal.addEventListener("abort", unsub, {
          once: true,
          signal: abortCleanup.signal
        });
        if (options?.replay && getReplayItems) {
          const currentPhase = () => state3;
          for (const item of getReplayItems()) {
            const cur = currentPhase();
            if (cur.phase !== "replaying" || cur.epoch !== clearEpoch) {
              unsub();
              break;
            }
            if (once) unsub();
            invoke(handler, item);
          }
        }
        activateAfterReplay();
        return unsub;
      },
      (...args) => {
        for (const sub2 of Array.from(subs8)) sub2[0](...args);
      },
      () => {
        clearEpoch++;
        for (const sub2 of Array.from(subs8)) sub2[1]();
      },
      () => subs8.size > 0
    ];
  };
  var initSingleHandler = (name2, onChange) => {
    let current = null;
    return [
      (handler, options) => {
        if (typeof handler !== "function") throw mkErr(`${name2} handler must be a function`);
        const signal = options?.signal;
        if (signal?.aborted) return noOp;
        if (current) throw mkErr(`${name2} handler already registered; unsubscribe first`);
        const once = Boolean(options?.once);
        const abortCleanup = signal ? new AbortController() : null;
        let active = true;
        const unsub = () => {
          if (!active) return;
          active = false;
          abortCleanup?.abort();
          if (current?.[1] === unsub) {
            current = null;
            onChange?.(null);
          }
        };
        const call3 = ((...args) => {
          if (!active) return;
          if (once) unsub();
          return handler(...args);
        });
        current = [call3, unsub];
        if (abortCleanup && signal) signal.addEventListener("abort", unsub, {
          once: true,
          signal: abortCleanup.signal
        });
        onChange?.(call3);
        return unsub;
      },
      () => current?.[0] ?? null,
      () => current?.[1]()
    ];
  };

  // app/node_modules/@trystero-p2p/core/dist/utils.mjs
  var lockMethods = (target, methodNames) => {
    for (const name2 of methodNames) {
      const fn = target[name2];
      Object.defineProperty(target, name2, {
        get: () => fn,
        set: () => {
          throw new TypeError(`${libName}: ${name2} is a method; call ${name2}(handler), which returns an unsubscribe function`);
        },
        enumerable: true,
        configurable: true
      });
    }
    return target;
  };
  var authMetaKey = `__${libId}Auth`;
  var cmpStr = (a4, b) => a4 < b ? -1 : a4 > b ? 1 : 0;
  var warn = (msg) => console.warn(`${libName}: ${msg}`);
  var warnNoPeer = (id) => warn(`no peer with id ${id} found`);
  var warnEphemeralAdmin = () => warn("roles({selfAsAdmin: true}) with an ephemeral identity orphans the room on close; use identity: 'local' or an imported UserIdentity");
  var logErr = (kind2, err) => console.error(`${libName} ${kind2} error:`, err);
  var logActionHandlerErr = (err) => logErr("action handler", err);
  var peerDisconnectedMsg = "peer disconnected";
  var peerDisconnectedErr = /* @__PURE__ */ mkErr(peerDisconnectedMsg);
  var peerBannedMsg = "peer banned";
  var peerBannedErr = /* @__PURE__ */ mkErr(peerBannedMsg);
  var mkBannedErr = (reason, peerId) => ({
    code: "banned",
    message: reason ? `${peerBannedMsg}: ${reason}` : peerBannedMsg,
    ...reason !== void 0 ? { reason } : {},
    ...peerId ? { peerId } : {}
  });
  var peerLeftRoomErr = /* @__PURE__ */ mkErr("peer left room");
  var roomLeftErr = /* @__PURE__ */ mkErr("room left");
  var roomFullMsg = "room full";
  var roomFullErr = /* @__PURE__ */ mkErr(roomFullMsg);
  var operationAbortedMsg = "operation aborted";
  var insufficientAuthPrefix = "insufficient authority";
  var invalidP256KeyErr = /* @__PURE__ */ mkErr("invalid ECDSA P-256 public key");
  var posSafeIntErr = (name2) => mkErr(`${name2} must be a positive safe integer`);
  var requiresRolesErr = (feature) => mkErr(`${feature} requires roles() in joinRoom config`);
  var selfCertRoomRolesErr = /* @__PURE__ */ requiresRolesErr("self-certifying room ID");
  var actionRedefinedErr = (type) => mkErr(`action type "${type}" cannot be redefined`);
  var invalidActionMsg = (what2) => `invalid action ${what2}`;
  var noActivePeerMsg = (id) => `no active peer with id ${id}`;
  var requiredErr = (field) => mkErr(`${field} is required`);
  var { floor } = Math;
  var alloc = (n4, f4) => Array(n4).fill(void 0).map(f4);
  var base62UnbiasedLimit = 248;
  var genId = (n4) => {
    if (n4 <= 0) return "";
    const buf = new Uint8Array(Math.ceil(n4 * 1.15) + 4);
    let out = "";
    while (out.length < n4) {
      crypto.getRandomValues(buf);
      for (let i3 = 0; i3 < buf.byteLength && out.length < n4; i3++) {
        const b = buf[i3];
        if (b < base62UnbiasedLimit) out += base62Alphabet[b % 62];
      }
    }
    return out;
  };
  var all = /* @__PURE__ */ Promise.all.bind(Promise);
  var isBrowser = typeof window !== "undefined";
  var entries = Object.entries;
  var fromEntries = Object.fromEntries;
  var keys = Object.keys;
  var values = Object.values;
  var noOp2 = () => {
  };
  var candidateType = "candidate";
  var resetTimer = (timer3) => {
    if (timer3 !== null && timer3 !== void 0) clearTimeout(timer3);
    return null;
  };
  var unrefTimer = (t3) => {
    t3?.unref?.();
  };
  var toErrorMessage = (reason, fallback) => {
    if (reason instanceof Error && reason.message) return reason.message;
    if (typeof reason === "string" && reason) return reason;
    return toJson(reason ?? fallback);
  };
  var toError = (reason, fallback) => reason instanceof Error ? reason : mkErr(toErrorMessage(reason, fallback));
  var topicPath = (...parts2) => toJson(parts2);
  var shuffle = (xs, seed) => {
    const a4 = [...xs];
    let state3 = (Math.trunc(seed) || 1) >>> 0;
    const rand = () => {
      state3 = state3 + 1831565813 >>> 0;
      let t3 = Math.imul(state3 ^ state3 >>> 15, 1 | state3);
      t3 = t3 + Math.imul(t3 ^ t3 >>> 7, 61 | t3) ^ t3;
      return ((t3 ^ t3 >>> 14) >>> 0) / 4294967296;
    };
    let i3 = a4.length;
    while (i3) {
      const j2 = floor(rand() * i3--);
      const tmp = a4[i3];
      a4[i3] = a4[j2];
      a4[j2] = tmp;
    }
    return a4;
  };
  var strToNum = (str, limit2 = Number.MAX_SAFE_INTEGER) => hash32(str) % limit2;
  var protocolViolations = /* @__PURE__ */ new WeakSet();
  var markProtocolViolation = (err) => {
    protocolViolations.add(err);
    return err;
  };
  var mkViolationErr = (msg) => markProtocolViolation(mkErr(msg));
  var userIdRegex = /* @__PURE__ */ new RegExp(`^[0-9A-Za-z]{${22}}$`);
  var selfCertifyingRoomRegex = /* @__PURE__ */ new RegExp(`^(.+)~([0-9A-Za-z]{${22}})$`);
  var splitSelfCertRoom = (roomId) => {
    const match = selfCertifyingRoomRegex.exec(roomId);
    return match?.[1] && match[2] ? [match[1], match[2]] : [roomId, null];
  };
  var formatSelfCertifyingRoomId = (base, userId) => `${splitSelfCertRoom(base)[0]}~${userId}`;
  var toPayloadSource = (data) => {
    if (typeof Blob !== "undefined" && data instanceof Blob) return [2, data];
    if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) return [2, data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength)];
    const isText = typeof data === "string";
    return [isText ? 0 : 1, encodeBytes(isText ? data : toJson(data))];
  };
  var hasIceUrl = (servers, pattern) => servers.some(({ urls: urls2 }) => [urls2].flat().some((url) => pattern.test(url)));
  var isObj = (v3) => Boolean(v3 && typeof v3 === "object" && !Array.isArray(v3));
  var isStr = (v3) => typeof v3 === "string" && v3.length > 0;
  var isPosSafeInt = (n4) => typeof n4 === "number" && Number.isSafeInteger(n4) && n4 > 0;
  var isValidSig = (s3) => typeof s3 === "string" && s3.length >= 64 && s3.length <= 128;
  var validateRoleCertificateShape = (c3) => isObj(c3) && c3["v"] === 1 && isStr(c3["certId"]) && isStr(c3["issuerPubKey"]) && isStr(c3["subUserId"]) && isStr(c3["appId"]) && isStr(c3["roomId"]) && Array.isArray(c3["roles"]) && c3["roles"].length > 0 && c3["roles"].every(isStr) && isPosSafeInt(c3["seq"]) && isPosSafeInt(c3["iat"]) && isValidSig(c3["sig"]);
  var createWindowCounter = (maxEntries, limit2, windowMs = 3e4) => {
    const map = createBoundedCache(maxEntries);
    return [
      (id) => {
        const now8 = Date.now();
        let cur = map.get(id);
        if (!cur || now8 - cur[1] > windowMs) {
          cur = [0, now8];
          map.set(id, cur);
        }
        return ++cur[0] >= limit2;
      },
      (id) => {
        map.delete(id);
      },
      (id) => {
        const cur = map.get(id);
        return Boolean(cur && Date.now() - cur[1] <= windowMs && cur[0] >= limit2);
      }
    ];
  };

  // app/node_modules/@trystero-p2p/core/dist/anti-entropy.mjs
  var defaultFanout = 2;
  var defaultPullTimeoutMs = 1500;
  var defaultPeriodicIntervalMs = 15e3;
  var defaultMaxPages = 32;
  var timeoutCooldownMs = 1e4;
  var isValidSyncCursor = (c3) => c3 === void 0 || typeof c3 === "string" && c3.length <= 512;
  var hashWithSeed = (value, seed) => {
    let h3 = (2166136261 ^ seed) >>> 0;
    for (let i3 = 0; i3 < value.length; i3++) {
      h3 ^= value.charCodeAt(i3);
      h3 = Math.imul(h3, 16777619) >>> 0;
    }
    return h3;
  };
  var occupiesFanoutSlot = (state3) => state3.phase === "in-flight" || state3.phase === "completed";
  var createAntiEntropySync = ({ fanout = defaultFanout, pullTimeoutMs = defaultPullTimeoutMs, periodicIntervalMs = defaultPeriodicIntervalMs, maxPages = defaultMaxPages, canSync = () => true, getDirectPeers, isPeerSendable, sendPull }) => {
    const seed = crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(1))[0];
    const peerStates = /* @__PURE__ */ new Map();
    let schedulerPhase = "active";
    let periodicCursor = 0;
    const countCompleted = () => {
      let count3 = 0;
      for (const state3 of peerStates.values()) if (state3.phase === "completed") count3++;
      return count3;
    };
    const countActiveOrCompleted = () => {
      let count3 = 0;
      for (const state3 of peerStates.values()) if (occupiesFanoutSlot(state3)) count3++;
      return count3;
    };
    const hasInFlight = () => {
      for (const state3 of peerStates.values()) if (state3.phase === "in-flight") return true;
      return false;
    };
    const clearPeerState = (peerId) => {
      const cur = peerStates.get(peerId);
      if (!cur) return;
      switch (cur.phase) {
        case "in-flight":
          resetTimer(cur.timer);
          peerStates.delete(peerId);
          return;
        case "completed":
        case "cooldown":
          peerStates.delete(peerId);
          return;
        default:
          unreachable(cur);
      }
    };
    const isCoolingDown = (peerId, now8) => {
      const cur = peerStates.get(peerId);
      if (cur?.phase !== "cooldown") return false;
      if (now8 >= cur.until) {
        peerStates.delete(peerId);
        return false;
      }
      return true;
    };
    const selectRankedPeers = (skipCooldown = true) => {
      const now8 = Date.now();
      return getDirectPeers().filter((id) => isPeerSendable(id) && (!skipCooldown || !isCoolingDown(id, now8))).map((id) => [id, hashWithSeed(id, seed)]).sort((a4, b) => a4[1] - b[1] || cmpStr(a4[0], b[0])).map(([id]) => id);
    };
    const transitionFailedPull = (peerId, pullId) => {
      const cur = peerStates.get(peerId);
      if (schedulerPhase === "closed" || cur?.phase !== "in-flight" || cur.pullId !== pullId) return;
      resetTimer(cur.timer);
      if (isPeerSendable(peerId)) peerStates.set(peerId, {
        phase: "cooldown",
        until: Date.now() + timeoutCooldownMs
      });
      else peerStates.delete(peerId);
      if (countCompleted() < fanout) fillFanout();
    };
    const makePullTimer = (peerId, pullId) => {
      const timer3 = setTimeout(() => transitionFailedPull(peerId, pullId), pullTimeoutMs);
      unrefTimer(timer3);
      return timer3;
    };
    const startPull = (peerId, cursor, pages = 0, preserveStaleDigest = false) => {
      if (schedulerPhase === "closed" || !canSync() || pages >= maxPages || !isPeerSendable(peerId)) {
        clearPeerState(peerId);
        return false;
      }
      const prev = peerStates.get(peerId);
      if (prev?.phase === "in-flight") resetTimer(prev.timer);
      const pullId = /* @__PURE__ */ Symbol();
      const timer3 = makePullTimer(peerId, pullId);
      peerStates.set(peerId, {
        phase: "in-flight",
        pullId,
        timer: timer3,
        pages: pages + 1,
        staleDigest: preserveStaleDigest
      });
      Promise.resolve().then(() => sendPull(peerId, cursor)).catch(() => transitionFailedPull(peerId, pullId));
      return true;
    };
    const fillFanout = () => {
      if (schedulerPhase === "closed" || !canSync()) return;
      let activeOrCompleted = countActiveOrCompleted();
      for (const candidate of selectRankedPeers()) {
        if (activeOrCompleted >= fanout) break;
        if (!peerStates.has(candidate) && startPull(candidate)) activeOrCompleted++;
      }
    };
    const pullPeer = (peerId, force = false) => {
      if (schedulerPhase === "closed" || !canSync()) return;
      const cur = peerStates.get(peerId);
      if (!cur) {
        startPull(peerId);
        return;
      }
      switch (cur.phase) {
        case "in-flight":
          if (force && !cur.staleDigest) peerStates.set(peerId, {
            ...cur,
            staleDigest: true
          });
          return;
        case "completed":
          if (force) startPull(peerId);
          return;
        case "cooldown":
          startPull(peerId);
          return;
        default:
          unreachable(cur);
      }
    };
    const onSyncPage = (fromPeerId, nextCursor) => {
      const cur = peerStates.get(fromPeerId);
      if (schedulerPhase === "closed" || cur?.phase !== "in-flight") return;
      if (nextCursor && cur.pages < maxPages) {
        startPull(fromPeerId, nextCursor, cur.pages, cur.staleDigest);
        return;
      }
      resetTimer(cur.timer);
      if (cur.staleDigest) {
        peerStates.delete(fromPeerId);
        startPull(fromPeerId);
        return;
      }
      peerStates.set(fromPeerId, { phase: "completed" });
    };
    const onPeerJoined = (peerId, forcePull = false) => {
      if (schedulerPhase === "closed") return;
      const cur = peerStates.get(peerId);
      if (cur?.phase === "in-flight") {
        if (!cur.staleDigest) peerStates.set(peerId, {
          ...cur,
          staleDigest: true
        });
      } else peerStates.delete(peerId);
      if (forcePull) pullPeer(peerId, true);
      fillFanout();
    };
    const onPeerDisconnected = (peerId) => {
      clearPeerState(peerId);
      if (schedulerPhase !== "closed" && countCompleted() < fanout) fillFanout();
    };
    const scheduleRepull = () => {
      if (schedulerPhase !== "active" || getDirectPeers().length === 0) return;
      schedulerPhase = "repull-queued";
      queueMicrotask(() => {
        if (schedulerPhase !== "repull-queued") return;
        schedulerPhase = "active";
        if (!canSync()) return;
        for (const [pid, state3] of peerStates) switch (state3.phase) {
          case "completed":
            peerStates.delete(pid);
            break;
          case "in-flight":
            if (!state3.staleDigest) peerStates.set(pid, {
              ...state3,
              staleDigest: true
            });
            break;
          case "cooldown":
            break;
          default:
            unreachable(state3);
        }
        fillFanout();
      });
    };
    const periodicTimer = periodicIntervalMs > 0 ? setInterval(() => {
      if (schedulerPhase === "closed" || !canSync() || hasInFlight()) return;
      let ranked = selectRankedPeers();
      if (ranked.length === 0) ranked = selectRankedPeers(false);
      if (ranked.length === 0) return;
      const pick = ranked[periodicCursor++ % ranked.length];
      startPull(pick);
    }, periodicIntervalMs) : void 0;
    unrefTimer(periodicTimer);
    const destroy = () => {
      schedulerPhase = "closed";
      if (periodicTimer !== void 0) clearInterval(periodicTimer);
      for (const state3 of peerStates.values()) if (state3.phase === "in-flight") resetTimer(state3.timer);
      peerStates.clear();
    };
    return {
      pullPeer,
      onSyncPage,
      onPeerJoined,
      onPeerDisconnected,
      scheduleRepull,
      isPullInFlight: (peerId) => peerStates.get(peerId)?.phase === "in-flight",
      destroy
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/crypto.mjs
  var ecdsaKeyAlgo = {
    name: "ECDSA",
    namedCurve: "P-256"
  };
  var ecdsaSignAlgo = {
    name: "ECDSA",
    hash: "SHA-256"
  };
  var algo = "AES-GCM";
  var gcmIvBytes = 12;
  var hmacAlgo = "HMAC";
  var pbkdf2Iterations = 6e5;
  var emptyHkdfSalt = /* @__PURE__ */ new Uint8Array(32);
  var roomAesInfo = /* @__PURE__ */ encodeBytes(domainTag("room-aes", 3));
  var roomHmacInfo = /* @__PURE__ */ encodeBytes(domainTag("room-hmac", 3));
  var topicHashCache = /* @__PURE__ */ createBoundedCache(4096);
  var derivedRoomKeysCache = /* @__PURE__ */ createBoundedCache(64);
  var p256N = 115792089210356248762697446949407573529996955224135760342422259061068512044369n;
  var p256HalfN = p256N >> 1n;
  var normalizeLowSP256Signature = (sig) => {
    if (sig.byteLength !== 64) return sig;
    const s3 = bytesToBigInt(sig.subarray(32, 64));
    if (s3 <= p256HalfN) return sig;
    const out = sig.slice();
    let lowS = p256N - s3;
    for (let i3 = 63; i3 >= 32; i3--) {
      out[i3] = Number(lowS & 255n);
      lowS >>= 8n;
    }
    return out;
  };
  var isLowSP256Signature = (sig) => {
    if (sig.byteLength !== 64) return false;
    const r3 = bytesToBigInt(sig.subarray(0, 32));
    const s3 = bytesToBigInt(sig.subarray(32, 64));
    return r3 > 0n && r3 < p256N && s3 > 0n && s3 <= p256HalfN;
  };
  var sha256 = async (input) => new Uint8Array(await crypto.subtle.digest("SHA-256", typeof input === "string" ? encodeBytes(input) : input));
  var ecdsaSign = async (privateKey, data) => normalizeLowSP256Signature(new Uint8Array(await crypto.subtle.sign(ecdsaSignAlgo, privateKey, data)));
  var ecdsaVerify = (publicKey, sig, data) => crypto.subtle.verify(ecdsaSignAlgo, publicKey, sig, data);
  var hashTopic = async (str) => {
    const cached = topicHashCache.get(str);
    if (cached !== void 0) return cached;
    const digest = toBase64Url(await sha256(str));
    topicHashCache.set(str, digest);
    return digest;
  };
  var derivePasswordRoomKeys = (secret, appId, roomId) => {
    const cacheKey = toJson([
      secret,
      appId,
      roomId
    ]);
    const existing = derivedRoomKeysCache.get(cacheKey);
    if (existing) return existing;
    const deriveP = (async () => {
      const [baseKey, salt] = await Promise.all([crypto.subtle.importKey("raw", encodeBytes(secret), "PBKDF2", false, ["deriveBits"]), sha256(toJson([
        domainTag("pbkdf2-master", 3),
        appId,
        roomId
      ]))]);
      const masterBits = new Uint8Array(await crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt,
        iterations: pbkdf2Iterations,
        hash: "SHA-256"
      }, baseKey, 256));
      try {
        const hkdfKey = await crypto.subtle.importKey("raw", masterBits, "HKDF", false, ["deriveKey"]);
        const [aesKey, hmacKey] = await Promise.all([crypto.subtle.deriveKey({
          name: "HKDF",
          hash: "SHA-256",
          salt: emptyHkdfSalt,
          info: roomAesInfo
        }, hkdfKey, {
          name: algo,
          length: 256
        }, false, ["encrypt", "decrypt"]), crypto.subtle.deriveKey({
          name: "HKDF",
          hash: "SHA-256",
          salt: emptyHkdfSalt,
          info: roomHmacInfo
        }, hkdfKey, {
          name: hmacAlgo,
          hash: "SHA-256",
          length: 256
        }, false, ["sign", "verify"])]);
        return {
          aesKey,
          hmacKey
        };
      } finally {
        masterBits.fill(0);
      }
    })();
    deriveP.catch(() => {
      derivedRoomKeysCache.delete(cacheKey);
    });
    derivedRoomKeysCache.set(cacheKey, deriveP);
    return deriveP;
  };
  var genKey = async (secret, appId, roomId) => {
    if (!secret) {
      const aesRaw = await sha256(toJson([
        domainTag("room-aes", 3),
        appId,
        roomId
      ]));
      return crypto.subtle.importKey("raw", aesRaw, { name: algo }, false, ["encrypt", "decrypt"]);
    }
    return (await derivePasswordRoomKeys(secret, appId, roomId)).aesKey;
  };
  var gcmParams = (iv, aad) => aad === void 0 ? {
    name: algo,
    iv
  } : {
    name: algo,
    iv,
    additionalData: encodeBytes(aad)
  };
  var encrypt = async (keyP, plaintext, aad) => {
    const iv = crypto.getRandomValues(new Uint8Array(gcmIvBytes));
    const ct = new Uint8Array(await crypto.subtle.encrypt(gcmParams(iv, aad), await keyP, encodeBytes(plaintext)));
    const packed = new Uint8Array(gcmIvBytes + ct.byteLength);
    packed.set(iv, 0);
    packed.set(ct, gcmIvBytes);
    return toBase64Url(packed);
  };
  var decrypt = async (keyP, raw, aad) => {
    if (typeof raw !== "string" || !base64UrlRe.test(raw)) throw mkErr("invalid ciphertext");
    const packed = fromBase64Url(raw);
    if (packed.byteLength < 28 || toBase64Url(packed) !== raw) throw mkErr("invalid ciphertext");
    return decodeBytes(await crypto.subtle.decrypt(gcmParams(packed.subarray(0, gcmIvBytes), aad), await keyP, packed.subarray(gcmIvBytes)));
  };

  // app/node_modules/@trystero-p2p/core/dist/identity-idb.mjs
  var lockPrefix = `${libId}:user_identity:v1:`;
  var idbDbName = `${libId}_identity_v1`;
  var idbStoreName = "identities";
  var idbErr = (op) => mkErr(`IndexedDB ${op} failed`);
  var idbProbeBytes = /* @__PURE__ */ encodeBytes(domainTag("idb-key-probe", 1));
  var buildUserIdentityFromIdbRecord = (rec) => ({
    userId: rec.userId,
    signPubJwk: rec.signPubJwk,
    sign: (payload) => ecdsaSign(rec.privateKey, payload)
  });
  var openIdentityDb = () => new Promise((resolve, reject) => {
    const req = indexedDB.open(idbDbName, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(idbStoreName)) db.createObjectStore(idbStoreName);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? idbErr("open"));
  });
  var idbGetRecord = (db, appId) => new Promise((resolve, reject) => {
    const req = db.transaction(idbStoreName, "readonly").objectStore(idbStoreName).get(appId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? idbErr("get"));
  });
  var idbWriteTx = (db, run, op) => new Promise((resolve, reject) => {
    const tx = db.transaction(idbStoreName, "readwrite");
    let state3;
    const stageResult = (value) => {
      switch (state3.phase) {
        case "pending":
        case "staged":
          state3 = {
            phase: "staged",
            value
          };
          return;
        case "done":
          return;
        default:
          unreachable(state3);
      }
    };
    const fail = (err) => {
      switch (state3.phase) {
        case "pending":
        case "staged":
          state3 = { phase: "done" };
          reject(err instanceof Error ? err : tx.error ?? idbErr(op));
          return;
        case "done":
          return;
        default:
          unreachable(state3);
      }
    };
    state3 = { phase: "pending" };
    tx.oncomplete = () => {
      switch (state3.phase) {
        case "staged": {
          const { value } = state3;
          state3 = { phase: "done" };
          resolve(value);
          return;
        }
        case "pending":
          state3 = { phase: "done" };
          reject(idbErr(op));
          return;
        case "done":
          return;
        default:
          unreachable(state3);
      }
    };
    tx.onabort = () => fail(tx.error);
    tx.onerror = (event2) => fail(event2?.target?.error ?? tx.error);
    try {
      run(tx.objectStore(idbStoreName), stageResult);
    } catch (err) {
      fail(err);
    }
  });
  var idbPutRecord = (db, appId, candidate) => idbWriteTx(db, (store, setResult) => {
    setResult(candidate);
    store.put(candidate, appId);
  }, "put");
  var checkThenAddIdbRecord = (db, idbKey, candidate) => idbWriteTx(db, (store, setResult) => {
    const getReq = store.get(idbKey);
    getReq.onsuccess = () => {
      const found = getReq.result;
      if (found !== void 0) {
        setResult([found, true]);
        return;
      }
      setResult([candidate, false]);
      store.add(candidate, idbKey);
    };
  }, "add");
  var isValidStoredIdbRecord = async (rec, verifyUserIdKey2, verifyWithP2562) => {
    if (!rec || typeof rec !== "object" || !rec.userId || !rec.signPubJwk || !rec.privateKey || !await verifyUserIdKey2(rec.userId, rec.signPubJwk)) return false;
    try {
      return await verifyWithP2562(await ecdsaSign(rec.privateKey, idbProbeBytes), idbProbeBytes, rec.signPubJwk);
    } catch {
      return false;
    }
  };
  var withNavigatorLock = async (appId, fn) => {
    const lockName = `${lockPrefix}${appId}`;
    const run = async () => {
      const db = await openIdentityDb();
      try {
        return await fn(db);
      } finally {
        db.close();
      }
    };
    const locks = typeof navigator !== "undefined" ? navigator.locks : void 0;
    return typeof locks?.request === "function" ? locks.request(lockName, run) : run();
  };
  var loadOrCreateIdbIdentity = (idbKey, generateRecord, verifyUserIdKey2, verifyWithP2562) => withNavigatorLock(idbKey, async (db) => {
    const validateOrRepair = async (rec) => await isValidStoredIdbRecord(rec, verifyUserIdKey2, verifyWithP2562) ? rec : idbPutRecord(db, idbKey, await generateRecord());
    const existing = await idbGetRecord(db, idbKey);
    if (existing !== void 0) return buildUserIdentityFromIdbRecord(await validateOrRepair(existing));
    const candidate = await generateRecord();
    const [record, wasExisting] = await checkThenAddIdbRecord(db, idbKey, candidate);
    return buildUserIdentityFromIdbRecord(wasExisting ? await validateOrRepair(record) : record);
  });

  // app/node_modules/@trystero-p2p/core/dist/identity.mjs
  var base62Radix = 62n;
  var userKeyPrefix = `${libId}_uk_`;
  var maxCachedSigPayloadBytes = 4096;
  var maxSigCacheTotalBytes = 2097152;
  var maxSigCacheEntries = 8192;
  var keyPairTestPayload = /* @__PURE__ */ encodeBytes(domainTag("identity-self-test", 1));
  var userIdMismatchErr = /* @__PURE__ */ mkErr("invalid custom user identity; userId does not match signPubJwk");
  var invalidCustomIdentityErr = /* @__PURE__ */ mkErr('invalid custom user identity; use "local", "none", loader, or importUserIdentity()');
  var invalidCustomSignatureErr = /* @__PURE__ */ mkErr("invalid custom user identity signature; sign() must return a valid 64-byte IEEE P1363 ECDSA P-256 SHA-256 signature");
  var encodeBase62 = (bytes, length) => {
    const modulus = base62Radix ** BigInt(length);
    let val = bytesToBigInt(bytes) % modulus;
    let out = "";
    for (let i3 = 0; i3 < length; i3++) {
      out = base62Alphabet[Number(val % base62Radix)] + out;
      val /= base62Radix;
    }
    return out;
  };
  var pubJwkToUncompressedBytes = (pubKeyOrJwk) => {
    let x3;
    let y3;
    if (typeof pubKeyOrJwk === "string") {
      if (pubKeyOrJwk.length !== 87 || pubKeyOrJwk[43] !== ".") return null;
      x3 = pubKeyOrJwk.slice(0, 43);
      y3 = pubKeyOrJwk.slice(44);
    } else {
      if (!pubKeyOrJwk || typeof pubKeyOrJwk !== "object" || pubKeyOrJwk.d !== void 0 || pubKeyOrJwk.kty && pubKeyOrJwk.kty !== "EC" || pubKeyOrJwk.crv && pubKeyOrJwk.crv !== "P-256" || typeof pubKeyOrJwk.x !== "string" || typeof pubKeyOrJwk.y !== "string" || !pubKeyOrJwk.x || !pubKeyOrJwk.y) return null;
      x3 = pubKeyOrJwk.x;
      y3 = pubKeyOrJwk.y;
    }
    try {
      const xBytes = fromBase64Url(x3);
      const yBytes = fromBase64Url(y3);
      if (xBytes.byteLength !== 32 || yBytes.byteLength !== 32 || toBase64Url(xBytes) !== x3 || toBase64Url(yBytes) !== y3) return null;
      const uncompressed = /* @__PURE__ */ new Uint8Array(65);
      uncompressed[0] = 4;
      uncompressed.set(xBytes, 1);
      uncompressed.set(yBytes, 33);
      return uncompressed;
    } catch {
      return null;
    }
  };
  var makeP256Jwk = (x3 = "", y3 = "", crv = "P-256", kty = "EC") => ({
    crv,
    kty,
    x: x3,
    y: y3
  });
  var toCompactPub = (pubKeyOrJwk) => {
    if (typeof pubKeyOrJwk === "object" && pubKeyOrJwk !== null) {
      const byRef = cleanJwkRecordCache.get(pubKeyOrJwk);
      if (byRef) return byRef.compactPub;
    }
    if (!pubJwkToUncompressedBytes(pubKeyOrJwk)) return null;
    return typeof pubKeyOrJwk === "string" ? pubKeyOrJwk : `${pubKeyOrJwk.x}.${pubKeyOrJwk.y}`;
  };
  var jwkToCompactPub = (pubKeyOrJwk) => {
    const compact = toCompactPub(pubKeyOrJwk);
    if (!compact) throw invalidP256KeyErr;
    return compact;
  };
  var compactPubToJwk = (pub) => typeof pub === "string" && pubJwkToUncompressedBytes(pub) ? makeP256Jwk(pub.slice(0, 43), pub.slice(44)) : null;
  var resolvedPubKeyCache = /* @__PURE__ */ createBoundedCache();
  var cleanJwkRecordCache = /* @__PURE__ */ new WeakMap();
  var pendingPubKeyCache = /* @__PURE__ */ new Map();
  var getCachedPubKeyRecord = (pubKeyOrJwk) => {
    if (typeof pubKeyOrJwk === "object" && pubKeyOrJwk !== null) {
      const byRef = cleanJwkRecordCache.get(pubKeyOrJwk);
      if (byRef) return byRef;
    }
    const compactPub = toCompactPub(pubKeyOrJwk);
    return compactPub ? resolvedPubKeyCache.get(compactPub) : void 0;
  };
  var getVerifiedPubKeyRecord = (pubKeyOrJwk, preimportedVerifyKey) => {
    if (typeof pubKeyOrJwk === "object" && pubKeyOrJwk !== null) {
      const byRef = cleanJwkRecordCache.get(pubKeyOrJwk);
      if (byRef) return Promise.resolve(byRef);
    }
    const uncompressed = pubJwkToUncompressedBytes(pubKeyOrJwk);
    if (!uncompressed) return Promise.resolve(null);
    const x3 = typeof pubKeyOrJwk === "string" ? pubKeyOrJwk.slice(0, 43) : pubKeyOrJwk.x;
    const y3 = typeof pubKeyOrJwk === "string" ? pubKeyOrJwk.slice(44) : pubKeyOrJwk.y;
    const compactPub = `${x3}.${y3}`;
    const existing = resolvedPubKeyCache.get(compactPub);
    if (existing) return Promise.resolve(existing);
    const inflight = pendingPubKeyCache.get(compactPub);
    if (inflight) return inflight;
    const p3 = (async () => {
      try {
        const [verifyKey, peerDigest, userDigest] = await Promise.all([
          preimportedVerifyKey ? Promise.resolve(preimportedVerifyKey) : crypto.subtle.importKey("raw", uncompressed, ecdsaKeyAlgo, false, ["verify"]),
          sha256(`${domainTag("pid", 1)}:${compactPub}`),
          sha256(`${domainTag("uid", 1)}:${compactPub}`)
        ]);
        const cleanJwk = Object.freeze(makeP256Jwk(x3, y3));
        const record = {
          compactPub,
          cleanJwk,
          verifyKey,
          peerId: encodeBase62(peerDigest, 20),
          userId: encodeBase62(userDigest, 22)
        };
        cleanJwkRecordCache.set(cleanJwk, record);
        resolvedPubKeyCache.set(compactPub, record);
        return record;
      } catch {
        return null;
      } finally {
        pendingPubKeyCache.delete(compactPub);
      }
    })();
    pendingPubKeyCache.set(compactPub, p3);
    return p3;
  };
  var isValidUserId = (id) => typeof id === "string" && userIdRegex.test(id);
  var createByteBoundedPayloadCache = () => {
    const map = /* @__PURE__ */ new Map();
    let totalBytes = 0;
    return {
      get: (key2) => {
        const val = map.get(key2);
        if (val !== void 0) {
          map.delete(key2);
          map.set(key2, val);
        }
        return val;
      },
      set: (key2, val) => {
        const prev = map.get(key2);
        if (prev !== void 0) {
          totalBytes -= prev.byteLength;
          map.delete(key2);
        }
        while (map.size >= maxSigCacheEntries || map.size > 0 && totalBytes + val.byteLength > maxSigCacheTotalBytes) {
          const oldestKey = map.keys().next().value;
          if (oldestKey === void 0) break;
          const oldestVal = map.get(oldestKey);
          if (oldestVal) totalBytes -= oldestVal.byteLength;
          map.delete(oldestKey);
        }
        map.set(key2, val);
        totalBytes += val.byteLength;
      }
    };
  };
  var verifiedSigPayloads = /* @__PURE__ */ createByteBoundedPayloadCache();
  var inFlightSigVerifies = /* @__PURE__ */ new Map();
  var verifyWithP256 = (sigBytes, payload, pubKeyOrJwk) => {
    if (!sigBytes || sigBytes.byteLength !== 64) return false;
    const cachedRec = getCachedPubKeyRecord(pubKeyOrJwk);
    if (cachedRec && payload.byteLength <= maxCachedSigPayloadBytes) {
      const cached = verifiedSigPayloads.get(`${cachedRec.compactPub}:${toBase64Url(sigBytes)}`);
      if (cached) return bytesMatch(cached, payload);
    }
    return verifyWithP256Async(sigBytes, payload, pubKeyOrJwk, cachedRec);
  };
  var verifyWithP256Async = async (sigBytes, payload, pubKeyOrJwk, cachedRec) => {
    const rec = cachedRec ?? await getVerifiedPubKeyRecord(pubKeyOrJwk);
    if (!rec) return false;
    if (payload.byteLength > maxCachedSigPayloadBytes) {
      if (!isLowSP256Signature(sigBytes)) return false;
      try {
        return await ecdsaVerify(rec.verifyKey, sigBytes, payload);
      } catch {
        return false;
      }
    }
    const cacheKey = `${rec.compactPub}:${toBase64Url(sigBytes)}`;
    const cached = verifiedSigPayloads.get(cacheKey);
    if (cached) return bytesMatch(cached, payload);
    if (!isLowSP256Signature(sigBytes)) return false;
    const inFlight = inFlightSigVerifies.get(cacheKey);
    if (inFlight && bytesMatch(inFlight[0], payload)) return inFlight[1];
    const snapshot = payload.slice();
    const promise = ecdsaVerify(rec.verifyKey, sigBytes, snapshot).then((ok) => {
      if (ok) {
        verifiedSigPayloads.set(cacheKey, snapshot);
        if (inFlightSigVerifies.get(cacheKey)?.[1] === promise) inFlightSigVerifies.delete(cacheKey);
        return true;
      }
      if (inFlightSigVerifies.get(cacheKey)?.[1] === promise) inFlightSigVerifies.delete(cacheKey);
      return false;
    }, () => {
      if (inFlightSigVerifies.get(cacheKey)?.[1] === promise) inFlightSigVerifies.delete(cacheKey);
      return false;
    });
    inFlightSigVerifies.set(cacheKey, [snapshot, promise]);
    return promise;
  };
  var verifyIdKey = (id, pubKeyOrJwk, field) => {
    const cached = getCachedPubKeyRecord(pubKeyOrJwk);
    return cached ? cached[field] === id : getVerifiedPubKeyRecord(pubKeyOrJwk).then((rec) => Boolean(rec && rec[field] === id));
  };
  var verifyPeerIdKey = (peerId, pubKeyOrJwk) => Boolean(peerId && typeof peerId === "string") && verifyIdKey(peerId, pubKeyOrJwk, "peerId");
  var verifyUserIdKey = (userId, pubKeyOrJwk) => isValidUserId(userId) && verifyIdKey(userId, pubKeyOrJwk, "userId");
  var generateP256KeyMaterial = async (extractable) => {
    const keyPair = await crypto.subtle.generateKey(ecdsaKeyAlgo, extractable, ["sign", "verify"]);
    const rawJwk = await crypto.subtle.exportKey("jwk", extractable ? keyPair.privateKey : keyPair.publicKey);
    const rec = await getVerifiedPubKeyRecord(makeP256Jwk(rawJwk.x, rawJwk.y), keyPair.publicKey);
    if (!rec) throw invalidP256KeyErr;
    return [
      keyPair,
      rawJwk,
      rec
    ];
  };
  var defaultAppKey = "__default__";
  var maxEpochResolveRetries = 8;
  var normalizeAppId = (appId) => appId || defaultAppKey;
  var appControllers = /* @__PURE__ */ new Map();
  var appEndpointCache = /* @__PURE__ */ createBoundedCache();
  var runtimeUserIdentityBySlot = /* @__PURE__ */ createBoundedCache();
  var getAppController = (appKey) => {
    let ctrl = appControllers.get(appKey);
    if (!ctrl) {
      ctrl = {
        epoch: 0,
        inFlightLoad: null,
        opTail: Promise.resolve()
      };
      appControllers.set(appKey, ctrl);
    }
    return ctrl;
  };
  var enqueueControllerOp = (ctrl, fn) => {
    const next = ctrl.opTail.catch(noOp2).then(fn);
    ctrl.opTail = next.catch(noOp2);
    return next;
  };
  var nextIdentityClientSeq = 0;
  var createIdentityClientId = () => `c${++nextIdentityClientSeq}`;
  var slotForAppKey = (appKey, clientId = "", epoch = getAppController(appKey).epoch) => `${clientId}\0${epoch}\0${appKey}`;
  var createEndpointIdentity = () => generateP256KeyMaterial(false).then(([keyPair, , rec]) => ({
    peerId: rec.peerId,
    signPrivateKey: keyPair.privateKey,
    signPublicKey: keyPair.publicKey,
    signPubJwk: rec.cleanJwk,
    sign: (payload) => ecdsaSign(keyPair.privateKey, payload)
  }));
  var getDefaultEndpointIdentity = (appId, clientId) => {
    const appKey = normalizeAppId(appId);
    const slot = slotForAppKey(appKey, clientId);
    const existing = appEndpointCache.get(slot);
    if (existing) return existing;
    const created = createEndpointIdentity();
    created.catch(() => {
      if (appEndpointCache.get(slot) === created) appEndpointCache.delete(slot);
    });
    appEndpointCache.set(slot, created);
    return created;
  };
  var extractableUserKeys = /* @__PURE__ */ new WeakMap();
  var trustedUserIdentities = /* @__PURE__ */ new WeakSet();
  var generateNonExtractableIdbRecord = async () => {
    const [keyPair, , rec] = await generateP256KeyMaterial(false);
    return {
      userId: rec.userId,
      signPubJwk: rec.cleanJwk,
      privateKey: keyPair.privateKey
    };
  };
  var createNonExtractableUserIdentity = () => generateNonExtractableIdbRecord().then((rec) => {
    const id = buildUserIdentityFromIdbRecord(rec);
    trustedUserIdentities.add(id);
    return id;
  });
  var isUserIdentityObjectStructural = (val) => Boolean(val && typeof val === "object" && typeof val.userId === "string" && isValidUserId(val.userId) && val.signPubJwk && pubJwkToUncompressedBytes(val.signPubJwk) && typeof val.sign === "function");
  var withPersistence = (val, persistence, cleanJwk = val.signPubJwk) => {
    const isKnownTrusted = trustedUserIdentities.has(val);
    const wrapped = {
      userId: val.userId,
      signPubJwk: cleanJwk,
      sign: isKnownTrusted ? val.sign : async (payload) => normalizeLowSP256Signature(new Uint8Array(await val.sign(payload))),
      persistence
    };
    const userKey = extractableUserKeys.get(val);
    if (userKey !== void 0) extractableUserKeys.set(wrapped, userKey);
    if (isKnownTrusted) trustedUserIdentities.add(wrapped);
    return wrapped;
  };
  var coerceCustomUserIdentity = async (val) => {
    if (!isUserIdentityObjectStructural(val)) throw invalidCustomIdentityErr;
    const rec = await getVerifiedPubKeyRecord(val.signPubJwk);
    if (!rec || rec.userId !== val.userId) throw userIdMismatchErr;
    if (!trustedUserIdentities.has(val)) {
      let rawSig;
      try {
        rawSig = new Uint8Array(await val.sign(keyPairTestPayload.slice()));
      } catch (cause) {
        throw mkErr(`custom user identity sign() failed startup check: ${cause instanceof Error ? cause.message : String(cause)}`);
      }
      const normalizedSig = normalizeLowSP256Signature(rawSig);
      if (normalizedSig.byteLength !== 64 || !await ecdsaVerify(rec.verifyKey, normalizedSig, keyPairTestPayload)) throw invalidCustomSignatureErr;
    }
    return withPersistence(val, val.persistence ?? "custom", rec.cleanJwk);
  };
  var hasIndexedDB = () => {
    try {
      return typeof globalThis !== "undefined" && "indexedDB" in globalThis && Boolean(globalThis.indexedDB);
    } catch {
      return false;
    }
  };
  var isEphemeralIdentityConfig = (identity) => identity === "none" || (identity === void 0 || identity === "local") && !hasIndexedDB();
  var validateIdentityConfig = (config2) => {
    const raw = config2?.identity;
    if (raw === void 0 || raw === "none" || raw === "local" || typeof raw === "function") return;
    if (isUserIdentityObjectStructural(raw)) {
      const cached = getCachedPubKeyRecord(raw.signPubJwk);
      if (cached && cached.userId !== raw.userId) throw userIdMismatchErr;
      return;
    }
    throw invalidCustomIdentityErr;
  };
  var getOrCreateEphemeralIdentity = (appKey, clientId = "", epoch = getAppController(appKey).epoch) => {
    const slot = slotForAppKey(appKey, clientId, epoch);
    const existing = runtimeUserIdentityBySlot.get(slot);
    if (existing) return existing;
    const created = createNonExtractableUserIdentity().then((id) => withPersistence(id, "none"));
    created.catch(() => {
      if (runtimeUserIdentityBySlot.get(slot) === created) runtimeUserIdentityBySlot.delete(slot);
    });
    runtimeUserIdentityBySlot.set(slot, created);
    return created;
  };
  var epochSupersededErr = /* @__PURE__ */ mkErr("identity epoch superseded by clearUserIdentity");
  var startAppLocalLoad = (appKey, ctrl, targetEpoch) => {
    const promise = enqueueControllerOp(ctrl, async () => {
      if (ctrl.epoch !== targetEpoch) throw epochSupersededErr;
      const id = await loadOrCreateIdbIdentity(appKey, generateNonExtractableIdbRecord, verifyUserIdKey, verifyWithP256);
      trustedUserIdentities.add(id);
      return withPersistence(id, "local");
    }).finally(() => {
      if (ctrl.inFlightLoad?.promise === promise) ctrl.inFlightLoad = null;
    });
    ctrl.inFlightLoad = {
      epoch: targetEpoch,
      promise
    };
    return promise;
  };
  var resolveUserIdentity = async (appId, roomId, config2, clientId) => {
    const raw = config2?.identity;
    if (typeof raw === "function") return coerceCustomUserIdentity(await raw({
      appId,
      roomId
    }));
    if (raw !== void 0 && raw !== "none" && raw !== "local") return coerceCustomUserIdentity(raw);
    const appKey = normalizeAppId(appId);
    const ctrl = getAppController(appKey);
    if ((raw === "none" || raw === "local" ? raw : hasIndexedDB() ? "local" : "none") === "none") return getOrCreateEphemeralIdentity(appKey, clientId, ctrl.epoch);
    if (!hasIndexedDB()) {
      warn("IndexedDB unavailable; falling back to identity: 'none'");
      return getOrCreateEphemeralIdentity(appKey, clientId, ctrl.epoch);
    }
    for (let attempt = 0; attempt < maxEpochResolveRetries; attempt++) {
      const targetEpoch = ctrl.epoch;
      const loadPromise = ctrl.inFlightLoad?.epoch === targetEpoch ? ctrl.inFlightLoad.promise : startAppLocalLoad(appKey, ctrl, targetEpoch);
      try {
        const resolved = await loadPromise;
        if (ctrl.epoch === targetEpoch) return resolved;
      } catch {
        if (ctrl.epoch !== targetEpoch) continue;
        warn("IndexedDB unavailable; falling back to identity: 'none'");
        return getOrCreateEphemeralIdentity(appKey, clientId, targetEpoch);
      }
    }
    return getOrCreateEphemeralIdentity(appKey, clientId, ctrl.epoch);
  };

  // app/node_modules/@trystero-p2p/core/dist/signed-record.mjs
  var zeroHlc = [0, 0];
  var defaultMaxClockSkewMs = 6e4;
  var stateMaxFutureSkewMs = 1e4;
  var maxObservedClockDragMs = 5e3;
  var maxJsonDepth = 64;
  var canonTag = (tag, items, version = 1) => toJson([domainTag(tag, version), ...items]);
  var isValidHlc = (v3) => Array.isArray(v3) && v3.length === 2 && isPosSafeInt(v3[0]) && typeof v3[1] === "number" && Number.isSafeInteger(v3[1]) && v3[1] >= 0;
  var compareHlc = (a4, b) => a4[0] - b[0] || a4[1] - b[1];
  var signWith = async (signer, payload) => {
    const bytes = encodeBytes(payload);
    const signature = typeof signer === "function" ? normalizeLowSP256Signature(await signer(bytes)) : await ecdsaSign(signer, bytes);
    return toBase64Url(signature);
  };
  var verifySig = (pub, payload, sig) => {
    try {
      const res = verifyWithP256(fromBase64Url(sig), encodeBytes(payload), pub);
      return typeof res === "boolean" ? res : res.catch(() => false);
    } catch {
      return false;
    }
  };
  var canonicalizeAndMeasureJson = (value, maxBytes = Number.POSITIVE_INFINITY) => {
    const seen5 = /* @__PURE__ */ new Set();
    const walk = (item, depth) => {
      if (depth > maxJsonDepth) return null;
      if (item === null || typeof item === "boolean") return String(item);
      if (typeof item === "number") return Number.isFinite(item) ? toJson(item) : null;
      if (typeof item === "string") return toJson(item);
      if (typeof item !== "object") return null;
      const obj = item;
      if (seen5.has(obj)) return null;
      const isArr = Array.isArray(obj);
      if (!isArr) {
        const proto = Object.getPrototypeOf(obj);
        if (proto !== Object.prototype && proto !== null) return null;
      }
      seen5.add(obj);
      try {
        if (isArr) {
          const parts3 = [];
          for (let i3 = 0; i3 < obj.length; i3++) {
            const serialized = walk(obj[i3], depth + 1);
            if (serialized === null) return null;
            parts3.push(serialized);
          }
          return `[${parts3.join(",")}]`;
        }
        const record = obj;
        const sortedKeys = keys(record).sort();
        const parts2 = [];
        for (let i3 = 0; i3 < sortedKeys.length; i3++) {
          const key2 = sortedKeys[i3];
          const prop = record[key2];
          if (prop === void 0) continue;
          const serialized = walk(prop, depth + 1);
          if (serialized === null) return null;
          parts2.push(`${toJson(key2)}:${serialized}`);
        }
        return `{${parts2.join(",")}}`;
      } finally {
        seen5.delete(obj);
      }
    };
    const json = walk(value, 0);
    if (json === null) return 0;
    const bytes = utf8ByteLength(json);
    return bytes > maxBytes ? 1 : [json, bytes];
  };
  var canonicalizeJson = (value) => {
    const res = canonicalizeAndMeasureJson(value);
    if (!Array.isArray(res)) throw mkErr("value must be valid finite JSON");
    return res[0];
  };
  var createMonotonicClock = (initial = 0) => {
    let lastWall = initial;
    let lastCounter = 0;
    return {
      peek: () => lastWall,
      observe: (ts, maxForwardMs = maxObservedClockDragMs) => {
        const bounded = Math.min(ts, Date.now() + maxForwardMs);
        if (bounded > lastWall) {
          lastWall = bounded;
          lastCounter = 0;
        }
      },
      next: (minTs = 0) => {
        const now8 = Date.now();
        const target = Math.max(now8, lastWall + 1, minTs);
        const maxGlobal = now8 + maxObservedClockDragMs;
        if (target <= maxGlobal) lastWall = target;
        else if (maxGlobal > lastWall) lastWall = maxGlobal;
        lastCounter = 0;
        return target;
      },
      nextHlc: (ns, minHlc = zeroHlc, maxSkewMs = stateMaxFutureSkewMs) => {
        const now8 = Date.now();
        const targetWall = Math.max(now8, lastWall, minHlc[0]);
        if (targetWall > now8 + maxSkewMs) throw mkErr(`state clock skew exceeded for "${ns}"`);
        const counter = targetWall > lastWall && targetWall > minHlc[0] ? 0 : Math.max(targetWall === lastWall ? lastCounter : -1, targetWall === minHlc[0] ? minHlc[1] : -1) + 1;
        const maxGlobal = now8 + maxObservedClockDragMs;
        if (targetWall <= maxGlobal) {
          lastWall = targetWall;
          lastCounter = counter;
        } else if (maxGlobal > lastWall) {
          lastWall = maxGlobal;
          lastCounter = 0;
        }
        return [targetWall, counter];
      }
    };
  };
  var createTokenBucketLimiter = (ratePerSec, burst, maxKeys = 512) => {
    const buckets = createBoundedCache(maxKeys);
    return {
      consume: (key2, cost = 1) => {
        const now8 = Date.now();
        const cur = buckets.get(key2);
        if (!cur) {
          if (burst < cost) return false;
          buckets.set(key2, [burst - cost, now8]);
          return true;
        }
        const elapsedSec = Math.max(0, now8 - cur[1]) / 1e3;
        if (elapsedSec > 0) {
          cur[0] = Math.min(burst, cur[0] + elapsedSec * ratePerSec);
          cur[1] = now8;
        }
        if (cur[0] < cost) return false;
        cur[0] -= cost;
        return true;
      },
      delete: (key2) => {
        buckets.delete(key2);
      },
      clear: () => {
        buckets.clear();
      }
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/relay-manager.mjs
  var { min } = Math;
  var defaultRetryMs = 3333;
  var maxRetryMs = 6e4;
  var socketClosedErr = /* @__PURE__ */ mkErr("relay socket closed");
  var socketRetryPeriods = /* @__PURE__ */ createBoundedCache(256);
  var hasLiveSocket = (s3) => s3.phase === "connecting" || s3.phase === "open";
  var isSocketDormant = (s3) => s3.phase === "backoff-wait" || s3.phase === "parked-offline";
  var socketControllers = /* @__PURE__ */ new Set();
  var socketWakeFns = /* @__PURE__ */ new WeakMap();
  var defaultIsRelayClosed = (relay) => Boolean(relay.isClosed);
  var relayConnectivity = "auto";
  var isRelayOffline = false;
  var stopWatchingOnline = null;
  var getRelays = (config2, defaults, defaultN, deriveFromAppId = false) => config2.relayConfig?.urls || (deriveFromAppId ? shuffle(defaults, strToNum(config2.appId)) : defaults).slice(0, config2.relayConfig?.redundancy ?? defaultN);
  var holdRelaySockets = () => {
    isRelayOffline = true;
    socketControllers.forEach((c3) => c3[0]());
  };
  var reconnectRelaySockets = () => {
    isRelayOffline = false;
    socketRetryPeriods.clear();
    socketControllers.forEach((c3) => c3[1]());
  };
  var attachOnlineWatcher = () => {
    if (stopWatchingOnline || typeof addEventListener !== "function") return;
    const controller = new AbortController();
    const { signal } = controller;
    addEventListener("online", reconnectRelaySockets, { signal });
    addEventListener("offline", holdRelaySockets, { signal });
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") document.addEventListener("visibilitychange", () => {
      if (!isRelayOffline && document.visibilityState === "visible") reconnectRelaySockets();
    }, { signal });
    stopWatchingOnline = () => controller.abort();
  };
  var detachWebSocket = (socket) => {
    socket.onopen = socket.onclose = socket.onmessage = null;
    socket.close();
  };
  var makeSocket = (url, onMessage, onReconnect) => {
    const client = {
      url,
      isClosed: false,
      send: noOp2
    };
    const failureWaiters = /* @__PURE__ */ new Set();
    let lifecycle = {
      phase: "parked-offline",
      didOpen: false
    };
    const settleAttempt = (err) => {
      failureWaiters.forEach((w2) => w2(err));
      failureWaiters.clear();
    };
    const createReadyGate = () => {
      const { promise, resolve, reject } = Promise.withResolvers();
      promise.catch(noOp2);
      Object.defineProperty(promise, socketInitialFailureSymbol, {
        value: () => {
          if (lifecycle.phase === "open" || lifecycle.phase === "closed" || isRelayOffline) return Promise.resolve(null);
          if (lifecycle.phase === "backoff-wait" && lifecycle.attemptFailure) return Promise.resolve(lifecycle.attemptFailure);
          return new Promise((res) => {
            failureWaiters.add(res);
          });
        },
        enumerable: false,
        configurable: true
      });
      return {
        promise,
        resolve,
        reject
      };
    };
    let readyGate = createReadyGate();
    client.ready = readyGate.promise;
    const rotateReadyGateAfterDisconnect = () => {
      readyGate = createReadyGate();
      client.ready = readyGate.promise;
    };
    if (relayConnectivity === "auto") attachOnlineWatcher();
    const getDidOpen = (state3) => state3.phase === "open" ? true : state3.didOpen;
    const init = () => {
      switch (lifecycle.phase) {
        case "closed":
        case "connecting":
        case "open":
          return;
        case "backoff-wait":
          clearTimeout(lifecycle.timer);
          if (isRelayOffline) {
            lifecycle = {
              phase: "parked-offline",
              didOpen: lifecycle.didOpen
            };
            return;
          }
          break;
        case "parked-offline":
          if (isRelayOffline) return;
          break;
        default:
          unreachable(lifecycle);
      }
      const didOpen = lifecycle.didOpen;
      const socket = new WebSocket(url);
      client.socket = socket;
      client.url = socket.url ?? url;
      lifecycle = {
        phase: "connecting",
        socket,
        didOpen
      };
      socket.onclose = () => {
        if (!hasLiveSocket(lifecycle) || lifecycle.socket !== socket) return;
        const wasOpen = lifecycle.phase === "open";
        const nextDidOpen = getDidOpen(lifecycle);
        client.send = noOp2;
        if (wasOpen) rotateReadyGateAfterDisconnect();
        if (isRelayOffline) {
          lifecycle = {
            phase: "parked-offline",
            didOpen: nextDidOpen
          };
          if (!wasOpen) settleAttempt(null);
          return;
        }
        const attemptFailure = wasOpen ? null : mkErr(`failed to connect to relay ${client.url}`);
        if (attemptFailure) settleAttempt(attemptFailure);
        const period = socketRetryPeriods.get(url) ?? defaultRetryMs;
        socketRetryPeriods.set(url, period);
        const timer3 = setTimeout(init, Math.random() * period);
        socketRetryPeriods.set(url, min(period * 2, maxRetryMs));
        lifecycle = {
          phase: "backoff-wait",
          didOpen: nextDidOpen,
          timer: timer3,
          attemptFailure
        };
      };
      socket.onmessage = (e3) => {
        try {
          onMessage(String(e3.data));
        } catch {
        }
      };
      socket.onopen = () => {
        if (lifecycle.phase !== "connecting" || lifecycle.socket !== socket) return;
        const isReconnect = lifecycle.didOpen;
        lifecycle = {
          phase: "open",
          socket
        };
        settleAttempt(null);
        readyGate.resolve(client);
        socketRetryPeriods.set(url, defaultRetryMs);
        if (isReconnect) onReconnect?.();
      };
      client.send = (data) => {
        if (socket.readyState === 1) socket.send(data);
      };
    };
    const controller = [() => {
      switch (lifecycle.phase) {
        case "closed":
        case "parked-offline":
          return;
        case "backoff-wait":
          clearTimeout(lifecycle.timer);
          lifecycle = {
            phase: "parked-offline",
            didOpen: lifecycle.didOpen
          };
          settleAttempt(null);
          return;
        case "connecting":
        case "open": {
          const wasOpen = lifecycle.phase === "open";
          const didOpen = getDidOpen(lifecycle);
          const activeSocket = lifecycle.socket;
          client.send = noOp2;
          lifecycle = {
            phase: "parked-offline",
            didOpen
          };
          if (wasOpen) rotateReadyGateAfterDisconnect();
          settleAttempt(null);
          detachWebSocket(activeSocket);
          return;
        }
        default:
          unreachable(lifecycle);
      }
    }, () => {
      if (lifecycle.phase === "closed") return;
      socketRetryPeriods.set(url, defaultRetryMs);
      if (isSocketDormant(lifecycle)) init();
    }];
    socketControllers.add(controller);
    socketWakeFns.set(client, () => {
      if (!isRelayOffline && isSocketDormant(lifecycle)) controller[1]();
    });
    client.close = () => {
      if (lifecycle.phase === "closed") return;
      const prev = lifecycle;
      client.isClosed = true;
      client.send = noOp2;
      lifecycle = { phase: "closed" };
      settleAttempt(null);
      readyGate.reject(socketClosedErr);
      socketControllers.delete(controller);
      socketWakeFns.delete(client);
      socketRetryPeriods.delete(url);
      switch (prev.phase) {
        case "parked-offline":
          break;
        case "backoff-wait":
          clearTimeout(prev.timer);
          break;
        case "connecting":
        case "open":
          detachWebSocket(prev.socket);
          break;
        default:
          unreachable(prev);
      }
    };
    if (!isRelayOffline) init();
    return client;
  };
  var createRelayScopedStore = () => {
    const store = /* @__PURE__ */ new WeakMap();
    return { forRelay: (relay) => {
      let map = store.get(relay);
      if (!map) {
        map = /* @__PURE__ */ Object.create(null);
        store.set(relay, map);
      }
      return map;
    } };
  };
  var relayLeaseReleases = /* @__PURE__ */ new WeakMap();
  var releaseRelayLease = (leaseTarget) => {
    if (leaseTarget && typeof leaseTarget === "object") {
      const release = relayLeaseReleases.get(leaseTarget);
      if (release) {
        relayLeaseReleases.delete(leaseTarget);
        release();
      }
    }
  };
  var createRelayManager = (getSocket, closeRelay, isRelayClosed) => {
    const pooledByKey = /* @__PURE__ */ new Map();
    const relayKeys = /* @__PURE__ */ new WeakMap();
    const leaseCounts = /* @__PURE__ */ new WeakMap();
    const closedRelays = /* @__PURE__ */ new WeakSet();
    const checkClosed = isRelayClosed ?? defaultIsRelayClosed;
    const unpool = (relay) => {
      const key2 = relayKeys.get(relay);
      if (key2 !== void 0 && pooledByKey.get(key2) === relay) pooledByKey.delete(key2);
    };
    return {
      register: (key2, createRelay) => {
        let relay = pooledByKey.get(key2);
        if (relay && checkClosed(relay)) {
          unpool(relay);
          leaseCounts.delete(relay);
          relay = void 0;
        }
        if (!relay) {
          relay = createRelay();
          pooledByKey.set(key2, relay);
          relayKeys.set(relay, key2);
        } else socketWakeFns.get(relay)?.();
        return relay;
      },
      lease: (relay, readyP) => {
        socketWakeFns.get(relay)?.();
        leaseCounts.set(relay, (leaseCounts.get(relay) ?? 0) + 1);
        const leasedP = Promise.resolve(readyP).then((r3) => r3);
        leasedP.catch(noOp2);
        const getInitialFailure = readyP[socketInitialFailureSymbol];
        if (typeof getInitialFailure === "function") Object.defineProperty(leasedP, socketInitialFailureSymbol, {
          value: getInitialFailure,
          enumerable: false,
          configurable: true
        });
        let released = false;
        relayLeaseReleases.set(leasedP, () => {
          if (released) return;
          released = true;
          const prev = leaseCounts.get(relay);
          if (!prev || prev <= 0) return;
          if (prev > 1) {
            leaseCounts.set(relay, prev - 1);
            return;
          }
          leaseCounts.delete(relay);
          unpool(relay);
          if (!closedRelays.has(relay) && !checkClosed(relay)) {
            closedRelays.add(relay);
            closeRelay?.(relay);
          }
        });
        return leasedP;
      },
      evict: unpool,
      getSockets: () => fromEntries([...pooledByKey.entries()].flatMap(([key2, relay]) => {
        const socket = checkClosed(relay) ? void 0 : getSocket(relay);
        return socket ? [[key2, socket]] : [];
      }))
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/data-limits.mjs
  var maxActionFrameBytes = 16384;
  var maxBulkFrameBytes = 65536;
  var maxRoomFrameBytes = 17408;
  var pendingDataTimeoutMs = 1e4;
  var transferTimeoutMs = 12e4;

  // app/node_modules/@trystero-p2p/core/dist/action-wire.mjs
  var inlineKind = 0;
  var offerKind = 1;
  var chunkKind = 2;
  var acceptedKind = 3;
  var rejectedKind = 4;
  var cancelledKind = 5;
  var wideBulkFlag = 64;
  var inlineHeaderSize = 36;
  var offerHeaderSize = 48;
  var controlHeaderSize = 6;
  var chunkHeaderSize = 14;
  var minChunkSize = maxActionFrameBytes - chunkHeaderSize;
  var maxChunkSize = maxBulkFrameBytes - chunkHeaderSize;
  var defaultMaxReceiveBytes = 256 * 1024 ** 2;
  var maxControlBufferedBytes = 1024 ** 2;
  var maxPendingTransfers = 1024;
  var maxPendingPerPeer = 64;
  var maxDecisions = 128;
  var maxDecisionsPerPeer = 8;
  var maxPreListenerMessages = 32;
  var sizeLimitMsg = "payload exceeds receiver size limit";
  var invalidPayloadMsg = invalidActionMsg("payload");
  var textFormat = 0;
  var jsonFormat = 1;
  var binaryFormat = 2;
  var bulkPhaseClass = {
    pending: {
      waiting: true,
      reserved: false,
      active: false,
      admitted: false
    },
    deciding: {
      waiting: true,
      reserved: false,
      active: false,
      admitted: false
    },
    queued: {
      waiting: true,
      reserved: false,
      active: false,
      admitted: true
    },
    accepted: {
      waiting: false,
      reserved: true,
      active: true,
      admitted: true
    },
    receiving: {
      waiting: false,
      reserved: true,
      active: true,
      admitted: true
    },
    buffered: {
      waiting: false,
      reserved: true,
      active: false,
      admitted: true
    },
    closed: {
      waiting: false,
      reserved: false,
      active: false,
      admitted: false
    }
  };
  var isBulkSettled = (s3) => s3.phase === "failed" || s3.phase === "done";
  var makeActionError = (kind2, message) => {
    const error = Object.assign(mkErr(message), { kind: kind2 });
    if (kind2 === "aborted") error.name = "AbortError";
    return error;
  };
  var throwIfAborted = (signal) => {
    if (signal?.aborted) throw makeActionError("aborted", operationAbortedMsg);
  };
  var viewOf = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  var buildControlPacket = (kind2, id, size3 = controlHeaderSize) => {
    const bytes = new Uint8Array(size3);
    bytes[0] = 3;
    bytes[1] = kind2;
    viewOf(bytes).setUint32(2, id);
    return bytes;
  };
  var startIdleTimer = (getLast, onTimeout, onReschedule) => {
    const tick2 = () => {
      const remaining = transferTimeoutMs - (Date.now() - getLast());
      if (remaining > 0) {
        const next = setTimeout(tick2, remaining);
        unrefTimer(next);
        onReschedule(next);
      } else onTimeout();
    };
    const initial = setTimeout(tick2, transferTimeoutMs);
    unrefTimer(initial);
    return initial;
  };
  var decodeActionType = (frame2) => decodeBytes(frame2.subarray(2, 34)).replaceAll("\0", "");
  var decideReceive = (decide, settle) => {
    let result;
    try {
      result = decide();
    } catch {
      return settle(false);
    }
    return typeof result === "boolean" ? settle(result) : Promise.resolve(result).then((value) => settle(value === true), () => settle(false));
  };
  var decodePayload = (bytes, format, copy) => format === binaryFormat ? copy ? bytes.slice() : bytes : format === jsonFormat ? fromJson(decodeBytes(bytes)) : decodeBytes(bytes);
  var emitRxProgress = (registration, value, peerId, metadata) => {
    try {
      registration.onProgress(value, peerId, metadata);
    } catch (error) {
      logErr("progress handler", error);
    }
  };
  var deliverPayload = (registration, data, peerId, metadata) => {
    emitRxProgress(registration, 1, peerId, metadata);
    try {
      registration.receiver?.(data, peerId, metadata);
    } catch (error) {
      logActionHandlerErr(error);
    }
  };
  var createActionWireManager = ({ resolveTransport, getPeerIds, canReceiveFromPeer, onPeerError, broadcastInline, checkAborted = throwIfAborted, onUnknownType, maxReceiveBytes = defaultMaxReceiveBytes }) => {
    if (!Number.isSafeInteger(maxReceiveBytes) || maxReceiveBytes <= 0) throw posSafeIntErr("maxReceiveBytes");
    const actions = /* @__PURE__ */ new Map();
    const rxActions = /* @__PURE__ */ new Map();
    const outgoing = /* @__PURE__ */ new Map();
    const outgoingInlineQueues = /* @__PURE__ */ new Map();
    const peers = /* @__PURE__ */ new Map();
    const preListenerQueues = /* @__PURE__ */ new Map();
    const waitingBulk = /* @__PURE__ */ new Set();
    const decisions = /* @__PURE__ */ new Map();
    const failedTransports = /* @__PURE__ */ new WeakSet();
    let preListenerSweepTimer = null;
    let nextTransferId = 0;
    let pendingCount = 0;
    let decisionCount = 0;
    let reservedBytes = 0;
    let draining = false;
    let drainDirty = false;
    const disconnectedTransferErr = () => makeActionError("disconnected", peerDisconnectedMsg);
    const invalidFrameMsg = invalidActionMsg("frame");
    const isCurrent = (transfer) => transfer.state.phase !== "closed";
    const payloadLimit = (registration) => Math.min(maxReceiveBytes, registration?.maxPayloadBytes ?? maxReceiveBytes);
    const markDrainDirty = () => {
      if (draining) drainDirty = true;
    };
    const failPeer = (peerId, reason, protocolViolation = true) => {
      const target = resolveTransport(peerId, true);
      if (target && !failedTransports.has(target)) {
        failedTransports.add(target);
        warn(`${reason}; disconnecting peer ${peerId}`);
        onPeerError(peerId, protocolViolation ? mkViolationErr(reason) : mkErr(reason));
      }
    };
    const sendControlFrame = (peerId, target, id, kind2, reason = "") => {
      if (!target || !target.isOpen) return;
      const text2 = encodeBytes(reason).subarray(0, 200);
      const bytes = buildControlPacket(kind2, id, controlHeaderSize + text2.length);
      bytes.set(text2, controlHeaderSize);
      try {
        if (target.bufferedAmount > maxControlBufferedBytes) throw mkErr("control send buffer is full");
        target.sendFrame(bytes, id);
      } catch {
        failPeer(peerId, "unable to send action control", false);
      }
    };
    const sendControl = (peerId, id, kind2, reason = "") => {
      sendControlFrame(peerId, resolveTransport(peerId, true), id, kind2, reason);
    };
    const notifyRejected = (message, reason, scope, bulkId) => {
      scope?.[3](reason);
      rxActions.get(message.type)?.onReject?.(message.peerId, message.metadata, reason);
      if (bulkId !== void 0) sendControl(message.peerId, bulkId, rejectedKind, reason);
    };
    const rotateWaitingForPeer = (peerId) => {
      for (const queued of Array.from(waitingBulk)) if (queued.message.peerId === peerId) {
        waitingBulk.delete(queued);
        waitingBulk.add(queued);
      }
    };
    const releaseDecisionSlot = (peerId) => {
      decisionCount--;
      const count3 = (decisions.get(peerId) ?? 1) - 1;
      if (count3 > 0) decisions.set(peerId, count3);
      else decisions.delete(peerId);
    };
    const transitionBulk = (transfer, next) => {
      const from2 = bulkPhaseClass[transfer.state.phase];
      const to = bulkPhaseClass[next.phase];
      const { peerId, size: size3 } = transfer.message;
      const peer = peers.get(peerId);
      if (from2.reserved !== to.reserved) {
        reservedBytes += to.reserved ? size3 : -size3;
        if (!to.reserved) markDrainDirty();
      }
      if (from2.waiting !== to.waiting) {
        if (to.waiting) waitingBulk.add(transfer);
        else waitingBulk.delete(transfer);
      }
      if (from2.active !== to.active && peer) {
        if (to.active) peer.activeBulk = transfer;
        else if (peer.activeBulk === transfer) {
          peer.activeBulk = null;
          rotateWaitingForPeer(peerId);
        }
      }
      transfer.state = next;
      if (next.phase === "buffered") markDrainDirty();
    };
    const releaseTransfer = (transfer) => {
      if (transfer.state.phase === "closed") return false;
      const { peerId } = transfer.message;
      const peer = peers.get(peerId);
      transfer.unbindScopeAbort?.();
      transfer.unbindScopeAbort = null;
      transfer.timer = resetTimer(transfer.timer);
      const admissionController = transfer.controller;
      transfer.controller = null;
      if (transfer.kind === "inline") {
        transfer.state = { phase: "closed" };
        const queue2 = peer?.inlineQueues.get(transfer.queueKey);
        if (queue2) {
          const idx = queue2.indexOf(transfer);
          if (idx >= 0) queue2.splice(idx, 1);
          if (!queue2.length) peer.inlineQueues.delete(transfer.queueKey);
        }
      } else {
        peer?.bulkTransfers.delete(transfer.transferId);
        transitionBulk(transfer, { phase: "closed" });
      }
      if (peer) {
        peer.pendingCount--;
        pendingCount--;
        if (!peer.pendingCount) peers.delete(peerId);
      }
      admissionController?.abort();
      return true;
    };
    const rejectRx = (transfer, reason) => {
      if (!releaseTransfer(transfer)) return;
      notifyRejected(transfer.message, reason, transfer.scope, transfer.kind === "bulk" ? transfer.transferId : void 0);
    };
    const enterDeciding = (transfer) => {
      if (transfer.state.phase !== "pending") return null;
      const { peerId } = transfer.message;
      if (decisionCount >= maxDecisions || (decisions.get(peerId) ?? 0) >= maxDecisionsPerPeer) {
        rejectRx(transfer, "too many pending receive decisions");
        return null;
      }
      const controller = new AbortController();
      transfer.controller = controller;
      decisionCount++;
      decisions.set(peerId, (decisions.get(peerId) ?? 0) + 1);
      if (transfer.kind === "inline") transfer.state = {
        phase: "deciding",
        data: transfer.state.data
      };
      else transitionBulk(transfer, { phase: "deciding" });
      return controller;
    };
    const enterReady = (transfer) => {
      if (transfer.kind === "inline") switch (transfer.state.phase) {
        case "pending":
        case "deciding":
          transfer.state = {
            phase: "ready",
            data: transfer.state.data
          };
          return true;
        case "ready":
          return true;
        case "closed":
          return false;
        default:
          return unreachable(transfer.state);
      }
      switch (transfer.state.phase) {
        case "pending":
        case "deciding":
          transitionBulk(transfer, { phase: "queued" });
          return true;
        case "queued":
        case "accepted":
        case "receiving":
        case "buffered":
          return true;
        case "closed":
          return false;
        default:
          return unreachable(transfer.state);
      }
    };
    const acceptBulk = (transfer) => {
      if (transfer.state.phase !== "queued") return;
      const peer = peers.get(transfer.message.peerId);
      if (!peer || peer.activeBulk !== null || reservedBytes + transfer.message.size > maxReceiveBytes) return;
      transfer.lastSeenAt = Date.now();
      transitionBulk(transfer, { phase: "accepted" });
      sendControl(transfer.message.peerId, transfer.transferId, acceptedKind);
    };
    const beginReceivingChunks = (transfer) => {
      switch (transfer.state.phase) {
        case "receiving":
          return transfer.state;
        case "accepted": {
          const totalSize = transfer.message.size;
          try {
            const nextState = {
              phase: "receiving",
              data: new Uint8Array(totalSize),
              seenChunks: new Uint8Array(Math.ceil(Math.ceil(totalSize / transfer.chunkSize) / 8)),
              offset: 0
            };
            transitionBulk(transfer, nextState);
            return nextState;
          } catch {
            rejectRx(transfer, "unable to allocate receive buffer");
            drain();
            return null;
          }
        }
        case "pending":
        case "deciding":
        case "queued":
        case "buffered":
        case "closed":
          return null;
        default:
          return unreachable(transfer.state);
      }
    };
    const parkCompletedBulk = (transfer) => {
      if (transfer.state.phase !== "receiving") return;
      const { data } = transfer.state;
      transitionBulk(transfer, {
        phase: "buffered",
        data
      });
    };
    const isAdmittedTransfer = (transfer) => transfer.kind === "inline" ? transfer.state.phase === "ready" : bulkPhaseClass[transfer.state.phase].admitted;
    const admit = (transfer, registration) => {
      if (transfer.state.phase !== "pending") return isAdmittedTransfer(transfer);
      if (transfer.message.size > payloadLimit(registration)) {
        rejectRx(transfer, sizeLimitMsg);
        return false;
      }
      const receive = transfer.scope ? transfer.scope[2] : registration.receiveGate;
      if (!receive) {
        if (!registration.receiver) return false;
        return enterReady(transfer);
      }
      const controller = enterDeciding(transfer);
      if (!controller) return false;
      const { peerId } = transfer.message;
      let settled2 = false;
      const result = decideReceive(() => receive({
        byteLength: transfer.message.size,
        peerId,
        signal: controller.signal,
        ...transfer.message.metadata === void 0 ? {} : { metadata: transfer.message.metadata }
      }), (allow) => {
        if (!settled2) {
          settled2 = true;
          releaseDecisionSlot(peerId);
        }
        if (transfer.state.phase !== "deciding") return false;
        if (allow) return enterReady(transfer);
        rejectRx(transfer, "payload rejected by receiver");
        return false;
      });
      if (typeof result === "boolean") return result;
      result.then(() => drain());
      return false;
    };
    const complete = (transfer, registration, bytes, copyBinary) => {
      let payload;
      try {
        payload = decodePayload(bytes, transfer.message.format, copyBinary);
      } catch {
        releaseTransfer(transfer);
        failPeer(transfer.message.peerId, invalidPayloadMsg);
        return;
      }
      releaseTransfer(transfer);
      deliverPayload(registration, payload, transfer.message.peerId, transfer.message.metadata);
    };
    const tryInline = (transfer) => {
      const registration = rxActions.get(transfer.message.type);
      if (!registration) return;
      if (transfer.state.phase === "pending" && !admit(transfer, registration)) return;
      if (transfer.state.phase !== "ready") return;
      if (registration.receiver) complete(transfer, registration, transfer.state.data, true);
      else if (!transfer.scope) {
        const { data } = transfer.state;
        const { lastSeenAt, message } = transfer;
        releaseTransfer(transfer);
        bufferPreListenerInline(message, data, true, true, lastSeenAt);
      }
    };
    const tryBulk = (transfer) => {
      const registration = rxActions.get(transfer.message.type);
      if (!registration) return;
      switch (transfer.state.phase) {
        case "pending":
          if (admit(transfer, registration) && registration.receiver) acceptBulk(transfer);
          return;
        case "queued":
          if (registration.receiver) acceptBulk(transfer);
          return;
        case "buffered":
          if (registration.receiver) complete(transfer, registration, transfer.state.data, false);
          return;
        case "deciding":
        case "accepted":
        case "receiving":
        case "closed":
          return;
        default:
          unreachable(transfer.state);
      }
    };
    const drainInline = (peerId, queueKey) => {
      const queue2 = peers.get(peerId)?.inlineQueues.get(queueKey);
      while (queue2?.[0]) {
        const head = queue2[0];
        tryInline(head);
        if (isCurrent(head)) break;
      }
    };
    const drain = () => {
      if (draining) {
        drainDirty = true;
        return;
      }
      draining = true;
      try {
        do {
          drainDirty = false;
          for (const transfer of waitingBulk) tryBulk(transfer);
          for (const [id, peer] of peers) {
            for (const transfer of peer.bulkTransfers.values()) if (transfer.state.phase === "buffered") tryBulk(transfer);
            for (const key2 of peer.inlineQueues.keys()) drainInline(id, key2);
          }
        } while (drainDirty);
      } finally {
        draining = false;
        drainDirty = false;
      }
    };
    const ensurePreListenerSweepTimer = () => {
      if (!preListenerSweepTimer) {
        preListenerSweepTimer = setTimeout(sweepPreListenerQueues, pendingDataTimeoutMs);
        unrefTimer(preListenerSweepTimer);
      }
    };
    const sweepPreListenerQueues = () => {
      preListenerSweepTimer = resetTimer(preListenerSweepTimer);
      const now8 = Date.now();
      let hasRemaining = false;
      for (const [peerId, byType] of preListenerQueues) {
        for (const [type, ring4] of byType) {
          while (ring4.length > 0 && now8 - ring4[0].receivedAt > 1e4) ring4.shift();
          if (ring4.length === 0) byType.delete(type);
          else hasRemaining = true;
        }
        if (byType.size === 0) preListenerQueues.delete(peerId);
      }
      if (hasRemaining) ensurePreListenerSweepTimer();
    };
    const bufferPreListenerInline = (message, dataSlice, admitted = false, alreadyOwned = false, receivedAt = Date.now()) => {
      const now8 = Date.now();
      let byType = preListenerQueues.get(message.peerId);
      if (!byType) {
        byType = /* @__PURE__ */ new Map();
        preListenerQueues.set(message.peerId, byType);
      }
      let ring4 = byType.get(message.type);
      if (!ring4) {
        ring4 = [];
        byType.set(message.type, ring4);
      }
      while (ring4.length > 0 && now8 - ring4[0].receivedAt > 1e4) ring4.shift();
      if (ring4.length >= maxPreListenerMessages) ring4.shift();
      ring4.push({
        admitted,
        message,
        data: alreadyOwned ? dataSlice : dataSlice.slice(),
        receivedAt
      });
      ensurePreListenerSweepTimer();
    };
    const createTransferBase = (message, scope) => ({
      message,
      scope,
      unbindScopeAbort: null,
      controller: null,
      lastSeenAt: Date.now(),
      timer: null
    });
    const ensureIdleTimer = (transfer) => {
      if (!isCurrent(transfer) || transfer.timer) return;
      transfer.timer = startIdleTimer(() => transfer.lastSeenAt, () => {
        rejectRx(transfer, "action transfer timed out");
        drain();
      }, (nextTimer) => {
        if (isCurrent(transfer)) transfer.timer = nextTimer;
        else clearTimeout(nextTimer);
      });
    };
    const enqueueTransfer = (transfer, deferTimer = false) => {
      const { peerId } = transfer.message;
      let peer = peers.get(peerId);
      if (pendingCount >= maxPendingTransfers || (peer?.pendingCount ?? 0) >= maxPendingPerPeer) {
        notifyRejected(transfer.message, "too many pending transfers", transfer.scope, transfer.kind === "bulk" ? transfer.transferId : void 0);
        return false;
      }
      if (!peer) {
        peer = {
          bulkTransfers: /* @__PURE__ */ new Map(),
          inlineQueues: /* @__PURE__ */ new Map(),
          activeBulk: null,
          pendingCount: 0
        };
        peers.set(peerId, peer);
      }
      peer.pendingCount++;
      pendingCount++;
      if (transfer.kind === "inline") {
        const queue2 = peer.inlineQueues.get(transfer.queueKey) ?? [];
        queue2.push(transfer);
        peer.inlineQueues.set(transfer.queueKey, queue2);
      } else {
        peer.bulkTransfers.set(transfer.transferId, transfer);
        transitionBulk(transfer, { phase: "pending" });
      }
      if (!deferTimer) ensureIdleTimer(transfer);
      if (transfer.scope) {
        const sig = transfer.scope[1];
        const cancel = () => {
          rejectRx(transfer, "receive cancelled");
          drain();
        };
        if (sig.aborted) {
          cancel();
          return false;
        }
        const ac = new AbortController();
        sig.addEventListener("abort", cancel, {
          once: true,
          signal: ac.signal
        });
        transfer.unbindScopeAbort = () => ac.abort();
      }
      return true;
    };
    const flushPreListenerType = (type, registration) => {
      const isFlushable = () => Boolean(registration.receiver || registration.receiveGate);
      if (!isFlushable()) return;
      const now8 = Date.now();
      for (const peerId of Array.from(preListenerQueues.keys())) {
        if (!isFlushable()) break;
        while (isFlushable()) {
          const byType = preListenerQueues.get(peerId);
          const ring4 = byType?.get(type);
          if (!ring4 || ring4.length === 0) {
            if (byType) {
              byType.delete(type);
              if (byType.size === 0) preListenerQueues.delete(peerId);
            }
            break;
          }
          if (now8 - ring4[0].receivedAt > 1e4) {
            ring4.shift();
            continue;
          }
          if (ring4[0].admitted && !registration.receiver) break;
          const entry = ring4.shift();
          if (ring4.length === 0) {
            byType.delete(type);
            if (byType.size === 0) preListenerQueues.delete(peerId);
          }
          if (entry.message.size > payloadLimit(registration)) {
            notifyRejected(entry.message, sizeLimitMsg);
            continue;
          }
          if (entry.admitted || registration.receiver && !registration.receiveGate && !peers.get(peerId)?.inlineQueues.has(type)) {
            let payload;
            try {
              payload = decodePayload(entry.data, entry.message.format, false);
            } catch {
              if (byType) {
                byType.delete(type);
                if (byType.size === 0) preListenerQueues.delete(peerId);
              }
              failPeer(peerId, invalidPayloadMsg);
              break;
            }
            deliverPayload(registration, payload, peerId, entry.message.metadata);
          } else {
            const transfer = {
              ...createTransferBase(entry.message),
              kind: "inline",
              queueKey: type,
              state: {
                phase: "pending",
                data: entry.data
              }
            };
            if (enqueueTransfer(transfer, true)) {
              drainInline(peerId, type);
              ensureIdleTimer(transfer);
            }
          }
        }
      }
    };
    const resolveAdmission = (message, bulkId) => {
      const registration = rxActions.get(message.type);
      if (!registration) {
        if (bulkId !== void 0) sendControl(message.peerId, bulkId, rejectedKind, "unregistered action");
        return null;
      }
      const scope = registration.receiveScope?.(message.peerId, message.metadata);
      if (scope === null || scope?.[1].aborted) {
        if (bulkId !== void 0) sendControl(message.peerId, bulkId, rejectedKind, "unexpected response");
        return null;
      }
      if (message.size > payloadLimit(registration)) {
        notifyRejected(message, sizeLimitMsg, scope, bulkId);
        return null;
      }
      return [registration, scope];
    };
    const clearPeer = (peerId) => {
      for (const transfer of outgoing.get(peerId)?.values() ?? []) transfer.fail(disconnectedTransferErr());
      outgoing.delete(peerId);
      outgoingInlineQueues.delete(peerId);
      preListenerQueues.delete(peerId);
      const peer = peers.get(peerId);
      if (peer) {
        for (const transfer of Array.from(peer.bulkTransfers.values())) releaseTransfer(transfer);
        for (const queue2 of Array.from(peer.inlineQueues.values())) queue2.slice().forEach((transfer) => {
          releaseTransfer(transfer);
        });
      }
      drain();
    };
    const raceAbort = (p3, signal) => new Promise((resolve, reject) => {
      const onAbort = () => {
        try {
          checkAborted(signal);
        } catch (err) {
          reject(err);
        }
      };
      if (signal.aborted) {
        onAbort();
        return;
      }
      const ac = new AbortController();
      signal.addEventListener("abort", onAbort, {
        once: true,
        signal: ac.signal
      });
      p3.then(resolve, reject).finally(() => {
        ac.abort();
      });
    });
    const sendFrameToTransport = async (transport, bytes, check2, signal, transferId, isOffer, initialDrain, onBeforeSend, onSendFailed) => {
      check2();
      const drainRes = initialDrain ?? transport.waitForDrain(signal);
      if (drainRes !== true) {
        if (!await drainRes) {
          checkAborted(signal);
          throw makeActionError("disconnected", "data channel stopped draining");
        }
        check2();
      }
      onBeforeSend?.();
      try {
        transport.sendFrame(bytes, transferId, isOffer);
      } catch {
        const err = disconnectedTransferErr();
        onSendFailed?.(err);
        throw err;
      }
    };
    const sendBulkToPeer = async (peerId, transport, offerFrame, transferId, source, size3, metadata, progressCb, signal) => {
      const { promise: permission, resolve: acceptOffer, reject: rejectOffer } = Promise.withResolvers();
      permission.catch(noOp2);
      const transfers = outgoing.get(peerId) ?? /* @__PURE__ */ new Map();
      if (transfers.has(transferId)) throw mkErr("action transfer id in use");
      outgoing.set(peerId, transfers);
      const failTransfer = (error, fromReceiver = false, didSendOfferOverride) => {
        if (isBulkSettled(bulkState)) return;
        let didSendOffer = true;
        if (bulkState.phase === "offering") {
          didSendOffer = bulkState.sent;
          clearTimeout(bulkState.timer);
          bulkState = {
            phase: "failed",
            error,
            fromReceiver,
            didSendOffer: didSendOfferOverride ?? didSendOffer
          };
          rejectOffer(error);
          return;
        }
        bulkState = {
          phase: "failed",
          error,
          fromReceiver,
          didSendOffer: didSendOfferOverride ?? didSendOffer
        };
      };
      let bulkState = {
        phase: "offering",
        sent: false,
        timer: startIdleTimer(() => bulkState.phase === "offering" ? bulkState.lastSeen : 0, () => failTransfer(makeActionError("timeout", "action offer timed out")), (nextTimer) => {
          if (bulkState.phase === "offering") bulkState.timer = nextTimer;
          else clearTimeout(nextTimer);
        }),
        lastSeen: Date.now()
      };
      const currentBulkState = () => bulkState;
      const check2 = () => {
        if (bulkState.phase === "failed") throw bulkState.error;
        try {
          checkAborted(signal);
          if (!transport.isOpen) throw disconnectedTransferErr();
        } catch (err) {
          failTransfer(err);
          throw err;
        }
      };
      transfers.set(transferId, {
        accept: () => {
          if (bulkState.phase === "offering" && bulkState.sent) {
            clearTimeout(bulkState.timer);
            bulkState = { phase: "streaming" };
            acceptOffer();
            return true;
          }
          return false;
        },
        fail: (error, fromReceiver = false) => {
          failTransfer(error, fromReceiver);
        },
        touch: () => {
          if (bulkState.phase === "offering") bulkState.lastSeen = Date.now();
        }
      });
      const abortCleanup = signal ? new AbortController() : null;
      if (abortCleanup && signal) signal.addEventListener("abort", () => {
        try {
          checkAborted(signal);
        } catch (error) {
          failTransfer(error);
        }
      }, {
        once: true,
        signal: abortCleanup.signal
      });
      try {
        const useWideChunks = (transport.maxBulkFrameBytes ?? 16384) >= maxBulkFrameBytes;
        const txChunkSize = useWideChunks ? maxChunkSize : minChunkSize;
        let peerOfferFrame = offerFrame;
        if (useWideChunks) {
          peerOfferFrame = offerFrame.slice();
          peerOfferFrame[1] = peerOfferFrame[1] | wideBulkFlag;
        }
        await sendFrameToTransport(transport, peerOfferFrame, check2, signal, transferId, true, void 0, () => {
          if (bulkState.phase === "offering") bulkState.sent = true;
        }, (err) => {
          failTransfer(err, false, false);
        });
        await permission;
        for (let offset = 0; offset < size3; offset += txChunkSize) {
          check2();
          const length = Math.min(txChunkSize, size3 - offset);
          const bytes = buildControlPacket(chunkKind, transferId, chunkHeaderSize + length);
          viewOf(bytes).setFloat64(controlHeaderSize, offset);
          bytes.set(source instanceof Uint8Array ? source.subarray(offset, offset + length) : new Uint8Array(await source.slice(offset, offset + length).arrayBuffer()), chunkHeaderSize);
          await sendFrameToTransport(transport, bytes, check2, signal, transferId);
          transfers.forEach((t3) => t3.touch());
          progressCb?.((offset + length) / size3, peerId, metadata);
        }
        check2();
        if (currentBulkState().phase === "streaming") bulkState = { phase: "done" };
      } catch (error) {
        failTransfer(error);
        const failedState = currentBulkState();
        if (failedState.phase === "failed" && failedState.didSendOffer && !failedState.fromReceiver && transport.isOpen && transport.bufferedAmount <= maxControlBufferedBytes) sendControlFrame(peerId, transport, transferId, cancelledKind);
        throw failedState.phase === "failed" ? failedState.error : error;
      } finally {
        const finalState = currentBulkState();
        if (finalState.phase === "offering") clearTimeout(finalState.timer);
        abortCleanup?.abort();
        transfers.delete(transferId);
        if (!transfers.size && outgoing.get(peerId) === transfers) outgoing.delete(peerId);
      }
    };
    const handleControlOrChunk = (peerId, bytes, kind2, view) => {
      if (bytes.length < controlHeaderSize || (kind2 === acceptedKind || kind2 === cancelledKind) && bytes.length !== controlHeaderSize || kind2 === rejectedKind && bytes.length > 206) {
        failPeer(peerId, invalidActionMsg("control"));
        return;
      }
      const id = view.getUint32(2);
      if (kind2 === acceptedKind) {
        const transfers = outgoing.get(peerId);
        if (transfers?.get(id)?.accept()) transfers.forEach((t3) => t3.touch());
        return;
      }
      if (kind2 === rejectedKind) {
        outgoing.get(peerId)?.get(id)?.fail(makeActionError("rejected", decodeBytes(bytes.subarray(controlHeaderSize))), true);
        return;
      }
      if (kind2 === cancelledKind) {
        const transfer2 = peers.get(peerId)?.bulkTransfers.get(id);
        if (transfer2) {
          releaseTransfer(transfer2);
          transfer2.scope?.[3]("response cancelled by sender");
        }
        drain();
        return;
      }
      const offset = bytes.length >= chunkHeaderSize ? view.getFloat64(controlHeaderSize) : NaN;
      const chunkData = bytes.subarray(chunkHeaderSize);
      const transfer = peers.get(peerId)?.bulkTransfers.get(id);
      if (!transfer) return;
      const totalSize = transfer.message.size;
      const rxChunkSize = transfer.chunkSize;
      if (!bulkPhaseClass[transfer.state.phase].active || !Number.isSafeInteger(offset) || offset < 0 || offset >= totalSize || offset % rxChunkSize !== 0 || !chunkData.length || chunkData.length !== Math.min(rxChunkSize, totalSize - offset)) {
        failPeer(peerId, invalidActionMsg("chunk"));
        return;
      }
      const rxState = beginReceivingChunks(transfer);
      if (!rxState) return;
      const chunkIdx = offset / rxChunkSize;
      const byteIdx = chunkIdx >>> 3;
      const bitMask = 1 << (chunkIdx & 7);
      if ((rxState.seenChunks[byteIdx] & bitMask) !== 0) {
        failPeer(peerId, invalidActionMsg("chunk"));
        return;
      }
      rxState.seenChunks[byteIdx] |= bitMask;
      rxState.data.set(chunkData, offset);
      rxState.offset += chunkData.length;
      const now8 = Date.now();
      transfer.lastSeenAt = now8;
      for (const queued of waitingBulk) if (queued.state.phase === "queued" && rxActions.get(queued.message.type)?.receiver) queued.lastSeenAt = now8;
      if (rxState.offset === totalSize) {
        const registration = rxActions.get(transfer.message.type);
        if (registration?.receiver) complete(transfer, registration, rxState.data, false);
        else parkCompletedBulk(transfer);
        drain();
      } else {
        const registration = rxActions.get(transfer.message.type);
        if (registration) emitRxProgress(registration, rxState.offset / totalSize, peerId, transfer.message.metadata);
      }
    };
    const makeWireAction = (type, options = {}) => {
      const sendToPending = Boolean(options.sendToPending);
      const receiveWhilePending = Boolean(options.receiveWhilePending);
      const { maxPayloadBytes, receiveScope } = options;
      const cached = actions.get(type);
      if (cached) {
        if (cached.sendToPending !== sendToPending || cached.receiveWhilePending !== receiveWhilePending || cached.maxPayloadBytes !== maxPayloadBytes || cached.receiveScope !== receiveScope) throw actionRedefinedErr(type);
        return cached.action;
      }
      const typeBytes = encodeBytes(type);
      if (!type || type.includes("\0") || typeBytes.length > 32) throw mkErr("action type must be 1\u201332 non-null UTF-8 bytes");
      const registration = {
        ...maxPayloadBytes === void 0 ? {} : { maxPayloadBytes },
        ...receiveScope ? { receiveScope } : {},
        receiver: null,
        receiveGate: null,
        onReject: null,
        onProgress: noOp2
      };
      rxActions.set(type, registration);
      const actionObj = {
        onMessage: (handler) => {
          registration.receiver = handler;
          flushPreListenerType(type, registration);
          drain();
        },
        onReceive: (handler) => {
          registration.receiveGate = handler;
          if (handler) flushPreListenerType(type, registration);
          drain();
        },
        onReject: (handler) => {
          registration.onReject = handler;
        },
        onProgress: (handler) => {
          registration.onProgress = handler;
        },
        send: async (data, targets, metadata, progressCb, signal) => {
          checkAborted(signal);
          if (data === void 0) throw mkErr("action data cannot be undefined");
          const [format, source] = toPayloadSource(data);
          const size3 = source instanceof Uint8Array ? source.byteLength : source.size;
          const metaJson = metadata === void 0 ? "" : toJson(metadata);
          const metaByteLen = metadata === void 0 ? 0 : utf8ByteLength(metaJson);
          if (metaByteLen > 16384 - offerHeaderSize) throw mkErr("action metadata is too large");
          const isSmall = inlineHeaderSize + metaByteLen + size3 <= maxActionFrameBytes;
          const transferId = isSmall ? 0 : nextTransferId++ >>> 0;
          const headerSize = isSmall ? inlineHeaderSize : offerHeaderSize;
          const startFrame = new Uint8Array(headerSize + metaByteLen + (isSmall ? size3 : 0));
          startFrame[0] = 3;
          startFrame[1] = (isSmall ? inlineKind : offerKind) | format << 4;
          startFrame.set(typeBytes, 2);
          const view = viewOf(startFrame);
          view.setUint16(34, metaByteLen);
          if (!isSmall) {
            view.setUint32(36, transferId);
            view.setFloat64(40, size3);
          }
          if (metaByteLen > 0) encodeBytesInto(metaJson, startFrame.subarray(headerSize, headerSize + metaByteLen));
          if (isSmall) startFrame.set(source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer()), headerSize + metaByteLen);
          const isExplicitTarget = targets !== void 0 && targets !== null;
          if (!isExplicitTarget && isSmall && !sendToPending && broadcastInline) {
            const bcastResult = broadcastInline(startFrame, (peerId) => progressCb?.(1, peerId, metadata), signal);
            if (typeof bcastResult === "boolean" ? bcastResult : await bcastResult) return;
          }
          const rawIds = isExplicitTarget ? [targets].flat() : getPeerIds(sendToPending);
          const uniqueIds = [...new Set(rawIds)];
          if (isExplicitTarget && uniqueIds.length === 0) throw makeActionError("disconnected", "target peer list must not be empty");
          const resolvedTargets = [];
          for (const peerId of uniqueIds) {
            const transport = resolveTransport(peerId, sendToPending);
            if (!transport || !transport.isOpen) {
              if (isExplicitTarget) throw makeActionError("disconnected", noActivePeerMsg(peerId));
              continue;
            }
            resolvedTargets.push([peerId, transport]);
          }
          const pendingPromises = [];
          const pushPending = (p3) => {
            p3.catch(noOp2);
            pendingPromises.push(p3);
          };
          for (const [peerId, transport] of resolvedTargets) if (isSmall) {
            checkAborted(signal);
            const prevQueue = outgoingInlineQueues.get(peerId);
            const drainRes = prevQueue ? void 0 : transport.waitForDrain(signal);
            if (drainRes === true) {
              try {
                transport.sendFrame(startFrame);
              } catch {
                throw disconnectedTransferErr();
              }
              progressCb?.(1, peerId, metadata);
              continue;
            }
            const task = (async () => {
              await prevQueue;
              await sendFrameToTransport(transport, startFrame, () => {
                checkAborted(signal);
                if (!transport.isOpen) throw disconnectedTransferErr();
              }, signal, void 0, void 0, drainRes);
              progressCb?.(1, peerId, metadata);
            })();
            const tail = task.catch(noOp2).finally(() => {
              if (outgoingInlineQueues.get(peerId) === tail) outgoingInlineQueues.delete(peerId);
            });
            outgoingInlineQueues.set(peerId, tail);
            pushPending(prevQueue && signal ? raceAbort(task, signal) : task);
          } else pushPending(sendBulkToPeer(peerId, transport, startFrame, transferId, source, size3, metadata, progressCb, signal));
          if (pendingPromises.length > 0) await all(pendingPromises);
        }
      };
      actions.set(type, {
        sendToPending,
        receiveWhilePending,
        maxPayloadBytes,
        receiveScope,
        action: actionObj
      });
      return actionObj;
    };
    const handleData = (peerId, data) => {
      if (data.byteLength < 2 || data.byteLength > 65536) {
        failPeer(peerId, invalidFrameMsg);
        return;
      }
      const bytes = new Uint8Array(data);
      if (bytes[0] !== 3) {
        failPeer(peerId, "incompatible action protocol version");
        return;
      }
      const kind2 = bytes[1] & 15;
      const format = bytes[1] >>> 4 & 3;
      const flags = bytes[1] >>> 6;
      const view = viewOf(bytes);
      if (kind2 > cancelledKind || format > binaryFormat || flags > (kind2 === offerKind ? 1 : 0) || kind2 > offerKind && format !== textFormat || kind2 !== chunkKind && bytes.length > 16384) {
        failPeer(peerId, invalidFrameMsg);
        return;
      }
      if (kind2 >= chunkKind) {
        handleControlOrChunk(peerId, bytes, kind2, view);
        return;
      }
      const headerSize = kind2 === inlineKind ? inlineHeaderSize : offerHeaderSize;
      if (bytes.length < headerSize) {
        failPeer(peerId, invalidActionMsg("header"));
        return;
      }
      const type = decodeActionType(bytes);
      let registered = actions.get(type);
      if (!registered && onUnknownType) {
        onUnknownType(type);
        registered = actions.get(type);
      }
      if (!canReceiveFromPeer(peerId, Boolean(registered?.receiveWhilePending))) return;
      const metaLength = view.getUint16(34);
      const payloadIndex = headerSize + metaLength;
      const size3 = kind2 === inlineKind ? bytes.length - payloadIndex : view.getFloat64(40);
      const transferId = kind2 === offerKind ? view.getUint32(36) : 0;
      if (!type || payloadIndex > bytes.length || !Number.isSafeInteger(size3) || size3 < 0 || kind2 === offerKind && (size3 === 0 || payloadIndex !== bytes.length)) {
        failPeer(peerId, invalidActionMsg("proposal"));
        return;
      }
      let metadata;
      try {
        if (metaLength) metadata = fromJson(decodeBytes(bytes.subarray(headerSize, payloadIndex)));
      } catch {
        failPeer(peerId, invalidActionMsg("metadata"));
        return;
      }
      const message = {
        peerId,
        type,
        format,
        size: size3,
        metadata
      };
      if (kind2 === inlineKind) {
        const dataSlice = bytes.subarray(payloadIndex);
        const resolved2 = resolveAdmission(message);
        if (!resolved2) return;
        const [registration, scope] = resolved2;
        const queueKey = scope ? `${type}\0${scope[0]}` : type;
        const hasGate = Boolean(scope ? scope[2] : registration.receiveGate);
        if (registration.receiver && !hasGate && !peers.get(peerId)?.inlineQueues.has(queueKey)) {
          let payload;
          try {
            payload = decodePayload(dataSlice, format, true);
          } catch {
            failPeer(peerId, invalidPayloadMsg);
            return;
          }
          deliverPayload(registration, payload, peerId, metadata);
          return;
        }
        if (!registration.receiver && !hasGate && !peers.get(peerId)?.inlineQueues.has(queueKey)) {
          bufferPreListenerInline(message, dataSlice);
          return;
        }
        const transfer2 = {
          ...createTransferBase(message, scope),
          kind: "inline",
          queueKey,
          state: {
            phase: "pending",
            data: dataSlice.slice()
          }
        };
        if (enqueueTransfer(transfer2, true)) {
          drainInline(peerId, queueKey);
          ensureIdleTimer(transfer2);
        }
        return;
      }
      if (peers.get(peerId)?.bulkTransfers.has(transferId)) {
        failPeer(peerId, "duplicate action offer");
        return;
      }
      const resolved = resolveAdmission(message, transferId);
      if (!resolved) return;
      const transfer = {
        ...createTransferBase(message, resolved[1]),
        kind: "bulk",
        transferId,
        chunkSize: flags === 1 ? maxChunkSize : minChunkSize,
        state: { phase: "closed" }
      };
      if (enqueueTransfer(transfer)) drain();
    };
    return {
      makeWireAction,
      handleData,
      clearPeer
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/peer-transport.mjs
  var backpressureWaitTimeoutMs = 1e4;
  var waitForBufferedAmountLow = (channel, signal, timeoutMs = backpressureWaitTimeoutMs) => {
    if (signal?.aborted) return false;
    if (channel.readyState !== "open" || channel.bufferedAmount <= (channel.bufferedAmountLowThreshold ?? 0)) return channel.readyState === "open";
    return new Promise((res) => {
      let settled2 = false;
      let timeout = null;
      const abortCleanup = new AbortController();
      const onBufferLow = () => finish(true);
      const onCloseOrError = () => finish(false);
      const toggleChannel = (op) => {
        channel[op]("bufferedamountlow", onBufferLow);
        channel[op]("close", onCloseOrError);
        channel[op]("error", onCloseOrError);
      };
      const finish = (didDrain) => {
        if (settled2) return;
        settled2 = true;
        toggleChannel("removeEventListener");
        abortCleanup.abort();
        timeout = resetTimer(timeout);
        res(didDrain);
      };
      timeout = setTimeout(() => finish(false), timeoutMs);
      unrefTimer(timeout);
      toggleChannel("addEventListener");
      signal?.addEventListener("abort", onCloseOrError, {
        once: true,
        signal: abortCleanup.signal
      });
      if (channel.readyState !== "open" || signal?.aborted) {
        finish(false);
        return;
      }
      if (channel.bufferedAmount <= (channel.bufferedAmountLowThreshold ?? 0)) finish(true);
    });
  };
  var destroyAfterFlush = (peer, graceMs = 40, capMs = 150, onDone) => {
    if (peer.isDead) {
      onDone?.();
      return noOp2;
    }
    peer.setHandlers({
      connect: noOp2,
      data: noOp2,
      stream: noOp2,
      close: noOp2,
      error: noOp2
    });
    const channel = peer.channel;
    if (!channel || channel.readyState !== "open") {
      peer.destroy();
      onDone?.();
      return noOp2;
    }
    const hasEventTarget = typeof channel.addEventListener === "function";
    let state3;
    const finish = () => {
      switch (state3.phase) {
        case "done":
          return;
        case "grace-hold":
          resetTimer(state3.graceTimer);
          resetTimer(state3.capTimer);
          break;
        case "draining":
          resetTimer(state3.capTimer);
          break;
        default:
          unreachable(state3);
      }
      state3 = { phase: "done" };
      if (hasEventTarget) {
        channel.removeEventListener("bufferedamountlow", maybeFinish);
        channel.removeEventListener("close", finish);
        channel.removeEventListener("error", finish);
      }
      peer.destroy();
      onDone?.();
    };
    const isBufferDrained = () => channel.readyState !== "open" || typeof channel.bufferedAmount !== "number" || channel.bufferedAmount <= 0;
    const maybeFinish = () => {
      if (state3.phase === "draining" && isBufferDrained()) finish();
    };
    const capTimer = setTimeout(finish, Math.max(graceMs, capMs));
    unrefTimer(capTimer);
    if (graceMs > 0) {
      const graceTimer = setTimeout(() => {
        if (state3.phase === "grace-hold") {
          state3 = {
            phase: "draining",
            capTimer: state3.capTimer
          };
          maybeFinish();
        }
      }, graceMs);
      unrefTimer(graceTimer);
      state3 = {
        phase: "grace-hold",
        graceTimer,
        capTimer
      };
    } else state3 = {
      phase: "draining",
      capTimer
    };
    if (hasEventTarget) {
      try {
        channel.bufferedAmountLowThreshold = 0;
      } catch {
      }
      channel.addEventListener("bufferedamountlow", maybeFinish);
      channel.addEventListener("close", finish);
      channel.addEventListener("error", finish);
    }
    if (graceMs <= 0) maybeFinish();
    return finish;
  };
  var createDirectPeerTransport = (peer, isCurrent) => ({
    get isOpen() {
      const channelState = peer.channel?.readyState;
      return (!isCurrent || isCurrent()) && !peer.isDead && channelState !== "closing" && channelState !== "closed";
    },
    get bufferedAmount() {
      return typeof peer.channel?.bufferedAmount === "number" ? peer.channel.bufferedAmount : 0;
    },
    get maxBulkFrameBytes() {
      const sctpMax = peer.connection?.sctp?.maxMessageSize;
      return typeof sctpMax === "number" && Number.isFinite(sctpMax) && sctpMax >= 65536 ? maxBulkFrameBytes : maxActionFrameBytes;
    },
    sendFrame: (bytes) => {
      peer.sendData(bytes);
    },
    waitForDrain: (signal) => {
      if (signal?.aborted || isCurrent && !isCurrent() || peer.isDead) return false;
      if (!peer.channel) return true;
      return waitForBufferedAmountLow(peer.channel, signal);
    },
    close: () => peer.destroy()
  });

  // app/node_modules/@trystero-p2p/core/dist/signal-handler.mjs
  var signalKeys = [
    "offer",
    "answer",
    "candidate"
  ];
  var maxSignalMessageChars = 131072;
  var maxSignalOfferIdChars = 64;
  var maxSignalSdpChars = 65536;
  var maxSignalCandidateChars = 4096;
  var maxTrackedSignalPeers = 256;
  var decryptErrDedupeTtlMs = 6e4;
  var signalPeerIdPattern = /^[0-9A-Za-z]{20}$/;
  var signalIdPattern = /^[\w.~:!-]{1,64}$/;
  var buildSignalAad = (type, peerId, offerId) => `${type}|${peerId}|${offerId}`;
  var isValidSignalId = (value, maxLen) => typeof value === "string" && value.length > 0 && value.length <= maxLen && signalIdPattern.test(value);
  var isValidSignalPeerId = (value) => typeof value === "string" && signalPeerIdPattern.test(value);
  var isValidSignalOfferId = (value) => isValidSignalId(value, maxSignalOfferIdChars);
  var toPayload = (msg) => {
    if (typeof msg === "string") {
      if (msg.length > maxSignalMessageChars) return null;
      try {
        const parsed = fromJson(msg);
        return isObj(parsed) ? parsed : null;
      } catch {
        return null;
      }
    }
    return isObj(msg) ? msg : null;
  };
  var getString = (payload, key2) => typeof payload[key2] === "string" && payload[key2] ? payload[key2] : void 0;
  var isPeerHandle = (value) => Boolean(value && typeof value === "object" && typeof value.signal === "function" && typeof value.destroy === "function" && typeof value.setHandlers === "function");
  var parseSignalEnvelope = (msg) => {
    const payload = toPayload(msg);
    if (!payload) return null;
    const isRawString = typeof msg === "string";
    const hasSignalContent = signalKeys.some((k2) => k2 in payload);
    if ("peerId" in payload && !isValidSignalPeerId(payload["peerId"]) || (hasSignalContent || payload["offerId"] !== void 0) && !isValidSignalOfferId(payload["offerId"]) || signalKeys.some((k2) => {
      if (!(k2 in payload)) return false;
      const val = payload[k2];
      return typeof val !== "string" || val === "" || val.length > (k2 === "candidate" ? maxSignalCandidateChars : maxSignalSdpChars);
    }) || "peer" in payload && (isRawString || payload["peer"] !== void 0 && !isPeerHandle(payload["peer"]))) return null;
    return [
      getString(payload, "peerId") ?? "",
      getString(payload, "offer"),
      getString(payload, "answer"),
      getString(payload, "candidate"),
      getString(payload, "offerId"),
      isPeerHandle(payload["peer"]) ? payload["peer"] : void 0
    ];
  };
  var hasTurnServer = (config2) => hasIceUrl([...config2.turnConfig ?? [], ...config2.rtcConfig?.iceServers ?? []], /^turns?:/i);
  var isDeadConnState = (s3) => s3 === "closed" || s3 === "failed";
  var getConnectedPeerHealth = (peer) => {
    const { connection: pc2, channel: ch } = peer;
    return peer.isDead || isDeadConnState(pc2.connectionState) || isDeadConnState(pc2.iceConnectionState) || ch?.readyState === "closing" || ch?.readyState === "closed" ? "stale" : !ch || ch.readyState !== "open" ? "transient" : "live";
  };
  var offerPostAnswerTtlMs = 23333;
  var offerTtl = 57333;
  var offerIdSize = 12;
  var disconnectedPeerGraceMs = 7533;
  var answeringTtlMs = 23333;
  var isSlotAnnounceable = (slot) => !slot || slot.phase === "exhausted";
  var hasCandidateSender = (slot) => slot?.phase === "retrying" || slot?.phase === "exhausted";
  var clearRelaySlots = (slots) => {
    for (let i3 = 0; i3 < slots.length; i3++) {
      const slot = slots[i3];
      if (slot?.phase === "retrying") resetTimer(slot.retryTimer);
      slots[i3] = void 0;
    }
    slots.length = 0;
  };
  var freezeRelayRetriesKeepSenders = (slots) => {
    for (let i3 = 0; i3 < slots.length; i3++) {
      const slot = slots[i3];
      if (!slot) continue;
      switch (slot.phase) {
        case "reserved":
          slots[i3] = void 0;
          break;
        case "retrying":
          resetTimer(slot.retryTimer);
          slots[i3] = {
            phase: "exhausted",
            sendCandidate: slot.sendCandidate
          };
          break;
        case "exhausted":
          break;
        default:
          unreachable(slot);
      }
    }
  };
  var clearOfferRelaySlot = (state3, relayId) => {
    const current = state3.relaySlots[relayId];
    if (!current) return;
    if (current.phase === "retrying") resetTimer(current.retryTimer);
    state3.relaySlots[relayId] = void 0;
  };
  var clearOfferRelayIfReserved = (state3, relayId) => {
    if (state3?.relaySlots[relayId]?.phase === "reserved") state3.relaySlots[relayId] = void 0;
  };
  var hasLiveOutboundOffer = (state3, peer, offerId) => (state3.outbound.phase === "advertising" || state3.outbound.phase === "answered") && (!peer || state3.outbound.peer === peer) && (offerId === void 0 || state3.outbound.offerId === offerId);
  var hasOutboundActivity = (state3) => {
    switch (state3.outbound.phase) {
      case "idle":
        return state3.relaySlots.some(Boolean);
      case "allocating":
      case "advertising":
      case "answered":
        return true;
      default:
        return unreachable(state3.outbound);
    }
  };
  var countPendingPeerConnections = (peerStates, excludePeerId) => {
    let count3 = 0;
    for (const [id, s3] of peerStates) {
      if (id === excludePeerId || s3.connection.phase === "connected") continue;
      if (s3.outbound.phase === "allocating" || hasLiveOutboundOffer(s3) && !s3.outbound.peer.isDead) count3++;
      if (s3.inbound.phase === "answering" && !s3.inbound.peer.isDead) count3++;
    }
    return count3;
  };
  var isPeerStateIdle = (s3) => s3.connection.phase === "disconnected" && s3.inbound.phase === "idle" && !hasOutboundActivity(s3);
  var prunePeerStates = (peerStates) => {
    for (const [peerId, s3] of peerStates) if (isPeerStateIdle(s3)) peerStates.delete(peerId);
  };
  var counterAnnounceTimestamps = /* @__PURE__ */ new WeakMap();
  var destroyAlive = (peer) => {
    if (peer && !peer.isDead) peer.destroy();
  };
  var resetAnsweringState = (state3) => {
    counterAnnounceTimestamps.delete(state3);
    if (state3.inbound.phase === "answering") resetTimer(state3.inbound.expiryTimer);
    state3.inbound = { phase: "idle" };
  };
  var clearAnswering = (state3, peer) => {
    if (state3.inbound.phase === "answering" && state3.inbound.peer === peer) {
      resetAnsweringState(state3);
      if (state3.connectedPeer !== peer) destroyAlive(peer);
    }
  };
  var markPeerConnected = (state3, physical) => {
    if (state3.inbound.phase === "answering" && state3.inbound.peer !== physical) destroyAlive(state3.inbound.peer);
    resetAnsweringState(state3);
    state3.connection = {
      phase: "connected",
      peer: physical,
      unhealthySince: null
    };
  };
  var detachConnectedPeer = (state3, physical) => {
    if (state3?.connection.phase === "connected" && state3.connection.peer === physical) state3.connection = { phase: "disconnected" };
  };
  var clearConnectedPeer = (state3) => {
    if (state3.connection.phase !== "connected") return;
    const { peer } = state3.connection;
    state3.connection = { phase: "disconnected" };
    destroyAlive(peer);
  };
  var resetOfferState = (state3) => {
    counterAnnounceTimestamps.delete(state3);
    clearRelaySlots(state3.relaySlots);
    switch (state3.outbound.phase) {
      case "idle":
      case "allocating":
        break;
      case "advertising":
      case "answered":
        resetTimer(state3.outbound.expiryTimer);
        if (state3.outbound.peer !== state3.connectedPeer) destroyAlive(state3.outbound.peer);
        break;
      default:
        unreachable(state3.outbound);
    }
    state3.outbound = { phase: "idle" };
    state3.didReportFailure = false;
  };
  var createPeerState = () => ({
    outbound: { phase: "idle" },
    inbound: { phase: "idle" },
    connection: { phase: "disconnected" },
    relaySlots: [],
    didReportFailure: false,
    get offerPeer() {
      return hasLiveOutboundOffer(this) ? this.outbound.peer : null;
    },
    get answeringPeer() {
      return this.inbound.phase === "answering" ? this.inbound.peer : null;
    },
    get connectedPeer() {
      return this.connection.phase === "connected" ? this.connection.peer : null;
    }
  });
  var getState = (peerStates, peerId) => {
    const existing = peerStates.get(peerId);
    if (existing) return existing;
    if (peerStates.size >= maxTrackedSignalPeers) {
      let evictKey;
      let fallbackKey;
      for (const [k2, s3] of peerStates) {
        if (isPeerStateIdle(s3)) {
          evictKey = k2;
          break;
        }
        if (fallbackKey === void 0 && s3.connection.phase === "disconnected") fallbackKey = k2;
      }
      const targetKey = evictKey ?? fallbackKey;
      if (targetKey !== void 0) {
        const evicted = peerStates.get(targetKey);
        if (evicted) {
          destroyAlive(evicted.answeringPeer);
          resetOfferState(evicted);
          resetAnsweringState(evicted);
        }
        peerStates.delete(targetKey);
      }
    }
    const created = createPeerState();
    peerStates.set(peerId, created);
    return created;
  };
  var createSignalHandler = (ctx2) => {
    const { appId, getRoomId, config: config2, peerStates, getRootTopicPlaintext, rootTopicP, selfTopicP, toPlain, toCipher, isLeaving, onError, checkoutOffers, claimLeasedOffer, reclaimLeasedOffer, encryptOffer, initPeer: initPeerFn, connectPeer, disconnectPeer, announceIntervals, announceIntervalMs: announceIntervalMs2, getSelfIdNow, selfIdP, onPeerDiscovered, shouldConnectPeer } = ctx2;
    const relaySignalPeers = [];
    const recentDecryptErrors = createBoundedCache(512);
    const dialBackoffs = createBoundedCache(512);
    const inFlightOfferDecrypts = /* @__PURE__ */ new Map();
    const getSelfId = () => selfIdP;
    const peerTopicOf = (peerId) => hashTopic(topicPath(getRootTopicPlaintext(), peerId));
    const atPendingCap = (peerId) => countPendingPeerConnections(peerStates, peerId) >= 64;
    const reportSdpFailure = (state3, peerId) => {
      if (isLeaving() || state3.connection.phase === "connected" || state3.didReportFailure) return;
      state3.didReportFailure = true;
      const turnConfigured = hasTurnServer(config2);
      onError?.({
        code: "peer-connect-failed",
        peerId,
        turnConfigured,
        message: `could not connect to peer ${peerId} after exchanging SDP; ${turnConfigured ? "verify TURN server URLs and credentials" : "configure TURN via turnConfig or rtcConfig.iceServers"}`,
        appId,
        roomId: getRoomId()
      });
    };
    const reportDecryptErr = (peerId, stage, cause) => {
      const key2 = `${peerId}:${stage}`;
      const now8 = Date.now();
      const prev = recentDecryptErrors.get(key2);
      if (prev !== void 0 && now8 - prev < decryptErrDedupeTtlMs) return;
      recentDecryptErrors.set(key2, now8);
      onError?.({
        code: "decrypt-failed",
        peerId,
        stage,
        message: `failed to decrypt ${stage} (incorrect password or corrupted signal)`,
        appId,
        roomId: getRoomId(),
        cause
      });
    };
    const createAnsweringExpiryTimer = (peerId, peer) => {
      const timer3 = setTimeout(() => {
        const current = peerStates.get(peerId);
        if (!current || current.connection.phase === "connected" || current.inbound.phase !== "answering" || current.inbound.peer !== peer) return;
        if (current.inbound.didSendAnswer) reportSdpFailure(current, peerId);
        clearAnswering(current, peer);
        prunePeerStates(peerStates);
      }, answeringTtlMs);
      unrefTimer(timer3);
      return timer3;
    };
    const createOfferExpiryTimer = (peerId, offerId, ttlMs = offerTtl) => {
      const timer3 = setTimeout(() => {
        const current = peerStates.get(peerId);
        if (!current || current.connection.phase === "connected" || !hasLiveOutboundOffer(current, void 0, offerId)) return;
        if (current.outbound.phase === "answered") reportSdpFailure(current, peerId);
        resetOfferState(current);
        prunePeerStates(peerStates);
      }, ttlMs);
      unrefTimer(timer3);
      return timer3;
    };
    const bindOfferPeerHandlers = (state3, peerId, peer, onSignal) => {
      const onClosedOrError = () => {
        if (state3.offerPeer === peer && state3.connection.phase !== "connected") {
          if (state3.outbound.phase === "answered") reportSdpFailure(state3, peerId);
          resetOfferState(state3);
        }
        disconnectPeer(peer, peerId);
        prunePeerStates(peerStates);
      };
      peer.setHandlers({
        connect: () => {
          dialBackoffs.delete(peerId);
          connectPeer(peer, peerId);
        },
        ...onSignal ? { signal: onSignal } : {},
        close: onClosedOrError,
        error: onClosedOrError
      });
    };
    const ensureOffer = (state3, peerId) => {
      switch (state3.outbound.phase) {
        case "advertising":
          return Promise.resolve([
            state3.outbound.peer,
            state3.outbound.offerSdp,
            state3.outbound.offerId
          ]);
        case "allocating":
          return state3.outbound.promise;
        case "answered":
          return Promise.resolve(null);
        case "idle":
          break;
        default:
          return unreachable(state3.outbound);
      }
      if (atPendingCap(peerId)) return Promise.resolve(null);
      const isAllocCanceled = () => isLeaving() || state3.outbound.phase !== "allocating" || state3.outbound.promise !== pending;
      const allocateOffer = async () => {
        const localSelfId = getSelfIdNow() ?? await getSelfId();
        let firstOffer;
        try {
          firstOffer = (await checkoutOffers(1, false, (peer2, oid) => encryptOffer(peer2, localSelfId, oid), offerIdSize))[0];
        } catch (error) {
          if (isAllocCanceled()) return null;
          throw error;
        }
        if (!firstOffer) {
          if (isAllocCanceled()) return null;
          throw mkErr("failed to allocate offer peer");
        }
        const { peer, offer } = firstOffer;
        const offerId = firstOffer.offerId || genId(offerIdSize);
        if (isAllocCanceled()) {
          peer.destroy();
          return null;
        }
        const bufferedCandidates = [];
        const expiryTimer = createOfferExpiryTimer(peerId, offerId);
        state3.didReportFailure = false;
        state3.outbound = {
          phase: "advertising",
          peer,
          offerId,
          offerSdp: offer,
          expiryTimer,
          bufferedCandidates
        };
        bindOfferPeerHandlers(state3, peerId, peer, (signal) => {
          if (state3.connection.phase !== "connected" && hasLiveOutboundOffer(state3, peer, offerId)) {
            state3.outbound.bufferedCandidates.push(signal);
            for (const slot of state3.relaySlots) if (hasCandidateSender(slot)) slot.sendCandidate(signal);
          }
        });
        return [
          peer,
          offer,
          offerId
        ];
      };
      const pending = allocateOffer().finally(() => {
        if (state3.outbound.phase === "allocating" && state3.outbound.promise === pending) state3.outbound = { phase: "idle" };
      });
      state3.outbound = {
        phase: "allocating",
        promise: pending
      };
      return pending;
    };
    const transitionOutboundToAnswered = (state3, peerId, peer, offerId) => {
      let bufferedCandidates = [];
      if (hasLiveOutboundOffer(state3)) {
        resetTimer(state3.outbound.expiryTimer);
        if (state3.outbound.peer === peer && state3.outbound.offerId === offerId) {
          bufferedCandidates = state3.outbound.bufferedCandidates;
          freezeRelayRetriesKeepSenders(state3.relaySlots);
        } else {
          clearRelaySlots(state3.relaySlots);
          if (state3.connectedPeer !== state3.outbound.peer) destroyAlive(state3.outbound.peer);
        }
      } else clearRelaySlots(state3.relaySlots);
      state3.outbound = {
        phase: "answered",
        peer,
        offerId,
        expiryTimer: createOfferExpiryTimer(peerId, offerId, offerPostAnswerTtlMs),
        bufferedCandidates
      };
    };
    const handleAnnouncement = async (relayId, peerId, signalPeer, retryAttempt = 0) => {
      const state3 = peerStates.get(peerId);
      if (!state3 || state3.connection.phase === "connected" || state3.inbound.phase !== "idle" || state3.outbound.phase === "answered") {
        clearOfferRelayIfReserved(state3, relayId);
        return;
      }
      if (state3.relaySlots[relayId]?.phase !== "reserved") return;
      let peerTopic;
      let offerInfo;
      let localSelfId;
      try {
        [peerTopic, offerInfo, localSelfId] = await all([
          peerTopicOf(peerId),
          ensureOffer(state3, peerId),
          getSelfId()
        ]);
      } catch (err) {
        clearOfferRelayIfReserved(state3, relayId);
        prunePeerStates(peerStates);
        throw err;
      }
      if (!offerInfo) {
        clearOfferRelayIfReserved(state3, relayId);
        return;
      }
      if (isLeaving()) {
        resetOfferState(state3);
        return;
      }
      const isStateConnected = (s3) => s3.connection.phase === "connected";
      if (isStateConnected(state3) || state3.inbound.phase !== "idle" || state3.outbound.phase !== "advertising" || state3.relaySlots[relayId]?.phase !== "reserved") {
        clearOfferRelayIfReserved(state3, relayId);
        return;
      }
      const [offerPeer, offerSdp, offerId] = offerInfo;
      const sendCandidate = (signal) => {
        if (isLeaving() || state3.connection.phase === "connected" || !hasLiveOutboundOffer(state3, offerPeer, offerId) || signal.type !== "candidate") return;
        toCipher(signal, localSelfId, offerId).then((enc) => {
          if (!isLeaving() && state3.connection.phase !== "connected" && hasLiveOutboundOffer(state3, offerPeer, offerId)) signalPeer(peerTopic, toJson({
            peerId: localSelfId,
            offerId,
            candidate: enc.sdp
          }));
        }).catch(noOp2);
      };
      const retryTimer = setTimeout(() => {
        if (retryAttempt >= 2 || isLeaving() || state3.connection.phase === "connected" || state3.inbound.phase !== "idle" || state3.outbound.phase !== "advertising" || state3.outbound.peer !== offerPeer || state3.outbound.offerId !== offerId) {
          const cur = peerStates.get(peerId);
          if (cur && cur.connection.phase !== "connected") {
            if (retryAttempt >= 2 && hasLiveOutboundOffer(cur, offerPeer, offerId)) cur.relaySlots[relayId] = {
              phase: "exhausted",
              sendCandidate
            };
            else clearOfferRelaySlot(cur, relayId);
            prunePeerStates(peerStates);
          }
          return;
        }
        state3.relaySlots[relayId] = { phase: "reserved" };
        handleAnnouncement(relayId, peerId, signalPeer, retryAttempt + 1).catch((err) => {
          if (!isLeaving()) logErr("signal", err);
        });
      }, retryAttempt === 0 && announceIntervals[relayId] === void 0 ? 2e3 : (announceIntervals[relayId] ?? announceIntervalMs2) * 0.9);
      unrefTimer(retryTimer);
      signalPeer(peerTopic, toJson({
        peerId: localSelfId,
        offerId,
        offer: offerSdp
      }));
      state3.relaySlots[relayId] = {
        phase: "retrying",
        retryTimer,
        sendCandidate
      };
      state3.outbound.bufferedCandidates.forEach(sendCandidate);
    };
    const replayExistingAnswerIfMatch = async (state3, relayId, peerId, offer, offerId, signalPeer) => {
      if (state3.inbound.phase !== "answering" || state3.inbound.peer.isDead || state3.inbound.replay.offer !== offer || state3.inbound.replay.offerId !== offerId) return;
      const { replay } = state3.inbound;
      const lastSentAt = replay.lastSentAt[relayId];
      if (lastSentAt !== void 0 && Date.now() - lastSentAt < 1e3) return;
      replay.lastSentAt[relayId] = Date.now();
      const peerTopic = await peerTopicOf(peerId);
      if (!isLeaving() && state3.connection.phase !== "connected" && state3.inbound.phase === "answering" && state3.inbound.replay === replay) {
        const send = (message) => {
          signalPeer(peerTopic, message);
        };
        replay.relays[relayId] = send;
        replay.messages.forEach(send);
      }
    };
    const decryptOfferDeduped = (peerId, offer, offerId) => {
      const key2 = `${peerId}|${offerId}|${offer}`;
      const existing = inFlightOfferDecrypts.get(key2);
      if (existing) return existing;
      const task = toPlain({
        type: "offer",
        sdp: offer
      }, peerId, offerId).catch((err) => {
        reportDecryptErr(peerId, "offer", err);
        return null;
      }).finally(() => {
        inFlightOfferDecrypts.delete(key2);
      });
      inFlightOfferDecrypts.set(key2, task);
      return task;
    };
    const handleOffer = async (relayId, peerId, offer, offerId, signalPeer) => {
      if (!offerId) return;
      const localSelfId = getSelfIdNow() ?? await getSelfId();
      if (shouldConnectPeer && !shouldConnectPeer(peerId, "inbound")) return;
      const existingState = peerStates.get(peerId);
      if (existingState && (existingState.inbound.phase === "answering" || existingState.outbound.phase === "answered")) return replayExistingAnswerIfMatch(existingState, relayId, peerId, offer, offerId, signalPeer);
      if (existingState && hasOutboundActivity(existingState) && localSelfId < peerId) return;
      if (atPendingCap(peerId)) return;
      const plainOffer = await decryptOfferDeduped(peerId, offer, offerId);
      if (!plainOffer || isLeaving()) return;
      const state3 = getState(peerStates, peerId);
      if (state3.connection.phase === "connected") return;
      if (state3.inbound.phase === "answering" || state3.outbound.phase === "answered") return replayExistingAnswerIfMatch(state3, relayId, peerId, offer, offerId, signalPeer);
      if (hasOutboundActivity(state3)) {
        if (localSelfId < peerId) return;
        resetOfferState(state3);
      }
      if (atPendingCap(peerId)) {
        prunePeerStates(peerStates);
        return;
      }
      const answerPeer = initPeerFn(false, config2);
      const replay = {
        offer,
        offerId,
        messages: [],
        lastSentAt: [],
        relays: []
      };
      replay.lastSentAt[relayId] = Date.now();
      const expiryTimer = createAnsweringExpiryTimer(peerId, answerPeer);
      let preAnswerCandidates = [];
      state3.didReportFailure = false;
      state3.inbound = {
        phase: "answering",
        peer: answerPeer,
        offerId,
        expiryTimer,
        didSendAnswer: false,
        replay
      };
      const isActiveAnswering = (s3) => !isLeaving() && s3.inbound.phase === "answering" && s3.inbound.peer === answerPeer && !answerPeer.isDead;
      const onClosedOrError = () => {
        if (state3.inbound.phase === "answering" && state3.inbound.peer === answerPeer && state3.connection.phase !== "connected" && state3.inbound.didSendAnswer) reportSdpFailure(state3, peerId);
        clearAnswering(state3, answerPeer);
        disconnectPeer(answerPeer, peerId);
        prunePeerStates(peerStates);
      };
      answerPeer.setHandlers({
        connect: () => {
          dialBackoffs.delete(peerId);
          connectPeer(answerPeer, peerId);
        },
        close: onClosedOrError,
        error: onClosedOrError
      });
      if (answerPeer.isDead) {
        clearAnswering(state3, answerPeer);
        prunePeerStates(peerStates);
        return;
      }
      const peerTopic = await peerTopicOf(peerId);
      if (!isActiveAnswering(state3) || state3.inbound.replay !== replay) return;
      replay.relays[relayId] = (message) => {
        signalPeer(peerTopic, message);
      };
      let publishQueue = Promise.resolve();
      const enqueueEncryptedPublish = (signal) => {
        publishQueue = publishQueue.then(async () => {
          const enc = await toCipher(signal, localSelfId, offerId);
          if (!isActiveAnswering(state3)) return;
          const isAnswer = signal.type === "answer";
          const message = toJson({
            peerId: localSelfId,
            offerId,
            ...isAnswer ? { answer: enc.sdp } : { candidate: enc.sdp }
          });
          const now8 = Date.now();
          replay.messages.push(message);
          replay.relays.forEach((send, id) => {
            if (send) {
              replay.lastSentAt[id] = now8;
              send(message);
            }
          });
          if (isAnswer && preAnswerCandidates) {
            state3.inbound.didSendAnswer = true;
            const queued = preAnswerCandidates;
            preAnswerCandidates = null;
            queued.forEach(enqueueEncryptedPublish);
          }
        }).catch(noOp2);
      };
      answerPeer.setHandlers({ signal: (signal) => {
        if (!isActiveAnswering(state3) || signal.type !== "answer" && signal.type !== "candidate") return;
        if (signal.type === "candidate" && preAnswerCandidates) preAnswerCandidates.push(signal);
        else enqueueEncryptedPublish(signal);
      } });
      await answerPeer.signal(plainOffer);
    };
    const handleCandidate = async (peerId, candidate, offerId, peer) => {
      if (!offerId) return;
      const state3 = peerStates.get(peerId);
      if (!peer && !state3?.offerPeer && !state3?.answeringPeer) return;
      let plainCandidate;
      try {
        plainCandidate = await toPlain({
          type: candidateType,
          sdp: candidate
        }, peerId, offerId);
      } catch {
        return;
      }
      const currentState = peerStates.get(peerId);
      const targetPeer = peer && !peer.isDead ? peer : currentState && hasLiveOutboundOffer(currentState, void 0, offerId) ? currentState.outbound.peer : currentState?.inbound.phase === "answering" && currentState.inbound.offerId === offerId ? currentState.inbound.peer : null;
      if (targetPeer && !targetPeer.isDead) targetPeer.signal(plainCandidate);
    };
    const handleAnswer = async (peerId, answer, offerId, peer) => {
      if (!offerId) return;
      if (shouldConnectPeer && !shouldConnectPeer(peerId, peer ? "outbound" : "inbound")) {
        if (peer) {
          reclaimLeasedOffer(peer);
          destroyAlive(peer);
        } else {
          const currentState = peerStates.get(peerId);
          if (currentState && hasLiveOutboundOffer(currentState, void 0, offerId)) resetOfferState(currentState);
        }
        return;
      }
      const localSelfId = getSelfIdNow() ?? await getSelfId();
      let plainAnswer;
      try {
        plainAnswer = await toPlain({
          type: "answer",
          sdp: answer
        }, peerId, offerId);
      } catch (err) {
        if (peer) {
          reclaimLeasedOffer(peer);
          destroyAlive(peer);
        }
        reportDecryptErr(peerId, "answer", err);
        return;
      }
      if (peer) {
        if (!claimLeasedOffer(peer) || peer.isDead) {
          destroyAlive(peer);
          return;
        }
        const state4 = getState(peerStates, peerId);
        if (state4.connection.phase === "connected" || state4.outbound.phase === "answered" || state4.inbound.phase === "answering" && !state4.inbound.peer.isDead && localSelfId > peerId) {
          peer.destroy();
          return;
        }
        if (state4.inbound.phase === "answering") clearAnswering(state4, state4.inbound.peer);
        resetOfferState(state4);
        transitionOutboundToAnswered(state4, peerId, peer, offerId);
        bindOfferPeerHandlers(state4, peerId, peer);
        peer.signal(plainAnswer);
        return;
      }
      const state3 = peerStates.get(peerId);
      if (!state3 || state3.outbound.phase !== "advertising" || state3.outbound.offerId !== offerId || state3.outbound.peer.isDead) return;
      const offerPeer = state3.outbound.peer;
      transitionOutboundToAnswered(state3, peerId, offerPeer, offerId);
      offerPeer.signal(plainAnswer);
    };
    const sendDirectPing = (peerId, localSelfId, state3, signalPeer) => peerTopicOf(peerId).then((peerSelfTopic) => {
      if (!isLeaving() && state3.connection.phase !== "connected" && state3.inbound.phase === "idle" && state3.outbound.phase !== "answered") signalPeer(peerSelfTopic, toJson({ peerId: localSelfId }));
    });
    return {
      handleMessage: (relayId) => async (topic, msg, signalPeer) => {
        try {
          if (isLeaving()) return;
          relaySignalPeers[relayId] = signalPeer;
          const parsed = parseSignalEnvelope(msg);
          if (!parsed) return;
          const [peerId, offer, answer, candidate, offerId, peer] = parsed;
          const knownSelfId = getSelfIdNow();
          if (!peerId || knownSelfId && peerId === knownSelfId) return;
          const [rootTopic, selfTopic, localSelfId] = await all([
            rootTopicP,
            selfTopicP,
            getSelfId()
          ]);
          if (peerId === localSelfId || isLeaving() || topic !== rootTopic && topic !== selfTopic) return;
          onPeerDiscovered?.(peerId, relayId, signalPeer);
          const state3 = peerStates.get(peerId);
          if (state3?.connection.phase === "connected") {
            const health3 = getConnectedPeerHealth(state3.connection.peer);
            if (health3 === "live") {
              state3.connection.unhealthySince = null;
              return;
            }
            if (health3 === "stale") clearConnectedPeer(state3);
            else {
              const nowMs = Date.now();
              if (nowMs - (state3.connection.unhealthySince ??= nowMs) < disconnectedPeerGraceMs) return;
              clearConnectedPeer(state3);
            }
          }
          if (!offer && !answer && !candidate) {
            if (shouldConnectPeer && !shouldConnectPeer(peerId, "outbound") || !peerStates.has(peerId) && atPendingCap(peerId)) return;
            const announceState = getState(peerStates, peerId);
            if (announceState.inbound.phase !== "idle" || announceState.connection.phase === "connected" || announceState.outbound.phase === "answered") return;
            if (localSelfId >= peerId && !announceState.offerPeer) {
              let lastSentByRelay = counterAnnounceTimestamps.get(announceState);
              if (!lastSentByRelay) {
                lastSentByRelay = [];
                counterAnnounceTimestamps.set(announceState, lastSentByRelay);
              }
              const lastSentAt = lastSentByRelay[relayId];
              if (lastSentAt !== void 0 && Date.now() - lastSentAt < 1e3) return;
              lastSentByRelay[relayId] = Date.now();
              await sendDirectPing(peerId, localSelfId, announceState, signalPeer);
              return;
            }
            if (isSlotAnnounceable(announceState.relaySlots[relayId])) {
              announceState.relaySlots[relayId] = { phase: "reserved" };
              await handleAnnouncement(relayId, peerId, signalPeer);
            }
            return;
          }
          if (offer) {
            await handleOffer(relayId, peerId, offer, offerId, signalPeer);
            return;
          }
          if (candidate) {
            await handleCandidate(peerId, candidate, offerId, peer);
            return;
          }
          if (answer) await handleAnswer(peerId, answer, offerId, peer);
        } catch (err) {
          if (!isLeaving()) logErr("signal", err);
        }
      },
      dialPeer: (peerId) => {
        if (!isValidSignalPeerId(peerId)) return;
        getSelfId().then((localSelfId) => {
          if (isLeaving() || !peerId || peerId === localSelfId || shouldConnectPeer && !shouldConnectPeer(peerId, "outbound") || !peerStates.has(peerId) && atPendingCap(peerId)) return;
          const state3 = getState(peerStates, peerId);
          if (state3.connection.phase === "connected" || state3.inbound.phase !== "idle" || state3.outbound.phase !== "idle" || !relaySignalPeers.some(Boolean)) return;
          const now8 = Date.now();
          const backoff = dialBackoffs.get(peerId);
          if (backoff && now8 < backoff[1]) return;
          const attempts = (backoff?.[0] ?? 0) + 1;
          dialBackoffs.set(peerId, [attempts, now8 + Math.min(6e4, 2e3 * 2 ** (attempts - 1))]);
          relaySignalPeers.forEach((signalPeer, relayId) => {
            if (!signalPeer) return;
            if (localSelfId < peerId) {
              if (state3.outbound.phase !== "answered" && isSlotAnnounceable(state3.relaySlots[relayId])) {
                state3.relaySlots[relayId] = { phase: "reserved" };
                handleAnnouncement(relayId, peerId, signalPeer).catch((err) => {
                  if (!isLeaving()) logErr("signal", err);
                });
              }
            } else sendDirectPing(peerId, localSelfId, state3, signalPeer).catch(noOp2);
          });
        }).catch((err) => {
          if (!isLeaving()) logErr("signal", err);
        });
      }
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/offer-manager.mjs
  var offerLeaseTtlMs = 18e4;
  var defaultOfferIdSize = 20;
  var offerRoomLeftErr = /* @__PURE__ */ mkErr("room left while preparing offer");
  var createOfferManager = (makeOffer) => {
    const leaseStates = /* @__PURE__ */ new WeakMap();
    const activeLeases = /* @__PURE__ */ new Set();
    let destroyed = false;
    const closeLease = (peer) => {
      const entry = leaseStates.get(peer);
      if (entry?.phase === "leased") resetTimer(entry.timer);
      activeLeases.delete(peer);
      leaseStates.set(peer, { phase: "closed" });
      peer.destroy();
    };
    const claimLeased = (peer) => {
      if (destroyed || peer.isDead) return false;
      const entry = leaseStates.get(peer);
      if (!entry) return true;
      switch (entry.phase) {
        case "leased":
          resetTimer(entry.timer);
          activeLeases.delete(peer);
          leaseStates.set(peer, { phase: "claimed" });
          return true;
        case "claimed":
          return true;
        case "closed":
          return false;
        default:
          return unreachable(entry);
      }
    };
    const reclaimLeased = (peer) => {
      if (leaseStates.get(peer)?.phase === "leased") closeLease(peer);
    };
    const checkout = (n4, leaseOffers, encryptOffer, offerIdSize2 = defaultOfferIdSize) => {
      const toRecord = async (didRetry = false) => {
        if (destroyed) throw offerRoomLeftErr;
        const peer = makeOffer();
        const offerId = genId(offerIdSize2);
        try {
          const offer = await encryptOffer(peer, offerId);
          if (destroyed) throw offerRoomLeftErr;
          if (leaseOffers) {
            const timer3 = setTimeout(() => {
              if (leaseStates.get(peer)?.phase === "leased") closeLease(peer);
            }, offerLeaseTtlMs);
            unrefTimer(timer3);
            leaseStates.set(peer, {
              phase: "leased",
              timer: timer3
            });
            activeLeases.add(peer);
            return {
              peer,
              offer,
              offerId,
              claim: () => {
                claimLeased(peer);
              },
              reclaim: () => reclaimLeased(peer)
            };
          }
          return {
            peer,
            offer,
            offerId
          };
        } catch (error) {
          peer.destroy();
          if (!didRetry && !destroyed) return toRecord(true);
          throw error;
        }
      };
      return all(alloc(n4, () => toRecord()));
    };
    return {
      checkout,
      getOffers: (n4, encryptOffer) => checkout(n4, true, encryptOffer),
      claimLeased,
      reclaimLeased,
      destroy: () => {
        if (destroyed) return;
        destroyed = true;
        for (const peer of Array.from(activeLeases)) closeLease(peer);
      }
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/peer.mjs
  var iceTimeout = 15e3;
  var iceCandidateSettleMs = 150;
  var disconnectedCloseDelayMs = 5e3;
  var iceCandidateEvent = "icecandidate";
  var iceStateEvent = "icegatheringstatechange";
  var iceConnectionStateEvent = "iceconnectionstatechange";
  var offerType = "offer";
  var answerType = "answer";
  var outOfRangePattern = /out of range/i;
  var maxPendingRemoteCandidates = 128;
  var maxRemoteCandidateSdpLength = 8192;
  var peer_default = (initiator, config2) => {
    const { trickleIce, rtcConfig, rtcPolyfill, turnConfig } = config2;
    const iceServers = [...rtcConfig?.iceServers ?? defaultIceServers, ...turnConfig ?? []];
    const pc2 = new (rtcPolyfill ?? RTCPeerConnection)({
      ...rtcConfig,
      iceServers
    });
    let connectHandler;
    let closeHandler;
    let errorHandler;
    const pendingIceGathering = /* @__PURE__ */ new Set();
    const shouldTrickleIce = trickleIce !== false;
    const pendingRemoteCandidates = [];
    let activeCandidateFlush = null;
    const streamSenders = /* @__PURE__ */ new WeakMap();
    const trackSender = (stream, sender) => {
      let senders = streamSenders.get(stream);
      if (!senders) {
        senders = /* @__PURE__ */ new Set();
        streamSenders.set(stream, senders);
      }
      senders.add(sender);
    };
    let lifecycle = { phase: "open" };
    let negotiation = { phase: "idle" };
    let offerGeneration = 0;
    let dataState = { phase: "unbound-idle" };
    let signalHandler;
    const pendingSignals = [];
    let streamHandler;
    const pendingStreams = [];
    let dataChannel = null;
    let settledOffer;
    let resolveInitialOffer = null;
    const initialOfferP = initiator ? new Promise((resolve) => {
      resolveInitialOffer = resolve;
    }) : void 0;
    const settleInitialOffer = (signal) => {
      if (resolveInitialOffer) {
        const resolve = resolveInitialOffer;
        resolveInitialOffer = null;
        settledOffer = signal;
        resolve(signal);
      }
    };
    const clearDisconnectedGrace = () => {
      if (lifecycle.phase === "disconnected-grace") {
        resetTimer(lifecycle.timer);
        lifecycle = { phase: "open" };
      }
    };
    const emitClose = () => {
      if (lifecycle.phase === "closed") return;
      if (lifecycle.phase === "disconnected-grace") resetTimer(lifecycle.timer);
      lifecycle = { phase: "closed" };
      offerGeneration += 1;
      negotiation = { phase: "idle" };
      settleInitialOffer();
      if (dataState.phase === "unbound-buffering") {
        resetTimer(dataState.deadlineTimer);
        dataState.queue.length = 0;
      }
      dataState = { phase: "closed" };
      signalHandler = void 0;
      pendingSignals.length = 0;
      streamHandler = void 0;
      pendingStreams.length = 0;
      pendingRemoteCandidates.length = 0;
      pendingIceGathering.forEach((finish) => finish());
      closeHandler?.();
    };
    const isClosed = () => {
      if (lifecycle.phase !== "closed" && pc2.connectionState === "closed") emitClose();
      return lifecycle.phase === "closed";
    };
    const emitSignal = (signal) => {
      if (isClosed()) return;
      if (signal.type === offerType) {
        const wasInitialOfferPending = resolveInitialOffer !== null;
        settleInitialOffer(signal);
        if (wasInitialOfferPending && !signalHandler && !pc2.remoteDescription) return;
      }
      if (signalHandler) signalHandler(signal);
      else pendingSignals.push(signal);
    };
    const appendSignalHandler = (handler) => {
      if (isClosed()) return;
      if (signalHandler) {
        const prev = signalHandler;
        signalHandler = (sig) => {
          prev(sig);
          handler(sig);
        };
        return;
      }
      signalHandler = handler;
      for (const queued of pendingSignals.splice(0)) {
        if (isClosed() || !signalHandler) break;
        signalHandler(queued);
      }
    };
    const localDescriptionSignal = (peerConnection) => ({
      type: peerConnection.localDescription?.type ?? offerType,
      sdp: peerConnection.localDescription?.sdp ?? ""
    });
    const getRemoteUfrag = () => pc2.remoteDescription?.sdp?.match(/a=ice-ufrag:(\S+)/)?.[1] ?? null;
    const canApplyRemoteCandidate = (candidate) => {
      if (!pc2.remoteDescription) return false;
      const remoteMLineCount = (pc2.remoteDescription.sdp?.match(/^m=/gm) ?? []).length;
      if (typeof candidate.sdpMLineIndex === "number" && remoteMLineCount > 0 && candidate.sdpMLineIndex >= remoteMLineCount) return false;
      const remoteUfrag = getRemoteUfrag();
      return !(remoteUfrag && candidate.usernameFragment && candidate.usernameFragment !== remoteUfrag);
    };
    const addIceCandidateSafe = async (candidate) => {
      try {
        await pc2.addIceCandidate(candidate);
        return true;
      } catch (err) {
        if (err instanceof Error && outOfRangePattern.test(err.message) && typeof candidate.sdpMLineIndex === "number") return false;
        throw err;
      }
    };
    const queueRemoteCandidate = (candidate) => {
      if (isClosed()) return;
      if (pendingRemoteCandidates.length >= maxPendingRemoteCandidates) pendingRemoteCandidates.shift();
      pendingRemoteCandidates.push(candidate);
    };
    const flushPendingRemoteCandidates = async () => {
      if (isClosed() || !pc2.remoteDescription) return;
      if (activeCandidateFlush) {
        await activeCandidateFlush;
        if (isClosed() || !pc2.remoteDescription) return;
      }
      if (!pendingRemoteCandidates.length) return;
      const runFlush = (async () => {
        const stillPending = [];
        try {
          while (!isClosed() && pc2.remoteDescription && pendingRemoteCandidates.length > 0) {
            const remoteUfrag = getRemoteUfrag();
            for (const candidate of pendingRemoteCandidates.splice(0)) {
              if (isClosed()) return;
              if (remoteUfrag && candidate.usernameFragment && candidate.usernameFragment !== remoteUfrag) continue;
              if (!canApplyRemoteCandidate(candidate) || !await addIceCandidateSafe(candidate)) stillPending.push(candidate);
            }
          }
        } finally {
          if (!isClosed() && stillPending.length > 0) {
            const tail = pendingRemoteCandidates.splice(0);
            for (const item of [...stillPending, ...tail]) queueRemoteCandidate(item);
          }
          activeCandidateFlush = null;
        }
      })();
      activeCandidateFlush = runFlush;
      await runFlush;
    };
    const addRemoteCandidate = async (candidate) => {
      if (activeCandidateFlush || !canApplyRemoteCandidate(candidate)) {
        queueRemoteCandidate(candidate);
        return;
      }
      if (!await addIceCandidateSafe(candidate)) queueRemoteCandidate(candidate);
    };
    const setupDataChannel = (channel) => {
      channel.binaryType = "arraybuffer";
      channel.bufferedAmountLowThreshold = 65535;
      const failData = () => {
        warn("excessive pre-handler data; disconnecting peer");
        channel.close();
        pc2.close();
        emitClose();
      };
      channel.onmessage = (e3) => {
        if (dataChannel !== channel || dataState.phase === "closed") return;
        const data = e3.data;
        const maxFrameBytes = dataState.phase === "bound" ? maxBulkFrameBytes : maxRoomFrameBytes;
        if (!(data instanceof ArrayBuffer) && !ArrayBuffer.isView(data) || data.byteLength > maxFrameBytes) {
          failData();
          return;
        }
        switch (dataState.phase) {
          case "bound":
            dataState.handler(data);
            break;
          case "unbound-idle": {
            const deadlineTimer = setTimeout(failData, pendingDataTimeoutMs);
            unrefTimer(deadlineTimer);
            dataState = {
              phase: "unbound-buffering",
              queue: [data],
              deadlineTimer
            };
            break;
          }
          case "unbound-buffering":
            if (dataState.queue.length >= 64) {
              failData();
              return;
            }
            dataState.queue.push(data);
            break;
          default:
            unreachable(dataState);
        }
      };
      channel.onopen = () => {
        if (dataChannel === channel && !isClosed()) connectHandler?.();
      };
      channel.onclose = () => {
        if (dataChannel === channel) emitClose();
      };
      channel.onerror = ({ error }) => {
        if (dataChannel !== channel || isClosed() || error?.errorDetail === "sctp-failure" && (error.sctpCauseCode === 12 || /^User-Initiated Abort\b/.test(error.message))) return;
        errorHandler?.(toError(error, "data channel error"));
      };
    };
    const expectsTurnCandidate = hasIceUrl(iceServers, /^turns?:/i);
    const expectsStunCandidate = !expectsTurnCandidate && hasIceUrl(iceServers, /^stuns?:/i);
    const targetCandidatePattern = expectsTurnCandidate ? /\btyp relay\b/ : expectsStunCandidate ? /\btyp (?:srflx|relay|prflx)\b/ : /\btyp (?:host|srflx|relay|prflx)\b/;
    const waitForIceGathering = async (peerConnection) => {
      await new Promise((resolve) => {
        let done = false;
        let settleTimeout = null;
        const finish = () => {
          if (done) return;
          done = true;
          resetTimer(timeout);
          resetTimer(settleTimeout);
          peerConnection.removeEventListener(iceStateEvent, checkState);
          peerConnection.removeEventListener(iceCandidateEvent, onCandidate);
          pendingIceGathering.delete(finish);
          resolve();
        };
        const scheduleSettle = (candidateLine = "") => {
          if (done) return;
          const sdp = `${peerConnection.localDescription?.sdp ?? ""}
${candidateLine}`;
          if (targetCandidatePattern.test(sdp)) {
            resetTimer(settleTimeout);
            settleTimeout = setTimeout(finish, iceCandidateSettleMs);
            unrefTimer(settleTimeout);
          }
        };
        const checkState = () => {
          if (peerConnection.iceGatheringState === "complete" || isClosed()) finish();
          else scheduleSettle();
        };
        const onCandidate = (event2) => {
          const { candidate } = event2;
          if (candidate) scheduleSettle(candidate.candidate);
          else finish();
        };
        const timeout = setTimeout(finish, iceTimeout);
        unrefTimer(timeout);
        pendingIceGathering.add(finish);
        peerConnection.addEventListener(iceStateEvent, checkState);
        peerConnection.addEventListener(iceCandidateEvent, onCandidate);
        checkState();
      });
      return localDescriptionSignal(peerConnection);
    };
    const readLocalDescription = () => shouldTrickleIce ? localDescriptionSignal(pc2) : waitForIceGathering(pc2);
    const emitLocalDescriptionSignal = async (expectedGen) => {
      const signal = await readLocalDescription();
      if (isClosed() || expectedGen !== void 0 && offerGeneration !== expectedGen) return;
      emitSignal(signal);
      return signal;
    };
    if (initiator) {
      dataChannel = pc2.createDataChannel("data");
      setupDataChannel(dataChannel);
    } else pc2.ondatachannel = ({ channel }) => {
      if (dataChannel && dataChannel !== channel) {
        dataChannel.onopen = dataChannel.onclose = dataChannel.onmessage = dataChannel.onerror = null;
        dataChannel.close();
      }
      dataChannel = channel;
      setupDataChannel(channel);
    };
    const createOffer = async () => {
      if (isClosed() || negotiation.phase !== "idle" || pc2.signalingState !== "stable") {
        if (isClosed()) settleInitialOffer();
        return;
      }
      const gen = ++offerGeneration;
      negotiation = {
        phase: "making-offer",
        gen
      };
      try {
        await pc2.setLocalDescription();
        if (isClosed() || offerGeneration !== gen) return;
        return await emitLocalDescriptionSignal(gen);
      } catch (err) {
        if (offerGeneration !== gen) return;
        settleInitialOffer();
        errorHandler?.(toError(err, "failed to create local offer"));
      } finally {
        if (negotiation.phase === "making-offer" && negotiation.gen === gen) negotiation = { phase: "idle" };
      }
    };
    pc2.onnegotiationneeded = () => {
      createOffer();
    };
    pc2.onicecandidate = ({ candidate }) => {
      if (!shouldTrickleIce || !candidate || isClosed()) return;
      const candidatePayload = typeof candidate.toJSON === "function" ? candidate.toJSON() : {
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
        usernameFragment: candidate.usernameFragment
      };
      emitSignal({
        type: candidateType,
        sdp: JSON.stringify(candidatePayload)
      });
    };
    const isDisconnectedState = () => pc2.connectionState === "disconnected" || pc2.iceConnectionState === "disconnected";
    const handleConnectionStateChange = () => {
      if (lifecycle.phase === "closed") return;
      const cs = pc2.connectionState;
      const is = pc2.iceConnectionState;
      if (cs === "failed" || cs === "closed" || is === "failed" || is === "closed") {
        emitClose();
        return;
      }
      if (cs === "connected" || cs === "connecting" || is === "connected" || is === "completed" || is === "checking") {
        clearDisconnectedGrace();
        return;
      }
      if (isDisconnectedState() && lifecycle.phase === "open") {
        const timer3 = setTimeout(() => {
          if (lifecycle.phase !== "disconnected-grace") return;
          lifecycle = { phase: "open" };
          if (isDisconnectedState()) emitClose();
        }, disconnectedCloseDelayMs);
        unrefTimer(timer3);
        lifecycle = {
          phase: "disconnected-grace",
          timer: timer3
        };
      }
    };
    pc2.onconnectionstatechange = handleConnectionStateChange;
    pc2.addEventListener(iceConnectionStateEvent, handleConnectionStateChange);
    pc2.ontrack = (e3) => {
      const stream = e3.streams[0];
      if (stream && !isClosed()) {
        if (streamHandler) streamHandler(stream);
        else pendingStreams.push(stream);
      }
    };
    if (initiator) queueMicrotask(() => {
      if (!isClosed() && negotiation.phase === "idle" && pc2.signalingState === "stable" && !pc2.localDescription) pc2.onnegotiationneeded?.(new Event("negotiationneeded"));
    });
    return {
      connection: pc2,
      get channel() {
        return dataChannel;
      },
      get isDead() {
        return isClosed();
      },
      getOffer: async () => {
        if (!initiator) return;
        if (resolveInitialOffer !== null) return initialOfferP;
        if (settledOffer && !pc2.remoteDescription) return settledOffer;
        return pc2.localDescription?.type === offerType ? readLocalDescription() : settledOffer;
      },
      async signal(sdp) {
        if (isClosed()) return;
        if (sdp.type === "candidate") {
          if (sdp.sdp.length > maxRemoteCandidateSdpLength) return;
          try {
            const candidate = JSON.parse(sdp.sdp);
            if (candidate && typeof candidate === "object") await addRemoteCandidate(candidate);
          } catch (err) {
            errorHandler?.(toError(err, "failed to parse remote candidate"));
          }
          return;
        }
        if (dataChannel?.readyState === "open" && !sdp.sdp?.includes("a=rtpmap")) return;
        try {
          const rtcSdp = { ...sdp };
          if (sdp.type === offerType) {
            const isCollision = negotiation.phase === "making-offer" || pc2.signalingState !== "stable" && negotiation.phase !== "applying-remote-answer";
            if (isCollision && initiator) return;
            offerGeneration += 1;
            if (negotiation.phase === "making-offer") negotiation = { phase: "idle" };
            if (isCollision && pc2.signalingState !== "stable") await all([pc2.setLocalDescription({ type: "rollback" }), pc2.setRemoteDescription(rtcSdp)]);
            else await pc2.setRemoteDescription(rtcSdp);
            await flushPendingRemoteCandidates();
            await pc2.setLocalDescription();
            return await emitLocalDescriptionSignal();
          }
          if (sdp.type === answerType) {
            negotiation = { phase: "applying-remote-answer" };
            try {
              await pc2.setRemoteDescription(rtcSdp);
              await flushPendingRemoteCandidates();
            } finally {
              if (negotiation.phase === "applying-remote-answer") negotiation = { phase: "idle" };
            }
          }
        } catch (err) {
          if (!isClosed()) errorHandler?.(toError(err, "failed to apply remote signal"));
        }
      },
      sendData: (data) => {
        if (isClosed() || !dataChannel || dataChannel.readyState === "closing" || dataChannel.readyState === "closed") throw mkErr(peerDisconnectedMsg);
        dataChannel.send(data);
      },
      destroy: () => {
        clearDisconnectedGrace();
        settleInitialOffer();
        dataChannel?.close();
        if (pc2.connectionState !== "closed") pc2.close();
        emitClose();
      },
      setHandlers: (newHandlers) => {
        if ("connect" in newHandlers) connectHandler = newHandlers.connect;
        if ("close" in newHandlers) closeHandler = newHandlers.close;
        if ("error" in newHandlers) errorHandler = newHandlers.error;
        if ("data" in newHandlers && dataState.phase !== "closed") {
          const nextDataHandler = newHandlers.data;
          if (nextDataHandler) {
            let queuedData = [];
            if (dataState.phase === "unbound-buffering") {
              resetTimer(dataState.deadlineTimer);
              queuedData = dataState.queue.splice(0);
            }
            dataState = {
              phase: "bound",
              handler: nextDataHandler
            };
            for (const frame2 of queuedData) {
              if (dataState.phase !== "bound") break;
              dataState.handler(frame2);
            }
          } else {
            if (dataState.phase === "unbound-buffering") resetTimer(dataState.deadlineTimer);
            dataState = { phase: "unbound-idle" };
          }
        }
        if (newHandlers.signal) appendSignalHandler(newHandlers.signal);
        if ("stream" in newHandlers && !isClosed()) {
          streamHandler = newHandlers.stream;
          if (streamHandler) for (const stream of pendingStreams.splice(0)) {
            if (isClosed() || !streamHandler) break;
            streamHandler(stream);
          }
        }
      },
      addStream: (stream) => {
        stream.getTracks().forEach((track) => {
          const sender = pc2.addTrack(track, stream);
          if (sender) trackSender(stream, sender);
        });
      },
      removeStream: (stream) => {
        const senders = streamSenders.get(stream);
        if (senders) {
          streamSenders.delete(stream);
          senders.forEach((sender) => pc2.removeTrack(sender));
          return;
        }
        const tracks = stream.getTracks();
        pc2.getSenders().forEach((sender) => {
          if (sender.track && tracks.includes(sender.track)) pc2.removeTrack(sender);
        });
      },
      addTrack: (track, stream) => {
        const sender = pc2.addTrack(track, stream);
        if (sender && stream) trackSender(stream, sender);
      },
      removeTrack: (track, stream) => {
        const sender = pc2.getSenders().find((s3) => s3.track === track);
        if (sender) {
          if (stream) streamSenders.get(stream)?.delete(sender);
          pc2.removeTrack(sender);
        }
      },
      replaceTrack: (oldTrack, newTrack) => {
        const sender = pc2.getSenders().find((s3) => s3.track === oldTrack);
        if (sender) return sender.replaceTrack(newTrack);
      }
    };
  };
  var defaultIceServers = [...alloc(3, (_3, i3) => `stun:stun${i3 || ""}.l.google.com:19302`), "stun:stun.cloudflare.com:3478"].map((url) => ({ urls: url }));

  // app/node_modules/@trystero-p2p/core/dist/actions.mjs
  var maxConcurrentRequestsPerPeer = 64;
  var requestFailedMsg = "request failed";
  var getEnvelopeRecord = (metadata) => isObj(metadata) && typeof metadata["r"] === "string" ? metadata : null;
  var getRequestMetadata = (metadata) => {
    const record = getEnvelopeRecord(metadata);
    return record ? [record.r, Object.hasOwn(record, "m") ? record.m : void 0] : null;
  };
  var getResponseMetadata = (metadata) => {
    const record = getEnvelopeRecord(metadata);
    return record ? [record.r, typeof record.e === "string" ? record.e : void 0] : null;
  };
  var withMetadata = (context, metadata) => metadata === void 0 ? context : {
    ...context,
    metadata
  };
  var wrapAuthMetadata = (cert, userMetadata) => cert ? {
    [authMetaKey]: cert,
    ...userMetadata === void 0 ? {} : { m: userMetadata }
  } : userMetadata;
  var extractAuthMetadata = (wireMeta) => {
    if (isObj(wireMeta) && authMetaKey in wireMeta) {
      const rawCert = wireMeta[authMetaKey];
      return [validateRoleCertificateShape(rawCert) ? rawCert : void 0, Object.hasOwn(wireMeta, "m") ? wireMeta["m"] : void 0];
    }
    return [void 0, wireMeta];
  };
  var normalizeRequiredRoles = (roles2) => {
    if (roles2 === void 0) return [];
    const list = [roles2].flat().filter(Boolean);
    if (list.length === 0) throw mkErr("action roles must contain at least one non-empty role name");
    return [...new Set(list)].sort();
  };
  var sameSortedRoles = (a4, b) => a4.length === b.length && a4.every((role, idx) => role === b[idx]);
  var createActionManager = (deps) => {
    const resolveTransport = deps.getTransport;
    const userIdOf = (peerId) => deps.getPeerUserId ? deps.getPeerUserId(peerId) : peerId;
    const rolesOf = (peerId) => deps.getPeerRoles ? [...deps.getPeerRoles(peerId)] : [];
    const hasActivePeer = (peerId) => Boolean(resolveTransport(peerId, false)?.isOpen);
    const publicActions = /* @__PURE__ */ Object.create(null);
    const internalActions = /* @__PURE__ */ new Map();
    const requestWaiters = /* @__PURE__ */ new Map();
    const activeRequestControllers = /* @__PURE__ */ new Map();
    const { makeWireAction, handleData, clearPeer: clearWirePeer } = createActionWireManager({
      resolveTransport,
      getPeerIds: deps.getPeerIds,
      canReceiveFromPeer: deps.canReceiveFromPeer,
      onPeerError: deps.onPeerError,
      ...deps.broadcastInline ? { broadcastInline: deps.broadcastInline } : {},
      ...deps.onUnknownType ? { onUnknownType: deps.onUnknownType } : {},
      ...deps.maxReceiveBytes === void 0 ? {} : { maxReceiveBytes: deps.maxReceiveBytes }
    });
    const toProgressBridge = (handler, metadata) => handler ? (progress, peerId) => {
      const res = handler(progress, withMetadata({
        peerId,
        userId: userIdOf(peerId)
      }, metadata));
      if (res && typeof res.then === "function") Promise.resolve(res).catch((err) => logErr("progress handler", err));
    } : void 0;
    const makeInternalAction = (type, options = {}) => {
      const wireType = type.startsWith("@_") ? type : `${"@_"}${type}`;
      const sendToPending = Boolean(options.sendToPending);
      const wireAction = makeWireAction(wireType, options);
      const existing = internalActions.get(wireType);
      if (existing) return existing;
      const [subProgress, emitProgress, , hasProgressListeners] = createEventEmitter("progress handler");
      const [subMessage, emitMessage] = createEventEmitter("internal action handler", (active) => {
        wireAction.onMessage(active ? (payload, peerId, metadata) => {
          emitMessage(payload, withMetadata({
            peerId,
            userId: userIdOf(peerId)
          }, metadata));
        } : null);
      });
      const [setReceiveGate, getReceiveGate] = initSingleHandler("onReceive", (handler) => {
        wireAction.onReceive(handler ? (ctx2) => handler(withMetadata({
          peerId: ctx2.peerId,
          userId: userIdOf(ctx2.peerId),
          byteLength: ctx2.byteLength,
          signal: ctx2.signal
        }, ctx2.metadata)) : null);
      });
      wireAction.onProgress((progress, peerId, metadata) => {
        if (hasProgressListeners()) emitProgress(progress, withMetadata({
          peerId,
          userId: userIdOf(peerId)
        }, metadata));
      });
      const action = lockMethods({
        send: (data, sendOpts = {}) => wireAction.send(data, deps.resolveSendTarget ? deps.resolveSendTarget(sendOpts.target, sendToPending) : sendOpts.target, sendOpts.metadata, toProgressBridge(sendOpts.onProgress, sendOpts.metadata), sendOpts.signal),
        onMessage: (handler, listenerOpts) => subMessage(handler, listenerOpts),
        onReceiveProgress: (handler, listenerOpts) => subProgress(handler, listenerOpts),
        onReceive: (handler, listenerOpts) => setReceiveGate(handler ?? getReceiveGate(), listenerOpts)
      }, [
        "onMessage",
        "onReceive",
        "onReceiveProgress"
      ]);
      internalActions.set(wireType, action);
      return action;
    };
    const closeWaiter = (waiter) => {
      const prev = waiter.state;
      switch (prev.phase) {
        case "done":
          return false;
        case "preparing":
          waiter.state = { phase: "done" };
          requestWaiters.delete(waiter.requestId);
          prev.controller.abort();
          return true;
        case "active":
          waiter.state = { phase: "done" };
          resetTimer(prev.timer);
          requestWaiters.delete(waiter.requestId);
          prev.controller.abort();
          return true;
        default:
          return unreachable(prev);
      }
    };
    const isWaiterSettled = (waiter) => waiter.state.phase === "done";
    const activateWaiter = (waiter, timeoutMs) => {
      if (waiter.state.phase !== "preparing") return false;
      let timer3 = null;
      if (timeoutMs !== void 0) {
        timer3 = setTimeout(() => {
          if (waiter.state.phase === "active") waiter.reject(makeActionError("timeout", "request timed out"));
        }, timeoutMs);
        unrefTimer(timer3);
      }
      waiter.state = {
        phase: "active",
        controller: waiter.state.controller,
        timer: timer3
      };
      return true;
    };
    const clearPeer = (id, error) => {
      clearWirePeer(id);
      const controllers = activeRequestControllers.get(id);
      if (controllers) {
        activeRequestControllers.delete(id);
        controllers.forEach((controller) => controller.abort());
      }
      const disconnectedErr = makeActionError("disconnected", toErrorMessage(error, peerDisconnectedMsg));
      for (const waiter of Array.from(requestWaiters.values())) {
        if (waiter.peerId !== id) continue;
        switch (waiter.state.phase) {
          case "preparing":
          case "active":
            waiter.reject(disconnectedErr);
            break;
          case "done":
            break;
          default:
            unreachable(waiter.state);
        }
      }
    };
    const matchResponseWaiter = (peerId, metadata) => {
      const parsed = getResponseMetadata(metadata);
      const waiter = parsed ? requestWaiters.get(parsed[0]) : void 0;
      return parsed && waiter && waiter.state.phase === "active" && waiter.peerId === peerId ? [parsed, waiter] : null;
    };
    const responseAction = makeWireAction(`${"@_"}response`, { receiveScope: (peerId, metadata) => {
      const matched = matchResponseWaiter(peerId, metadata);
      if (!matched) return null;
      const [parsed, waiter] = matched;
      if (waiter.state.phase !== "active") return null;
      const receive = parsed[1] === void 0 ? waiter.getReceive() : null;
      return [
        parsed[0],
        waiter.state.controller.signal,
        receive ? (context) => receive({
          byteLength: context.byteLength,
          peerId: context.peerId,
          userId: userIdOf(context.peerId),
          kind: "response",
          signal: context.signal,
          roles: rolesOf(context.peerId)
        }) : null,
        (reason) => {
          waiter.reject(makeActionError("rejected", reason));
        }
      ];
    } });
    responseAction.onProgress((progress, id, metadata) => {
      const matched = matchResponseWaiter(id, metadata);
      if (matched && matched[0][1] === void 0) matched[1].emitReceiveProgress(progress, {
        peerId: id,
        userId: userIdOf(id)
      });
    });
    responseAction.onMessage((payload, id, metadata) => {
      const matched = matchResponseWaiter(id, metadata);
      if (!matched) return;
      const [parsed, waiter] = matched;
      if (parsed[1] !== void 0) waiter.reject(makeActionError("rejected", parsed[1]));
      else waiter.resolve(payload);
    });
    const makeActionCore = (type, config2, internal) => {
      if (!internal && type.startsWith("@_")) throw mkErr(`action namespace "${type}" is reserved for internal protocol use`);
      if (config2 && ("onMessage" in config2 || "onRequest" in config2 || "onReceive" in config2 || "onReceiveProgress" in config2)) throw mkErr("makeAction config does not accept event handlers; subscribe via action.on*(fn)");
      const kind2 = config2?.kind ?? "message";
      const requiredRoles = normalizeRequiredRoles(config2?.roles);
      const hasRoleGuard = requiredRoles.length > 0;
      const existing = publicActions[type];
      if (existing) {
        if (existing.kind !== kind2 || existing.internal !== internal || !sameSortedRoles(existing.requiredRoles, requiredRoles)) throw actionRedefinedErr(type);
        return existing.action;
      }
      if (hasRoleGuard) deps.registerActionAuthority?.(type, requiredRoles);
      const rawAction = makeWireAction(type);
      const [subProgress, emitProgress, clearProgress, hasProgressListeners] = createEventEmitter("progress handler");
      const extractWireMeta = (metadata) => extractAuthMetadata(kind2 === "request" ? getRequestMetadata(metadata)?.[1] : metadata);
      const resolveReqPeer = (target) => (deps.resolveRequestTarget ? deps.resolveRequestTarget(target, false) : target) ?? target;
      const buildPeerContext = (peerId, userMeta) => withMetadata({
        peerId,
        userId: userIdOf(peerId),
        roles: rolesOf(peerId)
      }, userMeta);
      const buildGateContext = (context, userMeta) => ({
        ...buildPeerContext(context.peerId, userMeta),
        byteLength: context.byteLength,
        signal: context.signal,
        kind: kind2
      });
      const syncReceiveGate = () => {
        if (!Boolean(getReceiveGate()) && !hasRoleGuard) {
          rawAction.onReceive(null);
          return;
        }
        rawAction.onReceive((context) => {
          const [inlineCert, userMeta] = extractWireMeta(context.metadata);
          if (!hasRoleGuard) {
            const gate2 = getReceiveGate();
            return gate2 ? gate2(buildGateContext(context, userMeta)) : true;
          }
          if (!deps.authorizePeerAction) return false;
          const authRes = deps.authorizePeerAction(context.peerId, requiredRoles, inlineCert);
          const afterAuth = (allowed2) => {
            if (!allowed2) return false;
            const gate2 = getReceiveGate();
            return gate2 ? gate2(buildGateContext(context, userMeta)) : true;
          };
          return typeof authRes === "boolean" ? afterAuth(authRes) : authRes.then(afterAuth, () => false);
        });
      };
      const [setReceiveGate, getReceiveGate, clearReceiveGate] = initSingleHandler("onReceive", () => syncReceiveGate());
      syncReceiveGate();
      rawAction.onProgress((progress, peerId, metadata) => {
        if (hasProgressListeners()) {
          const [, userMeta] = extractWireMeta(metadata);
          emitProgress(progress, withMetadata({
            peerId,
            userId: userIdOf(peerId)
          }, userMeta));
        }
      });
      const prepareSendMeta = async (userMeta) => {
        if (!hasRoleGuard) return userMeta;
        if (!deps.getLocalActionCert) throw mkErr(`${insufficientAuthPrefix} for action "${type}": requires [${requiredRoles.join(", ")}]`);
        const cert = await deps.getLocalActionCert(requiredRoles, type);
        return wrapAuthMetadata(cert, userMeta);
      };
      if (kind2 === "message") {
        const receiveMessage = (payload, peerId, metadata) => {
          if (hasRoleGuard && (!deps.authorizePeerAction || deps.authorizePeerAction(peerId, requiredRoles) !== true)) return;
          const [, userMeta] = extractAuthMetadata(metadata);
          emitMessage(payload, buildPeerContext(peerId, userMeta));
        };
        const [subMessage, emitMessage, clearMessage] = createEventEmitter("action handler", (active) => rawAction.onMessage(active ? receiveMessage : null));
        const action = lockMethods({
          send: async (data, options = {}) => {
            throwIfAborted(options.signal);
            const wireMetadata = hasRoleGuard ? await prepareSendMeta(options.metadata) : options.metadata;
            await rawAction.send(data, deps.resolveSendTarget ? deps.resolveSendTarget(options.target, false) : options.target, wireMetadata, toProgressBridge(options.onProgress, options.metadata), options.signal);
          },
          onMessage: (handler, options) => subMessage(handler, options),
          onReceive: (handler, options) => setReceiveGate(handler, options),
          onReceiveProgress: (handler, options) => subProgress(handler, options)
        }, [
          "onMessage",
          "onReceive",
          "onReceiveProgress"
        ]);
        publicActions[type] = {
          kind: kind2,
          requiredRoles,
          action,
          internal,
          clear: () => {
            clearMessage();
            clearReceiveGate();
            clearProgress();
          }
        };
        return action;
      }
      rawAction.onReject((peerId, metadata, reason) => {
        const parsed = getRequestMetadata(metadata);
        if (parsed) responseAction.send(null, peerId, {
          r: parsed[0],
          e: reason
        }).catch(noOp2);
      });
      const receiveRequest = (payload, peerId, metadata) => {
        const parsed = getRequestMetadata(metadata);
        if (!parsed) return;
        const requestId = parsed[0];
        let peerControllers = activeRequestControllers.get(peerId);
        if ((peerControllers?.size ?? 0) >= maxConcurrentRequestsPerPeer) {
          responseAction.send(null, peerId, {
            r: requestId,
            e: "too many concurrent requests"
          }).catch(noOp2);
          return;
        }
        const controller = new AbortController();
        if (!peerControllers) {
          peerControllers = /* @__PURE__ */ new Set();
          activeRequestControllers.set(peerId, peerControllers);
        }
        peerControllers.add(controller);
        const runHandler = async () => {
          if (hasRoleGuard && (!deps.authorizePeerAction || await deps.authorizePeerAction(peerId, requiredRoles) !== true)) throw mkErr(`${insufficientAuthPrefix} for request`);
          const handler = getRequestGate();
          if (!handler) throw mkErr("no active request handler");
          const [, userMeta] = extractAuthMetadata(parsed[1]);
          const response = await handler(payload, {
            ...buildPeerContext(peerId, userMeta),
            signal: controller.signal
          });
          if (response === void 0) throw mkErr("request handler returned undefined");
          return response;
        };
        runHandler().then((response) => controller.signal.aborted ? void 0 : responseAction.send(response, peerId, { r: requestId }, void 0, controller.signal), (error) => controller.signal.aborted ? void 0 : responseAction.send(null, peerId, {
          r: requestId,
          e: toErrorMessage(error, requestFailedMsg).slice(0, 512)
        }, void 0, controller.signal)).catch(noOp2).finally(() => {
          const set5 = activeRequestControllers.get(peerId);
          set5?.delete(controller);
          if (set5 && !set5.size) activeRequestControllers.delete(peerId);
          controller.abort();
        });
      };
      const [setRequestGate, getRequestGate, clearRequestGate] = initSingleHandler("onRequest", (handler) => rawAction.onMessage(handler ? receiveRequest : null));
      const requestToResolvedPeer = async (data, resolvedTarget, displayTarget, options) => {
        const { metadata, onProgress, signal, timeoutMs } = options;
        throwIfAborted(signal);
        if (!hasActivePeer(resolvedTarget)) throw makeActionError("disconnected", noActivePeerMsg(displayTarget));
        const requestId = crypto.randomUUID();
        const controller = new AbortController();
        const { promise: responsePromise, resolve, reject } = Promise.withResolvers();
        responsePromise.catch(noOp2);
        const waiter = {
          requestId,
          peerId: resolvedTarget,
          state: {
            phase: "preparing",
            controller
          },
          getReceive: getReceiveGate,
          emitReceiveProgress: emitProgress,
          resolve: (payload) => {
            if (closeWaiter(waiter)) resolve(payload);
          },
          reject: (err) => {
            if (closeWaiter(waiter)) reject(err);
          }
        };
        requestWaiters.set(requestId, waiter);
        if (signal) {
          const rejectAsAborted = () => {
            waiter.reject(makeActionError("aborted", operationAbortedMsg));
          };
          if (signal.aborted) rejectAsAborted();
          else signal.addEventListener("abort", rejectAsAborted, {
            once: true,
            signal: controller.signal
          });
        }
        if (isWaiterSettled(waiter)) return await responsePromise;
        let innerMeta = metadata;
        if (hasRoleGuard) {
          try {
            innerMeta = await prepareSendMeta(metadata);
          } catch (err) {
            waiter.reject(toError(err, requestFailedMsg));
            return await responsePromise;
          }
          if (isWaiterSettled(waiter)) return await responsePromise;
          if (!hasActivePeer(resolvedTarget)) {
            waiter.reject(makeActionError("disconnected", noActivePeerMsg(displayTarget)));
            return await responsePromise;
          }
        }
        if (!activateWaiter(waiter, timeoutMs)) return await responsePromise;
        try {
          const sendSignal = signal ? AbortSignal.any([controller.signal, signal]) : controller.signal;
          rawAction.send(data, resolvedTarget, innerMeta === void 0 ? { r: requestId } : {
            r: requestId,
            m: innerMeta
          }, toProgressBridge(onProgress, metadata), sendSignal).catch((err) => {
            waiter.reject(toError(err, requestFailedMsg));
          });
          return await responsePromise;
        } finally {
          waiter.reject(makeActionError("aborted", operationAbortedMsg));
        }
      };
      const requestOne = (data, options) => {
        const { target, ...rest } = options;
        return requestToResolvedPeer(data, resolveReqPeer(target), target, rest);
      };
      const lockedAction = lockMethods({
        request: requestOne,
        requestMany: async (data, options) => {
          const { targets, onResult, ...requestOptions } = options;
          throwIfAborted(requestOptions.signal);
          return all(targets.map(async (target) => {
            const resolvedTarget = resolveReqPeer(target);
            const base = {
              peerId: resolvedTarget,
              userId: userIdOf(resolvedTarget) || target
            };
            let result;
            try {
              result = {
                ...base,
                status: "fulfilled",
                value: await requestToResolvedPeer(data, resolvedTarget, target, requestOptions)
              };
            } catch (err) {
              const error = toError(err, requestFailedMsg);
              if (error.kind === "aborted" || !error.kind) throw error;
              result = error.kind === "timeout" || error.kind === "disconnected" ? {
                ...base,
                status: error.kind
              } : {
                ...base,
                status: "rejected",
                error
              };
            }
            onResult?.(result);
            return result;
          }));
        },
        onRequest: (handler, options) => setRequestGate(handler, options),
        onReceive: (handler, options) => setReceiveGate(handler, options),
        onReceiveProgress: (handler, options) => subProgress(handler, options)
      }, [
        "onRequest",
        "onReceive",
        "onReceiveProgress"
      ]);
      publicActions[type] = {
        kind: kind2,
        requiredRoles,
        action: lockedAction,
        internal,
        clear: () => {
          clearRequestGate();
          clearReceiveGate();
          clearProgress();
        }
      };
      return lockedAction;
    };
    return {
      makeAction: ((type, config2) => makeActionCore(type, config2, false)),
      makeInternalAction,
      makeInternalRequestAction: (type) => {
        const wireType = type.startsWith("@_") ? type : `${"@_"}${type}`;
        return makeActionCore(wireType, { kind: "request" }, true);
      },
      handleData,
      clearPeer,
      clearListeners: () => {
        values(publicActions).forEach((entry) => {
          if (!entry.internal) entry.clear();
        });
      }
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/handshake.mjs
  var peerIdentityErr = /* @__PURE__ */ mkErr("peer identity verification failed");
  var handshakeDisconnectErr = /* @__PURE__ */ mkErr("peer disconnected during handshake");
  var defaultHandshakeTimeoutMs = 1e4;
  var maxBufferedHandshakeMessages = 16;
  var hsStepKey = `__${libId}_id`;
  var hsDomain = /* @__PURE__ */ domainTag("id-hs", 2);
  var extractDtlsFingerprints = (sdp) => {
    if (!sdp || typeof sdp !== "string") return [];
    const matches = sdp.matchAll(/^a=fingerprint:([^\r\n]+)$/gm);
    const set5 = /* @__PURE__ */ new Set();
    for (const m3 of matches) {
      const val = m3[1]?.trim().toLowerCase();
      if (val) set5.add(val);
    }
    return [...set5].sort();
  };
  var parseAndVerifyPeerIdentityClaims = async (raw, expectedStep, remotePeerId, expectedRemoteDtls, localDtls = []) => {
    if (!raw || typeof raw !== "object") throw peerIdentityErr;
    const msg = raw;
    if (msg[hsStepKey] !== expectedStep || typeof msg.n !== "string" || msg.n.length < 16 || !Array.isArray(msg.dtls) || !isStr(msg.uid) || typeof msg.pk !== "string" || typeof msg.uk !== "string" || expectedStep === 2 && (typeof msg.ps !== "string" || typeof msg.us !== "string")) throw peerIdentityErr;
    const dtls = msg.dtls.filter((x3) => typeof x3 === "string");
    if (expectedRemoteDtls.length > 0 && expectedRemoteDtls.join(",") !== dtls.join(",") || localDtls.length > 0 && dtls.length === 0) throw mkErr("DTLS fingerprint mismatch");
    const peerPubJwk = compactPubToJwk(msg.pk);
    const userPubJwk = compactPubToJwk(msg.uk);
    if (!peerPubJwk || !userPubJwk) throw peerIdentityErr;
    const [peerOk, userOk] = await all([verifyPeerIdKey(remotePeerId, peerPubJwk), verifyUserIdKey(msg.uid, userPubJwk)]);
    if (!peerOk || !userOk) throw peerIdentityErr;
    return [
      msg.n,
      dtls,
      msg.uid,
      peerPubJwk,
      userPubJwk,
      typeof msg.ps === "string" ? msg.ps : void 0,
      typeof msg.us === "string" ? msg.us : void 0
    ];
  };
  var verifyTranscriptDualSignatures = async (transcriptBytes, peerSigB64, userSigB64, peerPubJwk, userPubJwk) => {
    const [peerOk, userOk] = await all([verifyWithP256(fromBase64Url(peerSigB64), transcriptBytes, peerPubJwk), verifyWithP256(fromBase64Url(userSigB64), transcriptBytes, userPubJwk)]);
    if (!peerOk || !userOk) throw peerIdentityErr;
  };
  var createIdentityHandshake = (deps) => {
    const { endpointIdentityP, appId, roomId, getUserIdentity, onVerified } = deps;
    const signTranscript = async (transcriptBytes, localUser) => {
      const localEndpoint = await endpointIdentityP;
      const [psBytes, usBytes] = await all([localEndpoint.sign(transcriptBytes), localUser.sign(transcriptBytes)]);
      return {
        ps: toBase64Url(psBytes),
        us: toBase64Url(new Uint8Array(usBytes))
      };
    };
    const encodeTranscript = (resolvedRoomId, initPeerId, respPeerId, initNonce, respNonce, initDtls, respDtls, initUid, respUid) => encodeBytes(toJson([
      hsDomain,
      appId,
      resolvedRoomId,
      initPeerId,
      respPeerId,
      initNonce,
      respNonce,
      initDtls,
      respDtls,
      initUid,
      respUid
    ]));
    const run = async (remotePeerId, send, receive, isInitiator, peerHandle) => {
      const [resolvedRoomId, localUser, localEndpoint] = await all([
        roomId,
        getUserIdentity(),
        endpointIdentityP
      ]);
      const effectiveSelfId = localEndpoint.peerId;
      const peer = peerHandle ?? deps.getPeerHandle?.(remotePeerId);
      const localDtls = extractDtlsFingerprints(peer?.connection?.localDescription?.sdp);
      const remoteDtls = extractDtlsFingerprints(peer?.connection?.remoteDescription?.sdp);
      if (peer?.connection && (!localDtls.length || !remoteDtls.length)) throw mkErr("DTLS fingerprint missing");
      const sendClaims = (step2, n4, extra) => send({
        [hsStepKey]: step2,
        n: n4,
        dtls: localDtls,
        uid: localUser.userId,
        pk: jwkToCompactPub(localEndpoint.signPubJwk),
        uk: jwkToCompactPub(localUser.signPubJwk),
        ...extra
      });
      const verifyStep = (raw, step2) => parseAndVerifyPeerIdentityClaims(raw, step2, remotePeerId, remoteDtls, localDtls);
      const resolveRemoteDtls = (claimed) => remoteDtls.length > 0 ? remoteDtls : claimed;
      const toVerified = (userId, peerPubKey, userPubKey) => ({
        userId,
        peerPubKey,
        userPubKey
      });
      if (isInitiator) {
        const initNonce = crypto.randomUUID();
        await sendClaims(1, initNonce);
        const { data: step2 } = await receive();
        const [rNonce, rDtls, rUid, rPeerPub, rUserPub, rPs, rUs] = await verifyStep(step2, 2);
        const transcriptBytes2 = encodeTranscript(resolvedRoomId, effectiveSelfId, remotePeerId, initNonce, rNonce, localDtls, resolveRemoteDtls(rDtls), localUser.userId, rUid);
        await verifyTranscriptDualSignatures(transcriptBytes2, rPs, rUs, rPeerPub, rUserPub);
        const sigs = await signTranscript(transcriptBytes2, localUser);
        const sendStep3 = () => send({
          [hsStepKey]: 3,
          ...sigs
        });
        const verified2 = toVerified(rUid, rPeerPub, rUserPub);
        try {
          onVerified?.(remotePeerId, verified2, peer);
        } catch (err) {
          if (err === peerBannedErr) await sendStep3();
          throw err;
        }
        await sendStep3();
        return verified2;
      }
      const { data: step1 } = await receive();
      const [iNonce, iDtls, iUid, iPeerPub, iUserPub] = await verifyStep(step1, 1);
      const respNonce = crypto.randomUUID();
      const transcriptBytes = encodeTranscript(resolvedRoomId, remotePeerId, effectiveSelfId, iNonce, respNonce, resolveRemoteDtls(iDtls), localDtls, iUid, localUser.userId);
      await sendClaims(2, respNonce, await signTranscript(transcriptBytes, localUser));
      const { data: step3 } = await receive();
      if (!step3 || typeof step3 !== "object") throw peerIdentityErr;
      const msg3 = step3;
      if (msg3[hsStepKey] !== 3 || typeof msg3.ps !== "string" || typeof msg3.us !== "string") throw peerIdentityErr;
      await verifyTranscriptDualSignatures(transcriptBytes, msg3.ps, msg3.us, iPeerPub, iUserPub);
      const verified = toVerified(iUid, iPeerPub, iUserPub);
      onVerified?.(remotePeerId, verified, peer);
      return verified;
    };
    return { run };
  };
  var clearQueue = (queue2, error) => {
    queue2.messages.length = 0;
    for (const [, reject] of queue2.waiters.splice(0)) reject(error);
  };
  var clearEntryTimer = (entry) => {
    if ("timer" in entry) resetTimer(entry.timer);
  };
  var createHandshakeManager = (deps) => {
    const { selfIdP, onPeerHandshake, onHandshakeError, deferResponderReady, sendHandshakeData, sendHandshakeReady, onLocalHandshakePassed, acquireAdmissionSlot, beforeSendHandshakeReady, onActivate, onFailure } = deps;
    const peerStates = /* @__PURE__ */ new Map();
    const getCurrentPending = (id, peer) => {
      const entry = peerStates.get(id);
      if (!entry || entry.phase === "active" || peer && entry.peer !== peer) return;
      return entry;
    };
    const activatePeer = (id, entry) => {
      clearEntryTimer(entry);
      peerStates.set(id, {
        phase: "active",
        peer: entry.peer
      });
      onActivate(id, entry.peer);
    };
    const failPeerHandshake = (id, peer, reason) => {
      const entry = peerStates.get(id);
      if (!entry || entry.peer !== peer) return;
      clearEntryTimer(entry);
      onHandshakeError?.(id, reason);
      onFailure(id, peer, reason);
    };
    const beginPreparingReady = (id, peer, timer3, remoteReady) => {
      if (!acquireAdmissionSlot(id, peer)) return;
      const current = getCurrentPending(id, peer);
      if (!current) return;
      const nextRemoteReady = remoteReady || current.phase === "awaiting-remote-ready" || "remoteReady" in current && current.remoteReady;
      peerStates.set(id, {
        phase: "preparing-ready",
        peer,
        timer: timer3,
        remoteReady: nextRemoteReady
      });
      const finishReady = (payload) => {
        const preparing = peerStates.get(id);
        if (!preparing || preparing.phase !== "preparing-ready" || preparing.peer !== peer) return;
        const isRemoteReady = preparing.remoteReady;
        if (isRemoteReady) {
          clearEntryTimer(preparing);
          peerStates.set(id, {
            phase: "active",
            peer
          });
        } else peerStates.set(id, {
          phase: "awaiting-peer-ready",
          peer,
          timer: preparing.timer
        });
        sendHandshakeReady(payload || "", id).catch((err) => failPeerHandshake(id, peer, mkErr(`handshake ready send failed: ${toErrorMessage(err, "send failed")}`)));
        if (isRemoteReady) onActivate(id, peer);
      };
      let prep;
      try {
        prep = beforeSendHandshakeReady(id, peer);
      } catch {
        prep = void 0;
      }
      if (prep) {
        prep.then(finishReady, () => finishReady());
        return;
      }
      finishReady();
    };
    const clearPeerInternal = (id, error) => {
      const entry = peerStates.get(id);
      if (!entry) return;
      clearEntryTimer(entry);
      if ("queue" in entry) clearQueue(entry.queue, error);
      peerStates.delete(id);
    };
    return {
      addPeer: (id, peer) => {
        if (peerStates.has(id)) clearPeerInternal(id, handshakeDisconnectErr);
        peerStates.set(id, {
          phase: "added",
          peer,
          queue: {
            messages: [],
            waiters: []
          },
          remoteReady: false
        });
      },
      clearPeer: clearPeerInternal,
      canReceiveFromPeer: (id, receiveWhilePending) => {
        const entry = peerStates.get(id);
        return Boolean(entry && (entry.phase === "active" || receiveWhilePending));
      },
      start: (id, peer) => {
        const existing = peerStates.get(id);
        if (!existing || existing.phase !== "added" || existing.peer !== peer) return;
        const timer3 = setTimeout(() => failPeerHandshake(id, peer, mkErr(`handshake timed out after ${defaultHandshakeTimeoutMs}ms`)), defaultHandshakeTimeoutMs);
        unrefTimer(timer3);
        peerStates.set(id, {
          phase: "running-steps",
          peer,
          timer: timer3,
          role: "resolving",
          queue: existing.queue,
          remoteReady: existing.remoteReady
        });
        const sendHandshake = async (data, metadata) => {
          if (peerStates.get(id)?.peer !== peer) throw handshakeDisconnectErr;
          await sendHandshakeData(data, id, metadata);
        };
        const receiveHandshake = () => new Promise((resolve, reject) => {
          const current = peerStates.get(id);
          if (!current || current.peer !== peer || current.phase !== "running-steps") {
            reject(handshakeDisconnectErr);
            return;
          }
          const buffered = current.queue.messages.shift();
          if (buffered) {
            resolve(buffered);
            return;
          }
          current.queue.waiters.push([resolve, reject]);
        });
        selfIdP.then((effectiveSelfId) => {
          const isInitiator = effectiveSelfId < id;
          const current = peerStates.get(id);
          if (current?.phase === "running-steps" && current.peer === peer) peerStates.set(id, {
            ...current,
            role: isInitiator ? "initiator" : "responder"
          });
          return onPeerHandshake(id, sendHandshake, receiveHandshake, isInitiator, peer);
        }).then(() => {
          const current = peerStates.get(id);
          if (!current || current.phase !== "running-steps" || current.peer !== peer) return;
          clearQueue(current.queue, handshakeDisconnectErr);
          if (!onLocalHandshakePassed(id, peer)) return;
          const latest = peerStates.get(id);
          if (!latest || latest.phase !== "running-steps" || latest.peer !== peer) return;
          if (deferResponderReady && latest.role === "responder" && !latest.remoteReady) {
            peerStates.set(id, {
              phase: "awaiting-remote-ready",
              peer,
              timer: latest.timer
            });
            return;
          }
          beginPreparingReady(id, peer, latest.timer, latest.remoteReady);
        }).catch((err) => failPeerHandshake(id, peer, toError(err, "handshake failed")));
      },
      receiveData: (data, id, metadata) => {
        const entry = peerStates.get(id);
        if (!entry || !("queue" in entry)) return;
        const payload = metadata === void 0 ? { data } : {
          data,
          metadata
        };
        const waiter = entry.queue.waiters.shift();
        if (waiter) {
          waiter[0](payload);
          return;
        }
        if (entry.queue.messages.length >= maxBufferedHandshakeMessages) {
          failPeerHandshake(id, entry.peer, mkErr("too many pending handshake messages"));
          return;
        }
        entry.queue.messages.push(payload);
      },
      receiveReady: (id) => {
        const entry = peerStates.get(id);
        if (!entry || entry.phase === "active") return;
        switch (entry.phase) {
          case "added":
          case "running-steps":
          case "preparing-ready":
            peerStates.set(id, {
              ...entry,
              remoteReady: true
            });
            return;
          case "awaiting-remote-ready":
            beginPreparingReady(id, entry.peer, entry.timer, true);
            return;
          case "awaiting-peer-ready":
            activatePeer(id, entry);
            return;
          default:
            unreachable(entry);
        }
      },
      getPeer: (id) => peerStates.get(id)?.peer
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/media.mjs
  var isStreamTracked = (entry) => entry?.phase === "waiting" || entry?.phase === "active";
  var toParsedMediaMeta = (value) => {
    if (!isObj(value) || typeof value["k"] !== "string") return null;
    const rawTrackCount = value["t"];
    const hasMetadata = Object.hasOwn(value, "m");
    return {
      key: value["k"],
      streamId: typeof value["s"] === "string" ? value["s"] : void 0,
      expectedTrackCount: typeof rawTrackCount === "number" && Number.isInteger(rawTrackCount) && rawTrackCount >= 0 ? rawTrackCount : void 0,
      hasMetadata,
      metadata: hasMetadata ? value["m"] : void 0
    };
  };
  var tracksOf = (stream) => stream?.getTracks?.() ?? [];
  var streamIdOf = (stream) => typeof stream.id === "string" ? stream.id : void 0;
  var waitingForTracks = (expectedCount, currentTracks) => expectedCount !== void 0 && expectedCount > 0 && currentTracks.length < expectedCount;
  var bindTargetEvent = (target, event2, listener, cleanups) => {
    if (typeof target.addEventListener === "function" && typeof target.removeEventListener === "function") {
      target.addEventListener(event2, listener);
      cleanups.push(() => {
        target.removeEventListener?.(event2, listener);
      });
    }
  };
  var makeStreamKeyGetter = () => {
    const localStreamKeys = /* @__PURE__ */ new WeakMap();
    return (stream) => {
      let key2 = localStreamKeys.get(stream);
      if (!key2) {
        key2 = crypto.randomUUID();
        localStreamKeys.set(stream, key2);
      }
      return key2;
    };
  };
  var createMediaIdentityCache = () => {
    const remoteStreamsByKey = /* @__PURE__ */ new Map();
    const remoteStreamsById = /* @__PURE__ */ new Map();
    const remoteStreamKeys = /* @__PURE__ */ new WeakMap();
    return {
      getStreamKey: makeStreamKeyGetter(),
      rememberRemoteStream: (key2, stream, streamId) => {
        const previous = remoteStreamKeys.get(stream);
        if (previous !== void 0 && remoteStreamsByKey.get(previous) === stream) remoteStreamsByKey.delete(previous);
        remoteStreamKeys.set(stream, key2);
        remoteStreamsByKey.set(key2, stream);
        if (streamId) remoteStreamsById.set(streamId, stream);
      },
      getRemoteStream: (key2, streamId) => remoteStreamsByKey.get(key2) ?? (streamId ? remoteStreamsById.get(streamId) : void 0),
      hasRemoteMedia: () => remoteStreamsByKey.size > 0,
      clearRemote: () => {
        remoteStreamsByKey.clear();
        remoteStreamsById.clear();
      }
    };
  };
  var findWaitingStream = (peerState, streamId) => {
    for (const [stream, record] of peerState.streams) if (record.phase === "waiting" && (!streamId || stream.id === streamId)) return stream;
  };
  var countWaitingStreams = (peerState) => {
    let count3 = 0;
    for (const record of peerState.streams.values()) if (record.phase === "waiting") count3++;
    return count3;
  };
  var createMediaManager = ({ iterate, isActive, preparePeer, getPeerUserId, onPeerError, onPeerMediaPinChange }) => {
    const peerRemoteMedia = /* @__PURE__ */ new Map();
    const peerLocalMedia = /* @__PURE__ */ new Map();
    const [subStream, emitStreamEvt, clearStreamEvt] = createEventEmitter("peer stream handler");
    const getLocalStreamKey = makeStreamKeyGetter();
    const localStreamMetas = /* @__PURE__ */ new WeakMap();
    const localStreamRawTracks = /* @__PURE__ */ new WeakMap();
    const globalReplacedTracks = /* @__PURE__ */ new WeakMap();
    let nextLocalSyncGen = 0;
    const ensurePeerRemoteMedia = (id) => {
      let state3 = peerRemoteMedia.get(id);
      if (!state3) {
        state3 = {
          identityCache: createMediaIdentityCache(),
          metaQueue: [],
          streams: /* @__PURE__ */ new Map()
        };
        peerRemoteMedia.set(id, state3);
      }
      return state3;
    };
    const ensurePeerLocalMedia = (id) => {
      let state3 = peerLocalMedia.get(id);
      if (!state3) {
        state3 = { streams: /* @__PURE__ */ new Map() };
        peerLocalMedia.set(id, state3);
      }
      return state3;
    };
    const hasActiveRemoteMediaForPeer = (id) => {
      const remote2 = peerRemoteMedia.get(id);
      if (!remote2) return false;
      for (const record of remote2.streams.values()) if (record.phase === "active") return true;
      return false;
    };
    const hasSyncedLocalMediaForPeer = (id) => Boolean(peerLocalMedia.get(id)?.streams.size);
    const updatePeerPin = (id) => {
      onPeerMediaPinChange?.(id, hasActiveRemoteMediaForPeer(id) || hasSyncedLocalMediaForPeer(id));
    };
    const getMediaPeer = async (id, directPeer) => {
      const mediaPeer = directPeer ?? (preparePeer ? await preparePeer(id) : void 0);
      if (!mediaPeer) throw peerDisconnectedErr;
      return mediaPeer;
    };
    const resolveTrack = (track) => {
      let current = track;
      const seen5 = /* @__PURE__ */ new Set();
      while (!seen5.has(current)) {
        const next = globalReplacedTracks.get(current);
        if (!next) break;
        seen5.add(current);
        current = next;
      }
      return current;
    };
    const resolveStreamTracks = (stream) => {
      const rawTracks = tracksOf(stream);
      const prevRaw = localStreamRawTracks.get(stream);
      if (prevRaw) {
        for (const track of rawTracks) if (!prevRaw.has(track)) globalReplacedTracks.delete(track);
      }
      localStreamRawTracks.set(stream, new Set(rawTracks));
      return rawTracks.map(resolveTrack);
    };
    const isRemoteStreamActive = (stream, hadTracks) => {
      if ("active" in stream && stream.active === false) return false;
      const tracks = stream.getTracks?.();
      if (!tracks) return true;
      if (hadTracks && tracks.length === 0) return false;
      return tracks.length === 0 || !tracks.every((t3) => t3?.readyState === "ended");
    };
    const deactivateRemoteStream = (id, peerState, stream, entry) => {
      if (peerState.streams.get(stream) !== entry) return;
      entry.cleanup();
      peerState.streams.set(stream, {
        phase: "inactive",
        key: entry.key
      });
      updatePeerPin(id);
    };
    const deactivateAllPeerRemoteStreams = (peerState) => {
      for (const [stream, record] of Array.from(peerState.streams.entries())) switch (record.phase) {
        case "waiting":
          record.cleanup();
          peerState.streams.delete(stream);
          break;
        case "active":
          record.cleanup();
          peerState.streams.set(stream, {
            phase: "inactive",
            key: record.key
          });
          break;
        case "inactive":
          break;
        default:
          unreachable(record);
      }
    };
    const toMediaCtx = (id, hasMetadata, metadata) => {
      const userId = getPeerUserId ? getPeerUserId(id) : id;
      return hasMetadata && metadata !== void 0 ? {
        peerId: id,
        userId,
        metadata
      } : {
        peerId: id,
        userId
      };
    };
    const matchQueuedMetaForStream = (peerState, stream) => {
      if (!peerState.metaQueue.length) return null;
      const streamId = streamIdOf(stream);
      const index = streamId ? peerState.metaQueue.findIndex((meta) => !meta.streamId || meta.streamId === streamId) : 0;
      if (index < 0) return null;
      const candidate = peerState.metaQueue[index];
      if (waitingForTracks(candidate.expectedTrackCount, tracksOf(stream))) return null;
      peerState.metaQueue.splice(index, 1);
      return candidate;
    };
    const tryPromoteStreamFromQueuedMeta = (id, stream) => {
      if (!isActive(id)) return false;
      const peerState = peerRemoteMedia.get(id);
      if (!peerState) return false;
      const matched = matchQueuedMetaForStream(peerState, stream);
      if (!matched) return false;
      activateRemoteStream(id, peerState, matched.key, stream, matched.hasMetadata, matched.metadata);
      return true;
    };
    const ensureWaitingStream = (id, peerState, stream) => {
      const existing = peerState.streams.get(stream);
      if (isStreamTracked(existing)) return;
      if (countWaitingStreams(peerState) >= 64) return;
      const cleanups = [];
      bindTargetEvent(stream, "addtrack", () => {
        tryPromoteStreamFromQueuedMeta(id, stream);
      }, cleanups);
      peerState.streams.set(stream, {
        phase: "waiting",
        cleanup: () => {
          while (cleanups.length > 0) cleanups.pop()();
        }
      });
    };
    const activateRemoteStream = (id, peerState, key2, stream, hasMetadata, metadata) => {
      if (!isActive(id)) return;
      peerState.identityCache.rememberRemoteStream(key2, stream, streamIdOf(stream));
      const prev = peerState.streams.get(stream);
      if (isStreamTracked(prev)) prev.cleanup();
      const curTracks = tracksOf(stream);
      let hadTracks = Boolean(prev?.phase === "active" && prev.hadTracks || curTracks.length > 0);
      if (!isRemoteStreamActive(stream, hadTracks)) {
        peerState.streams.set(stream, {
          phase: "inactive",
          key: key2
        });
        if (prev?.phase === "active") updatePeerPin(id);
        return;
      }
      const metaSig = hasMetadata && metadata !== void 0 ? `m:${toJson(metadata)}` : "";
      const prevEmittedSig = prev?.phase === "active" ? prev.emittedSig : void 0;
      const cleanups = [];
      const observedTracks = /* @__PURE__ */ new Set();
      const cleanup = () => {
        while (cleanups.length > 0) cleanups.pop()();
      };
      let currentEntry = {
        phase: "active",
        key: key2,
        hasMetadata,
        metadata,
        emittedSig: metaSig,
        hadTracks,
        cleanup
      };
      const pruneIfInactive = () => {
        if (!isRemoteStreamActive(stream, hadTracks)) deactivateRemoteStream(id, peerState, stream, currentEntry);
      };
      const observeTrack = (track) => {
        if (!track || observedTracks.has(track)) return;
        observedTracks.add(track);
        if (!hadTracks) {
          hadTracks = true;
          if (peerState.streams.get(stream) === currentEntry) {
            currentEntry = {
              ...currentEntry,
              hadTracks: true
            };
            peerState.streams.set(stream, currentEntry);
          }
        }
        bindTargetEvent(track, "ended", pruneIfInactive, cleanups);
      };
      const onDynamicTrackAdded = () => {
        if (peerState.streams.get(stream) !== currentEntry) return;
        for (const track of tracksOf(stream)) observeTrack(track);
        if (!tryPromoteStreamFromQueuedMeta(id, stream)) pruneIfInactive();
      };
      bindTargetEvent(stream, "removetrack", pruneIfInactive, cleanups);
      bindTargetEvent(stream, "inactive", pruneIfInactive, cleanups);
      bindTargetEvent(stream, "addtrack", onDynamicTrackAdded, cleanups);
      for (const track of curTracks) observeTrack(track);
      currentEntry = {
        ...currentEntry,
        hadTracks
      };
      peerState.streams.set(stream, currentEntry);
      updatePeerPin(id);
      if (prevEmittedSig !== metaSig) emitStreamEvt(stream, toMediaCtx(id, hasMetadata, metadata));
    };
    return {
      addStream: async (stream, options, sendMeta) => {
        const key2 = getLocalStreamKey(stream);
        const metadata = Object.hasOwn(options, "metadata") ? (localStreamMetas.set(stream, options.metadata), options.metadata) : localStreamMetas.get(stream);
        const initialEffectiveTracks = resolveStreamTracks(stream);
        await all(iterate(options.target, async (id, directPeer) => {
          const opGen = ++nextLocalSyncGen;
          const peerLocal = ensurePeerLocalMedia(id);
          const prevEntry = peerLocal.streams.get(stream);
          peerLocal.streams.set(stream, prevEntry?.phase === "synced" ? {
            phase: "synced",
            syncGen: opGen,
            appliedTracks: prevEntry.appliedTracks
          } : {
            phase: "syncing-initial",
            syncGen: opGen
          });
          updatePeerPin(id);
          const rollbackInitialIfCurrent = () => {
            const curLocal = peerLocalMedia.get(id);
            const cur = curLocal?.streams.get(stream);
            if (cur?.syncGen === opGen && cur.phase === "syncing-initial") {
              curLocal.streams.delete(stream);
              if (!curLocal.streams.size) peerLocalMedia.delete(id);
              updatePeerPin(id);
            }
          };
          let mediaPeer;
          try {
            mediaPeer = await getMediaPeer(id, directPeer);
          } catch (err) {
            rollbackInitialIfCurrent();
            throw err;
          }
          if (peerLocalMedia.get(id)?.streams.get(stream)?.syncGen !== opGen) return;
          try {
            await sendMeta({
              k: key2,
              s: stream.id,
              ...initialEffectiveTracks.length > 0 ? { t: initialEffectiveTracks.length } : {},
              ...metadata === void 0 ? {} : { m: metadata }
            }, { target: id });
          } catch (err) {
            rollbackInitialIfCurrent();
            throw err;
          }
          const current = peerLocalMedia.get(id)?.streams.get(stream);
          if (!current || current.syncGen !== opGen) return;
          const latestRawTracks = tracksOf(stream);
          const latestEffectiveTracks = latestRawTracks.map(resolveTrack);
          switch (current.phase) {
            case "syncing-initial":
              peerLocalMedia.get(id)?.streams.set(stream, {
                phase: "synced",
                syncGen: opGen,
                appliedTracks: new Set(latestEffectiveTracks)
              });
              if (latestEffectiveTracks.length !== latestRawTracks.length || latestEffectiveTracks.some((track, index) => track !== latestRawTracks[index])) latestEffectiveTracks.forEach((track) => mediaPeer.addTrack(track, stream));
              else mediaPeer.addStream(stream);
              return;
            case "synced": {
              const nextSet = new Set(latestEffectiveTracks);
              for (const prevTrack of current.appliedTracks.difference(nextSet)) {
                mediaPeer.removeTrack(prevTrack, stream);
                current.appliedTracks.delete(prevTrack);
              }
              for (const nextTrack of nextSet.difference(current.appliedTracks)) {
                mediaPeer.addTrack(nextTrack, stream);
                current.appliedTracks.add(nextTrack);
              }
              return;
            }
            default:
              unreachable(current);
          }
        }));
      },
      removeStream: (stream, target) => {
        if (!target) {
          localStreamMetas.delete(stream);
          localStreamRawTracks.delete(stream);
        }
        iterate(target, (id, directPeer) => {
          const peerLocal = peerLocalMedia.get(id);
          const prevEntry = peerLocal?.streams.get(stream);
          if (peerLocal) {
            peerLocal.streams.delete(stream);
            if (!peerLocal.streams.size) peerLocalMedia.delete(id);
          }
          updatePeerPin(id);
          if (!directPeer || prevEntry?.phase === "syncing-initial") return;
          directPeer.removeStream(stream);
          if (prevEntry?.phase === "synced") for (const track of prevEntry.appliedTracks.difference(new Set(tracksOf(stream)))) directPeer.removeTrack(track, stream);
        });
      },
      replaceTrack: async (oldTrack, newTrack, target) => {
        globalReplacedTracks.set(oldTrack, newTrack);
        globalReplacedTracks.delete(newTrack);
        await all(iterate(target, async (id, directPeer) => {
          const peerLocal = peerLocalMedia.get(id);
          let hasMatchingStream = false;
          if (peerLocal) {
            for (const [stream, streamEntry] of peerLocal.streams.entries()) if (streamEntry.phase === "synced" && streamEntry.appliedTracks.has(oldTrack)) {
              streamEntry.appliedTracks.delete(oldTrack);
              streamEntry.appliedTracks.add(newTrack);
              hasMatchingStream = true;
            } else if (streamEntry.phase === "syncing-initial" && tracksOf(stream).some((raw) => raw === oldTrack || resolveTrack(raw) === newTrack)) hasMatchingStream = true;
          }
          if (!hasMatchingStream && !directPeer) return;
          await (await getMediaPeer(id, directPeer)).replaceTrack(oldTrack, newTrack);
        }));
      },
      receiveStreamMeta: (meta, id) => {
        if (!isActive(id)) return;
        const parsed = toParsedMediaMeta(meta);
        if (!parsed) return;
        const peerState = ensurePeerRemoteMedia(id);
        const waitingStream = findWaitingStream(peerState, parsed.streamId);
        const candidateStream = waitingStream ?? peerState.identityCache.getRemoteStream(parsed.key, parsed.streamId);
        const candidateTracks = tracksOf(candidateStream);
        if (candidateStream && (waitingStream !== void 0 || candidateTracks.length > 0) && !waitingForTracks(parsed.expectedTrackCount, candidateTracks)) {
          const staleMetaIdx = peerState.metaQueue.findIndex((item) => item.key === parsed.key);
          if (staleMetaIdx >= 0) peerState.metaQueue.splice(staleMetaIdx, 1);
          activateRemoteStream(id, peerState, parsed.key, candidateStream, parsed.hasMetadata, parsed.metadata);
          return;
        }
        if (candidateStream && waitingForTracks(parsed.expectedTrackCount, candidateTracks)) ensureWaitingStream(id, peerState, candidateStream);
        const existingIdx = peerState.metaQueue.findIndex((item) => item.key === parsed.key);
        if (existingIdx >= 0) {
          peerState.metaQueue[existingIdx] = parsed;
          return;
        }
        if (peerState.metaQueue.length >= 64) {
          warn("too many pending stream metadata messages");
          onPeerError(id, mkErr("too many pending media metadata messages"));
          return;
        }
        peerState.metaQueue.push(parsed);
      },
      receiveRemoteStream: (id, stream) => {
        if (!isActive(id)) return;
        const peerState = ensurePeerRemoteMedia(id);
        const matched = matchQueuedMetaForStream(peerState, stream);
        if (matched) {
          activateRemoteStream(id, peerState, matched.key, stream, matched.hasMetadata, matched.metadata);
          return;
        }
        ensureWaitingStream(id, peerState, stream);
      },
      clearPeer: (id) => {
        const remote2 = peerRemoteMedia.get(id);
        if (remote2) {
          deactivateAllPeerRemoteStreams(remote2);
          peerRemoteMedia.delete(id);
        }
        peerLocalMedia.delete(id);
        onPeerMediaPinChange?.(id, false);
      },
      clearListeners: () => {
        clearStreamEvt();
        for (const [id, peerState] of peerRemoteMedia) {
          deactivateAllPeerRemoteStreams(peerState);
          updatePeerPin(id);
        }
      },
      onPeerStream: (handler, options) => subStream(handler, options, () => {
        const items = [];
        for (const [id, peerState] of peerRemoteMedia) {
          if (!isActive(id)) {
            deactivateAllPeerRemoteStreams(peerState);
            updatePeerPin(id);
            continue;
          }
          for (const [stream, record] of Array.from(peerState.streams.entries())) {
            if (record.phase !== "active") continue;
            if (!isRemoteStreamActive(stream, record.hadTracks)) {
              deactivateRemoteStream(id, peerState, stream, record);
              continue;
            }
            items.push([stream, toMediaCtx(id, record.hasMetadata, record.metadata)]);
          }
        }
        return items;
      })
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/state.mjs
  var defaultMaxStateBytes = 16384;
  var maxAllowedStateBytes = 65536;
  var maxUserStateBytesPerUser = 65536;
  var minSlotBroadcastIntervalMs = 40;
  var maxLiveRecordsPerSec = 60;
  var maxLiveRecordBurst = 120;
  var maxSyncRecordsPerBatch = 1024;
  var maxPullPages = 16;
  var maxSyncChunkBytes = 184320;
  var maxHandshakeStateBytes = 61440;
  var handshakeStateDeadlineMs = 400;
  var offlineStagingTtlMs = 5e3;
  var maxFlushRetries = 8;
  var tombstoneBytes = 32;
  var allowedRecordKeys = /* @__PURE__ */ new Set([
    "v",
    "k",
    "appId",
    "roomId",
    "ns",
    "hlc",
    "peerId",
    "userId",
    "pub",
    "val",
    "del",
    "cert",
    "sig"
  ]);
  var stateRecordPayload = (record, canonVal) => canonTag("state", [
    record.v,
    record.k,
    record.appId,
    record.roomId,
    record.ns,
    record.hlc,
    record.peerId,
    record.userId,
    record.pub,
    record.del === true ? null : canonVal ?? canonicalizeJson(record.val),
    record.del === true ? 1 : 0,
    record.cert?.sig ?? ""
  ]);
  var validateAndMeasureRecord = (raw, maxBytes = Number.POSITIVE_INFINITY) => {
    if (!isObj(raw) || keys(raw).some((k2) => !allowedRecordKeys.has(k2))) return null;
    if (raw["v"] !== 1 || raw["k"] !== "s" && raw["k"] !== "u" || !isStr(raw["appId"]) || !isStr(raw["roomId"]) || !isStr(raw["ns"]) || raw["ns"].length > 256 || !isValidHlc(raw["hlc"]) || !isValidSignalPeerId(raw["peerId"]) || !isValidUserId(raw["userId"]) || typeof raw["pub"] !== "string" || !compactPubToJwk(raw["pub"]) || !isValidSig(raw["sig"]) || raw["cert"] !== void 0 && !validateRoleCertificateShape(raw["cert"])) return null;
    if (raw["del"] !== void 0) return raw["del"] === true && raw["k"] === "u" && raw["val"] === void 0 ? {
      rec: raw,
      bytes: tombstoneBytes,
      canonVal: void 0
    } : null;
    if (!("val" in raw) || raw["val"] === void 0) return null;
    const measured = canonicalizeAndMeasureJson(raw["val"], maxBytes);
    return Array.isArray(measured) ? {
      rec: raw,
      bytes: measured[1],
      canonVal: measured[0]
    } : null;
  };
  var signStateRecord = async (signer, pubJwk, params, canonVal) => {
    const hlc = typeof params.hlc === "number" ? [params.hlc, 0] : params.hlc ?? [Date.now(), 0];
    const base = {
      v: 1,
      appId: params.appId,
      roomId: params.roomId,
      ns: params.ns,
      hlc,
      peerId: params.peerId,
      userId: params.userId,
      pub: jwkToCompactPub(pubJwk),
      ...params.cert ? { cert: params.cert } : {}
    };
    const unsigned = params.del === true ? {
      ...base,
      k: "u",
      del: true
    } : {
      ...base,
      k: params.kind ?? "s",
      val: params.val
    };
    const sig = await signWith(signer, stateRecordPayload(unsigned, canonVal));
    return {
      ...unsigned,
      sig
    };
  };
  var compareStateRecords = (a4, b) => compareHlc(a4.hlc, b.hlc) || cmpStr(a4.userId, b.userId) || cmpStr(a4.peerId, b.peerId) || cmpStr(a4.sig, b.sig);
  var maxHlc = (a4, b) => compareHlc(a4, b) >= 0 ? a4 : b;
  var toWireRecord = (rec, includePub) => ({
    v: rec.v,
    k: rec.k,
    ns: rec.ns,
    hlc: rec.hlc,
    peerId: rec.peerId,
    userId: rec.userId,
    ...includePub ? { pub: rec.pub } : {},
    ...rec.del === true ? { del: true } : { val: rec.val },
    ...rec.cert !== void 0 ? { cert: rec.cert } : {},
    sig: rec.sig
  });
  var fromWireRecord = (raw, appId, roomId, pubMap) => {
    if (!isObj(raw) || "appId" in raw || "roomId" in raw) return null;
    const uid = raw["userId"];
    const pub = raw["pub"] === void 0 && isStr(uid) ? pubMap?.[uid] : raw["pub"];
    return {
      ...raw,
      appId,
      roomId,
      pub
    };
  };
  var validateSlotArgs = (ns, initialValue, maxBytes, rolesOpt, rolesLoaded, defaultClosed, fnName, roleLabel) => {
    if (!isStr(ns) || ns.length > 256) throw mkErr(`${fnName} requires a non-empty namespace string`);
    const measuredInit = canonicalizeAndMeasureJson(initialValue === void 0 ? null : initialValue);
    if (!Array.isArray(measuredInit)) throw mkErr(`state "${ns}" initialValue must be valid JSON`);
    const initVal = fromJson(measuredInit[0]);
    if (maxBytes !== void 0 && (!isPosSafeInt(maxBytes) || maxBytes > maxAllowedStateBytes)) throw mkErr(`state "${ns}" maxBytes must be a positive integer <= ${maxAllowedStateBytes}`);
    if (rolesOpt !== void 0 && !rolesLoaded) throw requiresRolesErr(roleLabel);
    let reqRoles = null;
    if (rolesLoaded) {
      if (rolesOpt === void 0) reqRoles = defaultClosed ? ["admin"] : null;
      else {
        const raw = [rolesOpt].flat();
        if (!raw.includes("*")) {
          const list = raw.filter(Boolean);
          if (!list.length) throw mkErr(`${roleLabel} roles must not be empty; use "*" for open`);
          reqRoles = list;
        }
      }
    }
    return [
      initVal,
      maxBytes ?? defaultMaxStateBytes,
      reqRoles
    ];
  };
  var getLiveEntry = (slot, key2) => {
    const entry = slot.entries.get(key2);
    return entry && !entry.rec.del ? entry : void 0;
  };
  var estimateWireRecordBytes = (wire) => encodeBytes(toJson(wire)).byteLength + 120;
  var sig8 = (rec) => rec.sig.slice(0, 8);
  var quotaErr = (ns) => mkErr(`state "${ns}" exceeds user quota`);
  var createStateManager = ({ appId, getRoomId, getSelfId, getLocalUserId, ensureReady, hasRolesPlugin, getRolesProvider, getScaleProvider, isPeerActive, isPeerPendingHandshake, isDirectPeer, getDirectPeerIds, isUserOnline, getKnownPeerUserId, isPeerBanned, getPeerRoles, makeInternalAction, onInvalidRecord }) => {
    const slots = /* @__PURE__ */ new Map();
    const liveRateLimiter = createTokenBucketLimiter(maxLiveRecordsPerSec, maxLiveRecordBurst, 512);
    const [hitSyncQuota] = createWindowCounter(512, 96);
    const [hitFwdSyncQuota] = createWindowCounter(512, 96);
    const stagedHandshake = /* @__PURE__ */ new Map();
    const sentHandshakeSigs = /* @__PURE__ */ new Map();
    const pendingOfflineUserRecs = createBoundedCache(128);
    const onlineEpoch = /* @__PURE__ */ new Map();
    const activeOnlineUsers = /* @__PURE__ */ new Set();
    const pendingJoinWaiters = /* @__PURE__ */ new Map();
    const clock2 = createMonotonicClock();
    let destroyed = false;
    const isDestroyed = () => destroyed;
    const isPeerLiveOrPending = (peerId) => isPeerActive(peerId) || Boolean(isPeerPendingHandshake?.(peerId));
    const getOnlineEpoch = (uid) => onlineEpoch.get(uid) ?? 0;
    const bumpOnlineEpoch = (uid) => {
      if (!uid) return;
      const next = getOnlineEpoch(uid) + 1;
      if (!onlineEpoch.has(uid) && onlineEpoch.size >= 4096) {
        for (const k2 of onlineEpoch.keys()) if (!activeOnlineUsers.has(k2) && !isUserOnline(k2)) {
          onlineEpoch.delete(k2);
          break;
        }
      }
      onlineEpoch.set(uid, next);
    };
    const setUserPresence = (userId, online) => {
      if (isDestroyed() || !userId) return;
      if (online) {
        if (!activeOnlineUsers.has(userId)) {
          activeOnlineUsers.add(userId);
          bumpOnlineEpoch(userId);
        }
      } else if (activeOnlineUsers.delete(userId)) bumpOnlineEpoch(userId);
    };
    const setSlotOptimistic = (slot, next) => {
      slot.optimistic = next;
      slot.snapshot = null;
    };
    const clearSlotOptimistic = (slot) => {
      if (slot.optimistic !== null) {
        slot.optimistic = null;
        slot.snapshot = null;
      }
    };
    const enqueuePendingOp = (slot, fields) => {
      const { promise, resolve, reject } = Promise.withResolvers();
      slot.ops.push({
        ...fields,
        promise,
        resolve,
        reject
      });
      flushSlot(slot);
      return promise;
    };
    const isScaleActive = () => Boolean(getScaleProvider?.());
    const resolvePendingJoin = (peerId, ok) => {
      const waiter = pendingJoinWaiters.get(peerId);
      if (waiter) {
        pendingJoinWaiters.delete(peerId);
        waiter.resolve(ok);
      }
    };
    const waitPeerReady = (peerId) => {
      if (!isPeerPendingHandshake?.(peerId)) return isPeerActive(peerId) ? null : false;
      let waiter = pendingJoinWaiters.get(peerId);
      if (!waiter) {
        const { promise, resolve } = Promise.withResolvers();
        waiter = {
          promise,
          resolve,
          count: 0
        };
        pendingJoinWaiters.set(peerId, waiter);
      }
      if (waiter.count >= 8) return false;
      waiter.count++;
      return waiter.promise;
    };
    const readyRoomForPeer = async (peerId, waitP) => {
      if (waitP && !await waitP) return null;
      let roomId;
      try {
        ({ roomId } = await ensureReady());
      } catch {
        return null;
      }
      return isDestroyed() || !isPeerActive(peerId) || isPeerBanned(peerId) ? null : roomId;
    };
    const withinUserQuota = (uid, target, nextBytes) => {
      let count3 = 0;
      let bytes = nextBytes;
      for (const slot of slots.values()) {
        if (slot.kind !== "u" || slot === target) continue;
        if (slot.optimistic && uid === getLocalUserId()) {
          count3++;
          bytes += slot.optimistic.bytes;
          continue;
        }
        const entry = uid ? slot.entries.get(uid) : void 0;
        if (entry) {
          count3++;
          bytes += entry.bytes;
        }
      }
      return count3 < 32 && bytes <= maxUserStateBytesPerUser;
    };
    const mkCtxBase = (prev, peerId, userId, roles2, timestamp) => ({
      prev,
      peerId,
      userId,
      roles: [...roles2],
      timestamp
    });
    const toSharedCtx = (rec, prev, roles2) => mkCtxBase(prev, rec.peerId, rec.userId, roles2, rec.hlc[0]);
    const toUserCtx = (rec, prev, roles2, removed, ts = rec.hlc[0], online = isUserOnline(rec.userId)) => {
      const localUid = getLocalUserId();
      return {
        ...mkCtxBase(prev, rec.peerId, rec.userId, roles2, ts),
        self: Boolean(localUid && rec.userId === localUid),
        online,
        removed
      };
    };
    const isRecordAuthorizedNow = (rec, reqRoles) => {
      if (isPeerBanned(rec.userId)) return false;
      if (!reqRoles) return true;
      const rp = getRolesProvider();
      if (!rp) return false;
      const active = rp.getPeerRoles(rec.userId);
      if (rec.cert) return reqRoles.some((r3) => rec.cert.roles.includes(r3) && active.includes(r3));
      return reqRoles.some((r3) => active.includes(r3));
    };
    const evictEntry = (slot, key2, entry, now8, roles2) => {
      slot.entries.delete(key2);
      slot.snapshot = null;
      if (slot.kind === "s") slot.emit(slot.initialValue, mkCtxBase(entry.value, getSelfId(), entry.rec.userId, roles2, now8));
      else if (!entry.rec.del) slot.emit(void 0, toUserCtx(entry.rec, entry.value, roles2, true, now8, false));
    };
    const stateAction = makeInternalAction ? makeInternalAction("state", {
      receiveWhilePending: true,
      maxPayloadBytes: 262144
    }) : null;
    const sendState = (msg, targets) => {
      if (stateAction) stateAction.send(msg, targets === void 0 ? void 0 : { target: targets }).catch(noOp2);
    };
    const broadcastLiveRecord = (rec) => {
      sendState({
        t: "rec",
        r: toWireRecord(rec, true)
      });
    };
    const verifyParsedRecord = async ({ rec, bytes, canonVal }, reqRoles, fromPeerId) => {
      const roomId = getRoomId();
      if (rec.appId !== appId || rec.roomId !== roomId || rec.cert && rec.cert.subUserId !== rec.userId) return "invalid";
      const signer = await getVerifiedPubKeyRecord(rec.pub);
      if (!signer || signer.userId !== rec.userId) return "invalid";
      if (!await verifySig(rec.pub, stateRecordPayload(rec, canonVal), rec.sig)) return "invalid";
      const now8 = Date.now();
      const existingWall = slots.get(`${rec.k}:${rec.ns}`)?.entries.get(rec.k === "s" ? "" : rec.userId)?.rec.hlc[0] ?? 0;
      const maxFutureWall = Math.min(now8 + defaultMaxClockSkewMs, Math.max(now8 + stateMaxFutureSkewMs, rec.cert ? rec.cert.iat + stateMaxFutureSkewMs : 0, existingWall));
      if (rec.hlc[0] > maxFutureWall || rec.cert && rec.hlc[0] < rec.cert.iat) return "drop";
      if (isPeerBanned(rec.userId)) return "drop";
      const rp = getRolesProvider();
      if (rp) {
        const roleRes = await rp.verifyStateRecordRoles(rec, reqRoles, fromPeerId);
        if (!roleRes.valid) return "drop";
        clock2.observe(rec.hlc[0]);
        return {
          rec,
          roles: roleRes.roles,
          bytes
        };
      }
      if (reqRoles && reqRoles.length > 0) return "drop";
      clock2.observe(rec.hlc[0]);
      return {
        rec,
        roles: [],
        bytes
      };
    };
    const stageOfflineUserRecord = (slot, rec, roles2, bytes) => {
      if (bytes > slot.maxBytes) return;
      const now8 = Date.now();
      let byNs = pendingOfflineUserRecs.get(rec.userId);
      if (!byNs) {
        byNs = /* @__PURE__ */ new Map();
        pendingOfflineUserRecs.set(rec.userId, byNs);
      } else if (!byNs.has(slot.namespace) && byNs.size >= 32) return;
      const prev = byNs.get(slot.namespace);
      if (prev && now8 - prev.seenAt < offlineStagingTtlMs && compareStateRecords(rec, prev.rec) <= 0) return;
      let totalBytes = bytes;
      for (const [ns, entry] of byNs) if (ns !== slot.namespace) totalBytes += entry.bytes;
      if (totalBytes > maxUserStateBytesPerUser) return;
      byNs.set(slot.namespace, {
        slot,
        rec,
        roles: [...roles2],
        bytes,
        seenAt: now8
      });
    };
    const commitEntry = (slot, rec, roles2, bytes, skipValidate = false, allowStageOffline = false, silentCommit = false) => {
      if (isDestroyed()) return null;
      const key2 = slot.kind === "s" ? "" : rec.userId;
      if (slot.kind === "u" && !isUserOnline(key2)) {
        if (allowStageOffline) stageOfflineUserRecord(slot, rec, roles2, bytes);
        return null;
      }
      const curRaw = slot.entries.get(key2);
      if (curRaw && compareStateRecords(rec, curRaw.rec) <= 0) return null;
      const curLive = curRaw && !curRaw.rec.del ? curRaw : void 0;
      const prevVal = curLive ? curLive.value : slot.initialValue;
      const isLocalTarget = slot.kind === "s" || getLocalUserId() !== "" && rec.userId === getLocalUserId();
      const suppressForPendingOptimistic = !skipValidate && isLocalTarget && slot.optimistic !== null && (slot.ops.length > 0 || slot.flushState.phase === "stepping" && compareHlc(rec.hlc, slot.flushState.signingHlc ?? [slot.optimistic.timestamp, 0]) <= 0) && rec.hlc[0] <= Date.now() + 1e4;
      if (rec.del) {
        if (slot.kind !== "u" || !withinUserQuota(key2, slot, bytes)) return null;
        const next2 = {
          rec,
          value: slot.initialValue,
          prev: prevVal,
          roles: [...roles2],
          bytes
        };
        slot.entries.set(key2, next2);
        if (suppressForPendingOptimistic) {
          slot.optimistic.prev = slot.initialValue;
          return next2;
        }
        if (!skipValidate && isLocalTarget) clearSlotOptimistic(slot);
        slot.snapshot = null;
        if (!silentCommit && curLive) slot.emit(void 0, toUserCtx(rec, prevVal, roles2, true));
        return next2;
      }
      if (bytes > slot.maxBytes || slot.kind === "u" && !withinUserQuota(key2, slot, bytes)) return null;
      const nextVal = rec.val;
      const next = {
        rec,
        value: nextVal,
        prev: prevVal,
        roles: [...roles2],
        bytes
      };
      if (slot.kind === "s") {
        const emitPrev2 = !skipValidate && slot.optimistic !== null && !suppressForPendingOptimistic ? slot.optimistic.value : prevVal;
        const ctx3 = toSharedCtx(rec, prevVal, roles2);
        if (!skipValidate && slot.validate) {
          let valid = false;
          try {
            valid = slot.validate(nextVal, ctx3);
          } catch {
            valid = false;
          }
          if (!valid) return null;
        }
        slot.entries.set(key2, next);
        if (suppressForPendingOptimistic) {
          slot.optimistic.prev = nextVal;
          return next;
        }
        if (!skipValidate) clearSlotOptimistic(slot);
        slot.snapshot = null;
        if (!silentCommit) slot.emit(nextVal, emitPrev2 === prevVal ? ctx3 : toSharedCtx(rec, emitPrev2, roles2));
        return next;
      }
      const emitPrev = !skipValidate && isLocalTarget && slot.optimistic !== null && !suppressForPendingOptimistic ? slot.optimistic.value : prevVal;
      const ctx2 = toUserCtx(rec, prevVal, roles2, false);
      if (!skipValidate && slot.validate) {
        let valid = false;
        try {
          valid = slot.validate(nextVal, ctx2);
        } catch {
          valid = false;
        }
        if (!valid) return null;
      }
      slot.entries.set(key2, next);
      if (suppressForPendingOptimistic) {
        slot.optimistic.prev = nextVal;
        return next;
      }
      if (!skipValidate && isLocalTarget) clearSlotOptimistic(slot);
      slot.snapshot = null;
      if (!silentCommit) slot.emit(nextVal, emitPrev === prevVal ? ctx2 : toUserCtx(rec, emitPrev, roles2, false));
      return next;
    };
    const captureUserIngress = (uid) => ({
      startedOnline: isUserOnline(uid),
      startEpoch: getOnlineEpoch(uid)
    });
    const applyIncoming = async (rawRec, fromPeerId, allowStageOffline = false, ingressSnapshot) => {
      if (isDestroyed()) return null;
      const parsed = validateAndMeasureRecord(rawRec, maxAllowedStateBytes);
      if (!parsed) {
        onInvalidRecord?.(fromPeerId);
        return null;
      }
      if (isPeerBanned(parsed.rec.userId)) return null;
      const slot = slots.get(`${parsed.rec.k}:${parsed.rec.ns}`);
      if (!slot) return null;
      if (!parsed.rec.del && parsed.bytes > slot.maxBytes) return null;
      const entryKey = slot.kind === "s" ? "" : parsed.rec.userId;
      const { startedOnline, startEpoch } = slot.kind === "u" ? ingressSnapshot ?? captureUserIngress(entryKey) : {
        startedOnline: true,
        startEpoch: 0
      };
      if (slot.kind === "s" || startedOnline) {
        const curRaw = slot.entries.get(entryKey);
        if (curRaw && compareStateRecords(parsed.rec, curRaw.rec) <= 0) return null;
        if (!withinUserQuota(entryKey, slot, parsed.bytes) && slot.kind === "u") return null;
      }
      const verified = await verifyParsedRecord(parsed, slot.requiredRoles, fromPeerId);
      if (isDestroyed()) return null;
      if (verified === "invalid") {
        onInvalidRecord?.(fromPeerId);
        return null;
      }
      if (verified === "drop" || isPeerBanned(verified.rec.userId)) return null;
      if (slot.kind === "u") {
        const curEpoch = getOnlineEpoch(entryKey);
        if (startedOnline) {
          if (curEpoch !== startEpoch) return null;
        } else {
          const joinedOnceWithoutLeaving = isUserOnline(entryKey) && curEpoch === startEpoch + 1;
          if (curEpoch !== startEpoch && !joinedOnceWithoutLeaving) return null;
        }
      }
      return commitEntry(slot, verified.rec, verified.roles, verified.bytes, false, allowStageOffline && !startedOnline && getOnlineEpoch(entryKey) === startEpoch);
    };
    const getAuthorizedEntriesSorted = () => {
      const list = [];
      for (const slot of slots.values()) for (const [entryKey, entry] of slot.entries) {
        if (slot.kind === "u" && !isUserOnline(entryKey)) continue;
        if (isRecordAuthorizedNow(entry.rec, slot.requiredRoles)) list.push([slot.kind === "s" ? `s:${slot.namespace}` : `u:${slot.namespace}\0${entryKey}`, entry]);
      }
      list.sort((a4, b) => cmpStr(a4[0], b[0]));
      return list;
    };
    const buildDigestMap = (cursor) => {
      const digest = {};
      let count3 = 0;
      for (const [dKey, entry] of getAuthorizedEntriesSorted()) {
        if (cursor !== void 0 && cmpStr(dKey, cursor) <= 0) continue;
        if (count3 >= maxSyncRecordsPerBatch) break;
        digest[dKey] = [entry.rec.hlc, sig8(entry.rec)];
        count3++;
      }
      return digest;
    };
    const sendSyncBatches = (peerId, records, nextCursor, forwarded = false) => {
      if (!stateAction || isDestroyed() || !isPeerActive(peerId)) return;
      const sendSyncMsg = (p3, r3, includeCursor) => sendState({
        t: "sync",
        p: p3,
        r: r3,
        ...includeCursor && nextCursor ? { n: nextCursor } : {},
        ...forwarded ? { f: 1 } : {}
      }, peerId);
      if (!records.length) {
        if (!forwarded) sendSyncMsg({}, [], true);
        return;
      }
      const chunks = [];
      let curP = {};
      let curR = [];
      let curBytes = 0;
      for (const rec of records) {
        const wire = toWireRecord(rec, false);
        const est = estimateWireRecordBytes(wire);
        if (curR.length > 0 && curBytes + est > maxSyncChunkBytes) {
          chunks.push([curP, curR]);
          curP = {};
          curR = [];
          curBytes = 0;
        }
        curP[rec.userId] = rec.pub;
        curR.push(wire);
        curBytes += est;
      }
      if (curR.length > 0) chunks.push([curP, curR]);
      chunks.forEach(([p3, r3], i3) => {
        sendSyncMsg(p3, r3, i3 === chunks.length - 1);
      });
    };
    const forwardAppliedToDirectOthers = (records, excludePeerId) => {
      if (!stateAction || !records.length || !isScaleActive()) return;
      for (const pid of getDirectPeerIds()) if (pid !== excludePeerId && !isPeerBanned(pid)) sendSyncBatches(pid, records, void 0, true);
    };
    const isDirectSendable = (peerId) => isDirectPeer(peerId) && !isPeerBanned(peerId);
    const antiEntropy = createAntiEntropySync({
      maxPages: maxPullPages,
      canSync: () => Boolean(stateAction) && slots.size > 0,
      getDirectPeers: getDirectPeerIds,
      isPeerSendable: isDirectSendable,
      sendPull: async (peerId, cursor) => {
        if (!stateAction || isDestroyed() || !isDirectSendable(peerId)) return;
        const msg = {
          t: "pull",
          d: buildDigestMap(cursor),
          ...cursor !== void 0 ? { c: cursor } : {}
        };
        await stateAction.send(msg, { target: peerId });
      }
    });
    if (stateAction) {
      const runWhenReady = (peerId, fn) => {
        const waitP = waitPeerReady(peerId);
        if (waitP === false) return;
        readyRoomForPeer(peerId, waitP).then((rid) => rid !== null ? fn(rid) : void 0).catch(noOp2);
      };
      stateAction.onMessage((raw, { peerId: fromPeerId }) => {
        if (isDestroyed() || isPeerBanned(fromPeerId) || !isObj(raw)) return;
        const msg = raw;
        if (msg.t === "rec") {
          if (!liveRateLimiter.consume(fromPeerId)) return;
          const rawUid = isObj(msg.r) && isStr(msg.r["userId"]) ? msg.r["userId"] : void 0;
          const ingress = rawUid ? captureUserIngress(rawUid) : void 0;
          runWhenReady(fromPeerId, async (roomId) => {
            const rec = fromWireRecord(msg.r, appId, roomId);
            if (!rec) {
              onInvalidRecord?.(fromPeerId);
              return;
            }
            if (isDirectPeer(fromPeerId) && rec.peerId === fromPeerId) {
              const knownUid = getKnownPeerUserId(fromPeerId);
              if (knownUid && knownUid !== rec.userId) {
                onInvalidRecord?.(fromPeerId);
                return;
              }
            }
            await applyIncoming(rec, fromPeerId, true, ingress);
          });
          return;
        }
        if (msg.t === "pull") {
          if (hitSyncQuota(fromPeerId) || !isObj(msg.d)) return;
          if (!isValidSyncCursor(msg.c)) {
            onInvalidRecord?.(fromPeerId);
            return;
          }
          const dEntries = entries(msg.d);
          if (dEntries.length > maxSyncRecordsPerBatch) {
            onInvalidRecord?.(fromPeerId);
            return;
          }
          const remoteDigest = /* @__PURE__ */ new Map();
          for (const [k2, v3] of dEntries) {
            if (!Array.isArray(v3) || v3.length !== 2 || !isValidHlc(v3[0]) || typeof v3[1] !== "string" || v3[1].length > 16) {
              onInvalidRecord?.(fromPeerId);
              return;
            }
            remoteDigest.set(k2, [v3[0], v3[1]]);
          }
          const cursor = msg.c;
          runWhenReady(fromPeerId, () => {
            const afterCursor = getAuthorizedEntriesSorted().filter(([k2]) => cursor === void 0 || cmpStr(k2, cursor) > 0);
            const page = afterCursor.slice(0, maxSyncRecordsPerBatch);
            const nextCursor = afterCursor.length > maxSyncRecordsPerBatch ? page[page.length - 1][0] : void 0;
            const isNewerDigest = (hA, sA, hB, sB) => {
              const cmp = compareHlc(hA, hB);
              return cmp > 0 || cmp === 0 && sA !== sB;
            };
            const toSend = [];
            for (const [k2, entry] of page) {
              const localRec = entry.rec;
              const rem = remoteDigest.get(k2);
              if (!rem || isNewerDigest(localRec.hlc, sig8(localRec), rem[0], rem[1])) toSend.push(localRec);
            }
            sendSyncBatches(fromPeerId, toSend, nextCursor);
            if (cursor === void 0 && !antiEntropy.isPullInFlight(fromPeerId)) for (const [k2, rem] of remoteDigest) {
              let slot;
              let entryKey = "";
              if (k2.startsWith("s:")) {
                const candidate = slots.get(k2);
                if (candidate?.kind === "s") slot = candidate;
              } else if (k2.startsWith("u:")) {
                const sep = k2.indexOf("\0");
                if (sep > 2) {
                  const uid = k2.slice(sep + 1);
                  const candidate = slots.get(k2.slice(0, sep));
                  if (candidate?.kind === "u" && isUserOnline(uid)) {
                    slot = candidate;
                    entryKey = uid;
                  }
                }
              }
              if (!slot) continue;
              const localEntry = slot.entries.get(entryKey);
              const validLocal = localEntry && isRecordAuthorizedNow(localEntry.rec, slot.requiredRoles) ? localEntry.rec : void 0;
              if (!validLocal || isNewerDigest(rem[0], rem[1], validLocal.hlc, sig8(validLocal))) {
                antiEntropy.pullPeer(fromPeerId, true);
                break;
              }
            }
          });
          return;
        }
        if (msg.t === "sync") {
          if (msg.f && !isScaleActive() || (msg.f ? hitFwdSyncQuota : hitSyncQuota)(fromPeerId) || !isObj(msg.p) || !Array.isArray(msg.r)) return;
          if (msg.r.length > maxSyncRecordsPerBatch || !isValidSyncCursor(msg.n)) {
            onInvalidRecord?.(fromPeerId);
            return;
          }
          if (!msg.f) antiEntropy.onSyncPage(fromPeerId, msg.n);
          const pubMap = msg.p;
          const ingressByUid = /* @__PURE__ */ new Map();
          for (const wireRec of msg.r) if (isObj(wireRec) && wireRec["k"] === "u" && isStr(wireRec["userId"])) {
            const uid = wireRec["userId"];
            if (!ingressByUid.has(uid)) ingressByUid.set(uid, captureUserIngress(uid));
          }
          runWhenReady(fromPeerId, async (roomId) => {
            const newlyApplied = [];
            for (const wireRec of msg.r) {
              if (isDestroyed() || isPeerBanned(fromPeerId)) return;
              const fullRec = fromWireRecord(wireRec, appId, roomId, pubMap);
              if (!fullRec) {
                onInvalidRecord?.(fromPeerId);
                return;
              }
              const applied = await applyIncoming(fullRec, fromPeerId, true, fullRec.k === "u" ? ingressByUid.get(fullRec.userId) : void 0);
              if (applied) newlyApplied.push(applied.rec);
            }
            forwardAppliedToDirectOthers(newlyApplied, fromPeerId);
          });
        }
      });
    }
    const obtainWriteAuth = async (reqRoles, ns, uid) => {
      const rp = getRolesProvider();
      if (rp) {
        const res = await rp.getStateWriteCert(reqRoles, ns);
        return [res.cert, res.roles];
      }
      if (reqRoles && reqRoles.length > 0) throw mkErr(`${insufficientAuthPrefix} to update state "${ns}": requires [${reqRoles.join(", ")}]`);
      return [null, [...getPeerRoles(uid)]];
    };
    const resolveOps = (ops) => {
      for (const op of ops) op.resolve();
    };
    const rejectOps = (ops, err) => {
      for (const op of ops) op.reject(err);
    };
    const rollbackOptimisticIfIdle = (slot, uid) => {
      if (!slot.optimistic || slot.ops.length > 0) return;
      const prevOpt = slot.optimistic;
      clearSlotOptimistic(slot);
      const now8 = Date.now();
      const selfId = getSelfId();
      const roles2 = uid ? [...getPeerRoles(uid)] : [];
      if (slot.kind === "s") {
        const curVal = slot.entries.get("")?.value ?? slot.initialValue;
        if (curVal !== prevOpt.value) slot.emit(curVal, mkCtxBase(prevOpt.value, selfId, uid, roles2, now8));
      } else {
        const curLive = uid ? getLiveEntry(slot, uid) : void 0;
        if (curLive) {
          if (prevOpt.del || curLive.value !== prevOpt.value) slot.emit(curLive.value, {
            ...mkCtxBase(prevOpt.del ? slot.initialValue : prevOpt.value, selfId, uid, roles2, now8),
            self: true,
            online: true,
            removed: false
          });
        } else if (!prevOpt.del) slot.emit(void 0, {
          ...mkCtxBase(prevOpt.value, selfId, uid, roles2, now8),
          self: true,
          online: true,
          removed: true
        });
      }
    };
    const settleAbortedOrFailedBatch = (slot, ops, err, uid) => {
      if (isDestroyed()) {
        resolveOps(ops);
        return;
      }
      rollbackOptimisticIfIdle(slot, uid);
      rejectOps(ops, err);
    };
    const measureErr = (slot, cand, code) => code === 1 && Array.isArray(canonicalizeAndMeasureJson(cand)) ? mkErr(`state "${slot.namespace}" exceeds maxBytes (${slot.maxBytes})`) : mkErr(`state "${slot.namespace}" value must contain only finite JSON numbers`);
    const flushSlot = (slot) => {
      switch (slot.flushState.phase) {
        case "pacing":
        case "stepping":
          return slot.flushState.flushPromise;
        case "idle":
          break;
        default:
          return unreachable(slot.flushState);
      }
      const { promise: flushPromise, resolve: doneFlush } = Promise.withResolvers();
      (async () => {
        try {
          while (!isDestroyed() && slot.ops.length > 0) {
            if (!(slot.ops.some((op) => Boolean(op.urgent)) || !Number.isFinite(slot.lastBroadcastAt) || isDestroyed())) {
              const waitMs = Math.min(minSlotBroadcastIntervalMs, minSlotBroadcastIntervalMs - (performance.now() - slot.lastBroadcastAt));
              if (waitMs > 0) await new Promise((resolve) => {
                let finished = false;
                const finish = () => {
                  if (finished) return;
                  finished = true;
                  clearTimeout(timer3);
                  resolve();
                };
                const timer3 = setTimeout(finish, waitMs);
                unrefTimer(timer3);
                slot.flushState = {
                  phase: "pacing",
                  flushPromise,
                  wake: finish
                };
              });
            }
            if (isDestroyed() || slot.ops.length === 0) break;
            const { promise: stepPromise, resolve: doneStep } = Promise.withResolvers();
            const stepState = {
              phase: "stepping",
              flushPromise,
              stepPromise,
              signingHlc: null,
              activeOps: []
            };
            slot.flushState = stepState;
            try {
              let readySelfId;
              let readyUser;
              let readyRoomId;
              let authCert;
              let authRoles;
              try {
                ({ selfId: readySelfId, user: readyUser, roomId: readyRoomId } = await ensureReady());
                if (isDestroyed()) {
                  resolveOps(slot.ops.splice(0));
                  break;
                }
                [authCert, authRoles] = await obtainWriteAuth(slot.requiredRoles, slot.namespace, readyUser.userId);
              } catch (err) {
                settleAbortedOrFailedBatch(slot, slot.ops.splice(0), err, getLocalUserId());
                continue;
              }
              if (isDestroyed()) {
                resolveOps(slot.ops.splice(0));
                break;
              }
              if (authCert) clock2.observe(authCert.iat);
              let remainingOps = slot.ops.splice(0);
              if (!remainingOps.length) continue;
              stepState.activeOps.push(...remainingOps);
              const uid = readyUser.userId;
              const entryKey = slot.kind === "s" ? "" : uid;
              for (let attempt = 0; attempt < maxFlushRetries && remainingOps.length > 0; attempt++) {
                if (isDestroyed()) {
                  resolveOps(remainingOps);
                  remainingOps = [];
                  break;
                }
                const curRaw = slot.entries.get(entryKey);
                const curLive = curRaw && !curRaw.rec.del ? curRaw : void 0;
                let simVal = curLive ? curLive.value : slot.initialValue;
                let finalMode = null;
                let finalBytes = 0;
                let finalCanonJson;
                const accepted = [];
                const minHlcVal = maxHlc(curRaw?.rec.hlc ?? zeroHlc, [authCert?.iat ?? 0, 0]);
                const tentativeTs = Math.max(Date.now(), clock2.peek(), minHlcVal[0]);
                for (const op of remainingOps) {
                  const baseUnchanged = curRaw?.rec.sig === op.baseSig;
                  if (op.optimisticGen !== void 0 && (baseUnchanged || !op.updater)) {
                    if (op.del) {
                      simVal = slot.initialValue;
                      finalMode = "del";
                      finalBytes = op.prevalidatedBytes ?? tombstoneBytes;
                      finalCanonJson = void 0;
                    } else {
                      simVal = op.next;
                      finalMode = "set";
                      finalBytes = op.prevalidatedBytes ?? 0;
                      finalCanonJson = op.prevalidatedJson;
                    }
                    accepted.push(op);
                    continue;
                  }
                  if (op.del) {
                    if (!withinUserQuota(uid, slot, tombstoneBytes)) {
                      op.reject(quotaErr(slot.namespace));
                      continue;
                    }
                    simVal = slot.initialValue;
                    finalMode = "del";
                    finalBytes = tombstoneBytes;
                    finalCanonJson = void 0;
                    accepted.push(op);
                    continue;
                  }
                  const fnOrVal = op.updater ?? op.next;
                  let cand;
                  try {
                    cand = typeof fnOrVal === "function" ? fnOrVal(simVal) : fnOrVal;
                  } catch (err) {
                    op.reject(err);
                    continue;
                  }
                  const measured = canonicalizeAndMeasureJson(cand, slot.maxBytes);
                  if (typeof measured === "number") {
                    op.reject(measureErr(slot, cand, measured));
                    continue;
                  }
                  const [json, bytes] = measured;
                  cand = fromJson(json);
                  if (slot.kind === "u" && !withinUserQuota(uid, slot, bytes)) {
                    op.reject(quotaErr(slot.namespace));
                    continue;
                  }
                  if (slot.validate) {
                    const baseCtx = mkCtxBase(simVal, readySelfId, uid, authRoles, tentativeTs);
                    let isValid = false;
                    try {
                      isValid = slot.kind === "s" ? slot.validate(cand, baseCtx) : slot.validate(cand, {
                        ...baseCtx,
                        self: true,
                        online: true,
                        removed: false
                      });
                    } catch (err) {
                      op.reject(err);
                      continue;
                    }
                    if (!isValid) {
                      op.reject(mkErr(`state validation failed for "${slot.namespace}"`));
                      continue;
                    }
                  }
                  simVal = cand;
                  finalMode = "set";
                  finalBytes = bytes;
                  finalCanonJson = json;
                  accepted.push(op);
                }
                if (!accepted.length || !finalMode) {
                  remainingOps = [];
                  break;
                }
                const allowedSkewMs = Math.min(defaultMaxClockSkewMs, Math.max(stateMaxFutureSkewMs, authCert ? authCert.iat - Date.now() + 1e3 : 0, curRaw ? curRaw.rec.hlc[0] - Date.now() + 1e3 : 0));
                let rec;
                try {
                  const nextHlcVal = clock2.nextHlc(slot.namespace, minHlcVal, allowedSkewMs);
                  stepState.signingHlc = nextHlcVal;
                  rec = await signStateRecord(readyUser.sign, readyUser.signPubJwk, {
                    kind: slot.kind,
                    appId,
                    roomId: readyRoomId,
                    ns: slot.namespace,
                    hlc: nextHlcVal,
                    peerId: readySelfId,
                    userId: uid,
                    ...finalMode === "del" ? { del: true } : { val: simVal },
                    cert: authCert
                  }, finalCanonJson);
                } catch (err) {
                  settleAbortedOrFailedBatch(slot, accepted, err, uid);
                  remainingOps = [];
                  break;
                } finally {
                  stepState.signingHlc = null;
                }
                if (isDestroyed()) {
                  clearSlotOptimistic(slot);
                  resolveOps(accepted);
                  remainingOps = [];
                  break;
                }
                if (!isRecordAuthorizedNow(rec, slot.requiredRoles)) {
                  rollbackOptimisticIfIdle(slot, uid);
                  rejectOps(accepted, mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}"`));
                  remainingOps = [];
                  break;
                }
                const latestRaw = slot.entries.get(entryKey);
                if (latestRaw && compareStateRecords(rec, latestRaw.rec) <= 0) {
                  clock2.observe(latestRaw.rec.hlc[0]);
                  if (accepted.some((op) => Boolean(op.updater))) {
                    remainingOps = accepted;
                    continue;
                  }
                  rollbackOptimisticIfIdle(slot, uid);
                  resolveOps(accepted);
                  remainingOps = [];
                  break;
                }
                const lastGen = accepted[accepted.length - 1]?.optimisticGen;
                const wasCurrentOptimistic = lastGen !== void 0 && slot.optimistic?.gen === lastGen;
                const wasStaleOptimistic = lastGen !== void 0 && slot.optimistic !== null && slot.optimistic.gen > lastGen;
                if (wasCurrentOptimistic) clearSlotOptimistic(slot);
                if (commitEntry(slot, rec, authRoles, finalBytes, true, false, wasCurrentOptimistic || wasStaleOptimistic)) {
                  slot.lastBroadcastAt = performance.now();
                  broadcastLiveRecord(rec);
                }
                resolveOps(accepted);
                remainingOps = [];
                break;
              }
              if (remainingOps.length > 0) settleAbortedOrFailedBatch(slot, remainingOps, mkErr(`concurrent state contention exceeded for "${slot.namespace}"`), uid);
            } finally {
              stepState.activeOps.length = 0;
              doneStep();
            }
          }
        } finally {
          slot.flushState = { phase: "idle" };
          doneFlush();
        }
      })();
      return flushPromise;
    };
    const getEffectiveLocalValue = (slot) => {
      if (slot.optimistic) return slot.optimistic.del ? slot.initialValue : slot.optimistic.value;
      if (slot.kind === "s") return slot.entries.get("")?.value ?? slot.initialValue;
      const uid = getLocalUserId();
      return uid ? getLiveEntry(slot, uid)?.value ?? slot.initialValue : slot.initialValue;
    };
    const resolveOptimisticMode = (slot) => {
      if (isDestroyed()) return "noop";
      const localUid = getLocalUserId();
      if (!localUid) return "defer";
      if (isPeerBanned(localUid)) return mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}"`);
      if (slot.requiredRoles === null || slot.requiredRoles.length === 0) return "sync";
      const rp = getRolesProvider();
      if (!rp) return hasRolesPlugin() ? "defer" : mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}": requires [${slot.requiredRoles.join(", ")}]`);
      if (!rp.isAuthorityResolved()) return "defer";
      const held2 = rp.getPeerRoles(localUid);
      if (!slot.requiredRoles.some((r3) => held2.includes(r3))) return mkErr(`${insufficientAuthPrefix} to update state "${slot.namespace}": requires [${slot.requiredRoles.join(", ")}]`);
      return "sync";
    };
    const enqueueSlotOp = (slot, del, next) => {
      const mode = resolveOptimisticMode(slot);
      if (mode === "noop") return Promise.resolve();
      if (mode instanceof Error) return Promise.reject(mode);
      if (mode === "defer") return enqueuePendingOp(slot, {
        del,
        next
      });
      const localUid = getLocalUserId();
      const selfId = getSelfId();
      const roles2 = localUid ? [...getPeerRoles(localUid)] : [];
      const prevVal = getEffectiveLocalValue(slot);
      const now8 = Math.max(Date.now(), clock2.peek());
      if (del) {
        if (!withinUserQuota(localUid, slot, tombstoneBytes)) return Promise.reject(quotaErr(slot.namespace));
        const wasLive = slot.optimistic ? !slot.optimistic.del : Boolean(localUid && getLiveEntry(slot, localUid));
        const gen2 = ++slot.optGen;
        setSlotOptimistic(slot, {
          gen: gen2,
          del: true,
          value: slot.initialValue,
          prev: prevVal,
          bytes: tombstoneBytes,
          timestamp: now8
        });
        if (wasLive && slot.kind === "u") slot.emit(void 0, {
          ...mkCtxBase(prevVal, selfId, localUid, roles2, now8),
          self: true,
          online: true,
          removed: true
        });
        return enqueuePendingOp(slot, {
          del: true,
          next: void 0,
          optimisticGen: gen2,
          prevalidatedBytes: tombstoneBytes
        });
      }
      let cand;
      try {
        cand = typeof next === "function" ? next(prevVal) : next;
      } catch (err) {
        return Promise.reject(err);
      }
      const measured = canonicalizeAndMeasureJson(cand, slot.maxBytes);
      if (typeof measured === "number") return Promise.reject(measureErr(slot, cand, measured));
      const [json, bytes] = measured;
      cand = fromJson(json);
      if (slot.kind === "u" && !withinUserQuota(localUid, slot, bytes)) return Promise.reject(quotaErr(slot.namespace));
      const baseCtx = mkCtxBase(prevVal, selfId, localUid, roles2, now8);
      if (slot.validate) {
        let isValid = false;
        try {
          isValid = slot.kind === "s" ? slot.validate(cand, baseCtx) : slot.validate(cand, {
            ...baseCtx,
            self: true,
            online: true,
            removed: false
          });
        } catch (err) {
          return Promise.reject(err);
        }
        if (!isValid) return Promise.reject(mkErr(`state validation failed for "${slot.namespace}"`));
      }
      const gen = ++slot.optGen;
      setSlotOptimistic(slot, {
        gen,
        del: false,
        value: cand,
        prev: prevVal,
        bytes,
        timestamp: now8
      });
      if (slot.kind === "s") slot.emit(cand, baseCtx);
      else slot.emit(cand, {
        ...baseCtx,
        self: true,
        online: true,
        removed: false
      });
      const curEntryKey = slot.kind === "s" ? "" : localUid;
      const baseSig = slot.entries.get(curEntryKey)?.rec.sig;
      return enqueuePendingOp(slot, {
        del: false,
        next: cand,
        ...typeof next === "function" ? { updater: next } : {},
        ...baseSig !== void 0 ? { baseSig } : {},
        optimisticGen: gen,
        prevalidatedJson: json,
        prevalidatedBytes: bytes
      });
    };
    const createSlotBase = (namespace, initialValue, requiredRoles, maxBytes, clearListeners) => ({
      namespace,
      initialValue,
      requiredRoles,
      maxBytes,
      entries: /* @__PURE__ */ new Map(),
      optimistic: null,
      optGen: 0,
      snapshot: null,
      clearListeners,
      api: null,
      ops: [],
      flushState: { phase: "idle" },
      lastBroadcastAt: -Infinity
    });
    const registerSlot = (mapKey, slot, api) => {
      slot.api = api;
      if (!isDestroyed()) {
        slots.set(mapKey, slot);
        antiEntropy.scheduleRepull();
      }
      return api;
    };
    const makeState = ((namespace, initialValue, config2) => {
      const mapKey = `s:${namespace}`;
      const existing = slots.get(mapKey);
      if (existing) return existing.api;
      const [initVal, maxBytes, reqRoles] = validateSlotArgs(namespace, initialValue, config2?.maxBytes, config2?.roles, hasRolesPlugin() || Boolean(getRolesProvider()), true, "makeState", "state role gating");
      const [subEmitter, emitEmitter, clearEmitter] = createEventEmitter("state handler");
      const validate = config2?.validate;
      const slot = {
        ...createSlotBase(namespace, initVal, reqRoles, maxBytes, clearEmitter),
        kind: "s",
        ...validate ? { validate } : {},
        emit: emitEmitter
      };
      const currentMeta = () => {
        if (slot.optimistic) {
          const uid = getLocalUserId();
          return mkCtxBase(slot.optimistic.prev, getSelfId(), uid, uid ? [...getPeerRoles(uid)] : [], slot.optimistic.timestamp);
        }
        const entry = slot.entries.get("");
        return entry ? toSharedCtx(entry.rec, entry.prev, entry.roles) : null;
      };
      return registerSlot(mapKey, slot, lockMethods({
        get: () => getEffectiveLocalValue(slot),
        set: (next) => enqueueSlotOp(slot, false, next),
        getMeta: currentMeta,
        onChange: (handler, options) => subEmitter(handler, options, () => {
          const meta = currentMeta();
          return meta ? [[getEffectiveLocalValue(slot), meta]] : [];
        })
      }, ["onChange"]));
    });
    const makeUserState = ((namespace, initialValue, config2) => {
      const mapKey = `u:${namespace}`;
      const existing = slots.get(mapKey);
      if (existing) return existing.api;
      const [initVal, maxBytes, reqRoles] = validateSlotArgs(namespace, initialValue, config2?.maxBytes, config2?.roles, hasRolesPlugin() || Boolean(getRolesProvider()), false, "makeUserState", "user state role gating");
      const [subEmitter, emitEmitter, clearEmitter] = createEventEmitter("user state handler");
      const validate = config2?.validate;
      const slot = {
        ...createSlotBase(namespace, initVal, reqRoles, maxBytes, clearEmitter),
        kind: "u",
        ...validate ? { validate } : {},
        emit: emitEmitter
      };
      const resolveTarget = (args) => {
        const localUid = getLocalUserId();
        if (args.length === 0) return [true, localUid || void 0];
        const id = args[0];
        if (!id) return [false, void 0];
        const selfId = getSelfId();
        if (selfId !== "" && id === selfId || localUid !== "" && id === localUid) return [true, localUid || void 0];
        const mapped = getLiveEntry(slot, id) ? id : getKnownPeerUserId(id) ?? id;
        return [localUid !== "" && mapped === localUid, mapped];
      };
      const localOptMeta = () => {
        if (!slot.optimistic || slot.optimistic.del) return null;
        const uid = getLocalUserId();
        return {
          ...mkCtxBase(slot.optimistic.prev, getSelfId(), uid, uid ? [...getPeerRoles(uid)] : [], slot.optimistic.timestamp),
          self: true,
          online: true,
          removed: false
        };
      };
      return registerSlot(mapKey, slot, lockMethods({
        get: (...args) => {
          const [isSelf, uid] = resolveTarget(args);
          if (isSelf && slot.optimistic) return slot.optimistic.del ? slot.initialValue : slot.optimistic.value;
          return uid !== void 0 ? getLiveEntry(slot, uid)?.value ?? slot.initialValue : slot.initialValue;
        },
        getAll: () => {
          if (!slot.snapshot) {
            const out = {};
            for (const [uid, entry] of slot.entries) if (!entry.rec.del) out[uid] = entry.value;
            const localUid = getLocalUserId();
            if (slot.optimistic && localUid) {
              if (slot.optimistic.del) delete out[localUid];
              else out[localUid] = slot.optimistic.value;
            }
            slot.snapshot = Object.freeze(out);
          }
          return slot.snapshot;
        },
        has: (...args) => {
          const [isSelf, uid] = resolveTarget(args);
          if (isSelf && slot.optimistic) return !slot.optimistic.del;
          return Boolean(uid !== void 0 && getLiveEntry(slot, uid));
        },
        set: (next) => enqueueSlotOp(slot, false, next),
        clear: () => enqueueSlotOp(slot, true),
        getMeta: (...args) => {
          const [isSelf, uid] = resolveTarget(args);
          if (isSelf && slot.optimistic) return localOptMeta();
          const entry = uid ? getLiveEntry(slot, uid) : void 0;
          return entry ? toUserCtx(entry.rec, entry.prev, entry.roles, false) : null;
        },
        onChange: (handler, options) => subEmitter(handler, options, () => {
          const items = [];
          const localUid = getLocalUserId();
          let includedLocalOpt = false;
          for (const [uid, entry] of slot.entries) {
            if (slot.optimistic && localUid && uid === localUid) {
              includedLocalOpt = true;
              const optMeta = localOptMeta();
              if (optMeta) items.push([slot.optimistic.value, optMeta]);
              continue;
            }
            if (!entry.rec.del) items.push([entry.value, toUserCtx(entry.rec, entry.prev, entry.roles, false)]);
          }
          if (slot.optimistic && !includedLocalOpt) {
            const optMeta = localOptMeta();
            if (optMeta) items.push([slot.optimistic.value, optMeta]);
          }
          return items;
        })
      }, ["onChange"]));
    });
    const prepareHandshakeReady = (peerId) => {
      if (isDestroyed() || !isPeerLiveOrPending(peerId) || isPeerBanned(peerId)) return;
      const localUid = getLocalUserId();
      let hasUserWork = false;
      for (const slot of slots.values()) if (slot.kind === "u" && (slot.flushState.phase !== "idle" || slot.ops.length > 0 || Boolean(localUid && getLiveEntry(slot, localUid)))) {
        hasUserWork = true;
        break;
      }
      if (!hasUserWork) return;
      return (async () => {
        try {
          const steps2 = [];
          for (const slot of slots.values()) {
            if (slot.kind !== "u") continue;
            const hasQueuedOps = slot.ops.length > 0;
            if (hasQueuedOps) for (const op of slot.ops) {
              op.urgent = true;
              steps2.push(op.promise.then(noOp2, noOp2));
            }
            switch (slot.flushState.phase) {
              case "pacing":
                if (hasQueuedOps) slot.flushState.wake();
                break;
              case "idle":
                if (hasQueuedOps) flushSlot(slot);
                break;
              case "stepping":
                if (!hasQueuedOps) steps2.push(slot.flushState.stepPromise);
                break;
              default:
                unreachable(slot.flushState);
            }
          }
          if (steps2.length > 0) {
            let timer3;
            await Promise.race([Promise.allSettled(steps2), new Promise((r4) => {
              timer3 = setTimeout(r4, handshakeStateDeadlineMs);
              unrefTimer(timer3);
            })]);
            if (timer3 !== void 0) clearTimeout(timer3);
          }
          const uid = getLocalUserId();
          if (!uid || isDestroyed() || !isPeerLiveOrPending(peerId) || isPeerBanned(peerId)) return;
          const p3 = {};
          const r3 = [];
          const sentSigs = /* @__PURE__ */ new Set();
          let usedBytes = 0;
          for (const slot of slots.values()) {
            if (slot.kind !== "u") continue;
            const entry = getLiveEntry(slot, uid);
            if (!entry) continue;
            const wire = toWireRecord(entry.rec, false);
            const est = estimateWireRecordBytes(wire);
            if (usedBytes + est > maxHandshakeStateBytes) continue;
            p3[entry.rec.userId] = entry.rec.pub;
            r3.push(wire);
            sentSigs.add(entry.rec.sig);
            usedBytes += est;
          }
          if (sentSigs.size > 0) sentHandshakeSigs.set(peerId, sentSigs);
          return r3.length > 0 ? {
            ok: true,
            p: p3,
            r: r3
          } : void 0;
        } catch {
          return;
        }
      })();
    };
    const shouldAbortStaging = (peerId) => isDestroyed() || !isPeerLiveOrPending(peerId) || isPeerBanned(peerId);
    const stageHandshakeUserState = async (fromPeerId, payload, onReady) => {
      try {
        const badShape = !isObj(payload.p) || !Array.isArray(payload.r) || payload.r.length > 32;
        if (shouldAbortStaging(fromPeerId) || badShape) {
          if (!isDestroyed() && badShape) onInvalidRecord?.(fromPeerId);
          return;
        }
        let roomId;
        try {
          ({ roomId } = await ensureReady());
        } catch {
          return;
        }
        if (shouldAbortStaging(fromPeerId)) return;
        const pubMap = payload.p;
        const knownUid = getKnownPeerUserId(fromPeerId);
        const staged = [];
        let totalBytes = 0;
        const now8 = Date.now();
        for (const wireRec of payload.r) {
          if (shouldAbortStaging(fromPeerId)) return;
          const rec = fromWireRecord(wireRec, appId, roomId, pubMap);
          const parsed = rec && rec.k === "u" ? validateAndMeasureRecord(rec, maxAllowedStateBytes) : null;
          if (!parsed || knownUid && parsed.rec.userId !== knownUid) {
            onInvalidRecord?.(fromPeerId);
            return;
          }
          const slot = slots.get(`u:${parsed.rec.ns}`);
          if (!slot || slot.kind !== "u") continue;
          if (parsed.bytes > slot.maxBytes) continue;
          const res = await verifyParsedRecord(parsed, slot.requiredRoles, fromPeerId);
          if (shouldAbortStaging(fromPeerId)) return;
          if (res === "invalid") {
            onInvalidRecord?.(fromPeerId);
            return;
          }
          if (res === "drop") continue;
          totalBytes += res.bytes;
          if (totalBytes > maxUserStateBytesPerUser) return;
          staged.push({
            slot,
            rec: res.rec,
            roles: res.roles,
            bytes: res.bytes,
            seenAt: now8
          });
        }
        if (!shouldAbortStaging(fromPeerId) && staged.length > 0) stagedHandshake.set(fromPeerId, staged);
      } finally {
        onReady?.();
      }
    };
    const sendLocalRecordsToPeer = (peerId, alreadySent) => {
      const localUid = getLocalUserId();
      if (!localUid || !stateAction || isDestroyed()) return;
      const localRecords = [];
      for (const slot of slots.values()) {
        const entry = slot.entries.get(slot.kind === "s" ? "" : localUid);
        if (entry && entry.rec.userId === localUid && !alreadySent?.has(entry.rec.sig) && isRecordAuthorizedNow(entry.rec, slot.requiredRoles)) localRecords.push(entry.rec);
      }
      if (localRecords.length === 0) return;
      if (isScaleActive()) sendSyncBatches(peerId, localRecords, void 0, true);
      else for (const rec of localRecords) sendState({
        t: "rec",
        r: toWireRecord(rec, true)
      }, peerId);
    };
    const onPeerJoined = (peerId, userId, isDirect) => {
      if (isDestroyed()) return;
      const alreadySent = sentHandshakeSigs.get(peerId);
      sentHandshakeSigs.delete(peerId);
      const staged = stagedHandshake.get(peerId);
      if (staged) {
        stagedHandshake.delete(peerId);
        const appliedHandshake = [];
        for (const item of staged) if (item.rec.userId === userId) {
          const entry = commitEntry(item.slot, item.rec, item.roles, item.bytes);
          if (entry) appliedHandshake.push(entry.rec);
        } else onInvalidRecord?.(peerId);
        forwardAppliedToDirectOthers(appliedHandshake, peerId);
      }
      const stagedOffline = pendingOfflineUserRecs.get(userId);
      if (stagedOffline) {
        pendingOfflineUserRecs.delete(userId);
        const now8 = Date.now();
        const appliedOffline = [];
        for (const item of stagedOffline.values()) if (now8 - item.seenAt < offlineStagingTtlMs && slots.get(`u:${item.slot.namespace}`) === item.slot && isRecordAuthorizedNow(item.rec, item.slot.requiredRoles)) {
          const entry = commitEntry(item.slot, item.rec, item.roles, item.bytes);
          if (entry) appliedOffline.push(entry.rec);
        }
        forwardAppliedToDirectOthers(appliedOffline, peerId);
      }
      resolvePendingJoin(peerId, true);
      if (isDirect && stateAction && slots.size > 0) {
        sendLocalRecordsToPeer(peerId, alreadySent);
        antiEntropy.onPeerJoined(peerId, isScaleActive());
      }
    };
    const clearPeer = (peerId) => {
      stagedHandshake.delete(peerId);
      sentHandshakeSigs.delete(peerId);
      liveRateLimiter.delete(peerId);
      resolvePendingJoin(peerId, false);
      antiEntropy.onPeerDisconnected(peerId);
    };
    const onPeerDisconnected = (peerId) => {
      clearPeer(peerId);
    };
    const onUserLeft = (userId) => {
      if (isDestroyed() || isUserOnline(userId)) return;
      pendingOfflineUserRecs.delete(userId);
      const now8 = Date.now();
      for (const slot of slots.values()) if (slot.kind === "u") {
        const entry = slot.entries.get(userId);
        if (entry) evictEntry(slot, userId, entry, now8, [...entry.roles]);
      }
    };
    const purgeBannedUser = (bannedUid) => {
      if (isDestroyed()) return;
      setUserPresence(bannedUid, false);
      pendingOfflineUserRecs.delete(bannedUid);
      const localUid = getLocalUserId();
      const now8 = Date.now();
      let evictedShared = false;
      for (const slot of slots.values()) {
        if (localUid && bannedUid === localUid) clearSlotOptimistic(slot);
        const key2 = slot.kind === "s" ? "" : bannedUid;
        const entry = slot.entries.get(key2);
        if (entry && (slot.kind === "u" || entry.rec.userId === bannedUid)) {
          evictEntry(slot, key2, entry, now8, []);
          if (slot.kind === "s") evictedShared = true;
        }
      }
      if (evictedShared) antiEntropy.scheduleRepull();
    };
    const destroy = () => {
      if (destroyed) return;
      destroyed = true;
      antiEntropy.destroy();
      stagedHandshake.clear();
      sentHandshakeSigs.clear();
      pendingOfflineUserRecs.clear();
      activeOnlineUsers.clear();
      onlineEpoch.clear();
      liveRateLimiter.clear();
      pendingJoinWaiters.forEach((waiter) => waiter.resolve(false));
      pendingJoinWaiters.clear();
      slots.forEach((slot) => {
        clearSlotOptimistic(slot);
        const queuedOps = slot.ops.splice(0);
        let inFlightOps = [];
        switch (slot.flushState.phase) {
          case "pacing":
            slot.flushState.wake();
            slot.flushState = { phase: "idle" };
            break;
          case "stepping":
            inFlightOps = slot.flushState.activeOps.splice(0);
            break;
          case "idle":
            break;
          default:
            unreachable(slot.flushState);
        }
        resolveOps(inFlightOps);
        resolveOps(queuedOps);
        slot.clearListeners();
      });
    };
    return {
      makeState,
      makeUserState,
      verifyAndApplyStateRecord: async (rec, fromPeerId) => Boolean(await applyIncoming(rec, fromPeerId)),
      prepareHandshakeReady,
      stageHandshakeUserState,
      setUserPresence,
      onPeerJoined,
      onPeerDisconnected,
      onUserLeft,
      purgeBannedUser,
      clearPeer,
      destroy
    };
  };

  // app/node_modules/@trystero-p2p/core/dist/room.mjs
  var leaveFlushGraceMs = 50;
  var unloadEvent = "beforeunload";
  var beforeUnloadRoomCleanups = /* @__PURE__ */ new Set();
  var frozenEmptyRoles = Object.freeze([]);
  var cleanupActiveRoomsOnBeforeUnload = () => beforeUnloadRoomCleanups.forEach((cleanup) => cleanup());
  var registerBeforeUnloadCleanup = (cleanup) => {
    beforeUnloadRoomCleanups.add(cleanup);
    if (beforeUnloadRoomCleanups.size === 1) addEventListener(unloadEvent, cleanupActiveRoomsOnBeforeUnload);
    return () => {
      beforeUnloadRoomCleanups.delete(cleanup);
      if (!beforeUnloadRoomCleanups.size) removeEventListener(unloadEvent, cleanupActiveRoomsOnBeforeUnload);
    };
  };
  var isPromiseLike = (val) => Boolean(val && typeof val === "object" && typeof val.then === "function");
  var extractPluginSlots = (use, initialRoomId, identity) => {
    if (use !== void 0 && !Array.isArray(use)) throw mkErr("use must be an array of room plugins");
    let rolesSlot = null;
    let scaleSlot = null;
    for (const item of use ?? []) {
      const slot = item && typeof item === "object" ? item[pluginSlotSymbol] : void 0;
      if (!slot) throw mkErr("invalid plugin in use[]; expected roles() or scale()");
      if (slot.kind === "roles") {
        if (rolesSlot) throw mkErr('duplicate plugin "roles" in use[]');
        rolesSlot = slot;
      } else {
        if (scaleSlot) throw mkErr('duplicate plugin "scale" in use[]');
        scaleSlot = slot;
      }
    }
    if (!rolesSlot && selfCertifyingRoomRegex.test(initialRoomId)) throw selfCertRoomRolesErr;
    if (rolesSlot?.selfAsAdmin && isEphemeralIdentityConfig(identity)) warnEphemeralAdmin();
    return [rolesSlot, scaleSlot];
  };
  var isRoomLeavingOrLeft = (state3) => state3.phase === "leaving" || state3.phase === "left";
  var isPendingDirectSession = (session) => session.phase === "direct-pending" || session.phase === "virtual-upgrading";
  var hasVirtualSession = (session) => session.phase === "virtual-only" || session.phase === "virtual-upgrading";
  var createRoomWithBridge = (onPeer, onPeerLeave, onSelfLeave, roomOptions = {}) => {
    const { endpointIdentity, clientId, appId = "", roomId: initialRoomId = "", password = "", maxUsers, identity, maxReceiveBytes, onBeforeLeave } = roomOptions;
    if (maxUsers !== void 0 && !isPosSafeInt(maxUsers)) throw posSafeIntErr("maxUsers");
    if (identity !== void 0) validateIdentityConfig({ identity });
    const [rolesSlot, scaleSlot] = extractPluginSlots(roomOptions.use, initialRoomId, identity);
    const hasRolesPlugin = Boolean(rolesSlot);
    const syncEndpoint = endpointIdentity && !isPromiseLike(endpointIdentity) ? endpointIdentity : void 0;
    const effectiveClientId = clientId ?? (syncEndpoint ? syncEndpoint.peerId : createIdentityClientId());
    let localSelfId = syncEndpoint ? syncEndpoint.peerId : "";
    let localUserId = "";
    let roomLifecycle = { phase: "active" };
    let didReportSetupError = false;
    let effectiveRoomId = initialRoomId;
    let rolesProvider = null;
    let scaleProvider = null;
    let cachedUsersSnapshot = null;
    const getLocalSelfId = () => localSelfId;
    const getLocalUserId = () => localUserId;
    const isLeavingOrLeft = () => isRoomLeavingOrLeft(roomLifecycle);
    const canAcceptPeers = () => roomLifecycle.phase === "active";
    const invalidateUsersSnapshot = () => {
      cachedUsersSnapshot = null;
    };
    const pendingFlushDestroys = /* @__PURE__ */ new Set();
    const cleanups = [];
    const mkEv = (name2) => {
      const [sub2, emit2, clear] = createEventEmitter(name2);
      cleanups.push(clear);
      return [sub2, emit2];
    };
    const [subPeerActivated, emitPeerActivated] = mkEv("onPeerActivated");
    const [subPeerDeactivated, emitPeerDeactivated] = mkEv("onPeerDeactivated");
    const [subRoomIdChanged, emitRoomIdChanged] = mkEv("onRoomIdChanged");
    const [subLeave, emitLeave] = mkEv("onLeave");
    const [subPeerJoin, emitPeerJoin] = mkEv("onPeerJoin");
    const [subPeerLeave, emitPeerLeave] = mkEv("onPeerLeave");
    const [subUserJoin, emitUserJoin] = mkEv("onUserJoin");
    const [subUserLeave, emitUserLeave] = mkEv("onUserLeave");
    const [subError, emitError] = mkEv("onError");
    const emitRoomError = (error) => {
      if (!isLeavingOrLeft()) emitError({
        ...error,
        appId,
        roomId: effectiveRoomId
      });
    };
    const failSetup = (error) => {
      if (didReportSetupError || roomLifecycle.phase !== "active") return;
      didReportSetupError = true;
      roomLifecycle = { phase: "setup-failed" };
      queueMicrotask(() => {
        emitRoomError(error);
        leave3();
      });
    };
    const localEndpointP = (endpointIdentity ? Promise.resolve(endpointIdentity) : getDefaultEndpointIdentity(appId, effectiveClientId)).then((ep) => {
      localSelfId = ep.peerId;
      return ep;
    }, (err) => {
      failSetup({
        code: "identity-failed",
        message: toErrorMessage(err, "endpoint identity resolution failed"),
        cause: err
      });
      throw err;
    });
    localEndpointP.catch(noOp2);
    const localSelfIdP = localSelfId ? Promise.resolve(localSelfId) : localEndpointP.then((ep) => ep.peerId);
    localSelfIdP.catch(noOp2);
    const setEffectiveRoomId = (rid) => {
      if (rid && rid !== effectiveRoomId) {
        effectiveRoomId = rid;
        emitRoomIdChanged(rid);
      }
    };
    const peerEntries = /* @__PURE__ */ new Map();
    const resolvedUserIdentityP = resolveUserIdentity(appId, initialRoomId, identity === void 0 ? void 0 : { identity }, effectiveClientId).then((resolvedId) => {
      localUserId = resolvedId.userId;
      if (!isLeavingOrLeft()) stateMgr?.setUserPresence(localUserId, true);
      invalidateUsersSnapshot();
      return resolvedId;
    }, (err) => {
      failSetup({
        code: "identity-failed",
        message: toErrorMessage(err, "identity resolution failed"),
        cause: err
      });
      throw err;
    });
    resolvedUserIdentityP.catch(noOp2);
    const effectiveRoomIdP = rolesSlot?.selfAsAdmin && !selfCertifyingRoomRegex.test(initialRoomId) ? resolvedUserIdentityP.then((u3) => {
      const rid = formatSelfCertifyingRoomId(initialRoomId, u3.userId);
      if (!isLeavingOrLeft()) setEffectiveRoomId(rid);
      return rid;
    }) : void 0;
    effectiveRoomIdP?.catch(noOp2);
    const isActiveEntry = (entry) => Boolean(entry && entry.session.phase !== "direct-pending");
    const hasSessionEntry = (entry, includePending) => includePending ? Boolean(entry) : isActiveEntry(entry);
    const isEntryVerified = (entry) => entry.session.phase === "direct-active" || isPendingDirectSession(entry.session) && entry.session.verified;
    const getPeerUserId = (id) => {
      const selfId = getLocalSelfId();
      return selfId && id === selfId ? getLocalUserId() : peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id) ?? id;
    };
    const getKnownPeerUserId = (id) => {
      const selfId = getLocalSelfId();
      return selfId && id === selfId ? getLocalUserId() || void 0 : peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id);
    };
    const countActivePeersForUser = (uid, excludePeerId) => {
      let count3 = 0;
      for (const [pid, entry] of peerEntries) if (pid !== excludePeerId && isActiveEntry(entry) && getPeerUserId(pid) === uid) count3++;
      return count3;
    };
    const reconcileUserChangeOnActiveEntry = (peerId, entry, nextUid) => {
      const prevEmitted = entry.emittedUserId;
      if (!prevEmitted || prevEmitted === nextUid) {
        entry.emittedUserId = nextUid;
        if (!prevEmitted && !isLeavingOrLeft()) stateMgr?.setUserPresence(nextUid, true);
        return;
      }
      const localUid = getLocalUserId();
      const wasLastForPrev = countActivePeersForUser(prevEmitted, peerId) === 0;
      const isFirstForNext = countActivePeersForUser(nextUid, peerId) === 0;
      entry.emittedUserId = nextUid;
      if (!isLeavingOrLeft()) {
        if (wasLastForPrev && (!localUid || prevEmitted !== localUid)) {
          emitUserLeave({
            userId: prevEmitted,
            peerId
          });
          stateMgr?.setUserPresence(prevEmitted, false);
          stateMgr?.onUserLeft(prevEmitted);
        }
        if (isFirstForNext && (!localUid || nextUid !== localUid)) {
          stateMgr?.setUserPresence(nextUid, true);
          stateMgr?.onPeerJoined(peerId, nextUid, isDirectPeer(peerId));
          emitUserJoin({
            userId: nextUid,
            peerId,
            roles: getPeerRoles(peerId)
          });
        }
      }
    };
    const setPeerUserId = (id, uid) => {
      if (!uid) return;
      const entry = peerEntries.get(id);
      if (!entry || isEntryVerified(entry)) return;
      if (entry.userId !== uid) {
        entry.userId = uid;
        invalidateUsersSnapshot();
        if (isActiveEntry(entry)) reconcileUserChangeOnActiveEntry(id, entry, uid);
      }
    };
    const isDirectPeer = (id) => peerEntries.get(id)?.session.phase === "direct-active";
    const isPeerActive = (id) => isActiveEntry(peerEntries.get(id));
    const hasAnyPeer = (id) => peerEntries.has(id);
    const getDirectPeer = (id, includePending = false) => {
      const session = peerEntries.get(id)?.session;
      if (!session || session.phase === "virtual-only") return;
      if (session.phase === "direct-active") return session.peer;
      return includePending ? session.peer : void 0;
    };
    const getPeerIds = (includePending = false) => {
      const ids = [];
      for (const [id, entry] of peerEntries) if (hasSessionEntry(entry, includePending)) ids.push(id);
      return ids;
    };
    const getDirectPeerEntries = (activeOnly = true) => {
      const list = [];
      for (const id of peerEntries.keys()) {
        const peer = getDirectPeer(id, !activeOnly);
        if (peer) list.push([id, peer]);
      }
      return list;
    };
    const getDirectPeerIds = (activeOnly = true) => getDirectPeerEntries(activeOnly).map((pair) => pair[0]);
    const resetDirectSessionOnEntry = (id, entry) => {
      delete entry.deferredReady;
      switch (entry.session.phase) {
        case "virtual-upgrading":
          entry.session = {
            phase: "virtual-only",
            virtual: entry.session.virtual
          };
          invalidateUsersSnapshot();
          return;
        case "direct-pending":
        case "direct-active":
          peerEntries.delete(id);
          invalidateUsersSnapshot();
          return;
        case "virtual-only":
          return;
        default:
          unreachable(entry.session);
      }
    };
    const findPeersForUser = (uid, includePending) => {
      const matching = [];
      for (const [pid, entry] of peerEntries) if (hasSessionEntry(entry, includePending) && getPeerUserId(pid) === uid) matching.push(pid);
      return matching;
    };
    const getUserPeerIds = (uid) => {
      const active = findPeersForUser(uid, false);
      return active.length ? active : findPeersForUser(uid, true);
    };
    const resolveSendTarget = (targets, includePending = false) => {
      if (!targets) return;
      const resolved = [];
      const seen5 = /* @__PURE__ */ new Set();
      const addPeer = (pid) => {
        if (!seen5.has(pid)) {
          seen5.add(pid);
          resolved.push(pid);
        }
      };
      for (const id of Array.isArray(targets) ? targets : [targets]) if (hasSessionEntry(peerEntries.get(id), includePending)) addPeer(id);
      else {
        const matched = findPeersForUser(id, includePending);
        if (matched.length) matched.forEach(addPeer);
        else addPeer(id);
      }
      return resolved;
    };
    const resolveRequestTarget = (target, includePending = false) => hasSessionEntry(peerEntries.get(target), includePending) ? target : findPeersForUser(target, includePending).sort((a4, b) => {
      const aDirect = isDirectPeer(a4);
      return aDirect !== isDirectPeer(b) ? aDirect ? -1 : 1 : cmpStr(a4, b);
    })[0];
    const isPeerBanned = (id) => Boolean(id && rolesProvider?.isPeerBanned(id));
    const getPeerRoles = (id = getLocalSelfId()) => rolesProvider?.getPeerRoles(id) ?? frozenEmptyRoles;
    let stateMgr = null;
    const emitActivatedEvents = (peerId, uid, isFirstForUser) => {
      if (isLeavingOrLeft()) return;
      const localUid = getLocalUserId();
      if (isFirstForUser && (!localUid || uid !== localUid)) stateMgr?.setUserPresence(uid, true);
      stateMgr?.onPeerJoined(peerId, uid, isDirectPeer(peerId));
      const roles2 = getPeerRoles(peerId);
      emitPeerJoin({
        peerId,
        userId: uid,
        roles: roles2
      });
      if (isFirstForUser && (!localUid || uid !== localUid)) emitUserJoin({
        userId: uid,
        peerId,
        roles: roles2
      });
    };
    const emitDeactivatedEvents = (peerId, wasActive, isLastForUser, uid) => {
      if (!wasActive) return;
      const localUid = getLocalUserId();
      stateMgr?.onPeerDisconnected(peerId);
      emitPeerDeactivated(peerId);
      if (!isLeavingOrLeft()) {
        emitPeerLeave({
          peerId,
          userId: uid
        });
        if (isLastForUser && (!localUid || uid !== localUid)) {
          emitUserLeave({
            userId: uid,
            peerId
          });
          stateMgr?.setUserPresence(uid, false);
          stateMgr?.onUserLeft(uid);
        }
      }
    };
    let unregisterBeforeUnloadCleanup = noOp2;
    const iterate = (targets, f4) => {
      const resolvedTargets = resolveSendTarget(targets);
      return (resolvedTargets ? Array.isArray(resolvedTargets) ? resolvedTargets : [resolvedTargets] : getPeerIds(false)).flatMap((id) => {
        if (!isPeerActive(id)) {
          warnNoPeer(id);
          return [];
        }
        return [Promise.resolve(f4(id, getDirectPeer(id, false)))];
      });
    };
    const scheduleFlushDestroy = (peer) => {
      let completed = false;
      const finishNow = () => {
        cancel();
      };
      const cancel = destroyAfterFlush(peer, 40, 150, () => {
        completed = true;
        pendingFlushDestroys.delete(finishNow);
      });
      if (!completed) pendingFlushDestroys.add(finishNow);
    };
    const kickPeer = (id, peer, reason) => {
      const cur = getDirectPeer(id, true);
      if (cur && (!peer || cur === peer || reason === peerBannedErr)) leaveAction.send("", { target: id }).catch(noOp2);
      exitPeer(id, peer, reason);
    };
    const reportPeerError = (id, error) => {
      if (error !== peerBannedErr) emitRoomError({
        code: "peer-error",
        peerId: id,
        message: toErrorMessage(error, "peer error"),
        cause: error
      });
    };
    const onPeerError = (id, error) => {
      if (hasAnyPeer(id)) reportPeerError(id, error);
      kickPeer(id, void 0, error);
    };
    const mediaManager = createMediaManager({
      iterate,
      isActive: isPeerActive,
      onPeerError,
      preparePeer: (id) => {
        const direct = getDirectPeer(id, false);
        return direct ? Promise.resolve(direct) : scaleProvider ? scaleProvider.prepareMediaPeer(id) : Promise.reject(peerDisconnectedErr);
      },
      getPeerUserId,
      onPeerMediaPinChange: (id, pinned) => {
        scaleProvider?.setPeerMediaPinned(id, pinned);
      }
    });
    const getEntryTransport = (id, includePending) => {
      const session = peerEntries.get(id)?.session;
      if (!session) return;
      switch (session.phase) {
        case "direct-active":
          return session.transport;
        case "direct-pending":
          return includePending ? session.transport : void 0;
        case "virtual-upgrading":
          return includePending ? session.transport : session.virtual;
        case "virtual-only":
          return session.virtual;
        default:
          return unreachable(session);
      }
    };
    const { makeAction, makeInternalAction, makeInternalRequestAction, handleData, clearPeer: clearActionPeer, clearListeners: clearActionListeners } = createActionManager({
      getPeerIds,
      canReceiveFromPeer: (id, receiveWhilePending) => !isPeerBanned(id) && (isPeerActive(id) || hs.canReceiveFromPeer(id, receiveWhilePending)),
      onPeerError,
      getTransport: getEntryTransport,
      broadcastInline: (frame2, onProgress, signal) => scaleProvider ? scaleProvider.broadcastInline(frame2, onProgress, signal) : false,
      registerActionAuthority: (namespace, roles2) => {
        if (!rolesProvider) throw requiresRolesErr("action role gating");
        scaleProvider?.registerActionAuthority(namespace, roles2);
      },
      getLocalActionCert: (requiredRoles, namespace) => rolesProvider ? rolesProvider.getLocalActionCert(requiredRoles, namespace) : Promise.resolve(null),
      authorizePeerAction: (peerId, requiredRoles, inlineCert) => rolesProvider ? rolesProvider.authorizePeerAction(peerId, requiredRoles, inlineCert) : false,
      getPeerRoles: (peerId) => getPeerRoles(peerId),
      getPeerUserId,
      resolveSendTarget,
      resolveRequestTarget,
      onUnknownType: (type) => {
        if (type === "@_state" && !isLeavingOrLeft()) ensureStateManager();
      },
      ...maxReceiveBytes === void 0 ? {} : { maxReceiveBytes }
    });
    const awaitSelfState = async () => {
      await roomReadyP;
      return [await resolvedUserIdentityP, await rolesProvider?.getAuthorityInfo()];
    };
    const [hitStatePenalty, resetStatePenalty] = createWindowCounter(512, 8);
    const ensureStateManager = () => {
      if (!stateMgr) {
        const created = createStateManager({
          appId,
          getRoomId: () => effectiveRoomId,
          getSelfId: getLocalSelfId,
          getLocalUserId,
          ensureReady: async () => {
            const [user, info] = await awaitSelfState();
            return {
              selfId: getLocalSelfId(),
              user,
              roomId: info?.roomId ?? effectiveRoomId
            };
          },
          hasRolesPlugin: () => hasRolesPlugin,
          getRolesProvider: () => rolesProvider,
          getScaleProvider: () => scaleProvider,
          isPeerActive,
          isPeerPendingHandshake: (peerId) => Boolean(hs.getPeer(peerId) && !isDirectPeer(peerId)),
          isDirectPeer,
          getDirectPeerIds: () => getDirectPeerIds(true),
          isUserOnline: (uid) => {
            const localUid = getLocalUserId();
            return Boolean(localUid && uid === localUid || countActivePeersForUser(uid) > 0);
          },
          getKnownPeerUserId,
          isPeerBanned: (peerOrUserId) => Boolean(peerOrUserId && isPeerBanned(peerOrUserId)),
          getPeerRoles: (peerOrUserId) => getPeerRoles(peerOrUserId),
          makeInternalAction,
          onInvalidRecord: (fromPeerId) => {
            const selfId = getLocalSelfId();
            if (!fromPeerId || fromPeerId === selfId) return;
            if (hitStatePenalty(fromPeerId)) {
              resetStatePenalty(fromPeerId);
              onPeerError(fromPeerId, mkViolationErr("excessive invalid state records"));
            }
          }
        });
        if (isLeavingOrLeft()) created.destroy();
        else {
          if (localUserId) created.setUserPresence(localUserId, true);
          for (const [pid, entry] of peerEntries) if (isActiveEntry(entry)) created.setUserPresence(getPeerUserId(pid), true);
        }
        stateMgr = created;
      }
      return stateMgr;
    };
    const removePeerEntry = (id) => {
      const entry = peerEntries.get(id);
      if (!entry) return [
        false,
        false,
        getPeerUserId(id),
        void 0
      ];
      const wasActive = isActiveEntry(entry);
      const uid = entry.emittedUserId ?? entry.userId ?? scaleProvider?.getPeerUserId(id) ?? id;
      const directPeer = entry.session.phase === "virtual-only" ? void 0 : entry.session.peer;
      const virtualTransport = hasVirtualSession(entry.session) ? entry.session.virtual : null;
      peerEntries.delete(id);
      virtualTransport?.close?.();
      const isLast = wasActive && countActivePeersForUser(uid, id) === 0;
      if (wasActive) invalidateUsersSnapshot();
      return [
        wasActive,
        isLast,
        uid,
        directPeer
      ];
    };
    const clearSubsystems = (id, err) => {
      stateMgr?.clearPeer(id);
      clearActionPeer(id, err);
      mediaManager.clearPeer(id);
    };
    const exitPeer = (id, peer, reason) => {
      const err = reason === void 0 ? peerDisconnectedErr : toError(reason, peerDisconnectedMsg);
      const banned2 = err === peerBannedErr;
      const currentDirect = getDirectPeer(id, true);
      if (peer) {
        if (currentDirect !== peer) {
          if (banned2) {
            scaleProvider?.markPeerBanned(id);
            if (!hasAnyPeer(id)) return;
          } else return;
        }
      } else if (!hasAnyPeer(id)) {
        if (banned2) scaleProvider?.markPeerBanned(id);
        return;
      }
      const existingEntry = peerEntries.get(id);
      if (!banned2 && currentDirect && existingEntry?.session.phase === "virtual-upgrading") {
        clearPendingPeer(id, err);
        stateMgr?.clearPeer(id);
        resetDirectSessionOnEntry(id, existingEntry);
        currentDirect.destroy();
        scaleProvider?.removeDirectPeer(id, currentDirect, err);
        onPeerLeave(id, false);
        return;
      }
      if (banned2) scaleProvider?.markPeerBanned(id);
      clearPendingPeer(id, err);
      clearSubsystems(id, err);
      const [wasActive, isLast, uid, directPeer] = removePeerEntry(id);
      emitDeactivatedEvents(id, wasActive, isLast, uid);
      if (directPeer) {
        if ((banned2 || reason === roomFullErr) && !isLeavingOrLeft()) scheduleFlushDestroy(directPeer);
        else directPeer.destroy();
        scaleProvider?.removeDirectPeer(id, directPeer, err);
        onPeerLeave(id, !banned2 && reason !== roomFullErr);
      } else if (wasActive) scaleProvider?.removeDirectPeer(id, void 0, err);
    };
    const leave3 = () => {
      if (isRoomLeavingOrLeft(roomLifecycle)) return roomLifecycle.promise;
      const { promise, resolve, reject } = Promise.withResolvers();
      roomLifecycle = {
        phase: "leaving",
        promise
      };
      (async () => {
        onBeforeLeave?.();
        reservedAdmissionUsers.clear();
        for (const id of getPeerIds(true)) hs.clearPeer(id, roomLeftErr);
        emitLeave();
        const leaveTargets = scaleProvider ? getDirectPeerIds(false).filter((id) => {
          const session = peerEntries.get(id)?.session;
          return session && session.phase !== "virtual-only" && session.transport.isOpen;
        }) : void 0;
        const hasOpenPeers = peerEntries.size > 0 && (!leaveTargets || leaveTargets.length > 0);
        const controller = new AbortController();
        if (hasOpenPeers) leaveAction.send("", {
          ...leaveTargets ? { target: leaveTargets } : {},
          signal: controller.signal
        }).catch(noOp2);
        if (scaleProvider) await scaleProvider.announceLeave();
        if (hasOpenPeers) await new Promise((res) => {
          setTimeout(res, leaveFlushGraceMs);
        });
        controller.abort();
        try {
          scaleProvider?.destroy();
          for (const flushNow of pendingFlushDestroys) flushNow();
          pendingFlushDestroys.clear();
          const allPeerIds = getPeerIds(true);
          for (const id of allPeerIds) {
            const cur = peerEntries.get(id);
            if (!cur) continue;
            const direct = cur.session.phase === "virtual-only" ? null : cur.session.peer;
            const virtual = hasVirtualSession(cur.session) ? cur.session.virtual : null;
            peerEntries.delete(id);
            direct?.destroy();
            virtual?.close?.();
          }
          peerEntries.clear();
          invalidateUsersSnapshot();
          for (const id of allPeerIds) clearSubsystems(id, roomLeftErr);
        } finally {
          roomLifecycle = {
            phase: "left",
            promise
          };
          for (const fn of [
            ...cleanups,
            mediaManager.clearListeners,
            clearActionListeners,
            () => stateMgr?.destroy()
          ]) fn();
          try {
            unregisterBeforeUnloadCleanup();
          } finally {
            onSelfLeave();
          }
        }
      })().then(resolve, reject);
      return promise;
    };
    const pingAction = makeInternalRequestAction("ping");
    pingAction.onRequest(() => "");
    const signalAction = makeInternalAction("signal");
    const streamMetaAction = makeInternalAction("stream", { maxPayloadBytes: 65536 });
    const leaveAction = makeInternalAction("leave", {
      sendToPending: true,
      receiveWhilePending: true
    });
    const handshakeDataAction = makeInternalAction("hsdata", {
      sendToPending: true,
      receiveWhilePending: true,
      maxPayloadBytes: 65536
    });
    const handshakeReadyAction = makeInternalAction("hsready", {
      sendToPending: true,
      receiveWhilePending: true,
      maxPayloadBytes: 131072
    });
    const reservedAdmissionUsers = /* @__PURE__ */ new Map();
    const rejectedFullPeerUsers = createBoundedCache(256);
    const getUsersSet = (includeReserved = false, excludePeerId) => {
      const users = /* @__PURE__ */ new Set([getLocalUserId()]);
      for (const [pid, entry] of peerEntries) if (isActiveEntry(entry)) users.add(getPeerUserId(pid));
      if (includeReserved) {
        for (const [pid, uid] of reservedAdmissionUsers) if (pid !== excludePeerId) users.add(uid);
      }
      return users;
    };
    const isFullForPeer = (id, includeReserved = false) => {
      if (maxUsers === void 0 || isPeerActive(id)) return false;
      const users = getUsersSet(includeReserved, id);
      const candidateUid = peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id) ?? rejectedFullPeerUsers.get(id) ?? id;
      return !users.has(candidateUid) && users.size >= maxUsers;
    };
    const canConnectPeer = (peerId) => {
      const knownUid = peerEntries.get(peerId)?.userId ?? scaleProvider?.getPeerUserId(peerId) ?? rejectedFullPeerUsers.get(peerId);
      return !isPeerBanned(getLocalSelfId()) && !isPeerBanned(peerId) && !(knownUid !== void 0 && isFullForPeer(peerId, true));
    };
    const rejectPeer = (id, peer, err) => {
      if (getDirectPeer(id, true) !== peer) return;
      const isBan = err === peerBannedMsg;
      const errObj = isBan ? peerBannedErr : roomFullErr;
      if (isBan) scaleProvider?.markPeerBanned(id);
      else {
        const knownUid = peerEntries.get(id)?.userId ?? scaleProvider?.getPeerUserId(id);
        if (knownUid) rejectedFullPeerUsers.set(id, knownUid);
      }
      const banReason = isBan ? rolesProvider?.getBanReason(getPeerUserId(id)) ?? rolesProvider?.getBanReason(id) : void 0;
      hs.clearPeer(id, errObj);
      stateMgr?.clearPeer(id);
      reservedAdmissionUsers.delete(id);
      handshakeReadyAction.send({
        ok: false,
        err,
        ...banReason !== void 0 ? { reason: banReason } : {}
      }, { target: id }).catch(noOp2).finally(() => {
        if (getDirectPeer(id, true) !== peer) return;
        exitPeer(id, peer, errObj);
      });
    };
    const tryAdmitPeer = (id, peer) => {
      if (isPeerBanned(id)) {
        rejectPeer(id, peer, peerBannedMsg);
        return false;
      }
      if (maxUsers === void 0 || isPeerActive(id)) return true;
      if (isFullForPeer(id, true)) {
        rejectPeer(id, peer, roomFullMsg);
        return false;
      }
      reservedAdmissionUsers.set(id, getPeerUserId(id));
      return true;
    };
    const clearPendingPeer = (id, reason) => {
      hs.clearPeer(id, reason);
      reservedAdmissionUsers.delete(id);
    };
    const deliverHandshakeReady = (data, id) => {
      if (data && typeof data === "object" && data.ok === true) {
        if (hs.getPeer(id) && !isDirectPeer(id) && !isPeerBanned(id) && !isFullForPeer(id)) {
          ensureStateManager().stageHandshakeUserState(id, data, () => {
            if (!isLeavingOrLeft() && hs.getPeer(id)) processHandshakeReady("", id);
          });
          return;
        }
        processHandshakeReady("", id);
        return;
      }
      processHandshakeReady(data, id);
    };
    const onPeerIdentityVerified = (peerId, verified, peer) => {
      if (peer && getDirectPeer(peerId, true) !== peer) return;
      const entry = peerEntries.get(peerId);
      if (!entry || !isPendingDirectSession(entry.session)) return;
      entry.userId = verified.userId;
      invalidateUsersSnapshot();
      if (isPeerBanned(peerId) || isPeerBanned(verified.userId)) {
        scaleProvider?.markPeerBanned(peerId);
        throw peerBannedErr;
      }
      const deferredReady = entry.deferredReady;
      delete entry.deferredReady;
      entry.session = {
        ...entry.session,
        verified: true
      };
      scaleProvider?.setPeerSignPublicKey(peerId, verified.peerPubKey);
      if (deferredReady !== void 0) queueMicrotask(() => {
        const cur = peerEntries.get(peerId);
        if (cur && isEntryVerified(cur) && (!peer || getDirectPeer(peerId, true) === peer)) deliverHandshakeReady(deferredReady, peerId);
      });
    };
    const internalKernel = {
      get selfId() {
        return getLocalSelfId();
      },
      appId,
      initialRoomId,
      password,
      ...maxUsers === void 0 ? {} : { maxUsers },
      getRoomId: () => effectiveRoomId,
      setEffectiveRoomId,
      getLocalEndpointIdentity: () => localEndpointP,
      getLocalUserIdentity: () => resolvedUserIdentityP,
      getPeerUserId,
      getKnownPeerUserId,
      getUserPeerIds,
      setPeerUserId,
      getActivePeerIds: () => getPeerIds(false),
      getDirectActivePeerIds: () => getDirectPeerIds(true),
      getAllPeerIds: () => getPeerIds(true),
      isPeerActive,
      getPeerHandle: getDirectPeer,
      kickPeer: (peerId, reason) => kickPeer(peerId, void 0, reason),
      emitError: emitRoomError,
      makeInternalAction,
      deliverRawData: (originPeerId, data) => {
        if (isPeerBanned(originPeerId)) return;
        handleData(originPeerId, data);
      },
      getRolesProvider: () => rolesProvider,
      getScaleProvider: () => scaleProvider,
      activateVirtualPeer: (peerId, transport) => {
        if (!canAcceptPeers() || isPeerBanned(peerId) || isFullForPeer(peerId, true)) {
          transport.close?.();
          return false;
        }
        if (isDirectPeer(peerId)) {
          transport.close?.();
          return true;
        }
        const existing = peerEntries.get(peerId);
        const wasActive = isActiveEntry(existing);
        const uid = existing?.userId ?? scaleProvider?.getPeerUserId(peerId) ?? peerId;
        const isFirst = !wasActive && countActivePeersForUser(uid, peerId) === 0;
        if (!existing) peerEntries.set(peerId, {
          session: {
            phase: "virtual-only",
            virtual: transport
          },
          userId: uid,
          emittedUserId: uid
        });
        else {
          existing.userId = uid;
          switch (existing.session.phase) {
            case "virtual-only":
              if (existing.session.virtual !== transport) existing.session.virtual.close?.();
              existing.session = {
                phase: "virtual-only",
                virtual: transport
              };
              break;
            case "virtual-upgrading":
              if (existing.session.virtual !== transport) existing.session.virtual.close?.();
              existing.session = {
                ...existing.session,
                virtual: transport
              };
              break;
            case "direct-pending":
              existing.session = {
                phase: "virtual-upgrading",
                virtual: transport,
                peer: existing.session.peer,
                transport: existing.session.transport,
                verified: existing.session.verified
              };
              existing.emittedUserId = uid;
              break;
            case "direct-active":
              break;
            default:
              unreachable(existing.session);
          }
        }
        invalidateUsersSnapshot();
        if (!wasActive) emitActivatedEvents(peerId, uid, isFirst);
        return true;
      },
      deactivateVirtualPeer: (peerId, reason) => {
        if (isDirectPeer(peerId)) return;
        const entry = peerEntries.get(peerId);
        if (!entry || !hasVirtualSession(entry.session)) return;
        const err = toError(reason, peerDisconnectedMsg);
        const uid = entry.emittedUserId ?? entry.userId ?? scaleProvider?.getPeerUserId(peerId) ?? peerId;
        const vt = entry.session.virtual;
        if (entry.session.phase === "virtual-upgrading") {
          entry.session = {
            phase: "direct-pending",
            peer: entry.session.peer,
            transport: entry.session.transport,
            verified: entry.session.verified
          };
          delete entry.emittedUserId;
        } else peerEntries.delete(peerId);
        vt.close?.();
        const isLast = countActivePeersForUser(uid, peerId) === 0;
        invalidateUsersSnapshot();
        if (!hasAnyPeer(peerId)) clearSubsystems(peerId, err);
        emitDeactivatedEvents(peerId, true, isLast, uid);
      },
      purgeBannedUserState: (userId) => {
        stateMgr?.purgeBannedUser(userId);
      },
      onRolesChanged: invalidateUsersSnapshot,
      onPeerActivated: (cb, options) => subPeerActivated(cb, options, () => getDirectPeerEntries(true)),
      onPeerDeactivated: subPeerDeactivated,
      onRoomIdChanged: subRoomIdChanged,
      onLeave: subLeave
    };
    const identityHandshake = createIdentityHandshake({
      endpointIdentityP: localEndpointP,
      appId,
      roomId: effectiveRoomIdP ?? initialRoomId,
      getUserIdentity: () => resolvedUserIdentityP,
      onVerified: onPeerIdentityVerified
    });
    const hs = createHandshakeManager({
      selfIdP: localSelfIdP,
      onPeerHandshake: identityHandshake.run,
      onHandshakeError: (peerId, reason) => {
        if (reason === peerBannedErr || isPeerBanned(peerId)) return;
        emitRoomError({
          code: "handshake-failed",
          peerId,
          message: toErrorMessage(reason, "handshake failed"),
          cause: reason
        });
      },
      deferResponderReady: maxUsers !== void 0,
      sendHandshakeData: (data, peerId, metadata) => handshakeDataAction.send(data, {
        target: peerId,
        ...metadata === void 0 ? {} : { metadata }
      }),
      sendHandshakeReady: (data, peerId) => handshakeReadyAction.send(data, { target: peerId }),
      onLocalHandshakePassed: (id, peer) => {
        if (isPeerBanned(id)) {
          rejectPeer(id, peer, peerBannedMsg);
          return false;
        }
        if (isFullForPeer(id)) {
          rejectPeer(id, peer, roomFullMsg);
          return false;
        }
        return true;
      },
      acquireAdmissionSlot: (id, peer) => {
        if (getDirectPeer(id, true) !== peer || isLeavingOrLeft()) return false;
        return tryAdmitPeer(id, peer);
      },
      beforeSendHandshakeReady: (id, peer) => getDirectPeer(id, true) === peer && !isPeerBanned(id) && stateMgr ? stateMgr.prepareHandshakeReady(id) : void 0,
      onActivate: (id, peer) => {
        if (isPeerBanned(id)) {
          reservedAdmissionUsers.delete(id);
          kickPeer(id, peer, peerBannedErr);
          return;
        }
        if (isFullForPeer(id)) {
          rejectPeer(id, peer, roomFullMsg);
          return;
        }
        const entry = peerEntries.get(id);
        reservedAdmissionUsers.delete(id);
        if (!entry || !isPendingDirectSession(entry.session) || entry.session.peer !== peer) return;
        const wasActive = entry.session.phase === "virtual-upgrading";
        const prevVirtual = entry.session.phase === "virtual-upgrading" ? entry.session.virtual : null;
        const uid = entry.userId ?? id;
        entry.userId = uid;
        delete entry.deferredReady;
        const isFirst = !wasActive && countActivePeersForUser(uid, id) === 0;
        entry.session = {
          phase: "direct-active",
          peer,
          transport: entry.session.transport
        };
        prevVirtual?.close?.();
        invalidateUsersSnapshot();
        scaleProvider?.addDirectPeer(id, peer);
        emitPeerActivated(id, peer);
        peer.setHandlers({ signal: (sdp) => {
          if (getDirectPeer(id, false) === peer) signalAction.send(sdp, { target: id }).catch(noOp2);
        } });
        if (!wasActive) {
          entry.emittedUserId = uid;
          emitActivatedEvents(id, uid, isFirst);
        } else {
          reconcileUserChangeOnActiveEntry(id, entry, uid);
          stateMgr?.onPeerJoined(id, uid, true);
        }
      },
      onFailure: (id, peer, reason) => {
        reservedAdmissionUsers.delete(id);
        if (reason === peerBannedErr) {
          rejectPeer(id, peer, peerBannedMsg);
          return;
        }
        kickPeer(id, peer, reason);
      }
    });
    let rolesApi;
    let scaleApi;
    let pluginSetupFailure = null;
    if (rolesSlot) try {
      const res = rolesSlot.setup(internalKernel, effectiveRoomIdP);
      rolesProvider = res.provider;
      rolesApi = res.api;
    } catch (err) {
      pluginSetupFailure = { error: err };
      failSetup({
        code: "plugin-failed",
        plugin: "roles",
        message: toErrorMessage(err, "roles setup failed"),
        cause: err
      });
    }
    if (scaleSlot && !pluginSetupFailure) try {
      const res = scaleSlot.setup(internalKernel);
      scaleProvider = res.provider;
      scaleApi = res.api;
    } catch (err) {
      pluginSetupFailure = { error: err };
      failSetup({
        code: "plugin-failed",
        plugin: "scale",
        message: toErrorMessage(err, "scale setup failed"),
        cause: err
      });
    }
    const roomReadyP = pluginSetupFailure ? Promise.reject(pluginSetupFailure.error) : all([
      localEndpointP,
      resolvedUserIdentityP,
      ...effectiveRoomIdP ? [effectiveRoomIdP] : []
    ]).then(noOp2);
    roomReadyP.catch(noOp2);
    if (scaleProvider && !pluginSetupFailure) ensureStateManager();
    const processHandshakeReady = (data, id) => {
      if (isLeavingOrLeft()) return;
      if (data && typeof data === "object" && data.ok === false) {
        if (!hs.getPeer(id) || isDirectPeer(id)) return;
        if (data.err === "room full") {
          hs.clearPeer(id, roomFullErr);
          emitRoomError({
            code: "room-full",
            peerId: id,
            message: roomFullMsg
          });
          exitPeer(id, getDirectPeer(id, true), roomFullErr);
          return;
        }
        if (data.err === "peer banned") {
          const reason = typeof data.reason === "string" && data.reason.length <= 512 ? data.reason : void 0;
          hs.clearPeer(id, peerBannedErr);
          emitRoomError(mkBannedErr(reason, id));
          kickPeer(id, getDirectPeer(id, true), peerBannedErr);
          return;
        }
      }
      hs.receiveReady(id);
    };
    signalAction.onMessage((sdp, { peerId: id }) => {
      getDirectPeer(id, false)?.signal(sdp);
    });
    streamMetaAction.onMessage((meta, { peerId: id }) => {
      mediaManager.receiveStreamMeta(meta, id);
    });
    leaveAction.onMessage((_3, { peerId: id }) => exitPeer(id, void 0, peerLeftRoomErr));
    handshakeDataAction.onMessage((data, { peerId: id, metadata }) => {
      if (!isLeavingOrLeft()) hs.receiveData(data, id, metadata);
    });
    handshakeReadyAction.onMessage((data, { peerId: id }) => {
      if (isLeavingOrLeft()) return;
      const entry = peerEntries.get(id);
      if (!entry || !isEntryVerified(entry)) {
        if (entry && isPendingDirectSession(entry.session) && !entry.session.verified && hs.getPeer(id)) entry.deferredReady = data;
        return;
      }
      deliverHandshakeReady(data, id);
    });
    onPeer((peer, id) => {
      if (!canAcceptPeers()) {
        peer.destroy();
        return;
      }
      if (!canConnectPeer(id)) {
        peer.destroy();
        return;
      }
      const existing = peerEntries.get(id);
      if (existing) switch (existing.session.phase) {
        case "virtual-only":
          stateMgr?.clearPeer(id);
          break;
        case "direct-pending":
        case "virtual-upgrading": {
          const existingDirect = existing.session.peer;
          if (existingDirect === peer) return;
          const replacedErr = mkErr("peer replaced");
          existingDirect.destroy();
          clearPendingPeer(id, replacedErr);
          stateMgr?.clearPeer(id);
          const ex = peerEntries.get(id);
          if (ex && getDirectPeer(id, true) === existingDirect) resetDirectSessionOnEntry(id, ex);
          break;
        }
        case "direct-active": {
          const existingDirect = existing.session.peer;
          if (existingDirect === peer) return;
          const replacedErr = mkErr("peer replaced");
          existingDirect.destroy();
          clearPendingPeer(id, replacedErr);
          const [wasActive, isLast, uid] = removePeerEntry(id);
          clearSubsystems(id, replacedErr);
          emitDeactivatedEvents(id, wasActive, isLast, uid);
          scaleProvider?.removeDirectPeer(id, existingDirect, replacedErr);
          break;
        }
        default:
          unreachable(existing.session);
      }
      const transport = createDirectPeerTransport(peer, () => {
        const curSession = peerEntries.get(id)?.session;
        return Boolean(curSession && curSession.phase !== "virtual-only" && curSession.transport === transport);
      });
      const existingEntry = peerEntries.get(id);
      if (existingEntry?.session.phase === "virtual-only") {
        delete existingEntry.deferredReady;
        existingEntry.session = {
          phase: "virtual-upgrading",
          virtual: existingEntry.session.virtual,
          peer,
          transport,
          verified: false
        };
      } else peerEntries.set(id, { session: {
        phase: "direct-pending",
        peer,
        transport,
        verified: false
      } });
      hs.addPeer(id, peer);
      peer.setHandlers({
        data: (d3) => {
          if (getDirectPeer(id, true) === peer && !isPeerBanned(id)) {
            if (!scaleProvider?.handleFrame(id, d3)) handleData(id, d3);
          }
        },
        stream: (stream) => {
          if (!isPeerBanned(id)) mediaManager.receiveRemoteStream(id, stream);
        },
        close: () => exitPeer(id, peer, peerDisconnectedErr),
        error: (err) => {
          logErr("peer", err);
          if (getDirectPeer(id, true) === peer) reportPeerError(id, err);
          exitPeer(id, peer, err);
        }
      });
      hs.start(id, peer);
    });
    if (isBrowser) unregisterBeforeUnloadCleanup = registerBeforeUnloadCleanup(() => {
      leave3().catch(noOp2);
    });
    const roomInstance = {
      ready: roomReadyP,
      makeAction,
      makeState: ((namespace, initialValue, config2) => ensureStateManager().makeState(namespace, initialValue, config2)),
      makeUserState: ((namespace, initialValue, config2) => ensureStateManager().makeUserState(namespace, initialValue, config2)),
      leave: leave3,
      ping: async (target) => {
        const start3 = Date.now();
        await pingAction.request("", { target });
        return Date.now() - start3;
      },
      getSelf: async () => {
        const [user, info] = await awaitSelfState();
        return {
          peerId: getLocalSelfId(),
          userId: user.userId,
          identityPersistence: user.persistence ?? "none",
          roomId: info?.roomId ?? effectiveRoomId,
          baseRoomId: info?.baseRoomId ?? initialRoomId,
          isAdmin: info?.isAdmin ?? false,
          roles: info?.roles ?? []
        };
      },
      getPeers: () => fromEntries(getPeerIds(false).map((id) => {
        const directPeer = getDirectPeer(id, false);
        const direct = Boolean(directPeer);
        return [id, {
          userId: getPeerUserId(id),
          connection: directPeer ? directPeer.connection : null,
          direct,
          hops: direct ? 1 : scaleProvider?.getRoute(id)?.hops ?? 2,
          roles: [...getPeerRoles(id)]
        }];
      })),
      getUsers: () => {
        if (cachedUsersSnapshot) return cachedUsersSnapshot;
        const localUid = getLocalUserId();
        const raw = {};
        for (const peerId of getPeerIds(false)) {
          const userId = getPeerUserId(peerId);
          if (localUid && userId === localUid) continue;
          (raw[userId] ??= {
            peerIds: [],
            roles: getPeerRoles(userId)
          }).peerIds.push(peerId);
        }
        const frozen = {};
        for (const [uid, info] of entries(raw)) frozen[uid] = Object.freeze({
          peerIds: Object.freeze(info.peerIds),
          roles: Object.isFrozen(info.roles) ? info.roles : Object.freeze([...info.roles])
        });
        cachedUsersSnapshot = Object.freeze(frozen);
        return cachedUsersSnapshot;
      },
      addStream: (stream, options = {}) => mediaManager.addStream(stream, options, streamMetaAction.send),
      removeStream: (stream, options = {}) => {
        mediaManager.removeStream(stream, options.target);
      },
      replaceTrack: (oldTrack, newTrack, options = {}) => mediaManager.replaceTrack(oldTrack, newTrack, options.target),
      ...rolesApi,
      ...scaleApi,
      onPeerJoin: (handler, options) => subPeerJoin(handler, options, () => getPeerIds(false).map((peerId) => [{
        peerId,
        userId: getPeerUserId(peerId),
        roles: [...getPeerRoles(peerId)]
      }])),
      onPeerLeave: subPeerLeave,
      onUserJoin: (handler, options) => subUserJoin(handler, options, () => {
        const localUid = getLocalUserId();
        const items = [];
        const seenUsers = /* @__PURE__ */ new Set();
        for (const peerId of getPeerIds(false)) {
          const userId = getPeerUserId(peerId);
          if ((!localUid || userId !== localUid) && !seenUsers.has(userId)) {
            seenUsers.add(userId);
            items.push([{
              userId,
              peerId,
              roles: [...getPeerRoles(peerId)]
            }]);
          }
        }
        return items;
      }),
      onUserLeave: subUserLeave,
      onPeerStream: mediaManager.onPeerStream,
      onError: subError
    };
    lockMethods(roomInstance, [
      "onPeerJoin",
      "onPeerLeave",
      "onUserJoin",
      "onUserLeave",
      "onPeerStream",
      "onError",
      ...rolesApi ? ["onRoleChange"] : []
    ]);
    return [roomInstance, {
      localEndpointP,
      effectiveRoomIdP,
      hasSetupFailed: () => didReportSetupError,
      getScaleProvider: () => scaleProvider,
      setOnScaleTargetsChanged: (cb) => {
        scaleProvider?.setOnTargetsChanged(cb);
      },
      canConnectPeer,
      emitError: (err) => {
        if (!isLeavingOrLeft()) emitError(err);
      }
    }];
  };

  // app/node_modules/@trystero-p2p/core/dist/strategy.mjs
  var announceIntervalMs = 5333;
  var announceWarmupIntervalsMs = [
    233,
    533,
    1333
  ];
  var mergeDefaultConfig = (defaults, overrides) => {
    const merged = { ...defaults };
    for (const [k2, v3] of entries(overrides)) if (v3 !== void 0) merged[k2] = v3;
    return merged;
  };
  var getOrCreateAppMap = (map, appId) => {
    let appMap = map.get(appId);
    if (!appMap) {
      appMap = /* @__PURE__ */ new Map();
      map.set(appId, appMap);
    }
    return appMap;
  };
  var strategy_default = ({ defaultConfig, init, subscribe, announce }) => {
    const clientId = createIdentityClientId();
    const roomRegistry = /* @__PURE__ */ new Map();
    return ((config2, roomId, ...extra) => {
      if (!config2) throw mkErr("config map required");
      if (extra.length > 0 && extra[0] !== void 0) throw mkErr("joinRoom takes 2 arguments; register error listeners via room.onError(fn)");
      const effectiveConfig = defaultConfig ? mergeDefaultConfig(defaultConfig, config2) : config2;
      const { appId } = effectiveConfig;
      if (!appId) throw requiredErr("appId");
      if (!roomId) throw requiredErr("roomId");
      if (effectiveConfig.maxReceiveBytes !== void 0 && !isPosSafeInt(effectiveConfig.maxReceiveBytes)) throw posSafeIntErr("maxReceiveBytes");
      if (effectiveConfig.maxUsers !== void 0 && !isPosSafeInt(effectiveConfig.maxUsers)) throw posSafeIntErr("maxUsers");
      validateIdentityConfig(effectiveConfig);
      const existingSlot = roomRegistry.get(appId)?.get(roomId);
      if (existingSlot?.phase === "occupied") throw mkErr(`already joined room "${roomId}" for appId "${appId}"`);
      if (existingSlot?.phase === "leaving") existingSlot.finalizeCleanup();
      let roomState = { phase: "active" };
      let relayHealthState = "unconfirmed";
      let effectiveRoomId = roomId;
      let resolvedSelfId;
      let onPeerConnect = noOp2;
      let reannounceAfterDisconnect = noOp2;
      let stopRelays = noOp2;
      const isRoomInactive = () => roomState.phase !== "active";
      const peerStates = /* @__PURE__ */ new Map();
      const announceIntervals = [];
      const topicFor = (rid) => topicPath(libName, appId, rid);
      const deleteRegistrySlotMatching = (predicate) => {
        const appMap = roomRegistry.get(appId);
        if (!appMap) return;
        const initialSlot = appMap.get(roomId);
        if (initialSlot && predicate(initialSlot)) appMap.delete(roomId);
        if (effectiveRoomId !== roomId) {
          const effectiveSlot = appMap.get(effectiveRoomId);
          if (effectiveSlot && predicate(effectiveSlot)) appMap.delete(effectiveRoomId);
        }
        if (appMap.size === 0) roomRegistry.delete(appId);
      };
      const cleanupRoom = () => {
        if (roomState.phase === "left") return;
        roomState = {
          phase: "left",
          relaysStopped: false
        };
        onPeerConnect = noOp2;
        deleteRegistrySlotMatching((slot) => slot.phase === "occupied" && slot.room === joinedRoom || slot.phase === "leaving" && slot.finalizeCleanup === cleanupRoom);
        for (const state3 of peerStates.values()) {
          if (state3.connectedPeer && !state3.connectedPeer.isDead) state3.connectedPeer.destroy();
          if (state3.answeringPeer && !state3.answeringPeer.isDead) state3.answeringPeer.destroy();
          resetOfferState(state3);
          resetAnsweringState(state3);
          state3.connection = { phase: "disconnected" };
        }
        peerStates.clear();
        stopRelays();
      };
      const cancelAllAnnounceTimers = (slots) => {
        for (const slot of slots) if (slot.announce.phase === "active") slot.announce.timer = resetTimer(slot.announce.timer);
      };
      let relaySlots = [];
      const [joinedRoom, bridge] = createRoomWithBridge((f4) => {
        onPeerConnect = f4;
      }, (id, shouldReannounce = true) => {
        if (roomState.phase === "left") return;
        const state3 = peerStates.get(id);
        if (state3?.connectedPeer) detachConnectedPeer(state3, state3.connectedPeer);
        prunePeerStates(peerStates);
        if (shouldReannounce) reannounceAfterDisconnect();
      }, cleanupRoom, {
        clientId,
        appId,
        roomId,
        ...effectiveConfig.password === void 0 ? {} : { password: effectiveConfig.password },
        ...effectiveConfig.maxUsers === void 0 ? {} : { maxUsers: effectiveConfig.maxUsers },
        ...effectiveConfig.use === void 0 ? {} : { use: effectiveConfig.use },
        ...effectiveConfig.identity === void 0 ? {} : { identity: effectiveConfig.identity },
        ...effectiveConfig.maxReceiveBytes === void 0 ? {} : { maxReceiveBytes: effectiveConfig.maxReceiveBytes },
        onBeforeLeave: () => {
          if (roomState.phase === "active") roomState = { phase: "leaving-flush" };
          cancelAllAnnounceTimers(relaySlots);
          const appSlots = getOrCreateAppMap(roomRegistry, appId);
          const leavingSlot = {
            phase: "leaving",
            finalizeCleanup: cleanupRoom
          };
          const curInitial = appSlots.get(roomId);
          if (!curInitial || curInitial.phase !== "occupied" || curInitial.room === joinedRoom) appSlots.set(roomId, leavingSlot);
          if (effectiveRoomId !== roomId) {
            const curEffective = appSlots.get(effectiveRoomId);
            if (!curEffective || curEffective.phase !== "occupied" || curEffective.room === joinedRoom) appSlots.set(effectiveRoomId, leavingSlot);
          }
        }
      });
      try {
        const selfIdP = bridge.localEndpointP.then((ep) => ep.peerId);
        selfIdP.catch(noOp2);
        const emitError = (error) => {
          if (roomState.phase !== "left") bridge.emitError(error);
        };
        const strategyContext = {
          config: effectiveConfig,
          appId,
          roomId,
          peerId: ""
        };
        const effectiveRoomIdP = bridge.effectiveRoomIdP?.then((rid) => {
          effectiveRoomId = rid;
          strategyContext.roomId = rid;
          if (rid !== roomId && roomState.phase === "active") {
            const appSlots = getOrCreateAppMap(roomRegistry, appId);
            const existingEffective = appSlots.get(rid);
            if (existingEffective?.phase === "leaving") existingEffective.finalizeCleanup();
            if (!appSlots.has(rid)) appSlots.set(rid, {
              phase: "occupied",
              room: joinedRoom
            });
          }
          return rid;
        });
        effectiveRoomIdP?.catch(noOp2);
        const whenRoomId = (fn) => {
          const p3 = effectiveRoomIdP ? effectiveRoomIdP.then(fn) : fn(roomId);
          p3.catch(noOp2);
          return p3;
        };
        const rootTopicP = whenRoomId((rid) => hashTopic(topicFor(rid)));
        const selfTopicP = all([effectiveRoomIdP ?? Promise.resolve(roomId), selfIdP]).then(([rid, peerId]) => {
          resolvedSelfId = peerId;
          strategyContext.peerId = peerId;
          return hashTopic(topicPath(topicFor(rid), peerId));
        });
        selfTopicP.catch(noOp2);
        const key2 = whenRoomId((rid) => genKey(effectiveConfig.password ?? "", appId, rid));
        const withKey = (f4) => async (signal, peerId, offerId) => ({
          type: signal.type,
          sdp: await f4(key2, signal.sdp, buildSignalAad(signal.type, peerId, offerId))
        });
        const toPlain = withKey(decrypt);
        const toCipher = withKey(encrypt);
        let disconnectReannounceEnabled = false;
        let disconnectReannounceQueued = false;
        const { checkout: checkoutOffers, getOffers, claimLeased: claimLeasedOffer, reclaimLeased: reclaimLeasedOffer, destroy: destroyOffers } = createOfferManager(() => peer_default(true, effectiveConfig));
        const encryptOffer = async (peer, peerId, offerId) => {
          const plainOffer = await peer.getOffer();
          if (!plainOffer || plainOffer.type !== "offer") throw mkErr("failed to get offer for peer");
          return (await toCipher(plainOffer, peerId, offerId)).sdp;
        };
        const connectPeer = (peer, peerId) => {
          if (isRoomInactive()) {
            peer.destroy();
            return;
          }
          const state3 = getState(peerStates, peerId);
          if (state3.connectedPeer && state3.connectedPeer !== peer) {
            if (getConnectedPeerHealth(state3.connectedPeer) !== "stale") {
              peer.destroy();
              return;
            }
            clearConnectedPeer(state3);
          }
          markPeerConnected(state3, peer);
          onPeerConnect(peer, peerId);
          resetOfferState(state3);
          if (peer.isDead && state3.connectedPeer === peer) {
            detachConnectedPeer(state3, peer);
            prunePeerStates(peerStates);
          }
        };
        const isPassive = Boolean(effectiveConfig.passive);
        let syncOverlayNeighbors = noOp2;
        let requeueAnnounce = noOp2;
        reannounceAfterDisconnect = () => {
          syncOverlayNeighbors();
          if (isPassive || !disconnectReannounceEnabled || disconnectReannounceQueued) return;
          disconnectReannounceQueued = true;
          queueMicrotask(() => {
            disconnectReannounceQueued = false;
            if (roomState.phase === "active") requeueAnnounce();
          });
        };
        const disconnectPeer = (peer, peerId) => {
          if (roomState.phase === "left") return;
          const state3 = peerStates.get(peerId);
          if (state3?.connectedPeer === peer) {
            clearConnectedPeer(state3);
            prunePeerStates(peerStates);
            reannounceAfterDisconnect();
          }
        };
        const { handleMessage, dialPeer } = createSignalHandler({
          appId,
          getRoomId: () => effectiveRoomId,
          config: effectiveConfig,
          peerStates,
          getRootTopicPlaintext: () => topicFor(effectiveRoomId),
          rootTopicP,
          selfTopicP,
          toPlain,
          toCipher,
          isLeaving: isRoomInactive,
          onError: emitError,
          checkoutOffers,
          claimLeasedOffer,
          reclaimLeasedOffer,
          encryptOffer,
          initPeer: peer_default,
          connectPeer,
          disconnectPeer,
          announceIntervals,
          announceIntervalMs,
          getSelfIdNow: () => resolvedSelfId,
          selfIdP,
          onPeerDiscovered: (peerId) => {
            if (bridge.canConnectPeer(peerId) && bridge.getScaleProvider()?.notePeerDiscovered(peerId)) syncOverlayNeighbors();
          },
          shouldConnectPeer: (peerId, direction) => bridge.canConnectPeer(peerId) && (bridge.getScaleProvider()?.shouldConnectPeer(peerId, direction) ?? true)
        });
        syncOverlayNeighbors = () => {
          const scaleProvider = bridge.getScaleProvider();
          if (isRoomInactive() || isPassive || !scaleProvider) return;
          for (const targetId of scaleProvider.getTargetNeighbors()) dialPeer(targetId);
        };
        const initRes = init(effectiveConfig);
        relaySlots = (Array.isArray(initRes) ? initRes : [initRes]).map((rawItem) => {
          const relayP = Promise.resolve(rawItem);
          relayP.catch(noOp2);
          return {
            rawItem,
            relayP,
            leaseReleased: false,
            subscription: { phase: "booting" },
            announce: { phase: "waiting" },
            gen: 0,
            intervalMs: announceIntervalMs,
            attempts: 0,
            errors: 0,
            initial: "pending"
          };
        });
        const releaseSlotLease = (slot) => {
          if (!slot.leaseReleased) {
            slot.leaseReleased = true;
            releaseRelayLease(slot.rawItem);
          }
        };
        stopRelays = () => {
          if (roomState.phase === "left" && roomState.relaysStopped) return;
          roomState = {
            phase: "left",
            relaysStopped: true
          };
          cancelAllAnnounceTimers(relaySlots);
          for (const slot of relaySlots) {
            const prevSub = slot.subscription;
            slot.subscription = { phase: "closed" };
            slot.gen += 1;
            slot.announce = { phase: "closed" };
            if (prevSub.phase === "subscribed") prevSub.unsub();
            if (prevSub.phase !== "subscribing") releaseSlotLease(slot);
          }
          destroyOffers();
        };
        const totalRelays = relaySlots.length;
        const reportAllRelaysFailed = (cause) => {
          if (relayHealthState === "error-reported" || bridge.hasSetupFailed() || isRoomInactive()) return;
          relayHealthState = "error-reported";
          queueMicrotask(() => {
            if (!isRoomInactive() && !bridge.hasSetupFailed()) emitError({
              code: "relay-failed",
              message: toErrorMessage(cause, "all signaling relays failed"),
              appId,
              roomId: effectiveRoomId,
              ...cause !== void 0 ? { cause } : {}
            });
          });
        };
        const maybeReportAllBootFailed = (err) => {
          if (relayHealthState === "unconfirmed" && totalRelays > 0 && relaySlots.every((s3) => s3.subscription.phase === "boot-failed")) reportAllRelaysFailed(err);
        };
        const markRelayBootFailed = (slot, err) => {
          switch (slot.subscription.phase) {
            case "booting":
            case "subscribing":
              slot.subscription = { phase: "boot-failed" };
              maybeReportAllBootFailed(err);
              return;
            case "subscribed":
            case "closed":
            case "boot-failed":
              return;
            default:
              unreachable(slot.subscription);
          }
        };
        relaySlots.forEach((slot) => {
          const getInitialFailure = slot.relayP[socketInitialFailureSymbol];
          if (typeof getInitialFailure === "function") getInitialFailure().then((err) => {
            if (err) markRelayBootFailed(slot, err);
          });
        });
        const unsubFns = relaySlots.map(async (slot, i3) => {
          let rootTopic;
          let selfTopic;
          try {
            [rootTopic, selfTopic] = await all([rootTopicP, selfTopicP]);
          } catch {
            slot.subscription = { phase: "closed" };
            releaseSlotLease(slot);
            return noOp2;
          }
          if (isRoomInactive()) {
            slot.subscription = { phase: "closed" };
            releaseSlotLease(slot);
            return noOp2;
          }
          let relay;
          try {
            relay = await slot.relayP;
          } catch (err) {
            markRelayBootFailed(slot, err);
            releaseSlotLease(slot);
            return noOp2;
          }
          if (isRoomInactive()) {
            slot.subscription = { phase: "closed" };
            releaseSlotLease(slot);
            return noOp2;
          }
          slot.subscription = { phase: "subscribing" };
          try {
            const unsub = await subscribe(relay, rootTopic, selfTopic, handleMessage(i3), (n4) => selfIdP.then((sid) => getOffers(n4, (peer, offerId) => encryptOffer(peer, sid, offerId))), strategyContext);
            const isClosedAfterAwait = (s3) => s3.subscription.phase === "closed";
            if (isRoomInactive() || isClosedAfterAwait(slot)) {
              unsub();
              slot.subscription = { phase: "closed" };
              releaseSlotLease(slot);
              return noOp2;
            }
            slot.subscription = {
              phase: "subscribed",
              unsub
            };
            if (relayHealthState === "unconfirmed") relayHealthState = "healthy";
            return unsub;
          } catch (err) {
            slot.subscription = { phase: "boot-failed" };
            releaseSlotLease(slot);
            maybeReportAllBootFailed(err);
            return noOp2;
          }
        });
        if (!isPassive) all([rootTopicP, selfTopicP]).then(([rootTopic, selfTopic]) => {
          if (isRoomInactive()) return;
          const isSlotActive = (slot, gen) => !isRoomInactive() && slot.announce.phase === "active" && slot.gen === gen;
          const queueAnnounce = async (relay, slot, i3, gen) => {
            if (!isSlotActive(slot, gen)) return;
            let announceResult = void 0;
            const isInitial = slot.initial === "pending";
            try {
              announceResult = await announce(relay, rootTopic, selfTopic, strategyContext);
              slot.errors = 0;
              if (isInitial) slot.initial = "succeeded";
            } catch (error) {
              if (isRoomInactive() || slot.announce.phase === "closed") return;
              if (slot.errors === 0 && effectiveConfig.relayConfig?.warnOnRelayFailure !== false) warn(`announce failed - ${toErrorMessage(error, "")}`);
              slot.errors += 1;
              if (isInitial) {
                slot.initial = "failed";
                const anyInitialSucceeded = relaySlots.some((s3) => s3.initial === "succeeded");
                const allSettledOrBootFailed = totalRelays > 0 && relaySlots.every((s3) => s3.subscription.phase === "boot-failed" || s3.announce.phase !== "waiting" && s3.initial !== "pending");
                if (!anyInitialSucceeded && allSettledOrBootFailed) reportAllRelaysFailed(error);
              }
            }
            if (!isSlotActive(slot, gen)) return;
            if (typeof announceResult === "number") {
              announceIntervals[i3] = announceResult;
              slot.intervalMs = announceResult;
            } else if (typeof announceResult === "object" && announceResult !== null) {
              if ("stopAnnouncing" in announceResult) {
                slot.announce = { phase: "closed" };
                return;
              }
              slot.intervalMs = announceResult.nextAnnounceMs;
              disconnectReannounceEnabled ||= announceResult.reannounceOnDisconnect === true;
            }
            const attempt = slot.attempts++;
            const warmupDelay = announceWarmupIntervalsMs[attempt] ?? (attempt === 3 && typeof announceResult === "object" ? announceIntervalMs : void 0);
            const delayMs = typeof warmupDelay === "number" ? Math.min(slot.intervalMs, warmupDelay) : slot.intervalMs;
            const timer3 = setTimeout(() => {
              if (slot.announce.phase === "active" && slot.announce.timer === timer3) slot.announce.timer = null;
              queueAnnounce(relay, slot, i3, gen);
            }, delayMs);
            unrefTimer(timer3);
            if (slot.announce.phase === "active") slot.announce.timer = timer3;
            else clearTimeout(timer3);
          };
          requeueAnnounce = () => {
            cancelAllAnnounceTimers(relaySlots);
            relaySlots.forEach((slot, i3) => {
              if (slot.subscription.phase !== "subscribed" || slot.announce.phase === "closed") return;
              const nextGen = ++slot.gen;
              slot.attempts = 0;
              slot.announce = {
                phase: "active",
                timer: null
              };
              slot.relayP.then((relay) => {
                if (relay && isSlotActive(slot, nextGen)) queueAnnounce(relay, slot, i3, nextGen);
              }, noOp2);
            });
          };
          unsubFns.forEach((didSub, i3) => {
            const slot = relaySlots[i3];
            if (!slot) return;
            didSub.then((cleanup) => {
              if (isRoomInactive() || cleanup === noOp2 || slot.announce.phase !== "waiting") return;
              const { gen } = slot;
              slot.announce = {
                phase: "active",
                timer: null
              };
              slot.relayP.then((relay) => {
                if (relay && isSlotActive(slot, gen)) queueAnnounce(relay, slot, i3, gen);
              }, noOp2);
            }, noOp2);
          });
        }, noOp2);
        bridge.setOnScaleTargetsChanged((targetIds) => {
          if (!isRoomInactive() && !isPassive) for (const targetId of targetIds) dialPeer(targetId);
        });
        getOrCreateAppMap(roomRegistry, appId).set(roomId, {
          phase: "occupied",
          room: joinedRoom
        });
        return joinedRoom;
      } catch (err) {
        roomState = {
          phase: "left",
          relaysStopped: false
        };
        stopRelays();
        joinedRoom.leave().catch(noOp2);
        throw err;
      }
    });
  };

  // app/node_modules/@trystero-p2p/core/dist/topic-strategy.mjs
  var defaultSteadyAnnounceIntervalMs = 6e4;
  var makeTopicContext = (context, kind2, rootTopic, selfTopic) => ({
    kind: kind2,
    appId: context.appId,
    roomId: context.roomId,
    rootTopic,
    selfTopic,
    peerId: context.peerId
  });
  var topic_strategy_default = ({ defaultConfig, steadyAnnounceIntervalMs: steadyAnnounceIntervalMs2 = defaultSteadyAnnounceIntervalMs, reannounceOnDisconnect = true, init, subscribeTopic, publishTopic }) => strategy_default({
    ...defaultConfig === void 0 ? {} : { defaultConfig },
    init,
    subscribe: async (relay, rootTopic, selfTopic, onMessage, _getOffers, context) => {
      let closed = false;
      const signalPeer = (peerTopic, signal) => {
        if (closed) return;
        try {
          Promise.resolve(publishTopic(relay, peerTopic, signal, makeTopicContext(context, "signal", rootTopic, selfTopic))).catch(noOp2);
        } catch {
        }
      };
      const forwardMessage = (topic, msg) => {
        if (!closed) return onMessage(topic, msg, signalPeer);
      };
      const selfCleanup = await subscribeTopic(relay, selfTopic, forwardMessage, makeTopicContext(context, "self", rootTopic, selfTopic));
      let rootCleanup;
      try {
        rootCleanup = await subscribeTopic(relay, rootTopic, forwardMessage, makeTopicContext(context, "root", rootTopic, selfTopic));
      } catch (err) {
        closed = true;
        selfCleanup();
        throw err;
      }
      return () => {
        if (closed) return;
        closed = true;
        selfCleanup();
        rootCleanup();
      };
    },
    announce: async (relay, rootTopic, selfTopic, context) => {
      const result = await publishTopic(relay, rootTopic, { peerId: context.peerId }, makeTopicContext(context, "announce", rootTopic, selfTopic));
      if (typeof result === "number") return result;
      if (typeof result === "object" && result !== null) {
        if ("stopAnnouncing" in result) return result;
        return {
          nextAnnounceMs: result.nextAnnounceMs ?? steadyAnnounceIntervalMs2,
          reannounceOnDisconnect: result.reannounceOnDisconnect ?? reannounceOnDisconnect
        };
      }
      return {
        nextAnnounceMs: steadyAnnounceIntervalMs2,
        reannounceOnDisconnect
      };
    }
  });

  // app/node_modules/@noble/secp256k1/index.js
  var freeze = Object.freeze;
  var P3 = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
  var N2 = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
  var Gx = 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n;
  var Gy = 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n;
  var secp256k1_CURVE = freeze({
    p: P3,
    n: N2,
    h: 1n,
    a: 0n,
    b: 7n,
    Gx,
    Gy
  });
  var L2 = 32;
  var isBytes = (a4) => {
    return a4 instanceof Uint8Array || ArrayBuffer.isView(a4) && a4.constructor.name === "Uint8Array" && a4.BYTES_PER_ELEMENT === 1;
  };
  var abytes = (value, length, title = "") => {
    if (isBytes(value) && (length === void 0 || value.length === length))
      return value;
    const bytes = isBytes(value);
    const ofLen = length !== void 0 ? ` of length ${length}` : "";
    const got3 = bytes ? `length=${value.length}` : `type=${typeof value}`;
    const message = (title ? `"${title}" ` : "") + "expected Uint8Array" + ofLen + ", got " + got3;
    if (!bytes)
      throw new TypeError(message);
    throw new RangeError(message);
  };
  var abool = (value, title) => {
    if (typeof value !== "boolean")
      throw new TypeError(`"${title}" expected boolean, got type=${typeof value}`);
    return value;
  };
  var cloneBytes = (value) => Uint8Array.from(value);
  var snapshotBytes = (value, title, length) => cloneBytes(abytes(value, length, title));
  var padh = (n4, pad) => n4.toString(16).padStart(pad, "0");
  var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_3, i3) => padh(i3, 2));
  var bytesToHex = (bytes) => {
    const batch = [];
    let hex3 = "";
    for (const byte of abytes(bytes)) {
      batch.push(hexes[byte]);
      if (batch.length === 4096) {
        hex3 += batch.join("");
        batch.length = 0;
      }
    }
    return hex3 + batch.join("");
  };
  var hexToBytes = (hex3) => {
    const e3 = "hex invalid";
    if (typeof hex3 !== "string")
      throw new TypeError(e3);
    if (hex3.length % 2 || !/^[\da-f]*$/i.test(hex3))
      throw new RangeError(e3);
    const array = new Uint8Array(hex3.length / 2);
    for (let ai = 0, hi = 0; ai < array.length; ai++, hi += 2) {
      const n1 = hex3.charCodeAt(hi);
      const n22 = hex3.charCodeAt(hi + 1);
      array[ai] = ((n1 & 15) + (n1 >> 6) * 9) * 16 + (n22 & 15) + (n22 >> 6) * 9;
    }
    return array;
  };
  var subtle = () => {
    const s3 = globalThis?.crypto?.subtle;
    if (s3)
      return s3;
    throw new Error("crypto.subtle must be defined, consider polyfill");
  };
  var concatBytes = (...arrays) => {
    let sum = 0;
    for (const a4 of arrays)
      sum += abytes(a4).length;
    const res = new Uint8Array(sum);
    let pad = 0;
    for (const a4 of arrays) {
      res.set(a4, pad);
      pad += a4.length;
    }
    return res;
  };
  var randomBytes = (len = L2) => {
    if (typeof len !== "number")
      throw new TypeError('"len" expected number, got ' + typeof len);
    if (!Number.isSafeInteger(len) || len < 0)
      throw new RangeError('"len" expected non-negative safe integer, got ' + len);
    const c3 = globalThis?.crypto;
    if (typeof c3?.getRandomValues !== "function")
      throw new Error("crypto.getRandomValues must be defined, consider polyfill");
    return c3.getRandomValues(new Uint8Array(len));
  };
  var big = BigInt;
  var arange = (n4, min2, max, msg = "bad number: out of range") => {
    if (typeof n4 !== "bigint")
      throw new TypeError("bad number: expected bigint, got " + typeof n4);
    if (min2 <= n4 && n4 < max)
      return n4;
    throw new RangeError(msg);
  };
  var M = (a4, b = P3) => (a4 %= b) >= 0n ? a4 : b + a4;
  var modN = (a4) => M(a4, N2);
  var invert = (number, modulo) => {
    if (number === 0n)
      throw new Error("invert: expected non-zero number");
    if (modulo <= 1n)
      throw new Error("invert: expected modulus > 1, got " + modulo);
    let a4 = M(number, modulo);
    let b = modulo;
    let x3 = 0n, u3 = 1n;
    while (a4 !== 0n) {
      const q = b / a4;
      const r3 = b - a4 * q;
      const m3 = x3 - u3 * q;
      b = a4, a4 = r3, x3 = u3, u3 = m3;
    }
    const gcd = b;
    if (gcd !== 1n)
      throw new Error("invert: does not exist");
    return M(x3, modulo);
  };
  var _hash = (name2) => {
    const fn = hashes[name2];
    if (typeof fn !== "function")
      throw new Error("hashes." + name2 + " not set");
    return fn;
  };
  var callHash = (name2, a4, b) => abytes(_hash(name2)(a4, b), L2, "digest");
  var callHashAsync = async (name2, a4, b) => abytes(await _hash(name2)(a4, b), L2, "digest");
  var apoint = (p3) => {
    if (p3 instanceof Point)
      return p3;
    throw new TypeError("Point expected");
  };
  var E_BADPOINT = "bad point: not on curve";
  var koblitz = (x3) => M(M(x3 * x3) * x3 + 7n);
  var FpIsValid = (n4) => arange(n4, 0n, P3);
  var FpIsValidNot0 = (n4) => arange(n4, 1n, P3);
  var FnIsValidNot0 = (n4) => arange(n4, 1n, N2);
  var isEven = (y3) => !(y3 & 1n);
  var getPrefix = (y3) => Uint8Array.of(isEven(y3) ? 2 : 3);
  var lift_x = (x3) => {
    const c3 = koblitz(FpIsValidNot0(x3));
    let r3 = 1n;
    for (let num = c3, e3 = (P3 + 1n) / 4n; e3 > 0n; e3 >>= 1n) {
      if (e3 & 1n)
        r3 = r3 * num % P3;
      num = num * num % P3;
    }
    if (M(r3 * r3) !== c3)
      throw new Error("sqrt invalid");
    return new Point(x3, isEven(r3) ? r3 : M(-r3), 1n);
  };
  var Point = class _Point {
    static BASE;
    static ZERO;
    X;
    Y;
    Z;
    constructor(X, Y, Z) {
      this.X = FpIsValid(X);
      this.Y = FpIsValidNot0(Y);
      this.Z = FpIsValid(Z);
      freeze(this);
    }
    /** Returns the shared curve metadata object by reference.
     * It is readonly only at type level, and mutating it won't retarget arithmetic,
     * which already uses module-load snapshots. */
    static CURVE() {
      return secp256k1_CURVE;
    }
    /** Create 3d xyz point from 2d xy. (0, 0) => (0, 1, 0), not (0, 0, 1) */
    static fromAffine(ap) {
      const { x: x3, y: y3 } = ap;
      return x3 === 0n && y3 === 0n ? I2 : new _Point(x3, y3, 1n);
    }
    /** Convert Uint8Array or hex string to Point. */
    static fromBytes(bytes) {
      abytes(bytes);
      const length = bytes.length;
      const head = bytes[0];
      const x3 = sliceBytesNumBE(bytes, 1, 33);
      try {
        if (length === 33 && (head === 2 || head === 3)) {
          const p3 = lift_x(x3);
          return head === 3 ? p3.negate() : p3;
        }
        if (length === 65 && head === 4)
          return new _Point(x3, sliceBytesNumBE(bytes, 33, 65), 1n).assertValidity();
      } catch (error) {
        throw new Error(E_BADPOINT);
      }
      throw new Error(E_BADPOINT);
    }
    static fromHex(hex3) {
      return _Point.fromBytes(hexToBytes(hex3));
    }
    get x() {
      return this.toAffine().x;
    }
    get y() {
      return this.toAffine().y;
    }
    /** Equality check: compare points P&Q. */
    equals(other) {
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = apoint(other);
      return M(X1 * Z2) === M(X2 * Z1) && M(Y1 * Z2) === M(Y2 * Z1);
    }
    is0() {
      return this.Z === 0n;
    }
    /** Flip point over y coordinate. */
    negate() {
      return new _Point(this.X, M(-this.Y), this.Z);
    }
    /** Point doubling: P+P, complete formula. */
    double() {
      return this.add(this);
    }
    /**
     * Point addition: P+Q, complete, exception-free formula
     * (Renes-Costello-Batina, algo 1 of [2015/1060](https://eprint.iacr.org/2015/1060)).
     * Cost: `12M + 0S + 3*a + 3*b3 + 23add`.
     */
    // prettier-ignore
    add(other) {
      const { X: X1, Y: Y1, Z: Z1 } = this;
      const { X: X2, Y: Y2, Z: Z2 } = apoint(other);
      const a4 = 0n;
      const b = 7n;
      let X3 = 0n, Y3 = 0n, Z3 = 0n;
      const b3 = M(b * 3n);
      let t0 = M(X1 * X2), t1 = M(Y1 * Y2), t22 = M(Z1 * Z2), t3 = M(X1 + Y1);
      let t4 = M(X2 + Y2);
      t3 = M(t3 * t4);
      t4 = M(t0 + t1);
      t3 = M(t3 - t4);
      t4 = M(X1 + Z1);
      let t5 = M(X2 + Z2);
      t4 = M(t4 * t5);
      t5 = M(t0 + t22);
      t4 = M(t4 - t5);
      t5 = M(Y1 + Z1);
      X3 = M(Y2 + Z2);
      t5 = M(t5 * X3);
      X3 = M(t1 + t22);
      t5 = M(t5 - X3);
      Z3 = M(a4 * t4);
      X3 = M(b3 * t22);
      Z3 = M(X3 + Z3);
      X3 = M(t1 - Z3);
      Z3 = M(t1 + Z3);
      Y3 = M(X3 * Z3);
      t1 = M(t0 + t0);
      t1 = M(t1 + t0);
      t22 = M(a4 * t22);
      t4 = M(b3 * t4);
      t1 = M(t1 + t22);
      t22 = M(t0 - t22);
      t22 = M(a4 * t22);
      t4 = M(t4 + t22);
      t0 = M(t1 * t4);
      Y3 = M(Y3 + t0);
      t0 = M(t5 * t4);
      X3 = M(t3 * X3);
      X3 = M(X3 - t0);
      t0 = M(t3 * t1);
      Z3 = M(t5 * Z3);
      Z3 = M(Z3 + t0);
      return new _Point(X3, Y3, Z3);
    }
    subtract(other) {
      return this.add(apoint(other).negate());
    }
    /**
     * Point-by-scalar multiplication. Scalar must be in range 1 <= n < CURVE.n.
     * Uses {@link wNAF} for base point.
     * Uses fake point to mitigate leakage shape in JS, not as a hard constant-time guarantee.
     * @param n scalar by which point is multiplied
     * @param safe safe mode guards against timing attacks; unsafe mode is faster
     */
    multiply(n4, safe = true) {
      abool(safe, "safe");
      if (!safe && n4 === 0n)
        return I2;
      FnIsValidNot0(n4);
      if (n4 === 1n)
        return this;
      if (this.equals(G2))
        return wNAF(n4).p;
      let p3 = I2;
      let f4 = I2;
      let d3 = this;
      for (let i3 = 0; safe ? i3 < 256 : n4 > 0n; i3++) {
        if (n4 & 1n)
          p3 = p3.add(d3);
        else if (safe)
          f4 = f4.add(d3);
        d3 = d3.double();
        n4 >>= 1n;
      }
      return p3;
    }
    multiplyUnsafe(scalar) {
      return this.multiply(scalar, false);
    }
    /** Convert point to 2d xy affine point. (X, Y, Z) ∋ (x=X/Z, y=Y/Z) */
    toAffine() {
      const { X: x3, Y: y3, Z: z3 } = this;
      if (z3 === 0n)
        return { x: 0n, y: 0n };
      if (z3 === 1n)
        return { x: x3, y: y3 };
      const iz = invert(z3, P3);
      if (M(z3 * iz) !== 1n)
        throw new Error("inverse invalid");
      return { x: M(x3 * iz), y: M(y3 * iz) };
    }
    /** Checks if the point is valid and on-curve. */
    assertValidity() {
      if (this.is0())
        throw new RangeError("bad point: ZERO");
      const { x: x3, y: y3 } = this.toAffine();
      FpIsValidNot0(x3);
      FpIsValidNot0(y3);
      if (M(y3 * y3) !== koblitz(x3))
        throw new RangeError(E_BADPOINT);
      return this;
    }
    /** Converts point to 33/65-byte Uint8Array. */
    toBytes(isCompressed = true) {
      abool(isCompressed, "isCompressed");
      const { x: x3, y: y3 } = this.assertValidity().toAffine();
      const x32b = numTo32b(x3);
      if (isCompressed)
        return concatBytes(getPrefix(y3), x32b);
      return concatBytes(Uint8Array.of(4), x32b, numTo32b(y3));
    }
    toHex(isCompressed) {
      return bytesToHex(this.toBytes(isCompressed));
    }
  };
  var G2 = new Point(Gx, Gy, 1n);
  var I2 = new Point(0n, 1n, 0n);
  Point.BASE = G2;
  Point.ZERO = I2;
  var doubleScalarMulUns = (R, u1, u22) => {
    return G2.multiply(u1, false).add(R.multiply(u22, false)).assertValidity();
  };
  var bytesToNumBE = (b) => big("0x" + (bytesToHex(b) || "0"));
  var sliceBytesNumBE = (b, from2, to) => bytesToNumBE(b.subarray(from2, to));
  var numTo32b = (num) => hexToBytes(padh(arange(num, 0n, 2n ** 256n), L2 * 2));
  var secretKeyToScalar = (secretKey) => {
    const num = bytesToNumBE(abytes(secretKey, L2, "secret key"));
    return arange(num, 1n, N2, "invalid secret key: outside of range");
  };
  var _sha = "SHA-256";
  var hashes = {
    hmacSha256Async: async (key2, message) => {
      abytes(key2, void 0, "key");
      const s3 = subtle();
      const m3 = snapshotBytes(message, "message");
      try {
        const algo2 = { name: "HMAC", hash: _sha, length: key2.length * 8 };
        const k2 = await s3.importKey("raw", key2, algo2, false, ["sign"]);
        return new Uint8Array(await s3.sign("HMAC", k2, m3));
      } finally {
        m3.fill(0);
      }
    },
    hmacSha256: void 0,
    sha256Async: async (msg) => new Uint8Array(await subtle().digest(_sha, abytes(msg, void 0, "message"))),
    sha256: void 0
  };
  var randomSecretKey = (seed) => {
    seed = seed === void 0 ? randomBytes(48) : seed;
    abytes(seed);
    if (seed.length < 48 || seed.length > 1024)
      throw new RangeError("expected 48-1024b");
    const num = M(bytesToNumBE(seed), N2 - 1n);
    return numTo32b(num + 1n);
  };
  var createKeygen = (getPublicKey) => (seed) => {
    const secretKey = randomSecretKey(seed);
    return { secretKey, publicKey: getPublicKey(secretKey) };
  };
  var getTag = (tag) => Uint8Array.from("BIP0340/" + tag, (c3) => c3.charCodeAt(0));
  var taggedHash = (tag, ...messages) => {
    const tagH = callHash("sha256", getTag(tag));
    return callHash("sha256", concatBytes(tagH, tagH, ...messages));
  };
  var taggedHashAsync = (tag, ...messages) => callHashAsync("sha256Async", getTag(tag)).then((tagH) => callHashAsync("sha256Async", concatBytes(tagH, tagH, ...messages)));
  var extpubSchnorr = (priv) => {
    const d_ = secretKeyToScalar(priv);
    const p3 = G2.multiply(d_);
    const { x: x3, y: y3 } = p3.assertValidity().toAffine();
    const d3 = isEven(y3) ? d_ : modN(-d_);
    const px = numTo32b(x3);
    return { d: d3, px };
  };
  var bytesModN = (bytes) => modN(bytesToNumBE(bytes));
  var challenge = (...args) => bytesModN(taggedHash("challenge", ...args));
  var challengeAsync = async (...args) => bytesModN(await taggedHashAsync("challenge", ...args));
  var pubSchnorr = (secretKey) => {
    return extpubSchnorr(secretKey).px;
  };
  var keygenSchnorr = /* @__PURE__ */ createKeygen(pubSchnorr);
  var prepSigSchnorr = (message, secretKey, auxRand) => {
    const m3 = snapshotBytes(message, "message");
    const { px, d: d3 } = extpubSchnorr(secretKey);
    return { m: m3, px, d: d3, a: snapshotBytes(auxRand, "auxRand", L2) };
  };
  var extractK = (rand) => {
    const k_ = bytesModN(rand);
    if (k_ === 0n)
      throw new Error("sign failed: k is zero");
    const { px, d: d3 } = extpubSchnorr(numTo32b(k_));
    return { rx: px, k: d3 };
  };
  var createSigSchnorr = (k2, px, e3, d3) => {
    return concatBytes(px, numTo32b(modN(k2 + e3 * d3)));
  };
  var E_INVSIG = "invalid signature produced";
  var signSchnorr = (message, secretKey, auxRand = randomBytes(L2)) => {
    const { m: m3, px, d: d3, a: a4 } = prepSigSchnorr(message, secretKey, auxRand);
    const t3 = numTo32b(d3 ^ bytesToNumBE(taggedHash("aux", a4)));
    const { rx, k: k2 } = extractK(taggedHash("nonce", t3, px, m3));
    const sig = createSigSchnorr(k2, rx, challenge(rx, px, m3), d3);
    if (!verifySchnorr(sig, m3, px))
      throw new Error(E_INVSIG);
    return sig;
  };
  var signSchnorrAsync = async (message, secretKey, auxRand = randomBytes(L2)) => {
    const { m: m3, px, d: d3, a: a4 } = prepSigSchnorr(message, secretKey, auxRand);
    const t3 = numTo32b(d3 ^ bytesToNumBE(await taggedHashAsync("aux", a4)));
    const { rx, k: k2 } = extractK(await taggedHashAsync("nonce", t3, px, m3));
    const sig = createSigSchnorr(k2, rx, await challengeAsync(rx, px, m3), d3);
    if (!await verifySchnorrAsync(sig, m3, px))
      throw new Error(E_INVSIG);
    return sig;
  };
  var callSyncAsyncFn = (res, later) => {
    return res instanceof Promise ? res.then(later) : later(res);
  };
  var _verifSchnorr = (signature, message, publicKey, challengeFn) => {
    const sig = abytes(signature, 64, "signature");
    const msg = abytes(message, void 0, "message");
    const pub = abytes(publicKey, L2, "publicKey");
    let P_;
    let r3;
    let s3;
    let chalInput;
    try {
      const x3 = bytesToNumBE(pub);
      P_ = lift_x(x3);
      r3 = FpIsValidNot0(sliceBytesNumBE(sig, 0, L2));
      s3 = FnIsValidNot0(sliceBytesNumBE(sig, L2, 64));
      chalInput = concatBytes(numTo32b(r3), pub, msg);
    } catch (error) {
      return false;
    }
    return callSyncAsyncFn(challengeFn(chalInput), (e3) => {
      try {
        const { x: x3, y: y3 } = doubleScalarMulUns(P_, s3, modN(-e3)).toAffine();
        if (!isEven(y3) || x3 !== r3)
          return false;
        return true;
      } catch (error) {
        return false;
      }
    });
  };
  var verifySchnorr = (s3, m3, p3) => _verifSchnorr(s3, m3, p3, challenge);
  var verifySchnorrAsync = async (s3, m3, p3) => _verifSchnorr(s3, m3, p3, challengeAsync);
  var schnorr = /* @__PURE__ */ freeze({
    keygen: keygenSchnorr,
    getPublicKey: pubSchnorr,
    sign: signSchnorr,
    verify: verifySchnorr,
    signAsync: signSchnorrAsync,
    verifyAsync: verifySchnorrAsync
  });
  var precompute = () => {
    const points = [];
    let p3 = G2;
    let b = p3;
    for (let w2 = 0; w2 < 33; w2++) {
      b = p3;
      points.push(b);
      for (let i3 = 1; i3 < 128; i3++) {
        b = b.add(p3);
        points.push(b);
      }
      p3 = b.double();
    }
    return points;
  };
  var Gpows = void 0;
  var ctneg = (cnd, p3) => {
    const n4 = p3.negate();
    return cnd ? n4 : p3;
  };
  var wNAF = (n4) => {
    const comp = Gpows || (Gpows = precompute());
    let p3 = I2;
    let f4 = G2;
    for (let w2 = 0; w2 < 33; w2++) {
      let wbits = Number(n4 & 255n);
      n4 >>= 8n;
      if (wbits > 128) {
        wbits -= 256;
        n4 += 1n;
      }
      const off = w2 * 128;
      const offP = off + Math.abs(wbits) - 1;
      const isOddW = w2 % 2 !== 0;
      const isNeg = wbits < 0;
      if (wbits === 0) {
        f4 = f4.add(ctneg(isOddW, comp[off]));
      } else {
        p3 = p3.add(ctneg(isNeg, comp[offP]));
      }
    }
    if (n4 !== 0n)
      throw new Error("invalid wnaf");
    return { p: p3, f: f4 };
  };

  // app/node_modules/@trystero-p2p/nostr/dist/protocol.mjs
  var eventMsgType = "EVENT";
  var subscribeClockSkewSeconds = 60;
  var nativeToHex = Uint8Array.prototype.toHex;
  var toHex = typeof nativeToHex === "function" ? (bytes) => nativeToHex.call(bytes) : (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  var now = () => Math.floor(Date.now() / 1e3);
  var subscribeSince = () => Math.max(0, now() - subscribeClockSkewSeconds);
  var createSigner = () => {
    const { secretKey, publicKey } = schnorr.keygen();
    return {
      secretKey,
      pubkey: toHex(publicKey)
    };
  };
  var topicToKind = (topic) => {
    let h3 = 2166136261;
    for (let i3 = 0; i3 < topic.length; i3++) h3 = Math.imul(h3 ^ topic.charCodeAt(i3), 16777619);
    return (h3 >>> 0) % 1e4 + 2e4;
  };
  var createEvent = async (topic, content, signer) => {
    const payload = {
      kind: topicToKind(topic),
      tags: [["x", topic]],
      created_at: now(),
      content,
      pubkey: signer.pubkey
    };
    const id = new Uint8Array(await crypto.subtle.digest("SHA-256", encodeBytes(toJson([
      0,
      payload.pubkey,
      payload.created_at,
      payload.kind,
      payload.tags,
      payload.content
    ]))));
    return toJson([eventMsgType, {
      ...payload,
      id: toHex(id),
      sig: toHex(await schnorr.signAsync(id, signer.secretKey))
    }]);
  };

  // app/node_modules/@trystero-p2p/nostr/dist/index.mjs
  var unreachable2 = (x3) => {
    throw mkErr(`unreachable: ${String(x3)}`);
  };
  var cancelTimer = (timer3) => {
    if (timer3 !== null) clearTimeout(timer3);
    return null;
  };
  var relayManager = /* @__PURE__ */ createRelayManager((client) => client.socket, (client) => {
    cleanupClientBatcher(client);
    client.close?.();
  });
  var defaultRedundancy = 5;
  var maxTopicsPerSubscription = 250;
  var steadyAnnounceIntervalMs = 6e4;
  var maxRelayBackoffMs = 9e5;
  var subscriptionRetryMs = 5333;
  var roomSigners = /* @__PURE__ */ new Map();
  var relayHealth = /* @__PURE__ */ new WeakMap();
  var announcementMessages = /* @__PURE__ */ createRelayScopedStore();
  var batchers = /* @__PURE__ */ new WeakMap();
  var getRoomKey = (rootTopic, selfTopic) => `${rootTopic}\0${selfTopic}`;
  var getRoomSigner = (key2) => {
    const entry = roomSigners.get(key2);
    if (!entry) return createSigner();
    return entry.signer ??= createSigner();
  };
  var getRelayHealth = (client) => {
    const state3 = relayHealth.get(client);
    if (!state3) return { phase: "healthy" };
    if (state3.phase === "cooldown" && Date.now() >= state3.untilMs) {
      const next = {
        phase: "probation",
        lastDelayMs: state3.delayMs
      };
      relayHealth.set(client, next);
      return next;
    }
    return state3;
  };
  var backoffRelay = (client) => {
    const current = getRelayHealth(client);
    switch (current.phase) {
      case "retired":
        return maxRelayBackoffMs;
      case "healthy": {
        const delayMs = steadyAnnounceIntervalMs;
        relayHealth.set(client, {
          phase: "cooldown",
          delayMs,
          untilMs: Date.now() + delayMs
        });
        return delayMs;
      }
      case "cooldown":
      case "probation": {
        const prevDelay = current.phase === "cooldown" ? current.delayMs : current.lastDelayMs;
        const delayMs = Math.min(Math.max(steadyAnnounceIntervalMs, prevDelay * 2), maxRelayBackoffMs);
        relayHealth.set(client, {
          phase: "cooldown",
          delayMs,
          untilMs: Date.now() + delayMs
        });
        return delayMs;
      }
      default:
        return unreachable2(current);
    }
  };
  var acknowledgeRelaySuccess = (client) => {
    if (getRelayHealth(client).phase === "probation") relayHealth.set(client, { phase: "healthy" });
  };
  var getRelayCooldownMs = (client) => {
    const current = getRelayHealth(client);
    return current.phase === "cooldown" ? Math.max(0, current.untilMs - Date.now()) : 0;
  };
  var nextAnnounce = (nextAnnounceMs) => ({ nextAnnounceMs });
  var stopAnnouncing = { stopAnnouncing: true };
  var retireRelay = (client) => {
    if (getRelayHealth(client).phase === "retired") return false;
    relayHealth.set(client, { phase: "retired" });
    relayManager.evict(client);
    cleanupClientBatcher(client);
    client.close?.();
    return true;
  };
  var resolveBatchFlush = (batcher) => {
    batcher.flushWaiters.forEach((resolve) => resolve());
    batcher.flushWaiters.clear();
  };
  var cleanupClientBatcher = (client) => {
    const batcher = batchers.get(client);
    if (!batcher) return;
    batcher.flushTimer = cancelTimer(batcher.flushTimer);
    batcher.retryTimer = cancelTimer(batcher.retryTimer);
    batcher.sync = { phase: "unsynced" };
    resolveBatchFlush(batcher);
    batchers.delete(client);
  };
  var batchAdd = (client, topic, handler) => {
    let batcher = batchers.get(client);
    if (!batcher) {
      batcher = {
        subIds: [],
        topics: /* @__PURE__ */ new Map(),
        flushTimer: null,
        flushWaiters: /* @__PURE__ */ new Set(),
        sync: { phase: "unsynced" },
        retryTimer: null,
        retryMs: subscriptionRetryMs
      };
      batchers.set(client, batcher);
    }
    let handlers = batcher.topics.get(topic);
    const isNewTopic = !handlers;
    if (!handlers) {
      handlers = /* @__PURE__ */ new Set();
      batcher.topics.set(topic, handlers);
    }
    handlers.add(handler);
    if (isNewTopic || batcher.sync.phase === "unsynced") scheduleBatchFlush(client, batcher);
  };
  var batchRemove = (client, topic, handler) => {
    const batcher = batchers.get(client);
    if (!batcher) return false;
    const handlers = batcher.topics.get(topic);
    if (!handlers || !handlers.delete(handler)) return false;
    if (handlers.size > 0) return true;
    batcher.topics.delete(topic);
    delete announcementMessages.forRelay(client)[topic];
    if (batcher.topics.size === 0) {
      batcher.subIds.forEach((subId) => client.send(toJson(["CLOSE", subId])));
      cleanupClientBatcher(client);
      return true;
    }
    scheduleBatchFlush(client, batcher);
    return true;
  };
  var scheduleBatchFlush = (client, batcher) => {
    if (batcher.flushTimer !== null) return;
    batcher.flushTimer = setTimeout(() => {
      batcher.flushTimer = null;
      try {
        flushBatch(client);
      } finally {
        resolveBatchFlush(batcher);
      }
    }, 0);
  };
  var waitForBatchFlush = (client) => {
    const batcher = batchers.get(client);
    if (!batcher || batcher.flushTimer === null) return Promise.resolve();
    return new Promise((resolve) => {
      batcher.flushWaiters.add(resolve);
    });
  };
  var flushBatch = (client) => {
    const batcher = batchers.get(client);
    if (!batcher || batcher.topics.size === 0) return;
    batcher.flushTimer = cancelTimer(batcher.flushTimer);
    batcher.retryTimer = cancelTimer(batcher.retryTimer);
    const topics = [...batcher.topics.keys()];
    const chunks = [];
    const since = subscribeSince();
    for (let i3 = 0; i3 < topics.length; i3 += maxTopicsPerSubscription) chunks.push(topics.slice(i3, i3 + maxTopicsPerSubscription));
    while (batcher.subIds.length > chunks.length) {
      const subId = batcher.subIds.pop();
      if (subId) client.send(toJson(["CLOSE", subId]));
    }
    const pendingSubIds = /* @__PURE__ */ new Set();
    const requestedAt = Date.now();
    chunks.forEach((chunk, i3) => {
      const subId = batcher.subIds[i3] ??= genId(64);
      pendingSubIds.add(subId);
      client.send(toJson([
        "REQ",
        subId,
        {
          kinds: [...new Set(chunk.map(topicToKind))],
          since,
          ["#x"]: chunk
        }
      ]));
    });
    batcher.sync = {
      phase: "awaiting-eose",
      pendingSubIds,
      requestedAt
    };
    resolveBatchFlush(batcher);
  };
  var resubscribeOnReconnect = (client) => {
    const batcher = batchers.get(client);
    if (batcher && batcher.topics.size > 0 && !client.isClosed) {
      if (getRelayCooldownMs(client) > 0) {
        retrySubscription(client, true);
        return;
      }
      flushBatch(client);
      replayAnnouncements(client);
    }
  };
  var replayAnnouncements = (client) => {
    Object.entries(announcementMessages.forRelay(client)).forEach(([topic, { payload, getSigner }]) => {
      publishMessage(client, topic, payload, true, getSigner);
    });
  };
  var getPublishBlockedResult = (client, isAnnouncement) => {
    const health3 = getRelayHealth(client);
    if (health3.phase === "retired" || client.isClosed) return isAnnouncement ? stopAnnouncing : void 0;
    const remaining = health3.phase === "cooldown" ? Math.max(0, health3.untilMs - Date.now()) : 0;
    if (remaining > 0 || client.socket?.readyState !== 1) return isAnnouncement ? nextAnnounce(Math.max(steadyAnnounceIntervalMs, remaining)) : void 0;
    return null;
  };
  var publishMessage = async (client, topic, payload, isAnnouncement, getSigner) => {
    const preBlocked = getPublishBlockedResult(client, isAnnouncement);
    if (preBlocked !== null) return preBlocked;
    const event2 = await createEvent(topic, isAnnouncement ? toJson({
      ...fromJson(payload),
      nonce: genId(8)
    }) : payload, getSigner());
    const postBlocked = getPublishBlockedResult(client, isAnnouncement);
    if (postBlocked !== null) return postBlocked;
    if (isAnnouncement && !batchers.get(client)?.topics.has(topic)) return nextAnnounce(steadyAnnounceIntervalMs);
    client.send(event2);
    return isAnnouncement ? nextAnnounce(steadyAnnounceIntervalMs) : void 0;
  };
  var retrySubscription = (client, rateLimited) => {
    const batcher = batchers.get(client);
    if (!batcher || batcher.topics.size === 0 || client.isClosed) return;
    if (batcher.retryTimer !== null && !rateLimited) return;
    const delay = rateLimited ? getRelayCooldownMs(client) : batcher.retryMs;
    batcher.retryMs = Math.min(batcher.retryMs * 2, steadyAnnounceIntervalMs);
    if (batcher.sync.phase === "synced") batcher.sync = { phase: "unsynced" };
    batcher.retryTimer = cancelTimer(batcher.retryTimer);
    batcher.retryTimer = setTimeout(() => {
      batcher.retryTimer = null;
      resubscribeOnReconnect(client);
    }, Math.max(delay, subscriptionRetryMs));
    unrefTimer(batcher.retryTimer);
  };
  var joinRoom = /* @__PURE__ */ topic_strategy_default({
    init: (config2) => getRelays(config2, defaultRelayUrls, defaultRedundancy, true).map((url) => {
      const client = relayManager.register(url, () => {
        const created = makeSocket(url, (data) => {
          const parsed = fromJson(data);
          if (!Array.isArray(parsed)) return;
          const [msgType, subId, payload, relayMsg] = parsed;
          if (msgType !== "EVENT") {
            if (msgType === "CLOSED" && !batchers.get(created)?.subIds.includes(subId)) return;
            const prefix = `${libName}: relay failure from ${created.url} - `;
            const rejectionReason = msgType === "CLOSED" && typeof payload === "string" ? payload : relayMsg;
            const didRejectEvent = msgType === "OK" && payload === false;
            const isRateLimited = (didRejectEvent || msgType === "CLOSED") && rejectionReason?.startsWith("rate-limited:");
            const isDuplicate = didRejectEvent && rejectionReason?.startsWith("duplicate:");
            const isTerminalRejection = rejectionReason && /^(blocked|restricted|auth-required|pow):/.test(rejectionReason);
            if (msgType === "OK" && payload === true) acknowledgeRelaySuccess(created);
            if ((didRejectEvent || msgType === "CLOSED") && isTerminalRejection && !retireRelay(created)) return;
            if (isRateLimited) backoffRelay(created);
            else if (msgType === "EOSE") {
              const batcher = batchers.get(created);
              if (batcher && batcher.sync.phase === "awaiting-eose" && batcher.sync.pendingSubIds.delete(subId) && batcher.sync.pendingSubIds.size === 0) {
                const { requestedAt } = batcher.sync;
                batcher.retryTimer = cancelTimer(batcher.retryTimer);
                batcher.retryMs = subscriptionRetryMs;
                batcher.sync = { phase: "synced" };
                if (Date.now() - requestedAt >= 1e3) replayAnnouncements(created);
              }
            }
            if (msgType === "CLOSED" && !isTerminalRejection) retrySubscription(created, Boolean(isRateLimited));
            if (!isDuplicate && config2.relayConfig?.warnOnRelayFailure !== false) {
              if (msgType === "NOTICE") console.warn(prefix + subId);
              else if (didRejectEvent || msgType === "CLOSED") console.warn(prefix + rejectionReason);
            }
            return;
          }
          if (payload && typeof payload === "object" && "content" in payload) {
            const batcher = batchers.get(created);
            if (batcher?.subIds.includes(subId) && payload.tags) {
              const topicTag = payload.tags.find((t3) => Array.isArray(t3) && t3[0] === "x");
              if (topicTag?.[1]) {
                const matchedTopic = topicTag[1];
                batcher.topics.get(matchedTopic)?.forEach((handler) => {
                  handler(matchedTopic, payload.content);
                });
              }
            }
          }
        }, () => resubscribeOnReconnect(created));
        return created;
      });
      return relayManager.lease(client, client.ready);
    }),
    subscribeTopic: (client, topic, onMessage, context) => {
      const key2 = getRoomKey(context.rootTopic, context.selfTopic);
      const existingSigner = roomSigners.get(key2);
      if (existingSigner) existingSigner.refs += 1;
      else roomSigners.set(key2, {
        refs: 1,
        signer: null
      });
      let released = false;
      const handler = (receivedTopic, data) => void onMessage(receivedTopic, data);
      batchAdd(client, topic, handler);
      const cleanup = () => {
        if (released) return;
        released = true;
        const entry = roomSigners.get(key2);
        if (entry) {
          if (entry.refs <= 1) roomSigners.delete(key2);
          else entry.refs -= 1;
        }
        batchRemove(client, topic, handler);
      };
      return context.kind === "root" ? waitForBatchFlush(client).then(() => cleanup) : cleanup;
    },
    publishTopic: (client, topic, msg, { kind: kind2, rootTopic, selfTopic }) => {
      const payload = typeof msg === "string" ? msg : toJson(msg);
      const key2 = getRoomKey(rootTopic, selfTopic);
      const getSigner = () => getRoomSigner(key2);
      if (kind2 === "announce" && batchers.get(client)?.topics.has(topic)) announcementMessages.forRelay(client)[topic] = {
        payload,
        getSigner
      };
      return publishMessage(client, topic, payload, kind2 === "announce", getSigner);
    }
  });
  var defaultRelayUrls = [
    "wss://bucket.coracle.social",
    "wss://fanfares.nostr1.com",
    "wss://no.str.cr",
    "wss://nostr-01.yakihonne.com",
    "wss://nostr-pub.wellorder.net",
    "wss://nostr.azzamo.net",
    "wss://nostr.chaima.info",
    "wss://nostr.data.haus",
    "wss://nostr.hifish.org",
    "wss://nostr.liberty.fans",
    "wss://nostr.overmind.lol",
    "wss://nostr.sathoarder.com",
    "wss://nostrelay.circum.space",
    "wss://relay.angor.io",
    "wss://relay.ditto.pub",
    "wss://relay.dwadziesciajeden.pl",
    "wss://relay.fundstr.me",
    "wss://relay.guggero.org",
    "wss://relay.masize.com",
    "wss://relay.minibolt.info",
    "wss://relay.mostro.network",
    "wss://relay.nostr.com",
    "wss://relay.nostr.net",
    "wss://relay.nostrhub.fr",
    "wss://relay.notoshi.win",
    "wss://relay.primal.net",
    "wss://relay.snort.social",
    "wss://relay.wavlake.com",
    "wss://soloco.nl",
    "wss://yabu.me"
  ];

  // app/src/ui/relay.js
  var STUN = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
  var now2 = { st: "wait", why: "", direct: false, off: false, since: Date.now(), again: 0 };
  var subs2 = /* @__PURE__ */ new Set();
  var tell = () => {
    for (const f4 of subs2) f4();
  };
  var ice = [];
  var key = "";
  var looked = 0;
  var busy = false;
  var turn = () => {
  };
  var inCall = false;
  var blind = false;
  var go;
  var ready = new Promise((r3) => {
    go = r3;
  });
  var open = () => now2.direct || now2.off;
  var config = () => open() ? { iceServers: STUN, iceTransportPolicy: "all" } : { iceServers: ice, iceTransportPolicy: "relay" };
  var name = (s3) => {
    const was = now2.st;
    now2.st = s3;
    if (was !== s3) {
      now2.since = Date.now();
      tell();
    }
  };
  async function answers(list) {
    const pc2 = new RTCPeerConnection({ iceServers: list, iceTransportPolicy: "relay" });
    try {
      pc2.createDataChannel("x");
      const got3 = new Promise((r3) => {
        pc2.onicecandidate = (e3) => {
          if (e3.candidate?.type === "relay") r3(true);
        };
        setTimeout(r3, 9e3, false);
      });
      await pc2.setLocalDescription();
      return await got3;
    } catch {
      return false;
    } finally {
      pc2.close();
    }
  }
  async function look(force) {
    if (busy || now2.off) return;
    busy = true;
    try {
      const r3 = await call("relay");
      inCall = r3.call;
      now2.why = r3.why;
      if (r3.off) {
        now2.off = true;
        name("ok");
        go();
        return;
      }
      const k2 = JSON.stringify(r3.ice), fresh = k2 !== key, bad = now2.st !== "ok";
      ice = r3.ice;
      key = k2;
      if (ice.length) go();
      if (!ice.length) {
        now2.again = 0;
        if (r3.why) {
          blind = true;
          name("nopass");
          go();
        }
        return;
      }
      if (!force && !fresh && Date.now() - looked < (bad ? 3e4 : 6e5)) {
        if (now2.st === "ok") back();
        return;
      }
      const ok = await answers(ice);
      looked = Date.now();
      if (!ok) {
        now2.again = 0;
        if (navigator.onLine && (bad || now2.missed)) {
          blind = true;
          name("down");
        }
        now2.missed = true;
        return;
      }
      now2.missed = false;
      now2.again++;
      name("ok");
      if (blind && !open()) turn(false);
      blind = false;
      back();
    } catch (e3) {
      console.warn("relay", e3.message);
    } finally {
      busy = false;
    }
  }
  function back() {
    if (now2.direct && !inCall && now2.again >= 2) {
      now2.direct = false;
      tell();
      turn(true);
    } else if (now2.direct && now2.again < 2) looked = 0;
  }
  async function start(rejoin2) {
    turn = rejoin2;
    setTimeout(() => {
      blind ||= !ice.length && !open();
      go();
    }, 15e3);
    for (let i3 = 0; i3 < 30 && now2.st === "wait" && !ice.length; i3++) {
      await look(true);
      if (now2.st === "wait") await new Promise((r3) => setTimeout(r3, 500));
    }
    setInterval(look, 5e3);
    addEventListener("online", () => {
      looked = 0;
    });
  }
  window.relay = { now: now2, config, look };

  // app/src/ui/mailbox.js
  var hex = (b) => Array.from(b, (x3) => x3.toString(16).padStart(2, "0")).join("");
  var now3 = () => Math.floor(Date.now() / 1e3);
  var kindOf = (tag) => {
    let h3 = 2166136261;
    for (let i3 = 0; i3 < tag.length; i3++) h3 = Math.imul(h3 ^ tag.charCodeAt(i3), 16777619);
    return (h3 >>> 0) % 1e4 + 2e4;
  };
  var label = (tag) => "yapyard-box-" + tag;
  var tags2 = [];
  var got = null;
  var seen = /* @__PURE__ */ new Set();
  var SUB = "yb" + Math.random().toString(36).slice(2, 10);
  var urls = [];
  var socks = /* @__PURE__ */ new Map();
  function setup(appId) {
    urls = getRelays({ appId }, defaultRelayUrls, 5, true);
    for (const u3 of urls) open2(u3);
  }
  async function event(tag, content) {
    const { secretKey: key2, publicKey } = schnorr.keygen(), pubkey = hex(publicKey), x3 = label(tag);
    const p3 = { kind: kindOf(x3), tags: [["x", x3]], created_at: now3(), content, pubkey };
    const id = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([0, p3.pubkey, p3.created_at, p3.kind, p3.tags, p3.content]))));
    return JSON.stringify(["EVENT", { ...p3, id: hex(id), sig: hex(await schnorr.signAsync(id, key2)) }]);
  }
  function ask2(ws) {
    if (!tags2.length || ws?.readyState !== 1) return;
    const x3 = tags2.map(label);
    ws.send(JSON.stringify(["REQ", SUB, { kinds: [...new Set(x3.map(kindOf))], "#x": x3, since: now3() - 60 }]));
  }
  function open2(url, wait = 5e3) {
    let ws;
    try {
      ws = new WebSocket(url);
    } catch {
      return;
    }
    socks.set(url, ws);
    ws.onopen = () => {
      wait = 5e3;
      ask2(ws);
    };
    ws.onmessage = (e3) => {
      try {
        const m3 = JSON.parse(e3.data);
        if (m3[0] !== "EVENT" || m3[1] !== SUB || typeof m3[2]?.content !== "string") return;
        const ev = m3[2], tag = tags2.find((t3) => ev.tags?.some((x3) => x3[0] === "x" && x3[1] === label(t3)));
        if (!tag || seen.has(ev.id)) return;
        seen.add(ev.id);
        if (seen.size > 5e3) seen.clear();
        got?.(tag, ev.content);
      } catch {
      }
    };
    ws.onclose = () => {
      if (socks.get(url) === ws) setTimeout(() => open2(url, Math.min(wait * 2, 3e5)), wait);
    };
  }
  function listen(list, fn) {
    tags2 = list.filter((t3) => typeof t3 === "string");
    got = fn;
    for (const ws of socks.values()) ask2(ws);
  }
  async function post(tag, text2) {
    const m3 = await event(tag, text2);
    for (const ws of socks.values()) if (ws.readyState === 1) try {
      ws.send(m3);
    } catch {
    }
  }

  // app/src/ui/transport.js
  var wide = (on2) => {
    if (on2) localStorage.router = "1";
    return localStorage.router === "1";
  };
  var LITERAL = /^(\d+\.\d+\.\d+\.\d+|[0-9a-f:.]*:[0-9a-f:.]*)$/i;
  var hostOf = (line3) => String(line3).split(" ")[4] ?? "";
  var Pc = class extends RTCPeerConnection {
    /** The rule is set here, below everything else, so no other part can open a direct path by mistake. */
    constructor(o4) {
      super({ ...o4, ...config() });
      this.shut = !open();
      this.ports = /* @__PURE__ */ new Map();
      this.addEventListener("signalingstatechange", () => {
        if (this.signalingState === "stable") settled?.();
        this.widen();
      });
      this.addEventListener("icecandidate", ({ candidate: c3 }) => {
        if (c3?.protocol === "udp" && c3.type === "host" && c3.port > 1023 && this.ports.size < 6 && !this.ports.has(c3.port)) {
          this.ports.set(c3.port, { mid: c3.sdpMid, line: c3.sdpMLineIndex, ufrag: c3.usernameFragment, asked: false });
          this.widen();
        }
      });
    }
    /** A name instead of an address would make this PC look it up, and whoever owns the name could see that. */
    addIceCandidate(c3, ...r3) {
      return this.shut && c3?.candidate && !LITERAL.test(hostOf(c3.candidate)) ? Promise.resolve() : super.addIceCandidate(c3, ...r3);
    }
    setRemoteDescription(d3, ...r3) {
      return super.setRemoteDescription(this.shut && d3?.sdp ? { type: d3.type, sdp: d3.sdp.split("\r\n").filter((l3) => !l3.startsWith("a=candidate:") || LITERAL.test(hostOf(l3))).join("\r\n") } : d3, ...r3);
    }
    /** Offers the friend one more address: the port the router has opened. Only once a real person is at the other end. */
    widen() {
      if (this.shut || !this.remoteDescription || this.connectionState === "connected" || this.connectionState === "closed") return;
      if (!wide() && !this.late) {
        this.later ??= setTimeout(() => {
          this.late = true;
          this.widen();
        }, 4e3);
        return;
      }
      for (const [port, p3] of this.ports) if (!p3.asked) {
        p3.asked = true;
        host3.call("openPort", port).then((r3) => {
          if (!r3) return;
          if (this.connectionState === "closed") return host3.call("closePort", port);
          p3.open = true;
          wide(true);
          const c3 = { candidate: `candidate:${1e9 + port} 1 udp 1677000000 ${r3.ip} ${r3.port} typ srflx raddr 0.0.0.0 rport 0 generation 0 ufrag ${p3.ufrag}`, sdpMid: p3.mid, sdpMLineIndex: p3.line, usernameFragment: p3.ufrag };
          this.onicecandidate?.({ candidate: { ...c3, toJSON: () => c3 } });
        }).catch(() => {
        });
      }
    }
    close() {
      super.close();
      clearTimeout(this.later);
      for (const [port, p3] of this.ports) if (p3.open) {
        p3.open = false;
        host3.call("closePort", port).catch(() => {
        });
      }
    }
    addTrack(track, ...streams2) {
      const sender = super.addTrack(track, ...streams2);
      if (track.kind === "audio") try {
        const t3 = this.getTransceivers().find((x3) => x3.sender === sender), l3 = RTCRtpReceiver.getCapabilities("audio").codecs, red = l3.filter((c3) => c3.mimeType === "audio/red");
        t3.setCodecPreferences([...red, ...l3.filter((c3) => !red.includes(c3))]);
      } catch (e3) {
        console.warn("codec", e3.message);
      }
      else try {
        const t3 = this.getTransceivers().find((x3) => x3.sender === sender), l3 = RTCRtpReceiver.getCapabilities("video").codecs, first = ["video/AV1", "video/H264"].flatMap((m3) => l3.filter((c3) => c3.mimeType === m3));
        t3.setCodecPreferences([...first, ...l3.filter((c3) => !first.includes(c3))]);
        const p3 = sender.getParameters();
        if (p3.encodings?.[0]) {
          p3.encodings[0].active = false;
          sender.setParameters(p3).catch(() => {
          });
        }
      } catch (e3) {
        console.warn("codec", e3.message);
      }
      return sender;
    }
  };
  var codecs = (srv, peer) => (pcOf(srv, peer)?.remoteDescription?.sdp.match(/a=rtpmap:\d+ (red|opus)\S*|m=audio.*/g) ?? []).join(" | ");
  var APP = "ts-p2pchat-v1";
  setup(APP);
  var came = /* @__PURE__ */ new Map();
  function newest(srv, peer, kind2, stream, say4) {
    const k2 = srv + peer + " " + kind2, l3 = came.get(k2) ?? [];
    came.set(k2, l3);
    const tell7 = () => {
      if (came.get(k2) === l3) say4(l3.findLast((s3) => s3.getTracks().some((t3) => t3.readyState === "live")) ?? l3.at(-1));
    };
    if (!l3.includes(stream)) {
      l3.push(stream);
      if (l3.length > 8) l3.shift();
      for (const e3 of ["removetrack", "addtrack"]) stream.addEventListener(e3, tell7);
    }
    tell7();
  }
  var shutOut = /* @__PURE__ */ new Map();
  var WALL = 15e4;
  var walled = (srv) => [...shutOut.get(srv)?.values() ?? []].filter((t3) => Date.now() - t3 < WALL).length;
  var host3 = window.host;
  var rooms = /* @__PURE__ */ new Map();
  var jobs = /* @__PURE__ */ new Map();
  var me;
  var hex2 = async (text2) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text2)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  var queue = (srv, fn) => {
    const p3 = (jobs.get(srv) ?? Promise.resolve()).then(fn).catch((e3) => console.error("room", e3));
    jobs.set(srv, p3);
    return p3;
  };
  async function join({ srv, topic, pairs = [] }) {
    await ready;
    let r3 = rooms.get(srv);
    if (!r3) {
      r3 = { srv, subs: /* @__PURE__ */ new Map(), asked: /* @__PURE__ */ new Set(), want: null };
      rooms.set(srv, r3);
      const subOf = (peer) => [...r3.subs.values()].find((x3) => x3.room?.getPeers()[peer]);
      const via = (n4) => ({ send: (m3, o4 = {}) => {
        const x3 = subOf(o4.target);
        return x3 ? x3[n4].send(m3, o4) : Promise.resolve();
      } });
      r3.room = {
        // The same device can be in two places (the shared one and a private one): the first place it is in counts everywhere,
        // for sending (subOf) and for the connection (pcOf), so the quality of a stream is set on the line that carries it.
        getPeers: () => {
          const o4 = {};
          for (const x3 of r3.subs.values()) if (x3.room) for (const [id, p3] of Object.entries(x3.room.getPeers())) o4[id] ??= p3;
          return o4;
        },
        addStream: (st, o4) => subOf(o4.target)?.room.addStream(st, o4) ?? Promise.reject(new Error("no line")),
        removeStream: (st, o4) => subOf(o4.target)?.room.removeStream(st, o4),
        replaceTrack: (a4, b, o4) => subOf(o4.target)?.room.replaceTrack(a4, b, o4),
        ping: (peer) => subOf(peer).room.ping(peer)
      };
      for (const n4 of ["look", "word", "tune", "action", "file"]) r3[n4] = via(n4);
    }
    r3.want = { topic: topic ?? null, pairs: [...new Set(pairs)] };
    const want = new Set([r3.want.topic, ...r3.want.pairs].filter(Boolean));
    for (const [t3, x3] of r3.subs) if (!want.has(t3)) {
      r3.subs.delete(t3);
      for (const p3 of Object.keys(x3.room.getPeers())) if (!r3.room.getPeers()[p3]) gone(srv, p3);
      await x3.room.leave();
    }
    for (const t3 of want) if (!r3.subs.has(t3)) await sub(r3, t3);
  }
  async function sub(r3, topic) {
    const srv = r3.srv, identity = { userId: me.uid, signPubJwk: me.jwk, sign: async (payload) => new Uint8Array(await host3.sign(payload)) };
    const room4 = joinRoom({ appId: APP, password: await hex2("password|" + topic), identity, rtcPolyfill: Pc, rtcConfig: { get iceServers() {
      return config().iceServers;
    } }, relayConfig: { warnOnRelayFailure: false } }, await hex2("room|" + topic));
    const look3 = room4.makeAction("w"), word = room4.makeAction("s"), tune2 = room4.makeAction("sd"), action = room4.makeAction("m"), file = room4.makeAction("f"), asked = r3.asked, x3 = { room: room4, look: look3, word, tune: tune2, action, file };
    if (rooms.get(srv) !== r3 || !r3.want || ![r3.want.topic, ...r3.want.pairs].includes(topic)) return void room4.leave();
    r3.subs.set(topic, x3);
    const others3 = (peer) => [...r3.subs.values()].some((y3) => y3 !== x3 && y3.room.getPeers()[peer]);
    action.onMessage((m3, { peerId }) => {
      if (m3?.k === "fx") asked.delete(peerId + m3.r);
      host3.net({ k: "msg", srv, peer: peerId, m: m3 });
    });
    look3.onMessage((m3, { peerId }) => asking?.(srv, peerId, m3 && typeof m3 === "object" ? m3 : {}));
    word.onMessage((m3, { peerId }) => ring?.(srv, peerId, m3));
    tune2.onReceive(({ peerId, metadata, byteLength }) => byteLength <= 4e5 && typeof metadata?.id === "string" && !!wants?.(peerId, metadata.id));
    tune2.onMessage((d3, { peerId, metadata }) => ring?.(srv, peerId, metadata.id, d3 instanceof Uint8Array ? d3 : new Uint8Array(d3)));
    file.onReceive(({ peerId, metadata, byteLength }) => byteLength <= 1 << 20 && asked.has(peerId + metadata?.r));
    file.onMessage((data, { peerId, metadata }) => {
      if (asked.delete(peerId + metadata?.r) && data?.byteLength != null) host3.net({ k: "data", srv, peer: peerId, r: metadata.r, data: data instanceof Uint8Array ? data : new Uint8Array(data) });
    });
    room4.onError((e3) => {
      console.warn("connection", e3.code, e3.message);
      if (e3.code === "peer-connect-failed") {
        if (!shutOut.has(srv)) shutOut.set(srv, /* @__PURE__ */ new Map());
        shutOut.get(srv).set(e3.peerId, Date.now());
      }
    });
    room4.onPeerStream((stream, { peerId, metadata }) => {
      const t3 = metadata?.t;
      if (t3 === "voice") newest(srv, peerId, t3, stream, (s3) => heard?.(srv, peerId, s3));
      else if (t3 === "pass") {
        if (typeof metadata.of === "string") newest(srv, peerId, "pass " + metadata.of, stream, (s3) => carried?.(srv, peerId, metadata.of, s3));
      } else if (t3 === "passv") {
        if (typeof metadata.of === "string" && (metadata.kind === "screen" || metadata.kind === "cam")) newest(srv, peerId, "passv " + metadata.kind + " " + metadata.of, stream, (s3) => shown?.(srv, peerId, metadata.kind, metadata.of, s3));
      } else if (Object.hasOwn(seen2, t3 ?? "")) newest(srv, peerId, t3, stream, (s3) => seen2[t3](srv, peerId, s3));
    });
    room4.onPeerLeave(({ peerId }) => {
      if (!others3(peerId)) gone(srv, peerId);
    });
    room4.onPeerJoin(({ peerId, userId }) => {
      shutOut.get(srv)?.delete(peerId);
      if (!others3(peerId)) host3.net({ k: "join", srv, peer: peerId, uid: userId });
    });
  }
  function gone(srv, peerId) {
    for (const k2 of came.keys()) if (k2.startsWith(srv + peerId + " ")) came.delete(k2);
    for (const l3 of [sends, ...Object.values(shows)]) l3.delete(srv + peerId);
    for (const l3 of [passes, pictures]) for (const [k2, x3] of l3) if (x3.srv === srv && x3.peer === peerId) l3.delete(k2);
    shown?.(srv, peerId, null, null, null);
    heard?.(srv, peerId, null);
    carried?.(srv, peerId, null, null);
    for (const f4 of Object.values(seen2)) f4(srv, peerId, null);
    asking?.(srv, peerId, null);
    host3.net({ k: "leave", srv, peer: peerId });
  }
  async function leave(srv) {
    const r3 = rooms.get(srv);
    if (!r3) return;
    const peers = Object.keys(r3.room.getPeers());
    rooms.delete(srv);
    shutOut.delete(srv);
    r3.want = null;
    for (const p3 of peers) host3.net({ k: "leave", srv, peer: p3 });
    await Promise.all([...r3.subs.values()].map((x3) => x3.room.leave()));
  }
  var rejoin = (all2) => {
    for (const [srv, r3] of [...rooms]) if (all2 || !Object.keys(r3.room.getPeers()).length) queue(srv, async () => {
      if (!rooms.has(srv) || !r3.want) return;
      const w2 = r3.want;
      await leave(srv);
      await join({ srv, ...w2 });
    });
  };
  function startNet(info) {
    me = info;
    host3.onNet((o4) => {
      if (o4.k === "join") queue(o4.srv, () => join(o4));
      else if (o4.k === "leave") queue(o4.srv, () => leave(o4.srv));
      else if (o4.k === "send") {
        const r3 = rooms.get(o4.srv);
        if (o4.m.k === "fq") r3?.asked.add(o4.peer + o4.m.r);
        r3?.action.send(o4.m, { target: o4.peer }).catch(() => {
        });
      } else if (o4.k === "far") fromFar(o4.srv, o4.peer, o4.m);
      else if (o4.k === "post") post(o4.tag, o4.data).catch((e3) => console.warn("mailbox", e3.message));
      else if (o4.k === "listen") listen(o4.tags, (tag, data) => host3.net({ k: "box", tag, data }));
      else if (o4.k === "data") Promise.resolve(rooms.get(o4.srv)?.file.send(o4.data, { target: o4.peer, metadata: { r: o4.r } })).catch(() => {
      }).finally(() => host3.net({ k: "sent", id: o4.id }));
    });
  }
  var heard = null;
  var carried = null;
  var shown = null;
  var passes = /* @__PURE__ */ new Map();
  var pictures = /* @__PURE__ */ new Map();
  var sends = /* @__PURE__ */ new Map();
  var onVoice = (fn) => {
    heard = fn;
  };
  var onPassed = (fn) => {
    carried = fn;
  };
  var onShown = (fn) => {
    shown = fn;
  };
  function passTo(srv, list, rate) {
    hand(passes, srv, list, (x3) => ({ t: "pass", of: x3.from }));
    pace(rooms.get(srv)?.room.getPeers() ?? {}, passes, rate);
  }
  var passPictures = (srv, list) => hand(pictures, srv, list, (x3) => ({ t: "passv", of: x3.from, kind: x3.kind }));
  function hand(l3, srv, list, meta) {
    const want = new Map(list.map((x3) => [srv + x3.to + " " + x3.from + " " + (x3.kind ?? ""), x3]));
    for (const [k2, p3] of l3) if (want.get(k2)?.stream !== p3.stream) {
      l3.delete(k2);
      try {
        rooms.get(p3.srv)?.room.removeStream(p3.stream, { target: p3.peer });
      } catch {
      }
    }
    const room4 = rooms.get(srv)?.room;
    if (!room4) return;
    const there3 = room4.getPeers();
    for (const [k2, x3] of want) if (there3[x3.to] && !l3.has(k2)) {
      const p3 = { srv, peer: x3.to, stream: x3.stream };
      l3.set(k2, p3);
      room4.addStream(x3.stream, { target: x3.to, metadata: meta(x3) }).catch((e3) => {
        console.warn("pass", e3.message);
        if (l3.get(k2) === p3) l3.delete(k2);
      });
    }
  }
  var pace = (there3, l3, rate) => {
    for (const s3 of l3.values()) {
      const snd = there3[s3.peer]?.connection?.getSenders().find((x3) => x3.track && s3.stream.getTracks().includes(x3.track));
      if (!snd) continue;
      const p3 = snd.getParameters(), e3 = p3.encodings?.[0];
      if (e3 && e3.maxBitrate !== rate) {
        Object.assign(e3, { maxBitrate: rate, priority: "high", networkPriority: "high" });
        snd.setParameters(p3).catch(() => {
        });
      }
    }
  };
  function voiceTo(srv, peers, stream, rate) {
    const want = new Set(stream ? peers.map((p3) => srv + p3) : []);
    for (const [k2, s3] of sends) if (!want.has(k2) || s3.stream !== stream) {
      sends.delete(k2);
      try {
        rooms.get(s3.srv)?.room.removeStream(s3.stream, { target: s3.peer });
      } catch {
      }
    }
    const room4 = rooms.get(srv)?.room;
    if (!room4 || !stream) return;
    const there3 = room4.getPeers();
    for (const peer of peers) if (there3[peer] && !sends.has(srv + peer)) {
      const s3 = { srv, peer, stream };
      sends.set(srv + peer, s3);
      room4.addStream(stream, { target: peer, metadata: { t: "voice" } }).catch((e3) => {
        console.warn("voice", e3.message);
        if (sends.get(srv + peer) === s3) sends.delete(srv + peer);
      });
    }
    pace(there3, sends, rate);
  }
  var ring = null;
  var wants = null;
  var onSound = (fn, ask4) => {
    ring = fn;
    wants = ask4;
  };
  var soundTo = async (srv, peer, m3) => pcOf(srv, peer) ? rooms.get(srv)?.word.send(m3, { target: peer }) : host3.call("farSay", srv, peer, m3);
  async function bytesTo(srv, peer, bytes, id) {
    if (pcOf(srv, peer)) return rooms.get(srv)?.tune.send(bytes, { target: peer, metadata: { id } });
    const n4 = Math.ceil(bytes.length / PIECE);
    for (let i3 = 0; i3 < n4; i3++) {
      await host3.call("farSay", srv, peer, { k: "part", id, i: i3, n: n4, b: btoa(String.fromCharCode(...bytes.subarray(i3 * PIECE, (i3 + 1) * PIECE))) });
      await new Promise((r3) => setTimeout(r3, 30));
    }
  }
  var PIECE = 3e3;
  var parts = /* @__PURE__ */ new Map();
  function fromFar(srv, peer, m3) {
    if (!m3 || typeof m3 !== "object") return;
    if (m3.k !== "part") return ring?.(srv, peer, m3);
    const k2 = srv + peer;
    if (typeof m3.id !== "string" || typeof m3.b !== "string" || !Number.isInteger(m3.n) || m3.n < 1 || m3.n > 134 || !wants?.(peer, m3.id)) return void parts.delete(k2);
    if (m3.i === 0) parts.set(k2, { id: m3.id, n: m3.n, got: [] });
    const p3 = parts.get(k2);
    if (!p3 || p3.id !== m3.id || p3.n !== m3.n || m3.i !== p3.got.length) return void parts.delete(k2);
    try {
      p3.got.push(Uint8Array.from(atob(m3.b), (c3) => c3.charCodeAt(0)));
    } catch {
      return void parts.delete(k2);
    }
    if (p3.got.length < p3.n) return;
    parts.delete(k2);
    const all2 = new Uint8Array(p3.got.reduce((s3, x3) => s3 + x3.length, 0));
    let at2 = 0;
    for (const x3 of p3.got) {
      all2.set(x3, at2);
      at2 += x3.length;
    }
    if (all2.length <= 4e5) ring?.(srv, peer, m3.id, all2);
  }
  var seen2 = {};
  var shows = { screen: /* @__PURE__ */ new Map(), cam: /* @__PURE__ */ new Map() };
  var asking = null;
  var settled = null;
  var onStream = (kind2, fn) => {
    seen2[kind2] = fn;
  };
  var onWatch = (fn) => {
    asking = fn;
  };
  var onSettled = (fn) => {
    settled = fn;
  };
  var watchTo = (srv, peer, m3) => rooms.get(srv).look.send(m3, { target: peer });
  function sendTo(kind2, srv, peers, stream) {
    const l3 = shows[kind2], want = new Set(stream ? peers.map((p3) => srv + p3) : []);
    for (const [k2, s3] of l3) if (!want.has(k2) || s3.stream !== stream) {
      l3.delete(k2);
      try {
        rooms.get(s3.srv)?.room.removeStream(s3.stream, { target: s3.peer });
      } catch {
      }
    }
    const room4 = rooms.get(srv)?.room;
    if (!room4 || !stream) return;
    const there3 = room4.getPeers();
    for (const peer of peers) if (there3[peer] && !l3.has(srv + peer)) {
      const s3 = { srv, peer, stream };
      l3.set(srv + peer, s3);
      room4.addStream(stream, { target: peer, metadata: { t: kind2 } }).catch((e3) => {
        console.warn(kind2, e3.message);
        if (l3.get(srv + peer) === s3) l3.delete(srv + peer);
      });
    }
  }
  var swapTrack = (kind2, was, next) => Promise.all([...shows[kind2].values()].map((s3) => rooms.get(s3.srv)?.room.replaceTrack(was, next, { target: s3.peer })));
  var pcOf = (srv, peer) => rooms.get(srv)?.room.getPeers()[peer]?.connection ?? null;

  // app/src/ui/board.js
  var board_exports = {};
  __export(board_exports, {
    BASIC: () => BASIC2,
    LIMIT: () => LIMIT,
    add: () => add,
    addMany: () => addMany,
    change: () => change2,
    cut: () => cut,
    drop: () => drop,
    from: () => from,
    keep: () => keep2,
    load: () => load2,
    nameOf: () => nameOf,
    now: () => now5,
    onBoard: () => onBoard,
    pack: () => pack,
    play: () => play2,
    preview: () => preview,
    read: () => read2,
    readMany: () => readMany,
    set: () => set2,
    stop: () => stop,
    unpack: () => unpack
  });

  // app/src/ui/tones.js
  var RATE = 48e3;
  async function draw(seconds, fn) {
    const c3 = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
    fn(c3);
    return level(await c3.startRendering());
  }
  function level(b) {
    let peak = 0, sum = 0, n4 = 0;
    const ch = Array.from({ length: b.numberOfChannels }, (_3, i3) => b.getChannelData(i3));
    for (const d3 of ch) for (let i3 = 0; i3 < d3.length; i3++) {
      if (!Number.isFinite(d3[i3])) d3[i3] = 0;
      const a4 = Math.abs(d3[i3]);
      if (a4 > peak) peak = a4;
    }
    for (const d3 of ch) for (let i3 = 0; i3 < d3.length; i3++) if (Math.abs(d3[i3]) > peak / 30) {
      sum += d3[i3] * d3[i3];
      n4++;
    }
    if (!n4) return b;
    const g3 = Math.min(0.13 / Math.sqrt(sum / n4), 0.85 / peak);
    for (const d3 of ch) for (let i3 = 0; i3 < d3.length; i3++) d3[i3] *= g3;
    return b;
  }
  var noise = (c3, s3) => {
    const b = c3.createBuffer(1, Math.ceil(s3 * RATE), RATE), d3 = b.getChannelData(0);
    for (let i3 = 0; i3 < d3.length; i3++) d3[i3] = Math.random() * 2 - 1;
    return b;
  };
  var env = (c3, t3, up, hold, down, v3) => {
    const g3 = c3.createGain();
    g3.gain.setValueAtTime(0, t3);
    g3.gain.linearRampToValueAtTime(v3, t3 + up);
    g3.gain.setValueAtTime(v3, t3 + up + hold);
    g3.gain.exponentialRampToValueAtTime(v3 / 1e3, t3 + up + hold + down);
    g3.gain.linearRampToValueAtTime(0, t3 + up + hold + down + 5e-3);
    return g3;
  };
  var filter = (c3, type, f4, q = 0.7) => {
    const x3 = c3.createBiquadFilter();
    x3.type = type;
    x3.frequency.value = f4;
    x3.Q.value = q;
    return x3;
  };
  var osc = (c3, type, f4, t3, end3, to) => {
    const o4 = c3.createOscillator();
    o4.type = type;
    o4.frequency.setValueAtTime(f4, t3);
    o4.connect(to);
    o4.start(t3);
    o4.stop(end3);
    return o4;
  };
  function hit(c3, buf, t3, f4, q, down, v3, pan = 0) {
    const s3 = c3.createBufferSource(), p3 = c3.createStereoPanner();
    s3.buffer = buf;
    p3.pan.value = pan;
    s3.connect(filter(c3, "bandpass", f4, q)).connect(env(c3, t3, 1e-3, 0, down, v3)).connect(p3).connect(c3.destination);
    s3.start(t3, Math.random() * 0.5, down + 0.05);
  }
  function brass(c3, f4, t3, len, v3, bend = 0, wob = 0) {
    const g3 = env(c3, t3, 0.03, len, 0.12, v3), lp = filter(c3, "lowpass", 500, 1.5);
    lp.frequency.setValueAtTime(400, t3);
    lp.frequency.linearRampToValueAtTime(f4 * 7, t3 + 0.07);
    lp.frequency.linearRampToValueAtTime(f4 * 4, t3 + 0.07 + len);
    lp.connect(g3);
    g3.connect(c3.destination);
    for (const d3 of [-5, 5]) {
      const o4 = osc(c3, "sawtooth", f4, t3, t3 + len + 0.3, lp);
      o4.detune.value = d3;
      if (bend) o4.frequency.linearRampToValueAtTime(f4 * bend, t3 + len);
      if (wob) {
        const l3 = c3.createOscillator(), a4 = c3.createGain();
        l3.frequency.value = 5.5;
        a4.gain.setValueAtTime(0, t3);
        a4.gain.linearRampToValueAtTime(wob, t3 + 0.35);
        l3.connect(a4).connect(o4.detune);
        l3.start(t3);
        l3.stop(t3 + len + 0.3);
      }
    }
  }
  var load = async (id) => level(await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await (await fetch(new URL(`sounds/${id}.mp3`, location.href))).arrayBuffer()));
  var BASIC = [
    ["running", "Why you running?", "\u{1F3C3}"],
    ["nani", "Nani", "\u{1F632}"],
    ["mission-failed", "Mission failed", "\u274C"],
    ["explosion", "Explosion", "\u{1F4A5}"],
    ["fireball", "Fireball", "\u{1F525}"],
    ["digging", "Digging a hole", "\u26CF\uFE0F"],
    ["run-away", "Run away, little girl", "\u{1F43A}"],
    ["im-dead", "That\u2019s it, I\u2019m dead", "\u{1F480}"],
    ["me-lord", "Yes, me lord", "\u{1F451}"],
    ["more-work", "More work", "\u{1F528}"],
    ["guess-i-can", "I guess I can", "\u{1F937}"],
    ["uwu", "UwU", "\u{1F97A}"],
    ["yee", "Yee", "\u{1F920}"],
    ["music", "Music", "\u{1F3B5}"]
  ].map(([id, name2, emoji]) => ({ id, name: name2, emoji, make: () => load(id) }));
  var OLD = [
    ["airhorn", "Airhorn", "\u{1F4EF}", 1.9, (c3) => {
      for (const [t3, l3] of [[0, 0.13], [0.22, 0.13], [0.44, 1.15]]) {
        const g3 = env(c3, t3, 0.012, l3, 0.1, 0.3), bp = filter(c3, "peaking", 1500, 0.8);
        bp.gain.value = 9;
        bp.connect(g3);
        g3.connect(c3.destination);
        for (const f4 of [440, 523, 659, 880]) {
          const o4 = osc(c3, "sawtooth", f4 * 0.96, t3, t3 + l3 + 0.2, bp);
          o4.frequency.linearRampToValueAtTime(f4, t3 + 0.04);
          o4.frequency.setValueAtTime(f4, t3 + l3);
          o4.frequency.linearRampToValueAtTime(f4 * 0.93, t3 + l3 + 0.1);
        }
      }
    }],
    ["drumroll", "Drum roll", "\u{1F941}", 3.1, (c3) => {
      const b = noise(c3, 1);
      for (let t3 = 0, i3 = 0; t3 < 1.75; t3 += 0.042, i3++) {
        const v3 = 0.12 + t3 * 0.26 + (i3 % 2 ? 0 : 0.05);
        hit(c3, b, t3, 2200, 0.6, 0.07, v3);
        const g4 = env(c3, t3, 1e-3, 0, 0.06, v3 * 0.7);
        osc(c3, "triangle", 190, t3, t3 + 0.1, g4);
        g4.connect(c3.destination);
      }
      const s3 = c3.createBufferSource(), h3 = filter(c3, "highpass", 4200), g3 = env(c3, 1.8, 2e-3, 0, 1.2, 0.5);
      s3.buffer = b;
      s3.loop = true;
      s3.connect(h3).connect(g3).connect(c3.destination);
      s3.start(1.8);
      s3.stop(3.05);
      const k2 = env(c3, 1.8, 2e-3, 0, 0.28, 0.9), o4 = osc(c3, "sine", 130, 1.8, 2.2, k2);
      o4.frequency.exponentialRampToValueAtTime(48, 1.95);
      k2.connect(c3.destination);
    }],
    ["trombone", "Sad trombone", "\u{1F3BA}", 3.2, (c3) => {
      [[233.1, 0.36], [220, 0.36], [207.7, 0.36], [196, 1.35]].reduce((t3, [f4, l3], i3) => {
        brass(c3, f4, t3, l3, 0.35, i3 === 3 ? 0.94 : 0.985, i3 === 3 ? 45 : 0);
        return t3 + l3 + 0.1;
      }, 0);
    }],
    ["crickets", "Crickets", "\u{1F997}", 3.4, (c3) => {
      for (const [t0, f4, v3, pan] of [[0, 4400, 0.5, -0.3], [0.85, 4400, 0.5, -0.3], [1.2, 4850, 0.22, 0.5], [1.7, 4400, 0.5, -0.3], [2.05, 4850, 0.22, 0.5], [2.55, 4400, 0.5, -0.3]]) for (let i3 = 0; i3 < 4; i3++) {
        const t3 = t0 + i3 * 0.062, g3 = env(c3, t3, 0.012, 0.012, 0.03, v3), p3 = c3.createStereoPanner();
        p3.pan.value = pan;
        osc(c3, "sine", f4, t3, t3 + 0.07, g3);
        osc(c3, "sine", f4 * 1.02, t3, t3 + 0.07, g3);
        g3.connect(p3).connect(c3.destination);
      }
    }],
    ["applause", "Applause", "\u{1F44F}", 3.6, (c3) => {
      const b = noise(c3, 1);
      for (let i3 = 0; i3 < 620; i3++) {
        const t3 = Math.random() * 3.3, v3 = Math.min(1, t3 / 0.35) * Math.min(1, (3.45 - t3) / 1.3);
        hit(c3, b, t3, 800 + Math.random() * 1700, 1.4, 0.018 + Math.random() * 0.03, v3 * (0.15 + Math.random() * 0.35), Math.random() * 1.6 - 0.8);
      }
    }],
    ["ding", "Ding", "\u{1F514}", 2, (c3) => {
      for (const [k2, v3, d3] of [[1, 0.5, 1.7], [2.01, 0.2, 1], [2.76, 0.16, 0.7], [5.4, 0.09, 0.3]]) {
        const g3 = env(c3, 0, 2e-3, 0, d3, v3);
        osc(c3, "sine", 1174.7 * k2, 0, d3 + 0.1, g3);
        g3.connect(c3.destination);
      }
    }],
    ["bonk", "Bonk", "\u{1F3CF}", 0.6, (c3) => {
      const g3 = env(c3, 0, 1e-3, 0.01, 0.2, 0.9), o4 = osc(c3, "triangle", 620, 0, 0.3, g3);
      o4.frequency.exponentialRampToValueAtTime(230, 0.05);
      o4.frequency.exponentialRampToValueAtTime(170, 0.22);
      g3.connect(c3.destination);
      hit(c3, noise(c3, 1), 0, 1500, 1.2, 0.03, 0.9);
    }],
    ["victory", "Victory", "\u{1F3C6}", 2.5, (c3) => {
      [392, 523.3, 659.3].forEach((f4, i3) => brass(c3, f4, i3 * 0.13, 0.09, 0.3));
      brass(c3, 784, 0.39, 0.2, 0.3);
      brass(c3, 659.3, 0.68, 0.09, 0.25);
      for (const [f4, v3] of [[784, 0.3], [659.3, 0.2], [523.3, 0.2], [261.6, 0.22]]) brass(c3, f4, 0.83, 1.15, v3, 0, 18);
    }]
  ].map(([id, name2, emoji, s3, fn]) => ({ id, name: name2, emoji, make: () => draw(s3, fn) }));

  // app/src/ui/voice.js
  var voice_exports = {};
  __export(voice_exports, {
    change: () => change,
    chime: () => chime,
    deafen: () => deafen,
    devices: () => devices,
    facts: () => facts,
    health: () => health2,
    hooks: () => hooks,
    join: () => join2,
    leave: () => leave2,
    levels: () => levels2,
    mixer: () => mixer,
    mixing: () => mixing,
    mute: () => mute,
    notes: () => notes,
    now: () => now4,
    onDevices: () => onDevices,
    onSound: () => onSound2,
    people: () => people,
    relink: () => relink,
    restart: () => restart,
    set: () => set,
    silence: () => silence,
    silent: () => silent,
    sync: () => sync,
    tap: () => tap,
    test: () => test,
    useSpeakers: () => useSpeakers,
    volume: () => volume,
    where: () => where
  });

  // app/src/ui/kinds.js
  var KINDS2 = { strong: { file: "strong.onnx", hop: 480 }, light: { file: "light.onnx", hop: 512 } };

  // app/src/ui/voice-phone.js
  var OWN = globalThis.Capacitor?.getPlatform?.() === "ios";
  var P4 = () => globalThis.Capacitor.Plugins.CallSound;
  var AHEAD = 4;
  var pc = null;
  var mine2 = null;
  var lines2 = [];
  var job = Promise.resolve();
  var loudness = { at: 0, mic: 0, lines: {} };
  var allowed = false;
  var playing = /* @__PURE__ */ new Map();
  var n3 = 0;
  var heard2 = false;
  var rich = (sdp) => {
    const m3 = /a=rtpmap:(\d+) opus\/48000\/2/i.exec(sdp);
    return m3 ? sdp.replace(new RegExp(`a=fmtp:${m3[1]} [^\\r\\n]*`, "g"), `a=fmtp:${m3[1]} minptime=10;useinbandfec=1;stereo=1;sprop-stereo=1;maxaveragebitrate=160000`) : sdp;
  };
  async function agree(c3) {
    await c3.setLocalDescription();
    const { sdp } = await P4().answer({ sdp: rich(c3.localDescription.sdp) });
    if (pc !== c3) return;
    await c3.setRemoteDescription({ type: "answer", sdp: rich(sdp) });
    for (const l3 of lines2) if (l3.key) loud(l3);
  }
  var turn2 = (f4) => {
    job = job.then(f4).catch((e3) => console.error("phone sound", e3?.message ?? e3));
    return job;
  };
  var loud = (l3) => {
    if (l3.t.mid != null && l3.told !== l3.vol) {
      l3.told = l3.vol;
      P4().volume({ mid: l3.t.mid, v: l3.vol }).catch(() => {
      });
    }
  };
  var more = (c3) => lines2.push({ t: c3.addTransceiver("audio", { direction: "sendonly" }), key: null, track: null, vol: 1, told: null });
  function open3() {
    return turn2(async () => {
      if (pc) return;
      if (!heard2) {
        heard2 = true;
        P4().addListener("levels", (l3) => {
          loudness = { at: performance.now(), mic: l3.mic, lines: l3.lines ?? {} };
        });
        P4().addListener("played", ({ id }) => {
          const p3 = playing.get(id);
          playing.delete(id);
          p3?.done?.();
        });
      }
      const c3 = pc = new RTCPeerConnection();
      lines2 = [];
      try {
        allowed = (await P4().start()).mic === true;
        const own = c3.addTransceiver("audio", { direction: "recvonly" });
        for (let i3 = 0; i3 < AHEAD; i3++) more(c3);
        await agree(c3);
        if (pc === c3) mine2 = new MediaStream([own.receiver.track]);
      } catch (e3) {
        if (pc === c3) close();
        throw e3;
      }
    }).then(() => {
      if (!pc) throw new Error("The sound of the call could not start.");
      return allowed;
    });
  }
  function close() {
    if (!pc) return;
    pc.close();
    pc = null;
    mine2 = null;
    lines2 = [];
    loudness = { at: 0, mic: 0, lines: {} };
    for (const p3 of playing.values()) p3.done?.();
    playing.clear();
    P4().stop().catch(() => {
    });
  }
  var voice = () => mine2;
  function play(list) {
    const c3 = pc;
    if (!c3 || !mine2) return;
    const want = new Map(list.map((x3) => [x3.key, x3]));
    let short = false;
    for (const l3 of lines2) if (l3.key && want.get(l3.key)?.track !== l3.track) {
      l3.key = l3.track = null;
      l3.t.sender.replaceTrack(null).catch(() => {
      });
    }
    for (const x3 of list) {
      let l3 = lines2.find((y3) => y3.key === x3.key);
      if (!l3) {
        l3 = lines2.find((y3) => !y3.key);
        if (!l3) {
          more(c3);
          l3 = lines2.at(-1);
          short = true;
        }
        l3.key = x3.key;
        l3.track = x3.track;
        l3.t.sender.replaceTrack(x3.track).catch((e3) => {
          console.warn("voice", e3.message);
          if (l3.track === x3.track) l3.key = l3.track = null;
        });
      }
      l3.vol = x3.vol;
      loud(l3);
    }
    if (short) turn2(() => pc === c3 && agree(c3));
  }
  var talk = (on2) => {
    if (pc) P4().talk({ on: on2 }).catch(() => {
    });
  };
  var master = (v3) => {
    if (pc) P4().master({ v: v3 }).catch(() => {
    });
  };
  var mic = (v3) => {
    if (pc) P4().mic({ v: v3 }).catch(() => {
    });
  };
  var levels = () => {
    const fresh = performance.now() - loudness.at < 1500;
    return { mic: fresh ? loudness.mic : 0, of: (key2) => {
      const l3 = fresh && lines2.find((x3) => x3.key === key2);
      return l3 ? loudness.lines[l3.t.mid] ?? 0 : 0;
    } };
  };
  var health = () => pc ? { mixer: pc.connectionState === "connected" && performance.now() - loudness.at < 3e3 ? "running" : "stopped", mic: allowed ? "on" : "none", player: null } : null;
  function sound(buf, vol, done) {
    const id = "s" + ++n3, two = buf.numberOfChannels > 1, a4 = buf.getChannelData(0), b = two ? buf.getChannelData(1) : a4, w2 = new DataView(new ArrayBuffer(44 + a4.length * 4)), tag = (at2, s4) => {
      for (let i3 = 0; i3 < 4; i3++) w2.setUint8(at2 + i3, s4.charCodeAt(i3));
    }, i16 = (x3) => Math.max(-32768, Math.min(32767, Math.round(x3 * 32767)));
    tag(0, "RIFF");
    w2.setUint32(4, 36 + a4.length * 4, true);
    tag(8, "WAVE");
    tag(12, "fmt ");
    w2.setUint32(16, 16, true);
    w2.setUint16(20, 1, true);
    w2.setUint16(22, 2, true);
    w2.setUint32(24, buf.sampleRate, true);
    w2.setUint32(28, buf.sampleRate * 4, true);
    w2.setUint16(32, 4, true);
    w2.setUint16(34, 16, true);
    tag(36, "data");
    w2.setUint32(40, a4.length * 4, true);
    for (let i3 = 0; i3 < a4.length; i3++) {
      w2.setInt16(44 + i3 * 4, i16(a4[i3]), true);
      w2.setInt16(46 + i3 * 4, i16(b[i3]), true);
    }
    const u3 = new Uint8Array(w2.buffer);
    let s3 = "";
    for (let i3 = 0; i3 < u3.length; i3 += 32768) s3 += String.fromCharCode.apply(null, u3.subarray(i3, i3 + 32768));
    playing.set(id, { done });
    P4().play({ id, wav: btoa(s3), vol }).catch((e3) => {
      console.warn("sound", e3.message);
      playing.delete(id);
      done?.();
    });
    return { stop: () => {
      if (playing.delete(id)) P4().hush({ id }).catch(() => {
      });
    }, volume: (v3) => P4().loud({ id, v: v3 }).catch(() => {
    }) };
  }

  // app/src/ui/voice.js
  var read = () => {
    try {
      return JSON.parse(localStorage.voice ?? "{}");
    } catch {
      return {};
    }
  };
  var set = { mic: "", out: "", noise: "strong", echo: true, level: true, ptt: false, key: null, micVol: 1, outVol: 1, vol: {}, m: false, d: false, ...read() };
  var keep = () => {
    localStorage.voice = JSON.stringify(set);
  };
  var subs3 = /* @__PURE__ */ new Set();
  var tell2 = () => {
    for (const f4 of subs3) f4();
  };
  var onSound2 = (f4) => {
    subs3.add(f4);
    return () => subs3.delete(f4);
  };
  var now4 = { talking: /* @__PURE__ */ new Set(), linked: /* @__PURE__ */ new Set(), problem: "", note: "", noise: "off", held: false, testing: false };
  var hooks = { sync: null, more: null, gone: null };
  var people = () => room?.people ?? [];
  var where = () => room?.srv ?? null;
  var mixer = () => room && ctx && speakers ? { ctx, speakers } : null;
  var room = null;
  var ctx = null;
  var chain = null;
  var speakers = null;
  var master2 = null;
  var timer = null;
  var turn3 = 0;
  var job2 = Promise.resolve();
  var ears = /* @__PURE__ */ new Map();
  var streams = /* @__PURE__ */ new Map();
  var passed = /* @__PURE__ */ new Map();
  var say = (what2) => {
    now4.problem = what2;
    tell2();
  };
  var CURVE = Float32Array.from({ length: 8193 }, (_3, i3) => {
    const x3 = (i3 / 4096 - 1) * 4, a4 = Math.abs(x3);
    return a4 <= 0.9 ? x3 : Math.sign(x3) * (0.9 + 0.1 * Math.tanh((a4 - 0.9) / 0.1));
  });
  function knob(v3) {
    const g3 = ctx.createGain(), s3 = ctx.createWaveShaper();
    s3.curve = CURVE;
    g3.gain.value = v3 / 4;
    g3.connect(s3);
    return { in: g3, out: s3, set: (x3) => g3.gain.setTargetAtTime(x3 / 4, ctx.currentTime, 0.01), stop: () => {
      g3.disconnect();
      s3.disconnect();
    } };
  }
  var mouth = null;
  async function open4() {
    if (ctx) return ctx;
    ctx = new AudioContext({ sampleRate: 48e3, latencyHint: "interactive" });
    speakers = ctx.createGain();
    master2 = knob(set.outVol);
    speakers.connect(master2.in);
    master2.out.connect(ctx.destination);
    mouth = { node: ctx.createMediaStreamDestination(), used: false };
    mouth.node.channelCount = 1;
    await useSpeakers(ctx);
    await ctx.audioWorklet.addModule("worklet.js");
    return ctx;
  }
  var WHY = { NotFoundError: "No microphone was found. You can still listen.", NotAllowedError: /Android|iPhone/.test(navigator.userAgent) ? "This phone does not let Yapyard use the microphone. Allow it for Yapyard in the settings of the phone. You can still listen." : LINUX ? "Linux does not let Yapyard use the microphone. You can still listen." : "Windows does not let Yapyard use the microphone. Open Windows Settings, Privacy and security, Microphone, and allow desktop apps. You can still listen.", NotReadableError: "Another program is using the microphone, or it does not answer. You can still listen." };
  var win = null;
  var seen3 = [];
  var ears_ = 0;
  var lists = /* @__PURE__ */ new Set();
  var plain = (l3) => l3.replace(/^(Default|Communications) - /, "");
  var same = (l3, name2) => !!name2 && plain(l3).startsWith(name2);
  var there2 = (k2, id) => {
    const d3 = seen3.find((x3) => x3.kind === (k2 === "mic" ? "audioinput" : "audiooutput") && x3.deviceId === id);
    return !!d3 && (!win || !d3.label || win[k2 === "mic" ? "mics" : "outs"].some((x3) => same(d3.label, x3.name)));
  };
  var scan = async () => {
    seen3 = (await navigator.mediaDevices.enumerateDevices().catch(() => seen3)).filter((d3) => d3.deviceId === "default" || !d3.label.includes(OWN_SOUND));
  };
  var pickOf = (k2) => set[k2] && there2(k2, set[k2]) ? set[k2] : "";
  var keyOf = () => pickOf("mic") || "default " + (win?.mic ?? seen3.find((x3) => x3.kind === "audioinput" && x3.deviceId === "default")?.groupId ?? "");
  async function useSpeakers(c3) {
    await scan();
    const want = pickOf("out");
    if ((c3.sinkId || "") !== want) await c3.setSinkId(want).catch((e3) => console.warn("speakers", e3.message));
  }
  var outWas = null;
  var checks = Promise.resolve();
  var check = () => checks = checks.then(async () => {
    await scan();
    if (ctx) {
      const c3 = ctx, d3 = win?.out ?? "";
      if (outWas !== null && outWas !== d3 && !pickOf("out") && !c3.sinkId) await c3.setSinkId({ type: "none" }).catch(() => {
      });
      if (ctx === c3) await useSpeakers(c3);
      outWas = d3;
    }
    if ((room || now4.testing) && (chain ? chain.from !== void 0 && chain.from !== keyOf() : true)) restart();
    for (const f4 of lists) f4();
    tell2();
  }).catch((e3) => console.error("devices", e3));
  host2.onAudio((s3) => {
    win = s3;
    check();
  });
  var watchWin = () => {
    const on2 = !!room || now4.testing || ears_ > 0;
    if (on2 !== watchWin.on) {
      watchWin.on = on2;
      watchWin.first = call("watchAudio", on2).catch(() => {
      });
    }
  };
  var onDevices = (f4) => {
    lists.add(f4);
    ears_++;
    watchWin();
    return () => {
      lists.delete(f4);
      ears_--;
      watchWin();
    };
  };
  var winMic = () => {
    const l3 = chain?.track?.label;
    return win && l3 ? win.mics.find((x3) => chain.from.startsWith("default") ? x3.id === win.mic : same(l3, x3.name)) : null;
  };
  async function cleanNode(kind2, mine4) {
    const hop = KINDS2[kind2].hop, w2 = new Worker("clean.js", { type: "module" }), pipe = new MessageChannel(), node = new AudioWorkletNode(ctx, "clean", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: "explicit", processorOptions: { hop, phone: PHONE } });
    const stop3 = () => {
      w2.terminate();
      try {
        node.port.postMessage({ stop: true });
        node.disconnect();
      } catch {
      }
    };
    try {
      await new Promise((ok, no) => {
        w2.onerror = (e3) => no(new Error(e3.message || "worker"));
        w2.onmessage = ({ data }) => data.ready ? ok() : no(new Error(data.bad));
        setTimeout(() => no(new Error("slow")), 2e4);
        w2.postMessage({ kind: kind2, port: pipe.port1 }, [pipe.port1]);
      });
    } catch (e3) {
      stop3();
      throw e3;
    }
    node.port.postMessage({ port: pipe.port2 }, [pipe.port2]);
    let slow = 0;
    w2.onmessage = ({ data }) => {
      if (chain !== mine4) return;
      if (data.bad) {
        console.warn("noise", data.bad);
        return lower(kind2);
      }
      slow = data.load > 0.8 ? slow + 1 : 0;
      if (slow >= 2) lower(kind2);
    };
    let choppy = 0;
    if (PHONE) node.port.onmessage = ({ data }) => {
      if (chain !== mine4 || data.gaps === void 0) return;
      now4.gaps = (now4.gaps ?? 0) + data.gaps;
      choppy = data.full && data.gaps > 2 ? choppy + 1 : 0;
      if (choppy >= 2) lower(kind2);
    };
    return { node, stop: stop3 };
  }
  var held = null;
  var PHONE = /Android|iPhone/.test(navigator.userAgent);
  var NOTE = PHONE ? { light: "This phone is too slow for Strong, so noise canceling was set to Light.", basic: "This phone is too slow for Light, so simple noise canceling is used." } : { light: "This PC is busy, so noise canceling was set to Light.", basic: "This PC is busy, so simple noise canceling is used." };
  var noted = () => {
    now4.note = held ? NOTE[held] : "";
  };
  var kept = () => {
    try {
      const k2 = JSON.parse(localStorage.noiseHeld ?? "null");
      return PHONE && k2 && k2.of === set.noise && Date.now() - k2.at < 7 * 864e5 ? k2.held : null;
    } catch {
      return null;
    }
  };
  var lower = (kind2) => {
    held = kind2 === "strong" ? "light" : "basic";
    noted();
    if (PHONE) localStorage.noiseHeld = JSON.stringify({ held, of: set.noise, at: Date.now() });
    restart();
  };
  async function build() {
    const want = set.noise === "off" ? "off" : held ?? set.noise, mine4 = { stop: [] };
    chain = mine4;
    await watchWin.first;
    await scan();
    mine4.from = keyOf();
    const id = pickOf("mic");
    const take = (id2) => navigator.mediaDevices.getUserMedia({ audio: { ...id2 ? { deviceId: { exact: id2 } } : {}, echoCancellation: set.echo && !now4.testing, autoGainControl: set.level, noiseSuppression: want === "basic", channelCount: 1, sampleRate: 48e3 } });
    const media = await take(id).catch((e3) => {
      if (!id || e3.name === "NotAllowedError") throw e3;
      return take("");
    });
    mine4.stop.push(() => {
      for (const t3 of media.getTracks()) t3.stop();
    });
    if (chain !== mine4) return end(mine4);
    const src = ctx.createMediaStreamSource(media);
    mine4.raw = meter();
    src.connect(mine4.raw);
    mine4.gate = ctx.createGain();
    mine4.clean = meter();
    mine4.dest = mouth.node;
    mine4.stop.push(() => {
      src.disconnect();
      mine4.gate.disconnect();
    });
    let from2 = src;
    now4.noise = want;
    if (want === "strong" || want === "light") try {
      const c3 = await cleanNode(want, mine4);
      mine4.stop.push(c3.stop);
      src.connect(c3.node);
      from2 = c3.node;
    } catch (e3) {
      console.warn("noise", e3.message);
      if (chain === mine4) lower(want);
      return end(mine4);
    }
    if (chain !== mine4) return end(mine4);
    mine4.level = knob(set.micVol);
    mine4.stop.push(mine4.level.stop);
    from2.connect(mine4.level.in);
    from2 = mine4.level.out;
    from2.connect(mine4.clean);
    from2.connect(mine4.gate);
    mine4.gate.gain.value = 0;
    mine4.gate.connect(mine4.dest);
    mine4.self = ctx.createGain();
    mine4.self.gain.value = 0;
    from2.connect(mine4.self);
    mine4.self.connect(master2.in);
    mine4.stop.push(() => mine4.self.disconnect());
    mine4.track = media.getAudioTracks()[0];
    mine4.track.onmute = mine4.track.onunmute = tell2;
    mine4.ok = mouth.used = true;
    mine4.track.onended = () => {
      if (chain === mine4) restart();
    };
    tell2();
  }
  var meter = () => {
    const a4 = ctx.createAnalyser();
    a4.fftSize = 1024;
    a4.data = new Float32Array(1024);
    return a4;
  };
  var loud2 = (a4) => {
    a4.getFloatTimeDomainData(a4.data);
    let s3 = 0;
    for (const v3 of a4.data) s3 += v3 * v3;
    return Math.sqrt(s3 / a4.data.length);
  };
  var end = (c3) => {
    for (const f4 of c3?.stop.splice(0) ?? []) f4();
  };
  function restart() {
    const n4 = ++turn3;
    job2 = job2.then(async () => {
      if (n4 !== turn3) return;
      const was = chain;
      chain = null;
      end(was);
      if (!room && !now4.testing) {
        now4.noise = "off";
        return quiet();
      }
      if (OWN && !room) close();
      if (OWN && room) {
        try {
          say(await open3() ? "" : WHY.NotAllowedError);
        } catch (e3) {
          console.warn("phone sound", e3.message);
          say("The sound of the call could not start. Leave the call and join again.");
        }
        if (!now4.testing) {
          shut();
          gate();
          link();
          return tell2();
        }
      }
      await open4();
      try {
        await build();
        say("");
      } catch (e3) {
        console.warn("microphone", e3.name, e3.message);
        end(chain);
        chain = null;
        say(WHY[e3.name] ?? "The microphone could not be opened. You can still listen.");
      }
      gate();
      link();
      tell2();
    }).catch((e3) => console.error("voice", e3));
    return job2;
  }
  var shut = () => {
    ctx?.close();
    ctx = null;
    mouth = null;
    speakers = null;
    master2 = null;
  };
  function quiet() {
    if (room || now4.testing) return;
    clearInterval(timer);
    timer = null;
    if (OWN) close();
    shut();
    now4.talking = /* @__PURE__ */ new Set();
    now4.linked = /* @__PURE__ */ new Set();
    tell2();
  }
  var hushed = () => room?.people.find((p3) => p3.me)?.hush;
  var open_ = () => !!room && !now4.testing && !set.m && !set.d && !hushed() && (!set.ptt || now4.held);
  function gate() {
    if (OWN) {
      talk(open_());
      mic(set.micVol);
      master(set.d || now4.testing ? 0 : set.outVol);
    }
    if (chain?.ok && ctx) {
      chain.gate.gain.setTargetAtTime(open_() ? 1 : 0, ctx.currentTime, 6e-3);
      chain.self.gain.setTargetAtTime(now4.testing && howl < 8 ? 1 : 0, ctx.currentTime, 0.01);
    }
    if (speakers) speakers.gain.setTargetAtTime(set.d || now4.testing ? 0 : 1, ctx.currentTime, 0.01);
  }
  var others = () => room?.people.filter((p3) => !p3.me) ?? [];
  function link() {
    const ids = others().flatMap((p3) => p3.ids), rate = ids.length < 5 ? 96e3 : ids.length < 11 ? 64e3 : 4e4;
    for (const srv of new Set([room?.srv, last].filter(Boolean))) voiceTo(srv, srv === room?.srv ? ids : [], srv !== room?.srv ? null : OWN ? voice() : mouth?.used ? mouth.node.stream : null, rate);
    if (OWN) {
      const list = [], has = (s3) => s3?.getAudioTracks()[0];
      whose.clear();
      for (const p3 of others()) for (const id of p3.ids) {
        const track = has(streams.get(room.srv + id)) ?? (p3.far ? has(passed.get(room.srv + id + " " + p3.via)) : null), key2 = room.srv + id;
        if (track) {
          list.push({ key: key2, track, vol: p3.hush ? 0 : set.vol[p3.pub] ?? 1 });
          whose.set(key2, p3.pub);
        }
      }
      for (const { key: key2, stream, vol } of room ? hooks.more?.() ?? [] : []) if (has(stream)) list.push({ key: key2, track: has(stream), vol });
      play(list);
    }
    const live2 = /* @__PURE__ */ new Set();
    if (ctx && !OWN) for (const p3 of others()) for (const id of p3.ids) {
      const s3 = [streams.get(room.srv + id), p3.far ? passed.get(room.srv + id + " " + p3.via) : null].find((x3) => x3?.getAudioTracks().length);
      if (!s3) continue;
      const k2 = room.srv + id;
      live2.add(k2);
      let e3 = ears.get(k2);
      if (e3?.stream !== s3) {
        e3?.stop();
        e3 = ear(s3);
        ears.set(k2, e3);
      }
      e3.pub = p3.pub;
      e3.gain.gain.value = p3.hush ? 0 : set.vol[p3.pub] ?? 1;
    }
    if (ctx && !OWN) for (const { key: key2, stream, vol } of hooks.more?.() ?? []) {
      live2.add(key2);
      let e3 = ears.get(key2);
      if (e3?.stream !== stream) {
        e3?.stop();
        e3 = ear(stream);
        ears.set(key2, e3);
      }
      e3.gain.gain.value = vol;
    }
    for (const [k2, e3] of ears) if (!live2.has(k2)) {
      e3.stop();
      ears.delete(k2);
    }
    const pass2 = (room && (ctx || OWN) ? room.carry ?? [] : []).map((x3) => ({ ...x3, stream: !streams.get(room.srv + x3.from)?.getAudioTracks().length ? null : OWN ? streams.get(room.srv + x3.from) : ears.get(room.srv + x3.from)?.out() })).filter((x3) => x3.stream);
    for (const srv of new Set([room?.srv, last].filter(Boolean))) passTo(srv, srv === room?.srv ? pass2 : [], rate);
    last = room?.srv ?? null;
  }
  var whose = /* @__PURE__ */ new Map();
  var last = null;
  var howl = 0;
  function ear(stream) {
    const a4 = new Audio();
    a4.muted = true;
    a4.srcObject = stream;
    a4.play().catch(() => {
    });
    const src = ctx.createMediaStreamSource(stream), gain = ctx.createGain(), an = meter();
    src.connect(an);
    src.connect(gain);
    gain.connect(speakers);
    let dest = null;
    const out = () => {
      if (!dest) {
        dest = ctx.createMediaStreamDestination();
        dest.channelCount = 1;
        src.connect(dest);
      }
      return dest.stream;
    };
    return { stream, gain, an, out, stop: () => {
      a4.srcObject = null;
      src.disconnect();
      gain.disconnect();
    } };
  }
  function tap(stream) {
    if (OWN) return stream.getAudioTracks().length ? { track: stream.getAudioTracks()[0], stop() {
    } } : null;
    if (!ctx || !stream.getAudioTracks().length) return null;
    const a4 = new Audio();
    a4.muted = true;
    a4.srcObject = stream;
    a4.play().catch(() => {
    });
    const src = ctx.createMediaStreamSource(stream), to = ctx.createMediaStreamDestination();
    src.connect(to);
    const track = to.stream.getAudioTracks()[0];
    track.contentHint = "music";
    return { track, stop: () => {
      a4.srcObject = null;
      src.disconnect();
      track.stop();
    } };
  }
  var mixing = () => ctx;
  var health2 = () => !room ? null : OWN ? health() : ctx ? { mixer: ctx.state, mic: !chain?.track ? "none" : chain.track.readyState !== "live" ? "ended" : chain.track.muted ? "muted" : "on", player: null } : null;
  onVoice((srv, peer, stream) => {
    if (stream) streams.set(srv + peer, stream);
    else streams.delete(srv + peer);
    if (room?.srv === srv) link();
  });
  onPassed((srv, by, of, stream) => {
    if (stream) passed.set(srv + of + " " + by, stream);
    else for (const k2 of passed.keys()) if (k2.startsWith(srv) && k2.endsWith(" " + by)) passed.delete(k2);
    if (room?.srv === srv) link();
  });
  function notes(c3, to, t3 = c3.currentTime) {
    for (const [f4, at2, loud3] of [[659.25, 0, 0.05], [987.77, 0.11, 0.04]]) {
      const o4 = c3.createOscillator(), g3 = c3.createGain();
      o4.frequency.value = f4;
      o4.connect(g3);
      g3.connect(to);
      g3.gain.setValueAtTime(0, t3 + at2);
      g3.gain.linearRampToValueAtTime(loud3, t3 + at2 + 0.015);
      g3.gain.exponentialRampToValueAtTime(4e-4, t3 + at2 + 0.45);
      o4.start(t3 + at2);
      o4.stop(t3 + at2 + 0.5);
    }
  }
  var rang = 0;
  var rings = 0;
  async function chime() {
    if (performance.now() - rang < 1200 && rang) return;
    rang = performance.now();
    rings++;
    const c3 = new AudioContext();
    try {
      await useSpeakers(c3);
      notes(c3, c3.destination, c3.currentTime + 0.03);
      await new Promise((r3) => setTimeout(r3, 900));
    } finally {
      await c3.close();
    }
  }
  var bells = /* @__PURE__ */ new Map();
  async function bell(up) {
    if (!bells.has(up)) {
      const c3 = new OfflineAudioContext(1, 14400, 48e3);
      ring2(c3, c3.destination, 0, up);
      bells.set(up, await c3.startRendering());
    }
    if (room) sound(bells.get(up), Math.min(1, set.outVol));
  }
  function ring2(ctx2, to, t3, up) {
    [up ? 440 : 587, up ? 587 : 440].forEach((f4, i3) => {
      const o4 = ctx2.createOscillator(), g3 = ctx2.createGain();
      o4.frequency.value = f4;
      o4.connect(g3);
      g3.connect(to);
      g3.gain.setValueAtTime(0, t3 + i3 * 0.09);
      g3.gain.linearRampToValueAtTime(0.05, t3 + i3 * 0.09 + 0.01);
      g3.gain.exponentialRampToValueAtTime(5e-4, t3 + i3 * 0.09 + 0.16);
      o4.start(t3 + i3 * 0.09);
      o4.stop(t3 + i3 * 0.09 + 0.18);
    });
  }
  function tone(up) {
    if (set.d) return;
    if (OWN) return void bell(up).catch(() => {
    });
    if (ctx) ring2(ctx, speakers, ctx.currentTime, up);
  }
  function look2() {
    if (!ctx && !OWN) return;
    if (ctx?.state === "suspended") ctx.resume().catch(() => {
    });
    if (now4.testing && chain?.ok && howl < 8) {
      howl = loud2(chain.clean) > 0.25 ? howl + 1 : 0;
      if (howl === 8) {
        gate();
        tell2();
      }
    }
    const t3 = /* @__PURE__ */ new Set();
    if (chain?.ok && open_() && loud2(chain.clean) > 4e-3) t3.add(me2());
    const l3 = /* @__PURE__ */ new Set();
    for (const e3 of ears.values()) {
      if (e3.pub && e3.gain.gain.value > 0 && !set.d && loud2(e3.an) > 4e-3) t3.add(e3.pub);
    }
    if (OWN && room) {
      const v3 = levels();
      if (open_() && v3.mic > 0.02) t3.add(me2());
      if (!set.d) {
        for (const [key2, pub] of whose) if (v3.of(key2) > 0.02) t3.add(pub);
      }
    }
    for (const p3 of others()) if (p3.ids.some((id) => pcOf(room.srv, id)?.connectionState === "connected")) l3.add(p3.pub);
    else if (p3.far && p3.ids.some((id) => passed.get(room.srv + id + " " + p3.via)?.getAudioTracks().length)) l3.add(p3.pub);
    const at2 = performance.now();
    for (const p3 of t3) ring3.set(p3, at2 + 350);
    for (const [p3, until2] of ring3) if (until2 > at2) t3.add(p3);
    else ring3.delete(p3);
    if ([...t3].sort().join() !== [...now4.talking].sort().join() || [...l3].join() !== [...now4.linked].join()) {
      now4.talking = t3;
      now4.linked = l3;
      tell2();
    }
    if (++ticks % 10 === 0) link();
  }
  var ring3 = /* @__PURE__ */ new Map();
  var ticks = 0;
  var me2 = () => room?.people.find((p3) => p3.me)?.pub;
  function sync(v3) {
    const was = room;
    room = v3 ?? null;
    const same2 = was && room && was.srv === room.srv && was.ch === room.ch;
    if (!same2) {
      hooks.gone?.();
      if (room) sessionStorage.voice = JSON.stringify([room.srv, room.ch]);
      else if (was) delete sessionStorage.voice;
    }
    watchWin();
    if (room && !timer) timer = setInterval(look2, 90);
    if (!was !== !room || room && !chain && !same2) {
      held = kept();
      noted();
      keys2();
      if (!room) {
        link();
        for (const e3 of ears.values()) e3.stop();
        ears.clear();
      }
      restart().then(() => room && !same2 && tone(true));
    } else if (same2) {
      const a4 = new Set(was.people.map((p3) => p3.pub)), b = new Set(room.people.map((p3) => p3.pub));
      if ([...b].some((p3) => !a4.has(p3))) tone(true);
      else if ([...a4].some((p3) => !b.has(p3))) tone(false);
    }
    if (room) {
      gate();
      link();
    }
    hooks.sync?.(room);
  }
  var relink = () => {
    if (room) link();
  };
  var share = () => {
    keep();
    gate();
    if (room) call("voiceState", set.m, set.d);
    tell2();
  };
  var join2 = (srv, ch) => call("joinVoice", srv, ch, { m: set.m, d: set.d });
  var leave2 = () => call("leaveVoice");
  function mute() {
    if (set.d) {
      set.d = false;
      set.m = false;
    } else set.m = !set.m;
    share();
  }
  function deafen() {
    set.d = !set.d;
    share();
  }
  var before = /* @__PURE__ */ new Map();
  var silence = (pub, off) => volume(pub, off ? 0 : (before.get(pub) ?? 1) < 0.2 ? 1 : before.get(pub) ?? 1);
  var volume = (pub, v3) => {
    const was = set.vol[pub] ?? 1;
    if (was > 0) before.set(pub, was);
    if (v3 === 1) delete set.vol[pub];
    else set.vol[pub] = v3;
    keep();
    link();
    tell2();
  };
  async function change(o4) {
    Object.assign(set, o4);
    keep();
    if ("noise" in o4) {
      held = null;
      now4.note = "";
      delete localStorage.noiseHeld;
    }
    if ("out" in o4 && ctx) await useSpeakers(ctx);
    if ("micVol" in o4) {
      chain?.level?.set(set.micVol);
      if (OWN) gate();
    }
    if ("outVol" in o4) {
      master2?.set(set.outVol);
      if (OWN) gate();
    }
    if ("ptt" in o4 || "key" in o4) {
      keys2();
      gate();
    }
    if (["mic", "noise", "echo", "level"].some((k2) => k2 in o4) && (room || now4.testing)) restart();
    tell2();
  }
  function keys2() {
    now4.held = false;
    call("talkKey", room && set.ptt && set.key ? set.key.vk : 0);
  }
  if (LINUX) {
    const on2 = (vk, down) => {
      if (!vk || !room || !set.ptt || set.key?.vk !== vk || now4.held === down) return;
      now4.held = down;
      gate();
      tell2();
    }, mouse = { 1: 4, 3: 5, 4: 6 };
    addEventListener("keydown", (e3) => on2(e3.keyCode, true), true);
    addEventListener("keyup", (e3) => on2(e3.keyCode, false), true);
    addEventListener("mousedown", (e3) => on2(mouse[e3.button], true), true);
    addEventListener("mouseup", (e3) => on2(mouse[e3.button], false), true);
    addEventListener("blur", () => on2(set.key?.vk, false));
  }
  host2.onKey((down) => {
    now4.held = down;
    gate();
    tell2();
  });
  host2.onHangup(() => {
    delete sessionStorage.voice;
    room = null;
    hooks.gone?.();
    hooks.sync?.(null);
    restart();
  });
  navigator.mediaDevices.addEventListener("devicechange", check);
  async function devices() {
    await scan();
    const f4 = (k2, kind2, word) => {
      const l3 = seen3.filter((d3) => d3.kind === kind2 && d3.deviceId !== "communications"), def = win && (k2 === "mic" ? win.mics.find((x3) => x3.id === win.mic) : win.outs.find((x3) => x3.id === win.out))?.name;
      const o4 = l3.filter((d3) => d3.deviceId === "default" || there2(k2, d3.deviceId)).map((d3) => ({ id: d3.deviceId === "default" ? "" : d3.deviceId, name: d3.deviceId === "default" ? (LINUX ? "System default" : "Windows default") + (def || d3.label ? ": " + (def || plain(d3.label)) : "") : d3.label.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/, "") || "Unnamed" }));
      const mine4 = o4.find((x3) => x3.id && x3.id === set[k2]);
      if (mine4 && set[k2 + "Name"] !== mine4.name) {
        set[k2 + "Name"] = mine4.name;
        keep();
      }
      if (set[k2] && o4.length && !o4.some((x3) => x3.id === set[k2])) o4.push({ id: set[k2], name: (set[k2 + "Name"] || word) + " (not connected)" });
      return o4;
    };
    return { mic: f4("mic", "audioinput", "Chosen microphone"), out: f4("out", "audiooutput", "Chosen speakers") };
  }
  async function test(on2) {
    if (on2 === now4.testing) return;
    now4.testing = on2;
    heard3 = howl = 0;
    watchWin();
    tell2();
    if (on2) {
      if (!chain?.ok || set.echo) await restart();
      if (!now4.testing) return;
      if (!chain?.ok) {
        now4.testing = false;
        if (!room) quiet();
      } else if (!timer) timer = setInterval(look2, 90);
    }
    if (now4.testing || room && !set.echo) gate();
    else await restart();
    tell2();
  }
  var heard3 = 0;
  function silent() {
    if (!chain?.ok) return "";
    const w2 = winMic(), name2 = w2?.name || plain(chain.track.label) || "Your microphone";
    if (w2 ? w2.mute : chain.track.muted) return `${name2} is muted. Press the mute button on the headset, or unmute it in the sound settings of ${OS}.`;
    if (!now4.testing) return "";
    if (howl >= 8) return "Your microphone hears your speakers, which makes it whistle, so the sound was stopped. Use headphones or turn the speakers down, then start the test again.";
    if (loud2(chain.raw) > 3e-4) heard3 = performance.now();
    else heard3 ||= performance.now();
    return performance.now() - heard3 > 3e3 ? `No sound comes from ${name2}. It may be muted: check the mute button on the headset, and the sound settings of ${OS}. Or choose another microphone above.` : "";
  }
  var levels2 = () => chain?.ok ? [loud2(chain.raw), loud2(chain.clean)] : [0, 0];
  async function facts() {
    const out = [];
    for (const p3 of others()) for (const id of p3.ids) {
      const pc2 = pcOf(room.srv, id);
      if (pc2) {
        for (const r3 of (await pc2.getStats()).values()) if ((r3.type === "inbound-rtp" || r3.type === "outbound-rtp") && r3.kind === "audio") {
          const c3 = (await pc2.getStats(null)).get(r3.codecId);
          out.push({ name: p3.name, type: r3.type, codec: c3?.mimeType, fmtp: c3?.sdpFmtpLine, bytes: r3.bytesSent ?? r3.bytesReceived, lost: r3.packetsLost, jitter: r3.jitterBufferDelay / r3.jitterBufferEmittedCount, level: r3.audioLevel, target: r3.targetBitrate, concealed: r3.concealedSamples, samples: r3.totalSamplesReceived });
        }
      }
    }
    return out;
  }
  window.sound = { notes, rings: () => rings, windows: (s3) => {
    win = s3;
    return check();
  }, win: () => win, lower, codecs: () => others().map((p3) => codecs(room.srv, p3.ids[0])), facts, now: now4, set, streams, passed, ears, chain: () => chain, ctx: () => ctx, master: () => master2, loud: loud2, meter };

  // app/src/ui/board.js
  var BASIC2 = false ? OLD : BASIC;
  var STOCK = false ? OLD : [...BASIC, ...OLD];
  var LIMIT = { s: 10, bytes: 4e5, name: 24, own: 48 };
  var set2 = { vol: 0.6, others: true, ...(() => {
    try {
      return JSON.parse(localStorage.board ?? "{}");
    } catch {
      return {};
    }
  })() };
  var keep2 = (o4) => {
    Object.assign(set2, o4);
    localStorage.board = JSON.stringify(set2);
    for (const x3 of live.values()) x3.gain.gain.value = set2.vol;
    tell3();
  };
  var subs4 = /* @__PURE__ */ new Set();
  var tell3 = () => {
    for (const f4 of subs4) f4();
  };
  var onBoard = (f4) => {
    subs4.add(f4);
    return () => subs4.delete(f4);
  };
  var now5 = { own: [], on: /* @__PURE__ */ new Map() };
  var ready2 = /* @__PURE__ */ new Map();
  var live = /* @__PURE__ */ new Map();
  var waiting2 = /* @__PURE__ */ new Map();
  var last2 = /* @__PURE__ */ new Map();
  var alone = null;
  var load2 = async () => {
    now5.own = await call("sounds");
    tell3();
  };
  load2();
  var OPUS = { codec: "opus", sampleRate: 48e3, numberOfChannels: 2 };
  async function pack(buf) {
    const out = [], enc = new AudioEncoder({ output: (c3) => {
      const d3 = new Uint8Array(c3.byteLength);
      c3.copyTo(d3);
      out.push(d3);
    }, error: (e3) => console.warn("sound", e3.message) });
    enc.configure({ ...OPUS, bitrate: 128e3 });
    const n4 = buf.length, a4 = buf.getChannelData(0), b = buf.getChannelData(Math.min(1, buf.numberOfChannels - 1)), STEP = 4800;
    for (let i3 = 0; i3 < n4; i3 += STEP) {
      const k2 = Math.min(STEP, n4 - i3), d3 = new Float32Array(k2 * 2);
      d3.set(a4.subarray(i3, i3 + k2));
      d3.set(b.subarray(i3, i3 + k2), k2);
      const x3 = new AudioData({ format: "f32-planar", sampleRate: 48e3, numberOfFrames: k2, numberOfChannels: 2, timestamp: Math.round(i3 / 0.048), data: d3 });
      enc.encode(x3);
      x3.close();
    }
    await enc.flush();
    enc.close();
    const all2 = new Uint8Array(out.reduce((s3, d3) => s3 + d3.length + 2, 0));
    let at2 = 0;
    for (const d3 of out) {
      all2[at2] = d3.length >> 8;
      all2[at2 + 1] = d3.length & 255;
      all2.set(d3, at2 + 2);
      at2 += d3.length + 2;
    }
    return all2;
  }
  async function unpack(all2) {
    if (!all2?.length || all2.length > LIMIT.bytes) throw new Error("size");
    const parts2 = [], max = LIMIT.s * 48e3 + 9600;
    let n4 = 0, bad = null;
    const dec = new AudioDecoder({ output: (d3) => {
      if (n4 < max) {
        const f4 = Array.from({ length: Math.min(2, d3.numberOfChannels) }, (_3, i3) => {
          const x3 = new Float32Array(d3.numberOfFrames);
          d3.copyTo(x3, { planeIndex: i3, format: "f32-planar" });
          return x3;
        });
        parts2.push(f4);
        n4 += d3.numberOfFrames;
      }
      d3.close();
    }, error: (e3) => {
      bad = e3;
    } });
    dec.configure(OPUS);
    for (let at3 = 0, i3 = 0; at3 + 2 < all2.length && i3 < 1200; i3++) {
      const k2 = all2[at3] << 8 | all2[at3 + 1];
      if (!k2 || at3 + 2 + k2 > all2.length) break;
      dec.decode(new EncodedAudioChunk({ type: "key", timestamp: i3 * 2e4, data: all2.subarray(at3 + 2, at3 + 2 + k2) }));
      at3 += 2 + k2;
    }
    await dec.flush().catch((e3) => {
      bad ??= e3;
    });
    if (dec.state !== "closed") dec.close();
    if (bad || !n4) throw bad ?? new Error("empty");
    const b = new AudioBuffer({ length: n4, numberOfChannels: 2, sampleRate: 48e3 });
    let at2 = 0;
    for (const f4 of parts2) {
      b.copyToChannel(f4[0], 0, at2);
      b.copyToChannel(f4[1] ?? f4[0], 1, at2);
      at2 += f4[0].length;
    }
    return level(b);
  }
  async function sound2(id) {
    if (ready2.has(id)) return ready2.get(id);
    const b = STOCK.find((x3) => x3.id === id), own = now5.own.some((x3) => x3.id === id);
    if (!b && !own) return null;
    const p3 = b ? b.make() : call("soundData", id).then((d3) => unpack(new Uint8Array(d3)));
    ready2.set(id, p3);
    p3.catch(() => ready2.delete(id));
    return p3;
  }
  function start2(who, buf, x3) {
    if (OWN && where()) {
      live.get(who)?.stop();
      const gone2 = () => {
        if (live.get(who) !== mine5) return;
        live.delete(who);
        now5.on.delete(who);
        tell3();
      }, vol = () => set.d ? 0 : Math.min(1, set2.vol * set.outVol), s4 = sound(buf, vol(), () => gone2()), mine5 = { gain: { gain: { set value(v3) {
        s4.volume(vol());
      } } }, stop: s4.stop };
      live.set(who, mine5);
      now5.on.set(who, { name: x3.name, emoji: x3.emoji });
      return tell3();
    }
    const m3 = mixer();
    let ctx2 = m3?.ctx, to = m3?.speakers;
    if (!ctx2) {
      alone ??= new AudioContext({ sampleRate: 48e3 });
      ctx2 = alone;
      to = ctx2.destination;
      useSpeakers(ctx2);
      ctx2.resume();
    }
    live.get(who)?.stop();
    const s3 = ctx2.createBufferSource(), gain = ctx2.createGain();
    s3.buffer = buf;
    gain.gain.value = set2.vol;
    s3.connect(gain).connect(to);
    s3.start();
    const mine4 = { gain, stop: () => {
      try {
        s3.onended = null;
        s3.stop();
      } catch {
      }
      gain.disconnect();
    } };
    live.set(who, mine4);
    now5.on.set(who, { name: x3.name, emoji: x3.emoji });
    s3.onended = () => {
      if (live.get(who) !== mine4) return;
      live.delete(who);
      now5.on.delete(who);
      gain.disconnect();
      if (!live.size && alone) {
        alone.close();
        alone = null;
      }
      tell3();
    };
    tell3();
  }
  var stop = (who) => {
    live.get(who)?.stop();
    live.delete(who);
    now5.on.delete(who);
    tell3();
  };
  var preview = async (x3, buf) => {
    const b = buf ?? await sound2(x3.id);
    if (b) start2("preview", b, x3);
  };
  var me3 = () => people().find((p3) => p3.me);
  async function play2(x3) {
    const p3 = me3();
    if (!p3?.b || p3.hush) return;
    const buf = await sound2(x3.id);
    if (!buf || !me3()) return;
    start2(p3.pub, buf, x3);
    for (const o4 of people()) if (!o4.me) for (const id of o4.ids) soundTo(where(), id, { k: "play", id: x3.id, name: x3.name, emoji: x3.emoji }).catch(() => {
    });
  }
  var person = (srv, peer) => where() === srv ? people().find((p3) => !p3.me && p3.ids.includes(peer)) : null;
  var text = (s3, n4) => typeof s3 === "string" ? [...s3.replace(/[\p{C}]/gu, "")].slice(0, n4).join("") : "";
  onSound(async (srv, peer, m3, bytes) => {
    const p3 = person(srv, peer);
    if (!p3) return;
    if (bytes) {
      const w2 = waiting2.get(peer + m3);
      waiting2.delete(peer + m3);
      if (!w2) return;
      try {
        const b2 = await unpack(bytes);
        ready2.set(m3, b2);
        for (const k2 of ready2.keys()) {
          if (ready2.size <= 80) break;
          if (!STOCK.some((x4) => x4.id === k2)) ready2.delete(k2);
        }
        const q = person(srv, peer);
        if (q?.b && !q.hush && set2.others && performance.now() - w2.at < (q.far ? 15e3 : 6e3)) start2(q.pub, b2, w2);
      } catch (e3) {
        console.warn("sound", e3.message);
      }
      return;
    }
    const stock = BASIC2.some((x4) => x4.id === m3?.id);
    if (m3?.k === "need" && (stock || now5.own.some((x4) => x4.id === m3.id))) {
      if (performance.now() - (last2.get(peer + m3.id) ?? -1e9) < 5e3) return;
      last2.set(peer + m3.id, performance.now());
      return bytesTo(srv, peer, stock ? await pack(await sound2(m3.id)) : new Uint8Array(await call("soundData", m3.id)), m3.id).catch(() => {
      });
    }
    if (m3?.k !== "play" || !p3.b || p3.hush || !set2.others || typeof m3.id !== "string" || !/^[\w-]{3,24}$/.test(m3.id)) return;
    const t3 = performance.now();
    if (t3 - (last2.get(peer) ?? -1e9) < 250) return;
    last2.set(peer, t3);
    const x3 = { name: text(m3.name, LIMIT.name) || "Sound", emoji: text(m3.emoji, 8) }, b = ready2.get(m3.id) ?? (STOCK.some((y3) => y3.id === m3.id) ? sound2(m3.id) : null);
    if (b) return start2(p3.pub, await b, x3);
    waiting2.set(peer + m3.id, { ...x3, at: t3 });
    soundTo(srv, peer, { k: "need", id: m3.id }).catch(() => {
    });
  }, (peer, id) => waiting2.has(peer + id));
  hooks.gone = () => {
    for (const k2 of [...live.keys()]) if (k2 !== "preview") stop(k2);
    waiting2.clear();
  };
  async function read2(file) {
    if (file.size > 6e7) throw new Error("This file is too large. Use one under 60 MB.");
    const c3 = new OfflineAudioContext(2, 1, 48e3);
    try {
      return await c3.decodeAudioData(await file.arrayBuffer());
    } catch {
      throw new Error("This file could not be read as a sound. MP3, WAV, OGG, M4A and FLAC work.");
    }
  }
  function cut(b, from2 = 0) {
    const n4 = Math.min(LIMIT.s * 48e3, b.length - Math.floor(from2 * 48e3)), o4 = new AudioBuffer({ length: Math.max(1, n4), numberOfChannels: 2, sampleRate: 48e3 }), soft = Math.min(480, n4 >> 2), more2 = from2 * 48e3 + n4 < b.length;
    for (let i3 = 0; i3 < 2; i3++) {
      const d3 = b.getChannelData(Math.min(i3, b.numberOfChannels - 1)).slice(Math.floor(from2 * 48e3), Math.floor(from2 * 48e3) + n4);
      for (let k2 = 0; k2 < soft; k2++) {
        if (from2 > 0) d3[k2] *= k2 / soft;
        if (more2) d3[n4 - 1 - k2] *= k2 / soft;
      }
      o4.copyToChannel(d3, i3);
    }
    return level(o4);
  }
  async function add(buf, name2, emoji) {
    const bytes = await pack(buf);
    await call("addSound", { name: name2, emoji }, bytes);
    await load2();
  }
  var change2 = async (id, o4) => {
    await call("changeSound", id, o4);
    await load2();
  };
  var drop = async (id) => {
    await call("dropSound", id);
    ready2.delete(id);
    await load2();
  };
  var nameOf = (f4) => [...f4.name.replace(/\.[^.]+$/, "").replace(/_+/g, " ")].slice(0, LIMIT.name).join("");
  var count = 0;
  async function readMany(files, had = 0, step2 = () => {
  }) {
    const room4 = Math.max(0, LIMIT.own - now5.own.length - had), list = [], bad = [];
    for (const [i3, file] of files.slice(0, room4).entries()) {
      step2(i3 + 1, Math.min(files.length, room4));
      try {
        const b = await read2(file);
        list.push({ n: ++count, file, name: nameOf(file), emoji: "\u{1F50A}", all: b.duration, from: 0, buf: cut(b), err: "" });
      } catch (e3) {
        bad.push(`${file.name}: ${e3.message}`);
      }
    }
    if (files.length > room4) bad.push(`There is room for ${LIMIT.own} sounds, so ${files.length - room4} ${files.length - room4 === 1 ? "file was" : "files were"} left out.`);
    return { list, bad };
  }
  var from = async (x3, at2) => ({ ...x3, from: at2, buf: cut(await read2(x3.file), at2) });
  async function addMany(list) {
    const left = [];
    for (const x3 of list) try {
      await add(x3.buf, x3.name, x3.emoji);
    } catch (e3) {
      left.push({ ...x3, err: e3.message });
    }
    return left;
  }
  window.board = { OLD, read: read2, now: now5, set: set2, live, ready: ready2, BASIC: BASIC2, play: play2, preview, pack, unpack, sound: sound2 };

  // android/core/calls.js
  var calls_exports = {};
  __export(calls_exports, {
    onCall: () => onCall,
    outputs: () => outputs,
    sync: () => sync2,
    useOutput: () => useOutput,
    voice: () => voice_exports
  });
  var plug = () => window.Capacitor?.Plugins?.Call;
  var room2 = null;
  var shown2 = null;
  var outs = { list: [], now: null };
  var subs5 = /* @__PURE__ */ new Set();
  var tell4 = () => {
    for (const f4 of subs5) f4();
  };
  var onCall = (f4) => {
    subs5.add(f4);
    return () => subs5.delete(f4);
  };
  var outputs = () => outs;
  async function useOutput(kind2) {
    outs = await plug().use({ kind: kind2 });
    tell4();
  }
  var what = () => room2 && { title: "In a call", text: [room2.name, room2.server].filter(Boolean).join(" \xB7 "), muted: !!(set.m || set.d) };
  async function keep3() {
    const w2 = what(), k2 = JSON.stringify(w2);
    if (k2 === shown2) return;
    const was = shown2;
    shown2 = k2;
    try {
      if (!w2) {
        await plug()?.stop();
        outs = { list: [], now: null };
      } else if (!was || was === "null") outs = await plug().start({ ...w2, mic: true }) ?? outs;
      else await plug().update(w2);
    } catch (e3) {
      console.warn("call service", e3.message);
      shown2 = null;
    }
    tell4();
  }
  function sync2(v3) {
    room2 = v3 ?? null;
    sync(v3);
    keep3();
  }
  onSound2(keep3);
  plug()?.addListener("action", ({ act }) => {
    if (act === "mute") mute();
    else if (act === "leave") leave2().catch(() => {
    });
  });
  plug()?.addListener("outputs", (o4) => {
    outs = o4;
    tell4();
  });

  // android/core/streams.js
  var streams_exports = {};
  __export(streams_exports, {
    MOBILE: () => MOBILE,
    checkH264: () => checkH264,
    full: () => full,
    mobileStreams: () => mobileStreams,
    now: () => now7,
    onStreams: () => onStreams,
    set: () => set4,
    video: () => video_exports
  });

  // app/src/ui/video.js
  var video_exports = {};
  __export(video_exports, {
    camOf: () => camOf,
    camWhy: () => camWhy,
    camera: () => camera,
    change: () => change3,
    darkWhy: () => darkWhy,
    helping: () => helping,
    hush: () => hush,
    keep: () => keep4,
    limit: () => limit,
    looking: () => looking,
    now: () => now6,
    onVideo: () => onVideo,
    openCam: () => openCam,
    quality: () => quality,
    reach: () => reach,
    recam: () => recam,
    screenOf: () => screenOf,
    set: () => set3,
    share: () => share2,
    showsH264: () => showsH264,
    sources: () => sources,
    stop: () => stop2,
    unwatch: () => unwatch,
    viewers: () => viewers,
    watch: () => watch,
    watchSoon: () => watchSoon,
    watched: () => watched
  });

  // app/src/ui/frozen.js
  var far = (a4, b, limit2, many2) => {
    if (a4.length !== b.length) return true;
    let n4 = 0;
    for (let i3 = 0; i3 < a4.length; i3++) if (Math.abs(a4[i3] - b[i3]) > limit2 && ++n4 >= many2) return true;
    return false;
  };
  var Frozen = class {
    /** `frame()` gives the picture that is sent, or null when no new one came. `source()` gives a small fresh look, or null. `repair()` starts the capture again. */
    constructor({ frame: frame2, source, repair }) {
      Object.assign(this, { frame: frame2, source, repair });
      this.sent = null;
      this.fresh();
    }
    fresh() {
      this.seen = null;
      this.hits = this.tries = this.calm = 0;
    }
    async moved() {
      const f4 = await this.frame();
      if (!f4 || this.sent && !far(f4, this.sent, 2, 1)) return false;
      this.sent = f4;
      this.fresh();
      return true;
    }
    /** One look. Answers how many milliseconds to wait until the next one. */
    async step() {
      if (await this.moved() || !this.sent) return 2e3;
      const t3 = await this.source();
      if (!t3) return 4e3;
      if (!this.seen) {
        this.seen = t3;
        return 2e3;
      }
      if (!far(t3, this.seen, 24, 8)) return Math.min(1e4, 2e3 + 1e3 * this.calm++);
      if (await this.moved()) return 2e3;
      if (++this.hits < 2) return 1e3;
      if (this.tries >= 5) return 1e4;
      this.hits = 0;
      this.seen = null;
      this.tries++;
      await this.repair();
      return 3e3 * this.tries;
    }
  };

  // app/src/ui/steps.js
  var STEPS = [
    { h: 1440, fps: 60, max: 14e6, min: 55e5 },
    { h: 1440, fps: 30, max: 9e6, min: 35e5 },
    { h: 1080, fps: 60, max: 8e6, min: 3e6 },
    { h: 1080, fps: 30, max: 5e6, min: 2e6 },
    { h: 720, fps: 60, max: 45e5, min: 16e5 },
    { h: 720, fps: 30, max: 3e6, min: 1e6 },
    { h: 480, fps: 30, max: 14e5, min: 45e4 },
    { h: 360, fps: 30, max: 7e5, min: 2e5 },
    { h: 270, fps: 15, max: 3e5, min: 0 }
  ];
  function steps(h3, fps) {
    const i3 = STEPS.findIndex((s3) => s3.h === h3 && s3.fps === fps);
    return STEPS.slice(i3).filter((s3) => s3.fps === fps || s3.fps < fps && s3.h <= 720);
  }
  var step = (list, room4) => {
    const i3 = list.findIndex((s3) => room4 >= s3.min * 1.15);
    return i3 < 0 ? list.length - 1 : i3;
  };
  var CAM = [[180, 2e5], [270, 35e4], [360, 6e5], [540, 11e5], [720, 19e5], [1080, 35e5], [1440, 6e6]].map(([h3, max]) => ({ h: h3, max, fps: 30 }));
  var camStep = (px) => CAM.find((c3) => c3.h >= px * 0.9) ?? CAM.at(-1);

  // app/src/ui/video.js
  var read3 = () => {
    try {
      return JSON.parse(localStorage.video ?? "{}");
    } catch {
      return {};
    }
  };
  var set3 = { h: 1080, fps: 60, sound: true, cam: "", camH: 720, pass: true, ...read3() };
  var keep4 = (o4) => {
    Object.assign(set3, o4);
    localStorage.video = JSON.stringify(set3);
    tell5();
  };
  var helping = (on2) => {
    keep4({ pass: on2 });
    if (room3) {
      ask3();
      feed();
    }
  };
  var subs6 = /* @__PURE__ */ new Set();
  var tell5 = () => {
    for (const f4 of subs6) f4();
  };
  var onVideo = (f4) => {
    subs6.add(f4);
    return () => subs6.delete(f4);
  };
  var now6 = { dark: { pic: "", snd: "" }, screen: null, cam: null, picks: /* @__PURE__ */ new Set(), problem: "", slow: [] };
  var room3 = null;
  var seen4 = false;
  var front = true;
  var height = 0;
  var timer2 = null;
  var av1 = { make: false, show: false };
  var remote = /* @__PURE__ */ new Map();
  var asks = /* @__PURE__ */ new Map();
  var told = /* @__PURE__ */ new Map();
  var lines3 = /* @__PURE__ */ new Map();
  var say2 = (what2) => {
    now6.problem = what2;
    tell5();
  };
  var able = async (f4, type) => {
    try {
      const r3 = await navigator.mediaCapabilities[f4]({ type: "webrtc", video: { contentType: type, width: 1920, height: 1080, bitrate: 8e6, framerate: 60 } });
      return r3.supported && r3.powerEfficient;
    } catch {
      return false;
    }
  };
  var ready3 = Promise.all([able("encodingInfo", "video/AV1"), able("decodingInfo", "video/AV1")]).then(([make, show]) => {
    av1 = { make, show };
  });
  var others2 = () => room3?.people.filter((p3) => !p3.me) ?? [];
  var mine3 = () => room3?.people.find((p3) => p3.me);
  var watched = () => others2().filter((p3) => p3.s && now6.picks.has(p3.pub));
  var viewers = (pub) => {
    const o4 = room3?.people.find((p3) => p3.pub === pub);
    if (!o4) return [];
    return o4.me ? audience() : room3.people.filter((p3) => p3 !== o4 && (p3.me || !o4.e ? p3.w.includes(pub) : o4.e.includes(p3.pub)));
  };
  var audience = () => now6.screen ? others2().filter((p3) => p3.far ? p3.w.includes(mine3()?.pub) : p3.ids.some((id) => wish(id).s > 0 && !wish(id).f)) : [];
  var heads = "";
  function count2() {
    const l3 = audience().map((p3) => p3.pub).sort(), key2 = l3.join();
    if (room3 && key2 !== heads) {
      heads = key2;
      call("seenBy", l3).catch(() => {
        heads = "?";
      });
      tell5();
    }
  }
  var got2 = (kind2, p3) => p3.far ? [remote.get(`far ${kind2}${room3?.srv}${p3.fid} ${routes.get(p3.fid)?.by}`)] : p3.ids.map((id) => remote.get(kind2 + room3?.srv + id));
  var screenOf = (p3) => got2("screen", p3).find((s3) => s3?.getVideoTracks().length) ?? null;
  var camOf = (p3) => p3.me ? now6.cam?.stream ?? null : got2("cam", p3).find((s3) => s3?.getVideoTracks().length) ?? null;
  var watch = (pub, add2) => {
    if (!add2) now6.picks.clear();
    now6.picks.add(pub);
    picked();
  };
  var unwatch = (pub) => {
    now6.picks.delete(pub);
    picked();
  };
  var soon = null;
  var watchSoon = (pub) => {
    soon = { pub, until: Date.now() + 15e3 };
    wished();
  };
  var wished = () => {
    if (!soon) return;
    if (Date.now() > soon.until) {
      soon = null;
      return;
    }
    if (others2().some((p3) => p3.pub === soon.pub && p3.s)) {
      const { pub } = soon;
      soon = null;
      watch(pub, false);
    }
  };
  var picked = () => {
    ask3();
    post2();
    relink();
    tell5();
  };
  var posted = "";
  function post2() {
    const l3 = watched().map((p3) => p3.pub).sort(), key2 = l3.join();
    if (room3 && key2 !== posted) {
      posted = key2;
      call("watching", l3).catch(() => {
        posted = "?";
      });
    }
  }
  var looking = (on2, h3 = 0) => {
    seen4 = on2;
    height = Math.round(h3 * devicePixelRatio);
    ask3();
  };
  var most = 0;
  var limit = (h3) => {
    most = Number(h3) || 0;
    ask3();
  };
  var h264 = true;
  var showsH264 = (on2) => {
    h264 = on2 !== false;
    ask3();
  };
  function ask3() {
    if (!room3) return;
    const w2 = new Set(watched()), far2 = /* @__PURE__ */ new Map(), { take, no } = grants();
    const want = (p3) => ({ s: w2.has(p3) ? seen4 && front && most >= 0 ? 2 : 1 : 0, c: seen4 && front && p3.c ? Math.max(1, height) : 0 });
    for (const p3 of others2()) if (p3.far) {
      const m3 = want(p3), by = route(p3, m3);
      if (by) far2.set(by, { ...far2.get(by), [p3.fid]: m3 });
    }
    for (const p3 of others2()) for (const id of p3.ids) {
      const own = p3.far ? { s: 0, c: 0 } : want(p3), on2 = take.filter((x3) => x3.from === id), s3 = Math.max(0, ...on2.map((x3) => x3.s ?? 0)), c3 = Math.max(0, ...on2.map((x3) => x3.c ?? 0));
      const m3 = { s: Math.max(own.s, s3), c: Math.max(own.c, c3), a: av1.show, ...!own.s && s3 ? { f: 1 } : {}, ...set3.pass ? { p: 1 } : {}, ...most > 0 ? { h: most } : {}, ...h264 ? {} : { x: 1 }, ...far2.has(id) ? { far: far2.get(id) } : {}, ...no.has(id) ? { no: no.get(id) } : {} }, key2 = JSON.stringify(m3);
      if (told.get(id) !== key2 && pcOf(room3.srv, id)) {
        told.set(id, key2);
        watchTo(room3.srv, id, m3).catch(() => told.delete(id));
      }
    }
  }
  var much = (m3) => ({ s: m3?.s === 2 ? 2 : m3?.s === 1 ? 1 : 0, c: Number.isFinite(m3?.c) ? Math.max(0, Math.min(4320, m3.c)) : 0 });
  onWatch((srv, peer, m3) => {
    if (m3 === null) {
      asks.delete(srv + peer);
      told.delete(peer);
    } else asks.set(srv + peer, { ...much(m3), h: Number.isFinite(m3?.h) && m3.h >= 144 ? Math.min(4320, m3.h) : 0, x: m3?.x === 1, a: m3?.a === true, f: m3?.f === 1, p: m3?.p === 1, far: m3?.far && typeof m3.far === "object" ? Object.entries(m3.far).slice(0, 20).map(([id, x3]) => [id, much(x3)]) : [] });
    if (Array.isArray(m3?.no)) for (const id of m3.no.slice(0, 20)) {
      const r3 = routes.get(id);
      if (r3?.by === peer) {
        r3.no.set(peer, performance.now());
        r3.by = null;
      }
    }
    if (room3?.srv === srv) {
      ask3();
      feed();
      count2();
      tell5();
    }
  });
  var routes = /* @__PURE__ */ new Map();
  var wraps = /* @__PURE__ */ new Map();
  var AGAIN = 3e4;
  var SLOW = 12e3;
  var MOST = 3;
  var ways = (p3) => (p3.ways ?? []).filter((id) => asks.get(room3?.srv + id)?.p);
  var reach = (p3) => !p3.far || ways(p3).length > 0;
  function route(p3, m3) {
    if (!m3.s && !m3.c) {
      routes.delete(p3.fid);
      return null;
    }
    const t3 = performance.now(), r3 = routes.get(p3.fid) ?? { by: null, at: 0, no: /* @__PURE__ */ new Map() };
    routes.set(p3.fid, r3);
    const has = (kind2) => remote.get(`far ${kind2}${room3.srv}${p3.fid} ${r3.by}`)?.getVideoTracks().length;
    if (r3.by && ((!m3.s || has("screen")) && (!m3.c || has("cam")))) r3.at = t3;
    else if (r3.by && t3 - r3.at > SLOW) {
      r3.no.set(r3.by, t3);
      r3.by = null;
    }
    const l3 = ways(p3).filter((id) => !(t3 - r3.no.get(id) < AGAIN));
    if (!l3.includes(r3.by)) {
      r3.by = l3[0] ?? null;
      r3.at = t3;
    }
    return r3.by;
  }
  function grants() {
    const take = [], no = /* @__PURE__ */ new Map();
    if (!room3) return { take, no };
    const direct = new Map(others2().filter((p3) => !p3.far).flatMap((p3) => p3.ids.map((id) => [id, p3])));
    for (const to of direct.keys()) for (const [from2, x3] of asks.get(room3.srv + to)?.far ?? []) {
      const p3 = direct.get(from2);
      if (!p3 || from2 === to) continue;
      for (const [k2, kind2, on2] of [["s", "screen", p3.s], ["c", "cam", p3.c]]) if (x3[k2] && on2) {
        if (set3.pass && take.length < MOST) take.push({ to, from: from2, kind: kind2, [k2]: x3[k2] });
        else if (!no.get(to)?.includes(from2)) no.set(to, [...no.get(to) ?? [], from2]);
      }
    }
    return { take, no };
  }
  function pass() {
    const { take } = grants(), used = /* @__PURE__ */ new Set(), list = [];
    for (const x3 of take) {
      const s3 = remote.get(x3.kind + room3.srv + x3.from), v3 = s3?.getVideoTracks()[0];
      if (!v3) continue;
      const k2 = x3.kind + x3.from, snd = s3.getAudioTracks()[0], key2 = [v3.id, snd?.id];
      let w2 = wraps.get(k2);
      if (!w2 || w2.key.join() !== key2.join() || w2.ctx !== mixing()) {
        w2?.stop();
        const t3 = snd ? tap(s3) : null;
        w2 = { key: key2, ctx: mixing(), stream: new MediaStream([v3, ...t3 ? [t3.track] : []]), stop: () => t3?.stop() };
        wraps.set(k2, w2);
      }
      used.add(k2);
      list.push({ ...x3, stream: w2.stream });
    }
    if (room3) passPictures(room3.srv, list);
    for (const [k2, w2] of wraps) if (!used.has(k2)) {
      w2.stop();
      wraps.delete(k2);
    }
    for (const x3 of list) for (const snd of pcOf(room3.srv, x3.to)?.getSenders() ?? []) if (snd.track && x3.stream.getTracks().includes(snd.track)) adjust(snd, (e3, p3) => {
      if (snd.track.kind === "audio") {
        e3.active = x3.s > 0;
        e3.maxBitrate = 128e3;
        return;
      }
      const q = x3.kind === "screen" ? STEPS.find((s3) => s3.h === 720 && s3.fps === 30) : camStep(Math.min(x3.c, 540)), src = snd.track.getSettings().height || (x3.kind === "screen" ? others2().find((o4) => o4.ids.includes(x3.from))?.s?.[0] : 0) || q.h;
      e3.active = x3.kind === "screen" ? x3.s === 2 : true;
      e3.maxBitrate = q.max;
      e3.maxFramerate = q.fps;
      e3.scaleResolutionDownBy = Math.max(1, src / q.h);
      p3.degradationPreference = "maintain-framerate";
      const codec = pickCodec(p3.codecs ?? [], asks.get(room3.srv + x3.to)?.a, asks.get(room3.srv + x3.to)?.x);
      if (codec) e3.codec = codec;
    });
  }
  onShown((srv, by, kind2, of, s3) => {
    if (kind2) remote.set(`far ${kind2}${srv}${of} ${by}`, s3);
    else for (const k2 of [...remote.keys()]) if (k2.startsWith("far ") && k2.includes(srv) && k2.endsWith(" " + by)) remote.delete(k2);
    relink();
    tell5();
  });
  onSettled(() => room3 && feed());
  host2.onFront((on2) => {
    front = on2;
    ask3();
  });
  onStream("screen", (srv, peer, s3) => {
    s3 ? remote.set("screen" + srv + peer, s3) : remote.delete("screen" + srv + peer);
    relink();
    tell5();
  });
  onStream("cam", (srv, peer, s3) => {
    s3 ? remote.set("cam" + srv + peer, s3) : remote.delete("cam" + srv + peer);
    tell5();
  });
  var wish = (id) => asks.get(room3.srv + id) ?? { s: 0, c: 0, a: false };
  function feed() {
    if (!room3) return;
    const ids = others2().flatMap((p3) => p3.ids);
    for (const [kind2, own, want] of [["screen", now6.screen, "s"], ["cam", now6.cam, "c"]]) {
      for (const id of ids) if (own && wish(id)[want]) own.to.add(id);
      sendTo(kind2, room3.srv, own ? ids.filter((id) => own.to.has(id)) : [], own?.stream ?? null);
    }
    for (const id of ids) tune(id);
    pass();
  }
  var line2 = (id) => {
    let l3 = lines3.get(id);
    if (!l3) lines3.set(id, l3 = { at: 0, since: performance.now(), bad: 0, good: 0, pause: 6, up: 0, last: {} });
    return l3;
  };
  var adjust = (snd, f4) => {
    const p3 = snd.getParameters(), e3 = p3.encodings?.[0];
    if (!e3 || !p3.codecs?.length) return;
    const was = JSON.stringify([e3, p3.degradationPreference]);
    e3.priority = e3.networkPriority = "low";
    f4(e3, p3);
    if (JSON.stringify([e3, p3.degradationPreference]) !== was) snd.setParameters(p3).catch((x3) => {
      if (x3.name !== "InvalidStateError") console.warn("quality", x3.message);
    });
  };
  var at = (id, list) => {
    const w2 = wish(id), up = (f4) => {
      const i3 = list.findIndex(f4);
      return i3 < 0 ? list.length - 1 : i3;
    };
    return Math.max(line2(id).at, w2.f ? up((s3) => s3.h <= 720 && s3.fps <= 30) : 0, w2.h ? up((s3) => s3.h <= w2.h) : 0);
  };
  var banned = false;
  function tune(id) {
    const pc2 = pcOf(room3.srv, id);
    if (!pc2) return;
    const w2 = wish(id);
    for (const snd of pc2.getSenders()) {
      const t3 = snd.track, scr = t3 && now6.screen?.stream.getTracks().includes(t3), cam = t3 && now6.cam?.stream.getTracks().includes(t3);
      if (!scr && !cam) continue;
      const p3 = snd.getParameters(), e3 = p3.encodings?.[0];
      if (!e3 || !p3.codecs?.length) continue;
      const was = JSON.stringify([e3, p3.degradationPreference]);
      e3.priority = e3.networkPriority = "low";
      if (t3.kind === "audio") {
        e3.active = w2.s > 0;
        e3.maxBitrate = 16e4;
      } else {
        const src = t3.getSettings().height || (scr ? now6.screen.h : set3.camH), q = scr ? ((l3) => l3[at(id, l3)])(steps(now6.screen.h, now6.screen.fps)) : camStep(w2.c);
        e3.active = scr ? w2.s === 2 : w2.c > 0;
        e3.maxBitrate = q.max;
        e3.maxFramerate = q.fps;
        e3.scaleResolutionDownBy = Math.max(1, src / q.h);
        p3.degradationPreference = "maintain-framerate";
        const codec = pickCodec(p3.codecs ?? [], w2.a, w2.x);
        if (codec) e3.codec = codec;
      }
      if (JSON.stringify([e3, p3.degradationPreference]) !== was) snd.setParameters(p3).catch((x3) => {
        if (x3.name !== "InvalidStateError") console.warn("quality", x3.message);
      });
    }
  }
  function pickCodec(l3, shows2, noH2642) {
    const a4 = av1.make && (shows2 || noH2642) && !banned && l3.find((c3) => c3.mimeType === "video/AV1"), h3 = noH2642 ? l3.filter((c3) => c3.mimeType === "video/VP8") : l3.filter((c3) => c3.mimeType === "video/H264" && /packetization-mode=1/.test(c3.sdpFmtpLine)), x3 = a4 || h3.find((c3) => /profile-level-id=64/.test(c3.sdpFmtpLine)) || h3[0];
    return x3 ? { mimeType: x3.mimeType, clockRate: x3.clockRate, ...x3.sdpFmtpLine ? { sdpFmtpLine: x3.sdpFmtpLine } : {} } : null;
  }
  async function again(pc2, track, id) {
    const snd = pc2.getSenders().find((x3) => x3.track?.id === track), p3 = snd?.getParameters();
    if (!p3?.encodings?.[0]?.active) return;
    p3.encodings[0].active = false;
    await snd.setParameters(p3).catch(() => {
    });
    if (room3) tune(id);
  }
  async function watchLines() {
    if (!room3) return;
    ask3();
    feed();
    count2();
    const slow = [];
    if (now6.screen) for (const p3 of others2()) for (const id of p3.ids) {
      const pc2 = pcOf(room3.srv, id), l3 = line2(id);
      if (!pc2 || wish(id).s !== 2) {
        l3.last = {};
        l3.since = performance.now();
        continue;
      }
      const st = [...(await pc2.getStats()).values()], own = new Set(now6.screen?.stream.getVideoTracks().map((t3) => t3.id)), src = st.find((x3) => x3.type === "media-source" && own.has(x3.trackIdentifier)), out = src && st.find((x3) => x3.type === "outbound-rtp" && x3.mediaSourceId === src.id), pair = st.find((x3) => x3.type === "candidate-pair" && x3.nominated && x3.availableOutgoingBitrate);
      if (!out || !now6.screen) continue;
      const list = steps(now6.screen.h, now6.screen.fps), q = list[at(id, list)], frames = out.framesEncoded - (l3.last.n ?? out.framesEncoded), ms = frames > 0 ? (out.totalEncodeTime - l3.last.t) * 1e3 / frames : 0;
      l3.last = { n: out.framesEncoded, t: out.totalEncodeTime };
      l3.room = pair?.availableOutgoingBitrate ?? 0;
      l3.why = out.qualityLimitationReason;
      l3.codec = st.find((x3) => x3.id === out.codecId)?.mimeType;
      l3.ms = ms;
      l3.soft = out.powerEfficientEncoder === false && (l3.codec !== "video/AV1" || av1.make) ? (l3.soft ?? 0) + 1 : 0;
      if (out.powerEfficientEncoder) l3.tries = 0;
      if (l3.soft >= 2 && (l3.tries ?? 0) < 3) {
        l3.soft = 0;
        l3.tries = (l3.tries ?? 0) + 1;
        await again(pc2, src.trackIdentifier, id);
        if (!now6.screen || !room3) return;
      }
      const busy2 = ms > 850 / q.fps || l3.why === "cpu", thin = l3.why === "bandwidth" && l3.room < q.min;
      if (performance.now() - l3.since < 5e3) {
        if (l3.at) slow.push(p3.name);
        continue;
      }
      l3.bad = busy2 || thin ? l3.bad + 1 : 0;
      l3.good = !busy2 && l3.at && l3.room > Math.max(q.max * 0.8, list[l3.at - 1].min * 1.2) ? l3.good + 1 : 0;
      if (l3.bad >= 3) {
        l3.bad = l3.good = 0;
        l3.since = performance.now();
        if (busy2 && l3.codec === "video/AV1" && !banned) {
          banned = true;
          feed();
        } else if (l3.at < list.length - 1) {
          if (performance.now() - l3.up < 2e4) l3.pause = Math.min(60, l3.pause * 2);
          l3.at = busy2 ? l3.at + 1 : Math.max(l3.at + 1, step(list, l3.room));
          tune(id);
        }
      } else if (l3.at && l3.good >= l3.pause) {
        l3.at--;
        l3.good = 0;
        l3.up = l3.since = performance.now();
        tune(id);
      }
      if (l3.at) slow.push(p3.name);
    }
    if (slow.join() !== now6.slow.join()) {
      now6.slow = slow;
    }
    tell5();
  }
  var tellRoom = () => call("videoState", now6.screen ? [now6.screen.h, now6.screen.fps] : null, !!now6.cam, !!now6.dark.pic);
  var darkWhy = () => {
    const { pic, snd } = now6.dark;
    return !now6.screen ? "" : pic ? `${pic} is open, so viewers see a black screen${now6.screen.sound ? " and hear no computer sound" : ""}. Streaming services cannot be shared. YouTube, Twitch, Bilibili and other free sites can.` : snd && now6.screen.sound && !now6.screen.quiet ? `Your computer sound is off for viewers while ${snd} is open.` : "";
  };
  var shade = () => {
    const s3 = now6.screen;
    if (s3) for (const t3 of s3.stream.getTracks()) t3.enabled = t3.kind === "video" ? !now6.dark.pic : !s3.quiet && !now6.dark.snd;
  };
  var protect = async (id) => {
    const d3 = await call("protect", id);
    now6.dark = d3;
  };
  var open5 = () => {
    now6.dark = { pic: "", snd: "" };
    call("protect", null).catch(() => {
    });
  };
  host2.onProtect((d3) => {
    if (!now6.screen) return;
    const was = now6.dark.pic;
    now6.dark = d3;
    shade();
    tell5();
    if (!was !== !d3.pic && now6.screen.told) tellRoom().catch(() => {
    });
  });
  var sources = () => call("sources");
  var size = (h3, fps) => ({ width: { max: Math.round(h3 * 32 / 9) }, height: { max: h3 }, frameRate: { ideal: fps, max: fps } });
  var heard4 = /* @__PURE__ */ new Set();
  async function otherSound() {
    if (!await call("shareSound", true)) return null;
    for (let i3 = 0; i3 < 40; i3++) {
      const d3 = (await navigator.mediaDevices.enumerateDevices()).find((x3) => x3.kind === "audioinput" && x3.label.includes(OWN_SOUND));
      if (!d3) {
        await new Promise((r3) => setTimeout(r3, 100));
        continue;
      }
      const t3 = (await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: d3.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } })).getAudioTracks()[0];
      heard4.add(t3);
      return t3;
    }
    if (!heard4.size) call("shareSound", false).catch(() => {
    });
    return null;
  }
  async function grab(source, h3, fps, sound3, quiet2) {
    const extra = LINUX && sound3;
    if (extra) sound3 = false;
    await call("pickSource", source.id, sound3);
    try {
      const x3 = await navigator.mediaDevices.getDisplayMedia({ video: size(h3, fps), audio: sound3 ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } : false });
      if (extra) {
        const t3 = await otherSound().catch((e3) => {
          console.warn("sound", e3.message);
          return null;
        });
        if (t3) x3.addTrack(t3);
        else if (!quiet2) say2("The picture is shared without the computer sound. It needs PipeWire with its tools (pipewire-utils or pipewire-bin).");
      }
      for (const t3 of x3.getTracks()) t3.enabled = false;
      return x3;
    } catch (e3) {
      console.warn("screen", e3.name, e3.message);
      if (!quiet2) say2(/audio/i.test(e3.message) ? "The computer sound could not be captured. Try again without it." : source.portal ? "Nothing was shared. Choose a screen or window when Linux asks." : "This screen or window could not be shared. Try another one.");
      return null;
    }
  }
  async function share2(source, { h: h3, fps, sound: sound3 }) {
    say2("");
    await ready3;
    const r0 = room3;
    if (!r0) return;
    const stream = await grab(source, h3, fps, sound3);
    if (!stream) return;
    if (room3?.srv !== r0.srv || room3.ch !== r0.ch) return end2(stream);
    stop2("screen", true);
    await protect(source.id);
    if (room3?.srv !== r0.srv || room3.ch !== r0.ch) {
      open5();
      return end2(stream);
    }
    const v3 = stream.getVideoTracks()[0];
    v3.contentHint = "motion";
    if (stream.getAudioTracks()[0]) stream.getAudioTracks()[0].contentHint = "music";
    banned = false;
    lines3.clear();
    now6.screen = { stream, h: h3, fps, sound: !!stream.getAudioTracks().length, source, name: source.name, to: /* @__PURE__ */ new Set() };
    v3.onended = () => now6.screen?.stream === stream && stop2("screen");
    shade();
    try {
      await tellRoom();
    } catch (e3) {
      stop2("screen", true);
      return say2(e3.message);
    }
    if (now6.screen?.stream === stream) now6.screen.told = true;
    tick();
    feed();
    tell5();
    guard();
  }
  var pause = (ms) => new Promise((r3) => setTimeout(r3, ms));
  var small = new OffscreenCanvas(320, 180).getContext("2d", { willReadFrequently: true });
  async function frame(track) {
    if (track?.readyState !== "live") return null;
    const r3 = new MediaStreamTrackProcessor({ track, maxBufferSize: 1 }).readable.getReader();
    try {
      const x3 = await Promise.race([r3.read(), pause(700)]);
      if (!x3?.value) return null;
      small.drawImage(x3.value, 0, 0, 320, 180);
      x3.value.close();
      return small.getImageData(0, 0, 320, 180).data;
    } finally {
      r3.cancel().catch(() => {
      });
    }
  }
  async function guard() {
    const s3 = now6.screen;
    if (!s3 || s3.guarded) return;
    s3.guarded = true;
    const f4 = new Frozen({ frame: () => frame(now6.screen === s3 ? s3.stream.getVideoTracks()[0] : null), source: () => call("glance", s3.source.id), repair: async () => {
      if (now6.screen !== s3) return;
      console.warn("the capture stood still and starts again");
      s3.repaired = (s3.repaired ?? 0) + 1;
      await change3(null, false, true);
    } });
    for (let ms = 2e3; now6.screen === s3; ) {
      await pause(ms);
      if (now6.dark.pic) {
        f4.sent = null;
        f4.fresh();
        ms = 2e3;
      } else if (now6.screen === s3) ms = await f4.step().catch((e3) => {
        console.warn("guard", e3.message);
        return 5e3;
      });
    }
  }
  async function change3(source, sound3 = false, quiet2 = false) {
    const s3 = now6.screen;
    if (!s3) return;
    source ??= s3.source;
    const o4 = { h: s3.h, fps: s3.fps, sound: sound3 || s3.sound };
    if (sound3 && !s3.sound) return share2(source, o4);
    if (!quiet2) say2("");
    const fresh = await grab(source, s3.h, s3.fps, false, quiet2);
    if (!fresh) return;
    if (now6.screen !== s3) return end2(fresh);
    const dark = now6.dark.pic;
    await protect(source.id);
    if (now6.screen !== s3) {
      if (!now6.screen) open5();
      return end2(fresh);
    }
    const was = s3.stream.getVideoTracks()[0], v3 = fresh.getVideoTracks()[0];
    v3.contentHint = "motion";
    was.onended = null;
    v3.onended = () => now6.screen === s3 && stop2("screen");
    s3.stream.addTrack(v3);
    s3.stream.removeTrack(was);
    Object.assign(s3, { source, name: source.name });
    shade();
    was.enabled = false;
    banned = false;
    lines3.clear();
    if (!dark !== !now6.dark.pic) tellRoom().catch(() => {
    });
    try {
      await swapTrack("screen", was, v3);
    } catch (e3) {
      console.warn("switch", e3.message);
      was.stop();
      return now6.screen === s3 ? share2(source, o4) : void 0;
    }
    was.stop();
    if (now6.screen !== s3) return;
    feed();
    tell5();
  }
  function hush(off) {
    const s3 = now6.screen;
    if (!s3) return;
    s3.quiet = off;
    shade();
    tell5();
  }
  async function quality(o4) {
    const s3 = now6.screen;
    if (!s3) return;
    Object.assign(s3, o4);
    lines3.clear();
    await s3.stream.getVideoTracks()[0].applyConstraints(size(s3.h, s3.fps)).catch((e3) => console.warn("size", e3.message));
    feed();
    tell5();
    await tellRoom().catch(() => {
    });
  }
  async function camera(on2 = !now6.cam) {
    say2("");
    if (!on2) return stop2("cam");
    await ready3;
    const r0 = room3;
    let stream;
    try {
      stream = await openCam();
    } catch (e3) {
      console.warn("camera", e3.name, e3.message);
      return say2(camWhy(e3));
    }
    if (!r0 || room3?.srv !== r0.srv || room3.ch !== r0.ch) return end2(stream);
    stop2("cam", true);
    const v3 = stream.getVideoTracks()[0];
    now6.cam = { stream, to: /* @__PURE__ */ new Set() };
    v3.onended = () => now6.cam?.stream === stream && stop2("cam");
    try {
      await tellRoom();
    } catch (e3) {
      stop2("cam", true);
      return say2(e3.message);
    }
    if (now6.cam?.stream === stream) now6.cam.told = true;
    tick();
    feed();
    tell5();
  }
  var openCam = () => {
    const f4 = (id) => navigator.mediaDevices.getUserMedia({ video: { ...id ? { deviceId: { exact: id } } : {}, width: { ideal: Math.round(set3.camH * 16 / 9) }, height: { ideal: set3.camH }, frameRate: { ideal: 30, max: 60 } } });
    return f4(set3.cam).catch((e3) => {
      if (!set3.cam || !["OverconstrainedError", "NotFoundError"].includes(e3.name)) throw e3;
      return f4("");
    });
  };
  var camWhy = (e3) => ({ NotFoundError: "No camera was found.", NotAllowedError: LINUX ? "Linux does not let Yapyard use the camera." : "Windows does not let Yapyard use the camera. Open Windows Settings, Privacy and security, Camera, and allow desktop apps.", NotReadableError: "Another program is using the camera." })[e3.name] ?? "The camera could not be opened.";
  var recam = () => {
    if (now6.cam) camera(true);
  };
  var end2 = (s3) => s3.getTracks().forEach((t3) => {
    t3.onended = null;
    t3.stop();
    if (heard4.delete(t3) && !heard4.size) call("shareSound", false).catch(() => {
    });
  });
  function stop2(what2, quiet2) {
    const x3 = now6[what2];
    if (!x3) return;
    now6[what2] = null;
    if (room3) sendTo(what2, room3.srv, [], null);
    end2(x3.stream);
    if (what2 === "screen") {
      now6.slow = [];
      lines3.clear();
      open5();
    }
    if (!quiet2 && room3) tellRoom().catch(() => {
    });
    tick();
    tell5();
  }
  var tick = () => {
    const on2 = !!room3;
    if (on2 && !timer2) timer2 = setInterval(watchLines, 1e3);
    else if (!on2 && timer2) {
      clearInterval(timer2);
      timer2 = null;
    }
  };
  hooks.sync = (v3) => {
    const was = room3;
    room3 = v3;
    const same2 = was && v3 && was.srv === v3.srv && was.ch === v3.ch;
    if (!same2) {
      for (const k2 of ["screen", "cam"]) if (now6[k2]) {
        const x3 = now6[k2];
        now6[k2] = null;
        if (k2 === "screen") open5();
        if (was) sendTo(k2, was.srv, [], null);
        end2(x3.stream);
      }
      if (was) passPictures(was.srv, []);
      for (const w2 of wraps.values()) w2.stop();
      wraps.clear();
      routes.clear();
      told.clear();
      lines3.clear();
      for (const [k2, x3] of asks) asks.set(k2, { s: 0, c: 0, a: x3.a, p: x3.p, far: [] });
      now6.picks.clear();
      posted = heads = "";
      now6.slow = [];
      now6.problem = "";
    }
    if (room3) {
      const here = new Set(others2().flatMap((p3) => p3.ids));
      for (const id of told.keys()) if (!here.has(id)) told.delete(id);
      for (const p3 of others2()) if (!p3.s) now6.picks.delete(p3.pub);
      if (soon) setTimeout(wished);
      post2();
      const me4 = mine3();
      if (now6.screen?.told && me4 && !me4.s) {
        stop2("screen", true);
        now6.problem = "Your roles no longer allow sharing here.";
      }
      if (now6.cam?.told && me4 && !me4.c) {
        stop2("cam", true);
        now6.problem = "Your roles no longer allow sharing here.";
      }
      ask3();
      feed();
      count2();
    }
    tick();
    tell5();
  };
  hooks.more = () => room3 ? watched().flatMap((w2) => {
    const s3 = got2("screen", w2).find((x3) => x3?.getAudioTracks().length);
    return s3 ? [{ key: "screen" + w2.pub, stream: s3, vol: set.vol["s:" + w2.pub] ?? 1 }] : [];
  }) : [];
  window.video = { limit, showsH264, swapTrack, now: now6, set: set3, remote, lines: lines3, share: share2, change: change3, camera, quality, hush, watch, unwatch, viewers, stop: stop2, helping, routes, wraps, grants, steps, STEPS, CAM, av1: () => av1, asks, async stats() {
    const o4 = [];
    for (const p3 of others2()) for (const id of p3.ids) for (const x3 of (await pcOf(room3.srv, id)?.getStats())?.values() ?? []) if (/bound-rtp/.test(x3.type) && x3.type[0] !== "r" && x3.kind === "video") o4.push({ name: p3.name, type: x3.type, w: x3.frameWidth, h: x3.frameHeight, fps: x3.framesPerSecond, bytes: x3.bytesSent ?? x3.bytesReceived, frames: x3.framesDecoded ?? x3.framesEncoded, lost: x3.packetsLost, dropped: x3.framesDropped, freezes: x3.freezeCount, why: x3.qualityLimitationReason, jitter: x3.jitterBufferDelay / x3.jitterBufferEmittedCount });
    return o4;
  } };

  // android/core/streams.js
  var plug2 = () => window.Capacitor?.Plugins?.Stream;
  var MOBILE = { off: -1, low: 480, full: 0 };
  var set4 = { mobile: ["off", "low", "full"].includes(localStorage.mobileStreams) ? localStorage.mobileStreams : "low" };
  var now7 = { mobile: false, front: true, pip: false };
  var subs7 = /* @__PURE__ */ new Set();
  var tell6 = () => {
    for (const f4 of subs7) f4();
  };
  var onStreams = (f4) => {
    subs7.add(f4);
    return () => subs7.delete(f4);
  };
  var apply = () => {
    limit(now7.mobile ? MOBILE[set4.mobile] : 0);
    tell6();
  };
  function mobileStreams(v3) {
    if (!(v3 in MOBILE)) return;
    set4.mobile = v3;
    localStorage.mobileStreams = v3;
    apply();
  }
  var full = (on2) => plug2()?.full({ on: !!on2 });
  var network = (o4) => {
    if (o4 && now7.mobile !== !!o4.mobile) {
      now7.mobile = !!o4.mobile;
      apply();
    }
  };
  plug2()?.network().then(network).catch(() => {
  });
  plug2()?.addListener("network", network);
  plug2()?.addListener("front", ({ on: on2, pip: pip2 }) => {
    now7.front = on2;
    now7.pip = pip2;
    document.documentElement.classList.toggle("pip", pip2);
    emit("front", on2);
    tell6();
  });
  var shape = "";
  function pip() {
    const p3 = watched()[0], t3 = p3 && screenOf(p3)?.getVideoTracks()[0], s3 = t3?.getSettings() ?? {};
    const k2 = p3 ? `${s3.width || 16}x${s3.height || 9}` : "";
    if (k2 === shape) return;
    shape = k2;
    plug2()?.pip(p3 ? { on: true, w: s3.width || 16, h: s3.height || 9 } : { on: false }).catch(() => {
    });
  }
  onVideo(pip);
  async function checkH264() {
    const key2 = "h264:" + navigator.userAgent, kept2 = localStorage[key2];
    if (kept2) return kept2 === "yes";
    const c3 = Object.assign(document.createElement("canvas"), { width: 640, height: 360 }), g3 = c3.getContext("2d");
    let n4 = 0;
    const tick2 = setInterval(() => {
      n4++;
      g3.fillStyle = `hsl(${n4 * 7 % 360},60%,45%)`;
      g3.fillRect(0, 0, 640, 360);
      g3.fillStyle = "#fff";
      g3.fillRect(n4 * 11 % 600, 160, 40, 40);
    }, 33);
    const a4 = new RTCPeerConnection(), b = new RTCPeerConnection();
    try {
      a4.onicecandidate = (e3) => e3.candidate && b.addIceCandidate(e3.candidate).catch(() => {
      });
      b.onicecandidate = (e3) => e3.candidate && a4.addIceCandidate(e3.candidate).catch(() => {
      });
      const caps = RTCRtpSender.getCapabilities("video").codecs, h3 = caps.filter((x3) => x3.mimeType === "video/H264");
      if (!h3.length) {
        localStorage[key2] = "no";
        return false;
      }
      a4.addTransceiver(c3.captureStream(30).getVideoTracks()[0], { direction: "sendonly" }).setCodecPreferences([...h3, ...caps.filter((x3) => x3.mimeType !== "video/H264")]);
      await a4.setLocalDescription();
      await b.setRemoteDescription(a4.localDescription);
      await b.setLocalDescription();
      await a4.setRemoteDescription(b.localDescription);
      await new Promise((r3) => setTimeout(r3, 3e3));
      const i3 = [...(await b.getStats()).values()].find((x3) => x3.type === "inbound-rtp" && x3.kind === "video"), ok = (i3?.framesDecoded ?? 0) > 10;
      if ((i3?.packetsReceived ?? 0) > 20) localStorage[key2] = ok ? "yes" : "no";
      return ok || !(i3?.packetsReceived > 20);
    } finally {
      clearInterval(tick2);
      a4.close();
      b.close();
    }
  }
  var noH264 = false;
  var setLocal = RTCPeerConnection.prototype.setLocalDescription;
  RTCPeerConnection.prototype.setLocalDescription = function(d3) {
    if (noH264 && !d3?.sdp && d3?.type !== "rollback") {
      const l3 = RTCRtpReceiver.getCapabilities("video").codecs.filter((c3) => c3.mimeType !== "video/H264");
      for (const t3 of this.getTransceivers()) if (!t3.stopped && t3.receiver.track?.kind === "video") try {
        t3.setCodecPreferences(l3);
      } catch (e3) {
        console.warn("codecs", e3.message);
      }
    }
    return setLocal.apply(this, arguments);
  };
  checkH264().then((ok) => {
    noH264 = !ok;
    showsH264(ok);
  }).catch((e3) => console.warn("h264 check", e3.message));

  // android/ui/icons.js
  var P5 = {
    chat: "M5.5 5h13A1.5 1.5 0 0 1 20 6.5v8a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 3.5V16h-1A1.5 1.5 0 0 1 4 14.5v-8A1.5 1.5 0 0 1 5.5 5zM8 9h8M8 12h5",
    hash: "M9 4 7 20M17 4l-2 16M4.5 9h16M3.5 15h16",
    voice: "M4 10v4h3.5l5 4V6l-5 4zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10",
    mic: "M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5a2.8 2.8 0 0 1-5.6 0v-5A2.8 2.8 0 0 1 12 3.5zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
    micoff: "M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5a2.8 2.8 0 0 1-5.6 0v-5A2.8 2.8 0 0 1 12 3.5zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M4 4l16 16",
    head: "M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z",
    headoff: "M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5zM4 4l16 16",
    leave: "M3.5 14.5c4.5-4.5 12.5-4.5 17 0l-2.5 2.5-3-1.5v-2.5a9 9 0 0 0-6 0v2.5l-3 1.5z",
    gear: "M4 7h9M17.2 7H20M4 17h2.8M11.2 17H20M15 4.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9 14.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z",
    search: "M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20 20",
    invite: "M9 5a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 9 5zM3 19.5c0-3.4 2.5-5.5 6-5.5s6 2.1 6 5.5M18.5 8v6M15.5 11h6",
    plus: "M12 5v14M5 12h14",
    back: "M11 5.5 4.5 12l6.5 6.5M5 12h15",
    x: "M6 6l12 12M18 6 6 18",
    down: "M7 10l5 5 5-5",
    right: "M10 7l5 5-5 5",
    gif: "M4 6h16v12H4zM10 10H8.5v4H10v-1.5M13 10v4M16 14v-4h2M16 12h1.5",
    emoji: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM9 10h.01M15 10h.01M8.5 14a4 4 0 0 0 7 0",
    send: "M5 12 19 5l-4 14-3-6zM12 13l7-8",
    people: "M9 5a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 9 5zM3 19.5c0-3.4 2.5-5.5 6-5.5s6 2.1 6 5.5M16 5.5a3 3 0 0 1 0 5.8M18 14.2c1.8.6 3 2.2 3 5.3",
    board: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM15.5 19.5V14l4-1v5",
    screen: "M3 5h18v11.5H3zM9 20h6M12 16.5V20",
    eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
    speaker: "M4 10v4h3.5l5 4V6l-5 4zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10",
    earpiece: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM10.5 6h3M11 18h2",
    full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
    horn: "M4 10v4.5h3.5L17 19V5.5L7.5 10zM8 14.5l1.3 5H12l-1.2-3.7M19.5 10.2a3 3 0 0 1 0 4",
    help: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM9.6 9.6a2.45 2.45 0 1 1 3.6 2.15c-.8.45-1.2.95-1.2 1.75M12 16.4h.01",
    photo: "M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 8.5h.01",
    file: "M7 4h7l4 4v12H7zM14 4v4h4",
    bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0",
    lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
    pc: "M3 5h18v11.5H3zM9 20h6M12 16.5V20",
    pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7",
    clock: "M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 2",
    battery: "M4 8h14v8H4zM18 10.5h2v3h-2M7 11v2",
    data: "M6 18V12M10 18V9M14 18V6M18 18V4",
    pen: "M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500",
    star: "M12 4.500l2.300 4.800 5.200.7-3.800 3.600.9 5.200L12 16.300l-4.600 2.500.9-5.200L4.500 10l5.200-.7z",
    trash: "M5 7h14M10 4h4M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"
  };

  // android/ui/parts.jsx
  var IOS = window.Capacitor?.getPlatform?.() === "ios";
  var KEEPER = IOS ? "The iPhone\u2019s Keychain" : "Android Keystore";
  var saveFile = async (src, name2) => {
    if (!IOS) {
      Object.assign(document.createElement("a"), { href: src, download: name2 }).click();
      return;
    }
    const b = await (await fetch(src)).blob(), data = await new Promise((ok, no) => {
      const r3 = new FileReader();
      r3.onload = () => ok(r3.result.slice(r3.result.indexOf(",") + 1));
      r3.onerror = () => no(r3.error);
      r3.readAsDataURL(b);
    });
    await window.Capacitor.Plugins.SaveFile.save({ name: name2, data });
  };
  var privateCopy = (text2) => window.Capacitor.Plugins.PrivateCopy.copy({ text: text2 });
  var call2 = (...a4) => host.call(...a4);
  var Ic = ({ n: n4, s: s3 = 22 }) => /* @__PURE__ */ a3("svg", { class: "ic", width: s3, height: s3, viewBox: "0 0 24 24", "aria-hidden": "true", children: /* @__PURE__ */ a3("path", { d: P5[n4] }) });
  var IB = ({ n: n4, label: label2, s: s3, cls = "", ...p3 }) => /* @__PURE__ */ a3("button", { type: "button", class: `ib ${cls}`, "aria-label": label2, ...p3, children: /* @__PURE__ */ a3(Ic, { n: n4, s: s3 }) });
  var Face = ({ p: p3, s: s3 = 40, dot }) => /* @__PURE__ */ a3("span", { class: "av", style: { "--s": s3 + "px" }, children: [
    /* @__PURE__ */ a3(Avatar, { id: p3.pub, color: p3.color, s: s3 }),
    dot !== void 0 && /* @__PURE__ */ a3("i", { class: `dot ${!dot ? "off" : p3.state ?? ""}` })
  ] });
  var useTick = (on2) => {
    const [, n4] = s2(0);
    y2(() => on2((() => n4((x3) => x3 + 1))), []);
  };
  var Sheet = ({ close: close2, cls = "", children }) => {
    const at2 = _2(close2);
    at2.current = close2;
    y2(() => {
      const was = window.yapBack;
      window.yapBack = () => {
        at2.current?.();
        return true;
      };
      return () => {
        window.yapBack = was;
      };
    }, []);
    return /* @__PURE__ */ a3("div", { class: `sheet ${cls}`, onClick: close2, children: /* @__PURE__ */ a3("div", { onClick: (e3) => e3.stopPropagation(), children: [
      /* @__PURE__ */ a3("div", { class: "grab" }),
      children
    ] }) });
  };
  var Item = ({ n: n4, t: t3, d: d3, cls = "", ...p3 }) => /* @__PURE__ */ a3("button", { class: `row ${cls}`, ...p3, children: [
    /* @__PURE__ */ a3(Ic, { n: n4 }),
    /* @__PURE__ */ a3("div", { class: "t", children: [
      /* @__PURE__ */ a3("b", { children: t3 }),
      d3 && /* @__PURE__ */ a3("small", { children: d3 })
    ] })
  ] });
  var toastSet = () => {
  };
  var toastT;
  var onToast = (f4) => {
    toastSet = f4;
  };
  var say3 = (t3) => {
    toastSet(t3);
    clearTimeout(toastT);
    toastT = setTimeout(() => toastSet(""), 2600);
  };
  var tryIt = (f4) => async (...a4) => {
    try {
      return await f4(...a4);
    } catch (e3) {
      say3(e3.message);
    }
  };

  // app/dist-ui/emoji.json
  var emoji_default = [["Smileys & Emotion", [["\u{1F600}", "grinning face"], ["\u{1F603}", "grinning face with big eyes"], ["\u{1F604}", "grinning face with smiling eyes"], ["\u{1F601}", "beaming face with smiling eyes"], ["\u{1F606}", "grinning squinting face"], ["\u{1F605}", "grinning face with sweat"], ["\u{1F923}", "rolling on the floor laughing"], ["\u{1F602}", "face with tears of joy"], ["\u{1F642}", "slightly smiling face"], ["\u{1F643}", "upside-down face"], ["\u{1FAE0}", "melting face"], ["\u{1F609}", "winking face"], ["\u{1F60A}", "smiling face with smiling eyes"], ["\u{1F607}", "smiling face with halo"], ["\u{1F970}", "smiling face with hearts"], ["\u{1F60D}", "smiling face with heart-eyes"], ["\u{1F929}", "star-struck"], ["\u{1F618}", "face blowing a kiss"], ["\u{1F617}", "kissing face"], ["\u263A\uFE0F", "smiling face"], ["\u{1F61A}", "kissing face with closed eyes"], ["\u{1F619}", "kissing face with smiling eyes"], ["\u{1F972}", "smiling face with tear"], ["\u{1F60B}", "face savoring food"], ["\u{1F61B}", "face with tongue"], ["\u{1F61C}", "winking face with tongue"], ["\u{1F92A}", "zany face"], ["\u{1F61D}", "squinting face with tongue"], ["\u{1F911}", "money-mouth face"], ["\u{1F917}", "smiling face with open hands"], ["\u{1F92D}", "face with hand over mouth"], ["\u{1FAE2}", "face with open eyes and hand over mouth"], ["\u{1FAE3}", "face with peeking eye"], ["\u{1F92B}", "shushing face"], ["\u{1F914}", "thinking face"], ["\u{1FAE1}", "saluting face"], ["\u{1F910}", "zipper-mouth face"], ["\u{1F928}", "face with raised eyebrow"], ["\u{1F610}", "neutral face"], ["\u{1F611}", "expressionless face"], ["\u{1F636}", "face without mouth"], ["\u{1FAE5}", "dotted line face"], ["\u{1F636}\u200D\u{1F32B}\uFE0F", "face in clouds"], ["\u{1F60F}", "smirking face"], ["\u{1F612}", "unamused face"], ["\u{1F644}", "face with rolling eyes"], ["\u{1F62C}", "grimacing face"], ["\u{1F62E}\u200D\u{1F4A8}", "face exhaling"], ["\u{1F925}", "lying face"], ["\u{1FAE8}", "shaking face"], ["\u{1F642}\u200D\u2194\uFE0F", "head shaking horizontally"], ["\u{1F642}\u200D\u2195\uFE0F", "head shaking vertically"], ["\u{1F60C}", "relieved face"], ["\u{1F614}", "pensive face"], ["\u{1F62A}", "sleepy face"], ["\u{1F924}", "drooling face"], ["\u{1F634}", "sleeping face"], ["\u{1F637}", "face with medical mask"], ["\u{1F912}", "face with thermometer"], ["\u{1F915}", "face with head-bandage"], ["\u{1F922}", "nauseated face"], ["\u{1F92E}", "face vomiting"], ["\u{1F927}", "sneezing face"], ["\u{1F975}", "hot face"], ["\u{1F976}", "cold face"], ["\u{1F974}", "woozy face"], ["\u{1F635}", "face with crossed-out eyes"], ["\u{1F635}\u200D\u{1F4AB}", "face with spiral eyes"], ["\u{1F92F}", "exploding head"], ["\u{1F920}", "cowboy hat face"], ["\u{1F973}", "partying face"], ["\u{1F978}", "disguised face"], ["\u{1F60E}", "smiling face with sunglasses"], ["\u{1F913}", "nerd face"], ["\u{1F9D0}", "face with monocle"], ["\u{1F615}", "confused face"], ["\u{1FAE4}", "face with diagonal mouth"], ["\u{1F61F}", "worried face"], ["\u{1F641}", "slightly frowning face"], ["\u2639\uFE0F", "frowning face"], ["\u{1F62E}", "face with open mouth"], ["\u{1F62F}", "hushed face"], ["\u{1F632}", "astonished face"], ["\u{1F633}", "flushed face"], ["\u{1F97A}", "pleading face"], ["\u{1F979}", "face holding back tears"], ["\u{1F626}", "frowning face with open mouth"], ["\u{1F627}", "anguished face"], ["\u{1F628}", "fearful face"], ["\u{1F630}", "anxious face with sweat"], ["\u{1F625}", "sad but relieved face"], ["\u{1F622}", "crying face"], ["\u{1F62D}", "loudly crying face"], ["\u{1F631}", "face screaming in fear"], ["\u{1F616}", "confounded face"], ["\u{1F623}", "persevering face"], ["\u{1F61E}", "disappointed face"], ["\u{1F613}", "downcast face with sweat"], ["\u{1F629}", "weary face"], ["\u{1F62B}", "tired face"], ["\u{1F971}", "yawning face"], ["\u{1F624}", "face with steam from nose"], ["\u{1F621}", "enraged face"], ["\u{1F620}", "angry face"], ["\u{1F92C}", "face with symbols on mouth"], ["\u{1F608}", "smiling face with horns"], ["\u{1F47F}", "angry face with horns"], ["\u{1F480}", "skull"], ["\u2620\uFE0F", "skull and crossbones"], ["\u{1F4A9}", "pile of poo"], ["\u{1F921}", "clown face"], ["\u{1F479}", "ogre"], ["\u{1F47A}", "goblin"], ["\u{1F47B}", "ghost"], ["\u{1F47D}", "alien"], ["\u{1F47E}", "alien monster"], ["\u{1F916}", "robot"], ["\u{1F63A}", "grinning cat"], ["\u{1F638}", "grinning cat with smiling eyes"], ["\u{1F639}", "cat with tears of joy"], ["\u{1F63B}", "smiling cat with heart-eyes"], ["\u{1F63C}", "cat with wry smile"], ["\u{1F63D}", "kissing cat"], ["\u{1F640}", "weary cat"], ["\u{1F63F}", "crying cat"], ["\u{1F63E}", "pouting cat"], ["\u{1F648}", "see-no-evil monkey"], ["\u{1F649}", "hear-no-evil monkey"], ["\u{1F64A}", "speak-no-evil monkey"], ["\u{1F48C}", "love letter"], ["\u{1F498}", "heart with arrow"], ["\u{1F49D}", "heart with ribbon"], ["\u{1F496}", "sparkling heart"], ["\u{1F497}", "growing heart"], ["\u{1F493}", "beating heart"], ["\u{1F49E}", "revolving hearts"], ["\u{1F495}", "two hearts"], ["\u{1F49F}", "heart decoration"], ["\u2763\uFE0F", "heart exclamation"], ["\u{1F494}", "broken heart"], ["\u2764\uFE0F\u200D\u{1F525}", "heart on fire"], ["\u2764\uFE0F\u200D\u{1FA79}", "mending heart"], ["\u2764\uFE0F", "red heart"], ["\u{1FA77}", "pink heart"], ["\u{1F9E1}", "orange heart"], ["\u{1F49B}", "yellow heart"], ["\u{1F49A}", "green heart"], ["\u{1F499}", "blue heart"], ["\u{1FA75}", "light blue heart"], ["\u{1F49C}", "purple heart"], ["\u{1F90E}", "brown heart"], ["\u{1F5A4}", "black heart"], ["\u{1FA76}", "grey heart"], ["\u{1F90D}", "white heart"], ["\u{1F48B}", "kiss mark"], ["\u{1F4AF}", "hundred points"], ["\u{1F4A2}", "anger symbol"], ["\u{1F4A5}", "collision"], ["\u{1F4AB}", "dizzy"], ["\u{1F4A6}", "sweat droplets"], ["\u{1F4A8}", "dashing away"], ["\u{1F573}\uFE0F", "hole"], ["\u{1F4AC}", "speech balloon"], ["\u{1F441}\uFE0F\u200D\u{1F5E8}\uFE0F", "eye in speech bubble"], ["\u{1F5E8}\uFE0F", "left speech bubble"], ["\u{1F5EF}\uFE0F", "right anger bubble"], ["\u{1F4AD}", "thought balloon"], ["\u{1F4A4}", "zzz"]]], ["People & Body", [["\u{1F44B}", "waving hand"], ["\u{1F91A}", "raised back of hand"], ["\u{1F590}\uFE0F", "hand with fingers splayed"], ["\u270B", "raised hand"], ["\u{1F596}", "vulcan salute"], ["\u{1FAF1}", "rightwards hand"], ["\u{1FAF2}", "leftwards hand"], ["\u{1FAF3}", "palm down hand"], ["\u{1FAF4}", "palm up hand"], ["\u{1FAF7}", "leftwards pushing hand"], ["\u{1FAF8}", "rightwards pushing hand"], ["\u{1F44C}", "ok hand"], ["\u{1F90C}", "pinched fingers"], ["\u{1F90F}", "pinching hand"], ["\u270C\uFE0F", "victory hand"], ["\u{1F91E}", "crossed fingers"], ["\u{1FAF0}", "hand with index finger and thumb crossed"], ["\u{1F91F}", "love-you gesture"], ["\u{1F918}", "sign of the horns"], ["\u{1F919}", "call me hand"], ["\u{1F448}", "backhand index pointing left"], ["\u{1F449}", "backhand index pointing right"], ["\u{1F446}", "backhand index pointing up"], ["\u{1F595}", "middle finger"], ["\u{1F447}", "backhand index pointing down"], ["\u261D\uFE0F", "index pointing up"], ["\u{1FAF5}", "index pointing at the viewer"], ["\u{1F44D}", "thumbs up"], ["\u{1F44E}", "thumbs down"], ["\u270A", "raised fist"], ["\u{1F44A}", "oncoming fist"], ["\u{1F91B}", "left-facing fist"], ["\u{1F91C}", "right-facing fist"], ["\u{1F44F}", "clapping hands"], ["\u{1F64C}", "raising hands"], ["\u{1FAF6}", "heart hands"], ["\u{1F450}", "open hands"], ["\u{1F932}", "palms up together"], ["\u{1F91D}", "handshake"], ["\u{1F64F}", "folded hands"], ["\u270D\uFE0F", "writing hand"], ["\u{1F485}", "nail polish"], ["\u{1F933}", "selfie"], ["\u{1F4AA}", "flexed biceps"], ["\u{1F9BE}", "mechanical arm"], ["\u{1F9BF}", "mechanical leg"], ["\u{1F9B5}", "leg"], ["\u{1F9B6}", "foot"], ["\u{1F442}", "ear"], ["\u{1F9BB}", "ear with hearing aid"], ["\u{1F443}", "nose"], ["\u{1F9E0}", "brain"], ["\u{1FAC0}", "anatomical heart"], ["\u{1FAC1}", "lungs"], ["\u{1F9B7}", "tooth"], ["\u{1F9B4}", "bone"], ["\u{1F440}", "eyes"], ["\u{1F441}\uFE0F", "eye"], ["\u{1F445}", "tongue"], ["\u{1F444}", "mouth"], ["\u{1FAE6}", "biting lip"], ["\u{1F476}", "baby"], ["\u{1F9D2}", "child"], ["\u{1F466}", "boy"], ["\u{1F467}", "girl"], ["\u{1F9D1}", "person"], ["\u{1F471}", "person blond hair"], ["\u{1F468}", "man"], ["\u{1F9D4}", "person beard"], ["\u{1F9D4}\u200D\u2642\uFE0F", "man beard"], ["\u{1F9D4}\u200D\u2640\uFE0F", "woman beard"], ["\u{1F468}\u200D\u{1F9B0}", "man red hair"], ["\u{1F468}\u200D\u{1F9B1}", "man curly hair"], ["\u{1F468}\u200D\u{1F9B3}", "man white hair"], ["\u{1F468}\u200D\u{1F9B2}", "man bald"], ["\u{1F469}", "woman"], ["\u{1F469}\u200D\u{1F9B0}", "woman red hair"], ["\u{1F9D1}\u200D\u{1F9B0}", "person red hair"], ["\u{1F469}\u200D\u{1F9B1}", "woman curly hair"], ["\u{1F9D1}\u200D\u{1F9B1}", "person curly hair"], ["\u{1F469}\u200D\u{1F9B3}", "woman white hair"], ["\u{1F9D1}\u200D\u{1F9B3}", "person white hair"], ["\u{1F469}\u200D\u{1F9B2}", "woman bald"], ["\u{1F9D1}\u200D\u{1F9B2}", "person bald"], ["\u{1F471}\u200D\u2640\uFE0F", "woman blond hair"], ["\u{1F471}\u200D\u2642\uFE0F", "man blond hair"], ["\u{1F9D3}", "older person"], ["\u{1F474}", "old man"], ["\u{1F475}", "old woman"], ["\u{1F64D}", "person frowning"], ["\u{1F64D}\u200D\u2642\uFE0F", "man frowning"], ["\u{1F64D}\u200D\u2640\uFE0F", "woman frowning"], ["\u{1F64E}", "person pouting"], ["\u{1F64E}\u200D\u2642\uFE0F", "man pouting"], ["\u{1F64E}\u200D\u2640\uFE0F", "woman pouting"], ["\u{1F645}", "person gesturing no"], ["\u{1F645}\u200D\u2642\uFE0F", "man gesturing no"], ["\u{1F645}\u200D\u2640\uFE0F", "woman gesturing no"], ["\u{1F646}", "person gesturing ok"], ["\u{1F646}\u200D\u2642\uFE0F", "man gesturing ok"], ["\u{1F646}\u200D\u2640\uFE0F", "woman gesturing ok"], ["\u{1F481}", "person tipping hand"], ["\u{1F481}\u200D\u2642\uFE0F", "man tipping hand"], ["\u{1F481}\u200D\u2640\uFE0F", "woman tipping hand"], ["\u{1F64B}", "person raising hand"], ["\u{1F64B}\u200D\u2642\uFE0F", "man raising hand"], ["\u{1F64B}\u200D\u2640\uFE0F", "woman raising hand"], ["\u{1F9CF}", "deaf person"], ["\u{1F9CF}\u200D\u2642\uFE0F", "deaf man"], ["\u{1F9CF}\u200D\u2640\uFE0F", "deaf woman"], ["\u{1F647}", "person bowing"], ["\u{1F647}\u200D\u2642\uFE0F", "man bowing"], ["\u{1F647}\u200D\u2640\uFE0F", "woman bowing"], ["\u{1F926}", "person facepalming"], ["\u{1F926}\u200D\u2642\uFE0F", "man facepalming"], ["\u{1F926}\u200D\u2640\uFE0F", "woman facepalming"], ["\u{1F937}", "person shrugging"], ["\u{1F937}\u200D\u2642\uFE0F", "man shrugging"], ["\u{1F937}\u200D\u2640\uFE0F", "woman shrugging"], ["\u{1F9D1}\u200D\u2695\uFE0F", "health worker"], ["\u{1F468}\u200D\u2695\uFE0F", "man health worker"], ["\u{1F469}\u200D\u2695\uFE0F", "woman health worker"], ["\u{1F9D1}\u200D\u{1F393}", "student"], ["\u{1F468}\u200D\u{1F393}", "man student"], ["\u{1F469}\u200D\u{1F393}", "woman student"], ["\u{1F9D1}\u200D\u{1F3EB}", "teacher"], ["\u{1F468}\u200D\u{1F3EB}", "man teacher"], ["\u{1F469}\u200D\u{1F3EB}", "woman teacher"], ["\u{1F9D1}\u200D\u2696\uFE0F", "judge"], ["\u{1F468}\u200D\u2696\uFE0F", "man judge"], ["\u{1F469}\u200D\u2696\uFE0F", "woman judge"], ["\u{1F9D1}\u200D\u{1F33E}", "farmer"], ["\u{1F468}\u200D\u{1F33E}", "man farmer"], ["\u{1F469}\u200D\u{1F33E}", "woman farmer"], ["\u{1F9D1}\u200D\u{1F373}", "cook"], ["\u{1F468}\u200D\u{1F373}", "man cook"], ["\u{1F469}\u200D\u{1F373}", "woman cook"], ["\u{1F9D1}\u200D\u{1F527}", "mechanic"], ["\u{1F468}\u200D\u{1F527}", "man mechanic"], ["\u{1F469}\u200D\u{1F527}", "woman mechanic"], ["\u{1F9D1}\u200D\u{1F3ED}", "factory worker"], ["\u{1F468}\u200D\u{1F3ED}", "man factory worker"], ["\u{1F469}\u200D\u{1F3ED}", "woman factory worker"], ["\u{1F9D1}\u200D\u{1F4BC}", "office worker"], ["\u{1F468}\u200D\u{1F4BC}", "man office worker"], ["\u{1F469}\u200D\u{1F4BC}", "woman office worker"], ["\u{1F9D1}\u200D\u{1F52C}", "scientist"], ["\u{1F468}\u200D\u{1F52C}", "man scientist"], ["\u{1F469}\u200D\u{1F52C}", "woman scientist"], ["\u{1F9D1}\u200D\u{1F4BB}", "technologist"], ["\u{1F468}\u200D\u{1F4BB}", "man technologist"], ["\u{1F469}\u200D\u{1F4BB}", "woman technologist"], ["\u{1F9D1}\u200D\u{1F3A4}", "singer"], ["\u{1F468}\u200D\u{1F3A4}", "man singer"], ["\u{1F469}\u200D\u{1F3A4}", "woman singer"], ["\u{1F9D1}\u200D\u{1F3A8}", "artist"], ["\u{1F468}\u200D\u{1F3A8}", "man artist"], ["\u{1F469}\u200D\u{1F3A8}", "woman artist"], ["\u{1F9D1}\u200D\u2708\uFE0F", "pilot"], ["\u{1F468}\u200D\u2708\uFE0F", "man pilot"], ["\u{1F469}\u200D\u2708\uFE0F", "woman pilot"], ["\u{1F9D1}\u200D\u{1F680}", "astronaut"], ["\u{1F468}\u200D\u{1F680}", "man astronaut"], ["\u{1F469}\u200D\u{1F680}", "woman astronaut"], ["\u{1F9D1}\u200D\u{1F692}", "firefighter"], ["\u{1F468}\u200D\u{1F692}", "man firefighter"], ["\u{1F469}\u200D\u{1F692}", "woman firefighter"], ["\u{1F46E}", "police officer"], ["\u{1F46E}\u200D\u2642\uFE0F", "man police officer"], ["\u{1F46E}\u200D\u2640\uFE0F", "woman police officer"], ["\u{1F575}\uFE0F", "detective"], ["\u{1F575}\uFE0F\u200D\u2642\uFE0F", "man detective"], ["\u{1F575}\uFE0F\u200D\u2640\uFE0F", "woman detective"], ["\u{1F482}", "guard"], ["\u{1F482}\u200D\u2642\uFE0F", "man guard"], ["\u{1F482}\u200D\u2640\uFE0F", "woman guard"], ["\u{1F977}", "ninja"], ["\u{1F477}", "construction worker"], ["\u{1F477}\u200D\u2642\uFE0F", "man construction worker"], ["\u{1F477}\u200D\u2640\uFE0F", "woman construction worker"], ["\u{1FAC5}", "person with crown"], ["\u{1F934}", "prince"], ["\u{1F478}", "princess"], ["\u{1F473}", "person wearing turban"], ["\u{1F473}\u200D\u2642\uFE0F", "man wearing turban"], ["\u{1F473}\u200D\u2640\uFE0F", "woman wearing turban"], ["\u{1F472}", "person with skullcap"], ["\u{1F9D5}", "woman with headscarf"], ["\u{1F935}", "person in tuxedo"], ["\u{1F935}\u200D\u2642\uFE0F", "man in tuxedo"], ["\u{1F935}\u200D\u2640\uFE0F", "woman in tuxedo"], ["\u{1F470}", "person with veil"], ["\u{1F470}\u200D\u2642\uFE0F", "man with veil"], ["\u{1F470}\u200D\u2640\uFE0F", "woman with veil"], ["\u{1F930}", "pregnant woman"], ["\u{1FAC3}", "pregnant man"], ["\u{1FAC4}", "pregnant person"], ["\u{1F931}", "breast-feeding"], ["\u{1F469}\u200D\u{1F37C}", "woman feeding baby"], ["\u{1F468}\u200D\u{1F37C}", "man feeding baby"], ["\u{1F9D1}\u200D\u{1F37C}", "person feeding baby"], ["\u{1F47C}", "baby angel"], ["\u{1F385}", "santa claus"], ["\u{1F936}", "mrs. claus"], ["\u{1F9D1}\u200D\u{1F384}", "mx claus"], ["\u{1F9B8}", "superhero"], ["\u{1F9B8}\u200D\u2642\uFE0F", "man superhero"], ["\u{1F9B8}\u200D\u2640\uFE0F", "woman superhero"], ["\u{1F9B9}", "supervillain"], ["\u{1F9B9}\u200D\u2642\uFE0F", "man supervillain"], ["\u{1F9B9}\u200D\u2640\uFE0F", "woman supervillain"], ["\u{1F9D9}", "mage"], ["\u{1F9D9}\u200D\u2642\uFE0F", "man mage"], ["\u{1F9D9}\u200D\u2640\uFE0F", "woman mage"], ["\u{1F9DA}", "fairy"], ["\u{1F9DA}\u200D\u2642\uFE0F", "man fairy"], ["\u{1F9DA}\u200D\u2640\uFE0F", "woman fairy"], ["\u{1F9DB}", "vampire"], ["\u{1F9DB}\u200D\u2642\uFE0F", "man vampire"], ["\u{1F9DB}\u200D\u2640\uFE0F", "woman vampire"], ["\u{1F9DC}", "merperson"], ["\u{1F9DC}\u200D\u2642\uFE0F", "merman"], ["\u{1F9DC}\u200D\u2640\uFE0F", "mermaid"], ["\u{1F9DD}", "elf"], ["\u{1F9DD}\u200D\u2642\uFE0F", "man elf"], ["\u{1F9DD}\u200D\u2640\uFE0F", "woman elf"], ["\u{1F9DE}", "genie"], ["\u{1F9DE}\u200D\u2642\uFE0F", "man genie"], ["\u{1F9DE}\u200D\u2640\uFE0F", "woman genie"], ["\u{1F9DF}", "zombie"], ["\u{1F9DF}\u200D\u2642\uFE0F", "man zombie"], ["\u{1F9DF}\u200D\u2640\uFE0F", "woman zombie"], ["\u{1F9CC}", "troll"], ["\u{1F486}", "person getting massage"], ["\u{1F486}\u200D\u2642\uFE0F", "man getting massage"], ["\u{1F486}\u200D\u2640\uFE0F", "woman getting massage"], ["\u{1F487}", "person getting haircut"], ["\u{1F487}\u200D\u2642\uFE0F", "man getting haircut"], ["\u{1F487}\u200D\u2640\uFE0F", "woman getting haircut"], ["\u{1F6B6}", "person walking"], ["\u{1F6B6}\u200D\u2642\uFE0F", "man walking"], ["\u{1F6B6}\u200D\u2640\uFE0F", "woman walking"], ["\u{1F6B6}\u200D\u27A1\uFE0F", "person walking facing right"], ["\u{1F6B6}\u200D\u2640\uFE0F\u200D\u27A1\uFE0F", "woman walking facing right"], ["\u{1F6B6}\u200D\u2642\uFE0F\u200D\u27A1\uFE0F", "man walking facing right"], ["\u{1F9CD}", "person standing"], ["\u{1F9CD}\u200D\u2642\uFE0F", "man standing"], ["\u{1F9CD}\u200D\u2640\uFE0F", "woman standing"], ["\u{1F9CE}", "person kneeling"], ["\u{1F9CE}\u200D\u2642\uFE0F", "man kneeling"], ["\u{1F9CE}\u200D\u2640\uFE0F", "woman kneeling"], ["\u{1F9CE}\u200D\u27A1\uFE0F", "person kneeling facing right"], ["\u{1F9CE}\u200D\u2640\uFE0F\u200D\u27A1\uFE0F", "woman kneeling facing right"], ["\u{1F9CE}\u200D\u2642\uFE0F\u200D\u27A1\uFE0F", "man kneeling facing right"], ["\u{1F9D1}\u200D\u{1F9AF}", "person with white cane"], ["\u{1F9D1}\u200D\u{1F9AF}\u200D\u27A1\uFE0F", "person with white cane facing right"], ["\u{1F468}\u200D\u{1F9AF}", "man with white cane"], ["\u{1F468}\u200D\u{1F9AF}\u200D\u27A1\uFE0F", "man with white cane facing right"], ["\u{1F469}\u200D\u{1F9AF}", "woman with white cane"], ["\u{1F469}\u200D\u{1F9AF}\u200D\u27A1\uFE0F", "woman with white cane facing right"], ["\u{1F9D1}\u200D\u{1F9BC}", "person in motorized wheelchair"], ["\u{1F9D1}\u200D\u{1F9BC}\u200D\u27A1\uFE0F", "person in motorized wheelchair facing right"], ["\u{1F468}\u200D\u{1F9BC}", "man in motorized wheelchair"], ["\u{1F468}\u200D\u{1F9BC}\u200D\u27A1\uFE0F", "man in motorized wheelchair facing right"], ["\u{1F469}\u200D\u{1F9BC}", "woman in motorized wheelchair"], ["\u{1F469}\u200D\u{1F9BC}\u200D\u27A1\uFE0F", "woman in motorized wheelchair facing right"], ["\u{1F9D1}\u200D\u{1F9BD}", "person in manual wheelchair"], ["\u{1F9D1}\u200D\u{1F9BD}\u200D\u27A1\uFE0F", "person in manual wheelchair facing right"], ["\u{1F468}\u200D\u{1F9BD}", "man in manual wheelchair"], ["\u{1F468}\u200D\u{1F9BD}\u200D\u27A1\uFE0F", "man in manual wheelchair facing right"], ["\u{1F469}\u200D\u{1F9BD}", "woman in manual wheelchair"], ["\u{1F469}\u200D\u{1F9BD}\u200D\u27A1\uFE0F", "woman in manual wheelchair facing right"], ["\u{1F3C3}", "person running"], ["\u{1F3C3}\u200D\u2642\uFE0F", "man running"], ["\u{1F3C3}\u200D\u2640\uFE0F", "woman running"], ["\u{1F3C3}\u200D\u27A1\uFE0F", "person running facing right"], ["\u{1F3C3}\u200D\u2640\uFE0F\u200D\u27A1\uFE0F", "woman running facing right"], ["\u{1F3C3}\u200D\u2642\uFE0F\u200D\u27A1\uFE0F", "man running facing right"], ["\u{1F483}", "woman dancing"], ["\u{1F57A}", "man dancing"], ["\u{1F574}\uFE0F", "person in suit levitating"], ["\u{1F46F}", "people with bunny ears"], ["\u{1F46F}\u200D\u2642\uFE0F", "men with bunny ears"], ["\u{1F46F}\u200D\u2640\uFE0F", "women with bunny ears"], ["\u{1F9D6}", "person in steamy room"], ["\u{1F9D6}\u200D\u2642\uFE0F", "man in steamy room"], ["\u{1F9D6}\u200D\u2640\uFE0F", "woman in steamy room"], ["\u{1F9D7}", "person climbing"], ["\u{1F9D7}\u200D\u2642\uFE0F", "man climbing"], ["\u{1F9D7}\u200D\u2640\uFE0F", "woman climbing"], ["\u{1F93A}", "person fencing"], ["\u{1F3C7}", "horse racing"], ["\u26F7\uFE0F", "skier"], ["\u{1F3C2}", "snowboarder"], ["\u{1F3CC}\uFE0F", "person golfing"], ["\u{1F3CC}\uFE0F\u200D\u2642\uFE0F", "man golfing"], ["\u{1F3CC}\uFE0F\u200D\u2640\uFE0F", "woman golfing"], ["\u{1F3C4}", "person surfing"], ["\u{1F3C4}\u200D\u2642\uFE0F", "man surfing"], ["\u{1F3C4}\u200D\u2640\uFE0F", "woman surfing"], ["\u{1F6A3}", "person rowing boat"], ["\u{1F6A3}\u200D\u2642\uFE0F", "man rowing boat"], ["\u{1F6A3}\u200D\u2640\uFE0F", "woman rowing boat"], ["\u{1F3CA}", "person swimming"], ["\u{1F3CA}\u200D\u2642\uFE0F", "man swimming"], ["\u{1F3CA}\u200D\u2640\uFE0F", "woman swimming"], ["\u26F9\uFE0F", "person bouncing ball"], ["\u26F9\uFE0F\u200D\u2642\uFE0F", "man bouncing ball"], ["\u26F9\uFE0F\u200D\u2640\uFE0F", "woman bouncing ball"], ["\u{1F3CB}\uFE0F", "person lifting weights"], ["\u{1F3CB}\uFE0F\u200D\u2642\uFE0F", "man lifting weights"], ["\u{1F3CB}\uFE0F\u200D\u2640\uFE0F", "woman lifting weights"], ["\u{1F6B4}", "person biking"], ["\u{1F6B4}\u200D\u2642\uFE0F", "man biking"], ["\u{1F6B4}\u200D\u2640\uFE0F", "woman biking"], ["\u{1F6B5}", "person mountain biking"], ["\u{1F6B5}\u200D\u2642\uFE0F", "man mountain biking"], ["\u{1F6B5}\u200D\u2640\uFE0F", "woman mountain biking"], ["\u{1F938}", "person cartwheeling"], ["\u{1F938}\u200D\u2642\uFE0F", "man cartwheeling"], ["\u{1F938}\u200D\u2640\uFE0F", "woman cartwheeling"], ["\u{1F93C}", "people wrestling"], ["\u{1F93C}\u200D\u2642\uFE0F", "men wrestling"], ["\u{1F93C}\u200D\u2640\uFE0F", "women wrestling"], ["\u{1F93D}", "person playing water polo"], ["\u{1F93D}\u200D\u2642\uFE0F", "man playing water polo"], ["\u{1F93D}\u200D\u2640\uFE0F", "woman playing water polo"], ["\u{1F93E}", "person playing handball"], ["\u{1F93E}\u200D\u2642\uFE0F", "man playing handball"], ["\u{1F93E}\u200D\u2640\uFE0F", "woman playing handball"], ["\u{1F939}", "person juggling"], ["\u{1F939}\u200D\u2642\uFE0F", "man juggling"], ["\u{1F939}\u200D\u2640\uFE0F", "woman juggling"], ["\u{1F9D8}", "person in lotus position"], ["\u{1F9D8}\u200D\u2642\uFE0F", "man in lotus position"], ["\u{1F9D8}\u200D\u2640\uFE0F", "woman in lotus position"], ["\u{1F6C0}", "person taking bath"], ["\u{1F6CC}", "person in bed"], ["\u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1}", "people holding hands"], ["\u{1F46D}", "women holding hands"], ["\u{1F46B}", "woman and man holding hands"], ["\u{1F46C}", "men holding hands"], ["\u{1F48F}", "kiss"], ["\u{1F469}\u200D\u2764\uFE0F\u200D\u{1F48B}\u200D\u{1F468}", "kiss woman, man"], ["\u{1F468}\u200D\u2764\uFE0F\u200D\u{1F48B}\u200D\u{1F468}", "kiss man, man"], ["\u{1F469}\u200D\u2764\uFE0F\u200D\u{1F48B}\u200D\u{1F469}", "kiss woman, woman"], ["\u{1F491}", "couple with heart"], ["\u{1F469}\u200D\u2764\uFE0F\u200D\u{1F468}", "couple with heart woman, man"], ["\u{1F468}\u200D\u2764\uFE0F\u200D\u{1F468}", "couple with heart man, man"], ["\u{1F469}\u200D\u2764\uFE0F\u200D\u{1F469}", "couple with heart woman, woman"], ["\u{1F468}\u200D\u{1F469}\u200D\u{1F466}", "family man, woman, boy"], ["\u{1F468}\u200D\u{1F469}\u200D\u{1F467}", "family man, woman, girl"], ["\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}", "family man, woman, girl, boy"], ["\u{1F468}\u200D\u{1F469}\u200D\u{1F466}\u200D\u{1F466}", "family man, woman, boy, boy"], ["\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F467}", "family man, woman, girl, girl"], ["\u{1F468}\u200D\u{1F468}\u200D\u{1F466}", "family man, man, boy"], ["\u{1F468}\u200D\u{1F468}\u200D\u{1F467}", "family man, man, girl"], ["\u{1F468}\u200D\u{1F468}\u200D\u{1F467}\u200D\u{1F466}", "family man, man, girl, boy"], ["\u{1F468}\u200D\u{1F468}\u200D\u{1F466}\u200D\u{1F466}", "family man, man, boy, boy"], ["\u{1F468}\u200D\u{1F468}\u200D\u{1F467}\u200D\u{1F467}", "family man, man, girl, girl"], ["\u{1F469}\u200D\u{1F469}\u200D\u{1F466}", "family woman, woman, boy"], ["\u{1F469}\u200D\u{1F469}\u200D\u{1F467}", "family woman, woman, girl"], ["\u{1F469}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}", "family woman, woman, girl, boy"], ["\u{1F469}\u200D\u{1F469}\u200D\u{1F466}\u200D\u{1F466}", "family woman, woman, boy, boy"], ["\u{1F469}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F467}", "family woman, woman, girl, girl"], ["\u{1F468}\u200D\u{1F466}", "family man, boy"], ["\u{1F468}\u200D\u{1F466}\u200D\u{1F466}", "family man, boy, boy"], ["\u{1F468}\u200D\u{1F467}", "family man, girl"], ["\u{1F468}\u200D\u{1F467}\u200D\u{1F466}", "family man, girl, boy"], ["\u{1F468}\u200D\u{1F467}\u200D\u{1F467}", "family man, girl, girl"], ["\u{1F469}\u200D\u{1F466}", "family woman, boy"], ["\u{1F469}\u200D\u{1F466}\u200D\u{1F466}", "family woman, boy, boy"], ["\u{1F469}\u200D\u{1F467}", "family woman, girl"], ["\u{1F469}\u200D\u{1F467}\u200D\u{1F466}", "family woman, girl, boy"], ["\u{1F469}\u200D\u{1F467}\u200D\u{1F467}", "family woman, girl, girl"], ["\u{1F5E3}\uFE0F", "speaking head"], ["\u{1F464}", "bust in silhouette"], ["\u{1F465}", "busts in silhouette"], ["\u{1FAC2}", "people hugging"], ["\u{1F46A}", "family"], ["\u{1F9D1}\u200D\u{1F9D1}\u200D\u{1F9D2}", "family adult, adult, child"], ["\u{1F9D1}\u200D\u{1F9D1}\u200D\u{1F9D2}\u200D\u{1F9D2}", "family adult, adult, child, child"], ["\u{1F9D1}\u200D\u{1F9D2}", "family adult, child"], ["\u{1F9D1}\u200D\u{1F9D2}\u200D\u{1F9D2}", "family adult, child, child"], ["\u{1F463}", "footprints"]]], ["Animals & Nature", [["\u{1F435}", "monkey face"], ["\u{1F412}", "monkey"], ["\u{1F98D}", "gorilla"], ["\u{1F9A7}", "orangutan"], ["\u{1F436}", "dog face"], ["\u{1F415}", "dog"], ["\u{1F9AE}", "guide dog"], ["\u{1F415}\u200D\u{1F9BA}", "service dog"], ["\u{1F429}", "poodle"], ["\u{1F43A}", "wolf"], ["\u{1F98A}", "fox"], ["\u{1F99D}", "raccoon"], ["\u{1F431}", "cat face"], ["\u{1F408}", "cat"], ["\u{1F408}\u200D\u2B1B", "black cat"], ["\u{1F981}", "lion"], ["\u{1F42F}", "tiger face"], ["\u{1F405}", "tiger"], ["\u{1F406}", "leopard"], ["\u{1F434}", "horse face"], ["\u{1FACE}", "moose"], ["\u{1FACF}", "donkey"], ["\u{1F40E}", "horse"], ["\u{1F984}", "unicorn"], ["\u{1F993}", "zebra"], ["\u{1F98C}", "deer"], ["\u{1F9AC}", "bison"], ["\u{1F42E}", "cow face"], ["\u{1F402}", "ox"], ["\u{1F403}", "water buffalo"], ["\u{1F404}", "cow"], ["\u{1F437}", "pig face"], ["\u{1F416}", "pig"], ["\u{1F417}", "boar"], ["\u{1F43D}", "pig nose"], ["\u{1F40F}", "ram"], ["\u{1F411}", "ewe"], ["\u{1F410}", "goat"], ["\u{1F42A}", "camel"], ["\u{1F42B}", "two-hump camel"], ["\u{1F999}", "llama"], ["\u{1F992}", "giraffe"], ["\u{1F418}", "elephant"], ["\u{1F9A3}", "mammoth"], ["\u{1F98F}", "rhinoceros"], ["\u{1F99B}", "hippopotamus"], ["\u{1F42D}", "mouse face"], ["\u{1F401}", "mouse"], ["\u{1F400}", "rat"], ["\u{1F439}", "hamster"], ["\u{1F430}", "rabbit face"], ["\u{1F407}", "rabbit"], ["\u{1F43F}\uFE0F", "chipmunk"], ["\u{1F9AB}", "beaver"], ["\u{1F994}", "hedgehog"], ["\u{1F987}", "bat"], ["\u{1F43B}", "bear"], ["\u{1F43B}\u200D\u2744\uFE0F", "polar bear"], ["\u{1F428}", "koala"], ["\u{1F43C}", "panda"], ["\u{1F9A5}", "sloth"], ["\u{1F9A6}", "otter"], ["\u{1F9A8}", "skunk"], ["\u{1F998}", "kangaroo"], ["\u{1F9A1}", "badger"], ["\u{1F43E}", "paw prints"], ["\u{1F983}", "turkey"], ["\u{1F414}", "chicken"], ["\u{1F413}", "rooster"], ["\u{1F423}", "hatching chick"], ["\u{1F424}", "baby chick"], ["\u{1F425}", "front-facing baby chick"], ["\u{1F426}", "bird"], ["\u{1F427}", "penguin"], ["\u{1F54A}\uFE0F", "dove"], ["\u{1F985}", "eagle"], ["\u{1F986}", "duck"], ["\u{1F9A2}", "swan"], ["\u{1F989}", "owl"], ["\u{1F9A4}", "dodo"], ["\u{1FAB6}", "feather"], ["\u{1F9A9}", "flamingo"], ["\u{1F99A}", "peacock"], ["\u{1F99C}", "parrot"], ["\u{1FABD}", "wing"], ["\u{1F426}\u200D\u2B1B", "black bird"], ["\u{1FABF}", "goose"], ["\u{1F426}\u200D\u{1F525}", "phoenix"], ["\u{1F438}", "frog"], ["\u{1F40A}", "crocodile"], ["\u{1F422}", "turtle"], ["\u{1F98E}", "lizard"], ["\u{1F40D}", "snake"], ["\u{1F432}", "dragon face"], ["\u{1F409}", "dragon"], ["\u{1F995}", "sauropod"], ["\u{1F996}", "t-rex"], ["\u{1F433}", "spouting whale"], ["\u{1F40B}", "whale"], ["\u{1F42C}", "dolphin"], ["\u{1F9AD}", "seal"], ["\u{1F41F}", "fish"], ["\u{1F420}", "tropical fish"], ["\u{1F421}", "blowfish"], ["\u{1F988}", "shark"], ["\u{1F419}", "octopus"], ["\u{1F41A}", "spiral shell"], ["\u{1FAB8}", "coral"], ["\u{1FABC}", "jellyfish"], ["\u{1F980}", "crab"], ["\u{1F99E}", "lobster"], ["\u{1F990}", "shrimp"], ["\u{1F991}", "squid"], ["\u{1F9AA}", "oyster"], ["\u{1F40C}", "snail"], ["\u{1F98B}", "butterfly"], ["\u{1F41B}", "bug"], ["\u{1F41C}", "ant"], ["\u{1F41D}", "honeybee"], ["\u{1FAB2}", "beetle"], ["\u{1F41E}", "lady beetle"], ["\u{1F997}", "cricket"], ["\u{1FAB3}", "cockroach"], ["\u{1F577}\uFE0F", "spider"], ["\u{1F578}\uFE0F", "spider web"], ["\u{1F982}", "scorpion"], ["\u{1F99F}", "mosquito"], ["\u{1FAB0}", "fly"], ["\u{1FAB1}", "worm"], ["\u{1F9A0}", "microbe"], ["\u{1F490}", "bouquet"], ["\u{1F338}", "cherry blossom"], ["\u{1F4AE}", "white flower"], ["\u{1FAB7}", "lotus"], ["\u{1F3F5}\uFE0F", "rosette"], ["\u{1F339}", "rose"], ["\u{1F940}", "wilted flower"], ["\u{1F33A}", "hibiscus"], ["\u{1F33B}", "sunflower"], ["\u{1F33C}", "blossom"], ["\u{1F337}", "tulip"], ["\u{1FABB}", "hyacinth"], ["\u{1F331}", "seedling"], ["\u{1FAB4}", "potted plant"], ["\u{1F332}", "evergreen tree"], ["\u{1F333}", "deciduous tree"], ["\u{1F334}", "palm tree"], ["\u{1F335}", "cactus"], ["\u{1F33E}", "sheaf of rice"], ["\u{1F33F}", "herb"], ["\u2618\uFE0F", "shamrock"], ["\u{1F340}", "four leaf clover"], ["\u{1F341}", "maple leaf"], ["\u{1F342}", "fallen leaf"], ["\u{1F343}", "leaf fluttering in wind"], ["\u{1FAB9}", "empty nest"], ["\u{1FABA}", "nest with eggs"], ["\u{1F344}", "mushroom"]]], ["Food & Drink", [["\u{1F347}", "grapes"], ["\u{1F348}", "melon"], ["\u{1F349}", "watermelon"], ["\u{1F34A}", "tangerine"], ["\u{1F34B}", "lemon"], ["\u{1F34B}\u200D\u{1F7E9}", "lime"], ["\u{1F34C}", "banana"], ["\u{1F34D}", "pineapple"], ["\u{1F96D}", "mango"], ["\u{1F34E}", "red apple"], ["\u{1F34F}", "green apple"], ["\u{1F350}", "pear"], ["\u{1F351}", "peach"], ["\u{1F352}", "cherries"], ["\u{1F353}", "strawberry"], ["\u{1FAD0}", "blueberries"], ["\u{1F95D}", "kiwi fruit"], ["\u{1F345}", "tomato"], ["\u{1FAD2}", "olive"], ["\u{1F965}", "coconut"], ["\u{1F951}", "avocado"], ["\u{1F346}", "eggplant"], ["\u{1F954}", "potato"], ["\u{1F955}", "carrot"], ["\u{1F33D}", "ear of corn"], ["\u{1F336}\uFE0F", "hot pepper"], ["\u{1FAD1}", "bell pepper"], ["\u{1F952}", "cucumber"], ["\u{1F96C}", "leafy green"], ["\u{1F966}", "broccoli"], ["\u{1F9C4}", "garlic"], ["\u{1F9C5}", "onion"], ["\u{1F95C}", "peanuts"], ["\u{1FAD8}", "beans"], ["\u{1F330}", "chestnut"], ["\u{1FADA}", "ginger root"], ["\u{1FADB}", "pea pod"], ["\u{1F344}\u200D\u{1F7EB}", "brown mushroom"], ["\u{1F35E}", "bread"], ["\u{1F950}", "croissant"], ["\u{1F956}", "baguette bread"], ["\u{1FAD3}", "flatbread"], ["\u{1F968}", "pretzel"], ["\u{1F96F}", "bagel"], ["\u{1F95E}", "pancakes"], ["\u{1F9C7}", "waffle"], ["\u{1F9C0}", "cheese wedge"], ["\u{1F356}", "meat on bone"], ["\u{1F357}", "poultry leg"], ["\u{1F969}", "cut of meat"], ["\u{1F953}", "bacon"], ["\u{1F354}", "hamburger"], ["\u{1F35F}", "french fries"], ["\u{1F355}", "pizza"], ["\u{1F32D}", "hot dog"], ["\u{1F96A}", "sandwich"], ["\u{1F32E}", "taco"], ["\u{1F32F}", "burrito"], ["\u{1FAD4}", "tamale"], ["\u{1F959}", "stuffed flatbread"], ["\u{1F9C6}", "falafel"], ["\u{1F95A}", "egg"], ["\u{1F373}", "cooking"], ["\u{1F958}", "shallow pan of food"], ["\u{1F372}", "pot of food"], ["\u{1FAD5}", "fondue"], ["\u{1F963}", "bowl with spoon"], ["\u{1F957}", "green salad"], ["\u{1F37F}", "popcorn"], ["\u{1F9C8}", "butter"], ["\u{1F9C2}", "salt"], ["\u{1F96B}", "canned food"], ["\u{1F371}", "bento box"], ["\u{1F358}", "rice cracker"], ["\u{1F359}", "rice ball"], ["\u{1F35A}", "cooked rice"], ["\u{1F35B}", "curry rice"], ["\u{1F35C}", "steaming bowl"], ["\u{1F35D}", "spaghetti"], ["\u{1F360}", "roasted sweet potato"], ["\u{1F362}", "oden"], ["\u{1F363}", "sushi"], ["\u{1F364}", "fried shrimp"], ["\u{1F365}", "fish cake with swirl"], ["\u{1F96E}", "moon cake"], ["\u{1F361}", "dango"], ["\u{1F95F}", "dumpling"], ["\u{1F960}", "fortune cookie"], ["\u{1F961}", "takeout box"], ["\u{1F366}", "soft ice cream"], ["\u{1F367}", "shaved ice"], ["\u{1F368}", "ice cream"], ["\u{1F369}", "doughnut"], ["\u{1F36A}", "cookie"], ["\u{1F382}", "birthday cake"], ["\u{1F370}", "shortcake"], ["\u{1F9C1}", "cupcake"], ["\u{1F967}", "pie"], ["\u{1F36B}", "chocolate bar"], ["\u{1F36C}", "candy"], ["\u{1F36D}", "lollipop"], ["\u{1F36E}", "custard"], ["\u{1F36F}", "honey pot"], ["\u{1F37C}", "baby bottle"], ["\u{1F95B}", "glass of milk"], ["\u2615", "hot beverage"], ["\u{1FAD6}", "teapot"], ["\u{1F375}", "teacup without handle"], ["\u{1F376}", "sake"], ["\u{1F37E}", "bottle with popping cork"], ["\u{1F377}", "wine glass"], ["\u{1F378}", "cocktail glass"], ["\u{1F379}", "tropical drink"], ["\u{1F37A}", "beer mug"], ["\u{1F37B}", "clinking beer mugs"], ["\u{1F942}", "clinking glasses"], ["\u{1F943}", "tumbler glass"], ["\u{1FAD7}", "pouring liquid"], ["\u{1F964}", "cup with straw"], ["\u{1F9CB}", "bubble tea"], ["\u{1F9C3}", "beverage box"], ["\u{1F9C9}", "mate"], ["\u{1F9CA}", "ice"], ["\u{1F962}", "chopsticks"], ["\u{1F37D}\uFE0F", "fork and knife with plate"], ["\u{1F374}", "fork and knife"], ["\u{1F944}", "spoon"], ["\u{1F52A}", "kitchen knife"], ["\u{1FAD9}", "jar"], ["\u{1F3FA}", "amphora"]]], ["Travel & Places", [["\u{1F30D}", "globe showing europe-africa"], ["\u{1F30E}", "globe showing americas"], ["\u{1F30F}", "globe showing asia-australia"], ["\u{1F310}", "globe with meridians"], ["\u{1F5FA}\uFE0F", "world map"], ["\u{1F5FE}", "map of japan"], ["\u{1F9ED}", "compass"], ["\u{1F3D4}\uFE0F", "snow-capped mountain"], ["\u26F0\uFE0F", "mountain"], ["\u{1F30B}", "volcano"], ["\u{1F5FB}", "mount fuji"], ["\u{1F3D5}\uFE0F", "camping"], ["\u{1F3D6}\uFE0F", "beach with umbrella"], ["\u{1F3DC}\uFE0F", "desert"], ["\u{1F3DD}\uFE0F", "desert island"], ["\u{1F3DE}\uFE0F", "national park"], ["\u{1F3DF}\uFE0F", "stadium"], ["\u{1F3DB}\uFE0F", "classical building"], ["\u{1F3D7}\uFE0F", "building construction"], ["\u{1F9F1}", "brick"], ["\u{1FAA8}", "rock"], ["\u{1FAB5}", "wood"], ["\u{1F6D6}", "hut"], ["\u{1F3D8}\uFE0F", "houses"], ["\u{1F3DA}\uFE0F", "derelict house"], ["\u{1F3E0}", "house"], ["\u{1F3E1}", "house with garden"], ["\u{1F3E2}", "office building"], ["\u{1F3E3}", "japanese post office"], ["\u{1F3E4}", "post office"], ["\u{1F3E5}", "hospital"], ["\u{1F3E6}", "bank"], ["\u{1F3E8}", "hotel"], ["\u{1F3E9}", "love hotel"], ["\u{1F3EA}", "convenience store"], ["\u{1F3EB}", "school"], ["\u{1F3EC}", "department store"], ["\u{1F3ED}", "factory"], ["\u{1F3EF}", "japanese castle"], ["\u{1F3F0}", "castle"], ["\u{1F492}", "wedding"], ["\u{1F5FC}", "tokyo tower"], ["\u{1F5FD}", "statue of liberty"], ["\u26EA", "church"], ["\u{1F54C}", "mosque"], ["\u{1F6D5}", "hindu temple"], ["\u{1F54D}", "synagogue"], ["\u26E9\uFE0F", "shinto shrine"], ["\u{1F54B}", "kaaba"], ["\u26F2", "fountain"], ["\u26FA", "tent"], ["\u{1F301}", "foggy"], ["\u{1F303}", "night with stars"], ["\u{1F3D9}\uFE0F", "cityscape"], ["\u{1F304}", "sunrise over mountains"], ["\u{1F305}", "sunrise"], ["\u{1F306}", "cityscape at dusk"], ["\u{1F307}", "sunset"], ["\u{1F309}", "bridge at night"], ["\u2668\uFE0F", "hot springs"], ["\u{1F3A0}", "carousel horse"], ["\u{1F6DD}", "playground slide"], ["\u{1F3A1}", "ferris wheel"], ["\u{1F3A2}", "roller coaster"], ["\u{1F488}", "barber pole"], ["\u{1F3AA}", "circus tent"], ["\u{1F682}", "locomotive"], ["\u{1F683}", "railway car"], ["\u{1F684}", "high-speed train"], ["\u{1F685}", "bullet train"], ["\u{1F686}", "train"], ["\u{1F687}", "metro"], ["\u{1F688}", "light rail"], ["\u{1F689}", "station"], ["\u{1F68A}", "tram"], ["\u{1F69D}", "monorail"], ["\u{1F69E}", "mountain railway"], ["\u{1F68B}", "tram car"], ["\u{1F68C}", "bus"], ["\u{1F68D}", "oncoming bus"], ["\u{1F68E}", "trolleybus"], ["\u{1F690}", "minibus"], ["\u{1F691}", "ambulance"], ["\u{1F692}", "fire engine"], ["\u{1F693}", "police car"], ["\u{1F694}", "oncoming police car"], ["\u{1F695}", "taxi"], ["\u{1F696}", "oncoming taxi"], ["\u{1F697}", "automobile"], ["\u{1F698}", "oncoming automobile"], ["\u{1F699}", "sport utility vehicle"], ["\u{1F6FB}", "pickup truck"], ["\u{1F69A}", "delivery truck"], ["\u{1F69B}", "articulated lorry"], ["\u{1F69C}", "tractor"], ["\u{1F3CE}\uFE0F", "racing car"], ["\u{1F3CD}\uFE0F", "motorcycle"], ["\u{1F6F5}", "motor scooter"], ["\u{1F9BD}", "manual wheelchair"], ["\u{1F9BC}", "motorized wheelchair"], ["\u{1F6FA}", "auto rickshaw"], ["\u{1F6B2}", "bicycle"], ["\u{1F6F4}", "kick scooter"], ["\u{1F6F9}", "skateboard"], ["\u{1F6FC}", "roller skate"], ["\u{1F68F}", "bus stop"], ["\u{1F6E3}\uFE0F", "motorway"], ["\u{1F6E4}\uFE0F", "railway track"], ["\u{1F6E2}\uFE0F", "oil drum"], ["\u26FD", "fuel pump"], ["\u{1F6DE}", "wheel"], ["\u{1F6A8}", "police car light"], ["\u{1F6A5}", "horizontal traffic light"], ["\u{1F6A6}", "vertical traffic light"], ["\u{1F6D1}", "stop sign"], ["\u{1F6A7}", "construction"], ["\u2693", "anchor"], ["\u{1F6DF}", "ring buoy"], ["\u26F5", "sailboat"], ["\u{1F6F6}", "canoe"], ["\u{1F6A4}", "speedboat"], ["\u{1F6F3}\uFE0F", "passenger ship"], ["\u26F4\uFE0F", "ferry"], ["\u{1F6E5}\uFE0F", "motor boat"], ["\u{1F6A2}", "ship"], ["\u2708\uFE0F", "airplane"], ["\u{1F6E9}\uFE0F", "small airplane"], ["\u{1F6EB}", "airplane departure"], ["\u{1F6EC}", "airplane arrival"], ["\u{1FA82}", "parachute"], ["\u{1F4BA}", "seat"], ["\u{1F681}", "helicopter"], ["\u{1F69F}", "suspension railway"], ["\u{1F6A0}", "mountain cableway"], ["\u{1F6A1}", "aerial tramway"], ["\u{1F6F0}\uFE0F", "satellite"], ["\u{1F680}", "rocket"], ["\u{1F6F8}", "flying saucer"], ["\u{1F6CE}\uFE0F", "bellhop bell"], ["\u{1F9F3}", "luggage"], ["\u231B", "hourglass done"], ["\u23F3", "hourglass not done"], ["\u231A", "watch"], ["\u23F0", "alarm clock"], ["\u23F1\uFE0F", "stopwatch"], ["\u23F2\uFE0F", "timer clock"], ["\u{1F570}\uFE0F", "mantelpiece clock"], ["\u{1F55B}", "twelve o\u2019clock"], ["\u{1F567}", "twelve-thirty"], ["\u{1F550}", "one o\u2019clock"], ["\u{1F55C}", "one-thirty"], ["\u{1F551}", "two o\u2019clock"], ["\u{1F55D}", "two-thirty"], ["\u{1F552}", "three o\u2019clock"], ["\u{1F55E}", "three-thirty"], ["\u{1F553}", "four o\u2019clock"], ["\u{1F55F}", "four-thirty"], ["\u{1F554}", "five o\u2019clock"], ["\u{1F560}", "five-thirty"], ["\u{1F555}", "six o\u2019clock"], ["\u{1F561}", "six-thirty"], ["\u{1F556}", "seven o\u2019clock"], ["\u{1F562}", "seven-thirty"], ["\u{1F557}", "eight o\u2019clock"], ["\u{1F563}", "eight-thirty"], ["\u{1F558}", "nine o\u2019clock"], ["\u{1F564}", "nine-thirty"], ["\u{1F559}", "ten o\u2019clock"], ["\u{1F565}", "ten-thirty"], ["\u{1F55A}", "eleven o\u2019clock"], ["\u{1F566}", "eleven-thirty"], ["\u{1F311}", "new moon"], ["\u{1F312}", "waxing crescent moon"], ["\u{1F313}", "first quarter moon"], ["\u{1F314}", "waxing gibbous moon"], ["\u{1F315}", "full moon"], ["\u{1F316}", "waning gibbous moon"], ["\u{1F317}", "last quarter moon"], ["\u{1F318}", "waning crescent moon"], ["\u{1F319}", "crescent moon"], ["\u{1F31A}", "new moon face"], ["\u{1F31B}", "first quarter moon face"], ["\u{1F31C}", "last quarter moon face"], ["\u{1F321}\uFE0F", "thermometer"], ["\u2600\uFE0F", "sun"], ["\u{1F31D}", "full moon face"], ["\u{1F31E}", "sun with face"], ["\u{1FA90}", "ringed planet"], ["\u2B50", "star"], ["\u{1F31F}", "glowing star"], ["\u{1F320}", "shooting star"], ["\u{1F30C}", "milky way"], ["\u2601\uFE0F", "cloud"], ["\u26C5", "sun behind cloud"], ["\u26C8\uFE0F", "cloud with lightning and rain"], ["\u{1F324}\uFE0F", "sun behind small cloud"], ["\u{1F325}\uFE0F", "sun behind large cloud"], ["\u{1F326}\uFE0F", "sun behind rain cloud"], ["\u{1F327}\uFE0F", "cloud with rain"], ["\u{1F328}\uFE0F", "cloud with snow"], ["\u{1F329}\uFE0F", "cloud with lightning"], ["\u{1F32A}\uFE0F", "tornado"], ["\u{1F32B}\uFE0F", "fog"], ["\u{1F32C}\uFE0F", "wind face"], ["\u{1F300}", "cyclone"], ["\u{1F308}", "rainbow"], ["\u{1F302}", "closed umbrella"], ["\u2602\uFE0F", "umbrella"], ["\u2614", "umbrella with rain drops"], ["\u26F1\uFE0F", "umbrella on ground"], ["\u26A1", "high voltage"], ["\u2744\uFE0F", "snowflake"], ["\u2603\uFE0F", "snowman"], ["\u26C4", "snowman without snow"], ["\u2604\uFE0F", "comet"], ["\u{1F525}", "fire"], ["\u{1F4A7}", "droplet"], ["\u{1F30A}", "water wave"]]], ["Activities", [["\u{1F383}", "jack-o-lantern"], ["\u{1F384}", "christmas tree"], ["\u{1F386}", "fireworks"], ["\u{1F387}", "sparkler"], ["\u{1F9E8}", "firecracker"], ["\u2728", "sparkles"], ["\u{1F388}", "balloon"], ["\u{1F389}", "party popper"], ["\u{1F38A}", "confetti ball"], ["\u{1F38B}", "tanabata tree"], ["\u{1F38D}", "pine decoration"], ["\u{1F38E}", "japanese dolls"], ["\u{1F38F}", "carp streamer"], ["\u{1F390}", "wind chime"], ["\u{1F391}", "moon viewing ceremony"], ["\u{1F9E7}", "red envelope"], ["\u{1F380}", "ribbon"], ["\u{1F381}", "wrapped gift"], ["\u{1F397}\uFE0F", "reminder ribbon"], ["\u{1F39F}\uFE0F", "admission tickets"], ["\u{1F3AB}", "ticket"], ["\u{1F396}\uFE0F", "military medal"], ["\u{1F3C6}", "trophy"], ["\u{1F3C5}", "sports medal"], ["\u{1F947}", "1st place medal"], ["\u{1F948}", "2nd place medal"], ["\u{1F949}", "3rd place medal"], ["\u26BD", "soccer ball"], ["\u26BE", "baseball"], ["\u{1F94E}", "softball"], ["\u{1F3C0}", "basketball"], ["\u{1F3D0}", "volleyball"], ["\u{1F3C8}", "american football"], ["\u{1F3C9}", "rugby football"], ["\u{1F3BE}", "tennis"], ["\u{1F94F}", "flying disc"], ["\u{1F3B3}", "bowling"], ["\u{1F3CF}", "cricket game"], ["\u{1F3D1}", "field hockey"], ["\u{1F3D2}", "ice hockey"], ["\u{1F94D}", "lacrosse"], ["\u{1F3D3}", "ping pong"], ["\u{1F3F8}", "badminton"], ["\u{1F94A}", "boxing glove"], ["\u{1F94B}", "martial arts uniform"], ["\u{1F945}", "goal net"], ["\u26F8\uFE0F", "ice skate"], ["\u{1F3A3}", "fishing pole"], ["\u{1F93F}", "diving mask"], ["\u{1F3BD}", "running shirt"], ["\u{1F3BF}", "skis"], ["\u{1F6F7}", "sled"], ["\u{1F94C}", "curling stone"], ["\u{1F3AF}", "bullseye"], ["\u{1FA80}", "yo-yo"], ["\u{1FA81}", "kite"], ["\u{1F52B}", "water pistol"], ["\u{1F3B1}", "pool 8 ball"], ["\u{1F52E}", "crystal ball"], ["\u{1FA84}", "magic wand"], ["\u{1F3AE}", "video game"], ["\u{1F579}\uFE0F", "joystick"], ["\u{1F3B0}", "slot machine"], ["\u{1F3B2}", "game die"], ["\u{1F9E9}", "puzzle piece"], ["\u{1F9F8}", "teddy bear"], ["\u{1FA85}", "pi\xF1ata"], ["\u{1FAA9}", "mirror ball"], ["\u{1FA86}", "nesting dolls"], ["\u2660\uFE0F", "spade suit"], ["\u2665\uFE0F", "heart suit"], ["\u2666\uFE0F", "diamond suit"], ["\u2663\uFE0F", "club suit"], ["\u265F\uFE0F", "chess pawn"], ["\u{1F0CF}", "joker"], ["\u{1F004}", "mahjong red dragon"], ["\u{1F3B4}", "flower playing cards"], ["\u{1F3AD}", "performing arts"], ["\u{1F5BC}\uFE0F", "framed picture"], ["\u{1F3A8}", "artist palette"], ["\u{1F9F5}", "thread"], ["\u{1FAA1}", "sewing needle"], ["\u{1F9F6}", "yarn"], ["\u{1FAA2}", "knot"]]], ["Objects", [["\u{1F453}", "glasses"], ["\u{1F576}\uFE0F", "sunglasses"], ["\u{1F97D}", "goggles"], ["\u{1F97C}", "lab coat"], ["\u{1F9BA}", "safety vest"], ["\u{1F454}", "necktie"], ["\u{1F455}", "t-shirt"], ["\u{1F456}", "jeans"], ["\u{1F9E3}", "scarf"], ["\u{1F9E4}", "gloves"], ["\u{1F9E5}", "coat"], ["\u{1F9E6}", "socks"], ["\u{1F457}", "dress"], ["\u{1F458}", "kimono"], ["\u{1F97B}", "sari"], ["\u{1FA71}", "one-piece swimsuit"], ["\u{1FA72}", "briefs"], ["\u{1FA73}", "shorts"], ["\u{1F459}", "bikini"], ["\u{1F45A}", "woman\u2019s clothes"], ["\u{1FAAD}", "folding hand fan"], ["\u{1F45B}", "purse"], ["\u{1F45C}", "handbag"], ["\u{1F45D}", "clutch bag"], ["\u{1F6CD}\uFE0F", "shopping bags"], ["\u{1F392}", "backpack"], ["\u{1FA74}", "thong sandal"], ["\u{1F45E}", "man\u2019s shoe"], ["\u{1F45F}", "running shoe"], ["\u{1F97E}", "hiking boot"], ["\u{1F97F}", "flat shoe"], ["\u{1F460}", "high-heeled shoe"], ["\u{1F461}", "woman\u2019s sandal"], ["\u{1FA70}", "ballet shoes"], ["\u{1F462}", "woman\u2019s boot"], ["\u{1FAAE}", "hair pick"], ["\u{1F451}", "crown"], ["\u{1F452}", "woman\u2019s hat"], ["\u{1F3A9}", "top hat"], ["\u{1F393}", "graduation cap"], ["\u{1F9E2}", "billed cap"], ["\u{1FA96}", "military helmet"], ["\u26D1\uFE0F", "rescue worker\u2019s helmet"], ["\u{1F4FF}", "prayer beads"], ["\u{1F484}", "lipstick"], ["\u{1F48D}", "ring"], ["\u{1F48E}", "gem stone"], ["\u{1F507}", "muted speaker"], ["\u{1F508}", "speaker low volume"], ["\u{1F509}", "speaker medium volume"], ["\u{1F50A}", "speaker high volume"], ["\u{1F4E2}", "loudspeaker"], ["\u{1F4E3}", "megaphone"], ["\u{1F4EF}", "postal horn"], ["\u{1F514}", "bell"], ["\u{1F515}", "bell with slash"], ["\u{1F3BC}", "musical score"], ["\u{1F3B5}", "musical note"], ["\u{1F3B6}", "musical notes"], ["\u{1F399}\uFE0F", "studio microphone"], ["\u{1F39A}\uFE0F", "level slider"], ["\u{1F39B}\uFE0F", "control knobs"], ["\u{1F3A4}", "microphone"], ["\u{1F3A7}", "headphone"], ["\u{1F4FB}", "radio"], ["\u{1F3B7}", "saxophone"], ["\u{1F3BA}", "trumpet"], ["\u{1FA97}", "accordion"], ["\u{1F3B8}", "guitar"], ["\u{1F3B9}", "musical keyboard"], ["\u{1F3BB}", "violin"], ["\u{1FA95}", "banjo"], ["\u{1F941}", "drum"], ["\u{1FA98}", "long drum"], ["\u{1FA87}", "maracas"], ["\u{1FA88}", "flute"], ["\u{1F4F1}", "mobile phone"], ["\u{1F4F2}", "mobile phone with arrow"], ["\u260E\uFE0F", "telephone"], ["\u{1F4DE}", "telephone receiver"], ["\u{1F4DF}", "pager"], ["\u{1F4E0}", "fax machine"], ["\u{1F50B}", "battery"], ["\u{1FAAB}", "low battery"], ["\u{1F50C}", "electric plug"], ["\u{1F4BB}", "laptop"], ["\u{1F5A5}\uFE0F", "desktop computer"], ["\u{1F5A8}\uFE0F", "printer"], ["\u2328\uFE0F", "keyboard"], ["\u{1F5B1}\uFE0F", "computer mouse"], ["\u{1F5B2}\uFE0F", "trackball"], ["\u{1F4BD}", "computer disk"], ["\u{1F4BE}", "floppy disk"], ["\u{1F4BF}", "optical disk"], ["\u{1F4C0}", "dvd"], ["\u{1F9EE}", "abacus"], ["\u{1F3A5}", "movie camera"], ["\u{1F39E}\uFE0F", "film frames"], ["\u{1F4FD}\uFE0F", "film projector"], ["\u{1F3AC}", "clapper board"], ["\u{1F4FA}", "television"], ["\u{1F4F7}", "camera"], ["\u{1F4F8}", "camera with flash"], ["\u{1F4F9}", "video camera"], ["\u{1F4FC}", "videocassette"], ["\u{1F50D}", "magnifying glass tilted left"], ["\u{1F50E}", "magnifying glass tilted right"], ["\u{1F56F}\uFE0F", "candle"], ["\u{1F4A1}", "light bulb"], ["\u{1F526}", "flashlight"], ["\u{1F3EE}", "red paper lantern"], ["\u{1FA94}", "diya lamp"], ["\u{1F4D4}", "notebook with decorative cover"], ["\u{1F4D5}", "closed book"], ["\u{1F4D6}", "open book"], ["\u{1F4D7}", "green book"], ["\u{1F4D8}", "blue book"], ["\u{1F4D9}", "orange book"], ["\u{1F4DA}", "books"], ["\u{1F4D3}", "notebook"], ["\u{1F4D2}", "ledger"], ["\u{1F4C3}", "page with curl"], ["\u{1F4DC}", "scroll"], ["\u{1F4C4}", "page facing up"], ["\u{1F4F0}", "newspaper"], ["\u{1F5DE}\uFE0F", "rolled-up newspaper"], ["\u{1F4D1}", "bookmark tabs"], ["\u{1F516}", "bookmark"], ["\u{1F3F7}\uFE0F", "label"], ["\u{1FA99}", "coin"], ["\u{1F4B0}", "money bag"], ["\u{1F4B4}", "yen banknote"], ["\u{1F4B5}", "dollar banknote"], ["\u{1F4B6}", "euro banknote"], ["\u{1F4B7}", "pound banknote"], ["\u{1F4B8}", "money with wings"], ["\u{1F4B3}", "credit card"], ["\u{1F9FE}", "receipt"], ["\u{1F4B9}", "chart increasing with yen"], ["\u2709\uFE0F", "envelope"], ["\u{1F4E7}", "e-mail"], ["\u{1F4E8}", "incoming envelope"], ["\u{1F4E9}", "envelope with arrow"], ["\u{1F4E4}", "outbox tray"], ["\u{1F4E5}", "inbox tray"], ["\u{1F4E6}", "package"], ["\u{1F4EB}", "closed mailbox with raised flag"], ["\u{1F4EA}", "closed mailbox with lowered flag"], ["\u{1F4EC}", "open mailbox with raised flag"], ["\u{1F4ED}", "open mailbox with lowered flag"], ["\u{1F4EE}", "postbox"], ["\u{1F5F3}\uFE0F", "ballot box with ballot"], ["\u270F\uFE0F", "pencil"], ["\u2712\uFE0F", "black nib"], ["\u{1F58B}\uFE0F", "fountain pen"], ["\u{1F58A}\uFE0F", "pen"], ["\u{1F58C}\uFE0F", "paintbrush"], ["\u{1F58D}\uFE0F", "crayon"], ["\u{1F4DD}", "memo"], ["\u{1F4BC}", "briefcase"], ["\u{1F4C1}", "file folder"], ["\u{1F4C2}", "open file folder"], ["\u{1F5C2}\uFE0F", "card index dividers"], ["\u{1F4C5}", "calendar"], ["\u{1F4C6}", "tear-off calendar"], ["\u{1F5D2}\uFE0F", "spiral notepad"], ["\u{1F5D3}\uFE0F", "spiral calendar"], ["\u{1F4C7}", "card index"], ["\u{1F4C8}", "chart increasing"], ["\u{1F4C9}", "chart decreasing"], ["\u{1F4CA}", "bar chart"], ["\u{1F4CB}", "clipboard"], ["\u{1F4CC}", "pushpin"], ["\u{1F4CD}", "round pushpin"], ["\u{1F4CE}", "paperclip"], ["\u{1F587}\uFE0F", "linked paperclips"], ["\u{1F4CF}", "straight ruler"], ["\u{1F4D0}", "triangular ruler"], ["\u2702\uFE0F", "scissors"], ["\u{1F5C3}\uFE0F", "card file box"], ["\u{1F5C4}\uFE0F", "file cabinet"], ["\u{1F5D1}\uFE0F", "wastebasket"], ["\u{1F512}", "locked"], ["\u{1F513}", "unlocked"], ["\u{1F50F}", "locked with pen"], ["\u{1F510}", "locked with key"], ["\u{1F511}", "key"], ["\u{1F5DD}\uFE0F", "old key"], ["\u{1F528}", "hammer"], ["\u{1FA93}", "axe"], ["\u26CF\uFE0F", "pick"], ["\u2692\uFE0F", "hammer and pick"], ["\u{1F6E0}\uFE0F", "hammer and wrench"], ["\u{1F5E1}\uFE0F", "dagger"], ["\u2694\uFE0F", "crossed swords"], ["\u{1F4A3}", "bomb"], ["\u{1FA83}", "boomerang"], ["\u{1F3F9}", "bow and arrow"], ["\u{1F6E1}\uFE0F", "shield"], ["\u{1FA9A}", "carpentry saw"], ["\u{1F527}", "wrench"], ["\u{1FA9B}", "screwdriver"], ["\u{1F529}", "nut and bolt"], ["\u2699\uFE0F", "gear"], ["\u{1F5DC}\uFE0F", "clamp"], ["\u2696\uFE0F", "balance scale"], ["\u{1F9AF}", "white cane"], ["\u{1F517}", "link"], ["\u26D3\uFE0F\u200D\u{1F4A5}", "broken chain"], ["\u26D3\uFE0F", "chains"], ["\u{1FA9D}", "hook"], ["\u{1F9F0}", "toolbox"], ["\u{1F9F2}", "magnet"], ["\u{1FA9C}", "ladder"], ["\u2697\uFE0F", "alembic"], ["\u{1F9EA}", "test tube"], ["\u{1F9EB}", "petri dish"], ["\u{1F9EC}", "dna"], ["\u{1F52C}", "microscope"], ["\u{1F52D}", "telescope"], ["\u{1F4E1}", "satellite antenna"], ["\u{1F489}", "syringe"], ["\u{1FA78}", "drop of blood"], ["\u{1F48A}", "pill"], ["\u{1FA79}", "adhesive bandage"], ["\u{1FA7C}", "crutch"], ["\u{1FA7A}", "stethoscope"], ["\u{1FA7B}", "x-ray"], ["\u{1F6AA}", "door"], ["\u{1F6D7}", "elevator"], ["\u{1FA9E}", "mirror"], ["\u{1FA9F}", "window"], ["\u{1F6CF}\uFE0F", "bed"], ["\u{1F6CB}\uFE0F", "couch and lamp"], ["\u{1FA91}", "chair"], ["\u{1F6BD}", "toilet"], ["\u{1FAA0}", "plunger"], ["\u{1F6BF}", "shower"], ["\u{1F6C1}", "bathtub"], ["\u{1FAA4}", "mouse trap"], ["\u{1FA92}", "razor"], ["\u{1F9F4}", "lotion bottle"], ["\u{1F9F7}", "safety pin"], ["\u{1F9F9}", "broom"], ["\u{1F9FA}", "basket"], ["\u{1F9FB}", "roll of paper"], ["\u{1FAA3}", "bucket"], ["\u{1F9FC}", "soap"], ["\u{1FAE7}", "bubbles"], ["\u{1FAA5}", "toothbrush"], ["\u{1F9FD}", "sponge"], ["\u{1F9EF}", "fire extinguisher"], ["\u{1F6D2}", "shopping cart"], ["\u{1F6AC}", "cigarette"], ["\u26B0\uFE0F", "coffin"], ["\u{1FAA6}", "headstone"], ["\u26B1\uFE0F", "funeral urn"], ["\u{1F9FF}", "nazar amulet"], ["\u{1FAAC}", "hamsa"], ["\u{1F5FF}", "moai"], ["\u{1FAA7}", "placard"], ["\u{1FAAA}", "identification card"]]], ["Symbols", [["\u{1F3E7}", "atm sign"], ["\u{1F6AE}", "litter in bin sign"], ["\u{1F6B0}", "potable water"], ["\u267F", "wheelchair symbol"], ["\u{1F6B9}", "men\u2019s room"], ["\u{1F6BA}", "women\u2019s room"], ["\u{1F6BB}", "restroom"], ["\u{1F6BC}", "baby symbol"], ["\u{1F6BE}", "water closet"], ["\u{1F6C2}", "passport control"], ["\u{1F6C3}", "customs"], ["\u{1F6C4}", "baggage claim"], ["\u{1F6C5}", "left luggage"], ["\u26A0\uFE0F", "warning"], ["\u{1F6B8}", "children crossing"], ["\u26D4", "no entry"], ["\u{1F6AB}", "prohibited"], ["\u{1F6B3}", "no bicycles"], ["\u{1F6AD}", "no smoking"], ["\u{1F6AF}", "no littering"], ["\u{1F6B1}", "non-potable water"], ["\u{1F6B7}", "no pedestrians"], ["\u{1F4F5}", "no mobile phones"], ["\u{1F51E}", "no one under eighteen"], ["\u2622\uFE0F", "radioactive"], ["\u2623\uFE0F", "biohazard"], ["\u2B06\uFE0F", "up arrow"], ["\u2197\uFE0F", "up-right arrow"], ["\u27A1\uFE0F", "right arrow"], ["\u2198\uFE0F", "down-right arrow"], ["\u2B07\uFE0F", "down arrow"], ["\u2199\uFE0F", "down-left arrow"], ["\u2B05\uFE0F", "left arrow"], ["\u2196\uFE0F", "up-left arrow"], ["\u2195\uFE0F", "up-down arrow"], ["\u2194\uFE0F", "left-right arrow"], ["\u21A9\uFE0F", "right arrow curving left"], ["\u21AA\uFE0F", "left arrow curving right"], ["\u2934\uFE0F", "right arrow curving up"], ["\u2935\uFE0F", "right arrow curving down"], ["\u{1F503}", "clockwise vertical arrows"], ["\u{1F504}", "counterclockwise arrows button"], ["\u{1F519}", "back arrow"], ["\u{1F51A}", "end arrow"], ["\u{1F51B}", "on! arrow"], ["\u{1F51C}", "soon arrow"], ["\u{1F51D}", "top arrow"], ["\u{1F6D0}", "place of worship"], ["\u269B\uFE0F", "atom symbol"], ["\u{1F549}\uFE0F", "om"], ["\u2721\uFE0F", "star of david"], ["\u2638\uFE0F", "wheel of dharma"], ["\u262F\uFE0F", "yin yang"], ["\u271D\uFE0F", "latin cross"], ["\u2626\uFE0F", "orthodox cross"], ["\u262A\uFE0F", "star and crescent"], ["\u262E\uFE0F", "peace symbol"], ["\u{1F54E}", "menorah"], ["\u{1F52F}", "dotted six-pointed star"], ["\u{1FAAF}", "khanda"], ["\u2648", "aries"], ["\u2649", "taurus"], ["\u264A", "gemini"], ["\u264B", "cancer"], ["\u264C", "leo"], ["\u264D", "virgo"], ["\u264E", "libra"], ["\u264F", "scorpio"], ["\u2650", "sagittarius"], ["\u2651", "capricorn"], ["\u2652", "aquarius"], ["\u2653", "pisces"], ["\u26CE", "ophiuchus"], ["\u{1F500}", "shuffle tracks button"], ["\u{1F501}", "repeat button"], ["\u{1F502}", "repeat single button"], ["\u25B6\uFE0F", "play button"], ["\u23E9", "fast-forward button"], ["\u23ED\uFE0F", "next track button"], ["\u23EF\uFE0F", "play or pause button"], ["\u25C0\uFE0F", "reverse button"], ["\u23EA", "fast reverse button"], ["\u23EE\uFE0F", "last track button"], ["\u{1F53C}", "upwards button"], ["\u23EB", "fast up button"], ["\u{1F53D}", "downwards button"], ["\u23EC", "fast down button"], ["\u23F8\uFE0F", "pause button"], ["\u23F9\uFE0F", "stop button"], ["\u23FA\uFE0F", "record button"], ["\u23CF\uFE0F", "eject button"], ["\u{1F3A6}", "cinema"], ["\u{1F505}", "dim button"], ["\u{1F506}", "bright button"], ["\u{1F4F6}", "antenna bars"], ["\u{1F6DC}", "wireless"], ["\u{1F4F3}", "vibration mode"], ["\u{1F4F4}", "mobile phone off"], ["\u2640\uFE0F", "female sign"], ["\u2642\uFE0F", "male sign"], ["\u26A7\uFE0F", "transgender symbol"], ["\u2716\uFE0F", "multiply"], ["\u2795", "plus"], ["\u2796", "minus"], ["\u2797", "divide"], ["\u{1F7F0}", "heavy equals sign"], ["\u267E\uFE0F", "infinity"], ["\u203C\uFE0F", "double exclamation mark"], ["\u2049\uFE0F", "exclamation question mark"], ["\u2753", "red question mark"], ["\u2754", "white question mark"], ["\u2755", "white exclamation mark"], ["\u2757", "red exclamation mark"], ["\u3030\uFE0F", "wavy dash"], ["\u{1F4B1}", "currency exchange"], ["\u{1F4B2}", "heavy dollar sign"], ["\u2695\uFE0F", "medical symbol"], ["\u267B\uFE0F", "recycling symbol"], ["\u269C\uFE0F", "fleur-de-lis"], ["\u{1F531}", "trident emblem"], ["\u{1F4DB}", "name badge"], ["\u{1F530}", "japanese symbol for beginner"], ["\u2B55", "hollow red circle"], ["\u2705", "check mark button"], ["\u2611\uFE0F", "check box with check"], ["\u2714\uFE0F", "check mark"], ["\u274C", "cross mark"], ["\u274E", "cross mark button"], ["\u27B0", "curly loop"], ["\u27BF", "double curly loop"], ["\u303D\uFE0F", "part alternation mark"], ["\u2733\uFE0F", "eight-spoked asterisk"], ["\u2734\uFE0F", "eight-pointed star"], ["\u2747\uFE0F", "sparkle"], ["\xA9\uFE0F", "copyright"], ["\xAE\uFE0F", "registered"], ["\u2122\uFE0F", "trade mark"], ["#\uFE0F\u20E3", "keycap #"], ["*\uFE0F\u20E3", "keycap *"], ["0\uFE0F\u20E3", "keycap 0"], ["1\uFE0F\u20E3", "keycap 1"], ["2\uFE0F\u20E3", "keycap 2"], ["3\uFE0F\u20E3", "keycap 3"], ["4\uFE0F\u20E3", "keycap 4"], ["5\uFE0F\u20E3", "keycap 5"], ["6\uFE0F\u20E3", "keycap 6"], ["7\uFE0F\u20E3", "keycap 7"], ["8\uFE0F\u20E3", "keycap 8"], ["9\uFE0F\u20E3", "keycap 9"], ["\u{1F51F}", "keycap 10"], ["\u{1F520}", "input latin uppercase"], ["\u{1F521}", "input latin lowercase"], ["\u{1F522}", "input numbers"], ["\u{1F523}", "input symbols"], ["\u{1F524}", "input latin letters"], ["\u{1F170}\uFE0F", "a button (blood type)"], ["\u{1F18E}", "ab button (blood type)"], ["\u{1F171}\uFE0F", "b button (blood type)"], ["\u{1F191}", "cl button"], ["\u{1F192}", "cool button"], ["\u{1F193}", "free button"], ["\u2139\uFE0F", "information"], ["\u{1F194}", "id button"], ["\u24C2\uFE0F", "circled m"], ["\u{1F195}", "new button"], ["\u{1F196}", "ng button"], ["\u{1F17E}\uFE0F", "o button (blood type)"], ["\u{1F197}", "ok button"], ["\u{1F17F}\uFE0F", "p button"], ["\u{1F198}", "sos button"], ["\u{1F199}", "up! button"], ["\u{1F19A}", "vs button"], ["\u{1F201}", "japanese \u201Chere\u201D button"], ["\u{1F202}\uFE0F", "japanese \u201Cservice charge\u201D button"], ["\u{1F237}\uFE0F", "japanese \u201Cmonthly amount\u201D button"], ["\u{1F236}", "japanese \u201Cnot free of charge\u201D button"], ["\u{1F22F}", "japanese \u201Creserved\u201D button"], ["\u{1F250}", "japanese \u201Cbargain\u201D button"], ["\u{1F239}", "japanese \u201Cdiscount\u201D button"], ["\u{1F21A}", "japanese \u201Cfree of charge\u201D button"], ["\u{1F232}", "japanese \u201Cprohibited\u201D button"], ["\u{1F251}", "japanese \u201Cacceptable\u201D button"], ["\u{1F238}", "japanese \u201Capplication\u201D button"], ["\u{1F234}", "japanese \u201Cpassing grade\u201D button"], ["\u{1F233}", "japanese \u201Cvacancy\u201D button"], ["\u3297\uFE0F", "japanese \u201Ccongratulations\u201D button"], ["\u3299\uFE0F", "japanese \u201Csecret\u201D button"], ["\u{1F23A}", "japanese \u201Copen for business\u201D button"], ["\u{1F235}", "japanese \u201Cno vacancy\u201D button"], ["\u{1F534}", "red circle"], ["\u{1F7E0}", "orange circle"], ["\u{1F7E1}", "yellow circle"], ["\u{1F7E2}", "green circle"], ["\u{1F535}", "blue circle"], ["\u{1F7E3}", "purple circle"], ["\u{1F7E4}", "brown circle"], ["\u26AB", "black circle"], ["\u26AA", "white circle"], ["\u{1F7E5}", "red square"], ["\u{1F7E7}", "orange square"], ["\u{1F7E8}", "yellow square"], ["\u{1F7E9}", "green square"], ["\u{1F7E6}", "blue square"], ["\u{1F7EA}", "purple square"], ["\u{1F7EB}", "brown square"], ["\u2B1B", "black large square"], ["\u2B1C", "white large square"], ["\u25FC\uFE0F", "black medium square"], ["\u25FB\uFE0F", "white medium square"], ["\u25FE", "black medium-small square"], ["\u25FD", "white medium-small square"], ["\u25AA\uFE0F", "black small square"], ["\u25AB\uFE0F", "white small square"], ["\u{1F536}", "large orange diamond"], ["\u{1F537}", "large blue diamond"], ["\u{1F538}", "small orange diamond"], ["\u{1F539}", "small blue diamond"], ["\u{1F53A}", "red triangle pointed up"], ["\u{1F53B}", "red triangle pointed down"], ["\u{1F4A0}", "diamond with a dot"], ["\u{1F518}", "radio button"], ["\u{1F533}", "white square button"], ["\u{1F532}", "black square button"]]], ["Flags", [["\u{1F3C1}", "chequered flag"], ["\u{1F6A9}", "triangular flag"], ["\u{1F38C}", "crossed flags"], ["\u{1F3F4}", "black flag"], ["\u{1F3F3}\uFE0F", "white flag"], ["\u{1F3F3}\uFE0F\u200D\u{1F308}", "rainbow flag"], ["\u{1F3F3}\uFE0F\u200D\u26A7\uFE0F", "transgender flag"], ["\u{1F3F4}\u200D\u2620\uFE0F", "pirate flag"]]]];

  // android/ui/pickers.jsx
  var blobs = /* @__PURE__ */ new Map();
  function useBlob(key2, get) {
    const [, n4] = s2(0);
    y2(() => {
      if (!key2 || blobs.has(key2)) return;
      blobs.set(key2, "");
      get().then((r3) => {
        if (r3) {
          blobs.set(key2, URL.createObjectURL(new Blob([r3.bytes], { type: r3.type })));
          n4((x3) => x3 + 1);
        } else blobs.delete(key2);
      }, () => blobs.delete(key2));
    }, [key2]);
    return key2 ? blobs.get(key2) || "" : "";
  }
  function measure(file) {
    const k2 = (file.type ?? "").split("/")[0];
    if (k2 !== "image" && k2 !== "video") return Promise.resolve({});
    const src = URL.createObjectURL(file);
    return new Promise((done) => {
      const e3 = k2 === "video" ? document.createElement("video") : new Image(), t3 = setTimeout(() => end3(), 4e3);
      const end3 = (w2, l3) => {
        clearTimeout(t3);
        URL.revokeObjectURL(src);
        done(w2 && l3 ? { w: w2, l: l3 } : {});
      };
      e3.onerror = () => end3();
      if (k2 === "video") e3.onloadedmetadata = () => end3(e3.videoWidth, e3.videoHeight);
      else e3.onload = () => end3(e3.naturalWidth, e3.naturalHeight);
      e3.src = src;
    });
  }
  var ready4 = async (file) => ({ key: (await stagePicked(host, file)).key, ...await measure(file) });
  var recent = () => {
    try {
      return JSON.parse(localStorage.emoji ?? "[]");
    } catch {
      return [];
    }
  };
  function Emoji({ close: close2, pick, title = "Emoji" }) {
    const [q, setQ] = s2(""), words = q.toLowerCase().split(/\s+/).filter(Boolean), last3 = _2(recent()).current;
    const groups = words.length ? [["Results", emoji_default.flatMap(([, l3]) => l3).filter(([, n4]) => words.every((w2) => n4.includes(w2)))]] : [...last3.length ? [["Recent", last3]] : [], ...emoji_default];
    const take = (e3) => {
      localStorage.emoji = JSON.stringify([e3, ...recent().filter((x3) => x3[0] !== e3[0])].slice(0, 24));
      pick(e3[0]);
    };
    return /* @__PURE__ */ a3(Sheet, { close: close2, cls: "tall", children: [
      /* @__PURE__ */ a3("h2", { children: title }),
      /* @__PURE__ */ a3("div", { class: "tools", children: /* @__PURE__ */ a3("label", { class: "field", children: [
        /* @__PURE__ */ a3(Ic, { n: "search", s: 20 }),
        /* @__PURE__ */ a3("input", { value: q, placeholder: "Search emoji", "aria-label": "Search emoji", onInput: (e3) => setQ(e3.target.value) })
      ] }) }),
      /* @__PURE__ */ a3("div", { class: "emos", children: groups.map(([g3, l3]) => /* @__PURE__ */ a3("div", { children: [
        /* @__PURE__ */ a3("div", { class: "sect", children: g3 }),
        l3.length ? /* @__PURE__ */ a3("div", { class: "eg", children: l3.map((e3) => /* @__PURE__ */ a3("button", { type: "button", "aria-label": e3[1], onClick: () => take(e3), children: e3[0] }, e3[0])) }) : /* @__PURE__ */ a3("p", { children: "No emoji with that name." })
      ] }, g3)) })
    ] });
  }
  function OwnGif({ g: g3, send, drop: drop2 }) {
    const src = useBlob(g3.g ? "" : "g/" + g3.id, () => call2("fileBytes", "g", g3.id));
    return /* @__PURE__ */ a3("div", { class: "gif", children: [
      /* @__PURE__ */ a3("button", { type: "button", "aria-label": "Send " + g3.name, onClick: () => send({ gif: g3.id }), children: (g3.g || src) && /* @__PURE__ */ a3("img", { src: g3.g ?? src, alt: "", loading: "lazy" }) }),
      /* @__PURE__ */ a3(IB, { n: "x", s: 16, label: `Remove ${g3.name} from my GIFs`, onClick: drop2 })
    ] });
  }
  function Gifs({ close: close2, send }) {
    const [tab, setTab] = s2(null), [own, setOwn] = s2(null), [on2, setOn] = s2(true), [busy2, setBusy] = s2(false), file = _2();
    const load3 = () => call2("gifs").then(setOwn, () => setOwn([]));
    y2(() => {
      load3();
      call2("fileSettings").then((s3) => {
        setOn(s3.online);
        setTab(s3.online ? "web" : "own");
      }, () => setTab("own"));
    }, []);
    const add2 = async (e3) => {
      const l3 = [...e3.target.files];
      e3.target.value = "";
      setBusy(true);
      for (const x3 of l3) try {
        const f4 = await ready4(x3);
        await call2("addGif", f4.key, f4.w, f4.l);
      } catch (er) {
        say3(er.message);
      }
      setBusy(false);
      load3();
    };
    const turnOn = tryIt(async () => {
      const s3 = await call2("setFileSettings", { online: true });
      setOn(s3.online);
      setTab("web");
    });
    return /* @__PURE__ */ a3(Sheet, { close: close2, cls: "tall", children: [
      /* @__PURE__ */ a3("h2", { children: "GIFs" }),
      /* @__PURE__ */ a3("div", { class: "form", style: { paddingBottom: 0 }, children: /* @__PURE__ */ a3("div", { class: "seg", children: [["web", "Search online"], ["own", "My GIFs"]].map(([k2, n4]) => /* @__PURE__ */ a3("button", { type: "button", class: tab === k2 ? "on" : "", onClick: () => {
        setTab(k2);
        load3();
      }, children: n4 }, k2)) }) }),
      tab === "web" ? on2 ? /* @__PURE__ */ a3(Web, { send, favs: own ?? [], again: load3 }) : /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("p", { class: "note", children: "Online search is off. When it is on, KLIPY gets the words you search for, and your IP address when GIFs load. Searches go through our own small server." }),
        /* @__PURE__ */ a3("button", { class: "btn pri", onClick: turnOn, children: "Turn on online GIFs" })
      ] }) : tab === "own" && /* @__PURE__ */ a3($, { children: [
        own && !own.length && /* @__PURE__ */ a3("p", { style: { paddingTop: "12px" }, children: "Your own collection is empty. Add GIFs from this phone, or tap the star on any GIF." }),
        /* @__PURE__ */ a3("div", { class: "gg", children: own?.filter((g3) => on2 || !g3.g).map((g3) => /* @__PURE__ */ a3(OwnGif, { g: g3, send, drop: tryIt(async () => {
          await call2("dropGif", g3.id);
          load3();
        }) }, g3.id)) }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("input", { ref: file, type: "file", multiple: true, hidden: true, accept: ".gif,.webp,image/gif,image/webp", onChange: add2 }),
          /* @__PURE__ */ a3("button", { class: "btn", disabled: busy2, onClick: () => file.current.click(), children: busy2 ? "Adding\u2026" : "Add GIFs from this phone" })
        ] })
      ] })
    ] });
  }
  function Web({ send, favs, again: again2 }) {
    const [q, setQ] = s2(""), [r3, setR] = s2(null), [err, setErr] = s2(""), fav = new Set(favs.map((g3) => g3.id));
    y2(() => {
      let live2 = true;
      const t3 = setTimeout(() => call2("searchGifs", q).then((x3) => {
        if (live2) {
          setR(x3);
          setErr("");
        }
      }, (e3) => live2 && setErr(e3.message)), q.trim() ? 400 : 0);
      return () => {
        live2 = false;
        clearTimeout(t3);
      };
    }, [q]);
    const star = tryIt(async (g3) => {
      await call2("keepOnline", { g: g3.g, n: g3.n, w: g3.w, l: g3.l }, !fav.has(g3.g));
      again2();
    });
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("div", { class: "tools", children: /* @__PURE__ */ a3("label", { class: "field", children: [
        /* @__PURE__ */ a3(Ic, { n: "search", s: 20 }),
        /* @__PURE__ */ a3("input", { value: q, placeholder: "Search KLIPY", "aria-label": "Search KLIPY", onInput: (e3) => setQ(e3.target.value) })
      ] }) }),
      err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", style: { padding: "0 20px" }, children: err }),
      r3 && !r3.length && /* @__PURE__ */ a3("p", { children: "No GIFs found." }),
      /* @__PURE__ */ a3("div", { class: "gg", children: r3?.map((g3) => /* @__PURE__ */ a3("div", { class: "gif", children: [
        /* @__PURE__ */ a3("button", { type: "button", "aria-label": "Send " + g3.n, onClick: () => send({ g: g3.g, n: g3.n, w: g3.w, l: g3.l }), children: /* @__PURE__ */ a3("img", { src: g3.small, alt: "", loading: "lazy" }) }),
        /* @__PURE__ */ a3(IB, { n: "star", s: 16, cls: fav.has(g3.g) ? "lit" : "", label: fav.has(g3.g) ? "Remove from my GIFs" : "Add to my GIFs", onClick: () => star(g3) })
      ] }, g3.g)) }),
      /* @__PURE__ */ a3("small", { class: "by", children: "Powered by KLIPY" })
    ] });
  }
  var Found = ({ s: s3, m: m3, go: go2 }) => {
    const w2 = writer(s3, m3);
    return /* @__PURE__ */ a3("button", { class: "row found", onClick: () => go2(m3), children: [
      /* @__PURE__ */ a3(Avatar, { id: w2.id, color: w2.color, s: 36 }),
      /* @__PURE__ */ a3("div", { class: "t", children: [
        /* @__PURE__ */ a3("b", { children: [
          /* @__PURE__ */ a3("span", { style: { color: w2.tint || COLORS[w2.color] }, children: w2.name }),
          " ",
          /* @__PURE__ */ a3("small", { children: [
            m3.channel ? `#${m3.channel} \xB7 ` : "",
            dayName(m3.ts),
            " ",
            time(m3.ts)
          ] })
        ] }),
        /* @__PURE__ */ a3("small", { class: "x", children: m3.x === null ? "Waiting for the text" : m3.x || m3.f.map((f4) => f4.n || "GIF").join(", ") })
      ] })
    ] });
  };
  function Search({ s: s3, close: close2, go: go2 }) {
    const [q, setQ] = s2(""), [r3, setR] = s2(null), box = _2();
    y2(() => {
      setTimeout(() => box.current?.focus(), 250);
    }, []);
    y2(() => {
      if (!q.trim()) return setR(null);
      let live2 = true;
      const t3 = setTimeout(() => call2("search", s3.id, q).then((x3) => live2 && setR(x3), () => {
      }), 200);
      return () => {
        live2 = false;
        clearTimeout(t3);
      };
    }, [q]);
    return /* @__PURE__ */ a3(Sheet, { close: close2, cls: "tall", children: [
      /* @__PURE__ */ a3("h2", { children: [
        "Search ",
        s3.dm ? "this chat" : s3.name
      ] }),
      /* @__PURE__ */ a3("div", { class: "tools", children: /* @__PURE__ */ a3("label", { class: "field", children: [
        /* @__PURE__ */ a3(Ic, { n: "search", s: 20 }),
        /* @__PURE__ */ a3("input", { ref: box, value: q, placeholder: "Words in messages or file names", "aria-label": "Search messages", onInput: (e3) => setQ(e3.target.value) })
      ] }) }),
      r3 && /* @__PURE__ */ a3("div", { class: "sect", children: r3.total === 0 ? "No messages found" : r3.total > r3.list.length ? `Newest ${r3.list.length} of ${r3.total} messages` : r3.total === 1 ? "1 message" : `${r3.total} messages` }),
      r3?.list.map((m3) => /* @__PURE__ */ a3(Found, { s: s3, m: m3, go: go2 }, m3.id))
    ] });
  }
  function Pins({ s: s3, close: close2, go: go2 }) {
    const [l3, setL] = s2(null), key2 = s3.messages.filter((m3) => m3.pin).map((m3) => m3.id).join();
    y2(() => {
      call2("pins", s3.id, s3.channel.id).then(setL, () => setL([]));
    }, [key2]);
    return /* @__PURE__ */ a3(Sheet, { close: close2, cls: "tall", children: [
      /* @__PURE__ */ a3("h2", { children: "Pinned messages" }),
      l3 && (l3.length ? l3.map((m3) => /* @__PURE__ */ a3(Found, { s: s3, m: m3, go: go2 }, m3.id)) : /* @__PURE__ */ a3("p", { children: "Nothing is pinned in this channel." }))
    ] });
  }

  // app/src/ui/verify.jsx
  function VerifyFriend({ pub }) {
    const [number, setNumber] = s2("");
    return /* @__PURE__ */ a3("details", { style: { margin: "10px 0", minWidth: 0 }, onToggle: async (e3) => {
      if (!e3.currentTarget.open || number) return;
      try {
        setNumber(await call("safetyNumber", pub));
      } catch {
        setNumber("Could not load this code.");
      }
    }, children: [
      /* @__PURE__ */ a3("summary", { style: { cursor: "pointer", padding: "12px 0" }, children: "Verify identity" }),
      /* @__PURE__ */ a3("p", { children: "Compare every group in person or on a separate call you trust. If they differ, stop and check who you\u2019re talking to." }),
      /* @__PURE__ */ a3("code", { style: { display: "block", lineHeight: 1.7, whiteSpace: "normal", overflowWrap: "anywhere", userSelect: "text" }, children: number }),
      /* @__PURE__ */ a3("p", { class: "note", children: "This checks your two accounts. It does not allow direct connections." })
    ] });
  }

  // app/node_modules/qrcode-generator/dist/qrcode.mjs
  var qrcode = function(typeNumber, errorCorrectionLevel) {
    const PAD0 = 236;
    const PAD1 = 17;
    let _typeNumber = typeNumber;
    const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    let _modules = null;
    let _moduleCount = 0;
    let _dataCache = null;
    const _dataList = [];
    const _this = {};
    const makeImpl = function(test2, maskPattern) {
      _moduleCount = _typeNumber * 4 + 17;
      _modules = (function(moduleCount) {
        const modules = new Array(moduleCount);
        for (let row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (let col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      })(_moduleCount);
      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test2, maskPattern);
      if (_typeNumber >= 7) {
        setupTypeNumber(test2);
      }
      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }
      mapData(_dataCache, maskPattern);
    };
    const setupPositionProbePattern = function(row, col) {
      for (let r3 = -1; r3 <= 7; r3 += 1) {
        if (row + r3 <= -1 || _moduleCount <= row + r3) continue;
        for (let c3 = -1; c3 <= 7; c3 += 1) {
          if (col + c3 <= -1 || _moduleCount <= col + c3) continue;
          if (0 <= r3 && r3 <= 6 && (c3 == 0 || c3 == 6) || 0 <= c3 && c3 <= 6 && (r3 == 0 || r3 == 6) || 2 <= r3 && r3 <= 4 && 2 <= c3 && c3 <= 4) {
            _modules[row + r3][col + c3] = true;
          } else {
            _modules[row + r3][col + c3] = false;
          }
        }
      }
    };
    const getBestMaskPattern = function() {
      let minLostPoint = 0;
      let pattern = 0;
      for (let i3 = 0; i3 < 8; i3 += 1) {
        makeImpl(true, i3);
        const lostPoint = QRUtil.getLostPoint(_this);
        if (i3 == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i3;
        }
      }
      return pattern;
    };
    const setupTimingPattern = function() {
      for (let r3 = 8; r3 < _moduleCount - 8; r3 += 1) {
        if (_modules[r3][6] != null) {
          continue;
        }
        _modules[r3][6] = r3 % 2 == 0;
      }
      for (let c3 = 8; c3 < _moduleCount - 8; c3 += 1) {
        if (_modules[6][c3] != null) {
          continue;
        }
        _modules[6][c3] = c3 % 2 == 0;
      }
    };
    const setupPositionAdjustPattern = function() {
      const pos = QRUtil.getPatternPosition(_typeNumber);
      for (let i3 = 0; i3 < pos.length; i3 += 1) {
        for (let j2 = 0; j2 < pos.length; j2 += 1) {
          const row = pos[i3];
          const col = pos[j2];
          if (_modules[row][col] != null) {
            continue;
          }
          for (let r3 = -2; r3 <= 2; r3 += 1) {
            for (let c3 = -2; c3 <= 2; c3 += 1) {
              if (r3 == -2 || r3 == 2 || c3 == -2 || c3 == 2 || r3 == 0 && c3 == 0) {
                _modules[row + r3][col + c3] = true;
              } else {
                _modules[row + r3][col + c3] = false;
              }
            }
          }
        }
      }
    };
    const setupTypeNumber = function(test2) {
      const bits = QRUtil.getBCHTypeNumber(_typeNumber);
      for (let i3 = 0; i3 < 18; i3 += 1) {
        const mod = !test2 && (bits >> i3 & 1) == 1;
        _modules[Math.floor(i3 / 3)][i3 % 3 + _moduleCount - 8 - 3] = mod;
      }
      for (let i3 = 0; i3 < 18; i3 += 1) {
        const mod = !test2 && (bits >> i3 & 1) == 1;
        _modules[i3 % 3 + _moduleCount - 8 - 3][Math.floor(i3 / 3)] = mod;
      }
    };
    const setupTypeInfo = function(test2, maskPattern) {
      const data = _errorCorrectionLevel << 3 | maskPattern;
      const bits = QRUtil.getBCHTypeInfo(data);
      for (let i3 = 0; i3 < 15; i3 += 1) {
        const mod = !test2 && (bits >> i3 & 1) == 1;
        if (i3 < 6) {
          _modules[i3][8] = mod;
        } else if (i3 < 8) {
          _modules[i3 + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i3][8] = mod;
        }
      }
      for (let i3 = 0; i3 < 15; i3 += 1) {
        const mod = !test2 && (bits >> i3 & 1) == 1;
        if (i3 < 8) {
          _modules[8][_moduleCount - i3 - 1] = mod;
        } else if (i3 < 9) {
          _modules[8][15 - i3 - 1 + 1] = mod;
        } else {
          _modules[8][15 - i3 - 1] = mod;
        }
      }
      _modules[_moduleCount - 8][8] = !test2;
    };
    const mapData = function(data, maskPattern) {
      let inc = -1;
      let row = _moduleCount - 1;
      let bitIndex = 7;
      let byteIndex = 0;
      const maskFunc = QRUtil.getMaskFunction(maskPattern);
      for (let col = _moduleCount - 1; col > 0; col -= 2) {
        if (col == 6) col -= 1;
        while (true) {
          for (let c3 = 0; c3 < 2; c3 += 1) {
            if (_modules[row][col - c3] == null) {
              let dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) == 1;
              }
              const mask = maskFunc(row, col - c3);
              if (mask) {
                dark = !dark;
              }
              _modules[row][col - c3] = dark;
              bitIndex -= 1;
              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };
    const createBytes = function(buffer, rsBlocks) {
      let offset = 0;
      let maxDcCount = 0;
      let maxEcCount = 0;
      const dcdata = new Array(rsBlocks.length);
      const ecdata = new Array(rsBlocks.length);
      for (let r3 = 0; r3 < rsBlocks.length; r3 += 1) {
        const dcCount = rsBlocks[r3].dataCount;
        const ecCount = rsBlocks[r3].totalCount - dcCount;
        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);
        dcdata[r3] = new Array(dcCount);
        for (let i3 = 0; i3 < dcdata[r3].length; i3 += 1) {
          dcdata[r3][i3] = 255 & buffer.getBuffer()[i3 + offset];
        }
        offset += dcCount;
        const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        const rawPoly = qrPolynomial(dcdata[r3], rsPoly.getLength() - 1);
        const modPoly = rawPoly.mod(rsPoly);
        ecdata[r3] = new Array(rsPoly.getLength() - 1);
        for (let i3 = 0; i3 < ecdata[r3].length; i3 += 1) {
          const modIndex = i3 + modPoly.getLength() - ecdata[r3].length;
          ecdata[r3][i3] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
        }
      }
      let totalCodeCount = 0;
      for (let i3 = 0; i3 < rsBlocks.length; i3 += 1) {
        totalCodeCount += rsBlocks[i3].totalCount;
      }
      const data = new Array(totalCodeCount);
      let index = 0;
      for (let i3 = 0; i3 < maxDcCount; i3 += 1) {
        for (let r3 = 0; r3 < rsBlocks.length; r3 += 1) {
          if (i3 < dcdata[r3].length) {
            data[index] = dcdata[r3][i3];
            index += 1;
          }
        }
      }
      for (let i3 = 0; i3 < maxEcCount; i3 += 1) {
        for (let r3 = 0; r3 < rsBlocks.length; r3 += 1) {
          if (i3 < ecdata[r3].length) {
            data[index] = ecdata[r3][i3];
            index += 1;
          }
        }
      }
      return data;
    };
    const createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
      const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
      const buffer = qrBitBuffer();
      for (let i3 = 0; i3 < dataList.length; i3 += 1) {
        const data = dataList[i3];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
        data.write(buffer);
      }
      let totalDataCount = 0;
      for (let i3 = 0; i3 < rsBlocks.length; i3 += 1) {
        totalDataCount += rsBlocks[i3].dataCount;
      }
      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
      }
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }
      while (true) {
        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);
        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }
      return createBytes(buffer, rsBlocks);
    };
    _this.addData = function(data, mode) {
      mode = mode || "Byte";
      let newData = null;
      switch (mode) {
        case "Numeric":
          newData = qrNumber(data);
          break;
        case "Alphanumeric":
          newData = qrAlphaNum(data);
          break;
        case "Byte":
          newData = qr8BitByte(data);
          break;
        case "Kanji":
          newData = qrKanji(data);
          break;
        default:
          throw "mode:" + mode;
      }
      _dataList.push(newData);
      _dataCache = null;
    };
    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + "," + col;
      }
      return _modules[row][col];
    };
    _this.getModuleCount = function() {
      return _moduleCount;
    };
    _this.make = function() {
      if (_typeNumber < 1) {
        let typeNumber2 = 1;
        for (; typeNumber2 < 40; typeNumber2++) {
          const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
          const buffer = qrBitBuffer();
          for (let i3 = 0; i3 < _dataList.length; i3++) {
            const data = _dataList[i3];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
            data.write(buffer);
          }
          let totalDataCount = 0;
          for (let i3 = 0; i3 < rsBlocks.length; i3++) {
            totalDataCount += rsBlocks[i3].dataCount;
          }
          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }
        _typeNumber = typeNumber2;
      }
      makeImpl(false, getBestMaskPattern());
    };
    _this.createTableTag = function(cellSize, margin) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      let qrHtml = "";
      qrHtml += '<table style="';
      qrHtml += " border-width: 0px; border-style: none;";
      qrHtml += " border-collapse: collapse;";
      qrHtml += " padding: 0px; margin: " + margin + "px;";
      qrHtml += '">';
      qrHtml += "<tbody>";
      for (let r3 = 0; r3 < _this.getModuleCount(); r3 += 1) {
        qrHtml += "<tr>";
        for (let c3 = 0; c3 < _this.getModuleCount(); c3 += 1) {
          qrHtml += '<td style="';
          qrHtml += " border-width: 0px; border-style: none;";
          qrHtml += " border-collapse: collapse;";
          qrHtml += " padding: 0px; margin: 0px;";
          qrHtml += " width: " + cellSize + "px;";
          qrHtml += " height: " + cellSize + "px;";
          qrHtml += " background-color: ";
          qrHtml += _this.isDark(r3, c3) ? "#000000" : "#ffffff";
          qrHtml += ";";
          qrHtml += '"/>';
        }
        qrHtml += "</tr>";
      }
      qrHtml += "</tbody>";
      qrHtml += "</table>";
      return qrHtml;
    };
    _this.createSvgTag = function(cellSize, margin, alt, title) {
      let opts = {};
      if (typeof arguments[0] == "object") {
        opts = arguments[0];
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      alt = typeof alt === "string" ? { text: alt } : alt || {};
      alt.text = alt.text || null;
      alt.id = alt.text ? alt.id || "qrcode-description" : null;
      title = typeof title === "string" ? { text: title } : title || {};
      title.text = title.text || null;
      title.id = title.text ? title.id || "qrcode-title" : null;
      const size3 = _this.getModuleCount() * cellSize + margin * 2;
      let c3, mc, r3, mr, qrSvg = "", rect;
      rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size3 + 'px" height="' + size3 + 'px"' : "";
      qrSvg += ' viewBox="0 0 ' + size3 + " " + size3 + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
      qrSvg += ">";
      qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
      qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';
      for (r3 = 0; r3 < _this.getModuleCount(); r3 += 1) {
        mr = r3 * cellSize + margin;
        for (c3 = 0; c3 < _this.getModuleCount(); c3 += 1) {
          if (_this.isDark(r3, c3)) {
            mc = c3 * cellSize + margin;
            qrSvg += "M" + mc + "," + mr + rect;
          }
        }
      }
      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += "</svg>";
      return qrSvg;
    };
    _this.createDataURL = function(cellSize, margin) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      const size3 = _this.getModuleCount() * cellSize + margin * 2;
      const min2 = margin;
      const max = size3 - margin;
      return createDataURL(size3, size3, function(x3, y3) {
        if (min2 <= x3 && x3 < max && min2 <= y3 && y3 < max) {
          const c3 = Math.floor((x3 - min2) / cellSize);
          const r3 = Math.floor((y3 - min2) / cellSize);
          return _this.isDark(r3, c3) ? 0 : 1;
        } else {
          return 1;
        }
      });
    };
    _this.createImgTag = function(cellSize, margin, alt) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      const size3 = _this.getModuleCount() * cellSize + margin * 2;
      let img = "";
      img += "<img";
      img += ' src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += ' width="';
      img += size3;
      img += '"';
      img += ' height="';
      img += size3;
      img += '"';
      if (alt) {
        img += ' alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += "/>";
      return img;
    };
    const escapeXml = function(s3) {
      let escaped = "";
      for (let i3 = 0; i3 < s3.length; i3 += 1) {
        const c3 = s3.charAt(i3);
        switch (c3) {
          case "<":
            escaped += "&lt;";
            break;
          case ">":
            escaped += "&gt;";
            break;
          case "&":
            escaped += "&amp;";
            break;
          case '"':
            escaped += "&quot;";
            break;
          default:
            escaped += c3;
            break;
        }
      }
      return escaped;
    };
    const _createHalfASCII = function(margin) {
      const cellSize = 1;
      margin = typeof margin == "undefined" ? cellSize * 2 : margin;
      const size3 = _this.getModuleCount() * cellSize + margin * 2;
      const min2 = margin;
      const max = size3 - margin;
      let y3, x3, r1, r22, p3;
      const blocks = {
        "\u2588\u2588": "\u2588",
        "\u2588 ": "\u2580",
        " \u2588": "\u2584",
        "  ": " "
      };
      const blocksLastLineNoMargin = {
        "\u2588\u2588": "\u2580",
        "\u2588 ": "\u2580",
        " \u2588": " ",
        "  ": " "
      };
      let ascii = "";
      for (y3 = 0; y3 < size3; y3 += 2) {
        r1 = Math.floor((y3 - min2) / cellSize);
        r22 = Math.floor((y3 + 1 - min2) / cellSize);
        for (x3 = 0; x3 < size3; x3 += 1) {
          p3 = "\u2588";
          if (min2 <= x3 && x3 < max && min2 <= y3 && y3 < max && _this.isDark(r1, Math.floor((x3 - min2) / cellSize))) {
            p3 = " ";
          }
          if (min2 <= x3 && x3 < max && min2 <= y3 + 1 && y3 + 1 < max && _this.isDark(r22, Math.floor((x3 - min2) / cellSize))) {
            p3 += " ";
          } else {
            p3 += "\u2588";
          }
          ascii += margin < 1 && y3 + 1 >= max ? blocksLastLineNoMargin[p3] : blocks[p3];
        }
        ascii += "\n";
      }
      if (size3 % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size3 - 1) + Array(size3 + 1).join("\u2580");
      }
      return ascii.substring(0, ascii.length - 1);
    };
    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;
      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }
      cellSize -= 1;
      margin = typeof margin == "undefined" ? cellSize * 2 : margin;
      const size3 = _this.getModuleCount() * cellSize + margin * 2;
      const min2 = margin;
      const max = size3 - margin;
      let y3, x3, r3, p3;
      const white = Array(cellSize + 1).join("\u2588\u2588");
      const black = Array(cellSize + 1).join("  ");
      let ascii = "";
      let line3 = "";
      for (y3 = 0; y3 < size3; y3 += 1) {
        r3 = Math.floor((y3 - min2) / cellSize);
        line3 = "";
        for (x3 = 0; x3 < size3; x3 += 1) {
          p3 = 1;
          if (min2 <= x3 && x3 < max && min2 <= y3 && y3 < max && _this.isDark(r3, Math.floor((x3 - min2) / cellSize))) {
            p3 = 0;
          }
          line3 += p3 ? white : black;
        }
        for (r3 = 0; r3 < cellSize; r3 += 1) {
          ascii += line3 + "\n";
        }
      }
      return ascii.substring(0, ascii.length - 1);
    };
    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      const length = _this.getModuleCount();
      for (let row = 0; row < length; row++) {
        for (let col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? "black" : "white";
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    };
    return _this;
  };
  qrcode.stringToBytes = function(s3) {
    const bytes = [];
    for (let i3 = 0; i3 < s3.length; i3 += 1) {
      const c3 = s3.charCodeAt(i3);
      bytes.push(c3 & 255);
    }
    return bytes;
  };
  qrcode.createStringToBytes = function(unicodeData, numChars) {
    const unicodeMap = (function() {
      const bin = base64DecodeInputStream(unicodeData);
      const read4 = function() {
        const b = bin.read();
        if (b == -1) throw "eof";
        return b;
      };
      let count3 = 0;
      const unicodeMap2 = {};
      while (true) {
        const b0 = bin.read();
        if (b0 == -1) break;
        const b1 = read4();
        const b2 = read4();
        const b3 = read4();
        const k2 = String.fromCharCode(b0 << 8 | b1);
        const v3 = b2 << 8 | b3;
        unicodeMap2[k2] = v3;
        count3 += 1;
      }
      if (count3 != numChars) {
        throw count3 + " != " + numChars;
      }
      return unicodeMap2;
    })();
    const unknownChar = "?".charCodeAt(0);
    return function(s3) {
      const bytes = [];
      for (let i3 = 0; i3 < s3.length; i3 += 1) {
        const c3 = s3.charCodeAt(i3);
        if (c3 < 128) {
          bytes.push(c3);
        } else {
          const b = unicodeMap[s3.charAt(i3)];
          if (typeof b == "number") {
            if ((b & 255) == b) {
              bytes.push(b);
            } else {
              bytes.push(b >>> 8);
              bytes.push(b & 255);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };
  var QRMode = {
    MODE_NUMBER: 1 << 0,
    MODE_ALPHA_NUM: 1 << 1,
    MODE_8BIT_BYTE: 1 << 2,
    MODE_KANJI: 1 << 3
  };
  var QRErrorCorrectionLevel = {
    L: 1,
    M: 0,
    Q: 3,
    H: 2
  };
  var QRMaskPattern = {
    PATTERN000: 0,
    PATTERN001: 1,
    PATTERN010: 2,
    PATTERN011: 3,
    PATTERN100: 4,
    PATTERN101: 5,
    PATTERN110: 6,
    PATTERN111: 7
  };
  var QRUtil = (function() {
    const PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
    const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    const _this = {};
    const getBCHDigit = function(data) {
      let digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };
    _this.getBCHTypeInfo = function(data) {
      let d3 = data << 10;
      while (getBCHDigit(d3) - getBCHDigit(G15) >= 0) {
        d3 ^= G15 << getBCHDigit(d3) - getBCHDigit(G15);
      }
      return (data << 10 | d3) ^ G15_MASK;
    };
    _this.getBCHTypeNumber = function(data) {
      let d3 = data << 12;
      while (getBCHDigit(d3) - getBCHDigit(G18) >= 0) {
        d3 ^= G18 << getBCHDigit(d3) - getBCHDigit(G18);
      }
      return data << 12 | d3;
    };
    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };
    _this.getMaskFunction = function(maskPattern) {
      switch (maskPattern) {
        case QRMaskPattern.PATTERN000:
          return function(i3, j2) {
            return (i3 + j2) % 2 == 0;
          };
        case QRMaskPattern.PATTERN001:
          return function(i3, j2) {
            return i3 % 2 == 0;
          };
        case QRMaskPattern.PATTERN010:
          return function(i3, j2) {
            return j2 % 3 == 0;
          };
        case QRMaskPattern.PATTERN011:
          return function(i3, j2) {
            return (i3 + j2) % 3 == 0;
          };
        case QRMaskPattern.PATTERN100:
          return function(i3, j2) {
            return (Math.floor(i3 / 2) + Math.floor(j2 / 3)) % 2 == 0;
          };
        case QRMaskPattern.PATTERN101:
          return function(i3, j2) {
            return i3 * j2 % 2 + i3 * j2 % 3 == 0;
          };
        case QRMaskPattern.PATTERN110:
          return function(i3, j2) {
            return (i3 * j2 % 2 + i3 * j2 % 3) % 2 == 0;
          };
        case QRMaskPattern.PATTERN111:
          return function(i3, j2) {
            return (i3 * j2 % 3 + (i3 + j2) % 2) % 2 == 0;
          };
        default:
          throw "bad maskPattern:" + maskPattern;
      }
    };
    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      let a4 = qrPolynomial([1], 0);
      for (let i3 = 0; i3 < errorCorrectLength; i3 += 1) {
        a4 = a4.multiply(qrPolynomial([1, QRMath.gexp(i3)], 0));
      }
      return a4;
    };
    _this.getLengthInBits = function(mode, type) {
      if (1 <= type && type < 10) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 10;
          case QRMode.MODE_ALPHA_NUM:
            return 9;
          case QRMode.MODE_8BIT_BYTE:
            return 8;
          case QRMode.MODE_KANJI:
            return 8;
          default:
            throw "mode:" + mode;
        }
      } else if (type < 27) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 12;
          case QRMode.MODE_ALPHA_NUM:
            return 11;
          case QRMode.MODE_8BIT_BYTE:
            return 16;
          case QRMode.MODE_KANJI:
            return 10;
          default:
            throw "mode:" + mode;
        }
      } else if (type < 41) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 14;
          case QRMode.MODE_ALPHA_NUM:
            return 13;
          case QRMode.MODE_8BIT_BYTE:
            return 16;
          case QRMode.MODE_KANJI:
            return 12;
          default:
            throw "mode:" + mode;
        }
      } else {
        throw "type:" + type;
      }
    };
    _this.getLostPoint = function(qrcode2) {
      const moduleCount = qrcode2.getModuleCount();
      let lostPoint = 0;
      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount; col += 1) {
          let sameCount = 0;
          const dark = qrcode2.isDark(row, col);
          for (let r3 = -1; r3 <= 1; r3 += 1) {
            if (row + r3 < 0 || moduleCount <= row + r3) {
              continue;
            }
            for (let c3 = -1; c3 <= 1; c3 += 1) {
              if (col + c3 < 0 || moduleCount <= col + c3) {
                continue;
              }
              if (r3 == 0 && c3 == 0) {
                continue;
              }
              if (dark == qrcode2.isDark(row + r3, col + c3)) {
                sameCount += 1;
              }
            }
          }
          if (sameCount > 5) {
            lostPoint += 3 + sameCount - 5;
          }
        }
      }
      ;
      for (let row = 0; row < moduleCount - 1; row += 1) {
        for (let col = 0; col < moduleCount - 1; col += 1) {
          let count3 = 0;
          if (qrcode2.isDark(row, col)) count3 += 1;
          if (qrcode2.isDark(row + 1, col)) count3 += 1;
          if (qrcode2.isDark(row, col + 1)) count3 += 1;
          if (qrcode2.isDark(row + 1, col + 1)) count3 += 1;
          if (count3 == 0 || count3 == 4) {
            lostPoint += 3;
          }
        }
      }
      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode2.isDark(row, col) && !qrcode2.isDark(row, col + 1) && qrcode2.isDark(row, col + 2) && qrcode2.isDark(row, col + 3) && qrcode2.isDark(row, col + 4) && !qrcode2.isDark(row, col + 5) && qrcode2.isDark(row, col + 6)) {
            lostPoint += 40;
          }
        }
      }
      for (let col = 0; col < moduleCount; col += 1) {
        for (let row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode2.isDark(row, col) && !qrcode2.isDark(row + 1, col) && qrcode2.isDark(row + 2, col) && qrcode2.isDark(row + 3, col) && qrcode2.isDark(row + 4, col) && !qrcode2.isDark(row + 5, col) && qrcode2.isDark(row + 6, col)) {
            lostPoint += 40;
          }
        }
      }
      let darkCount = 0;
      for (let col = 0; col < moduleCount; col += 1) {
        for (let row = 0; row < moduleCount; row += 1) {
          if (qrcode2.isDark(row, col)) {
            darkCount += 1;
          }
        }
      }
      const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;
      return lostPoint;
    };
    return _this;
  })();
  var QRMath = (function() {
    const EXP_TABLE = new Array(256);
    const LOG_TABLE = new Array(256);
    for (let i3 = 0; i3 < 8; i3 += 1) {
      EXP_TABLE[i3] = 1 << i3;
    }
    for (let i3 = 8; i3 < 256; i3 += 1) {
      EXP_TABLE[i3] = EXP_TABLE[i3 - 4] ^ EXP_TABLE[i3 - 5] ^ EXP_TABLE[i3 - 6] ^ EXP_TABLE[i3 - 8];
    }
    for (let i3 = 0; i3 < 255; i3 += 1) {
      LOG_TABLE[EXP_TABLE[i3]] = i3;
    }
    const _this = {};
    _this.glog = function(n4) {
      if (n4 < 1) {
        throw "glog(" + n4 + ")";
      }
      return LOG_TABLE[n4];
    };
    _this.gexp = function(n4) {
      while (n4 < 0) {
        n4 += 255;
      }
      while (n4 >= 256) {
        n4 -= 255;
      }
      return EXP_TABLE[n4];
    };
    return _this;
  })();
  var qrPolynomial = function(num, shift) {
    if (typeof num.length == "undefined") {
      throw num.length + "/" + shift;
    }
    const _num = (function() {
      let offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      const _num2 = new Array(num.length - offset + shift);
      for (let i3 = 0; i3 < num.length - offset; i3 += 1) {
        _num2[i3] = num[i3 + offset];
      }
      return _num2;
    })();
    const _this = {};
    _this.getAt = function(index) {
      return _num[index];
    };
    _this.getLength = function() {
      return _num.length;
    };
    _this.multiply = function(e3) {
      const num2 = new Array(_this.getLength() + e3.getLength() - 1);
      for (let i3 = 0; i3 < _this.getLength(); i3 += 1) {
        for (let j2 = 0; j2 < e3.getLength(); j2 += 1) {
          num2[i3 + j2] ^= QRMath.gexp(QRMath.glog(_this.getAt(i3)) + QRMath.glog(e3.getAt(j2)));
        }
      }
      return qrPolynomial(num2, 0);
    };
    _this.mod = function(e3) {
      if (_this.getLength() - e3.getLength() < 0) {
        return _this;
      }
      const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e3.getAt(0));
      const num2 = new Array(_this.getLength());
      for (let i3 = 0; i3 < _this.getLength(); i3 += 1) {
        num2[i3] = _this.getAt(i3);
      }
      for (let i3 = 0; i3 < e3.getLength(); i3 += 1) {
        num2[i3] ^= QRMath.gexp(QRMath.glog(e3.getAt(i3)) + ratio);
      }
      return qrPolynomial(num2, 0).mod(e3);
    };
    return _this;
  };
  var QRRSBlock = (function() {
    const RS_BLOCK_TABLE = [
      // L
      // M
      // Q
      // H
      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],
      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],
      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],
      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],
      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],
      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],
      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],
      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],
      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],
      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],
      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],
      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],
      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],
      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],
      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],
      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],
      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],
      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],
      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],
      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],
      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],
      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],
      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],
      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],
      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],
      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],
      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],
      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],
      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],
      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],
      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],
      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],
      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],
      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],
      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],
      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],
      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],
      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],
      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],
      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];
    const qrRSBlock = function(totalCount, dataCount) {
      const _this2 = {};
      _this2.totalCount = totalCount;
      _this2.dataCount = dataCount;
      return _this2;
    };
    const _this = {};
    const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case QRErrorCorrectionLevel.L:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
        case QRErrorCorrectionLevel.M:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
        case QRErrorCorrectionLevel.Q:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
        case QRErrorCorrectionLevel.H:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
      const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
      if (typeof rsBlock == "undefined") {
        throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
      }
      const length = rsBlock.length / 3;
      const list = [];
      for (let i3 = 0; i3 < length; i3 += 1) {
        const count3 = rsBlock[i3 * 3 + 0];
        const totalCount = rsBlock[i3 * 3 + 1];
        const dataCount = rsBlock[i3 * 3 + 2];
        for (let j2 = 0; j2 < count3; j2 += 1) {
          list.push(qrRSBlock(totalCount, dataCount));
        }
      }
      return list;
    };
    return _this;
  })();
  var qrBitBuffer = function() {
    const _buffer = [];
    let _length = 0;
    const _this = {};
    _this.getBuffer = function() {
      return _buffer;
    };
    _this.getAt = function(index) {
      const bufIndex = Math.floor(index / 8);
      return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
    };
    _this.put = function(num, length) {
      for (let i3 = 0; i3 < length; i3 += 1) {
        _this.putBit((num >>> length - i3 - 1 & 1) == 1);
      }
    };
    _this.getLengthInBits = function() {
      return _length;
    };
    _this.putBit = function(bit) {
      const bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }
      if (bit) {
        _buffer[bufIndex] |= 128 >>> _length % 8;
      }
      _length += 1;
    };
    return _this;
  };
  var qrNumber = function(data) {
    const _mode = QRMode.MODE_NUMBER;
    const _data = data;
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _data.length;
    };
    _this.write = function(buffer) {
      const data2 = _data;
      let i3 = 0;
      while (i3 + 2 < data2.length) {
        buffer.put(strToNum2(data2.substring(i3, i3 + 3)), 10);
        i3 += 3;
      }
      if (i3 < data2.length) {
        if (data2.length - i3 == 1) {
          buffer.put(strToNum2(data2.substring(i3, i3 + 1)), 4);
        } else if (data2.length - i3 == 2) {
          buffer.put(strToNum2(data2.substring(i3, i3 + 2)), 7);
        }
      }
    };
    const strToNum2 = function(s3) {
      let num = 0;
      for (let i3 = 0; i3 < s3.length; i3 += 1) {
        num = num * 10 + chatToNum(s3.charAt(i3));
      }
      return num;
    };
    const chatToNum = function(c3) {
      if ("0" <= c3 && c3 <= "9") {
        return c3.charCodeAt(0) - "0".charCodeAt(0);
      }
      throw "illegal char :" + c3;
    };
    return _this;
  };
  var qrAlphaNum = function(data) {
    const _mode = QRMode.MODE_ALPHA_NUM;
    const _data = data;
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _data.length;
    };
    _this.write = function(buffer) {
      const s3 = _data;
      let i3 = 0;
      while (i3 + 1 < s3.length) {
        buffer.put(
          getCode(s3.charAt(i3)) * 45 + getCode(s3.charAt(i3 + 1)),
          11
        );
        i3 += 2;
      }
      if (i3 < s3.length) {
        buffer.put(getCode(s3.charAt(i3)), 6);
      }
    };
    const getCode = function(c3) {
      if ("0" <= c3 && c3 <= "9") {
        return c3.charCodeAt(0) - "0".charCodeAt(0);
      } else if ("A" <= c3 && c3 <= "Z") {
        return c3.charCodeAt(0) - "A".charCodeAt(0) + 10;
      } else {
        switch (c3) {
          case " ":
            return 36;
          case "$":
            return 37;
          case "%":
            return 38;
          case "*":
            return 39;
          case "+":
            return 40;
          case "-":
            return 41;
          case ".":
            return 42;
          case "/":
            return 43;
          case ":":
            return 44;
          default:
            throw "illegal char :" + c3;
        }
      }
    };
    return _this;
  };
  var qr8BitByte = function(data) {
    const _mode = QRMode.MODE_8BIT_BYTE;
    const _data = data;
    const _bytes = qrcode.stringToBytes(data);
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _bytes.length;
    };
    _this.write = function(buffer) {
      for (let i3 = 0; i3 < _bytes.length; i3 += 1) {
        buffer.put(_bytes[i3], 8);
      }
    };
    return _this;
  };
  var qrKanji = function(data) {
    const _mode = QRMode.MODE_KANJI;
    const _data = data;
    const stringToBytes2 = qrcode.stringToBytes;
    !(function(c3, code) {
      const test2 = stringToBytes2(c3);
      if (test2.length != 2 || (test2[0] << 8 | test2[1]) != code) {
        throw "sjis not supported.";
      }
    })("\u53CB", 38726);
    const _bytes = stringToBytes2(data);
    const _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };
    _this.write = function(buffer) {
      const data2 = _bytes;
      let i3 = 0;
      while (i3 + 1 < data2.length) {
        let c3 = (255 & data2[i3]) << 8 | 255 & data2[i3 + 1];
        if (33088 <= c3 && c3 <= 40956) {
          c3 -= 33088;
        } else if (57408 <= c3 && c3 <= 60351) {
          c3 -= 49472;
        } else {
          throw "illegal char at " + (i3 + 1) + "/" + c3;
        }
        c3 = (c3 >>> 8 & 255) * 192 + (c3 & 255);
        buffer.put(c3, 13);
        i3 += 2;
      }
      if (i3 < data2.length) {
        throw "illegal char at " + (i3 + 1);
      }
    };
    return _this;
  };
  var byteArrayOutputStream = function() {
    const _bytes = [];
    const _this = {};
    _this.writeByte = function(b) {
      _bytes.push(b & 255);
    };
    _this.writeShort = function(i3) {
      _this.writeByte(i3);
      _this.writeByte(i3 >>> 8);
    };
    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (let i3 = 0; i3 < len; i3 += 1) {
        _this.writeByte(b[i3 + off]);
      }
    };
    _this.writeString = function(s3) {
      for (let i3 = 0; i3 < s3.length; i3 += 1) {
        _this.writeByte(s3.charCodeAt(i3));
      }
    };
    _this.toByteArray = function() {
      return _bytes;
    };
    _this.toString = function() {
      let s3 = "";
      s3 += "[";
      for (let i3 = 0; i3 < _bytes.length; i3 += 1) {
        if (i3 > 0) {
          s3 += ",";
        }
        s3 += _bytes[i3];
      }
      s3 += "]";
      return s3;
    };
    return _this;
  };
  var base64EncodeOutputStream = function() {
    let _buffer = 0;
    let _buflen = 0;
    let _length = 0;
    let _base64 = "";
    const _this = {};
    const writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 63));
    };
    const encode = function(n4) {
      if (n4 < 0) {
        throw "n:" + n4;
      } else if (n4 < 26) {
        return 65 + n4;
      } else if (n4 < 52) {
        return 97 + (n4 - 26);
      } else if (n4 < 62) {
        return 48 + (n4 - 52);
      } else if (n4 == 62) {
        return 43;
      } else if (n4 == 63) {
        return 47;
      } else {
        throw "n:" + n4;
      }
    };
    _this.writeByte = function(n4) {
      _buffer = _buffer << 8 | n4 & 255;
      _buflen += 8;
      _length += 1;
      while (_buflen >= 6) {
        writeEncoded(_buffer >>> _buflen - 6);
        _buflen -= 6;
      }
    };
    _this.flush = function() {
      if (_buflen > 0) {
        writeEncoded(_buffer << 6 - _buflen);
        _buffer = 0;
        _buflen = 0;
      }
      if (_length % 3 != 0) {
        const padlen = 3 - _length % 3;
        for (let i3 = 0; i3 < padlen; i3 += 1) {
          _base64 += "=";
        }
      }
    };
    _this.toString = function() {
      return _base64;
    };
    return _this;
  };
  var base64DecodeInputStream = function(str) {
    const _str = str;
    let _pos = 0;
    let _buffer = 0;
    let _buflen = 0;
    const _this = {};
    _this.read = function() {
      while (_buflen < 8) {
        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw "unexpected end of file./" + _buflen;
        }
        const c3 = _str.charAt(_pos);
        _pos += 1;
        if (c3 == "=") {
          _buflen = 0;
          return -1;
        } else if (c3.match(/^\s$/)) {
          continue;
        }
        _buffer = _buffer << 6 | decode(c3.charCodeAt(0));
        _buflen += 6;
      }
      const n4 = _buffer >>> _buflen - 8 & 255;
      _buflen -= 8;
      return n4;
    };
    const decode = function(c3) {
      if (65 <= c3 && c3 <= 90) {
        return c3 - 65;
      } else if (97 <= c3 && c3 <= 122) {
        return c3 - 97 + 26;
      } else if (48 <= c3 && c3 <= 57) {
        return c3 - 48 + 52;
      } else if (c3 == 43) {
        return 62;
      } else if (c3 == 47) {
        return 63;
      } else {
        throw "c:" + c3;
      }
    };
    return _this;
  };
  var gifImage = function(width, height2) {
    const _width = width;
    const _height = height2;
    const _data = new Array(width * height2);
    const _this = {};
    _this.setPixel = function(x3, y3, pixel) {
      _data[y3 * _width + x3] = pixel;
    };
    _this.write = function(out) {
      out.writeString("GIF87a");
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(128);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(255);
      out.writeByte(255);
      out.writeByte(255);
      out.writeString(",");
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);
      const lzwMinCodeSize = 2;
      const raster = getLZWRaster(lzwMinCodeSize);
      out.writeByte(lzwMinCodeSize);
      let offset = 0;
      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }
      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0);
      out.writeString(";");
    };
    const bitOutputStream = function(out) {
      const _out = out;
      let _bitLength = 0;
      let _bitBuffer = 0;
      const _this2 = {};
      _this2.write = function(data, length) {
        if (data >>> length != 0) {
          throw "length over";
        }
        while (_bitLength + length >= 8) {
          _out.writeByte(255 & (data << _bitLength | _bitBuffer));
          length -= 8 - _bitLength;
          data >>>= 8 - _bitLength;
          _bitBuffer = 0;
          _bitLength = 0;
        }
        _bitBuffer = data << _bitLength | _bitBuffer;
        _bitLength = _bitLength + length;
      };
      _this2.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };
      return _this2;
    };
    const getLZWRaster = function(lzwMinCodeSize) {
      const clearCode = 1 << lzwMinCodeSize;
      const endCode = (1 << lzwMinCodeSize) + 1;
      let bitLength = lzwMinCodeSize + 1;
      const table = lzwTable();
      for (let i3 = 0; i3 < clearCode; i3 += 1) {
        table.add(String.fromCharCode(i3));
      }
      table.add(String.fromCharCode(clearCode));
      table.add(String.fromCharCode(endCode));
      const byteOut = byteArrayOutputStream();
      const bitOut = bitOutputStream(byteOut);
      bitOut.write(clearCode, bitLength);
      let dataIndex = 0;
      let s3 = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      while (dataIndex < _data.length) {
        const c3 = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;
        if (table.contains(s3 + c3)) {
          s3 = s3 + c3;
        } else {
          bitOut.write(table.indexOf(s3), bitLength);
          if (table.size() < 4095) {
            if (table.size() == 1 << bitLength) {
              bitLength += 1;
            }
            table.add(s3 + c3);
          }
          s3 = c3;
        }
      }
      bitOut.write(table.indexOf(s3), bitLength);
      bitOut.write(endCode, bitLength);
      bitOut.flush();
      return byteOut.toByteArray();
    };
    const lzwTable = function() {
      const _map = {};
      let _size = 0;
      const _this2 = {};
      _this2.add = function(key2) {
        if (_this2.contains(key2)) {
          throw "dup key:" + key2;
        }
        _map[key2] = _size;
        _size += 1;
      };
      _this2.size = function() {
        return _size;
      };
      _this2.indexOf = function(key2) {
        return _map[key2];
      };
      _this2.contains = function(key2) {
        return typeof _map[key2] != "undefined";
      };
      return _this2;
    };
    return _this;
  };
  var createDataURL = function(width, height2, getPixel) {
    const gif = gifImage(width, height2);
    for (let y3 = 0; y3 < height2; y3 += 1) {
      for (let x3 = 0; x3 < width; x3 += 1) {
        gif.setPixel(x3, y3, getPixel(x3, y3));
      }
    }
    const b = byteArrayOutputStream();
    gif.write(b);
    const base64 = base64EncodeOutputStream();
    const bytes = b.toByteArray();
    for (let i3 = 0; i3 < bytes.length; i3 += 1) {
      base64.writeByte(bytes[i3]);
    }
    base64.flush();
    return "data:image/gif;base64," + base64;
  };
  var qrcode_default = qrcode;
  var stringToBytes = qrcode.stringToBytes;

  // app/src/ui/privacy.jsx
  var MODES2 = {
    hidden: {
      name: "Hidden from strangers",
      what: "Only your friends connect directly in your servers. Those friends and connection helpers can see your IP.",
      how: [
        "Messages from other people in your servers still reach you: your friends pass them on. In a call, their voices come through a friend in the same call.",
        "Friends are mutual: you send a friend request and they accept, or you let someone in who joins with your invite. Nothing connects before that."
      ],
      cost: "You are online in a server only while one of your friends is online there. Until then, your messages wait and new ones arrive later. Joining a server needs a yes from the person who invited you."
    },
    direct: {
      name: "Direct",
      what: "The fastest way, as in earlier versions of Yapyard.",
      how: ["You connect straight to everyone who is online in your servers."],
      cost: "Everyone in your servers connects to you directly, so they can see your address (roughly which town you are in) with network tools. So can anyone with an invite link to one of your servers."
    }
  };

  // android/ui/security.jsx
  var Lead = ({ children }) => /* @__PURE__ */ a3("p", { style: { color: "var(--mu)", padding: "0 20px 12px" }, children });
  var Tog = ({ t: t3, d: d3, on: on2, set: set5 }) => /* @__PURE__ */ a3("label", { class: "row tog", children: [
    /* @__PURE__ */ a3("div", { class: "t", children: [
      /* @__PURE__ */ a3("b", { children: t3 }),
      /* @__PURE__ */ a3("small", { children: d3 })
    ] }),
    /* @__PURE__ */ a3("input", { type: "checkbox", role: "switch", checked: on2, onChange: (e3) => set5(e3.target.checked) })
  ] });
  var digits = (e3, set5, n4 = 8) => set5(e3.target.value.replace(/\D/g, "").slice(0, n4));
  var Mode = ({ k: k2, on: on2, pick }) => {
    const m3 = MODES2[k2];
    return /* @__PURE__ */ a3("label", { class: `mode ${on2 ? "on" : ""}`, children: [
      /* @__PURE__ */ a3("input", { type: "radio", name: "mode", checked: on2, onChange: () => pick(k2) }),
      /* @__PURE__ */ a3("div", { children: [
        /* @__PURE__ */ a3("b", { children: [
          m3.name,
          k2 === "hidden" && /* @__PURE__ */ a3("em", { children: " Recommended" })
        ] }),
        /* @__PURE__ */ a3("p", { children: m3.what }),
        m3.how.map((x3) => /* @__PURE__ */ a3("p", { class: "note", children: x3 })),
        /* @__PURE__ */ a3("p", { class: "note", children: [
          /* @__PURE__ */ a3("b", { children: k2 === "hidden" ? "Good to know: " : "The price: " }),
          m3.cost
        ] })
      ] })
    ] });
  };
  function ChooseMode({ upgrade }) {
    const [k2, setK] = s2("hidden");
    return /* @__PURE__ */ a3("section", { class: "pane top", children: /* @__PURE__ */ a3("div", { class: "welcome long", children: [
      /* @__PURE__ */ a3("h1", { children: "How should Yapyard connect you?" }),
      /* @__PURE__ */ a3("p", { children: [
        "Like every app that connects people directly, Yapyard has to tell the other side where to reach you. That address (your IP address) can show roughly which town you are in. ",
        upgrade ? "Until now, everyone in your servers could see it. " : "",
        "Choose how Yapyard connects. Nothing connects before you choose. Later you find it in Settings, Privacy & Security."
      ] }),
      /* @__PURE__ */ a3("div", { class: "modes", children: ["hidden", "direct"].map((x3) => /* @__PURE__ */ a3(Mode, { k: x3, on: k2 === x3, pick: setK })) }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("p", { class: "warn", children: [
          /* @__PURE__ */ a3(Ic, { n: "lock", s: 16 }),
          " A VPN can hide your public IP if it carries all Yapyard traffic. Check your VPN settings."
        ] }),
        /* @__PURE__ */ a3("p", { class: "note", children: "Please also look at Settings, Privacy & Security: there you can turn on 2FA and an app lock." }),
        upgrade && k2 === "hidden" && /* @__PURE__ */ a3("p", { class: "note", children: "To start, add friends in each server: open the server menu and choose Add everyone as friends, or tap a name and choose Add friend. Until a friend accepts, those servers stay quiet." }),
        /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(() => call2("setPrivacy", { mode: k2 })), children: "Continue" })
      ] })
    ] }) });
  }
  var state2 = (p3) => p3.me && p3.them ? "Your friend" : p3.me ? `Friend request sent. Waiting for ${p3.name} to accept.` : `${p3.name} sent you a friend request.`;
  function PrivacyPage({ v: v3, go: go2 }) {
    const p3 = v3.privacy, [ask4, setAsk] = s2(null), close2 = () => setAsk(null), quiet2 = v3.servers.filter((s3) => s3.alone);
    const people2 = [...p3.people].sort((a4, b) => (b.them && !b.me) - (a4.them && !a4.me) || a4.name.localeCompare(b.name));
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("div", { class: "sect", children: "Who connects to you directly" }),
      /* @__PURE__ */ a3("div", { class: "modes", children: ["hidden", "direct"].map((x3) => /* @__PURE__ */ a3(Mode, { k: x3, on: p3.mode === x3, pick: (mode) => mode !== p3.mode && setAsk({ t: "mode", mode }) })) }),
      p3.mode === "hidden" && quiet2.length > 0 && /* @__PURE__ */ a3("div", { class: "form", children: /* @__PURE__ */ a3("p", { class: "warn", role: "status", children: [
        /* @__PURE__ */ a3(Ic, { n: "lock", s: 16 }),
        " Waiting for a trusted connection in ",
        quiet2.map((s3) => s3.name || "a server").join(", "),
        ". None of your friends is there, so nothing arrives. Open the server menu and choose Add everyone as friends."
      ] }) }),
      /* @__PURE__ */ a3(Lead, { children: "A VPN can hide your public IP from peers. Split tunneling or a dropped VPN can expose it. Yapyard does not enforce VPN routing." }),
      /* @__PURE__ */ a3("div", { class: "sect", children: "Friends" }),
      /* @__PURE__ */ a3("div", { class: "group", children: /* @__PURE__ */ a3("button", { class: "row", onClick: () => go2({ settings: "Friends" }), children: [
        /* @__PURE__ */ a3(Ic, { n: "people" }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: "Friends" }),
          /* @__PURE__ */ a3("small", { children: friendLine(p3) })
        ] }),
        /* @__PURE__ */ a3(Ic, { n: "right", s: 18 })
      ] }) }),
      /* @__PURE__ */ a3("div", { class: "group", children: [
        /* @__PURE__ */ a3(Tog, { t: "Flood protection", d: "If one device sends far more than normal use ever does, Yapyard stops listening to it for 10 minutes, on this phone only. It cannot stop an attack on your internet connection itself.", on: p3.flood !== false, set: (flood) => call2("setPrivacy", { flood }) }),
        /* @__PURE__ */ a3(Tog, { t: "Pass on voices for friends", d: "In a call, friends who cannot reach each other directly can hear each other through you. It uses your upload. Never on mobile data, and only while you are in that call yourself.", on: p3.carry !== false, set: (carry) => call2("setPrivacy", { carry }) })
      ] }),
      /* @__PURE__ */ a3("div", { class: "sect", children: "Your account" }),
      /* @__PURE__ */ a3(TwoStep, { v: v3 }),
      /* @__PURE__ */ a3(AppLock, {}),
      /* @__PURE__ */ a3("div", { class: "sect", children: "Account key" }),
      v3.keyProtected ? /* @__PURE__ */ a3(Lead, { children: [
        KEEPER,
        " protects your account key",
        v3.chatsLocked ? ", and your chats are saved encrypted with a key it keeps. What is locked: messages, names, server settings, file names and private chats. What is not: which server a row belongs to, times and sizes, and files you received, which stay in their own folder. The lock does not help when someone uses your device while you are signed in to it, or against malware running as you. Backups have their own password." : ". Your chats are locked the next time Yapyard opens."
      ] }) : /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("p", { children: [
          "This older account uses app-private storage. You can also protect its key with ",
          KEEPER.replace("The", "the"),
          "."
        ] }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setAsk({ t: "protect" }), children: "Protect account key" })
      ] }),
      ask4?.t === "protect" && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: "Protect account key?" }),
        /* @__PURE__ */ a3("p", { children: "Check that you can open this account on another device or recover it from a backup. Older Yapyard versions cannot read the protected key. If you lose this phone\u2019s key, you will need your other device or backup." }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
            await call2("protectIdentity", true);
            close2();
            say3("Account key protected");
          }), children: "I can recover my account. Protect it" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: close2, children: "Cancel" })
        ] })
      ] }),
      ask4?.t === "mode" && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: [
          "Change to ",
          MODES2[ask4.mode].name,
          "?"
        ] }),
        ask4.mode === "direct" ? /* @__PURE__ */ a3("p", { children: "Everyone in your servers, and anyone with an invite link to them, can then connect to you directly and see roughly where you are." }) : /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("p", { children: "Connections to people you do not trust end now. Servers where nobody you trust is online stay quiet until someone is." }),
          /* @__PURE__ */ a3("p", { class: "note", style: { padding: "0 20px" }, children: "Anyone who was connected to you before may still know your address from then. That cannot be taken back." })
        ] }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
            await call2("setPrivacy", { mode: ask4.mode });
            close2();
          }), children: "Change" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: close2, children: "Cancel" })
        ] })
      ] })
    ] });
  }
  var friendLine = (p3) => {
    const f4 = p3.people.filter((x3) => x3.me && x3.them).length, r3 = p3.people.filter((x3) => x3.them && !x3.me).length + p3.asks.length;
    return [f4 ? `${f4} friend${f4 > 1 ? "s" : ""}` : "No friends yet", r3 ? `${r3} waiting for you` : ""].filter(Boolean).join(" \xB7 ");
  };
  function FriendsPage({ v: v3, go: go2 }) {
    const p3 = v3.privacy, [ask4, setAsk] = s2(null), close2 = () => setAsk(null);
    if (!p3) return null;
    const by = (a4, b) => a4.name.localeCompare(b.name), asked = p3.people.filter((x3) => x3.them && !x3.me).sort(by), friends = p3.people.filter((x3) => x3.me && x3.them).sort(by), sent = p3.people.filter((x3) => x3.me && !x3.them).sort(by);
    const write = tryIt(async (x3) => {
      const id = await call2("openDm", x3.pub);
      go2({ srv: id, open: true, settings: null }, true);
    });
    const row = (x3, btns) => /* @__PURE__ */ a3("div", { class: "row", children: [
      /* @__PURE__ */ a3(Face, { p: { pub: x3.pub, color: 0 }, s: 36 }),
      /* @__PURE__ */ a3("div", { class: "t", children: [
        /* @__PURE__ */ a3("b", { children: x3.name }),
        /* @__PURE__ */ a3("small", { children: state2(x3) })
      ] }),
      btns
    ] }, x3.pub);
    return /* @__PURE__ */ a3($, { children: [
      (p3.asks.length > 0 || asked.length > 0) && /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("div", { class: "sect", children: "Waiting for you" }),
        asked.length > 1 && /* @__PURE__ */ a3("div", { class: "form", style: { paddingTop: 0 }, children: /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
          const n4 = await call2("acceptAll");
          say3(`Accepted ${n4}`);
        }), children: [
          "Accept all ",
          asked.length,
          " friend requests"
        ] }) }),
        /* @__PURE__ */ a3("div", { class: "group", children: [
          p3.asks.map((a4) => /* @__PURE__ */ a3("div", { class: "row wrap", children: [
            /* @__PURE__ */ a3(Ic, { n: "invite" }),
            /* @__PURE__ */ a3("div", { class: "t", children: [
              /* @__PURE__ */ a3("b", { children: [
                a4.name,
                " wants to join ",
                a4.server || "your server"
              ] }),
              /* @__PURE__ */ a3("small", { children: "They used your invite link. Letting them in also makes you friends." })
            ] }),
            /* @__PURE__ */ a3("div", { class: "btns", children: [
              /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(() => call2("letIn", a4.pub, a4.srv)), children: "Let in" }),
              /* @__PURE__ */ a3("button", { class: "btn", onClick: tryIt(() => call2("refuseJoin", a4.pub, a4.srv)), children: "Refuse" })
            ] })
          ] }, a4.pub + a4.srv)),
          asked.map((x3) => row(x3, /* @__PURE__ */ a3("div", { class: "btns", children: [
            /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(() => call2("trustPerson", x3.pub, true)), children: "Accept" }),
            /* @__PURE__ */ a3("button", { class: "btn", "aria-label": "Decline " + x3.name, onClick: tryIt(() => call2("trustPerson", x3.pub, false)), children: "Decline" })
          ] })))
        ] })
      ] }),
      /* @__PURE__ */ a3("div", { class: "sect", children: "Your friends" }),
      friends.length ? /* @__PURE__ */ a3("div", { class: "group", children: friends.map((x3) => row(x3, /* @__PURE__ */ a3("div", { class: "btns", children: [
        /* @__PURE__ */ a3(IB, { n: "chat", label: "Message " + x3.name, onClick: () => write(x3) }),
        /* @__PURE__ */ a3(IB, { n: "x", label: "Remove " + x3.name, onClick: () => setAsk({ t: "stop", x: x3 }) })
      ] }))) }) : /* @__PURE__ */ a3(Lead, { children: "No friends yet. Open a server's menu and choose Add everyone as friends, or tap a name and choose Add friend. They have to accept too. People who join with your invite become your friends." }),
      sent.length > 0 && /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("div", { class: "sect", children: "Sent" }),
        /* @__PURE__ */ a3("div", { class: "group", children: sent.map((x3) => row(x3, /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setAsk({ t: "stop", x: x3 }), children: "Take back" }))) })
      ] }),
      ask4?.t === "stop" && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: [
          ask4.x.them ? `Remove ${ask4.x.name} as a friend` : `Take back the friend request to ${ask4.x.name}`,
          "?"
        ] }),
        /* @__PURE__ */ a3("p", { children: [
          "Your direct connection with ",
          ask4.x.name,
          " ends now."
        ] }),
        ask4.x.them && /* @__PURE__ */ a3("p", { class: "note", style: { padding: "0 20px" }, children: [
          ask4.x.name,
          " was connected to you directly before. What they saw then cannot be taken back."
        ] }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("button", { class: "btn red", onClick: tryIt(async () => {
            await call2("trustPerson", ask4.x.pub, false);
            close2();
          }), children: ask4.x.them ? "Remove friend" : "Take back" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: close2, children: "Cancel" })
        ] })
      ] })
    ] });
  }
  function Asks({ v: v3, go: go2 }) {
    const p3 = v3.privacy;
    if (!p3) return null;
    const a4 = p3.asks[0], ts = a4 ? [] : p3.people.filter((x3) => x3.them && !x3.me), t3 = ts[0];
    if (!a4 && !t3) return null;
    if (ts.length > 1) return /* @__PURE__ */ a3("div", { class: "askcard", role: "status", children: [
      /* @__PURE__ */ a3("b", { children: [
        ts.length,
        " friend requests"
      ] }),
      /* @__PURE__ */ a3("small", { children: [
        "From ",
        ts.slice(0, 3).map((x3) => x3.name).join(", "),
        ts.length > 3 ? ` and ${ts.length - 3} more` : "",
        ". Only accept people you know."
      ] }),
      /* @__PURE__ */ a3("div", { children: [
        /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
          const n4 = await call2("acceptAll");
          say3(`Accepted ${n4}`);
        }), children: "Accept all" }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => go2({ settings: "Friends" }), children: "Review" })
      ] })
    ] });
    return /* @__PURE__ */ a3("div", { class: "askcard", role: "status", children: [
      /* @__PURE__ */ a3("b", { children: a4 ? `${a4.name} wants to join ${a4.server || "your server"}` : `${t3.name} sent you a friend request` }),
      /* @__PURE__ */ a3("small", { children: a4 ? "They used your invite link. Letting them in also makes you friends." : "Friends connect directly. Only accept people you know." }),
      /* @__PURE__ */ a3("div", { children: [
        a4 ? /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(() => call2("letIn", a4.pub, a4.srv)), children: "Let in" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: tryIt(() => call2("refuseJoin", a4.pub, a4.srv)), children: "Refuse" })
        ] }) : /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(() => call2("trustPerson", t3.pub, true)), children: "Accept" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: tryIt(() => call2("trustPerson", t3.pub, false)), children: "Decline" })
        ] }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => go2({ settings: "Friends" }), children: "More" })
      ] })
    ] });
  }
  function TrustButton({ v: v3, pub, name: name2, go: go2 }) {
    const x3 = v3.privacy?.people.find((p3) => p3.pub === pub), [sure, setSure] = s2(false);
    if (x3?.me) return /* @__PURE__ */ a3("button", { class: "btn", onClick: () => go2({ settings: "Friends", sheet: null }), children: [
      /* @__PURE__ */ a3(Ic, { n: "people", s: 18 }),
      " ",
      x3.them ? "Friends \u2713" : "Friend request sent"
    ] });
    if (x3?.them) return /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
      await call2("trustPerson", pub, true);
      say3("Friends now");
    }), children: [
      /* @__PURE__ */ a3(Ic, { n: "people", s: 18 }),
      " Accept friend request"
    ] });
    if (!sure) return /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure(true), children: [
      /* @__PURE__ */ a3(Ic, { n: "people", s: 18 }),
      " Add friend"
    ] });
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("p", { class: "note", children: [
        "You and ",
        name2,
        " connect directly once ",
        name2,
        " accepts. Only add people you know."
      ] }),
      /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
        await call2("trustPerson", pub, true);
        setSure(false);
        say3("Friend request sent");
      }), children: "Send friend request" })
    ] });
  }
  function TwoStep({ v: v3 }) {
    const f4 = v3.devices?.fa ?? { on: false, left: 0, old: [] }, [ask4, setAsk] = s2(null), [code, setCode] = s2(""), close2 = () => {
      setAsk(null);
      setCode("");
    };
    const qr = (text2) => {
      const q = qrcode_default(0, "M");
      q.addData(text2);
      q.make();
      return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true });
    };
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("div", { class: "group", children: /* @__PURE__ */ a3("div", { class: "row wrap", children: [
        /* @__PURE__ */ a3(Ic, { n: "lock" }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: "2FA (two-factor authentication)" }),
          /* @__PURE__ */ a3("small", { children: [
            f4.on ? `On. ${f4.left} of 8 backup codes left.` : "Off.",
            " Protects your account when someone else gets hold of a code from Add a PC. With 2FA on, adding a new device also needs the 6-digit code from the Google Authenticator app."
          ] })
        ] })
      ] }) }),
      f4.on && f4.old.length > 0 && /* @__PURE__ */ a3("div", { class: "form", children: /* @__PURE__ */ a3("p", { class: "warn", children: [
        /* @__PURE__ */ a3(Ic, { n: "lock", s: 16 }),
        " ",
        f4.old.join(", "),
        " ",
        f4.old.length > 1 ? "have" : "has",
        " an older Yapyard that does not ask for the code. Update ",
        f4.old.length > 1 ? "them" : "it",
        "."
      ] }) }),
      /* @__PURE__ */ a3("div", { class: "form", style: { paddingTop: 0 }, children: f4.on ? /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setAsk({ t: "new" }), children: "New backup codes" }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setAsk({ t: "off" }), children: "Turn off" })
      ] }) : /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => setAsk({ t: "on", key: await call2("faStart") })), children: "Turn on" }) }),
      ask4?.t === "on" && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: "Turn on 2FA" }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("ol", { class: "steps", children: [
            /* @__PURE__ */ a3("li", { children: [
              "Install ",
              /* @__PURE__ */ a3("b", { children: "Google Authenticator" }),
              " (free, from Google Play). Microsoft Authenticator works too."
            ] }),
            /* @__PURE__ */ a3("li", { children: [
              "On another phone: tap ",
              /* @__PURE__ */ a3("b", { children: "+" }),
              ", ",
              /* @__PURE__ */ a3("b", { children: "Scan a QR code" }),
              ", and scan this code. On this phone: copy the key below, then tap ",
              /* @__PURE__ */ a3("b", { children: "+" }),
              ", ",
              /* @__PURE__ */ a3("b", { children: "Enter a setup key" }),
              ", and paste it."
            ] }),
            /* @__PURE__ */ a3("li", { children: [
              "The app shows ",
              /* @__PURE__ */ a3("b", { children: "Yapyard" }),
              " with a 6-digit code that changes every 30 seconds. Type it below."
            ] })
          ] }),
          /* @__PURE__ */ a3("div", { class: "qr", dangerouslySetInnerHTML: { __html: qr(ask4.key.link) }, role: "img", "aria-label": "QR code for Google Authenticator" }),
          /* @__PURE__ */ a3("div", { class: "code", children: [
            /* @__PURE__ */ a3("code", { style: { fontSize: "14px" }, children: ask4.key.key }),
            /* @__PURE__ */ a3("button", { class: "btn", onClick: () => privateCopy(ask4.key.key.replace(/\s/g, "")).then(() => say3("Copied"), () => say3("Could not copy")), children: "Copy" })
          ] }),
          /* @__PURE__ */ a3("label", { children: [
            "Code it shows for Yapyard",
            /* @__PURE__ */ a3("input", { inputmode: "numeric", value: code, onInput: (e3) => digits(e3, setCode, 6) })
          ] }),
          /* @__PURE__ */ a3("button", { class: "btn pri", disabled: code.length !== 6, onClick: tryIt(async () => {
            const list = await call2("faConfirm", code);
            setCode("");
            setAsk({ t: "codes", list });
          }), children: "Turn on" })
        ] })
      ] }),
      ask4?.t === "codes" && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: "Your backup codes" }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("p", { children: "2FA is on. If you lose the phone with Google Authenticator, one of these works instead of the 6 digits. Each works once, and they are shown only now." }),
          /* @__PURE__ */ a3("ol", { class: "backup", children: ask4.list.map((c3) => /* @__PURE__ */ a3("li", { children: /* @__PURE__ */ a3("code", { children: c3 }) })) }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: () => privateCopy(ask4.list.join("\n")).then(() => say3("Copied"), () => say3("Could not copy")), children: "Copy all" }),
          /* @__PURE__ */ a3("p", { class: "warn", children: [
            /* @__PURE__ */ a3(Ic, { n: "lock", s: 16 }),
            " Keep them somewhere safe, away from this phone."
          ] }),
          /* @__PURE__ */ a3("button", { class: "btn pri", onClick: close2, children: "I kept them" })
        ] })
      ] }),
      (ask4?.t === "new" || ask4?.t === "off") && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: ask4.t === "new" ? "New backup codes" : "Turn off 2FA?" }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("p", { children: ask4.t === "new" ? "The old backup codes stop working." : "Then the code from Add a PC is enough to take your account." }),
          /* @__PURE__ */ a3("label", { children: [
            "Code from Google Authenticator, or a backup code",
            /* @__PURE__ */ a3("input", { value: code, onInput: (e3) => setCode(e3.target.value.slice(0, 20)) })
          ] }),
          /* @__PURE__ */ a3("button", { class: `btn ${ask4.t === "off" ? "red" : "pri"}`, onClick: tryIt(async () => {
            if (ask4.t === "new") {
              const list = await call2("faBackups", code);
              setCode("");
              setAsk({ t: "codes", list });
            } else {
              await call2("faOff", code);
              close2();
            }
          }), children: ask4.t === "new" ? "Make new codes" : "Turn off" })
        ] })
      ] })
    ] });
  }
  function AppLock() {
    const [l3, setL] = s2(null), [ask4, setAsk] = s2(null), [pin, setPin] = s2(""), [old, setOld] = s2(""), close2 = () => {
      setAsk(null);
      setPin("");
      setOld("");
    };
    const load3 = () => call2("lockView").then(setL);
    y2(() => {
      load3();
    }, []);
    if (!l3) return null;
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("div", { class: "group", children: /* @__PURE__ */ a3("div", { class: "row wrap", children: [
        /* @__PURE__ */ a3(Ic, { n: "lock" }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: "App lock" }),
          /* @__PURE__ */ a3("small", { children: [
            l3.on ? "On. Yapyard asks for your PIN when it opens and after 5 minutes away." : "Off.",
            " While locked, messages still arrive and a call goes on, and notifications show no names or text. The lock itself encrypts nothing (your chats are encrypted on their own), so also use the phone\u2019s own screen lock."
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ a3("div", { class: "form", style: { paddingTop: 0 }, children: l3.on ? /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => call2("lockNow"), children: "Lock now" }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setAsk("change"), children: "Change PIN" }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setAsk("off"), children: "Turn off" })
      ] }) : /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => setAsk("set"), children: "Set a PIN" }) }),
      ask4 && /* @__PURE__ */ a3(Sheet, { close: close2, children: [
        /* @__PURE__ */ a3("h2", { children: ask4 === "set" ? "Set a PIN" : ask4 === "change" ? "Change the PIN" : "Turn off the app lock?" }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          ask4 !== "set" && /* @__PURE__ */ a3("label", { children: [
            ask4 === "off" ? "PIN" : "Current PIN",
            /* @__PURE__ */ a3("input", { type: "password", inputmode: "numeric", value: old, onInput: (e3) => digits(e3, setOld) })
          ] }),
          ask4 !== "off" && /* @__PURE__ */ a3($, { children: [
            /* @__PURE__ */ a3("label", { children: [
              "New PIN, 4 to 8 digits",
              /* @__PURE__ */ a3("input", { type: "password", inputmode: "numeric", value: pin, onInput: (e3) => digits(e3, setPin) })
            ] }),
            /* @__PURE__ */ a3("p", { class: "note", children: "If you forget it, the only way back in is removing Yapyard\u2019s data on this phone. Your account stays on your other devices." })
          ] }),
          /* @__PURE__ */ a3("button", { class: `btn ${ask4 === "off" ? "red" : "pri"}`, onClick: tryIt(async () => {
            if (ask4 === "off") await call2("lockOff", old);
            else await call2("setLock", pin, old);
            close2();
            load3();
          }), children: ask4 === "off" ? "Turn off" : "Save" })
        ] })
      ] })
    ] });
  }
  function Locked({ v: v3 }) {
    const [pin, setPin] = s2(""), [err, setErr] = s2(""), [wait, setWait] = s2(v3.lock.wait);
    y2(() => {
      if (!wait) return;
      const t3 = setTimeout(() => setWait((w2) => Math.max(0, w2 - 1e3)), 1e3);
      return () => clearTimeout(t3);
    }, [wait]);
    const open6 = async (e3) => {
      e3.preventDefault();
      setErr("");
      try {
        await call2("unlock", pin);
      } catch (x3) {
        setPin("");
        setErr(x3.message);
        setWait((await call2("lockView")).wait);
      }
    };
    return /* @__PURE__ */ a3("section", { class: "pane top", children: /* @__PURE__ */ a3("div", { class: "welcome", children: [
      /* @__PURE__ */ a3("div", { style: { display: "flex", justifyContent: "center" }, children: /* @__PURE__ */ a3("span", { class: "lockic", children: /* @__PURE__ */ a3(Ic, { n: "lock", s: 40 }) }) }),
      /* @__PURE__ */ a3("h1", { style: { textAlign: "center" }, children: "Yapyard is locked" }),
      /* @__PURE__ */ a3("form", { class: "form", onSubmit: open6, children: [
        /* @__PURE__ */ a3("label", { children: [
          "PIN",
          /* @__PURE__ */ a3("input", { type: "password", inputmode: "numeric", autofocus: true, value: pin, disabled: wait > 0, onInput: (e3) => digits(e3, setPin) })
        ] }),
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        wait > 0 && /* @__PURE__ */ a3("p", { class: "note", role: "status", children: [
          "Too many wrong PINs. Try again in ",
          Math.ceil(wait / 1e3),
          " seconds."
        ] }),
        /* @__PURE__ */ a3("button", { class: "btn pri", disabled: pin.length < 4 || wait > 0, children: "Open" })
      ] })
    ] }) });
  }
  var away = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) away = Date.now();
    else if (away && Date.now() - away > 5 * 6e4) call2("lockNow").catch(() => {
    });
  });

  // android/ui/manage.jsx
  var { voice: voice2 } = calls_exports;
  var Dot = ({ c: c3 }) => /* @__PURE__ */ a3("i", { class: "rd", style: { background: c3 || "#82838c" } });
  var Tog2 = ({ t: t3, d: d3, on: on2, set: set5, off }) => /* @__PURE__ */ a3("label", { class: `row tog ${off ? "no" : ""}`, children: [
    /* @__PURE__ */ a3("div", { class: "t", children: [
      /* @__PURE__ */ a3("b", { children: t3 }),
      d3 && /* @__PURE__ */ a3("small", { children: d3 })
    ] }),
    /* @__PURE__ */ a3("input", { type: "checkbox", role: "switch", checked: on2, disabled: off, onChange: (e3) => set5(e3.target.checked) })
  ] });
  var Seg = ({ value, options, set: set5 }) => /* @__PURE__ */ a3("div", { class: "seg", children: options.map(([k2, n4]) => /* @__PURE__ */ a3("button", { type: "button", class: value === k2 ? "on" : "", onClick: () => set5(k2), children: n4 }, String(k2))) });
  var Page = ({ title, children }) => /* @__PURE__ */ a3("section", { class: "pane sett", children: [
    /* @__PURE__ */ a3("div", { class: "chead top", children: [
      /* @__PURE__ */ a3(IB, { n: "back", label: "Back", onClick: () => window.yapBack() }),
      /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: title }) })
    ] }),
    /* @__PURE__ */ a3("div", { class: "scroll", children })
  ] });
  function Who({ label: label2, value, set: set5, roles: roles2, people: people2, note, all: all2 = "Everyone" }) {
    const own = roles2.filter((r3) => r3.id !== "all"), some = value !== null;
    return /* @__PURE__ */ a3("div", { class: "fld", children: [
      /* @__PURE__ */ a3("span", { children: label2 }),
      /* @__PURE__ */ a3(Seg, { value: some, options: [[false, all2], [true, "Only some"]], set: (on2) => set5(on2 ? value ?? [] : null) }),
      some && /* @__PURE__ */ a3("div", { class: "group checks", children: [
        own.map((r3) => /* @__PURE__ */ a3(Tog2, { t: /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3(Dot, { c: r3.color }),
          " ",
          r3.name
        ] }), on: value.includes(r3.id), set: (on2) => set5(on2 ? [...value, r3.id] : value.filter((x3) => x3 !== r3.id)) }, r3.id)),
        people2.map((m3) => /* @__PURE__ */ a3(Tog2, { t: /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3(Avatar, { id: m3.pub, color: m3.color, s: 22 }),
          " ",
          m3.name
        ] }), on: value.includes(m3.key), set: (on2) => set5(on2 ? [...value, m3.key] : value.filter((x3) => x3 !== m3.key)) }, m3.key)),
        !own.length && !people2.length && /* @__PURE__ */ a3("p", { class: "note", children: "Nobody else is in this server yet. You can add people here later." })
      ] }),
      some && /* @__PURE__ */ a3("p", { class: "note", children: note })
    ] });
  }
  function TtlSheet({ s: s3, close: close2 }) {
    const ch = s3.channel, [err, setErr] = s2("");
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: "Disappearing messages" }),
      /* @__PURE__ */ a3("p", { class: "note", children: TTL_HELP }),
      /* @__PURE__ */ a3("div", { class: "group", children: TTL.map(([t3, n4]) => /* @__PURE__ */ a3("button", { class: `row ${ch.ttl === t3 ? "on" : ""}`, onClick: async () => {
        try {
          await call2("setTtl", s3.id, ch.id, t3);
          close2();
        } catch (e3) {
          setErr(e3.message);
        }
      }, children: [
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: t3 ? `After ${n4}` : "Off" }) }),
        ch.ttl === t3 && /* @__PURE__ */ a3("span", { class: "tick", "aria-hidden": "true", children: "\u2713" })
      ] }, t3)) }),
      err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err })
    ] });
  }
  function ChannelPage({ v: v3, id, kind: kind2, done }) {
    const s3 = v3.server, ch = id && s3.channels.find((c3) => c3.id === id), [sure, setSure] = s2(false), [err, setErr] = s2("");
    const [f4, setF] = s2(() => ({ name: ch?.name ?? "", cat: ch?.cat ?? "", topic: ch?.topic ?? "", see: ch?.see ?? null, talk: ch?.talk ?? null, kind: ch?.kind ?? kind2 ?? "text" })), put = (k2) => (x3) => setF((o4) => ({ ...o4, [k2]: x3 }));
    if (id && !ch) return /* @__PURE__ */ a3(Page, { title: "Channel", children: /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: /* @__PURE__ */ a3("b", { children: "This channel is gone" }) }) }) });
    const [ttl, setTtl] = s2(ch?.ttl ?? 0), voiceCh = f4.kind === "voice", people2 = s3.members.filter((m3) => !m3.owner && !m3.me), host4 = s3.owner ? "You are the host, so you always can." : "The host always can.";
    const save = async (e3) => {
      e3.preventDefault();
      setErr("");
      try {
        const nid = await call2("saveChannel", s3.id, { ch: ch?.id, ...f4 });
        if (!voiceCh && ttl !== (ch?.ttl ?? 0)) await call2("setTtl", s3.id, ch?.id ?? nid, ttl);
        done(nid, f4.kind);
      } catch (er) {
        setErr(er.message);
      }
    };
    if (sure) return /* @__PURE__ */ a3(Page, { title: `Delete ${ch.kind === "text" ? "#" : ""}${ch.name}?`, children: /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { children: "The channel and its messages disappear for everyone. This cannot be undone." }),
      /* @__PURE__ */ a3("button", { class: "btn red", onClick: tryIt(async () => {
        await call2("removeChannel", s3.id, ch.id);
        done(null);
      }), children: "Delete channel" }),
      /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure(false), children: "Cancel" })
    ] }) });
    return /* @__PURE__ */ a3(Page, { title: ch ? "Edit channel" : "Create a channel", children: /* @__PURE__ */ a3("form", { class: "form", onSubmit: save, children: [
      !ch && /* @__PURE__ */ a3("label", { children: [
        "Kind of channel",
        /* @__PURE__ */ a3(Seg, { value: f4.kind, options: [["text", "Text"], ["voice", "Voice"]], set: put("kind") })
      ] }),
      /* @__PURE__ */ a3("label", { children: [
        "Channel name",
        /* @__PURE__ */ a3("input", { value: f4.name, maxLength: 32, placeholder: voiceCh ? "Game room" : "clips", onInput: (e3) => put("name")(e3.target.value) })
      ] }),
      !voiceCh && /* @__PURE__ */ a3("label", { children: [
        "Topic (optional)",
        /* @__PURE__ */ a3("input", { value: f4.topic, maxLength: 300, onInput: (e3) => put("topic")(e3.target.value) })
      ] }),
      !voiceCh && /* @__PURE__ */ a3("div", { class: "fld", children: [
        /* @__PURE__ */ a3("span", { children: "Disappearing messages" }),
        /* @__PURE__ */ a3(Seg, { value: ttl, options: TTL, set: setTtl }),
        /* @__PURE__ */ a3("p", { class: "note", children: TTL_HELP })
      ] }),
      /* @__PURE__ */ a3("label", { children: [
        "Category (optional)",
        /* @__PURE__ */ a3("input", { value: f4.cat, maxLength: 40, list: "cats", onInput: (e3) => put("cat")(e3.target.value) }),
        /* @__PURE__ */ a3("datalist", { id: "cats", children: [...new Set(s3.channels.map((c3) => c3.cat).filter(Boolean))].map((c3) => /* @__PURE__ */ a3("option", { value: c3 }, c3)) })
      ] }),
      /* @__PURE__ */ a3(Who, { label: voiceCh ? "Who can see it" : "Who can see and read it", value: f4.see, set: put("see"), roles: s3.roles, people: people2, note: s3.owner ? host4 : "You and the host always can." }),
      f4.see && /* @__PURE__ */ a3("p", { class: "note", children: voiceCh ? "Others do not see this channel or who is in it." : `Others do not see this channel. Messages here are encrypted, so other members cannot open them.${ch && !ch.see ? " Messages written before now were already sent to everyone." : ""}` }),
      /* @__PURE__ */ a3(Who, { label: voiceCh ? "Who can join" : "Who can write", value: f4.talk, set: put("talk"), roles: s3.roles, people: people2, note: host4, all: f4.see ? "Everyone who sees it" : "Everyone" }),
      err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
      /* @__PURE__ */ a3("button", { class: "btn pri", disabled: !f4.name.trim(), children: ch ? "Save" : "Create channel" }),
      ch && /* @__PURE__ */ a3("button", { type: "button", class: "btn red", onClick: () => setSure(true), children: "Delete this channel" })
    ] }) });
  }
  var PERMS = [["Messages", [["send", "Send messages", ""], ["files", "Send files and GIFs", ""], ["pin", "Pin messages", ""], ["delete", "Delete others\u2019 messages", ""]]], ["Voice", [["join", "Join voice channels", ""], ["share", "Share screen and camera", ""], ["sound", "Use the soundboard", ""], ["mute", "Mute others for everyone, or kick them from a call", "Only people below them"]]], ["Server", [["invite", "Create invite links", ""], ["channels", "Manage channels", "Create, change and delete channels they can read"], ["roles", "Manage roles", "Only roles below their own"], ["remove", "Remove people", "Only people below them"]]]];
  var SWATCH = ["", "#f0a868", "#e57373", "#e88fc0", "#b79cf0", "#7fb8f2", "#5fc9c9", "#8fd19e", "#d8c766"];
  var SWNAME = ["No color", "Orange", "Red", "Pink", "Purple", "Blue", "Teal", "Green", "Yellow"];
  function RolesPage({ v: v3, go: go2 }) {
    const s3 = v3.server;
    return /* @__PURE__ */ a3(Page, { title: "Roles", children: [
      /* @__PURE__ */ a3("p", { style: { color: "var(--mu)", padding: "0 20px 12px" }, children: "Roles say what people may do. Higher roles come first. Everyone has the role at the bottom." }),
      /* @__PURE__ */ a3("div", { class: "group", children: s3.roles.map((r3) => /* @__PURE__ */ a3("button", { class: "row", onClick: () => go2({ manage: "role:" + r3.id }), children: [
        /* @__PURE__ */ a3(Dot, { c: r3.color }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: r3.name }),
          /* @__PURE__ */ a3("small", { children: r3.n === 1 ? "1 person" : `${r3.n ?? 0} people` })
        ] }),
        /* @__PURE__ */ a3(Ic, { n: "right", s: 18 })
      ] }, r3.id)) }),
      s3.can.roles && /* @__PURE__ */ a3("div", { class: "form", children: /* @__PURE__ */ a3("button", { class: "btn", onClick: tryIt(async () => {
        const id = await call2("saveRole", s3.id, { name: "New role", perms: [] });
        go2({ manage: "role:" + id });
      }), children: "New role" }) })
    ] });
  }
  function RolePage({ v: v3, id }) {
    const s3 = v3.server, r3 = s3.roles.find((x3) => x3.id === id), [f4, setF] = s2(r3), [err, setErr] = s2(""), [sure, setSure] = s2(false), was = r3 && JSON.stringify([r3.id, r3.name, r3.color, r3.perms]);
    const seen5 = _2(false);
    if (r3) seen5.current = true;
    y2(() => {
      setF(r3);
      setErr("");
      setSure(false);
    }, [was]);
    y2(() => {
      if (!r3 && seen5.current) window.yapBack();
    }, [!r3]);
    if (!r3 || !f4) return /* @__PURE__ */ a3(Page, { title: "Role", children: /* @__PURE__ */ a3("div", { class: "load", children: "Opening\u2026" }) });
    const act = async (fn) => {
      setErr("");
      try {
        return await fn();
      } catch (e3) {
        setErr(e3.message);
      }
    }, edit = r3.below && s3.can.roles, all2 = r3.id === "all";
    const dirty = JSON.stringify([f4.name, f4.color, [...f4.perms].sort()]) !== JSON.stringify([r3.name, r3.color, [...r3.perms].sort()]), own = s3.roles.filter((x3) => x3.id !== "all"), at2 = own.indexOf(r3);
    return /* @__PURE__ */ a3(Page, { title: r3.name, children: [
      /* @__PURE__ */ a3("div", { class: "form", children: [
        all2 ? /* @__PURE__ */ a3("p", { class: "note", children: "What every member may do. Other roles add to this." }) : !edit && /* @__PURE__ */ a3("p", { class: "note", children: "This role is not below your own, so you cannot change it." }),
        !all2 && /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("label", { children: [
            "Role name",
            /* @__PURE__ */ a3("input", { value: f4.name, maxLength: 40, disabled: !edit, onInput: (e3) => setF({ ...f4, name: e3.target.value }) })
          ] }),
          /* @__PURE__ */ a3("label", { children: [
            "Name color",
            /* @__PURE__ */ a3("div", { class: "colors", children: (SWATCH.includes(f4.color) ? SWATCH : [...SWATCH, f4.color]).map((c3, i3) => /* @__PURE__ */ a3("button", { type: "button", disabled: !edit, "aria-label": SWNAME[i3] ?? "Imported color", class: `${c3 === f4.color ? "on" : ""} ${c3 ? "" : "none"}`, style: { background: c3 || "transparent" }, onClick: () => setF({ ...f4, color: c3 }) }, c3 || "none")) })
          ] })
        ] })
      ] }),
      PERMS.map(([g3, l3]) => /* @__PURE__ */ a3("div", { children: [
        /* @__PURE__ */ a3("div", { class: "sect", children: g3 }),
        /* @__PURE__ */ a3("div", { class: "group", children: l3.map(([p3, n4, d3]) => /* @__PURE__ */ a3(Tog2, { t: n4, d: d3, on: f4.perms.includes(p3), off: !edit || !s3.can[p3], set: (on2) => setF({ ...f4, perms: on2 ? [...f4.perms, p3] : f4.perms.filter((x3) => x3 !== p3) }) }, p3)) })
      ] }, g3)),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        edit && /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("button", { class: "btn pri", disabled: !dirty, onClick: () => act(() => call2("saveRole", s3.id, { role: r3.id, name: f4.name, color: f4.color, perms: f4.perms })), children: "Save changes" }),
          !all2 && /* @__PURE__ */ a3($, { children: [
            /* @__PURE__ */ a3("div", { style: { display: "flex", gap: "8px" }, children: [
              /* @__PURE__ */ a3("button", { class: "btn", style: { flex: 1 }, disabled: at2 <= 0 || !own[at2 - 1].below, onClick: () => act(() => call2("moveRole", s3.id, r3.id, true)), children: "Move up" }),
              /* @__PURE__ */ a3("button", { class: "btn", style: { flex: 1 }, disabled: at2 === own.length - 1, onClick: () => act(() => call2("moveRole", s3.id, r3.id, false)), children: "Move down" })
            ] }),
            /* @__PURE__ */ a3("button", { class: "btn red", onClick: () => sure ? act(() => call2("removeRole", s3.id, r3.id)) : setSure(true), children: sure ? "Delete for everyone?" : "Delete role" })
          ] })
        ] })
      ] })
    ] });
  }
  function PersonSheet({ v: v3, pub, go: go2, close: close2 }) {
    const s3 = v3.server, m3 = s3?.members.find((x3) => x3.pub === pub), [sure, setSure] = s2(false), [err, setErr] = s2(""), [vol, setVol] = s2(voice2.set.vol?.[pub] ?? 1);
    y2(() => {
      if (!m3) close2();
    }, [!m3]);
    if (!m3) return null;
    const own = s3.roles.filter((r3) => r3.id !== "all"), edit = s3.can.roles && (m3.below || m3.me), act = async (f4) => {
      setErr("");
      try {
        await f4();
      } catch (e3) {
        setErr(e3.message);
      }
    };
    if (sure) return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: [
        "Remove ",
        m3.name,
        "?"
      ] }),
      /* @__PURE__ */ a3("p", { children: [
        m3.name,
        " gets nothing new from this server, but keeps what is already on their device."
      ] }),
      /* @__PURE__ */ a3("p", { children: "All invite links stop working, so they cannot come back with an old one." }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        /* @__PURE__ */ a3("button", { class: "btn red", onClick: () => act(async () => {
          await call2("removePerson", s3.id, pub);
          close2();
        }), children: [
          "Remove ",
          m3.name
        ] }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure(false), children: "Cancel" })
      ] })
    ] });
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("div", { class: "pers", children: [
        /* @__PURE__ */ a3(Face, { p: m3, s: 64, dot: m3.online }),
        /* @__PURE__ */ a3("div", { children: [
          /* @__PURE__ */ a3("b", { children: m3.name }),
          /* @__PURE__ */ a3("small", { children: [
            m3.owner ? "Host" : m3.me ? "You" : "Member",
            " \xB7 ",
            there(m3)
          ] }),
          m3.status && /* @__PURE__ */ a3("p", { children: m3.status })
        ] })
      ] }),
      !m3.me && /* @__PURE__ */ a3("div", { class: "form", style: { paddingTop: 0 }, children: [
        /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
          const id = await call2("openDm", pub);
          go2({ srv: id, open: true, members: false, sheet: null }, true);
        }), children: [
          /* @__PURE__ */ a3(Ic, { n: "chat", s: 18 }),
          " Send message"
        ] }),
        /* @__PURE__ */ a3(TrustButton, { v: v3, pub, name: m3.name, go: go2 })
      ] }),
      !m3.me && /* @__PURE__ */ a3(VerifyFriend, { pub }, pub),
      own.length > 0 && /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("div", { class: "sect", children: "Roles" }),
        /* @__PURE__ */ a3("div", { class: "group", children: [
          (edit ? own : own.filter((r3) => m3.roles.includes(r3.id))).map((r3) => /* @__PURE__ */ a3(Tog2, { t: /* @__PURE__ */ a3($, { children: [
            /* @__PURE__ */ a3(Dot, { c: r3.color }),
            " ",
            r3.name
          ] }), on: m3.roles.includes(r3.id), off: !edit || !r3.below, set: (on2) => act(() => call2("setRoles", s3.id, pub, on2 ? [...m3.roles, r3.id] : m3.roles.filter((x3) => x3 !== r3.id))) }, r3.id)),
          !edit && !m3.roles.length && /* @__PURE__ */ a3("p", { class: "note", style: { padding: "8px 16px" }, children: "No roles." })
        ] })
      ] }),
      !m3.me && /* @__PURE__ */ a3("div", { class: "form", children: /* @__PURE__ */ a3("label", { children: [
        "Volume for you \xB7 ",
        Math.round(vol * 100),
        "%",
        /* @__PURE__ */ a3("input", { type: "range", min: "0", max: "200", step: "5", value: Math.round(vol * 100), onInput: (e3) => {
          const x3 = e3.target.value / 100;
          setVol(x3);
          voice2.volume(pub, x3);
        } })
      ] }) }),
      s3.can.mute && m3.below && !m3.me && /* @__PURE__ */ a3("div", { class: "group", children: /* @__PURE__ */ a3(Tog2, { t: "Mute for everyone", d: "In all voice channels of this server.", on: !!m3.hush, set: (on2) => act(() => call2("hush", s3.id, pub, on2)) }) }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        s3.can.remove && m3.below && !m3.me && /* @__PURE__ */ a3("button", { class: "btn red", onClick: () => setSure(true), children: "Remove from server" })
      ] })
    ] });
  }
  function RenameSheet({ v: v3, close: close2 }) {
    const s3 = v3.server, [name2, setName] = s2(s3.name), [err, setErr] = s2("");
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: "Server name" }),
      /* @__PURE__ */ a3("form", { class: "form", onSubmit: async (e3) => {
        e3.preventDefault();
        try {
          await call2("renameServer", s3.id, name2);
          say3("Saved");
          close2();
        } catch (er) {
          setErr(er.message);
        }
      }, children: [
        /* @__PURE__ */ a3("label", { children: [
          "Name",
          /* @__PURE__ */ a3("input", { value: name2, maxLength: 40, onInput: (e3) => setName(e3.target.value) })
        ] }),
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        /* @__PURE__ */ a3("button", { class: "btn pri", disabled: !name2.trim(), children: "Save" })
      ] })
    ] });
  }

  // android/ui/more.jsx
  var clock = (t3) => new Date(t3).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  var until = (t3) => (new Date(t3).toDateString() === (/* @__PURE__ */ new Date()).toDateString() ? "today at " : "tomorrow at ") + clock(t3);
  var day = (t3) => new Date(t3).toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
  var Bar = ({ part: part2 }) => /* @__PURE__ */ a3("div", { class: "prog", children: /* @__PURE__ */ a3("i", { style: { width: Math.round((part2 ?? 0) * 100) + "%" } }) });
  var Lead2 = ({ children }) => /* @__PURE__ */ a3("p", { style: { color: "var(--mu)", padding: "0 20px 12px" }, children });
  function Devices({ v: v3, go: go2, nav }) {
    const { list } = v3.devices, others3 = list.length > 1, [sure, setSure] = s2(null), [name2, setName] = s2(null);
    if (nav.dev === "add") return /* @__PURE__ */ a3(AddPc, { v: v3 });
    if (nav.dev === "use") return /* @__PURE__ */ a3(UsePc, { v: v3 });
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3(Lead2, { children: "Use Yapyard on your phone and your PCs as the same person. Servers, private chats, messages and what you have read stay the same on all of them." }),
      /* @__PURE__ */ a3("div", { class: "group", children: list.map((d3) => /* @__PURE__ */ a3("div", { class: "row", children: [
        /* @__PURE__ */ a3(Ic, { n: d3.me ? "earpiece" : "pc" }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: [
            d3.name,
            d3.me ? " (this phone)" : ""
          ] }),
          /* @__PURE__ */ a3("small", { children: d3.me ? others3 ? "Added on " + day(d3.at) : "Your account is only here" : (d3.online ? "Connected now" : "Not connected now") + " \xB7 added on " + day(d3.at) })
        ] }),
        d3.me ? /* @__PURE__ */ a3(IB, { n: "pen", label: "Rename this phone", onClick: () => setName(d3.name) }) : /* @__PURE__ */ a3(IB, { n: "trash", label: "Remove " + d3.name, onClick: () => setSure(d3) })
      ] }, d3.id)) }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("button", { class: "btn pri", onClick: tryIt(async () => {
          if (!v3.devices.code) await call2("addPc");
          go2({ dev: "add", had: list.length });
        }), children: v3.devices.code ? "Show the code for a PC" : "Add a PC" }),
        others3 ? /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure("me"), children: "Take my account off this phone" }) : /* @__PURE__ */ a3("button", { class: "btn", onClick: () => go2({ dev: "use" }), children: "Use my account from a PC" }),
        /* @__PURE__ */ a3("p", { class: "note", children: "Adding a PC shows a code here. Type it on the PC, and your account is there too. Both need to be on for a moment." })
      ] }),
      name2 !== null && /* @__PURE__ */ a3(Sheet, { close: () => setName(null), children: [
        /* @__PURE__ */ a3("h2", { children: "Name of this phone" }),
        /* @__PURE__ */ a3("form", { class: "form", onSubmit: async (e3) => {
          e3.preventDefault();
          try {
            await call2("namePc", name2);
            setName(null);
          } catch (er) {
            say3(er.message);
          }
        }, children: [
          /* @__PURE__ */ a3("label", { children: [
            "Name",
            /* @__PURE__ */ a3("input", { value: name2, maxLength: 40, onInput: (e3) => setName(e3.target.value) })
          ] }),
          /* @__PURE__ */ a3("button", { class: "btn pri", disabled: !name2.trim(), children: "Save" })
        ] })
      ] }),
      sure === "me" && /* @__PURE__ */ a3(Sheet, { close: () => setSure(null), children: [
        /* @__PURE__ */ a3("h2", { children: "Take your account off this phone?" }),
        /* @__PURE__ */ a3("p", { children: "Yapyard opens again without an account. Messages your PCs do not have yet are lost, so let them connect first." }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("button", { class: "btn red", onClick: tryIt(() => call2("leavePc")), children: "Take it off" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure(null), children: "Keep it" })
        ] })
      ] }),
      sure?.id && /* @__PURE__ */ a3(Sheet, { close: () => setSure(null), children: [
        /* @__PURE__ */ a3("h2", { children: [
          "Remove ",
          sure.name,
          "?"
        ] }),
        /* @__PURE__ */ a3("p", { children: sure.online ? "Your account and chats are deleted from it right away." : "Your account and chats are deleted from it when Yapyard opens there the next time and this phone is on too." }),
        /* @__PURE__ */ a3("p", { class: "note", style: { padding: "0 20px 8px" }, children: "This helps when you stop using a device. It is no protection when it was stolen: whoever keeps it offline still has your chats." }),
        /* @__PURE__ */ a3("div", { class: "form", children: [
          /* @__PURE__ */ a3("button", { class: "btn red", onClick: tryIt(async () => {
            await call2("removePc", sure.id);
            setSure(null);
          }), children: "Remove" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure(null), children: "Keep it" })
        ] })
      ] })
    ] });
  }
  function AddPc({ v: v3 }) {
    const { code, list } = v3.devices, had = _2(list.length).current, fresh = list.length > had && list.at(-1);
    if (fresh) return /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { children: [
        /* @__PURE__ */ a3("b", { children: fresh.name }),
        " has your account now. From here on both stay the same by themselves whenever they are on together."
      ] }),
      /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => window.yapBack(), children: "Done" })
    ] });
    if (code?.st === "copy") return /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { children: [
        "Copying your account to ",
        /* @__PURE__ */ a3("b", { children: code.name }),
        ". Keep Yapyard open on both."
      ] }),
      /* @__PURE__ */ a3(Bar, { part: code.part })
    ] });
    return /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("ol", { class: "steps", children: [
        /* @__PURE__ */ a3("li", { children: [
          "Open Yapyard on the PC. ",
          /* @__PURE__ */ a3("small", { children: "Get it at tidysweepsoftware.com/apps/yapyard" })
        ] }),
        /* @__PURE__ */ a3("li", { children: "Choose \u201CI use Yapyard on another PC\u201D, or on a PC that already has an account: Settings, My devices, Enter a code." }),
        /* @__PURE__ */ a3("li", { children: "Type this code:" })
      ] }),
      /* @__PURE__ */ a3("div", { class: "code", children: [
        /* @__PURE__ */ a3("code", { children: code?.x ?? "\xB7\xB7\xB7\xB7-\xB7\xB7\xB7\xB7-\xB7\xB7\xB7\xB7-\xB7\xB7\xB7\xB7" }),
        /* @__PURE__ */ a3("button", { class: "btn", disabled: !code, onClick: () => privateCopy(code.x).then(() => say3("Copied"), () => say3("Could not copy")), children: "Copy" })
      ] }),
      /* @__PURE__ */ a3("p", { class: "note", children: code ? `Works once, until ${until(code.until)}. Keep this phone on and Yapyard open until the PC is done.` : "The code has ended." }),
      /* @__PURE__ */ a3("p", { class: "warn", children: [
        /* @__PURE__ */ a3(Ic, { n: "lock", s: 16 }),
        " Give this code to nobody. Whoever types it in has your account."
      ] }),
      /* @__PURE__ */ a3("button", { class: "btn", onClick: tryIt(() => call2("addPc")), children: "New code" }),
      code && /* @__PURE__ */ a3("button", { class: "btn", onClick: () => {
        call2("stopAddPc").catch(() => {
        });
        window.yapBack();
      }, children: "Stop this code" })
    ] });
  }
  function Otp({ t: t3, cancel }) {
    const [c3, setC] = s2(""), wait = t3.st === "otp-wait";
    return /* @__PURE__ */ a3("form", { class: "form", onSubmit: tryIt(async (e3) => {
      e3.preventDefault();
      await call2("answerPc", c3);
      setC("");
    }), children: [
      /* @__PURE__ */ a3("p", { children: "Your account has 2FA on. Type the 6-digit code your authenticator app shows for Yapyard, or one of your backup codes." }),
      /* @__PURE__ */ a3("label", { children: [
        "Code",
        /* @__PURE__ */ a3("input", { value: c3, disabled: wait, autofocus: true, autocomplete: "one-time-code", autocapitalize: "characters", spellcheck: false, maxLength: 20, onInput: (e3) => setC(e3.target.value) })
      ] }),
      t3.left != null && !wait && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: [
        "That code does not fit. ",
        t3.left,
        " ",
        t3.left === 1 ? "try" : "tries",
        " left."
      ] }),
      /* @__PURE__ */ a3("button", { class: "btn pri", disabled: wait || c3.replace(/\s/g, "").length < 6, children: wait ? "Checking\u2026" : "Continue" }),
      /* @__PURE__ */ a3("button", { type: "button", class: "btn", onClick: cancel, children: "Cancel" })
    ] });
  }
  function UsePc({ v: v3 }) {
    const t3 = v3.devices.take, [code, setCode] = s2(""), [sure, setSure] = s2(false), mine4 = v3.servers.length + v3.dms.length > 0;
    const now8 = _2();
    now8.current = t3;
    y2(() => () => {
      const x3 = now8.current;
      if (x3 && x3.st !== "open" && !(x3.st === "done" && !x3.err)) call2("dropPc").catch(() => {
      });
    }, []);
    const put = (e3) => {
      const i3 = e3.target, x3 = i3.value.toUpperCase(), end3 = i3.selectionStart === x3.length, f4 = end3 ? x3.replace(/[^0-9A-Z]/g, "").slice(0, 16).replace(/(.{4})(?=.)/g, "$1-") : x3;
      if (end3) i3.value = f4;
      setCode(f4);
    };
    if (t3?.err) return /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: t3.err }),
      /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => {
        setCode("");
        call2("dropPc");
      }, children: "Enter another code" })
    ] });
    if (t3?.st === "otp" || t3?.st === "otp-wait") return /* @__PURE__ */ a3(Otp, { t: t3, cancel: () => {
      setCode("");
      call2("dropPc");
    } });
    if (t3) return /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { role: "status", children: t3.st === "look" ? "Looking for your PC. This can take up to a minute." : t3.st === "copy" ? "Copying your account. Keep Yapyard open on both." : "Everything is here. Yapyard opens again in a moment." }),
      /* @__PURE__ */ a3(Bar, { part: t3.st === "copy" ? t3.part : t3.st === "look" ? 0 : 1 }),
      t3.late && t3.st === "look" && /* @__PURE__ */ a3("p", { class: "note", children: "Not found yet. Is Yapyard open on the PC, and does it still show this code? Yapyard keeps looking." }),
      (t3.st === "look" || t3.st === "copy") && /* @__PURE__ */ a3("button", { class: "btn", onClick: () => {
        setCode("");
        call2("dropPc");
      }, children: "Cancel" })
    ] });
    return /* @__PURE__ */ a3("form", { class: "form", onSubmit: tryIt(async (e3) => {
      e3.preventDefault();
      if (mine4 && !sure) return say3("Tick the box first.");
      await call2("usePc", code, sure);
    }), children: [
      /* @__PURE__ */ a3("ol", { class: "steps", children: [
        /* @__PURE__ */ a3("li", { children: [
          "On your PC (or another phone), open ",
          /* @__PURE__ */ a3("b", { children: "Settings" }),
          ", then ",
          /* @__PURE__ */ a3("b", { children: "My devices" }),
          "."
        ] }),
        /* @__PURE__ */ a3("li", { children: [
          "Press ",
          /* @__PURE__ */ a3("b", { children: "Add a PC" }),
          ". It works for a phone too."
        ] }),
        /* @__PURE__ */ a3("li", { children: "Type the code here:" })
      ] }),
      /* @__PURE__ */ a3("label", { children: [
        "Code",
        /* @__PURE__ */ a3("input", { value: code, autocomplete: "off", spellcheck: false, autocapitalize: "characters", maxLength: 40, placeholder: "XXXX-XXXX-XXXX-XXXX", onInput: put })
      ] }),
      mine4 && /* @__PURE__ */ a3("label", { class: "row tog", style: { padding: 0 }, children: [
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("small", { children: "Replace the account on this phone. Its servers and chats are deleted for good." }) }),
        /* @__PURE__ */ a3("input", { type: "checkbox", role: "switch", checked: sure, onChange: (e3) => setSure(e3.target.checked) })
      ] }),
      /* @__PURE__ */ a3("button", { class: "btn pri", disabled: code.replace(/-/g, "").length < 16, children: "Continue" })
    ] });
  }
  function Sounds({ go: go2 }) {
    useTick(onBoard);
    const [sure, setSure] = s2(null);
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3(Lead2, { children: now5.own.length ? `${now5.own.length} of ${LIMIT.own} own sounds. They work in every server where your roles allow it.` : `None of your own yet. ${BASIC2.length} sounds are always there.` }),
      /* @__PURE__ */ a3("div", { class: "form", style: { paddingTop: 0 }, children: [
        /* @__PURE__ */ a3("label", { class: "row tog", style: { padding: 0 }, children: [
          /* @__PURE__ */ a3("div", { class: "t", children: [
            /* @__PURE__ */ a3("b", { style: { color: "var(--tx)" }, children: "Hear sounds from others" }),
            /* @__PURE__ */ a3("small", { children: "Off means you hear nobody\u2019s soundboard." })
          ] }),
          /* @__PURE__ */ a3("input", { type: "checkbox", role: "switch", checked: set2.others, onChange: (e3) => keep2({ others: e3.target.checked }) })
        ] }),
        /* @__PURE__ */ a3("label", { children: [
          "Volume for you \xB7 ",
          Math.round(set2.vol * 100),
          "%",
          /* @__PURE__ */ a3("input", { type: "range", min: "0", max: "100", step: "5", value: Math.round(set2.vol * 100), onInput: (e3) => keep2({ vol: e3.target.value / 100 }) })
        ] }),
        /* @__PURE__ */ a3("button", { class: "btn pri", disabled: now5.own.length >= LIMIT.own, onClick: () => go2({ settings: "New sound" }), children: "Add a sound" })
      ] }),
      now5.own.length > 0 && /* @__PURE__ */ a3("div", { class: "group", children: now5.own.map((x3) => /* @__PURE__ */ a3("div", { class: "row", children: [
        /* @__PURE__ */ a3("span", { style: { fontSize: "24px", width: "28px", textAlign: "center" }, children: x3.emoji }),
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: x3.name }) }),
        sure === x3.id ? /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("button", { class: "btn red", onClick: () => {
            setSure(null);
            drop(x3.id).catch((e3) => say3(e3.message));
          }, children: "Delete" }),
          /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setSure(null), children: "Keep" })
        ] }) : /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3(IB, { n: "speaker", label: "Listen to " + x3.name, onClick: () => preview(x3).catch((e3) => say3(e3.message)) }),
          /* @__PURE__ */ a3(IB, { n: "pen", label: "Change " + x3.name, onClick: () => go2({ settings: "Change sound", sound: x3.id }) }),
          /* @__PURE__ */ a3(IB, { n: "trash", label: "Delete " + x3.name, onClick: () => setSure(x3.id) })
        ] })
      ] }, x3.id)) })
    ] });
  }
  function SoundPage({ nav }) {
    useTick(onBoard);
    const change4 = nav.sound && now5.own.find((x3) => x3.id === nav.sound), [buf, setBuf] = s2(null), [from2, setFrom] = s2(0), [name2, setName] = s2(change4?.name ?? ""), [emoji, setEmoji] = s2(change4?.emoji ?? "\u{1F50A}"), [pick, setPick] = s2(false), [err, setErr] = s2(""), [busy2, setBusy] = s2(false), file = _2(), pic = _2();
    y2(() => () => stop("preview"), []);
    const long = buf && buf.duration > LIMIT.s + 0.05, most2 = buf ? Math.max(0, buf.duration - LIMIT.s) : 0, on2 = now5.on.has("preview");
    const [many2, setMany] = s2(null), [part2, setPart] = s2(""), [hears, setHears] = s2(0), set5 = (n4, o4) => setMany((l3) => l3.map((x3) => x3.n === n4 ? { ...x3, err: "", ...o4 } : x3)), without = (n4) => {
      if (hears === n4) stop("preview");
      setMany((l3) => l3.length > 1 ? l3.filter((x3) => x3.n !== n4) : null);
    };
    const takeAll = async (files) => {
      const l3 = [...files];
      if (l3.length < 2 && !many2) return take(l3[0]);
      if (!l3.length) return;
      setErr("");
      setBusy(true);
      stop("preview");
      const r3 = await readMany(l3, many2?.length ?? 0, (i3, n4) => setPart(`Reading ${i3} of ${n4}\u2026`));
      if (r3.list.length) {
        setBuf(null);
        setMany([...many2 ?? [], ...r3.list]);
      }
      setErr(r3.bad.join("\n"));
      setPart("");
      setBusy(false);
    };
    const saveAll = async () => {
      stop("preview");
      setBusy(true);
      const n4 = many2.length, left = await addMany(many2);
      setBusy(false);
      if (!left.length) return window.yapBack();
      setMany(left);
      throw new Error(`${n4 - left.length} of ${n4} added. The others are still in the list with the reason.`);
    };
    const take = async (f4) => {
      if (!f4) return;
      setErr("");
      setBusy(true);
      stop("preview");
      try {
        const b = await read2(f4);
        setBuf(b);
        setFrom(0);
        if (!name2) setName(nameOf(f4));
      } catch (e3) {
        setErr(e3.message);
      }
      setBusy(false);
    };
    y2(() => {
      const c3 = pic.current;
      if (!c3 || !buf) return;
      const g3 = c3.getContext("2d"), d3 = buf.getChannelData(0), n4 = 80, a4 = from2 / buf.duration, z3 = (from2 + LIMIT.s) / buf.duration, step2 = Math.max(1, Math.floor(d3.length / n4));
      let top = 0;
      const l3 = Array.from({ length: n4 }, (_3, i3) => {
        let m3 = 0;
        for (let k2 = i3 * step2; k2 < (i3 + 1) * step2 && k2 < d3.length; k2 += Math.max(1, step2 >> 9)) m3 = Math.max(m3, Math.abs(d3[k2]));
        top = Math.max(top, m3);
        return m3;
      });
      g3.clearRect(0, 0, c3.width, c3.height);
      l3.forEach((m3, i3) => {
        const h3 = Math.max(4, m3 / (top || 1) * c3.height), x3 = i3 / n4;
        g3.fillStyle = x3 >= a4 - 4e-3 && x3 < z3 ? "#86b0ff" : "#4a4d57";
        g3.fillRect(x3 * c3.width, (c3.height - h3) / 2, c3.width / n4 * 0.6, h3);
      });
    }, [buf, from2]);
    const save = tryIt(async (e3) => {
      e3.preventDefault();
      setErr("");
      try {
        if (many2) return await saveAll();
        if (change4) await change2(change4.id, { name: name2, emoji });
        else {
          if (!buf) throw new Error("Choose a sound file first.");
          await add(cut(buf, from2), name2, emoji);
        }
        window.yapBack();
      } catch (er) {
        setErr(er.message);
      }
    });
    return /* @__PURE__ */ a3("form", { class: "form", onSubmit: save, children: [
      !change4 && /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("input", { ref: file, type: "file", hidden: true, multiple: true, accept: "audio/*,video/mp4,video/webm,.mp3,.wav,.ogg,.opus,.m4a,.flac", onChange: (e3) => {
          takeAll(e3.target.files);
          e3.target.value = "";
        } }),
        many2 ? /* @__PURE__ */ a3($, { children: [
          many2.map((x3) => /* @__PURE__ */ a3("div", { class: "many", children: [
            /* @__PURE__ */ a3("button", { type: "button", class: "btn", "aria-label": "Emoji for " + x3.name, onClick: () => setPick(x3.n), children: x3.emoji }),
            /* @__PURE__ */ a3("input", { value: x3.name, maxLength: LIMIT.name, "aria-label": "Name", onInput: (e3) => set5(x3.n, { name: e3.target.value }) }),
            /* @__PURE__ */ a3(IB, { n: on2 && hears === x3.n ? "x" : "speaker", label: (on2 && hears === x3.n ? "Stop " : "Listen to ") + x3.name, onClick: () => {
              if (on2 && hears === x3.n) return stop("preview");
              setHears(x3.n);
              preview({ id: "new", name: x3.name, emoji: x3.emoji }, x3.buf);
            } }),
            /* @__PURE__ */ a3(IB, { n: "trash", label: "Leave out " + x3.name, onClick: () => without(x3.n) }),
            /* @__PURE__ */ a3("small", { children: x3.all > LIMIT.s + 0.05 ? /* @__PURE__ */ a3($, { children: [
              "Uses 10 seconds, from ",
              Math.floor(x3.from / 60),
              ":",
              String(Math.floor(x3.from % 60)).padStart(2, "0"),
              /* @__PURE__ */ a3("input", { type: "range", min: "0", max: x3.all - LIMIT.s, step: "0.1", value: x3.from, disabled: busy2, "aria-label": "Where " + x3.name + " starts", onInput: (e3) => set5(x3.n, { from: +e3.target.value }), onChange: async (e3) => {
                stop("preview");
                setBusy(true);
                try {
                  const y3 = await from(x3, +e3.target.value);
                  set5(x3.n, { from: y3.from, buf: y3.buf });
                } catch (er) {
                  setErr(er.message);
                }
                setBusy(false);
              } })
            ] }) : `${x3.all.toFixed(1)} seconds` }),
            x3.err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: x3.err })
          ] }, x3.n)),
          /* @__PURE__ */ a3("button", { type: "button", class: "btn", disabled: busy2, onClick: () => file.current.click(), children: part2 || "Add more files" })
        ] }) : buf ? /* @__PURE__ */ a3("div", { class: "cutb", children: [
          /* @__PURE__ */ a3("canvas", { ref: pic, width: "640", height: "96" }),
          long && /* @__PURE__ */ a3("input", { type: "range", min: "0", max: most2, step: "0.1", value: from2, "aria-label": "Where the sound starts", onInput: (e3) => {
            stop("preview");
            setFrom(+e3.target.value);
          } }),
          /* @__PURE__ */ a3("small", { children: long ? `Uses 10 seconds, from ${Math.floor(from2 / 60)}:${String(Math.floor(from2 % 60)).padStart(2, "0")}` : `${buf.duration.toFixed(1)} seconds` }),
          /* @__PURE__ */ a3("div", { style: { display: "flex", gap: "8px" }, children: [
            /* @__PURE__ */ a3("button", { type: "button", class: "btn", style: { flex: 1 }, onClick: () => on2 ? stop("preview") : preview({ id: "new", name: name2, emoji }, cut(buf, from2)), children: on2 ? "Stop" : "Listen" }),
            /* @__PURE__ */ a3("button", { type: "button", class: "btn", style: { flex: 1 }, onClick: () => file.current.click(), children: "Other file" })
          ] })
        ] }) : /* @__PURE__ */ a3("button", { type: "button", class: "btn", style: { height: "88px", flexDirection: "column" }, disabled: busy2, onClick: () => file.current.click(), children: [
          /* @__PURE__ */ a3("b", { children: busy2 ? part2 || "Reading the file\u2026" : "Choose sound files" }),
          /* @__PURE__ */ a3("small", { style: { color: "var(--mu)" }, children: "One or several. Up to 10 seconds of each are used." })
        ] })
      ] }),
      !many2 && /* @__PURE__ */ a3("div", { style: { display: "flex", gap: "12px", alignItems: "flex-end" }, children: [
        /* @__PURE__ */ a3("label", { children: [
          "Emoji",
          /* @__PURE__ */ a3("button", { type: "button", class: "btn", style: { fontSize: "26px", width: "64px" }, "aria-label": "Choose an emoji", onClick: () => setPick(true), children: emoji })
        ] }),
        /* @__PURE__ */ a3("label", { style: { flex: 1 }, children: [
          "Name",
          /* @__PURE__ */ a3("input", { value: name2, maxLength: LIMIT.name, placeholder: "Our victory song", onInput: (e3) => setName(e3.target.value) })
        ] })
      ] }),
      err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", style: { whiteSpace: "pre-line" }, children: err }),
      /* @__PURE__ */ a3("button", { class: "btn pri", disabled: many2 ? busy2 || many2.some((x3) => !x3.name.trim()) : !name2.trim() || !change4 && !buf, children: change4 ? "Save" : many2?.length > 1 ? `Add ${many2.length} sounds` : "Add sound" }),
      !change4 && /* @__PURE__ */ a3("p", { class: "note", children: "Only add sounds you may use. People in the call get a copy when you play it." }),
      pick && /* @__PURE__ */ a3(Emoji, { title: "Emoji for the sound", close: () => setPick(false), pick: (e3) => {
        if (many2) set5(pick, { emoji: e3 });
        else setEmoji(e3);
        setPick(false);
      } })
    ] });
  }
  var plug3 = () => window.Capacitor?.Plugins?.Call;
  function Battery() {
    const [b, setB] = s2(null), look3 = () => plug3()?.battery().then(setB, () => setB({ free: false, maker: "" }));
    y2(() => {
      look3();
      addEventListener("focus", look3);
      document.addEventListener("visibilitychange", look3);
      return () => {
        removeEventListener("focus", look3);
        document.removeEventListener("visibilitychange", look3);
      };
    }, []);
    const samsung = /samsung/i.test(b?.maker ?? "");
    let told2 = null;
    try {
      told2 = IOS ? JSON.parse(localStorage.callReport ?? "null") : null;
    } catch {
    }
    if (IOS) return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3(Lead2, { children: "A call keeps running when you leave Yapyard or lock the iPhone. An orange dot at the top shows that the microphone is on." }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("p", { class: "note", children: "Yapyard does not run in the background without a call. New messages arrive when you open it." }),
        told2 && /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("p", { children: [
            /* @__PURE__ */ a3("b", { children: "Your last call in the background" }),
            /* @__PURE__ */ a3("br", {}),
            /* @__PURE__ */ a3("small", { children: new Date(told2.at).toLocaleString() })
          ] }),
          told2.lines.map((l3) => /* @__PURE__ */ a3("p", { children: l3 }, l3)),
          /* @__PURE__ */ a3("p", { class: "note", children: "Only this iPhone keeps this. If a call stopped, a screenshot of it helps to find out why." })
        ] })
      ] })
    ] });
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3(Lead2, { children: "A call keeps running when you leave Yapyard: you see it in the notifications. Some phones still put apps to sleep to save battery. Then a call can stop after a while with the screen off." }),
      /* @__PURE__ */ a3("div", { class: "group", children: /* @__PURE__ */ a3("div", { class: "row", children: [
        /* @__PURE__ */ a3(Ic, { n: "battery" }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: !b ? "Looking\u2026" : b.free ? "Yapyard may run in the background" : "Android may hold Yapyard back" }),
          /* @__PURE__ */ a3("small", { children: b?.free ? "Nothing to do." : "Calls usually keep running anyway. If one stops with the screen off, change it below." })
        ] })
      ] }) }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        !b?.free && /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => plug3()?.batterySettings().catch((e3) => say3(e3.message)), children: "Open Android\u2019s battery settings" }),
          /* @__PURE__ */ a3("ol", { class: "steps", children: [
            /* @__PURE__ */ a3("li", { children: [
              "Switch the list to ",
              /* @__PURE__ */ a3("b", { children: "All apps" }),
              "."
            ] }),
            /* @__PURE__ */ a3("li", { children: [
              "Find ",
              /* @__PURE__ */ a3("b", { children: "Yapyard" }),
              "."
            ] }),
            /* @__PURE__ */ a3("li", { children: [
              "Choose ",
              /* @__PURE__ */ a3("b", { children: "Don\u2019t optimize" }),
              " (or ",
              /* @__PURE__ */ a3("b", { children: "Unrestricted" }),
              ")."
            ] })
          ] })
        ] }),
        samsung && /* @__PURE__ */ a3($, { children: /* @__PURE__ */ a3("p", { class: "note", children: "On Samsung phones also check: Settings, Battery, Background usage limits. Yapyard should not be in \u201CSleeping apps\u201D or \u201CDeep sleeping apps\u201D. You can add it to \u201CNever sleeping apps\u201D." }) }),
        /* @__PURE__ */ a3("p", { class: "note", children: "Yapyard does not run in the background without a call. New messages arrive when you open it." })
      ] })
    ] });
  }

  // android/ui/update.jsx
  var APK = "https://github.com/tidysweepsoftware-lgtm/yapyard/releases/latest/download/Yapyard-Android.apk";
  var plug4 = () => window.Capacitor?.Plugins?.Call;
  function useUpdate() {
    const [up, setUp] = s2(null);
    y2(() => {
      let me4;
      const look3 = async () => {
        try {
          me4 ??= await plug4()?.version();
          if (me4?.id !== "com.tidysweepsoftware.yapyard") return;
          const j2 = await call2("androidUpdate");
          if (j2 && j2.code > Number(me4.code)) setUp({ name: j2.name, url: APK });
        } catch {
        }
      };
      look3();
      const t3 = setInterval(look3, 6 * 36e5);
      return () => clearInterval(t3);
    }, []);
    return up;
  }
  function Update() {
    const up = useUpdate(), [shut2, setShut] = s2(localStorage.updateShut ?? "");
    if (!up || shut2 === up.name) return null;
    const close2 = () => {
      localStorage.updateShut = up.name;
      setShut(up.name);
    };
    return /* @__PURE__ */ a3("div", { class: "update", role: "status", children: [
      /* @__PURE__ */ a3("div", { class: "t", children: [
        /* @__PURE__ */ a3("b", { children: [
          "Yapyard ",
          up.name,
          " is ready"
        ] }),
        /* @__PURE__ */ a3("small", { children: "It installs over this one and keeps your chats." })
      ] }),
      /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => plug4()?.openWeb({ url: up.url }), children: "Update" }),
      /* @__PURE__ */ a3(IB, { n: "x", label: "Not now", onClick: close2 })
    ] });
  }
  function CheckUpdate() {
    const [st, setSt] = s2(null);
    if (IOS) return null;
    const look3 = async () => {
      setSt({ t: "Looking for a new version\u2026" });
      try {
        const me4 = await plug4()?.version();
        if (me4?.id !== "com.tidysweepsoftware.yapyard") return setSt({ t: "This test app is not updated." });
        const j2 = await call2("androidUpdate");
        if (!j2) return setSt({ t: "GitHub could not be reached. Try again later." });
        setSt(j2.code > Number(me4.code) ? { t: `Yapyard ${j2.name} is ready. It installs over this one and keeps your chats.`, up: true } : { t: `You have the newest version (${me4.name}).` });
      } catch {
        setSt({ t: "GitHub could not be reached. Try again later." });
      }
    };
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("button", { class: "btn", onClick: look3, children: "Check for updates" }),
      st && /* @__PURE__ */ a3("p", { class: "note", role: "status", children: st.t }),
      st?.up && /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => plug4()?.openWeb({ url: APK }), children: "Update" })
    ] });
  }

  // android/ui/app.jsx
  var { voice: voice3 } = calls_exports;
  var { video } = streams_exports;
  var PAGE = "https://tidysweepsoftware.com/apps/yapyard";
  var many = (n4) => n4 > 99 ? "99+" : String(n4);
  var soon2 = null;
  var when = (t3) => {
    if (!t3) return "";
    const d3 = Date.now() - t3;
    return d3 < 6e4 ? "now" : d3 < 36e5 ? Math.floor(d3 / 6e4) + "m" : d3 < 864e5 ? Math.floor(d3 / 36e5) + "h" : d3 < 7 * 864e5 ? Math.floor(d3 / 864e5) + "d" : new Date(t3).toLocaleDateString([], { day: "numeric", month: "short" });
  };
  var size2 = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + " GB" : b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";
  function halves() {
    const real = window.viewport?.segments;
    if (!real || real.length !== 2) return null;
    return real.map((r3) => ({ x: r3.x, y: r3.y, w: r3.width, h: r3.height }));
  }
  function shape2() {
    const W = innerWidth, H2 = innerHeight, two = halves();
    if (two) return two[0].w < W - 1 ? { kind: "book", two } : { kind: "table", two };
    if (H2 < 480 && W > H2) return { kind: "short" };
    return { kind: W < 600 ? "compact" : W < 840 ? "medium" : "expanded" };
  }
  var kind = (t3 = "") => t3.split("/")[0];
  function Pic({ srv, m: m3, f: f4, zoom }) {
    const src = useBlob(`${srv}/${m3.id}/${f4.i}/${f4.st}`, () => f4.st === "here" ? call2("fileBytes", "m", srv, m3.id, f4.i) : Promise.resolve(null));
    const ratio = f4.w && f4.l ? `${f4.w}/${f4.l}` : "4/3";
    if (f4.st === "here" && src) return /* @__PURE__ */ a3("button", { class: "pic", style: { aspectRatio: ratio }, "aria-label": `Open ${f4.n}`, onClick: () => zoom(src), children: /* @__PURE__ */ a3("img", { src, alt: f4.n }) });
    return /* @__PURE__ */ a3("div", { class: "pic wait", style: { aspectRatio: ratio }, children: f4.st === "none" ? /* @__PURE__ */ a3("button", { class: "btn", onClick: tryIt(() => call2("getFile", srv, m3.id, f4.i, false)), children: [
      "Show picture \xB7 ",
      size2(f4.s)
    ] }) : f4.st === "here" ? "Opening\u2026" : `Loading ${Math.round(f4.part * 100)}%` });
  }
  function FileRow({ srv, m: m3, f: f4 }) {
    const src = useBlob(f4.st === "here" ? `${srv}/${m3.id}/${f4.i}/f` : "", () => call2("fileBytes", "m", srv, m3.id, f4.i));
    const open6 = () => {
      if (!allowAttachment(f4)) return;
      if (src) tryIt(() => saveFile(src, f4.n))();
      else if (f4.st === "none") tryIt(() => call2("getFile", srv, m3.id, f4.i, false))();
    };
    if (!f4.warning && f4.st === "here" && src && kind(f4.t) === "video") return /* @__PURE__ */ a3("video", { class: "pic", style: { aspectRatio: f4.w && f4.l ? `${f4.w}/${f4.l}` : "16/9" }, src, controls: true, preload: "metadata" });
    if (!f4.warning && f4.st === "here" && src && kind(f4.t) === "audio") return /* @__PURE__ */ a3("audio", { src, controls: true, preload: "metadata", style: { marginTop: "6px", width: "100%" } });
    return /* @__PURE__ */ a3("button", { class: "frow", onClick: open6, children: [
      /* @__PURE__ */ a3(Ic, { n: "file" }),
      /* @__PURE__ */ a3("div", { class: "t", children: [
        /* @__PURE__ */ a3("b", { children: f4.n }),
        f4.warning && /* @__PURE__ */ a3("small", { class: "warn", children: warningText(f4.warning) }),
        /* @__PURE__ */ a3("small", { children: [
          size2(f4.s),
          f4.st === "get" || f4.st === "queue" || f4.st === "wait" ? ` \xB7 loading ${Math.round(f4.part * 100)}%` : f4.st === "none" ? " \xB7 tap to load" : "",
          f4.err ? " \xB7 " + f4.err : ""
        ] })
      ] })
    ] });
  }
  function OnlineGif({ f: f4, show }) {
    const [on2, setOn] = s2(false), [bad, setBad] = s2(false), ratio = f4.w && f4.l ? `${f4.w}/${f4.l}` : "1/1";
    if (bad) return /* @__PURE__ */ a3("div", { class: "pic wait", style: { aspectRatio: ratio }, children: "This GIF is no longer online." });
    return show || on2 ? /* @__PURE__ */ a3("div", { class: "pic", style: { aspectRatio: ratio }, children: /* @__PURE__ */ a3("img", { src: f4.g, alt: f4.n || "GIF", onError: () => setBad(true) }) }) : /* @__PURE__ */ a3("div", { class: "pic wait", style: { aspectRatio: ratio, flexDirection: "column", gap: "6px" }, children: [
      /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setOn(true), children: "Show GIF from KLIPY" }),
      /* @__PURE__ */ a3("small", { children: "KLIPY sees your IP address" })
    ] });
  }
  function Attached({ srv, m: m3, zoom, online }) {
    return m3.f.map((f4) => f4.u ? /* @__PURE__ */ a3("a", { class: "lcard", href: f4.u, target: "_blank", rel: "noreferrer", children: [
      /* @__PURE__ */ a3("b", { children: f4.n || f4.u }),
      f4.c && /* @__PURE__ */ a3("small", { children: f4.c })
    ] }, f4.i) : f4.g ? /* @__PURE__ */ a3(OnlineGif, { f: f4, show: online }, f4.i) : !f4.warning && kind(f4.t) === "image" && f4.w ? /* @__PURE__ */ a3(Pic, { srv, m: m3, f: f4, zoom }, f4.i) : /* @__PURE__ */ a3(FileRow, { srv, m: m3, f: f4 }, f4.i));
  }
  function Rail({ v: v3, nav, go: go2 }) {
    const n4 = v3.dms.reduce((s3, d3) => s3 + d3.unread, 0);
    return /* @__PURE__ */ a3("nav", { class: "rail top", "aria-label": "Servers", children: [
      /* @__PURE__ */ a3("button", { class: `srv home ${!nav.srv || v3.server?.dm ? "on" : ""}`, "aria-label": "Private messages" + (n4 ? `, ${n4} unread` : ""), onClick: () => go2({ srv: null, members: false }), children: [
        /* @__PURE__ */ a3(Ic, { n: "chat", s: 24 }),
        n4 > 0 && /* @__PURE__ */ a3("span", { class: "mark", children: many(n4) })
      ] }),
      /* @__PURE__ */ a3("hr", {}),
      v3.servers.map((s3) => /* @__PURE__ */ a3("button", { class: `srv ${nav.srv === s3.id ? "on" : ""} ${s3.pending ? "pend" : ""}`, "aria-label": s3.name + (s3.unread ? `, ${s3.unread} unread` : ""), onClick: () => go2({ srv: s3.id, members: false }), children: [
        /* @__PURE__ */ a3(SrvIcon, { x: s3, s: 48 }),
        s3.unread > 0 && /* @__PURE__ */ a3("span", { class: "mark", children: many(s3.unread) }),
        v3.voice?.srv === s3.id && /* @__PURE__ */ a3("span", { class: "live", children: /* @__PURE__ */ a3(Ic, { n: "voice", s: 12 }) })
      ] }, s3.id)),
      /* @__PURE__ */ a3("button", { class: "srv add", "aria-label": "Add a server", onClick: () => go2({ sheet: "add" }), children: /* @__PURE__ */ a3(Ic, { n: "plus", s: 24 }) })
    ] });
  }
  var WHAT = { dnd: "No notifications and no message sound on your PCs. Unread numbers still count.", off: "Writing a message or joining a call shows that you are there." };
  function Me({ v: v3, go: go2 }) {
    const now8 = useSound(), { m: m3, d: d3 } = voice3.set, r3 = v3.voice;
    return /* @__PURE__ */ a3($, { children: [
      r3 && /* @__PURE__ */ a3("div", { class: "callbar", children: [
        /* @__PURE__ */ a3("button", { class: "t", onClick: () => go2({ srv: r3.srv, call: true }), children: [
          /* @__PURE__ */ a3("b", { children: [
            /* @__PURE__ */ a3(Ic, { n: "voice", s: 14 }),
            " ",
            now8.problem ? "Listening only" : "Voice connected"
          ] }),
          /* @__PURE__ */ a3("small", { children: [
            r3.name,
            " \xB7 ",
            r3.server
          ] })
        ] }),
        /* @__PURE__ */ a3(IB, { n: m3 || d3 ? "micoff" : "mic", label: m3 || d3 ? "Unmute" : "Mute", onClick: voice3.mute }),
        /* @__PURE__ */ a3(IB, { cls: "leave", n: "leave", label: "Leave the call", onClick: () => voice3.leave().catch(() => {
        }) })
      ] }),
      /* @__PURE__ */ a3("div", { class: "me", children: [
        /* @__PURE__ */ a3(Face, { p: v3.me, s: 40, dot: v3.online !== false && !v3.me.hide }),
        /* @__PURE__ */ a3("button", { class: "t", "aria-label": "Your profile and status", onClick: () => go2({ settings: "Profile" }), children: [
          /* @__PURE__ */ a3("b", { children: v3.me.name }),
          /* @__PURE__ */ a3("small", { children: v3.online === false ? "Offline" : mine(v3.me) })
        ] }),
        /* @__PURE__ */ a3(IB, { n: m3 || d3 ? "micoff" : "mic", label: m3 || d3 ? "Unmute" : "Mute", onClick: voice3.mute }),
        /* @__PURE__ */ a3(IB, { cls: "deaf", n: d3 ? "headoff" : "head", label: d3 ? "Hear again" : "Deafen", onClick: voice3.deafen }),
        /* @__PURE__ */ a3(IB, { n: "gear", label: "Settings", onClick: () => go2({ settings: "main" }) })
      ] })
    ] });
  }
  var friendsNote = (p3) => {
    if (!p3) return "";
    const f4 = p3.people.filter((x3) => x3.me && x3.them).length, r3 = p3.people.filter((x3) => x3.them && !x3.me).length + p3.asks.length;
    return r3 ? `${r3} waiting for you` : f4 ? `${f4} friend${f4 > 1 ? "s" : ""}` : "Add friends to connect directly";
  };
  function Home({ v: v3, nav, go: go2 }) {
    const [q, setQ] = s2(""), l3 = v3.dms.filter((d3) => d3.name.toLowerCase().includes(q.trim().toLowerCase())), pv = v3.privacy, wait = pv ? pv.people.filter((x3) => x3.them && !x3.me).length + pv.asks.length : 0;
    return /* @__PURE__ */ a3("div", { class: "list top", children: [
      /* @__PURE__ */ a3("div", { class: "lhead", children: /* @__PURE__ */ a3("h1", { children: "Messages" }) }),
      /* @__PURE__ */ a3("div", { class: "tools", children: [
        /* @__PURE__ */ a3("label", { class: "field", children: [
          /* @__PURE__ */ a3(Ic, { n: "search", s: 20 }),
          /* @__PURE__ */ a3("input", { placeholder: "Search", value: q, onInput: (e3) => setQ(e3.target.value), style: { flex: 1, minWidth: 0, outline: "none" } })
        ] }),
        /* @__PURE__ */ a3("button", { class: "pill", onClick: () => go2({ sheet: "write" }), children: [
          /* @__PURE__ */ a3(Ic, { n: "plus", s: 20 }),
          " New"
        ] })
      ] }),
      /* @__PURE__ */ a3("div", { class: "scroll", children: [
        !q.trim() && /* @__PURE__ */ a3("button", { class: "row fr", onClick: () => go2({ settings: "Friends" }), children: [
          /* @__PURE__ */ a3("span", { class: "fic", children: /* @__PURE__ */ a3(Ic, { n: "people", s: 24 }) }),
          /* @__PURE__ */ a3("div", { class: "t", children: [
            /* @__PURE__ */ a3("b", { children: "Friends" }),
            /* @__PURE__ */ a3("small", { children: friendsNote(v3.privacy) })
          ] }),
          wait > 0 && /* @__PURE__ */ a3("span", { class: "tag", style: { background: "var(--red)" }, children: many(wait) })
        ] }),
        l3.map((d3) => /* @__PURE__ */ a3("button", { class: `row ${d3.unread ? "unread" : ""} ${nav.srv === d3.id ? "on" : ""}`, onClick: () => go2({ srv: d3.id, open: true }), children: [
          /* @__PURE__ */ a3(Face, { p: d3, s: 44, dot: d3.online }),
          /* @__PURE__ */ a3("div", { class: "t", children: [
            /* @__PURE__ */ a3("b", { children: d3.name }),
            /* @__PURE__ */ a3("small", { children: d3.last || line(d3) })
          ] }),
          /* @__PURE__ */ a3("span", { class: "when", children: when(d3.ts) })
        ] }, d3.id)),
        !v3.dms.length && /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: [
          /* @__PURE__ */ a3(Ic, { n: "chat", s: 40 }),
          /* @__PURE__ */ a3("b", { children: "No private chats yet" }),
          "Only you and the other person can read them. Write to anyone you share a server with."
        ] }) })
      ] }),
      /* @__PURE__ */ a3(Me, { v: v3, go: go2 })
    ] });
  }
  function Pending({ s: s3, go: go2 }) {
    const [w2, setW] = s2(0);
    y2(() => {
      const f4 = () => setW(walled(s3.id)), t3 = setInterval(f4, 2e3);
      f4();
      return () => clearInterval(t3);
    }, [s3.id]);
    const stop3 = tryIt(async () => {
      await call2("leave", s3.id);
      go2({ srv: null }, true);
    });
    if (s3.problem) return /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: [
      /* @__PURE__ */ a3("b", { children: s3.problem === "old" ? "This invite link has expired" : "This invite link does not work" }),
      "Ask your friend for a new link.",
      /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => go2({ sheet: "add" }), children: "Use another link" }),
      /* @__PURE__ */ a3("button", { class: "btn", onClick: stop3, children: "Stop joining" })
    ] }) });
    if (s3.asking) return /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: [
      /* @__PURE__ */ a3("b", { children: "Waiting for a yes" }),
      "Yapyard asked the person who invited you to let you in. Their Yapyard has to be open, and they have to say yes. Until then, you are not connected to anyone in the server.",
      /* @__PURE__ */ a3("button", { class: "btn", onClick: stop3, children: "Stop joining" })
    ] }) });
    return /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: [
      /* @__PURE__ */ a3("b", { children: w2 ? "Your friend is online, but this phone could not connect yet" : "Joining\u2026" }),
      w2 ? "Yapyard keeps trying. Some networks block direct connections: try Wi-Fi instead of mobile data, or the other way round." : "Somebody from the server must have Yapyard open to let you in. You can leave this running.",
      /* @__PURE__ */ a3("button", { class: "btn", onClick: stop3, children: "Stop joining" })
    ] }) });
  }
  function Server({ v: v3, nav, go: go2 }) {
    const s3 = v3.server, now8 = useSound();
    if (!s3) return /* @__PURE__ */ a3("div", { class: "list top", children: [
      /* @__PURE__ */ a3("div", { class: "load", children: "Opening\u2026" }),
      /* @__PURE__ */ a3(Me, { v: v3, go: go2 })
    ] });
    const text2 = s3.channels.filter((c3) => c3.kind === "text"), talk2 = s3.channels.filter((c3) => c3.kind === "voice");
    const hold = (c3) => {
      if (!s3.can.channels) return {};
      return { onTouchStart: () => {
        press.stop();
        press.t = setTimeout(() => {
          press.t = 0;
          press.fired = true;
          navigator.vibrate?.(10);
          go2({ manage: "ch:" + c3.id });
        }, 500);
        press.fired = false;
      }, onTouchEnd: (e3) => {
        if (press.fired) e3.preventDefault();
        press.stop();
      }, onTouchMove: press.stop, onTouchCancel: press.stop, onContextMenu: (e3) => e3.preventDefault() };
    };
    const join3 = tryIt(async (c3) => {
      if (v3.voice?.ch !== c3.id) {
        if (!c3.join) return say3("You may not join this channel.");
        await call2("joinVoice", s3.id, c3.id, { m: voice3.set.m, d: voice3.set.d });
      }
      go2({ call: true });
    });
    const watchFrom = (c3, p3) => {
      if (v3.voice?.ch === c3.id) {
        video.watch(p3.pub);
        go2({ call: true, watch: p3.pub });
        return;
      }
      soon2 = { pub: p3.pub, until: Date.now() + 15e3 };
      join3(c3);
    };
    return /* @__PURE__ */ a3("div", { class: "list top", children: [
      /* @__PURE__ */ a3("div", { class: "lhead", children: /* @__PURE__ */ a3("h1", { role: "button", tabIndex: 0, "aria-label": s3.name + ", server menu", onClick: () => go2({ sheet: "server" }), children: [
        s3.name,
        " ",
        /* @__PURE__ */ a3(Ic, { n: "right", s: 18 })
      ] }) }),
      s3.pending ? /* @__PURE__ */ a3(Pending, { s: s3, go: go2 }) : /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3("div", { class: "tools", children: s3.can.invite && /* @__PURE__ */ a3("button", { class: "pill", style: { flex: 1, justifyContent: "center" }, onClick: () => go2({ sheet: "invite" }), children: [
          /* @__PURE__ */ a3(Ic, { n: "invite", s: 20 }),
          " Invite"
        ] }) }),
        /* @__PURE__ */ a3("div", { class: "scroll", children: [
          /* @__PURE__ */ a3("div", { class: "sect", children: "Text channels" }),
          text2.map((c3) => /* @__PURE__ */ a3("button", { class: `row ch ${c3.unread ? "unread" : ""} ${s3.channel?.id === c3.id && nav.open ? "on" : ""}`, onClick: () => go2({ ch: c3.id, open: true, call: false }), ...hold(c3), children: [
            /* @__PURE__ */ a3(Ic, { n: "hash" }),
            /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: c3.name }) }),
            c3.unread > 0 && /* @__PURE__ */ a3("span", { class: "tag", style: { background: c3.pings ? "var(--red)" : "var(--b3)" }, children: many(c3.unread) })
          ] }, c3.id)),
          talk2.length > 0 && /* @__PURE__ */ a3("div", { class: "sect", children: "Voice channels" }),
          talk2.map((c3) => /* @__PURE__ */ a3("div", { children: [
            /* @__PURE__ */ a3("button", { class: `row ch ${v3.voice?.ch === c3.id ? "on" : ""}`, onClick: () => join3(c3), ...hold(c3), children: [
              /* @__PURE__ */ a3(Ic, { n: "voice" }),
              /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: c3.name }) }),
              c3.people?.length > 0 && /* @__PURE__ */ a3("small", { children: c3.people.length })
            ] }),
            c3.people?.length > 0 && /* @__PURE__ */ a3("div", { class: "inv", children: c3.people.map((p3) => /* @__PURE__ */ a3("div", { class: `p ${now8.talking.has(p3.pub) ? "talk" : ""}`, children: [
              /* @__PURE__ */ a3(Avatar, { id: p3.pub, color: p3.color, s: 26 }),
              p3.name,
              p3.s && !p3.me && /* @__PURE__ */ a3("button", { class: "tag live", "aria-label": `Watch ${p3.name}'s screen`, onClick: () => watchFrom(c3, p3), children: "LIVE" }),
              p3.s && p3.me && /* @__PURE__ */ a3("span", { class: "tag", children: "LIVE" }),
              (p3.m || p3.d) && /* @__PURE__ */ a3(Ic, { n: "micoff", s: 14 })
            ] }, p3.pub)) })
          ] }, c3.id))
        ] })
      ] }),
      /* @__PURE__ */ a3(Me, { v: v3, go: go2 })
    ] });
  }
  var NavPane = ({ v: v3, nav, go: go2 }) => /* @__PURE__ */ a3("section", { class: "pane nav", children: [
    /* @__PURE__ */ a3(Asks, { v: v3, go: go2 }),
    /* @__PURE__ */ a3("div", { class: "navbody", children: [
      /* @__PURE__ */ a3(Rail, { v: v3, nav, go: go2 }),
      !nav.srv || v3.server?.dm ? /* @__PURE__ */ a3(Home, { v: v3, nav, go: go2 }) : /* @__PURE__ */ a3(Server, { v: v3, nav, go: go2 })
    ] })
  ] });
  var QUICK = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F62E}", "\u{1F622}", "\u{1F525}"];
  var popped = 0;
  var press = { t: 0, fired: false, stop: () => {
    clearTimeout(press.t);
    press.t = 0;
  } };
  var gifOf = (m3) => m3.f.find((f4) => !f4.u && (f4.g || f4.st === "here" && (f4.t === "image/gif" || f4.t === "image/webp")));
  function MsgSheet({ v: v3, m: m3, go: go2, close: close2 }) {
    const s3 = v3.server, own = m3.by === v3.me.pub, [sure, setSure] = s2(false), g3 = gifOf(m3), run = (f4) => () => {
      close2();
      tryIt(f4)();
    };
    const mayEdit = own && m3.old === void 0 && m3.x !== null && s3.channel.write;
    if (sure) return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: "Delete this message?" }),
      /* @__PURE__ */ a3("p", { children: m3.x ? m3.x.length > 200 ? m3.x.slice(0, 200) + "\u2026" : m3.x : m3.f.map((f4) => f4.n || "GIF").join(", ") || "This message" }),
      /* @__PURE__ */ a3("p", { children: "It is erased from each person\u2019s device the next time their app is online." }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("button", { class: "btn red", onClick: run(() => call2("erase", s3.id, m3.id)), children: "Delete message" }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: close2, children: "Cancel" })
      ] })
    ] });
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("div", { class: "quick", children: [
        QUICK.map((e3) => /* @__PURE__ */ a3("button", { "aria-label": "React with " + e3, onClick: run(() => call2("react", s3.id, m3.id, e3)), children: e3 }, e3)),
        /* @__PURE__ */ a3("button", { "aria-label": "More reactions", onClick: () => go2({ sheet: "react", m: m3.id }, true), children: /* @__PURE__ */ a3(Ic, { n: "emoji", s: 26 }) })
      ] }),
      m3.x && /* @__PURE__ */ a3(Item, { n: "file", t: "Copy text", onClick: () => {
        close2();
        navigator.clipboard?.writeText(m3.x).then(() => say3("Copied"), () => say3("Could not copy"));
      } }),
      mayEdit && /* @__PURE__ */ a3(Item, { n: "pen", t: "Edit message", onClick: () => go2({ sheet: null, edit: m3.id }, true) }),
      s3.can.pin && /* @__PURE__ */ a3(Item, { n: "pin", t: m3.pin ? "Unpin" : "Pin", d: m3.pin ? "" : "Everyone in the channel finds it under the pin", onClick: run(() => call2("pin", s3.id, m3.id, !m3.pin)) }),
      g3 && /* @__PURE__ */ a3(Item, { n: "star", t: g3.fav ? "Remove from my GIFs" : "Add to my GIFs", onClick: run(() => g3.g ? call2("keepOnline", { g: g3.g, n: g3.n, w: g3.w, l: g3.l }, !g3.fav) : call2("keepGif", s3.id, m3.id, g3.i, !g3.fav)) }),
      (own || s3.can.delete) && /* @__PURE__ */ a3(Item, { n: "trash", cls: "danger", t: "Delete message", onClick: () => setSure(true) })
    ] });
  }
  function Chat({ v: v3, nav, go: go2, back: back2, members, hit: hit2, jump, more: more2 }) {
    const s3 = v3.server, ch = s3?.channel, box = _2(), [text2, setText] = s2(""), [busy2, setBusy] = s2(false), [zoom, setZoom] = s2(""), file = _2();
    const at2 = s3 && ch && s3.id + ch.id, edit = nav.edit && s3?.messages.find((m3) => m3.id === nav.edit), list = _2(), stick = _2(true), tall = _2(0), shown3 = _2(null);
    y2(() => {
      if (at2 && ch.unread && stick.current) call2("markRead", s3.id, ch.id).catch(() => {
      });
    }, [at2, ch?.unread, s3?.messages.length]);
    const down = () => {
      const l3 = list.current;
      if (l3 && stick.current) l3.scrollTop = l3.scrollHeight;
    };
    d2(() => {
      const l3 = list.current;
      if (!l3) return;
      if (tall.current) {
        l3.scrollTop += l3.scrollHeight - tall.current;
        tall.current = 0;
      } else down();
    });
    y2(() => {
      const l3 = list.current;
      if (!l3) return;
      const r3 = new ResizeObserver(down);
      r3.observe(l3);
      return () => r3.disconnect();
    }, [!!list.current]);
    y2(() => {
      stick.current = true;
    }, [at2]);
    d2(() => {
      setText(edit ? edit.x : localStorage["draft" + at2] ?? "");
      if (edit) setTimeout(() => {
        const t3 = box.current;
        t3?.focus();
        t3?.setSelectionRange(t3.value.length, t3.value.length);
      }, 50);
    }, [at2, edit?.id]);
    d2(() => {
      const t3 = box.current;
      if (t3) {
        t3.style.height = "24px";
        t3.style.height = Math.min(t3.scrollHeight, 120) + "px";
      }
    }, [text2, innerWidth, innerHeight]);
    d2(() => {
      if (!hit2 || shown3.current === hit2.n) return;
      const el = list.current?.querySelector(`[data-id="${hit2.id}"]`);
      if (!el) return;
      shown3.current = hit2.n;
      stick.current = false;
      el.scrollIntoView({ block: "center" });
      el.classList.remove("hit");
      void el.offsetWidth;
      el.classList.add("hit");
    }, [hit2, s3?.messages.length, at2]);
    if (!s3 || !ch) return /* @__PURE__ */ a3("section", { class: "pane chat", children: [
      /* @__PURE__ */ a3("div", { class: "chead top", children: [
        back2 && /* @__PURE__ */ a3(IB, { n: "back", label: "Back", onClick: () => goBack() }),
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: s3?.name ?? "" }) })
      ] }),
      /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: [
        /* @__PURE__ */ a3(Ic, { n: "hash", s: 40 }),
        /* @__PURE__ */ a3("b", { children: "No text channel" }),
        "This server has no channel you can read."
      ] }) })
    ] });
    const dm = s3.dm, name2 = dm ? dm.name : ch.name, sheet = nav.sheet, picked2 = nav.m && s3.messages.find((m3) => m3.id === nav.m);
    const put = (x3) => {
      setText(x3);
      if (!edit) {
        if (x3) localStorage["draft" + at2] = x3;
        else delete localStorage["draft" + at2];
      }
    };
    const send = async (files) => {
      const x3 = text2.trim();
      if (busy2 || !x3 && !files) return;
      setBusy(true);
      try {
        if (edit) {
          if (x3 !== edit.x) await call2("edit", s3.id, edit.id, x3);
          box.current?.blur();
          goBack();
        } else {
          const was = text2;
          stick.current = true;
          await call2("say", s3.id, ch.id, files ? "" : x3, files);
          if (!files) {
            delete localStorage["draft" + at2];
            setText((now8) => now8 === was ? "" : now8);
          }
        }
      } catch (e3) {
        say3(e3.message);
      }
      setBusy(false);
    };
    const attach = async (e3) => {
      const l3 = [...e3.target.files];
      e3.target.value = "";
      if (!l3.length) return;
      if (l3.length > 10) say3("A message can have up to 10 files. The rest were left out.");
      setBusy(true);
      try {
        const got3 = [];
        for (const f4 of l3.slice(0, 10)) got3.push(await ready4(f4));
        stick.current = true;
        await call2("say", s3.id, ch.id, text2.trim(), got3);
        put("");
      } catch (err) {
        say3(err.message);
      }
      setBusy(false);
    };
    const addEmoji = (e3) => {
      const t3 = box.current, a4 = t3?.selectionStart ?? text2.length, b = t3?.selectionEnd ?? a4;
      put(text2.slice(0, a4) + e3 + text2.slice(b));
      goBack();
      setTimeout(() => {
        box.current?.focus();
        box.current?.setSelectionRange(a4 + e3.length, a4 + e3.length);
      }, 50);
    };
    const onScroll = (e3) => {
      const l3 = e3.currentTarget;
      stick.current = l3.scrollHeight - l3.scrollTop - l3.clientHeight < 80;
      if (stick.current && ch.unread) call2("markRead", s3.id, ch.id).catch(() => {
      });
      if (l3.scrollTop < 200 && s3.messages.length < s3.total && !tall.current) {
        tall.current = l3.scrollHeight;
        more2();
      }
    };
    let last3 = "", lastDay = "";
    const rows = s3.messages.map((m3) => {
      const w2 = writer(s3, m3), day2 = dayKey(m3.ts), join3 = w2.id === last3 && day2 === lastDay && !m3.pin;
      last3 = w2.id;
      const head = day2 !== lastDay && /* @__PURE__ */ a3("div", { class: "day", children: dayName(m3.ts) }, "d" + m3.id);
      lastDay = day2;
      const pop = () => {
        press.stop();
        if (Date.now() - popped < 800) return;
        popped = Date.now();
        document.activeElement?.blur?.();
        navigator.vibrate?.(10);
        go2({ sheet: "msg", m: m3.id });
      };
      const touch = { onTouchStart: () => {
        press.stop();
        press.t = setTimeout(pop, 450);
      }, onTouchEnd: press.stop, onTouchMove: press.stop, onTouchCancel: press.stop, onContextMenu: (e3) => {
        e3.preventDefault();
        pop();
      } };
      return [head, /* @__PURE__ */ a3("div", { "data-id": m3.id, class: `m ${join3 ? "more" : ""} ${m3.ping ? "ping" : ""} ${nav.edit === m3.id ? "act" : ""}`, ...touch, children: [
        /* @__PURE__ */ a3(Avatar, { id: w2.id, color: w2.color, s: 40 }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          !join3 && /* @__PURE__ */ a3("div", { class: "who", children: [
            /* @__PURE__ */ a3("b", { style: { color: w2.tint || COLORS[w2.color] }, children: w2.name }),
            /* @__PURE__ */ a3("small", { children: time(m3.ts) }),
            m3.pin && /* @__PURE__ */ a3("span", { class: "pinned", children: [
              /* @__PURE__ */ a3(Ic, { n: "pin", s: 12 }),
              "Pinned"
            ] })
          ] }),
          m3.x === null ? /* @__PURE__ */ a3("p", { class: "gone", children: "This message has not fully arrived yet." }) : (m3.x || m3.ed) && /* @__PURE__ */ a3("p", { class: /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\u200d\ufe0f\s]{1,24}$/u.test(m3.x) ? "big" : "", children: [
            /* @__PURE__ */ a3(Text, { x: m3.x, at: s3 }),
            m3.ed && /* @__PURE__ */ a3("span", { class: "ed", children: "(edited)" })
          ] }),
          m3.f.length > 0 && /* @__PURE__ */ a3(Attached, { srv: s3.id, m: m3, zoom: setZoom, online: v3.online !== false }),
          m3.re.length > 0 && /* @__PURE__ */ a3("div", { class: "reacts", children: m3.re.map((r3) => /* @__PURE__ */ a3("span", { class: r3.mine ? "mine" : "", onClick: tryIt(() => call2("react", s3.id, m3.id, r3.e)), children: [
            r3.e,
            " ",
            r3.n
          ] }, r3.e)) })
        ] })
      ] }, m3.id)];
    });
    return /* @__PURE__ */ a3("section", { class: "pane chat", children: [
      /* @__PURE__ */ a3("div", { class: "chead top", children: [
        back2 ? /* @__PURE__ */ a3(IB, { n: "back", label: "Back", onClick: () => goBack() }) : /* @__PURE__ */ a3("span", { style: { width: "8px" } }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: [
            dm ? /* @__PURE__ */ a3(Face, { p: dm, s: 28, dot: dm.online }) : /* @__PURE__ */ a3(Ic, { n: "hash", s: 20 }),
            " ",
            name2
          ] }),
          dm ? /* @__PURE__ */ a3("small", { children: there(dm) }) : /* @__PURE__ */ a3("small", { children: [
            /* @__PURE__ */ a3("i", {}),
            s3.members.filter((x3) => x3.online).length,
            " online"
          ] })
        ] }),
        (dm || ch?.ttl > 0) && /* @__PURE__ */ a3("button", { class: `ttlb ${ch?.ttl ? "on" : ""}`, "aria-label": `Disappearing messages: ${ttlName(ch?.ttl ?? 0)}`, onClick: () => dm ? go2({ sheet: "ttl" }) : say3(`Messages here disappear ${ttlName(ch.ttl)} after they are sent.`), children: [
          /* @__PURE__ */ a3(Ic, { n: "clock", s: 18 }),
          ch?.ttl ? /* @__PURE__ */ a3("span", { children: ttlName(ch.ttl) }) : null
        ] }),
        /* @__PURE__ */ a3(IB, { n: "pin", label: "Pinned messages", onClick: () => go2({ sheet: "pins" }) }),
        /* @__PURE__ */ a3(IB, { n: "search", label: "Search messages", onClick: () => go2({ sheet: "search" }) }),
        !dm && members && /* @__PURE__ */ a3(IB, { n: "people", label: "Members", onClick: members })
      ] }),
      /* @__PURE__ */ a3("div", { class: "msgs", ref: list, onScroll, onLoadCapture: down, onLoadedMetadataCapture: down, children: [
        s3.total <= s3.messages.length && /* @__PURE__ */ a3("div", { class: "start", children: [
          /* @__PURE__ */ a3("h2", { children: dm ? name2 : "#" + name2 }),
          /* @__PURE__ */ a3("p", { children: dm ? "This is the beginning of your private chat. Only you two can read it." : "This is where the channel begins." })
        ] }),
        rows,
        s3.delivery?.waiting.length > 0 && /* @__PURE__ */ a3("small", { style: { color: "var(--mu)", padding: "0 16px", fontSize: "12px" }, children: [
          "Not seen yet by ",
          s3.delivery.waiting.slice(0, 3).join(", "),
          s3.delivery.waiting.length > 3 ? ` and ${s3.delivery.waiting.length - 3} more` : ""
        ] })
      ] }),
      edit && /* @__PURE__ */ a3("div", { class: "editing", children: [
        /* @__PURE__ */ a3(Ic, { n: "pen", s: 16 }),
        /* @__PURE__ */ a3("span", { children: "Editing message" }),
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => goBack(), children: "Cancel" })
      ] }),
      ch.write ? /* @__PURE__ */ a3("div", { class: "comp bot", children: [
        !edit && /* @__PURE__ */ a3(IB, { n: "plus", label: "Add a file or photo", cls: "fill", style: { borderRadius: "50%" }, onClick: () => file.current.click(), disabled: busy2 || !s3.can.files }),
        /* @__PURE__ */ a3("input", { ref: file, type: "file", multiple: true, hidden: true, onChange: attach }),
        /* @__PURE__ */ a3("div", { class: "box", children: [
          /* @__PURE__ */ a3("textarea", { ref: box, rows: "1", value: text2, placeholder: `Message ${dm ? "@" : "#"}${name2}`, "aria-label": edit ? "Edit message" : "Message", onInput: (e3) => put(e3.target.value) }),
          /* @__PURE__ */ a3(IB, { n: "emoji", label: "Emoji", onClick: () => go2({ sheet: "emoji" }) }),
          !edit && s3.can.files && /* @__PURE__ */ a3(IB, { n: "gif", label: "GIFs", onClick: () => go2({ sheet: "gif" }) })
        ] }),
        /* @__PURE__ */ a3("button", { class: "send", "aria-label": edit ? "Save" : "Send", disabled: busy2 || !text2.trim(), onClick: () => send(), children: /* @__PURE__ */ a3(Ic, { n: edit ? "right" : "send" }) })
      ] }) : /* @__PURE__ */ a3("div", { class: "comp bot", style: { color: "var(--mu)", justifyContent: "center", padding: "16px" }, children: "You may not write in this channel." }),
      zoom && /* @__PURE__ */ a3("div", { class: "full", onClick: () => setZoom(""), children: /* @__PURE__ */ a3("img", { src: zoom, alt: "", style: { flex: 1, minHeight: 0, objectFit: "contain" } }) }),
      sheet === "msg" && picked2 && /* @__PURE__ */ a3(MsgSheet, { v: v3, m: picked2, go: go2, close: goBack }),
      sheet === "react" && picked2 && /* @__PURE__ */ a3(Emoji, { title: "Add a reaction", close: goBack, pick: (e3) => {
        goBack();
        tryIt(() => call2("react", s3.id, picked2.id, e3))();
      } }),
      sheet === "emoji" && /* @__PURE__ */ a3(Emoji, { close: goBack, pick: addEmoji }),
      sheet === "gif" && /* @__PURE__ */ a3(Gifs, { close: goBack, send: (g3) => {
        goBack();
        stick.current = true;
        send([g3]);
      } }),
      sheet === "search" && /* @__PURE__ */ a3(Search, { s: s3, close: goBack, go: jump }),
      sheet === "pins" && /* @__PURE__ */ a3(Pins, { s: s3, close: goBack, go: jump }),
      sheet === "ttl" && s3.channel && /* @__PURE__ */ a3(TtlSheet, { s: s3, close: goBack })
    ] });
  }
  function Members({ v: v3, go: go2, side, hide }) {
    const s3 = v3.server;
    if (!s3) return null;
    const on2 = s3.members.filter((m3) => m3.online), off = s3.members.filter((m3) => !m3.online);
    const row = (m3) => /* @__PURE__ */ a3("button", { class: "row", onClick: () => go2({ sheet: "person", who: m3.pub }), children: [
      /* @__PURE__ */ a3(Face, { p: m3, s: 36, dot: m3.online }),
      /* @__PURE__ */ a3("div", { class: "t", children: [
        /* @__PURE__ */ a3("b", { style: { color: m3.tint || void 0 }, children: [
          m3.name,
          m3.owner ? " \xB7 Host" : ""
        ] }),
        m3.status && /* @__PURE__ */ a3("small", { children: m3.status })
      ] })
    ] }, m3.pub);
    return /* @__PURE__ */ a3("section", { class: `pane members ${side ? "mside" : ""}`, children: [
      /* @__PURE__ */ a3("div", { class: "chead top", children: [
        !side && /* @__PURE__ */ a3(IB, { n: "back", label: "Back", onClick: () => goBack() }),
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: "Members" }) }),
        side && /* @__PURE__ */ a3(IB, { n: "right", label: "Hide members", onClick: hide })
      ] }),
      /* @__PURE__ */ a3("div", { class: "scroll", children: [
        /* @__PURE__ */ a3("div", { class: "sect", children: [
          "Online \u2014 ",
          on2.length
        ] }),
        on2.map(row),
        off.length > 0 && /* @__PURE__ */ a3("div", { class: "sect", children: [
          "Offline \u2014 ",
          off.length
        ] }),
        off.map(row)
      ] })
    ] });
  }
  var useSound = () => {
    useTick(voice3.onSound);
    return voice3.now;
  };
  var useVid = () => useTick(video.onVideo);
  function Screen({ p: p3, big: big2 }) {
    useVid();
    const ref = _2(), s3 = video.screenOf(p3);
    y2(() => {
      const el = ref.current;
      if (el && el.srcObject !== s3) {
        el.srcObject = s3;
        el.play().catch(() => {
        });
      }
    }, [s3]);
    return s3 ? /* @__PURE__ */ a3("video", { ref, autoplay: true, muted: true, playsInline: true }) : /* @__PURE__ */ a3("span", { class: "scr", children: video.watched().some((x3) => x3.pub === p3.pub) ? "Connecting to the stream\u2026" : big2 ? "Tap to watch" : "" });
  }
  function Tiles({ r: r3, nav, go: go2, wide: wide2 }) {
    const now8 = useSound();
    useVid();
    const live2 = r3.people.find((p3) => p3.s && !p3.me), who = r3.people, n4 = who.length + (live2 ? 1 : 0);
    const cols = wide2 ? Math.min(n4, n4 > 4 ? 3 : n4 > 1 ? 2 : 1) : n4 > 4 ? 2 : 1, el = _2();
    y2(() => {
      video.looking(true, el.current?.clientHeight ?? 300);
      return () => video.looking(false);
    }, []);
    const open6 = (p3) => {
      video.watch(p3.pub);
      go2({ watch: p3.pub });
    };
    return /* @__PURE__ */ a3("div", { ref: el, class: `tiles ${live2 && !wide2 ? "with-live" : ""}`, style: { "--cols": live2 && !wide2 ? 1 : cols, "--rows": Math.ceil(n4 / cols) }, children: [
      live2 && /* @__PURE__ */ a3("button", { class: `tile stream ${wide2 ? "" : "big"}`, "aria-label": `Watch ${live2.name}'s screen`, onClick: () => open6(live2), children: [
        /* @__PURE__ */ a3("span", { class: "tag", children: "LIVE" }),
        /* @__PURE__ */ a3(Screen, { p: live2, big: true }),
        /* @__PURE__ */ a3("span", { class: "name", children: live2.name })
      ] }),
      live2 && !wide2 ? /* @__PURE__ */ a3("div", { class: "ppl", style: { gridTemplateColumns: `repeat(${Math.min(who.length, 4)},1fr)` }, children: who.map((p3) => /* @__PURE__ */ a3(Tile, { p: p3, now: now8, s: 52 }, p3.pub)) }) : who.map((p3) => /* @__PURE__ */ a3(Tile, { p: p3, now: now8, s: 72 }, p3.pub))
    ] });
  }
  var Tile = ({ p: p3, now: now8, s: s3 }) => /* @__PURE__ */ a3("div", { class: `tile ${now8.talking.has(p3.pub) ? "talk" : ""}`, children: [
    /* @__PURE__ */ a3(Avatar, { id: p3.pub, color: p3.color, s: s3 }),
    (p3.m || p3.d || p3.hush) && /* @__PURE__ */ a3("span", { class: "muted", children: /* @__PURE__ */ a3(Ic, { n: "micoff", s: 16 }) }),
    /* @__PURE__ */ a3("span", { class: "name", children: [
      p3.name,
      p3.me ? " (you)" : ""
    ] })
  ] });
  var ROUTE = { speaker: ["speaker", "Loudspeaker"], earpiece: ["earpiece", "Phone at your ear"], wired: ["head", "Headphones"], usb: ["head", "USB headset"], bluetooth: ["head", "Bluetooth headset"], hearing: ["head", "Hearing aid"] };
  function Controls({ go: go2 }) {
    useSound();
    useTick(onCall);
    const { m: m3, d: d3 } = voice3.set, o4 = outputs(), cur = ROUTE[o4.now] ?? ROUTE.speaker;
    return /* @__PURE__ */ a3("div", { class: "ctrls bot", children: [
      /* @__PURE__ */ a3("button", { class: m3 || d3 ? "off" : "", "aria-label": m3 || d3 ? "Unmute" : "Mute", onClick: voice3.mute, children: /* @__PURE__ */ a3(Ic, { n: m3 || d3 ? "micoff" : "mic", s: 24 }) }),
      /* @__PURE__ */ a3("button", { class: d3 ? "off" : "", "aria-label": d3 ? "Hear again" : "Deafen", onClick: voice3.deafen, children: /* @__PURE__ */ a3(Ic, { n: d3 ? "headoff" : "head", s: 24 }) }),
      /* @__PURE__ */ a3("button", { "aria-label": "Sound and microphone", onClick: () => go2({ sheet: "sound" }), children: /* @__PURE__ */ a3(Ic, { n: cur[0], s: 24 }) }),
      /* @__PURE__ */ a3("button", { "aria-label": "Soundboard", onClick: () => go2({ sheet: "board" }), children: /* @__PURE__ */ a3(Ic, { n: "board", s: 24 }) }),
      /* @__PURE__ */ a3("button", { class: "leave", "aria-label": "Leave the call", onClick: () => voice3.leave().catch(() => {
      }), children: /* @__PURE__ */ a3(Ic, { n: "leave", s: 26 }) })
    ] });
  }
  function SoundSheet({ close: close2 }) {
    useSound();
    useTick(onCall);
    const o4 = outputs(), l3 = o4.list ?? [], pct = (k2) => Math.round((voice3.set[k2] ?? 1) * 100);
    const level2 = (k2, t3, d3) => /* @__PURE__ */ a3("label", { children: [
      t3,
      " \xB7 ",
      pct(k2),
      "%",
      /* @__PURE__ */ a3("input", { type: "range", min: "0", max: "200", step: "5", value: pct(k2), "aria-label": t3, onInput: (e3) => voice3.change({ [k2]: e3.target.value / 100 }) }),
      /* @__PURE__ */ a3("small", { class: "note", children: d3 })
    ] });
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: "Sound" }),
      /* @__PURE__ */ a3("div", { class: "sect", children: "Hear the call from" }),
      l3.map((x3) => {
        const r3 = ROUTE[x3.kind] ?? ROUTE.speaker;
        return /* @__PURE__ */ a3(Item, { n: r3[0], t: r3[1], d: o4.now === x3.kind ? "In use" : /wired|usb|bluetooth|hearing/.test(x3.kind) ? x3.name : null, "aria-pressed": o4.now === x3.kind, onClick: () => useOutput(x3.kind).catch((e3) => say3(e3.message)) }, x3.kind);
      }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        level2("micVol", "Your microphone", "How loud your friends hear you. Turn it down if you are too loud for them."),
        level2("outVol", "Call volume", "How loud everyone is for you. For one person only: open the members list and tap them.")
      ] })
    ] });
  }
  function CallPane({ v: v3, nav, go: go2, back: back2, wide: wide2, only }) {
    const r3 = v3.voice;
    if (!r3) return /* @__PURE__ */ a3("section", { class: "pane call", children: /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: /* @__PURE__ */ a3("b", { children: "The call has ended" }) }) }) });
    return /* @__PURE__ */ a3("section", { class: "pane call", children: [
      /* @__PURE__ */ a3("div", { class: "chead top", children: [
        back2 && /* @__PURE__ */ a3(IB, { n: "down", label: "Back", onClick: () => goBack() }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: [
            /* @__PURE__ */ a3(Ic, { n: "voice", s: 20 }),
            " ",
            r3.name
          ] }),
          /* @__PURE__ */ a3("small", { children: [
            /* @__PURE__ */ a3("i", {}),
            r3.people.length,
            " in the call \xB7 ",
            r3.server
          ] })
        ] }),
        /* @__PURE__ */ a3(IB, { n: "chat", label: "Chat", onClick: () => go2({ srv: r3.srv, call: false, open: true }) })
      ] }),
      /* @__PURE__ */ a3(Tiles, { r: r3, nav, go: go2, wide: wide2 }),
      !only && /* @__PURE__ */ a3(Controls, { go: go2 })
    ] });
  }
  function Watch({ v: v3, nav, go: go2 }) {
    useVid();
    useTick(onStreams);
    const p3 = v3.voice?.people.find((x3) => x3.pub === nav.watch), [bars, setBars] = s2(true);
    y2(() => {
      full(true);
      return () => {
        full(false);
      };
    }, []);
    y2(() => {
      if (!p3?.s) goBack();
    }, [!p3?.s]);
    y2(() => {
      if (!bars) return;
      const t3 = setTimeout(() => setBars(false), 3500);
      return () => clearTimeout(t3);
    }, [bars]);
    if (!p3) return null;
    const off = now7.mobile && set4.mobile === "off";
    return /* @__PURE__ */ a3("div", { class: "full", onClick: () => setBars(true), children: [
      /* @__PURE__ */ a3("div", { class: "tile stream", style: { flex: 1 }, children: off ? /* @__PURE__ */ a3("span", { class: "scr", children: "On mobile data streams play as sound only. Change it in Settings, Mobile data." }) : /* @__PURE__ */ a3(Screen, { p: p3, big: true }) }),
      bars && /* @__PURE__ */ a3("div", { class: "over", children: [
        /* @__PURE__ */ a3(IB, { n: "down", label: "Back to the call", style: { color: "#fff" }, onClick: (e3) => {
          e3.stopPropagation();
          goBack();
        } }),
        /* @__PURE__ */ a3("span", { class: "tag", children: "LIVE" }),
        /* @__PURE__ */ a3("b", { style: { flex: 1 }, children: p3.name }),
        now7.mobile && /* @__PURE__ */ a3("small", { style: { color: "#fffa" }, children: [
          "Mobile data \xB7 ",
          set4.mobile
        ] })
      ] })
    ] });
  }
  function AddServer({ go: go2, close: close2 }) {
    const [tab, setTab] = s2("join"), [x3, setX] = s2(""), [err, setErr] = s2(""), [busy2, setBusy] = s2(false);
    const run = async (e3) => {
      e3.preventDefault();
      setErr("");
      setBusy(true);
      try {
        const id = await call2(tab === "new" ? "createServer" : "join", x3.trim());
        go2({ srv: id, members: false, sheet: null }, true);
      } catch (er) {
        setErr(er.message);
      }
      setBusy(false);
    };
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: tab === "new" ? "Create a server" : "Join a server" }),
      /* @__PURE__ */ a3("form", { class: "form", onSubmit: run, children: [
        /* @__PURE__ */ a3("div", { class: "seg", children: [["join", "Join with an invitation"], ["new", "Create"]].map(([k2, n4]) => /* @__PURE__ */ a3("button", { type: "button", class: tab === k2 ? "on" : "", onClick: () => {
          setTab(k2);
          setX("");
          setErr("");
        }, children: n4 }, k2)) }),
        tab === "new" ? /* @__PURE__ */ a3("label", { children: [
          "Server name",
          /* @__PURE__ */ a3("input", { value: x3, maxLength: 40, placeholder: "Game Night", onInput: (e3) => setX(e3.target.value) })
        ] }) : /* @__PURE__ */ a3("label", { children: [
          "Invitation or link",
          /* @__PURE__ */ a3("textarea", { value: x3, placeholder: "Paste the whole message your friend sent", onInput: (e3) => setX(e3.target.value) })
        ] }),
        /* @__PURE__ */ a3("p", { class: "note", children: tab === "new" ? "You become the host. You decide who comes in, and you answer for what happens there." : "Somebody from the server must be online. Only use links from people you trust." }),
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        /* @__PURE__ */ a3("button", { class: "btn pri", disabled: busy2 || !x3.trim(), children: tab === "new" ? "Create server" : "Join server" })
      ] })
    ] });
  }
  function Invite({ s: s3, close: close2 }) {
    const [link2, setLink] = s2("");
    y2(() => {
      call2("invite", s3.id, 24).then(setLink, (e3) => say3(e3.message));
    }, []);
    const letter = `Join me on Yapyard, in \u201C${s3.name}\u201D.
1. Get the free app: ${PAGE}
2. Open it, choose \u201CI have an invitation\u201D and paste this whole message.
${link2}`;
    const share3 = async () => {
      if (navigator.share) try {
        await navigator.share({ text: letter });
        return;
      } catch (e3) {
        if (e3.name === "AbortError") return;
      }
      await privateCopy(letter).then(() => say3("Copied"), () => say3("Could not copy"));
    };
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: [
        "Invite to ",
        s3.name
      ] }),
      /* @__PURE__ */ a3("p", { children: "Send the invitation to a friend. The link works for one day." }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("button", { class: "btn pri", disabled: !link2, onClick: share3, children: "Share invitation" }),
        /* @__PURE__ */ a3("button", { class: "btn", disabled: !link2, onClick: () => privateCopy(link2).then(() => say3("Link copied"), () => say3("Could not copy")), children: "Copy only the link" }),
        /* @__PURE__ */ a3("p", { class: "note", children: "Somebody from the server must be online when your friend joins." })
      ] })
    ] });
  }
  function ServerMenu({ v: v3, go: go2, close: close2 }) {
    const s3 = v3.server, [sure, setSure] = s2(false);
    if (!s3) return null;
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: s3.name }),
      s3.can.invite && !s3.pending && /* @__PURE__ */ a3(Item, { n: "invite", t: "Invite people", onClick: () => go2({ sheet: "invite" }, true) }),
      s3.can.channels && !s3.pending && /* @__PURE__ */ a3(Item, { n: "plus", t: "Create a channel", d: "Hold a channel to change it", onClick: () => go2({ sheet: null, manage: "newch" }, true) }),
      s3.can.roles && !s3.pending && /* @__PURE__ */ a3(Item, { n: "people", t: "Roles", d: "Who may do what", onClick: () => go2({ sheet: null, manage: "roles" }, true) }),
      !s3.pending && /* @__PURE__ */ a3(Item, { n: "people", t: "Add everyone as friends", d: "A friend request to each member. Only in a server of people you know.", onClick: tryIt(async () => {
        const n4 = await call2("friendServer", s3.id);
        say3(n4 ? `Sent ${n4} friend ${n4 === 1 ? "request" : "requests"}` : "Everyone here is already a friend or has a request");
        close2();
      }) }),
      s3.owner && !s3.pending && /* @__PURE__ */ a3(Item, { n: "pen", t: "Server name", onClick: () => go2({ sheet: "rename" }, true) }),
      !sure ? /* @__PURE__ */ a3(Item, { n: "x", t: s3.pending ? "Stop joining" : "Leave server", onClick: () => setSure(true) }) : /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("p", { class: "note", children: s3.owner ? "You own this server. If you leave, nobody else can take your place. Its messages are removed from this phone." : "Its messages are removed from this phone. You need a new invitation to come back." }),
        /* @__PURE__ */ a3("button", { class: "btn red", onClick: tryIt(async () => {
          await call2("leave", s3.id);
          go2({ srv: null, sheet: null }, true);
        }), children: s3.pending ? "Stop joining" : "Leave server" })
      ] })
    ] });
  }
  function Write({ go: go2, close: close2 }) {
    const [l3, setL] = s2(null);
    y2(() => {
      call2("people").then(setL, () => setL([]));
    }, []);
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("h2", { children: "New message" }),
      !l3 ? /* @__PURE__ */ a3("p", { children: "\u2026" }) : !l3.length ? /* @__PURE__ */ a3("p", { children: "You can write to everyone you share a server with. Join a server or invite a friend first." }) : l3.map((p3) => /* @__PURE__ */ a3("button", { class: "row", onClick: tryIt(async () => {
        const id = await call2("openDm", p3.pub);
        go2({ srv: id, open: true, sheet: null }, true);
      }), children: [
        /* @__PURE__ */ a3(Face, { p: p3, s: 40, dot: p3.online }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: p3.name }),
          /* @__PURE__ */ a3("small", { children: (p3.servers ?? []).join(", ") })
        ] })
      ] }, p3.pub))
    ] });
  }
  function Board({ close: close2 }) {
    useTick(onBoard);
    const l3 = [...BASIC2, ...now5.own];
    return /* @__PURE__ */ a3(Sheet, { close: close2, children: [
      /* @__PURE__ */ a3("div", { class: "sect", style: { paddingTop: 0 }, children: "Soundboard" }),
      /* @__PURE__ */ a3("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(96px,1fr))", gap: "8px", padding: "0 12px" }, children: l3.map((x3) => /* @__PURE__ */ a3("button", { class: "btn", style: { height: "64px", flexDirection: "column", gap: "2px", fontSize: "13px" }, onClick: () => play2(x3).catch((e3) => say3(e3.message)), children: [
        /* @__PURE__ */ a3("span", { style: { fontSize: "22px" }, children: x3.emoji || "\u{1F50A}" }),
        x3.name
      ] }, x3.id)) })
    ] });
  }
  function Settings({ v: v3, nav, go: go2 }) {
    const page = nav.settings, back2 = () => page === "main" ? goOut("settings", nav) : goBack(), [ver, setVer] = s2("");
    y2(() => {
      window.Capacitor?.Plugins?.Call?.version?.().then((r3) => setVer(r3.name), () => {
      });
    }, []);
    useTick(onStreams);
    useSound();
    const Row = ({ n: n4, t: t3, d: d3, to }) => /* @__PURE__ */ a3("button", { class: "row", onClick: () => go2({ settings: to ?? t3, dev: null, sound: null }), children: [
      /* @__PURE__ */ a3(Ic, { n: n4 }),
      /* @__PURE__ */ a3("div", { class: "t", children: [
        /* @__PURE__ */ a3("b", { children: t3 }),
        d3 && /* @__PURE__ */ a3("small", { children: d3 })
      ] }),
      /* @__PURE__ */ a3(Ic, { n: "right", s: 18 })
    ] });
    const MOB = { off: "Sound only", low: "Low quality", full: "Full quality" }, NOISE = { off: "Off", light: "Light", strong: "Strong" };
    let body;
    if (page === "main") body = /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("div", { style: { display: "flex", gap: "14px", alignItems: "center", padding: "8px 20px 18px" }, children: [
        /* @__PURE__ */ a3(Face, { p: v3.me, s: 64, dot: !v3.me.hide }),
        /* @__PURE__ */ a3("div", { children: [
          /* @__PURE__ */ a3("b", { style: { fontSize: "20px" }, children: v3.me.name }),
          /* @__PURE__ */ a3("br", {}),
          /* @__PURE__ */ a3("small", { style: { color: "var(--mu)" }, children: mine(v3.me) })
        ] })
      ] }),
      /* @__PURE__ */ a3("div", { class: "group", children: [
        /* @__PURE__ */ a3(Row, { n: "invite", t: "Profile", d: "Name, color, status" }),
        /* @__PURE__ */ a3(Row, { n: "lock", t: "Privacy & Security", d: `${v3.privacy?.mode === "direct" ? "Direct" : "Hidden from strangers"} \xB7 2FA \xB7 app lock` }),
        /* @__PURE__ */ a3(Row, { n: "pc", t: "My devices", d: "Your PCs and this phone" })
      ] }),
      /* @__PURE__ */ a3("div", { class: "group", children: [
        /* @__PURE__ */ a3(Row, { n: "mic", t: "Voice", d: IOS ? "Noise canceling by your iPhone" : `Noise canceling: ${NOISE[voice3.set.noise] ?? "Strong"}` }),
        /* @__PURE__ */ a3(Row, { n: "board", t: "Soundboard", d: "Your own sounds, volume" }),
        /* @__PURE__ */ a3(Row, { n: "data", t: "Mobile data", d: "Streams: " + MOB[set4.mobile] }),
        /* @__PURE__ */ a3(Row, { n: "battery", t: "Calls in the background", d: IOS ? "What happens when you leave Yapyard" : "If your phone stops calls to save battery" })
      ] }),
      /* @__PURE__ */ a3("div", { class: "group", children: /* @__PURE__ */ a3(Row, { n: "help", t: "About", d: `Yapyard for ${IOS ? "iPhone" : "Android"} \xB7 ` + (ver || v3.version || "") }) })
    ] });
    else if (page === "Profile") body = /* @__PURE__ */ a3(Profile, { v: v3, done: back2 });
    else if (page === "Mobile data") body = /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("p", { style: { color: "var(--mu)", padding: "0 20px 12px" }, children: "Streams use a lot of data: about 0.7 GB an hour in low quality, 2 GB or more in full quality. Voice uses very little. On Wi-Fi streams always come in full quality." }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("label", { children: [
          "Streams on mobile data",
          /* @__PURE__ */ a3("div", { class: "seg", children: Object.entries(MOB).map(([k2, n4]) => /* @__PURE__ */ a3("button", { class: set4.mobile === k2 ? "on" : "", onClick: () => mobileStreams(k2), children: n4 }, k2)) })
        ] }),
        /* @__PURE__ */ a3("p", { class: "note", children: [
          "Now on ",
          now7.mobile ? "mobile data" : "Wi-Fi",
          "."
        ] })
      ] })
    ] });
    else if (page === "Voice" && IOS) body = /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { class: "note", children: "In a call your iPhone takes noise and echo away itself, and other apps can play their sound next to it." }),
      /* @__PURE__ */ a3("p", { class: "note", children: "For a noisy place: during a call, open the Control Center, tap Yapyard or Mic Mode at the top, and choose Voice Isolation." })
    ] });
    else if (page === "Voice") body = /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("label", { children: [
        "Noise canceling",
        /* @__PURE__ */ a3("div", { class: "seg", children: Object.entries(NOISE).map(([k2, n4]) => /* @__PURE__ */ a3("button", { class: (voice3.set.noise ?? "strong") === k2 ? "on" : "", onClick: () => voice3.change({ noise: k2 }).catch((e3) => say3(e3.message)), children: n4 }, k2)) })
      ] }),
      /* @__PURE__ */ a3("p", { class: "note", children: "Strong takes away keyboards, fans and street noise, light only steady hum. Off sends your microphone as it is." })
    ] });
    else if (page === "My devices") body = /* @__PURE__ */ a3(Devices, { v: v3, go: go2, nav });
    else if (page === "Privacy & Security") body = /* @__PURE__ */ a3(PrivacyPage, { v: v3, go: go2 });
    else if (page === "Friends") body = /* @__PURE__ */ a3(FriendsPage, { v: v3, go: go2 });
    else if (page === "Soundboard") body = /* @__PURE__ */ a3(Sounds, { go: go2 });
    else if (page === "New sound" || page === "Change sound") body = /* @__PURE__ */ a3(SoundPage, { nav });
    else if (page === "Calls in the background") body = /* @__PURE__ */ a3(Battery, {});
    else body = /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("p", { children: "Yapyard: chat, calls and streams straight between friends, without a company in the middle." }),
      /* @__PURE__ */ a3("p", { class: "note", children: [
        "Made by TidySweep Software \xB7 ",
        PAGE
      ] }),
      ver && /* @__PURE__ */ a3("p", { class: "note", children: [
        "Version ",
        ver
      ] }),
      /* @__PURE__ */ a3(CheckUpdate, {})
    ] });
    return /* @__PURE__ */ a3("section", { class: "pane sett", children: [
      /* @__PURE__ */ a3("div", { class: "chead top", children: [
        /* @__PURE__ */ a3(IB, { n: "back", label: "Back", onClick: back2 }),
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: page === "main" ? "Settings" : page === "My devices" && nav.dev ? nav.dev === "add" ? "Add a PC" : "Use my account from a PC" : page }) })
      ] }),
      /* @__PURE__ */ a3("div", { class: "scroll", children: body })
    ] });
  }
  function Profile({ v: v3, done }) {
    const [name2, setName] = s2(v3.me.name), [color, setColor] = s2(v3.me.color), [status, setStatus] = s2(v3.me.status), [err, setErr] = s2("");
    const save = async (e3) => {
      e3.preventDefault();
      try {
        await call2("setProfile", { name: name2.trim(), color, status: status.trim() });
        done?.();
      } catch (er) {
        setErr(er.message);
      }
    };
    return /* @__PURE__ */ a3("form", { class: "form", onSubmit: save, children: [
      /* @__PURE__ */ a3("div", { style: { display: "flex", justifyContent: "center" }, children: /* @__PURE__ */ a3(Avatar, { id: v3.me.pub, color, s: 88 }) }),
      /* @__PURE__ */ a3("label", { children: [
        "Name",
        /* @__PURE__ */ a3("input", { value: name2, maxLength: 32, placeholder: "What friends see", onInput: (e3) => setName(e3.target.value) })
      ] }),
      /* @__PURE__ */ a3("label", { children: [
        "Color",
        /* @__PURE__ */ a3("div", { class: "colors", children: COLORS.map((c3, i3) => /* @__PURE__ */ a3("button", { type: "button", "aria-label": "Color " + (i3 + 1), class: color === i3 ? "on" : "", style: { background: c3 }, onClick: () => setColor(i3) }, c3)) })
      ] }),
      /* @__PURE__ */ a3("label", { children: [
        "Status",
        /* @__PURE__ */ a3("input", { value: status, maxLength: 60, placeholder: "For example: playing until 10", onInput: (e3) => setStatus(e3.target.value) })
      ] }),
      /* @__PURE__ */ a3("div", { class: "sect", children: "How others see you" }),
      /* @__PURE__ */ a3("div", { class: "group", role: "radiogroup", "aria-label": "How others see you", children: MODES.map(([k2, n4]) => /* @__PURE__ */ a3("label", { class: "row pres", children: [
        /* @__PURE__ */ a3("i", { class: `dot ${k2}` }),
        /* @__PURE__ */ a3("div", { class: "t", children: [
          /* @__PURE__ */ a3("b", { children: n4 }),
          WHAT[k2] && /* @__PURE__ */ a3("small", { children: WHAT[k2] })
        ] }),
        /* @__PURE__ */ a3("input", { type: "radio", name: "presence", checked: v3.me.mode === k2, onChange: () => call2("setPresence", k2).catch((e3) => say3(e3.message)) })
      ] }, k2)) }),
      /* @__PURE__ */ a3("p", { class: "note", style: { padding: "8px 20px", color: "var(--mu)" }, children: "The same on all your devices. People on an older Yapyard see Away and Do not disturb as online." }),
      err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
      /* @__PURE__ */ a3("button", { class: "btn pri", disabled: !name2.trim(), children: "Save" })
    ] });
  }
  function Welcome({ v: v3 }) {
    const [name2, setName] = s2(""), [color, setColor] = s2(hash(v3.me.pub || "x") % COLORS.length), [err, setErr] = s2(""), [busy2, setBusy] = s2(false);
    const go2 = async (e3) => {
      e3.preventDefault();
      setBusy(true);
      try {
        await call2("setProfile", { name: name2.trim(), color });
      } catch (er) {
        setErr(er.message);
      }
      setBusy(false);
    };
    const [pc2, setPc] = s2(false);
    y2(() => {
      if (v3.devices?.take) setPc(true);
    }, [!!v3.devices?.take]);
    y2(() => {
      if (!pc2) return;
      const was = window.yapBack;
      window.yapBack = () => {
        setPc(false);
        return true;
      };
      return () => {
        window.yapBack = was;
      };
    }, [pc2]);
    if (pc2) return /* @__PURE__ */ a3("section", { class: "pane sett top", children: [
      /* @__PURE__ */ a3("div", { class: "chead", children: [
        /* @__PURE__ */ a3(IB, { n: "back", label: "Back", onClick: () => setPc(false) }),
        /* @__PURE__ */ a3("div", { class: "t", children: /* @__PURE__ */ a3("b", { children: "Use my account from a PC" }) })
      ] }),
      /* @__PURE__ */ a3("div", { class: "scroll", children: /* @__PURE__ */ a3(UsePc, { v: v3 }) })
    ] });
    return /* @__PURE__ */ a3("section", { class: "pane top", children: /* @__PURE__ */ a3("div", { class: "welcome", children: [
      /* @__PURE__ */ a3("h1", { children: "Welcome to Yapyard" }),
      /* @__PURE__ */ a3("p", { children: "Chat, calls and streams straight between friends. Nothing goes through a company in the middle, and there are no ads." }),
      /* @__PURE__ */ a3("form", { class: "form", onSubmit: go2, children: [
        /* @__PURE__ */ a3("div", { style: { display: "flex", justifyContent: "center" }, children: /* @__PURE__ */ a3(Avatar, { id: v3.me.pub, color, s: 88 }) }),
        /* @__PURE__ */ a3("label", { children: [
          "Your name",
          /* @__PURE__ */ a3("input", { value: name2, maxLength: 32, placeholder: "What friends see", onInput: (e3) => setName(e3.target.value) })
        ] }),
        /* @__PURE__ */ a3("label", { children: [
          "Color",
          /* @__PURE__ */ a3("div", { class: "colors", children: COLORS.map((c3, i3) => /* @__PURE__ */ a3("button", { type: "button", "aria-label": "Color " + (i3 + 1), class: color === i3 ? "on" : "", style: { background: c3 }, onClick: () => setColor(i3) }, c3)) })
        ] }),
        err && /* @__PURE__ */ a3("p", { class: "err", role: "alert", children: err }),
        /* @__PURE__ */ a3("button", { class: "btn pri", disabled: busy2 || !name2.trim(), children: "Continue" })
      ] }),
      /* @__PURE__ */ a3("div", { class: "form", children: [
        /* @__PURE__ */ a3("button", { class: "btn", onClick: () => setPc(true), children: "I use Yapyard on a PC" }),
        /* @__PURE__ */ a3("small", { class: "note", children: "Type a code from your PC, and your servers and chats are here too." })
      ] })
    ] }) });
  }
  var trail = [];
  var backTo = () => {
  };
  var goBack = () => {
    const s3 = trail.pop();
    if (s3) backTo(s3);
  };
  var goOut = (key2, now8) => {
    let s3;
    while ((s3 = trail.pop()) && s3[key2]) ;
    backTo(s3 ?? { ...now8, [key2]: null });
  };
  var START = { srv: null, ch: {}, open: false, members: false, call: false, watch: null, settings: null, sheet: null, m: null, edit: null, manage: null, who: null };
  function App() {
    const [startFailed, failStart] = s2(false);
    const [v3, setV] = s2(null), [nav, setNav] = s2(() => ({ ...START, ...JSON.parse(localStorage.where ?? "{}"), open: false, call: false, watch: null, settings: null, sheet: null, m: null, edit: null, manage: null, who: null })), [hit2, setHit] = s2(null), [toast, setToast] = s2(""), [, again2] = s2(0);
    onToast(setToast);
    const ref = _2(nav), lim = _2(100), jumping = _2(false);
    ref.current = nav;
    const load3 = A2(() => {
      let busy2 = false, more3 = false;
      const run = async () => {
        if (busy2) {
          more3 = true;
          return;
        }
        busy2 = true;
        try {
          const n4 = ref.current, r3 = await call2("view", n4.srv, n4.ch[n4.srv], lim.current);
          sync2(r3.voice);
          setFaces(r3);
          setV(r3);
        } catch (e3) {
          console.warn("view", e3.message);
        }
        busy2 = false;
        if (more3) {
          more3 = false;
          run();
        }
      };
      return run;
    }, []);
    y2(() => {
      const f4 = () => call2("metered", now7.mobile).catch(() => {
      });
      f4();
      return onStreams(f4);
    }, []);
    y2(() => {
      host.onChanged(load3);
      host.onNote(() => say3("New device linked. Review My devices in Settings."));
      host.ready().then((info) => {
        startNet(info);
        start(rejoin);
        load3();
      }).catch(() => failStart(true));
      addEventListener("resize", () => again2((x3) => x3 + 1));
      window.viewport?.addEventListener?.("segmentschange", () => again2((x3) => x3 + 1));
    }, []);
    y2(() => {
      localStorage.where = JSON.stringify({ srv: nav.srv, ch: nav.ch });
      if (!jumping.current) lim.current = 100;
      load3();
    }, [nav.srv, nav.ch[nav.srv]]);
    const go2 = (o4, replace) => {
      press.stop();
      const n4 = ref.current, next = { ...n4, ...o4, ...o4.ch ? { ch: { ...n4.ch, [n4.srv]: o4.ch } } : {}, ...o4.srv !== void 0 && o4.srv !== n4.srv ? { open: o4.open ?? false, call: o4.call ?? false, manage: o4.manage ?? null } : {} };
      if (!("sheet" in o4)) next.sheet = null;
      for (const k2 of ["settings", "manage"]) if (!(k2 in o4) && (o4.ch || o4.srv !== void 0 || o4.open || o4.call || o4.members || o4.watch)) next[k2] = null;
      if (!("edit" in o4) && (o4.ch || o4.srv !== void 0)) next.edit = null;
      if (!replace) trail.push(n4);
      ref.current = next;
      setNav(next);
    };
    y2(() => {
      if (!soon2 || !v3?.voice) return;
      if (Date.now() > soon2.until) {
        soon2 = null;
        return;
      }
      const { pub } = soon2;
      if (!v3.voice.people.some((x3) => x3.pub === pub && x3.s)) return;
      soon2 = null;
      setTimeout(() => {
        video.watch(pub);
        go2({ call: true, watch: pub });
      }, 300);
    }, [v3]);
    y2(() => {
      window.yapBack = () => {
        if (!trail.length) return false;
        goBack();
        return true;
      };
      window.navNow = () => ({ n: trail.length, watch: !!ref.current.watch, trail: trail.map((x3) => (x3.watch ? "W" : "") + (x3.call ? "C" : "") + (x3.open ? "O" : "") + (x3.srv ? "S" : "")) });
      backTo = (s3) => {
        ref.current = s3;
        setNav(s3);
      };
    }, []);
    const more2 = () => {
      lim.current += 100;
      load3();
    };
    const jump = tryIt(async (m3) => {
      jumping.current = true;
      setTimeout(() => {
        jumping.current = false;
      }, 1500);
      goBack();
      const n4 = ref.current;
      if (v3?.server?.channel?.id !== m3.ch) go2({ ch: m3.ch, open: true });
      lim.current = Math.max(lim.current, await call2("back", n4.srv, m3.id) + 60);
      await load3();
      setHit({ id: m3.id, n: Date.now() });
    });
    const took = _2(false);
    y2(() => {
      if (took.current || !v3?.ready || !v3.devices?.take) return;
      took.current = true;
      if (!nav.settings) go2({ settings: "My devices", dev: "use" });
    }, [v3]);
    y2(() => {
      if (!v3) return;
      if (nav.srv && !v3.server && !v3.servers.some((s3) => s3.id === nav.srv) && !v3.dms.some((d3) => d3.id === nav.srv)) go2({ srv: null });
      if (nav.call && !v3.voice) setNav((n4) => ({ ...n4, call: false }));
    }, [v3]);
    const [side, setSide] = s2(localStorage.side === "1"), showSide = (on2) => {
      localStorage.side = on2 ? "1" : "0";
      setSide(on2);
    };
    if (startFailed) return /* @__PURE__ */ a3("div", { class: "form", children: [
      /* @__PURE__ */ a3("h2", { children: "Yapyard could not start" }),
      /* @__PURE__ */ a3("p", { children: "Unlock your phone and try again. Keep your app data so you can recover your account." }),
      /* @__PURE__ */ a3("button", { class: "btn pri", onClick: () => location.reload(), children: "Try again" })
    ] });
    if (!v3) return /* @__PURE__ */ a3("div", { class: "load", children: "Starting\u2026" });
    if (v3.locked) return /* @__PURE__ */ a3("div", { id: "app", children: /* @__PURE__ */ a3(Locked, { v: v3 }) });
    if (!v3.ready) return /* @__PURE__ */ a3("div", { id: "app", children: /* @__PURE__ */ a3(Welcome, { v: v3 }) });
    if (!v3.privacy?.mode) return /* @__PURE__ */ a3("div", { id: "app", children: /* @__PURE__ */ a3(ChooseMode, { upgrade: v3.servers.length + v3.dms.length > 0 }) });
    const sh = shape2(), compact = sh.kind === "compact", inCall2 = nav.call && v3.voice && v3.voice.srv === (v3.server?.id ?? nav.srv);
    const chat = (back2) => /* @__PURE__ */ a3(Chat, { v: v3, nav, go: go2, back: back2, members: sh.kind !== "expanded" ? () => go2({ members: true }) : side ? null : () => showSide(true), hit: hit2, jump, more: more2 });
    const manage = () => {
      const m3 = nav.manage, s3 = v3.server;
      if (!s3 || s3.dm) return null;
      const done = (id, k2) => {
        goBack();
        if (id && k2 === "text" && m3 === "newch") go2({ ch: id, open: true });
      };
      return m3 === "roles" ? /* @__PURE__ */ a3(RolesPage, { v: v3, go: go2 }) : m3.startsWith("role:") ? /* @__PURE__ */ a3(RolePage, { v: v3, id: m3.slice(5) }) : m3 === "newch" ? /* @__PURE__ */ a3(ChannelPage, { v: v3, done }) : /* @__PURE__ */ a3(ChannelPage, { v: v3, id: m3.slice(3), done }, m3);
    };
    const main = (back2) => nav.manage && v3.server && !v3.server.dm ? manage() : nav.settings ? /* @__PURE__ */ a3(Settings, { v: v3, nav, go: go2 }) : inCall2 ? /* @__PURE__ */ a3(CallPane, { v: v3, nav, go: go2, back: back2, wide: !compact }) : nav.members && v3.server && compact ? /* @__PURE__ */ a3(Members, { v: v3, go: go2 }) : nav.open ? chat(back2) : /* @__PURE__ */ a3("section", { class: "pane", children: /* @__PURE__ */ a3("div", { class: "empty", children: /* @__PURE__ */ a3("div", { children: [
      /* @__PURE__ */ a3(Ic, { n: "chat", s: 40 }),
      /* @__PURE__ */ a3("b", { children: "Pick a chat" }),
      "Your servers are on the left, private messages at the top."
    ] }) }) });
    let body, cols = "1fr", rows = "1fr";
    if (compact) body = nav.manage && v3.server || nav.settings || inCall2 || nav.open || nav.members ? main(true) : /* @__PURE__ */ a3(NavPane, { v: v3, nav, go: go2 });
    else if (sh.kind === "medium") {
      cols = "minmax(340px,44%) 1fr";
      body = /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3(NavPane, { v: v3, nav, go: go2 }),
        main(false)
      ] });
    } else if (sh.kind === "expanded") {
      const mem = side && v3.server && !v3.server.dm && nav.open && !inCall2 && !nav.settings;
      cols = `minmax(320px,30%) 1fr${mem ? " auto" : ""}`;
      body = /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3(NavPane, { v: v3, nav, go: go2 }),
        main(false),
        mem && /* @__PURE__ */ a3(Members, { v: v3, go: go2, side: true, hide: () => showSide(false) })
      ] });
    } else if (sh.kind === "short") {
      if (inCall2 && !nav.settings) body = /* @__PURE__ */ a3(CallPane, { v: v3, nav, go: go2, back: true, wide: true });
      else {
        cols = "minmax(340px,42%) 1fr";
        body = /* @__PURE__ */ a3($, { children: [
          /* @__PURE__ */ a3(NavPane, { v: v3, nav, go: go2 }),
          main(false)
        ] });
      }
    } else if (sh.kind === "book") {
      const [a4, b] = sh.two;
      cols = `${a4.w}px ${b.x - a4.w}px ${b.w}px`;
      body = /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3(NavPane, { v: v3, nav, go: go2 }),
        /* @__PURE__ */ a3("div", { class: "hinge" }),
        main(false)
      ] });
    } else {
      const [a4, b] = sh.two;
      rows = `${a4.h}px ${b.y - a4.h}px ${b.h}px`;
      body = inCall2 && !nav.settings ? /* @__PURE__ */ a3($, { children: [
        /* @__PURE__ */ a3(CallPane, { v: v3, nav, go: go2, wide: true, only: true }),
        /* @__PURE__ */ a3("div", { class: "hinge" }),
        /* @__PURE__ */ a3("section", { class: "pane call", children: /* @__PURE__ */ a3(Controls, { go: go2 }) })
      ] }) : /* @__PURE__ */ a3($, { children: [
        main(true),
        /* @__PURE__ */ a3("div", { class: "hinge" }),
        /* @__PURE__ */ a3(NavPane, { v: v3, nav, go: go2 })
      ] });
    }
    const close2 = () => goBack();
    return /* @__PURE__ */ a3($, { children: [
      /* @__PURE__ */ a3("div", { id: "app", "data-shape": sh.kind, style: { gridTemplateColumns: sh.kind === "table" ? "1fr" : cols, gridTemplateRows: rows }, children: body }),
      nav.watch && v3.voice && /* @__PURE__ */ a3(Watch, { v: v3, nav, go: go2 }),
      nav.sheet === "add" && /* @__PURE__ */ a3(AddServer, { go: go2, close: close2 }),
      nav.sheet === "invite" && v3.server && /* @__PURE__ */ a3(Invite, { s: v3.server, close: close2 }),
      nav.sheet === "server" && /* @__PURE__ */ a3(ServerMenu, { v: v3, go: go2, close: close2 }),
      nav.sheet === "write" && /* @__PURE__ */ a3(Write, { go: go2, close: close2 }),
      nav.sheet === "board" && /* @__PURE__ */ a3(Board, { close: close2 }),
      nav.sheet === "sound" && /* @__PURE__ */ a3(SoundSheet, { close: close2 }),
      nav.sheet === "person" && v3.server && /* @__PURE__ */ a3(PersonSheet, { v: v3, pub: nav.who, go: go2, close: close2 }),
      nav.sheet === "rename" && v3.server && /* @__PURE__ */ a3(RenameSheet, { v: v3, close: close2 }),
      /* @__PURE__ */ a3(Update, {}),
      toast && /* @__PURE__ */ a3("div", { class: "toast", role: "status", children: toast })
    ] });
  }
  window.yap = { call: call2, voice: voice3, video, streams: streams_exports, calls: calls_exports, board: board_exports };
  J(/* @__PURE__ */ a3(App, {}), document.body);
})();
/*! Bundled license information:

@noble/secp256k1/index.js:
  (*! noble-secp256k1 - MIT License (c) 2019 Paul Miller (paulmillr.com) *)
*/
