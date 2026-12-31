// Sayfanın kullandığı kodu (tahmin.js + model.js) 10.000 test resminde çalıştırır.
//   node egitim/sayfa_sina.js
// Çıkan doğruluk raporla.py'ninkiyle aynı olmalı; değilse iki taraf farklı hesaplıyor demektir.
const fs = require('node:fs');
const path = require('node:path');

const kok = path.join(__dirname, '..');
const { agKur } = require(path.join(kok, 'tahmin.js'));
const tahmin = agKur(require(path.join(kok, 'model', 'model.js')));
const resim = fs.readFileSync(path.join(kok, 'veri', 't10k-images-idx3-ubyte')).subarray(16);
const etiket = fs.readFileSync(path.join(kok, 'veri', 't10k-labels-idx1-ubyte')).subarray(8);

let dogru = 0;
const basla = performance.now();
for (let n = 0; n < etiket.length; n++) {
  const p = tahmin(Float32Array.from(resim.subarray(n * 784, (n + 1) * 784), (v) => v / 255));
  dogru += p.indexOf(Math.max(...p)) === etiket[n];
}
const sure = (performance.now() - basla) / etiket.length;
console.log(`${etiket.length} resimde ${dogru} doğru (${(dogru / etiket.length).toFixed(4)}), tahmin başına ${sure.toFixed(2)} ms`);
