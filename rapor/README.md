# Raporlar

Üçü de 10.000 MNIST test resmiyle alındı.

| Rapor | Model | Doğruluk | Yanlış |
| --- | --- | --- | --- |
| [2022 ödev raporu](2022/README.md) | SVM | 0,94 | 583 |
| [Ödevdeki modelin yeniden ölçümü](odev-svm.txt) | SVM, aynı ayarla yeniden eğitildi | 0,9417 | 583 |
| [Yeni model](yeni-model.txt) | CNN | **0,9941** | **59** |

Yeniden ölçümün karışıklık matrisi 2022 raporundakiyle birebir aynı.

## Karışıklık matrisleri

Satır gerçek rakam, sütun modelin tahmini. Koyu yeşil kareler en sık yapılan yanlışlardır.

| Ödevdeki model | Yeni model |
| --- | --- |
| ![Ödevdeki SVM'in karışıklık matrisi](odev-svm.png) | ![Yeni modelin karışıklık matrisi](yeni-model.png) |

Yeniden üretmek için: `python egitim/raporla.py --svm`
