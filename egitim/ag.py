"""Yalnız NumPy ile yazılmış küçük bir evrişimli sinir ağı (CNN).

28x28 resim
  -> 12 süzgeç (5x5), ReLU, 2x2 en büyüğünü al   -> 12x12x12
  -> 24 süzgeç (5x5), ReLU, 2x2 en büyüğünü al   -> 4x4x24
  -> 64 nöron, ReLU
  -> 10 çıktı (0-9), softmax ile olasılığa çevrilir

Diziler (adet, yükseklik, genişlik, kanal) sırasındadır. tahmin.js aynı hesabı
aynı sırayla yapar; burada sıra değişirse orası da değişmelidir.
"""
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

K = 5  # süzgeç kenarı


def baslat(rng):
    p = {}
    for ad, giris, cikis in (("e1", K * K, 12), ("e2", 12 * K * K, 24), ("t1", 384, 64), ("t2", 64, 10)):
        p[ad + "w"] = rng.normal(0, np.sqrt(2 / giris), (giris, cikis)).astype(np.float32)
        p[ad + "b"] = np.zeros(cikis, np.float32)
    return p


def _pencereler(x):
    n, h, w, c = x.shape
    # (n, h-4, w-4, c, 5, 5) -> her satır bir pencere
    return sliding_window_view(x, (K, K), axis=(1, 2)).reshape(n * (h - K + 1) * (w - K + 1), c * K * K)


def _havuz(x):
    n, h, w, c = x.shape
    kutu = x.reshape(n, h // 2, 2, w // 2, 2, c)
    return kutu, kutu.max((2, 4))


def _havuz_geri(kutu, enb, g):
    maske = kutu == enb[:, :, None, :, None, :]
    maske = maske / maske.sum((2, 4), keepdims=True, dtype=np.float32)
    n, h, _, w, _, c = kutu.shape
    return (maske * g[:, :, None, :, None, :]).reshape(n, h * 2, w * 2, c)


def ileri(p, x):
    """x: (n, 28, 28, 1), 0-1 arası. Ham skorları ve geri yayılım için ara değerleri döner."""
    n = len(x)
    s1 = _pencereler(x)
    a1 = np.maximum(s1 @ p["e1w"] + p["e1b"], 0).reshape(n, 24, 24, -1)
    k1, h1 = _havuz(a1)
    s2 = _pencereler(h1)
    a2 = np.maximum(s2 @ p["e2w"] + p["e2b"], 0).reshape(n, 8, 8, -1)
    k2, h2 = _havuz(a2)
    d = h2.reshape(n, -1)
    t = np.maximum(d @ p["t1w"] + p["t1b"], 0)
    return t @ p["t2w"] + p["t2b"], (s1, a1, k1, h1, s2, a2, k2, h2, d, t)


def softmax(z):
    e = np.exp(z - z.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)


def geri(p, z, ara, y):
    """Çapraz entropi kaybını ve her ağırlığın gradyanını (düzeltme yönünü) döner."""
    s1, a1, k1, h1, s2, a2, k2, h2, d, t = ara
    n = len(y)
    g = softmax(z)
    kayip = -np.log(g[np.arange(n), y] + 1e-9).mean()
    g[np.arange(n), y] -= 1
    g /= n
    r = {"t2w": t.T @ g, "t2b": g.sum(0)}
    g = (g @ p["t2w"].T) * (t > 0)
    r["t1w"], r["t1b"] = d.T @ g, g.sum(0)
    g = _havuz_geri(k2, h2, (g @ p["t1w"].T).reshape(h2.shape)) * (a2 > 0)
    g = g.reshape(-1, g.shape[-1])
    r["e2w"], r["e2b"] = s2.T @ g, g.sum(0)
    # Pencerelere dağılan hatayı ilk katmanın çıktısında geri topla
    parca = (g @ p["e2w"].T).reshape(n, 8, 8, -1, K, K)
    g = np.zeros_like(h1)
    for i in range(K):
        for j in range(K):
            g[:, i:i + 8, j:j + 8] += parca[..., i, j]
    g = _havuz_geri(k1, h1, g) * (a1 > 0)
    g = g.reshape(-1, g.shape[-1])
    r["e1w"], r["e1b"] = s1.T @ g, g.sum(0)
    return kayip, r


def tahmin(p, resimler, parca=500):
    """0-255 arası resimleri küçük parçalar hâlinde işler, olasılıkları (n, 10) döner."""
    return np.concatenate([
        softmax(ileri(p, resimler[i:i + parca].astype(np.float32)[..., None] / 255)[0])
        for i in range(0, len(resimler), parca)
    ])
