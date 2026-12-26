/* achievement card: render, name sheet, PNG export, verification code. No server, no storage except the typed name in localStorage. */
window.MC = (function () {
  const CARD_KEY = 'qYdDn75Y5BTnCwmRo9ANGW0-mDyrxO_sIOl9dOB3';
  /* ink of the seal and signature: 'green' (card ink) or '' for the original blue. One-line switch. */
  const INK = 'green';
  const SIG_YEARS = [2026, 2027];
  const NAME_KEY = 'maher.card.name';
  const norm = s => String(s).normalize('NFC').replace(/[\u0640\u200C\u200D]/g, '').replace(/\s+/g, ' ').trim();
  const clean = s => String(s).replace(/[\u0000-\u001F\u007F<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);

  async function cardCode(name, isoDate, goalId) {
    const msg = `v1|${norm(name)}|${isoDate}|${goalId}`;
    const data = new TextEncoder().encode(msg);
    /* WebCrypto when the browser gives it to us, otherwise the identical HMAC-SHA-256 in plain JS:
       some Android browsers and in-app webviews hand out no crypto.subtle, and that must not stop a card. */
    let sig = null;
    try {
      if (window.crypto && crypto.subtle) {
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(CARD_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, data));
      }
    } catch (e) {}
    if (!sig) sig = hmacSha256(new TextEncoder().encode(CARD_KEY), data);
    const b32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let out = '', bits = 0, val = 0;
    for (const byte of sig.slice(0, 5)) {
      val = (val << 8) | byte; bits += 8;
      while (bits >= 5) { out += b32[(val >>> (bits - 5)) & 31]; bits -= 5; }
    }
    out = out.slice(0, 8);
    return `MH-${out.slice(0, 4)}-${out.slice(4, 8)}`;
  }

  /* the verse (سورة المزمل، الآية ٤) is copied byte-for-byte out of /data/surah-073.json by scripts/gen-card-verse.py.
     It lives here so drawing the card never waits on a network request; refreshVerse() re-reads the data file in the
     background and, if it ever differs, the data file wins for the next render. */
  const VERSE_73_4 = 'أَوْ زِدْ عَلَيْهِ وَرَتِّلِ ٱلْقُرْءَانَ تَرْتِيلًا';
  let verseCache = VERSE_73_4;
  function refreshVerse() {
    fetch('/data/surah-073.json').then(r => r.ok ? r.json() : null).then(d => {
      const a = d && Array.isArray(d.ayahs) && d.ayahs.find(x => x.n === 4);
      if (a && a.text) verseCache = a.text;
    }).catch(() => {});
  }
  async function loadVerse() { return verseCache; }

  const TEMPLATE = `
    <div class="frame"><span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span></div>
    <div class="inner">
      <div class="headband">
        <img class="emb" src="/assets/emblem-light.png" alt="">
        <div class="nm">الماهر</div>
        <div class="tg">بِالقُرآنِ مَعَ السَّفَرَةِ الكِرَامِ البَرَرَة</div>
      </div>
      <div class="heroayah">
        <div class="rule2"><i></i><b></b><i></i></div>
        <div class="bigayah" data-f="verse"></div>
        <div class="rule2"><i></i><b></b><i></i></div>
        <div class="lbl">وسام الإتمام</div>
      </div>
      <div class="name" data-f="name"></div>
      <div class="kicker">أتمّ هدفه بحمد الله</div>
      <div class="title" data-f="goal"></div>
      <div class="sub" data-f="goalMeta"></div>
      <div class="rule"><i></i><b></b><i></i></div>
      <div class="facts" data-f="facts"></div>
      <div class="date" data-f="date"></div>
      <div class="signrow">
        <div class="mark"><img class="seal" data-f="seal" alt=""><span class="cap">ختم الماهر</span></div>
        <div class="mid">الماهر — رفيقك في رحلة حفظ القرآن</div>
        <div class="mark"><img class="sig" data-f="signature" alt=""><span class="cap">توقيع المشرف</span></div>
      </div>
      <div class="foot">
        <div class="u"><b>almaher-quran.pages.dev</b><span>مجاني بالكامل — صدقة جارية لخدمة كتاب الله</span></div>
        <div class="code"><small>كود التحقق</small><b data-f="code"></b></div>
      </div>
    </div>`;

  function build() { const el = document.createElement('div'); el.className = 'mcard'; el.innerHTML = TEMPLATE; return el; }
  const esc = t => String(t).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

  /* d = {name, goal, goalMeta, facts:[[value,label]x3], date (text), code, verse} */
  function fill(el, d) {
    const f = k => el.querySelector(`[data-f="${k}"]`);
    f('name').textContent = d.name;
    f('name').style.fontSize = d.name.length > 12 ? '60px' : '';
    f('goal').textContent = d.goal;
    f('goalMeta').textContent = d.goalMeta;
    f('facts').innerHTML = d.facts.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    f('date').textContent = d.date;
    f('code').textContent = d.code;
    const suf = INK ? '-' + INK : '';
    f('seal').src = `/assets/seal${suf}.png`;
    const yr = +String(d.isoDate || '').slice(0, 4), sg = f('signature');
    if (SIG_YEARS.includes(yr)) { sg.src = `/assets/sig-${yr}${suf}.png`; sg.style.visibility = ''; }
    else { sg.removeAttribute('src'); sg.style.visibility = 'hidden'; } /* never show another year's signature */
    const v = f('verse');
    v.textContent = '﴿ ' + d.verse + ' ﴾';
    v.style.whiteSpace = 'nowrap'; v.style.fontSize = '56px';
    /* shrink so the whole verse stays on one line inside the frame */
    const max = el.querySelector('.heroayah').clientWidth || 972;
    let fs = 56;
    while (v.scrollWidth > max && fs > 30) { fs -= 2; v.style.fontSize = fs + 'px'; }
  }

  /* resolves when every <img> has settled; an image that already finished (loaded or broken) counts as settled,
     and a stuck request is given up on after 6s so the card can never hang waiting for a picture. */
  async function imagesReady(el) {
    const imgs = [...el.querySelectorAll('img')].filter(i => i.getAttribute('src'));
    await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => {
      const done = () => { i.onload = i.onerror = null; r(); };
      i.onload = i.onerror = done;
      setTimeout(done, 6000);
    })));
  }
  const fontsReady = () => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  function dataUrlToBlob(d) {
    const parts = String(d).split(','), mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
    const bin = atob(parts[1] || ''), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: mime });
  }
  async function exportPng(stage, filename) {
    await fontsReady();
    await imagesReady(stage);
    const base = { scale: 1, backgroundColor: null, useCORS: true, width: 1080, height: 1350, scrollX: 0, scrollY: 0 };
    let canvas;
    try { canvas = await html2canvas(stage, Object.assign({ windowWidth: 1080, windowHeight: 1350 }, base)); }
    catch (e) { canvas = await html2canvas(stage, base); } /* second try without the 1080-wide clone viewport */
    if (!canvas || canvas.width !== 1080 || canvas.height !== 1350) throw new Error('size');
    return new Promise((res, rej) => {
      const fallback = () => { try { res(dataUrlToBlob(canvas.toDataURL('image/png'))); } catch (e) { rej(new Error('blob')); } };
      try { canvas.toBlob(b => b ? res(b) : fallback(), 'image/png'); } catch (e) { fallback(); }
    });
  }
  /* html2canvas is its own file; if it did not reach the browser (a hole in the offline cache, a dropped request)
     fetch it again on demand instead of losing the save. */
  let libPromise = null;
  function ensureLib() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (libPromise) return libPromise;
    libPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = '/assets/html2canvas.min.js?r=' + Date.now();
      s.onload = () => (window.html2canvas ? res(window.html2canvas) : rej(new Error('lib')));
      s.onerror = () => rej(new Error('lib'));
      document.head.appendChild(s);
    }).catch(e => { libPromise = null; throw e; });
    return libPromise;
  }
  async function exportPng(stage, filename) {
    await fontsReady();
    await imagesReady(stage);
    const lib = await ensureLib();
    const base = { scale: 1, backgroundColor: null, useCORS: true, width: 1080, height: 1350, scrollX: 0, scrollY: 0, imageTimeout: 0, logging: false };
    let canvas = null;
    for (const opts of [Object.assign({ windowWidth: 1080, windowHeight: 1350 }, base), base]) {
      try { canvas = await lib(stage, opts); } catch (e) { canvas = null; }
      if (canvas && canvas.width && canvas.height) break;
    }
    if (!canvas || !canvas.width || !canvas.height) throw new Error('render');
    return new Promise((res, rej) => {
      const fallback = () => { try { res(dataUrlToBlob(canvas.toDataURL('image/png'))); } catch (e) { rej(new Error('blob')); } };
      try { canvas.toBlob(b => (b && b.size ? res(b) : fallback()), 'image/png'); } catch (e) { fallback(); }
    });
  }
  /* saving, in the order that works on phones: the system share sheet (the normal way to save an image on Android),
     then a real download, then the picture in its own tab, then inline for a long-press. */
  async function saveCard(blob, filename) {
    let file = null;
    try { if (typeof File === 'function') file = new File([blob], filename, { type: 'image/png' }); } catch (e) {}
    if (file && navigator.canShare && navigator.share) {
      try {
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'كارت الإنجاز — الماهر' }); return { how: 'share' }; }
      } catch (e) { if (e && e.name === 'AbortError') return { how: 'cancel' }; }
    }
    let url = '';
    try { url = URL.createObjectURL(blob); } catch (e) { return { how: 'fail' }; }
    try {
      const a = document.createElement('a');
      if ('download' in a) { a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); return { how: 'download', url }; }
    } catch (e) {}
    try { if (window.open(url, '_blank')) return { how: 'tab', url }; } catch (e) {}
    return { how: 'inline', url };
  }
  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    if ('download' in a) { a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); return 'download'; }
    window.open(url, '_blank');
    return 'tab';
  }
  /* ---- HMAC-SHA-256 in plain JS: only used when crypto.subtle is missing. Output is byte-identical. ---- */
  const K256 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  function sha256(bytes) {
    const l = bytes.length, total = (((l + 8) >> 6) + 1) << 6;
    const buf = new Uint8Array(total); buf.set(bytes); buf[l] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, Math.floor(l / 536870912)); dv.setUint32(total - 4, (l * 8) >>> 0);
    const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
    const W = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let i = 0; i < total; i += 64) {
      for (let t = 0; t < 16; t++) W[t] = dv.getUint32(i + t * 4);
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[t] + W[t]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, H[i]);
    return out;
  }
  function hmacSha256(key, msg) {
    const k = key.length > 64 ? sha256(key) : key;
    const ipad = new Uint8Array(64).fill(0x36), opad = new Uint8Array(64).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    return sha256(new Uint8Array([...opad, ...sha256(new Uint8Array([...ipad, ...msg]))]));
  }
  const savedName = () => { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } };
  const saveName = n => { try { localStorage.setItem(NAME_KEY, n); } catch (e) {} };
  refreshVerse();
  return { imagesReady, fontsReady, cardCode, loadVerse, build, fill, exportPng, saveCard, saveBlob, savedName, saveName, clean, norm };
})();
