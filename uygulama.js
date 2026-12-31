'use strict';

// Rakamın okunuşuna uyan soru eki: sıfır mı, bir mi, üç mü, dokuz mu
const SORU_EKI = ['mı', 'mi', 'mi', 'mü', 'mü', 'mi', 'mı', 'mi', 'mi', 'mu'];

const METIN = {
  tr: {
    baslik: 'Bir rakam yaz, ne olduğunu bileyim',
    sekme: 'Kara Tahta: çizdiğin rakamı tahmin eder',
    ipucu: 'Fareyle ya da parmağınla buraya yaz',
    goz: 'Modelin gördüğü, 28 × 28 kare',
    dogru: 'Doğru bildin',
    yanlis: 'Yanlış bildin',
    hangisi: 'Hangi rakamdı?',
    sil: 'Tahtayı sil',
    geri: 'Geri al',
    tuval: 'Çizim alanı. Fare ya da parmakla bir rakam yaz.',
    bos: 'Tahta boş.\nBir rakam yazınca tahminim burada görünür.',
    zatenBos: 'Tahta zaten boş.\nÖnce bir rakam yaz.',
    kucuk: 'Bunu okuyamadım.\nBiraz daha büyük yaz.',
    yuzde: (y) => `%${y}`,
    emin: (r, y) => `Bence bu ${r}.\n%${y} eminim.`,
    kararsiz: (r, i) => `${r} ${SORU_EKI[r]}, ${i} ${SORU_EKI[i]}?\nEmin değilim.`,
    skorDogru: 'Bunu da bildim.',
    skorYanlis: (g, t) => `Sen ${g} yazdın, ben ${t} dedim.`,
    skor: (n, d, y) => `${n} denemede ${d} isabet, %${y}`,
  },
  en: {
    baslik: "Write a digit and I'll guess it",
    sekme: 'Chalkboard: guesses the digit you draw',
    ipucu: 'Write here with your mouse or finger',
    goz: 'What the model sees, 28 × 28',
    dogru: 'You got it',
    yanlis: 'Wrong guess',
    hangisi: 'Which digit was it?',
    sil: 'Wipe the board',
    geri: 'Undo',
    tuval: 'Drawing area. Write a digit with your mouse or finger.',
    bos: 'The board is empty.\nWrite a digit and my guess appears here.',
    zatenBos: 'The board is already empty.\nWrite a digit first.',
    kucuk: "I couldn't read that.\nWrite it a little bigger.",
    yuzde: (y) => `${y}%`,
    emin: (r, y) => `I think it's ${r}.\nI'm ${y}% sure.`,
    kararsiz: (r, i) => `Is it ${r} or ${i}?\nI'm not sure.`,
    skorDogru: 'Got that one.',
    skorYanlis: (g, t) => `You wrote ${g}, I said ${t}.`,
    skor: (n, d, y) => `${d} right out of ${n}, ${y}%`,
  },
};

// Cevabı tahtaya "yazmak" için rakamların çizgileri (100 x 140 kutu)
const EL = [
  ['M52 12C14 10 12 130 50 129C90 128 88 14 50 12'],
  ['M30 40L56 12L55 129'],
  ['M18 42C22 4 84 2 78 46C74 76 38 98 16 127L86 124'],
  ['M20 24C44 0 84 14 74 44C69 60 54 64 40 65C70 63 90 82 79 108C68 135 30 135 16 112'],
  ['M60 12L14 91L90 88', 'M67 56L64 130'],
  ['M80 13L32 15L26 63C50 46 86 58 83 92C80 131 36 137 16 114'],
  ['M70 12C34 34 14 72 21 100C28 135 80 134 81 98C80 65 34 62 23 94'],
  ['M16 17L84 15C66 50 50 88 42 130'],
  ['M74 32C60 2 20 12 26 42C32 67 84 70 81 102C78 135 18 136 19 102C20 72 76 62 74 32'],
  ['M79 40C72 3 19 8 21 44C24 79 73 76 79 38C81 74 75 104 64 130'],
];

const $ = (secici) => document.querySelector(secici);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
const olasiliklar = Tahmin.agKur(MODEL);

let cizgiler = []; // [[[x, y], ...], ...], x ve y tuval genişliğine bölünmüş
let silinen = null; // "Geri al" son silmeyi de geri getirir
let aktif = null; // çizilmekte olan çizginin parmak/fare kimliği
let sonuc = null; // { rakam, ikinci, p }
let uyari = 'bos';
let dil = 'tr';
let karne = { n: 0, d: 0, son: null };

