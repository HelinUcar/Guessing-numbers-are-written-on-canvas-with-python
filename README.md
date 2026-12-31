# Kara Tahta: çizdiğin rakamı tahmin eder

Tahtaya fareyle ya da parmağınla bir rakam yazarsın, küçük bir yapay sinir ağı daha sen çizerken ne yazdığını tahmin eder. Modeli Python eğitir, tahmin tarayıcıda yapılır; çizimin hiçbir yere gönderilmez.

*Draw a digit on the chalkboard and a small neural network guesses it as you write. Trained in Python with NumPy, runs entirely in the browser. The page itself is available in Turkish and English.*

**[Hemen dene / Try it live](https://helinucar.github.io/Guessing-numbers-are-written-on-canvas-with-python/)**

![Tahtaya yazılmış 3, yanında tahmin ve 0-9 olasılık çubukları](gorsel/masaustu.jpg)

## Çalıştır

[Canlı sayfayı](https://helinucar.github.io/Guessing-numbers-are-written-on-canvas-with-python/) aç ya da depoyu indirip `index.html` dosyasına çift tıkla. Kurulum gerekmez.

## Neler var

- Çizerken canlı tahmin ve her rakam için olasılık çubuğu
- **Modelin gördüğü:** çiziminin 28 × 28 karelik hâli; yanlış tahminin nedeni çoğu zaman burada görünür
- **Doğru bildin / Yanlış bildin:** sayfa o sekmedeki isabetleri çetele tutar
- Geri alma, silme, boş tahta ve çok küçük çizim uyarısı
- Türkçe ve İngilizce, telefon ekranına uygun

<img src="gorsel/telefon.jpg" width="260" alt="Telefon görünümü: tahtada 5, altında tahmin ve çubuklar">

## Ödevden bugüne

Bu proje 2022'de bir üniversite ödeviydi: PyQt5 penceresi ve SVM modeli. Bu depodaki sürüm sıfırdan yazıldı. İkisi de aynı 10.000 MNIST test resminde ölçüldü:

| | Ödev (SVM) | Bu sürüm (CNN) |
| --- | --- | --- |
| Doğruluk | %94,17 | **%99,41** |
| Yanlış bilinen resim | 583 | **59** |
| 7 yazılıp 1 denilen | 13 | **1** |

Asıl fark rakam tahtanın her yerine, her boyda yazılınca çıkıyor. 2.000 test resmi 300 × 300'lük tuvale yerleştirilince:

| Rakamın boyu ve yeri | Ödev | Bu sürüm |
| --- | --- | --- |
| Büyük, ortada | %93,0 | **%99,4** |
| Orta boy, rastgele yerde | %23,7 | **%99,4** |
| Küçük, rastgele yerde | %10,5 | **%99,5** |

Ödev bütün tuvali 28 × 28'e küçültüyordu; rakam küçükse ya da kenardaysa model onu tanıyamıyordu. Yeni sürüm önce rakamı kırpar, 20 kareye ölçekler ve ağırlık merkezine göre ortalar. MNIST resimleri de böyle hazırlanmıştır.

**Nerede yanılıyor?** Kancalı 1'i eğik yazınca bazen 7 sanıyor. Test resimlerinde en çok 9 ile 4'ü ve 5 ile 3'ü karıştırıyor. Rakam olmayan bir şey çizersen de bir rakam söyler.

![Yeni modelin karışıklık matrisi](rapor/yeni-model.png)

Rakam rakam sonuçlar: [yeni model](rapor/yeni-model.txt), [ödevdeki SVM](rapor/odev-svm.txt). Ödevin kendi raporu: [2022 raporu](rapor/2022/README.md).

## Modeli kendin eğit

Python 3.10 ya da üstü gerekir. MNIST verisi ilk çalıştırmada kendiliğinden iner.

```
pip install -r requirements.txt
python egitim/egit.py         # 12 tur, yaklaşık 4 dakika; model/model.js dosyasını yazar
python egitim/raporla.py      # sınıflandırma raporu ve karışıklık matrisi
python egitim/raporla.py --svm    # ödevdeki SVM'i de eğitip karşılaştırır, yaklaşık 10 dakika
node egitim/sayfa_sina.js     # aynı testi sayfanın JavaScript koduyla yapar
```

| Dosya | Görevi |
| --- | --- |
| `egitim/ag.py` | Yalnız NumPy ile yazılmış sinir ağı: tahmin ve öğrenme adımı |
| `egitim/egit.py` | Resimleri döndürüp kaydırarak çoğaltır, ağı eğitir, kaydeder |
| `egitim/raporla.py` | Sınıflandırma raporu ve karışıklık matrisi |
| `tahmin.js` | Çizimi 28 × 28'e hazırlar, ağı tarayıcıda çalıştırır |
| `uygulama.js` | Tahta, çubuklar, karne, dil |

## Kaynaklar

- Ödevin fikri ve ilk kodu [ardaakdere/HandwrittenDigitRecognizer](https://github.com/ardaakdere/HandwrittenDigitRecognizer) projesinden geliyordu; o kod bu depoda yok.
- Veri: MNIST (Yann LeCun, Corinna Cortes, Christopher Burges)
- Yazı tipi: Playpen Sans, [SIL Open Font License](font/OFL.txt)
