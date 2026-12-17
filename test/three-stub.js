/* three.js yerine gecen sahte kutuphane: sahneyi cizmez ama sayfanin TUM mantik kodunu (hediye, takim, HUD, grafik, kamera) calistirir. */
(() => {
  const mk = () => {
    const store = {};
    return new Proxy(function () {}, {
      get(t, k) { if (k in store) return store[k]; if (k === Symbol.toPrimitive) return () => 0; if (k === 'then') return undefined; return (store[k] = mk()); },
      set(t, k, v) { store[k] = v; return true; },
      apply() { return mk(); },
      construct() { return mk(); },
    });
  };
  class Color { constructor() { this.r = this.g = this.b = .5; } clone() { return new Color(); } multiplyScalar() { return this; } lerp() { return this; } getHexString() { return '5599cc'; } getHex() { return 0x5599cc; } set() { return this; } setHSL() { return this; } setHex() { return this; } setScalar() { return this; } }
  class Clock { constructor() { this.elapsedTime = 0; } getDelta() { this.elapsedTime += .016; return .016; } }
  class WebGLRenderer { constructor() { this.domElement = document.createElement('canvas'); this.shadowMap = {}; } setPixelRatio() {} setSize() {} render() { window.__frames = (window.__frames || 0) + 1; } }
  const base = { Color, Clock, WebGLRenderer };
  window.THREE = new Proxy(base, { get(t, k) { return k in t ? t[k] : function () { return mk(); }; } });
})();