// Tarayıcı saklamayı engellerse sayfa yine çalışsın
function sakla(depo, ad, deger) {
  try {
    if (deger === undefined) return window[depo].getItem(ad);
    window[depo].setItem(ad, deger);
  } catch { /* gizli pencere */ }
  return null;
}

/* Tebeşir dokusu: rastgele aşınmış küçük bir kare, desen olarak tekrarlanır */
const doku = document.createElement('canvas');
doku.width = doku.height = 192;
function dokuBoya(renk) {
  const c = document.createElement('canvas');
  c.width = c.height = doku.width;
  const k = c.getContext('2d');
  k.drawImage(doku, 0, 0);
  k.globalCompositeOperation = 'source-in';
  k.fillStyle = renk;
  k.fillRect(0, 0, c.width, c.height);
  return c;
}
{
  const k = doku.getContext('2d');
  const B = doku.width;
  const veri = k.createImageData(B, B);
  // İnce toz ile 4 piksellik iri aşınmanın karışımı; yalnız ikisi üst üste gelince boşluk oluşur
  const iri = Array.from({ length: (B / 4) ** 2 }, Math.random);
  for (let i = 0; i < B * B; i++) {
    const asinma = iri[Math.floor(i / B / 4) * (B / 4) + Math.floor((i % B) / 4)];
    const toz = Math.random();
    veri.data[i * 4 + 3] = asinma < 0.3 && toz < 0.45 ? 60 + toz * 200 : 195 + toz * 60;
  }
  k.putImageData(veri, 0, 0);
}
const beyaz = dokuBoya('#f3f1e4');
const sari = dokuBoya('#f5d66b');
document.documentElement.style.setProperty('--doku', `url(${doku.toDataURL()})`);

/* Çizim alanı */
const tuval = $('#tuval');
const kalem = tuval.getContext('2d');
const iz = document.createElement('canvas'); // silinen yazılardan kalan silik iz

function boyutla() {
  const oran = Math.min(devicePixelRatio || 1, 2);
  const { width, height } = tuval.getBoundingClientRect();
  tuval.width = iz.width = Math.round(width * oran);
  tuval.height = iz.height = Math.round(height * oran);
  ciz();
}

function ciz() {
  const w = tuval.width;
  kalem.clearRect(0, 0, w, tuval.height);
  kalem.drawImage(iz, 0, 0);
  kalem.strokeStyle = kalem.createPattern(beyaz, 'repeat');
  kalem.lineCap = kalem.lineJoin = 'round';
  kalem.lineWidth = Math.min(w, tuval.height) * 0.042;
  for (const c of cizgiler) {
    kalem.beginPath();
    kalem.moveTo(c[0][0] * w, c[0][1] * w);
    // Noktaların ortasından geçen eğri, hızlı çizimde köşeleri yumuşatır
    for (let i = 1; i < c.length - 1; i++) {
      const [x, y] = c[i];
      kalem.quadraticCurveTo(x * w, y * w, ((x + c[i + 1][0]) / 2) * w, ((y + c[i + 1][1]) / 2) * w);
    }
    const son = c[c.length - 1];
    kalem.lineTo(son[0] * w, son[1] * w);
    kalem.stroke();
  }
}

function izBirak() {
  const k = iz.getContext('2d');
  k.globalCompositeOperation = 'destination-out'; // eski izler giderek kaybolur
  k.globalAlpha = 0.45;
  k.fillRect(0, 0, iz.width, iz.height);
  k.globalCompositeOperation = 'source-over';
  k.globalAlpha = 0.02;
  const kay = iz.width * 0.006;
  for (let i = -3; i <= 3; i++) k.drawImage(tuval, i * kay, i * kay * 0.4);
}

function nokta(e) {
  const k = tuval.getBoundingClientRect();
  return [(e.clientX - k.left) / k.width, (e.clientY - k.top) / k.width];
}

