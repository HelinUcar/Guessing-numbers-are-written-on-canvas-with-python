"""Ağı eğitir ve sayfanın kullandığı model/model.js dosyasını yazar.

    python egitim/egit.py            (12 tur)
    python egitim/egit.py --tur 2    (hızlı deneme)
"""
import argparse
import base64
import json
import time
from pathlib import Path

import numpy as np

import ag
from veri import oku

MODEL = Path(__file__).resolve().parent.parent / "model" / "model.js"


def cesitle(x, rng):
    """Her resmi rastgele biraz döndürür, eğer, büyütür/küçültür ve kaydırır.

    İnsanlar fareyle MNIST'teki kadar düzgün yazmaz; ağ bu oynamalara alışır.
    x: (n, 28, 28) uint8 -> (n, 28, 28, 1) float32, 0-1 arası
    """
    n = len(x)
    aci = rng.uniform(-0.24, 0.24, n)  # en çok 14 derece
    egim = rng.uniform(-0.25, 0.25, n)
    ox, oy = rng.uniform(0.85, 1.15, (2, n))
    kx, ky = rng.uniform(-2, 2, (2, n))
    c, s = np.cos(aci), np.sin(aci)
    yy, xx = np.mgrid[:28, :28] - 13.5

    def al(d):
        return d[:, None, None]

    u = al(c / ox) * xx + al(s / ox + egim) * yy + al(kx) + 13.5
    v = al(-s / oy) * xx + al(c / oy) * yy + al(ky) + 13.5
    # Kenara iki boş piksel ekle, resmin dışına taşan noktalar oraya düşsün
    dolu = np.pad(x, ((0, 0), (2, 2), (2, 2))).astype(np.float32) / 255
    u, v = np.clip(u + 2, 0, 30.999), np.clip(v + 2, 0, 30.999)
    x0, y0 = u.astype(int), v.astype(int)
    fx, fy = (u - x0).astype(np.float32), (v - y0).astype(np.float32)
    i = np.arange(n)[:, None, None]
    ust = dolu[i, y0, x0] * (1 - fx) + dolu[i, y0, x0 + 1] * fx
    alt = dolu[i, y0 + 1, x0] * (1 - fx) + dolu[i, y0 + 1, x0 + 1] * fx
    return (ust * (1 - fy) + alt * fy)[..., None]


def kaydet(p):
    """Ağırlıkları 8 bitlik tam sayılara yuvarlayıp yazar; dosya dört kat küçülür."""
    katmanlar = {}
    for ad, w in p.items():
        olcek = float(np.abs(w).max() / 127) or 1.0
        q = np.round(w / olcek).astype(np.int8)
        katmanlar[ad] = {"olcek": olcek, "veri": base64.b64encode(q.tobytes()).decode()}
    MODEL.parent.mkdir(exist_ok=True)
    MODEL.write_text(
        "// egitim/egit.py yazdı, elle değiştirme.\n"
        f"const MODEL = {json.dumps(katmanlar)};\n"
        "if (typeof module !== 'undefined') module.exports = MODEL;\n",
        encoding="utf-8",
    )


def yukle():
    """model.js içindeki ağırlıkları Python'a geri okur (raporla.py kullanır)."""
    satir = MODEL.read_text(encoding="utf-8").splitlines()[1]
    katmanlar = json.loads(satir.removeprefix("const MODEL = ").removesuffix(";"))
    bos = ag.baslat(np.random.default_rng(0))
    return {
        ad: (np.frombuffer(base64.b64decode(k["veri"]), np.int8) * np.float32(k["olcek"])).reshape(bos[ad].shape)
        for ad, k in katmanlar.items()
    }


def main():
    secenek = argparse.ArgumentParser()
    secenek.add_argument("--tur", type=int, default=12)
    tur_sayisi = secenek.parse_args().tur

    rng = np.random.default_rng(7)
    x, y = oku("egitim_resim"), oku("egitim_etiket")
    # Son 5.000 resim eğitimde kullanılmaz, gidişatı izlemek için ayrılır
    x, y, dx, dy = x[:-5000], y[:-5000], x[-5000:], y[-5000:]

    p = ag.baslat(rng)
    m = {k: np.zeros_like(w) for k, w in p.items()}
    v = {k: np.zeros_like(w) for k, w in p.items()}
    yigin, adim = 64, 0
    toplam = tur_sayisi * (len(x) // yigin)
    for tur in range(1, tur_sayisi + 1):
        basla, kayiplar = time.time(), []
        sira = rng.permutation(len(x))
        for i in range(len(x) // yigin):
            sec = sira[i * yigin:(i + 1) * yigin]
            z, ara = ag.ileri(p, cesitle(x[sec], rng))
            kayip, g = ag.geri(p, z, ara, y[sec])
            kayiplar.append(kayip)
            # Adam yöntemi: adım boyu eğitim boyunca yavaşça sıfıra iner
            adim += 1
            hiz = 0.001 * (1 + np.cos(np.pi * adim / toplam))
            for k in p:
                m[k] = 0.9 * m[k] + 0.1 * g[k]
                v[k] = 0.999 * v[k] + 0.001 * g[k] ** 2
                duzeltme = (m[k] / (1 - 0.9 ** adim)) / (np.sqrt(v[k] / (1 - 0.999 ** adim)) + 1e-8)
                p[k] -= (hiz * duzeltme).astype(np.float32)
        dogru = (ag.tahmin(p, dx).argmax(1) == dy).mean()
        print(f"tur {tur:2d}  kayıp {np.mean(kayiplar):.4f}  ayrılan 5.000 resimde doğruluk {dogru:.4f}  "
              f"{time.time() - basla:.0f} sn", flush=True)

    kaydet(p)
    print(f"{MODEL.name} yazıldı, {MODEL.stat().st_size / 1024:.0f} KB. Sırada: python egitim/raporla.py")


if __name__ == "__main__":
    main()
