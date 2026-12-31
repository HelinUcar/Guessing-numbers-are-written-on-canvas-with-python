"""MNIST el yazısı rakamlarını indirir ve okur (60.000 eğitim, 10.000 test)."""
import gzip
import urllib.request
from pathlib import Path

import numpy as np

KLASOR = Path(__file__).resolve().parent.parent / "veri"
ADRES = "https://ossci-datasets.s3.amazonaws.com/mnist/"
DOSYALAR = {
    "egitim_resim": ("train-images-idx3-ubyte", 16),
    "egitim_etiket": ("train-labels-idx1-ubyte", 8),
    "test_resim": ("t10k-images-idx3-ubyte", 16),
    "test_etiket": ("t10k-labels-idx1-ubyte", 8),
}


def oku(ad):
    """Dosya yoksa indirir. Resimler (adet, 28, 28), etiketler (adet,) olarak döner."""
    dosya, baslik = DOSYALAR[ad]
    yol = KLASOR / dosya
    if not yol.exists():
        KLASOR.mkdir(exist_ok=True)
        print("indiriliyor:", dosya)
        with urllib.request.urlopen(ADRES + dosya + ".gz", timeout=60) as yanit:
            yol.write_bytes(gzip.decompress(yanit.read()))
    dizi = np.fromfile(yol, np.uint8, offset=baslik)
    return dizi.reshape(-1, 28, 28) if "resim" in ad else dizi