tuval.addEventListener('pointerdown', (e) => {
  if (aktif !== null || e.button) return;
  aktif = e.pointerId;
  tuval.setPointerCapture(aktif);
  silinen = null;
  cizgiler.push([nokta(e)]);
  secimiKapat();
  sirala();
});
tuval.addEventListener('pointermove', (e) => {
  if (e.pointerId !== aktif) return;
  const ara = e.getCoalescedEvents?.() ?? [];
  const c = cizgiler[cizgiler.length - 1];
  for (const o of ara.length ? ara : [e]) {
    const n = nokta(o);
    const s = c[c.length - 1];
    if (Math.hypot(n[0] - s[0], n[1] - s[1]) > 0.004) c.push(n);
  }
  sirala();
});
for (const olay of ['pointerup', 'pointercancel']) {
  tuval.addEventListener(olay, (e) => {
    if (e.pointerId !== aktif) return;
    aktif = null;
    guncelle();
    $('#duyuru').textContent = $('#soz').textContent;
  });
}

let bekleyen = false;
function sirala() {
  if (bekleyen) return;
  bekleyen = true;
  requestAnimationFrame(() => { bekleyen = false; guncelle(); });
}

/* Tahmin */
function guncelle(bosUyari = 'bos') {
  ciz();
  const resim = Tahmin.hazirla(cizgiler);
  const okunur = resim && resim !== 'kucuk';
  if (okunur) {
    const p = olasiliklar(resim);
    const sira = p.map((_, i) => i).sort((a, b) => p[b] - p[a]);
    sonuc = { rakam: sira[0], ikinci: sira[1], p };
  } else {
    sonuc = null;
    // Çizgi henüz yeni başladıysa "küçük" diye uyarma
    uyari = resim === 'kucuk' && aktif === null ? 'kucuk' : bosUyari;
  }
  gozuCiz(okunur ? resim : null);
  yaz();
}

function gozuCiz(resim) {
  const k = $('#goz').getContext('2d');
  k.clearRect(0, 0, 28, 28);
  if (!resim) return;
  const v = k.createImageData(28, 28);
  resim.forEach((d, i) => v.data.set([243, 241, 228, d * 255], i * 4));
  k.putImageData(v, 0, 0);
}

function yaz() {
  const m = METIN[dil];
  document.body.classList.toggle('dolu', cizgiler.length > 0);
  document.body.classList.toggle('tahminli', !!sonuc);

  // Emin olunsa da %100 yazma: model yanılabilir
  const yuvarla = (v) => Math.min(99, Math.round(v * 100));
  if (!sonuc) $('#soz').textContent = m[uyari];
  else if (sonuc.p[sonuc.rakam] < 0.7) $('#soz').textContent = m.kararsiz(sonuc.rakam, sonuc.ikinci);
  else $('#soz').textContent = m.emin(sonuc.rakam, yuvarla(sonuc.p[sonuc.rakam]));

  $('#cubuklar').childNodes.forEach((li, i) => {
    const v = sonuc ? sonuc.p[i] : 0;
    li.className = sonuc?.rakam === i ? 'birinci' : '';
    li.querySelector('b').style.transform = `scaleX(${v})`;
    li.lastChild.textContent = sonuc ? m.yuzde(yuvarla(v)) : '';
  });
  cevabiYaz(sonuc ? sonuc.rakam : null);
}

let yazilan = null;
let kare = 0;
function cevabiYaz(rakam) {
  if (rakam === yazilan) return;
  yazilan = rakam;
  cancelAnimationFrame(kare);
  if (rakam === null) return;
  const t = $('#rakam');
  t.width = 200;
  t.height = 280;
  const k = t.getContext('2d');
  const yollar = EL[rakam].map((d) => {
    const yol = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    yol.setAttribute('d', d);
    return { d: new Path2D(d), boy: yol.getTotalLength() };
  });
  const tum = yollar.reduce((a, y) => a + y.boy, 0);
  const basla = performance.now();
  const adim = (simdi) => {
    let kalan = azHareket.matches ? tum : Math.min(1, Math.max(0, simdi - basla) / 260) * tum;
    const bitti = kalan >= tum;
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.clearRect(0, 0, t.width, t.height);
    k.scale(2, 2);
    k.strokeStyle = k.createPattern(sari, 'repeat');
    k.lineWidth = 10;
    k.lineCap = k.lineJoin = 'round';
    for (const y of yollar) {
      if (kalan <= 0) break;
      k.setLineDash([Math.min(kalan, y.boy) + 0.01, 1000]);
      k.stroke(y.d);
      kalan -= y.boy;
    }
    if (!bitti) kare = requestAnimationFrame(adim);
  };
  adim(basla);
}

