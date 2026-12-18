(() => {
  const P = WebGL2RenderingContext.prototype;
  const S = (window.__rec = {
    frame: [], last: null, frameNo: 0, ctxs: new WeakMap(), nctx: 0,
    uniforms: {}, progs: {}, audio: [], cap: 500,
  });
  const T = (n) => (typeof n === "number" ? n : 0);
  const st = (gl) => {
    let c = S.ctxs.get(gl);
    if (!c) {
      c = { id: S.nctx++, prog: null, fbo: null, unit: 0, tex: {}, vao: null, vaoAttrs: new Map(),
        vp: null, enabled: {}, blend: null, depthFunc: null, depthMask: true, colorMask: null,
        locs: new WeakMap(), pinfo: new WeakMap(), shaders: new WeakMap(), fbinfo: new WeakMap(), texinfo: new WeakMap() };
      S.ctxs.set(gl, c);
    }
    return c;
  };
  const hash = async (s) => {
    const b = new TextEncoder().encode(s);
    const d = await crypto.subtle.digest("SHA-256", b);
    return [...new Uint8Array(d)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
  };
  const wrap = (name, fn) => {
    const o = P[name];
    if (!o) return;
    P[name] = function (...a) {
      let r;
      try { r = o.apply(this, a); } catch (e) { throw e; }
      try { fn.call(this, st(this), a, r); } catch (e) { (S.err = S.err || []).push(name + ":" + e.message); }
      return r;
    };
  };
  wrap("shaderSource", (c, a) => { c.shaders.set(a[0], { src: a[1] }); });
  wrap("attachShader", (c, a) => {
    const i = c.pinfo.get(a[0]) || c.pinfo.set(a[0], { sh: [] }).get(a[0]);
    i.sh.push(a[1]);
  });
  wrap("linkProgram", (c, a) => {
    const i = c.pinfo.get(a[0]);
    if (!i) return;
    Promise.all(i.sh.map((s) => hash(c.shaders.get(s).src))).then((h) => {
      i.key = h.join("+");
      S.progs[i.key] = { vs: h[0], fs: h[1], ctx: c.id };
    });
  });
  wrap("getUniformLocation", (c, a, r) => { if (r) c.locs.set(r, { p: a[0], n: a[1] }); });
  wrap("useProgram", (c, a) => { c.prog = a[0]; });
  wrap("bindFramebuffer", (c, a) => { c.fbo = a[1]; });
  wrap("framebufferTexture2D", (c, a) => {
    const f = c.fbinfo.get(c.fbo) || c.fbinfo.set(c.fbo, {}).get(c.fbo);
    f[a[1]] = c.texinfo.get(a[3]) || "tex";
  });
  wrap("createTexture", (c, a, r) => { c.texinfo.set(r, "t" + (S.tid = (S.tid || 0) + 1)); });
  wrap("activeTexture", (c, a) => { c.unit = a[0] - 0x84c0; });
  wrap("bindTexture", (c, a) => {
    c.tex[c.unit + ":" + a[0]] = a[1] ? c.texinfo.get(a[1]) || "?" : null;
  });
  wrap("viewport", (c, a) => { c.vp = a.slice(); });
  wrap("enable", (c, a) => { c.enabled[a[0]] = 1; });
  wrap("disable", (c, a) => { c.enabled[a[0]] = 0; });
  wrap("blendFunc", (c, a) => { c.blend = [a[0], a[1], a[0], a[1]]; });
  wrap("blendFuncSeparate", (c, a) => { c.blend = a.slice(); });
  wrap("depthFunc", (c, a) => { c.depthFunc = a[0]; });
  wrap("depthMask", (c, a) => { c.depthMask = a[0]; });
  wrap("colorMask", (c, a) => { c.colorMask = a.slice(); });
  wrap("bindVertexArray", (c, a) => { c.vao = a[0]; if (!c.vaoAttrs.has(a[0])) c.vaoAttrs.set(a[0], {}); });
  wrap("vertexAttribPointer", (c, a) => {
    const m = c.vaoAttrs.get(c.vao) || c.vaoAttrs.set(c.vao, {}).get(c.vao);
    m[a[0]] = { size: a[1], type: a[2], norm: a[3], stride: a[4], off: a[5] };
  });
  wrap("vertexAttribDivisor", (c, a) => {
    const m = c.vaoAttrs.get(c.vao) || c.vaoAttrs.set(c.vao, {}).get(c.vao);
    (m[a[0]] = m[a[0]] || {}).div = a[1];
  });

  const uni = (n, nf) => wrap(n, (c, a) => {
    const l = c.locs.get(a[0]);
    if (!l) return;
    const pi = c.pinfo.get(l.p);
    const key = (pi && pi.key) || "pending";
    let v = a[1];
    if (n.startsWith("uniformMatrix")) v = a[2];
    else if (!n.endsWith("v")) v = a.slice(1);
    if (v && v.length === undefined) v = [v];
    v = Array.from(v || []).slice(0, 32).map((x) => +(+x).toFixed(5));
    (S.uniforms[key] = S.uniforms[key] || {})[l.n] = v;
  });
  ["uniform1f","uniform2f","uniform3f","uniform4f","uniform1i","uniform1fv","uniform2fv","uniform3fv","uniform4fv","uniform1iv","uniformMatrix4fv","uniformMatrix3fv"].forEach((n) => uni(n));

  const draw = (n) => wrap(n, (c, a) => {
    if (S.frame.length >= S.cap) return;
    const pi = c.pinfo.get(c.prog);
    const bound = {};
    for (const k in c.tex) if (c.tex[k]) bound[k] = c.tex[k];
    S.frame.push({
      i: S.frame.length, ctx: c.id, call: n, args: a.slice(0, 5),
      prog: pi && pi.key, fbo: c.fbo ? c.fbo.__id || (c.fbo.__id = "f" + (S.fid = (S.fid || 0) + 1)) : null,
      fbAtt: c.fbo ? c.fbinfo.get(c.fbo) : null, vp: c.vp,
      blend: c.enabled[0x0be2] ? c.blend : 0, depth: c.enabled[0x0b71] ? [c.depthFunc, c.depthMask] : 0,
      cull: c.enabled[0x0b44] ? 1 : 0, tex: bound, attrs: c.vaoAttrs.get(c.vao),
    });
  });
  ["drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced","drawRangeElements"].forEach(draw);

  const raf = window.requestAnimationFrame.bind(window);
  let lastT = -1;
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (t !== lastT) {
      lastT = t;
      if (S.frame.length) { S.last = S.frame; S.frameNo++; S.frame = []; }
    }
    cb(t);
  });

  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    const log = (e) => S.audio.length < 4000 && S.audio.push(Object.assign({ t: +performance.now().toFixed(0) }, e));
    let nid = 0;
    const tag = (n) => n.__aid || (n.__aid = (n.constructor.name[0] + ++nid));
    const pcs = AC.prototype;
    const w = (name, fn) => { const o = pcs[name]; pcs[name] = function (...a) { const r = o.apply(this, a); try { fn.call(this, a, r); } catch (e) {} return r; }; };
    w("decodeAudioData", (a) => log({ ev: "decode", bytes: a[0] && a[0].byteLength }));
    const oc = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...x) {
      const r = oc.call(this, d, ...x);
      try {
        (S.actx = S.actx || new Set()).add(this.context);
        if (d === this.context.destination) {
          log({ ev: "connect->destination", from: this.constructor.name, id: this.__aid });
          if (!this.context.__an) { const an = this.context.createAnalyser(); an.fftSize = 2048; oc.call(this, an); this.context.__an = an; S.an = an; }
          else oc.call(this, this.context.__an);
        }
      } catch (e) {}
      return r;
    };
    S.rms = () => { if (!S.an) return null; const b = new Float32Array(S.an.fftSize); S.an.getFloatTimeDomainData(b); let s = 0, pk = 0; for (const v of b) { s += v * v; pk = Math.max(pk, Math.abs(v)); } return { rms: +Math.sqrt(s / b.length).toFixed(5), peak: +pk.toFixed(4) }; };
    w("createMediaElementSource", (a) => log({ ev: "mediaElementSource", src: (a[0].currentSrc || "").split("/").pop() }));
    w("createBiquadFilter", (a, r) => { tag(r); for (const prm of ["frequency", "Q", "gain"]) { for (const m of ["setValueAtTime","linearRampToValueAtTime","setTargetAtTime","exponentialRampToValueAtTime"]) { const o = r[prm][m].bind(r[prm]); r[prm][m] = (...y) => { log({ ev: "filter." + prm, id: tag(r), m, v: y.map((q) => +(+q).toFixed(2)) }); return o(...y); }; } } });
    w("createBufferSource", (a, r) => {
      const s = r; tag(s);
      const st0 = s.start;
      s.start = function (...x) { log({ ev: "start", id: tag(s), dur: s.buffer && +s.buffer.duration.toFixed(3), len: s.buffer && s.buffer.length, loop: s.loop, rate: s.playbackRate.value }); return st0.apply(s, x); };
      const sp = s.stop;
      s.stop = function (...x) { log({ ev: "stop", id: tag(s) }); return sp.apply(s, x); };
    });
    w("createGain", (a, r) => {
      tag(r);
      for (const m of ["setValueAtTime","linearRampToValueAtTime","exponentialRampToValueAtTime","setTargetAtTime"]) {
        const o = r.gain[m].bind(r.gain);
        r.gain[m] = (...x) => { log({ ev: "gain", id: tag(r), m, v: x.map((q) => +(+q).toFixed(3)) }); return o(...x); };
      }
    });
    w("resume", () => log({ ev: "ctx.resume" }));
    const pl = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { log({ ev: "media.play", src: (this.currentSrc || this.src || "").split("/").pop(), loop: this.loop, vol: this.volume, muted: this.muted }); return pl.apply(this, arguments); };
    const _Audio = window.Audio;
    window.Audio = function (...a) { const e = new _Audio(...a); log({ ev: "new Audio", src: String(a[0] || "").split("/").pop() }); return e; };
  }
})();
