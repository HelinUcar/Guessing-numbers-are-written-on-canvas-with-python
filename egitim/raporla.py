"""Modeli 10.000 test resminde sınar; sınıflandırma raporunu ve karışıklık matrisini yazar.

    python egitim/raporla.py          yalnız sayfadaki model
    python egitim/raporla.py --svm    ödevdeki SVM'i de eğitip karşılaştırır (yaklaşık 10 dakika)
    python egitim/raporla.py --svm svm.pkl   daha önce eğitilip kaydedilmiş SVM'i kullanır

Çıktılar rapor/ klasörüne gider.
"""
import argparse
import pickle
from pathlib import Path

import matplotlib
import numpy as np
from sklearn.metrics import ConfusionMatrixDisplay, classification_report, confusion_matrix

import ag
from egit import yukle
from veri import oku

matplotlib.use("Agg")  # pencere açmadan dosyaya çiz
import matplotlib.pyplot as plt  # noqa: E402

CIKTI = Path(__file__).resolve().parent.parent / "rapor"


def odev_svm(kayitli):
    """2022'deki ödevin ayarı: SVC, gamma=0.001. Seyrek matris belleği korur."""
    from scipy.sparse import csr_matrix, vstack
    from sklearn.svm import SVC

    def hazirla(resimler):
        parcalar = [csr_matrix(resimler[i:i + 5000].reshape(-1, 784) / 255.0) for i in range(0, len(resimler), 5000)]
        return vstack(parcalar, format="csr")

    if kayitli:
        with open(kayitli, "rb") as f:
            model = pickle.load(f)  # yalnız kendi kaydettiğin dosyayı ver, pickle kod çalıştırabilir
    else:
        model = SVC(gamma=0.001, cache_size=300).fit(hazirla(oku("egitim_resim")), oku("egitim_etiket"))
    return model.predict(hazirla(oku("test_resim")))


def raporla(ad, baslik, gercek, tahmin):
    matris = confusion_matrix(gercek, tahmin)
    dogruluk = np.trace(matris) / matris.sum()
    metin = (
        f"{baslik}\n\n"
        f"{classification_report(gercek, tahmin, digits=3)}\n"
        f"Doğruluk: {dogruluk:.4f} ({matris.sum() - np.trace(matris)} yanlış / {matris.sum()} resim)\n"
        f"7 iken 1 denilen: {matris[7, 1]}, 1 iken 7 denilen: {matris[1, 7]}\n\n"
        f"Karışıklık matrisi (satır: gerçek rakam, sütun: tahmin)\n{matris}\n"
    )
    (CIKTI / f"{ad}.txt").write_text(metin, encoding="utf-8")
    print(metin)

    sekil, eksen = plt.subplots(figsize=(6.4, 6), layout="constrained")
    # Renk yalnız hataları göstersin; köşegen (doğrular) hepsini bastırıyor
    hatalar = matris * (1 - np.eye(10, dtype=int))
    ConfusionMatrixDisplay(hatalar).plot(ax=eksen, cmap="Greens", colorbar=False, include_values=False)
    for i in range(10):
        for j in range(10):
            koyu = i != j and matris[i, j] > hatalar.max() / 2
            eksen.text(j, i, matris[i, j], ha="center", va="center", fontsize=9,
                       color="white" if koyu else "#24473B" if matris[i, j] else "#B9C4BE",
                       fontweight="bold" if i == j else "normal")
    eksen.set(title=f"{baslik}\nDoğruluk %{dogruluk * 100:.2f}".replace(".", ","),
              xlabel="Tahmin", ylabel="Gerçek rakam")
    sekil.savefig(CIKTI / f"{ad}.png", dpi=150)
    plt.close(sekil)


def main():
    secenek = argparse.ArgumentParser()
    secenek.add_argument("--svm", nargs="?", const="", metavar="DOSYA", help="ödevdeki SVM'i de eğit (ya da dosyadan aç) ve raporla")
    svm = secenek.parse_args().svm
    CIKTI.mkdir(exist_ok=True)
    gercek = oku("test_etiket")
    raporla("yeni-model", "Yeni model (CNN)", gercek, ag.tahmin(yukle(), oku("test_resim")).argmax(1))
    if svm is not None:
        raporla("odev-svm", "Ödevdeki model (SVM, gamma=0.001)", gercek, odev_svm(svm))


if __name__ == "__main__":
    main()