/* Silme ve geri alma */
function sil() {
  if (!cizgiler.length) return guncelle('zatenBos');
  izBirak();
  silinen = cizgiler;
  cizgiler = [];
  secimiKapat();
  guncelle();
}
function geriAl() {
  if (cizgiler.length) cizgiler.pop();
  else if (silinen) [cizgiler, silinen] = [silinen, null];
  secimiKapat();
  guncelle();
}
$('#sil').addEventListener('click', sil);
$('#geri').addEventListener('click', geriAl);
addEventListener('keydown', (e) => {
  if (aktif !== null) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); geriAl(); }
  else if (e.key === 'Delete' || e.key === 'Escape') sil();
});

/* Karne: isabetler yalnız bu sekmede tutulur, hiçbir yere gönderilmez */
function secimiKapat() {
  $('#secim').hidden = true;
  $('#cetele').hidden = $('#skor').hidden = false;
  $('#yanlis').setAttribute('aria-expanded', 'false');
}
function notAl(gercek) {
  if (!sonuc) return;
  const dogru = gercek === sonuc.rakam;
  karne = { n: karne.n + 1, d: karne.d + dogru, son: dogru ? null : [gercek, sonuc.rakam] };
  sakla('sessionStorage', 'karne', JSON.stringify(karne));
  sil();
  silinen = null; // aynı çizim iki kez sayılmasın
  karneyiYaz();
}
function karneyiYaz() {
  const { n, d, son } = karne;
  const m = METIN[dil];
  $('#skor').textContent = n
    ? `${son ? m.skorYanlis(...son) : m.skorDogru} ${m.skor(n, d, Math.round((d / n) * 100))}`
    : '';
  // Her isabet bir çentik, beşincisi öncekilerin üstünü çizer
  const gorunen = Math.min(d, 25);
  let yol = '';
  for (let i = 0; i < gorunen; i++) {
    const x = Math.floor(i / 5) * 46 + 6;
    yol += i % 5 === 4 ? `M${x - 5} 25L${x + 29} 8` : `M${x + (i % 5) * 8} 4l${(i % 3) - 1} 25`;
  }
  $('#cetele').innerHTML = gorunen ? `<svg viewBox="0 0 230 33" width="230"><path d="${yol}"/></svg>` : '';
}
$('#dogru').addEventListener('click', () => notAl(sonuc?.rakam));
$('#yanlis').addEventListener('click', () => {
  if (!$('#secim').hidden) return secimiKapat();
  $('#secim').hidden = false;
  $('#cetele').hidden = $('#skor').hidden = true;
  $('#yanlis').setAttribute('aria-expanded', 'true');
  for (const t of $('#tuslar').children) t.disabled = Number(t.textContent) === sonuc?.rakam;
});

/* Dil */
function dilSec(yeni) {
  dil = yeni;
  sakla('localStorage', 'dil', dil);
  const m = METIN[dil];
  document.documentElement.lang = dil;
  document.title = m.sekme;
  for (const e of document.querySelectorAll('[data-m]')) e.textContent = m[e.dataset.m];
  for (const e of document.querySelectorAll('[data-dil]')) e.setAttribute('aria-pressed', e.dataset.dil === dil);
  tuval.setAttribute('aria-label', m.tuval);
  $('#goz').setAttribute('aria-label', m.goz);
  yaz();
  karneyiYaz();
}
for (const e of document.querySelectorAll('[data-dil]')) e.addEventListener('click', () => dilSec(e.dataset.dil));

/* Başlangıç */
for (let i = 0; i < 10; i++) {
  const li = document.createElement('li');
  li.innerHTML = `<span>${i}</span><i><b></b></i><span></span>`;
  $('#cubuklar').append(li);
  const tus = document.createElement('button');
  tus.type = 'button';
  tus.textContent = i;
  tus.addEventListener('click', () => { notAl(i); secimiKapat(); });
  $('#tuslar').append(tus);
}
tuval.setAttribute('role', 'img');
try { karne = JSON.parse(sakla('sessionStorage', 'karne')) ?? karne; } catch { /* bozuk kayıt */ }
const kayitli = sakla('localStorage', 'dil');
dilSec(kayitli in METIN ? kayitli : (navigator.language || 'tr').startsWith('tr') ? 'tr' : 'en');
new ResizeObserver(boyutla).observe(tuval);
