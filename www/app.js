(() => {
  'use strict';

  const STORAGE_STATS = 'idby_istatistik_v2';
  const STORAGE_OZEL = 'idby_ozel_sorular_v1';
  const STORAGE_UZAK = 'idby_uzak_sorular_v1';
  const STORAGE_AI = 'idby_ai_sorular_v1';
  const STORAGE_AYAR = 'idby_ayarlar_v1';
  const HALKA_CEVRE = 2 * Math.PI * 24;

  const VARSAYILAN_SORULAR = [
    {
      id: 1, kategori: 'Bilim & Uzay', zorluk: 'kolay',
      ifadeler: [
        "Venüs'te kendi ekseni etrafında geçen bir gün, Güneş etrafında geçen bir yıldan daha uzundur.",
        'nsan vücudundaki en küçük kemik orta kulakta bulunan üzengi kemiğidir.',
        'Altın, bilinen tüm metaller arasında elektriği en iyi ileten metaldir.'
      ],
      yalanIndex: 2,
      aciklama: 'Elektriği en iyi ileten metal gümüştür; onu bakır izler, altın ise üçüncü sıradadır.'
    }
  ];

  const ROZETLER = [
    { id: 'ilk_av', ad: 'lk Av', ipucu: '1 doğru', renk: '#10b981', ikon: 'M12 2l2.9 6.2L22 9.2l-5 4.8 1.2 7L12 17.8 5.8 21 7 14 2 9.2l7.1-1L12 2z', kosul: (s) => s.toplamDogru >= 1 },
    { id: 'seri_5', ad: '5li Seri', ipucu: '5 seri yap', renk: '#f97316', ikon: 'M12 2c2 3.5 5 5.6 5 10a5 5 0 11-10 0c0-2.5 1.3-4.6 3-6.2-.2 1.8.8 3 2 3.2-1-2.2-1-4.8 0-7z', kosul: (s) => s.enIyiSeri >= 5 },
    { id: 'hiz_ustasi', ad: 'Hız Ustası', ipucu: '3 hızlı bil', renk: '#eab308', ikon: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z', kosul: (s) => s.hizliDogru >= 3 },
    { id: 'tarih_kurdu', ad: 'Tarih Kurdu', ipucu: '5 Tarih', renk: '#f59e0b', ikon: 'M4 19h16v2H4v-2zm2-9h2v7H6v-7zm5 0h2v7h-2v-7zm5 0h2v7h-2v-7zM12 3l9 5H3l9-5z', kosul: (s) => (s.katDogru['Tarih'] || 0) >= 5 },
    { id: 'bilim_insani', ad: 'Bilim nsanı', ipucu: '5 Bilim', renk: '#818cf8', ikon: 'M9 3h6v2l-1 1v4.5l4.8 7.5A2 2 0 0117.1 21H6.9a2 2 0 01-1.7-3L10 10.5V6L9 5V3z', kosul: (s) => (s.katDogru['Bilim & Uzay'] || 0) >= 5 },
    { id: 'doga_dostu', ad: 'Doğa Dostu', ipucu: '5 Doğa', renk: '#34d399', ikon: 'M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z', kosul: (s) => (s.katDogru['Doğa & Hayvanlar'] || 0) >= 5 },
    { id: 'gezgin', ad: 'Gezgin', ipucu: '5 Coğrafya', renk: '#38bdf8', ikon: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1 17.9A8 8 0 014.1 13H7l1 3 3 1v2.9zm6.9-2.5c-.3-.8-1-1.4-1.9-1.4h-1v-3a1 1 0 00-1-1H8v-2h2a1 1 0 001-1V7h2a2 2 0 002-2v-.4A8 8 0 0117.9 17.4z', kosul: (s) => (s.katDogru['Coğrafya'] || 0) >= 5 },
    { id: 'usta_avci', ad: 'Usta Avcı', ipucu: '25 doğru', renk: '#f43f5e', ikon: 'M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z', kosul: (s) => s.toplamDogru >= 25 }
  ];

  let hazirSorular = [];
  let uzakSorular = [];
  let aiSorular = [];
  let ozelSorular = [];

  let istatistik = {
    enYuksekSkor: 0, xp: 0, toplamDogru: 0, enIyiSeri: 0,
    hizliDogru: 0, sesAcik: true, katDogru: {}, rozetler: []
  };

  let ayarlar = {
    ghKaynak: '', ghOto: false, aiKey: '', aiModel: 'gemini-2.5-flash'
  };

  let seciliKategori = 'Tümü';
  let seciliZorluk = 'hepsi';
  let ikiliTurSayisi = 6;
  let oyun = null;
  let zamanlayici = null;
  let kalanSure = 15;
  let audioCtx = null;
  let bekleyenOzelSoru = null;

  const $ = (id) => document.getElementById(id);
  const ekranlar = {
    menu: $('ekran-menu'),
    ikili: $('ekran-ikili'),
    oyun: $('ekran-oyun'),
    sonuc: $('ekran-sonuc')
  };

  // Konfeti Motoru
  const konfeti = (() => {
    const canvas = $('konfeti-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    let parcalar = [];
    let rafId = null;

    function boyutla() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', boyutla);
    boyutla();

    function patlat(adet = 55) {
      if (!ctx) return;
      boyutla();
      const renkler = ['#10b981', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#f8fafc'];
      const cx = canvas.width / 2;
      const cy = canvas.height * 0.34;
      for (let i = 0; i < adet; i++) {
        const aci = Math.random() * Math.PI * 2;
        const hiz = 3 + Math.random() * 7;
        parcalar.push({
          x: cx, y: cy,
          vx: Math.cos(aci) * hiz,
          vy: Math.sin(aci) * hiz - 3.5,
          g: 0.18 + Math.random() * 0.08,
          w: 6 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rot: Math.random() * 360,
          vrot: (Math.random() - 0.5) * 14,
          renk: renkler[i % renkler.length],
          omur: 1
        });
      }
      if (!rafId) dongu();
    }

    function dongu() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parcalar = parcalar.filter((p) => p.omur > 0.02 && p.y < canvas.height + 20);
      parcalar.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.985;
        p.rot += p.vrot; p.omur -= 0.014;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.omur);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.renk;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (parcalar.length > 0) rafId = requestAnimationFrame(dongu);
      else { ctx.clearRect(0, 0, canvas.width, canvas.height); rafId = null; }
    }
    return { patlat };
  })();

  function kategoriTemaVeSvg(kategori) {
    const k = String(kategori || '').toLowerCase();
    if (k.includes('bilim') || k.includes('uzay')) {
      return {
        tema: 'tema-bilim',
        svg: '<svg viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="480" height="120" fill="url(#gb)"/><circle cx="52" cy="24" r="2" fill="#e0e7ff"/><circle cx="130" cy="40" r="1.5" fill="#c7d2fe"/><circle cx="220" cy="18" r="2.2" fill="#fde68a"/><circle cx="310" cy="30" r="1.5" fill="#e0e7ff"/><circle cx="395" cy="58" r="32" fill="#6366f1" opacity="0.45"/><ellipse cx="395" cy="58" rx="64" ry="15" fill="none" stroke="#a5b4fc" stroke-width="4" transform="rotate(-14 395 58)" opacity="0.7"/></svg>'
      };
    }
    if (k.includes('tarih')) {
      return {
        tema: 'tema-tarih',
        svg: '<svg viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#78350f"/><stop offset="100%" stop-color="#1c1917"/></linearGradient></defs><rect width="480" height="120" fill="url(#gt)"/><polygon points="310,120 385,22 460,120" fill="#f59e0b" opacity="0.28"/><polygon points="240,120 295,48 350,120" fill="#fbbf24" opacity="0.2"/><rect x="36" y="42" width="14" height="78" fill="#fde68a" opacity="0.22"/><rect x="64" y="42" width="14" height="78" fill="#fde68a" opacity="0.22"/><polygon points="26,42 88,42 57,22" fill="#fde68a" opacity="0.28"/></svg>'
      };
    }
    if (k.includes('doğa') || k.includes('hayvan')) {
      return {
        tema: 'tema-doga',
        svg: '<svg viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#065f46"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="480" height="120" fill="url(#gd)"/><path d="M0 95 Q120 65 240 92 T480 86 L480 120 L0 120 Z" fill="#10b981" opacity="0.22"/><path d="M355 110 C355 45 415 24 452 24 C452 68 420 110 355 110 Z" fill="#34d399" opacity="0.34"/><path d="M362 104 Q404 66 442 32" stroke="#a7f3d0" stroke-width="3" fill="none" opacity="0.55"/></svg>'
      };
    }
    if (k.includes('coğrafya')) {
      return {
        tema: 'tema-cografya',
        svg: '<svg viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#155e75"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="480" height="120" fill="url(#gc)"/><circle cx="405" cy="60" r="46" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0.4"/><ellipse cx="405" cy="60" rx="22" ry="46" fill="none" stroke="#38bdf8" stroke-width="2" opacity="0.35"/><line x1="359" y1="60" x2="451" y2="60" stroke="#38bdf8" stroke-width="2" opacity="0.35"/><polygon points="20,120 95,44 168,120" fill="#22d3ee" opacity="0.18"/><polygon points="110,120 180,58 250,120" fill="#0ea5e9" opacity="0.2"/></svg>'
      };
    }
    if (k.includes('kültür') || k.includes('yaşam')) {
      return {
        tema: 'tema-kultur',
        svg: '<svg viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#831843"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs><rect width="480" height="120" fill="url(#gk)"/><circle cx="385" cy="56" r="34" fill="#fb7185" opacity="0.28"/><circle cx="425" cy="40" r="22" fill="#f59e0b" opacity="0.28"/><path d="M40 90 Q110 20 180 78 T320 62" fill="none" stroke="#fda4af" stroke-width="3" opacity="0.35"/></svg>'
      };
    }
    return {
      tema: 'tema-ozel',
      svg: '<svg viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="go" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#581c87"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="480" height="120" fill="url(#go)"/><circle cx="395" cy="58" r="38" fill="#c084fc" opacity="0.26"/><path d="M395 26 l6 22 22 6 -22 6 -6 22 -6 -22 -22 -6 22 -6z" fill="#e9d5ff" opacity="0.6"/></svg>'
    };
  }

  function temaUygula(tema) {
    document.body.className = tema || '';
  }

  function ekranGoster(ad, gecmiseEkle = true) {
    Object.entries(ekranlar).forEach(([k, el]) => el.classList.toggle('hidden', k !== ad));
    if (ad !== 'oyun') temaUygula('');
    if (gecmiseEkle && ad !== 'menu') history.pushState({ ekran: ad }, '');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function karistir(dizi) {
    const k = dizi.slice();
    for (let i = k.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [k[i], k[j]] = [k[j], k[i]];
    }
    return k;
  }

  function toast(mesaj) {
    const el = $('toast');
    el.textContent = mesaj;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function titret(desen) {
    if (navigator.vibrate) { try { navigator.vibrate(desen); } catch (_) {} }
  }

  function sesCal(tur) {
    if (!istatistik.sesAcik) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const simdi = audioCtx.currentTime;
      const nota = (frekans, baslangic, sure, tip = 'sine', kazanc = 0.09) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = tip;
        o.frequency.setValueAtTime(frekans, simdi + baslangic);
        g.gain.setValueAtTime(kazanc, simdi + baslangic);
        g.gain.exponentialRampToValueAtTime(0.001, simdi + baslangic + sure);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(simdi + baslangic); o.stop(simdi + baslangic + sure);
      };
      if (tur === 'dogru') { nota(523.25, 0, 0.12, 'triangle', 0.11); nota(659.25, 0.1, 0.22, 'triangle', 0.11); }
      else if (tur === 'yanlis') { nota(240, 0, 0.16, 'sawtooth', 0.06); nota(175, 0.12, 0.24, 'sawtooth', 0.06); }
      else if (tur === 'tik') { nota(880, 0, 0.04, 'sine', 0.03); }
      else if (tur === 'rozet') { nota(587.33, 0, 0.12, 'triangle', 0.1); nota(783.99, 0.1, 0.12, 'triangle', 0.1); nota(1046.5, 0.2, 0.28, 'triangle', 0.11); }
      else if (tur === 'bitis') { nota(440, 0, 0.14, 'triangle', 0.08); nota(554.37, 0.12, 0.14, 'triangle', 0.08); nota(659.25, 0.24, 0.28, 'triangle', 0.09); }
    } catch (_) {}
  }

  function guvenliJson(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v !== null ? v : fallback; }
    catch (_) { return fallback; }
  }

  function kayitlariYukle() {
    const eski = guvenliJson('idby_istatistik_v1', null);
    const s = guvenliJson(STORAGE_STATS, null) || eski;
    if (s && typeof s === 'object') {
      istatistik = { ...istatistik, ...s, katDogru: s.katDogru || {}, rozetler: Array.isArray(s.rozetler) ? s.rozetler : [] };
    }
    const o = guvenliJson(STORAGE_OZEL, []); if (Array.isArray(o)) ozelSorular = o;
    const u = guvenliJson(STORAGE_UZAK, []); if (Array.isArray(u)) uzakSorular = u;
    const a = guvenliJson(STORAGE_AI, []); if (Array.isArray(a)) aiSorular = a;
    const ay = guvenliJson(STORAGE_AYAR, null); if (ay && typeof ay === 'object') ayarlar = { ...ayarlar, ...ay };
  }

  function kaydet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }
  function istatistikKaydet() { kaydet(STORAGE_STATS, istatistik); }
  function ayarKaydet() { kaydet(STORAGE_AYAR, ayarlar); }

  function soruGecerliMi(item) {
    return item && Array.isArray(item.ifadeler) && item.ifadeler.length === 3 && Number(item.yalanIndex) >= 0 && Number(item.yalanIndex) <= 2;
  }

  function tumSorular() {
    const sonuc = [];
    const gorulen = new Set();
    [...hazirSorular, ...uzakSorular, ...aiSorular, ...ozelSorular].forEach((s) => {
      if (!soruGecerliMi(s)) return;
      const imza = String(s.ifadeler[0] || '').trim().toLowerCase().slice(0, 65);
      if (gorulen.has(imza)) return;
      gorulen.add(imza);
      sonuc.push(s);
    });
    return sonuc;
  }

  function seviyeHesapla(xp) { return Math.floor(xp / 150) + 1; }

  function rozetKontrol() {
    let yeniAcilan = [];
    ROZETLER.forEach((r) => {
      if (!istatistik.rozetler.includes(r.id) && r.kosul(istatistik)) {
        istatistik.rozetler.push(r.id);
        yeniAcilan.push(r.ad);
      }
    });
    if (yeniAcilan.length > 0) {
      istatistikKaydet();
      sesCal('rozet');
      toast(`🏅 Yeni Rozet: ${yeniAcilan.join(', ')}!`);
    }
  }

  function rozetleriCiz() {
    const kap = $('rozet-vitrini');
    kap.innerHTML = '';
    $('rozet-sayac').textContent = `${istatistik.rozetler.length} / ${ROZETLER.length}`;
    ROZETLER.forEach((r) => {
      const acik = istatistik.rozetler.includes(r.id);
      const kart = document.createElement('div');
      kart.className = 'rozet-kart ' + (acik ? 'acik' : 'kilitli');
      kart.innerHTML =
        `<svg class="rozet-svg" viewBox="0 0 24 24"><path fill="${acik ? r.renk : '#94a3b8'}" d="${r.ikon}"/></svg>` +
        `<div class="rozet-ad">${r.ad}</div>` +
        `<div class="rozet-ipucu">${acik ? 'Kazanıldı' : r.ipucu}</div>`;
      kap.appendChild(kart);
    });
  }

  function menuGuncelle() {
    const hepsi = tumSorular();
    $('stat-rekor').textContent = istatistik.enYuksekSkor;
    $('stat-seviye').textContent = `Sv. ${seviyeHesapla(istatistik.xp)}`;
    $('stat-xp').textContent = `${istatistik.xp} XP`;
    $('stat-soru').textContent = hepsi.length;
    $('btn-ses').textContent = istatistik.sesAcik ? '🔊' : '🔇';
    $('modal-toplam').textContent = hepsi.length;
    $('modal-yerel').textContent = hazirSorular.length;
    $('modal-uzak').textContent = uzakSorular.length;
    $('modal-ai').textContent = aiSorular.length;
    $('modal-ozel').textContent = ozelSorular.length;

    const katlar = ['Tümü', ...new Set(hepsi.map((s) => s.kategori))];
    if (!katlar.includes(seciliKategori)) seciliKategori = 'Tümü';
    const kap = $('kategori-chipler');
    kap.innerHTML = '';
    katlar.forEach((kat) => {
      const b = document.createElement('button');
      b.className = 'chip' + (kat === seciliKategori ? ' aktif' : '');
      b.textContent = kat;
      b.onclick = () => { seciliKategori = kat; menuGuncelle(); };
      kap.appendChild(b);
    });
    rozetleriCiz();
  }

  function havuzFiltrele() {
    let liste = tumSorular();
    if (seciliKategori !== 'Tümü') liste = liste.filter((s) => s.kategori === seciliKategori);
    if (seciliZorluk !== 'hepsi') liste = liste.filter((s) => s.zorluk === seciliZorluk);
    return karistir(liste);
  }

  function zamanDurdur() {
    if (zamanlayici) { clearInterval(zamanlayici); zamanlayici = null; }
  }

  function zamanBaslat() {
    zamanDurdur();
    kalanSure = 15;
    zamanGuncelle();
    zamanlayici = setInterval(() => {
      kalanSure -= 1;
      zamanGuncelle();
      if (kalanSure > 0 && kalanSure <= 4) sesCal('tik');
      if (kalanSure <= 0) { zamanDurdur(); sureDoldu(); }
    }, 1000);
  }

  function zamanGuncelle() {
    const halka = $('zaman-halka-dolgu');
    const txt = $('zaman-metin');
    const oran = Math.max(0, kalanSure / 15);
    halka.style.strokeDashoffset = String(HALKA_CEVRE * (1 - oran));
    halka.style.stroke = kalanSure > 8 ? '#10b981' : kalanSure > 4 ? '#f59e0b' : '#f43f5e';
    txt.textContent = String(Math.max(0, kalanSure));
  }

  function oyunBaslat(mod, extra = {}) {
    let sorular = [];
    if (mod === 'pass') {
      sorular = [extra.ozelSoru];
    } else if (extra.hazirListe && extra.hazirListe.length > 0) {
      sorular = karistir(extra.hazirListe);
    } else {
      sorular = havuzFiltrele();
      if (sorular.length === 0) {
        toast('Bu filtrede soru bulunamadı. Filtreyi genişlet.');
        return;
      }
      if (mod === 'ikili') sorular = sorular.slice(0, Math.min(extra.tur || 6, sorular.length));
    }

    oyun = {
      mod, sorular, indeks: 0, skor: 0, can: 3, seri: 0, enIyiSeri: 0,
      dogruSayisi: 0, cevaplandi: false, suAnkiKarisik: [],
      oyuncular: extra.oyuncular || [], oyuncuSkorlar: [0, 0]
    };
    ekranGoster('oyun');
    soruYukle();
  }

  function soruYukle() {
    zamanDurdur();
    oyun.cevaplandi = false;
    const s = oyun.sorular[oyun.indeks];
    $('aciklama-kutusu').classList.add('hidden');
    $('sonuc-damga').classList.add('hidden');
    $('oyun-sayac').textContent = oyun.mod === 'pass' ? 'Özel Tur' : `${oyun.indeks + 1} / ${oyun.sorular.length}`;

    // Dinamik kategori SVG banner & tema
    const gor = kategoriTemaVeSvg(s.kategori);
    temaUygula(gor.tema);
    $('soru-svg-alani').innerHTML = gor.svg;
    $('soru-kategori').textContent = s.kategori || 'Genel';
    $('soru-zorluk').textContent = s.zorluk || 'özel';

    // steğe bağlı soru görseli
    const gKutu = $('soru-gorsel-kutu');
    const gImg = $('soru-gorsel-img');
    if (s.gorsel && typeof s.gorsel === 'string' && s.gorsel.trim()) {
      gImg.onerror = () => gKutu.classList.add('hidden');
      gImg.src = s.gorsel.trim();
      gKutu.classList.remove('hidden');
    } else {
      gKutu.classList.add('hidden');
      gImg.removeAttribute('src');
    }

    if (oyun.mod === 'ikili') {
      const siraIdx = oyun.indeks % 2;
      $('oyun-sira').textContent = `Sıra: ${oyun.oyuncular[siraIdx]}`;
      $('oyun-sira').classList.remove('hidden');
      $('oyun-canlar').textContent = `${oyun.oyuncuSkorlar[0]}-${oyun.oyuncuSkorlar[1]}`;
      $('oyun-skor').textContent = oyun.oyuncuSkorlar[siraIdx];
    } else if (oyun.mod === 'pass') {
      $('oyun-sira').textContent = 'Tahmin Zamanı';
      $('oyun-sira').classList.remove('hidden');
      $('oyun-canlar').textContent = '';
      $('oyun-skor').textContent = '—';
    } else {
      $('oyun-sira').classList.add('hidden');
      $('oyun-canlar').textContent = '❤️'.repeat(oyun.can) + '🖤'.repeat(Math.max(0, 3 - oyun.can));
      $('oyun-skor').textContent = oyun.skor;
    }

    const seriEl = $('oyun-seri-kutu');
    if (oyun.seri >= 2 && (oyun.mod === 'klasik' || oyun.mod === 'zamanli')) {
      const carpan = Math.min(4, oyun.seri);
      seriEl.textContent = (oyun.seri >= 4 ? '🔥🔥' : '🔥') + ` x${carpan} Seri`;
      seriEl.classList.toggle('seri-yuksek', oyun.seri >= 4);
      seriEl.classList.remove('hidden');
    } else {
      seriEl.classList.add('hidden');
    }

    const harfler = ['A', 'B', 'C'];
    oyun.suAnkiKarisik = karistir(s.ifadeler.map((metin, idx) => ({ metin, yalanMi: idx === Number(s.yalanIndex) })));

    const kap = $('secenekler');
    kap.innerHTML = '';
    oyun.suAnkiKarisik.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.className = 'secenek-kart';
      btn.type = 'button';
      const harf = document.createElement('span'); harf.className = 'secenek-harf'; harf.textContent = harfler[idx];
      const metin = document.createElement('span'); metin.className = 'secenek-metin'; metin.textContent = item.metin;
      btn.appendChild(harf); btn.appendChild(metin);
      btn.addEventListener('click', () => cevapla(idx));
      kap.appendChild(btn);
    });

    if (oyun.mod === 'zamanli') {
      $('zaman-halka-wrap').classList.remove('hidden');
      zamanBaslat();
    } else {
      $('zaman-halka-wrap').classList.add('hidden');
    }
  }

  function kalpKirAnim() {
    const el = $('oyun-canlar');
    el.classList.remove('kalp-kir');
    void el.offsetWidth;
    el.classList.add('kalp-kir');
  }

  function damgaVur(iyi, metin) {
    const d = $('sonuc-damga');
    d.textContent = metin;
    d.className = 'sonuc-damga ' + (iyi ? 'iyi' : 'kotu');
  }

  function rozetleriEkle(secilenIdx) {
    $('secenekler').querySelectorAll('.secenek-kart').forEach((kart, idx) => {
      kart.disabled = true;
      const item = oyun.suAnkiKarisik[idx];
      const etiket = document.createElement('span');
      if (item.yalanMi) {
        etiket.className = 'etiket-satir etiket-yalan';
        etiket.textContent = 'YALAN';
        kart.classList.add(idx === secilenIdx ? 'yalan-bulundu' : 'yalan-goster');
      } else {
        etiket.className = 'etiket-satir etiket-dogru';
        etiket.textContent = 'DORU';
        kart.classList.add(idx === secilenIdx ? 'yanlis-secim' : 'gercek-soluk');
      }
      kart.querySelector('.secenek-metin').appendChild(etiket);
    });
  }

  function sureDoldu() {
    if (!oyun || oyun.cevaplandi) return;
    oyun.cevaplandi = true;
    oyun.seri = 0;
    oyun.can -= 1;
    sesCal('yanlis'); titret([80, 40, 80]);
    rozetleriEkle(-1);
    damgaVur(false, 'SÜRE DOLDU!');
    $('oyun-canlar').textContent = '❤️'.repeat(Math.max(0, oyun.can)) + '🖤'.repeat(Math.max(0, 3 - oyun.can));
    kalpKirAnim();
    aciklamaGoster(false, '⏱️ Süre Doldu!', oyun.sorular[oyun.indeks].aciklama);
  }

  function cevapla(secilenIdx) {
    if (!oyun || oyun.cevaplandi) return;
    oyun.cevaplandi = true;
    zamanDurdur();

    const secilen = oyun.suAnkiKarisik[secilenIdx];
    const s = oyun.sorular[oyun.indeks];
    rozetleriEkle(secilenIdx);

    if (secilen.yalanMi) {
      sesCal('dogru'); titret(35); konfeti.patlat(52);
      damgaVur(true, 'YALAN YAKALANDI!');
      oyun.dogruSayisi += 1;
      oyun.seri += 1;
      if (oyun.seri > oyun.enIyiSeri) oyun.enIyiSeri = oyun.seri;

      // Rozet istatistikleri
      if (oyun.mod === 'klasik' || oyun.mod === 'zamanli') {
        istatistik.toplamDogru += 1;
        if (oyun.seri > istatistik.enIyiSeri) istatistik.enIyiSeri = oyun.seri;
        if (oyun.mod === 'zamanli' && kalanSure >= 10) istatistik.hizliDogru += 1;
        const kat = s.kategori || 'Genel';
        istatistik.katDogru[kat] = (istatistik.katDogru[kat] || 0) + 1;
        istatistikKaydet();
        rozetKontrol();
      }

      if (oyun.mod === 'ikili') {
        const siraIdx = oyun.indeks % 2;
        oyun.oyuncuSkorlar[siraIdx] += 1;
        $('oyun-skor').textContent = oyun.oyuncuSkorlar[siraIdx];
        $('oyun-canlar').textContent = `${oyun.oyuncuSkorlar[0]}-${oyun.oyuncuSkorlar[1]}`;
        aciklamaGoster(true, `🎉 ${oyun.oyuncular[siraIdx]} yalanı yakaladı!`, s.aciklama);
      } else if (oyun.mod === 'pass') {
        aciklamaGoster(true, '🎉 Tebrikler, yalanı yakaladın!', s.aciklama);
      } else {
        const carpan = Math.min(4, oyun.seri);
        const hizBonus = oyun.mod === 'zamanli' ? Math.max(0, kalanSure * 2) : 0;
        const kazanc = 100 * carpan + hizBonus;
        oyun.skor += kazanc;
        $('oyun-skor').textContent = oyun.skor;
        aciklamaGoster(true, `✅ Harika! (+${kazanc} puan)`, s.aciklama);
      }
    } else {
      sesCal('yanlis'); titret([80, 40, 80]);
      damgaVur(false, 'GERÇEK BLG!');
      oyun.seri = 0;
      if (oyun.mod === 'ikili') {
        const siraIdx = oyun.indeks % 2;
        aciklamaGoster(false, `❌ ${oyun.oyuncular[siraIdx]} tuzağa düştü!`, s.aciklama);
      } else if (oyun.mod === 'pass') {
        aciklamaGoster(false, '❌ Bu bilgi aslında doğruydu!', s.aciklama);
      } else {
        oyun.can -= 1;
        $('oyun-canlar').textContent = '❤️'.repeat(Math.max(0, oyun.can)) + '🖤'.repeat(Math.max(0, 3 - oyun.can));
        kalpKirAnim();
        aciklamaGoster(false, '❌ Bu bilgi aslında doğruydu!', s.aciklama);
      }
    }
  }

  function aciklamaGoster(iyi, baslik, metin) {
    $('aciklama-ikon').textContent = iyi ? '🎯' : '💡';
    const durumEl = $('aciklama-durum');
    durumEl.textContent = baslik;
    durumEl.className = 'aciklama-durum ' + (iyi ? 'iyi' : 'kotu');
    $('aciklama-metin').textContent = metin || 'Gerçek ve yalan yukarıda işaretlendi.';
    const bittiMi =
      oyun.mod === 'pass' ||
      ((oyun.mod === 'klasik' || oyun.mod === 'zamanli') && oyun.can <= 0) ||
      oyun.indeks + 1 >= oyun.sorular.length;
    $('btn-sonraki').textContent = oyun.mod === 'pass' ? 'Yeni Özel Soru' : bittiMi ? 'Sonuçları Gör' : 'Sonraki →';
    const kutu = $('aciklama-kutusu');
    kutu.classList.remove('hidden');
    kutu.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function sonrakiSoru() {
    if (!oyun) return;
    if (oyun.mod === 'pass') {
      $('pass-d1').value = ''; $('pass-d2').value = '';
      $('pass-yalan').value = ''; $('pass-aciklama').value = '';
      ikiliSekmeAc('ozel'); ekranGoster('ikili'); return;
    }
    const canBitti = (oyun.mod === 'klasik' || oyun.mod === 'zamanli') && oyun.can <= 0;
    if (canBitti || oyun.indeks + 1 >= oyun.sorular.length) { oyunuBitir(); return; }
    oyun.indeks += 1;
    soruYukle();
  }

  function oyunuBitir() {
    zamanDurdur(); sesCal('bitis');
    if (oyun.mod === 'ikili') {
      $('sonuc-tekli-grid').classList.add('hidden');
      const panel = $('sonuc-ikili-panel'); panel.classList.remove('hidden');
      const [s0, s1] = oyun.oyuncuSkorlar;
      const [o0, o1] = oyun.oyuncular;
      if (s0 > s1) { $('sonuc-ikon').textContent = '🥇'; $('sonuc-baslik').textContent = `${o0} Kazandı!`; konfeti.patlat(70); }
      else if (s1 > s0) { $('sonuc-ikon').textContent = '🥇'; $('sonuc-baslik').textContent = `${o1} Kazandı!`; konfeti.patlat(70); }
      else { $('sonuc-ikon').textContent = '🤝'; $('sonuc-baslik').textContent = 'Berabere!'; }
      $('sonuc-alt').textContent = `${oyun.sorular.length} soruluk yarış tamamlandı.`;
      panel.innerHTML = '';
      [{ ad: o0, skor: s0, k: s0 >= s1 && s0 > 0 }, { ad: o1, skor: s1, k: s1 >= s0 && s1 > 0 }]
        .sort((a, b) => b.skor - a.skor)
        .forEach((sat) => {
          const div = document.createElement('div');
          div.className = 'ikili-satir' + (sat.k ? ' kazanan' : '');
          div.innerHTML = `<span>${sat.ad}</span><span>${sat.skor} Doğru</span>`;
          panel.appendChild(div);
        });
    } else {
      $('sonuc-ikili-panel').classList.add('hidden');
      $('sonuc-tekli-grid').classList.remove('hidden');
      const kazanilanXp = oyun.dogruSayisi * 25 + oyun.enIyiSeri * 10;
      const yeniRekor = oyun.skor > istatistik.enYuksekSkor;
      if (yeniRekor) { istatistik.enYuksekSkor = oyun.skor; konfeti.patlat(80); }
      istatistik.xp += kazanilanXp;
      istatistikKaydet();
      $('sonuc-ikon').textContent = yeniRekor ? '🏆' : oyun.dogruSayisi >= 5 ? '🌟' : '🎯';
      $('sonuc-baslik').textContent = yeniRekor ? 'Yeni Rekor!' : 'Oyun Bitti!';
      $('sonuc-alt').textContent = oyun.can <= 0 ? 'Canların tükendi ama güzel bir turdu!' : 'Bu setteki tüm soruları tamamladın!';
      $('res-skor').textContent = oyun.skor;
      $('res-dogru').textContent = oyun.dogruSayisi;
      $('res-seri').textContent = oyun.enIyiSeri;
      $('res-xp').textContent = `+${kazanilanXp}`;
    }
    menuGuncelle();
    ekranGoster('sonuc');
  }

  async function soruPaylas() {
    if (!oyun) return;
    const harfler = ['A', 'B', 'C'];
    const metin = '🤔 ki Doğru Bir Yalan — Hangisi yalan?\n\n' +
      oyun.suAnkiKarisik.map((item, i) => `${harfler[i]}) ${item.metin}`).join('\n');
    if (navigator.share) { try { await navigator.share({ title: 'ki Doğru Bir Yalan', text: metin }); return; } catch (_) {} }
    try { await navigator.clipboard.writeText(metin); toast('Soru panoya kopyalandı!'); }
    catch (_) { toast('Paylaşım bu cihazda desteklenmiyor.'); }
  }

  // GitHub Otomatik Senkronizasyon
  function githubUrlCoz(girdi) {
    const t = String(girdi || '').trim();
    if (!t) return '';
    if (t.startsWith('http://') || t.startsWith('https://')) return t;
    const parca = t.replace(/^\/+|\/+$/g, '');
    if (parca.includes('/')) {
      return `https://raw.githubusercontent.com/${parca}/main/www/sorular.json`;
    }
    return '';
  }

  async function githubSenkronEt(sessiz = false) {
    const url = githubUrlCoz(ayarlar.ghKaynak);
    if (!url) {
      if (!sessiz) $('gh-durum').textContent = 'Geçerli bir kullanıcı/repo veya Raw URL girin.';
      return;
    }
    if (!sessiz) $('gh-durum').textContent = 'GitHub bağlantısı kontrol ediliyor...';
    try {
      const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const veri = await res.json();
      if (!Array.isArray(veri)) throw new Error('JSON dizi formatında değil');
      const gecerliler = veri.filter(soruGecerliMi);
      const oncekiSayi = tumSorular().length;
      uzakSorular = gecerliler;
      kaydet(STORAGE_UZAK, uzakSorular);
      menuGuncelle();
      const fark = Math.max(0, tumSorular().length - oncekiSayi);
      const msg = fark > 0
        ? `Senkronize edildi! +${fark} yeni soru eklendi (Toplam: ${tumSorular().length}).`
        : `Havuz güncel (${gecerliler.length} uzak soru kontrol edildi).`;
      if (!sessiz) { $('gh-durum').textContent = msg; toast(msg); }
      else if (fark > 0) { toast(`GitHub'dan +${fark} yeni soru indirildi!`); }
    } catch (err) {
      if (!sessiz) $('gh-durum').textContent = `Bağlantı hatası: ${err.message || 'nternet veya repo yolunu kontrol et.'}`;
    }
  }

  // Gemini API Sınırsız Soru Üretici
  async function aiSoruUret() {
    const key = $('ai-key').value.trim();
    const model = $('ai-model').value;
    const konu = $('ai-konu').value.trim();
    const adet = Number($('ai-adet').value) || 5;
    const zorluk = $('ai-zorluk').value;

    if (!key) { $('ai-durum').textContent = 'Önce Gemini API anahtarını gir.'; return; }
    if (!konu) { $('ai-durum').textContent = 'Bir konu başlığı yaz (örn: Osmanlı Tarihi).'; return; }

    ayarlar.aiKey = key;
    ayarlar.aiModel = model;
    ayarKaydet();

    const btn = $('btn-ai-uret');
    btn.disabled = true;
    $('ai-durum').textContent = `"${konu}" konusunda ${adet} soru üretiliyor...`;

    const prompt =
      `Türkçe olarak "${konu}" konusunda tam ${adet} adet "ki Doğru Bir Yalan" bilgi sorusu üret. ` +
      `Zorluk seviyesi "${zorluk}" olsun. Her soruda 2 tane kesinlikle doğru ve şaşırtıcı bilgi, 1 tane inandırıcı ama kesinlikle yanlış bilgi bulunsun. ` +
      `yalanIndex alanı 0, 1 veya 2 olsun ve ifadeler arasında dengeli dağılsın. ` +
      `Yalnızca geçerli JSON dizisi döndür: ` +
      `[{"kategori":"${konu}","zorluk":"${zorluk}","ifadeler":["ifade1","ifade2","ifade3"],"yalanIndex":1,"aciklama":"yalan ifadenin neden yanlış olduğunu ve doğrusunu açıklayan 1-2 cümle"}]`;

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.8 }
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || `HTTP ${res.status}`);

      let metin = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const FENCE = String.fromCharCode(96).repeat(3);
      if (metin.includes(FENCE)) {
        metin = metin.replace(new RegExp(FENCE + '(?:json)?', 'gi'), '').trim();
      }
      const uretilen = JSON.parse(metin);
      if (!Array.isArray(uretilen)) throw new Error('Geçersiz JSON yanıtı');

      const temizler = [];
      uretilen.forEach((item, i) => {
        if (soruGecerliMi(item)) {
          temizler.push({
            id: Date.now() + i,
            kategori: String(item.kategori || konu).slice(0, 26),
            zorluk: ['kolay', 'orta', 'zor'].includes(item.zorluk) ? item.zorluk : zorluk,
            ifadeler: item.ifadeler.map(String),
            yalanIndex: Number(item.yalanIndex),
            aciklama: String(item.aciklama || '')
          });
        }
      });

      if (temizler.length === 0) throw new Error('Geçerli soru üretilemedi.');

      aiSorular = [...aiSorular, ...temizler];
      kaydet(STORAGE_AI, aiSorular);
      menuGuncelle();
      $('ai-durum').textContent = `${temizler.length} soru havuza kaydedildi, oyun başlıyor!`;
      $('modal-ai').classList.add('hidden');
      toast(`🤖 ${temizler.length} yeni "${konu}" sorusu eklendi!`);
      oyunBaslat('klasik', { hazirListe: temizler });
    } catch (err) {
      $('ai-durum').textContent = `Hata: ${err.message || 'stek başarısız oldu.'}`;
    } finally {
      btn.disabled = false;
    }
  }

  function ikiliSekmeAc(ad) {
    document.querySelectorAll('#ekran-ikili .sekme').forEach((s) => s.classList.toggle('aktif', s.dataset.sekme === ad));
    $('ikili-hazir-panel').classList.toggle('hidden', ad !== 'hazir');
    $('ikili-ozel-panel').classList.toggle('hidden', ad !== 'ozel');
    $('ikili-bekle-panel').classList.add('hidden');
  }

  function aiModalAc() {
    $('ai-key').value = ayarlar.aiKey || '';
    $('ai-model').value = ayarlar.aiModel || 'gemini-2.5-flash';
    $('ai-durum').textContent = '';
    $('modal-ai').classList.remove('hidden');
  }

  function bagla() {
    $('btn-ses').onclick = () => { istatistik.sesAcik = !istatistik.sesAcik; istatistikKaydet(); menuGuncelle(); };

    $('btn-soru-modal').onclick = () => {
      $('gh-kaynak').value = ayarlar.ghKaynak || '';
      $('gh-oto').checked = !!ayarlar.ghOto;
      $('gh-durum').textContent = '';
      menuGuncelle();
      $('modal-soru').classList.remove('hidden');
    };
    $('btn-modal-kapat').onclick = () => $('modal-soru').classList.add('hidden');
    $('modal-soru').addEventListener('click', (e) => { if (e.target === $('modal-soru')) $('modal-soru').classList.add('hidden'); });

    $('btn-ai-modal').onclick = aiModalAc;
    $('btn-ai-kart').onclick = aiModalAc;
    $('btn-ai-kapat').onclick = () => $('modal-ai').classList.add('hidden');
    $('modal-ai').addEventListener('click', (e) => { if (e.target === $('modal-ai')) $('modal-ai').classList.add('hidden'); });

    $('btn-ai-key-kaydet').onclick = () => {
      ayarlar.aiKey = $('ai-key').value.trim();
      ayarlar.aiModel = $('ai-model').value;
      ayarKaydet();
      $('ai-durum').textContent = 'API anahtarı cihazına kaydedildi.';
      toast('Gemini API ayarı kaydedildi!');
    };
    $('btn-ai-uret').onclick = aiSoruUret;

    $('btn-gh-kaydet').onclick = () => {
      ayarlar.ghKaynak = $('gh-kaynak').value.trim();
      ayarlar.ghOto = $('gh-oto').checked;
      ayarKaydet();
      $('gh-durum').textContent = 'GitHub senkronizasyon ayarı kaydedildi.';
      toast('GitHub ayarı kaydedildi!');
    };
    $('btn-gh-senkron').onclick = () => {
      ayarlar.ghKaynak = $('gh-kaynak').value.trim();
      ayarlar.ghOto = $('gh-oto').checked;
      ayarKaydet();
      githubSenkronEt(false);
    };

    document.querySelectorAll('#zorluk-chipler .chip').forEach((chip) => {
      chip.onclick = () => {
        document.querySelectorAll('#zorluk-chipler .chip').forEach((c) => c.classList.remove('aktif'));
        chip.classList.add('aktif'); seciliZorluk = chip.dataset.zorluk;
      };
    });
    document.querySelectorAll('#ikili-tur-chipler .chip').forEach((chip) => {
      chip.onclick = () => {
        document.querySelectorAll('#ikili-tur-chipler .chip').forEach((c) => c.classList.remove('aktif'));
        chip.classList.add('aktif'); ikiliTurSayisi = Number(chip.dataset.tur);
      };
    });
    document.querySelectorAll('#ekran-ikili .sekme').forEach((s) => { s.onclick = () => ikiliSekmeAc(s.dataset.sekme); });

    $('btn-klasik').onclick = () => oyunBaslat('klasik');
    $('btn-zamanli').onclick = () => oyunBaslat('zamanli');
    $('btn-ikili').onclick = () => { ikiliSekmeAc('hazir'); ekranGoster('ikili'); };
    $('btn-ikili-geri').onclick = () => ekranGoster('menu', false);

    $('btn-ikili-basla').onclick = () => {
      const o1 = $('inp-o1').value.trim() || 'Oyuncu 1';
      const o2 = $('inp-o2').value.trim() || 'Oyuncu 2';
      oyunBaslat('ikili', { oyuncular: [o1, o2], tur: ikiliTurSayisi });
    };
    $('btn-pass-gizle').onclick = () => {
      const d1 = $('pass-d1').value.trim(); const d2 = $('pass-d2').value.trim();
      const y = $('pass-yalan').value.trim(); const a = $('pass-aciklama').value.trim();
      if (!d1 || !d2 || !y) { toast('ki doğru ve bir yalan bilginin üçünü de yaz.'); return; }
      bekleyenOzelSoru = { kategori: 'Özel Tur', zorluk: 'arkadaş', ifadeler: [d1, d2, y], yalanIndex: 2, aciklama: a || `Yalan olan ifade: "${y}"` };
      $('ikili-ozel-panel').classList.add('hidden');
      $('ikili-bekle-panel').classList.remove('hidden');
    };
    $('btn-pass-goster').onclick = () => { if (bekleyenOzelSoru) oyunBaslat('pass', { ozelSoru: bekleyenOzelSoru }); };
    $('btn-oyun-cik').onclick = () => { zamanDurdur(); oyun = null; menuGuncelle(); ekranGoster('menu', false); };
    $('btn-paylas').onclick = soruPaylas;
    $('btn-sonraki').onclick = sonrakiSoru;
    $('btn-tekrar').onclick = () => {
      if (!oyun) return ekranGoster('menu', false);
      if (oyun.mod === 'ikili') oyunBaslat('ikili', { oyuncular: oyun.oyuncular, tur: oyun.sorular.length });
      else oyunBaslat(oyun.mod);
    };
    $('btn-menu-don').onclick = () => { zamanDurdur(); menuGuncelle(); ekranGoster('menu', false); };

    $('btn-yeni-kaydet').onclick = () => {
      const d1 = $('yeni-d1').value.trim(); const d2 = $('yeni-d2').value.trim();
      const y = $('yeni-yalan').value.trim(); const a = $('yeni-aciklama').value.trim();
      const g = $('yeni-gorsel').value.trim();
      if (!d1 || !d2 || !y) { toast('ki doğru ve bir yalan bilgiyi doldur.'); return; }
      ozelSorular.push({
        id: Date.now(), kategori: $('yeni-kategori').value, zorluk: $('yeni-zorluk').value,
        ifadeler: [d1, d2, y], yalanIndex: 2, aciklama: a || `Yalan olan ifade: "${y}"`,
        gorsel: g || undefined
      });
      kaydet(STORAGE_OZEL, ozelSorular);
      $('yeni-d1').value = ''; $('yeni-d2').value = ''; $('yeni-yalan').value = ''; $('yeni-aciklama').value = ''; $('yeni-gorsel').value = '';
      menuGuncelle(); toast('Yeni soru havuza eklendi!');
    };

    $('btn-json-yukle').onclick = () => $('inp-json-dosya').click();
    $('inp-json-dosya').onchange = async (e) => {
      const dosya = e.target.files?.[0];
      if (!dosya) return;
      try {
        const icerik = JSON.parse(await dosya.text());
        if (!Array.isArray(icerik)) throw new Error('Dizi bekleniyor');
        let eklenen = 0;
        icerik.forEach((item) => {
          if (soruGecerliMi(item)) {
            ozelSorular.push({
              id: item.id || Date.now() + eklenen,
              kategori: String(item.kategori || 'Özel Paket'),
              zorluk: ['kolay', 'orta', 'zor'].includes(item.zorluk) ? item.zorluk : 'orta',
              ifadeler: item.ifadeler.map(String),
              yalanIndex: Number(item.yalanIndex),
              aciklama: String(item.aciklama || ''),
              gorsel: item.gorsel ? String(item.gorsel) : undefined
            });
            eklenen += 1;
          }
        });
        if (eklenen > 0) { kaydet(STORAGE_OZEL, ozelSorular); menuGuncelle(); toast(`${eklenen} soru başarıyla eklendi!`); }
        else { toast('Geçerli formatta soru bulunamadı.'); }
      } catch (_) { toast('JSON dosyası okunamadı.'); }
      e.target.value = '';
    };

    $('btn-ozel-temizle').onclick = () => {
      if (ozelSorular.length === 0 && aiSorular.length === 0) { toast('Silinecek özel/AI soru yok.'); return; }
      ozelSorular = []; aiSorular = [];
      kaydet(STORAGE_OZEL, ozelSorular); kaydet(STORAGE_AI, aiSorular);
      menuGuncelle(); toast('Özel ve AI soruları temizlendi.');
    };

    window.addEventListener('popstate', () => {
      if (!$('modal-ai').classList.contains('hidden')) { $('modal-ai').classList.add('hidden'); return; }
      if (!$('modal-soru').classList.contains('hidden')) { $('modal-soru').classList.add('hidden'); return; }
      if (!ekranlar.menu.classList.contains('hidden')) return;
      zamanDurdur(); oyun = null; menuGuncelle(); ekranGoster('menu', false);
    });
  }

  async function baslat() {
    kayitlariYukle();
    try {
      const res = await fetch('./sorular.json');
      if (!res.ok) throw new Error('HTTP');
      const veri = await res.json();
      hazirSorular = Array.isArray(veri) && veri.length > 0 ? veri : VARSAYILAN_SORULAR;
    } catch (_) {
      hazirSorular = VARSAYILAN_SORULAR;
    }
    bagla();
    menuGuncelle();
    if (ayarlar.ghOto && ayarlar.ghKaynak) githubSenkronEt(true);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  baslat();
})();