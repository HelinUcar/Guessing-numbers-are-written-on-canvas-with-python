// Çizgileri 28x28 resme çevirir ve ağı çalıştırır. Sayfadan bağımsızdır, Node'da da çalışır.
(function (kok) {
  'use strict';

  const N = 28;
  const RAKAM = 20; // MNIST'te rakam 20 piksellik kutuya sığar, kalan kenar boşluktur
  const KALEM = 2.4; // 28x28 ölçeğinde çizgi kalınlığı

  // Noktanın a-b doğru parçasına uzaklığı
  function uzaklik(px, py, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const boy = dx * dx + dy * dy;
    const t = boy ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / boy)) : 0;
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }

  function boya(cizgiler) {
    const r = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let d = Infinity;
        for (const c of cizgiler) {
          if (c.length === 1) d = Math.min(d, uzaklik(x + 0.5, y + 0.5, c[0], c[0]));
          for (let i = 1; i < c.length; i++) d = Math.min(d, uzaklik(x + 0.5, y + 0.5, c[i - 1], c[i]));
        }
        r[y * N + x] = Math.max(0, Math.min(1, KALEM / 2 + 0.5 - d));
      }
    }
    return r;
  }

  /**
   * cizgiler: [[[x, y], ...], ...], koordinatlar tahta kenarına göre 0-1 arası.
   * Rakam nereye, ne büyüklükte yazılırsa yazılsın aynı boya getirilir ve ağırlık
   * merkezine göre ortalanır; MNIST resimleri de böyle hazırlanmıştır.
   * Boşsa null, okunamayacak kadar küçükse 'kucuk' döner.
   */
  function hazirla(cizgiler) {
    const hepsi = cizgiler.flat();
    if (!hepsi.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of hepsi) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const kenar = Math.max(x1 - x0, y1 - y0);
    if (kenar < 0.06) return 'kucuk';
    const olcek = (RAKAM - KALEM) / kenar;
    const yerlestir = (kx, ky) => cizgiler.map((c) => c.map(([x, y]) => [
      (x - (x0 + x1) / 2) * olcek + N / 2 + kx,
      (y - (y0 + y1) / 2) * olcek + N / 2 + ky,
    ]));

    const ilk = boya(yerlestir(0, 0));
    let toplam = 0, mx = 0, my = 0;
    for (let i = 0; i < ilk.length; i++) {
      toplam += ilk[i];
      mx += ilk[i] * ((i % N) + 0.5);
      my += ilk[i] * (Math.floor(i / N) + 0.5);
    }
    const sinirla = (v) => Math.max(-4, Math.min(4, v)); // rakam resmin dışına taşmasın
    return boya(yerlestir(sinirla(N / 2 - mx / toplam), sinirla(N / 2 - my / toplam)));
  }

  function coz(katman) {
    const ham = atob(katman.veri);
    const w = new Float32Array(ham.length);
    for (let i = 0; i < ham.length; i++) w[i] = ((ham.charCodeAt(i) << 24) >> 24) * katman.olcek;
    return w;
  }

  // 5x5 süzgeçler, ReLU ve 2x2 havuz. Dizi sırası: yükseklik, genişlik, kanal.
  function evrisim(x, boy, kanal, w, b) {
    const cikis = b.length;
    const ic = boy - 4;
    const yari = ic / 2;
    const r = new Float32Array(yari * yari * cikis); // sıfırdan başlaması ReLU yerine geçer
    for (let y = 0; y < ic; y++) {
      for (let s = 0; s < ic; s++) {
        const hedef = ((y >> 1) * yari + (s >> 1)) * cikis;
        const top = Float32Array.from(b);
        for (let c = 0; c < kanal; c++) {
          for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) {
              const v = x[((y + i) * boy + s + j) * kanal + c];
              if (!v) continue;
              const satir = (c * 25 + i * 5 + j) * cikis;
              for (let f = 0; f < cikis; f++) top[f] += v * w[satir + f];
            }
          }
        }
        for (let f = 0; f < cikis; f++) if (top[f] > r[hedef + f]) r[hedef + f] = top[f];
      }
    }
    return r;
  }

  function tam(x, w, b) {
    const r = Float32Array.from(b);
    for (let i = 0; i < x.length; i++) {
      if (x[i]) for (let j = 0; j < r.length; j++) r[j] += x[i] * w[i * r.length + j];
    }
    return r;
  }

  /** Modeli bir kez açar; dönen işlev 784 değerden 10 olasılık üretir. */
  function agKur(model) {
    const p = {};
    for (const ad in model) p[ad] = coz(model[ad]);
    return function (resim) {
      let x = evrisim(resim, 28, 1, p.e1w, p.e1b);
      x = evrisim(x, 12, 12, p.e2w, p.e2b);
      x = tam(x, p.t1w, p.t1b).map((v) => Math.max(0, v));
      const z = tam(x, p.t2w, p.t2b);
      const enb = Math.max(...z);
      const e = Array.from(z, (v) => Math.exp(v - enb));
      const t = e.reduce((a, v) => a + v, 0);
      return e.map((v) => v / t);
    };
  }

  const disari = { N, hazirla, agKur };
  if (typeof module !== 'undefined') module.exports = disari;
  else kok.Tahmin = disari;
})(globalThis);
