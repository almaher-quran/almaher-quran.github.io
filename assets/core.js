/* الماهر — shared core */
const AL = (() => {
  const LS_KEY = 'allamni_state_v1';
  const RECITERS = [
    { id: 'ar.alafasy', name: 'مشاري راشد العفاسي' },
    { id: 'husary-muallim', name: 'محمود خليل الحصري (المعلم)', type: 'eya', base: 'https://everyayah.com/data/Husary_Muallim_128kbps/' },
    { id: 'minshawi-muallim', name: 'محمد صديق المنشاوي (المعلم)', type: 'eya', base: 'https://everyayah.com/data/Minshawy_Teacher_128kbps/' },
    { id: 'ar.mahermuaiqly', name: 'ماهر المعيقلي' },
    { id: 'ar.muhammadayyoub', name: 'محمد أيوب' },
    { id: 'ar.yasseraldossari', name: 'ياسر الدوسري', type: 'eya', base: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/' },
    { id: 'saood-shuraim', name: 'سعود الشريم', type: 'eya', base: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/' },
    { id: 'ahmad-amer', name: 'أحمد محمد عامر', type: 'surah', base: 'https://cdn.mp3quran.net/audio/ahmad-amer/r1/' },
    { id: 'wadee-yamani', name: 'وديع اليمني', type: 'surah', base: 'https://cdn.mp3quran.net/audio/wadee-yamani/r1/' },
    { id: 'abdullah-juhani', name: 'عبدالله عواد الجهني', type: 'surah', base: 'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/' },
  ];
  const reciterById = id => RECITERS.find(r => r.id === id) || RECITERS[0];
  const pad3 = n => String(n).padStart(3, '0');
  const REVIEW_INTERVALS = [1, 3, 7, 14, 30];
  const AUDIO_BASE = 'https://cdn.islamic.network/quran/audio/128';

  const AR_D = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toAr = n => String(n).replace(/\d/g, d => AR_D[d]);
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const addDays = (dateStr, days) => {
    const d = new Date(dateStr + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };

  /* ---------- local state ---------- */
  function blankState() {
    return { memorized: {}, difficult: {}, surahs: {}, tests: [], lawhs: [], goals: [], settings: { reciter: 'ar.alafasy', repeat: 3, segLen: 5 }, pending: [] };
  }
  let state = blankState();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) state = Object.assign(blankState(), JSON.parse(raw));
  } catch (e) {}
  function save() { localStorage.setItem(LS_KEY, JSON.stringify(state)); schedulePush(); }

  function markMemorized(surah, ayah, on = true) {
    const list = (state.memorized[surah] ||= []);
    const i = list.indexOf(ayah);
    if (on && i < 0) list.push(ayah);
    if (!on && i >= 0) list.splice(i, 1);
    state.pending.push({ op: on ? 'memorize' : 'unmemorize', surah, ayah });
    touchSurah(surah);
    save();
  }
  function markDifficult(surah, ayah, on = true) {
    const list = (state.difficult[surah] ||= []);
    const i = list.indexOf(ayah);
    if (on && i < 0) list.push(ayah);
    if (!on && i >= 0) list.splice(i, 1);
    state.pending.push({ op: on ? 'difficult' : 'undifficult', surah, ayah });
    save();
  }
  function touchSurah(surah) {
    const s = (state.surahs[surah] ||= {});
    if (!s.started) { s.started = todayStr(); }
    s.updatedAt = new Date().toISOString();
    state.pending.push({ op: 'surah', surah });
  }
  function completeSurah(surah) {
    const s = (state.surahs[surah] ||= {});
    if (!s.completed) {
      s.completed = todayStr();
      s.lastReview = s.completed;
      s.stage = 0;
      s.nextReview = addDays(todayStr(), REVIEW_INTERVALS[0]);
    }
    s.updatedAt = new Date().toISOString();
    state.pending.push({ op: 'surah', surah });
    save();
  }
  function setMastery(surah, pct) {
    const s = (state.surahs[surah] ||= {});
    s.mastery = Math.max(s.mastery || 0, Math.round(pct));
    s.updatedAt = new Date().toISOString();
    state.pending.push({ op: 'surah', surah });
    save();
  }
  function recordReviewResult(surah, passed) {
    const s = (state.surahs[surah] ||= {});
    const stage = passed ? Math.min((s.stage || 0) + 1, REVIEW_INTERVALS.length - 1) : 0;
    s.stage = stage;
    s.lastReview = todayStr();
    s.nextReview = addDays(todayStr(), REVIEW_INTERVALS[stage]);
    s.updatedAt = new Date().toISOString();
    state.pending.push({ op: 'surah', surah });
    save();
  }
  function setNextReview(surah, date) {
    const s = (state.surahs[surah] ||= {});
    s.nextReview = date;
    s.updatedAt = new Date().toISOString();
    state.pending.push({ op: 'surah', surah });
    save();
  }
  function addTest(surah, kind, score, total) {
    state.tests.push({ surah, kind, score, total, ts: new Date().toISOString() });
    state.pending.push({ op: 'test', surah, kind, score, total });
    save();
  }
  function dueReviews() {
    const t = todayStr(), out = [];
    for (const [surah, s] of Object.entries(state.surahs))
      if (s.completed && s.nextReview && s.nextReview <= t) out.push(+surah);
    return out;
  }

  /* ---------- lawhs ---------- */
  function addLawh(surah, from, to, type, remindAt) {
    const id = Date.now();
    state.lawhs.push({ id, surah, from, to, type, done: false, stage: 0, nextDue: type === 'review' ? todayStr() : null, createdAt: todayStr(), remindAt: remindAt || null });
    state.pending.push({ op: 'lawh' });
    save();
    return id;
  }
  function updateLawh(id, patch) {
    const l = state.lawhs.find(x => x.id === id);
    if (!l) return;
    Object.assign(l, patch);
    state.pending.push({ op: 'lawh' });
    save();
  }
  function deleteLawh(id) {
    state.lawhs = state.lawhs.filter(x => x.id !== id);
    state.pending.push({ op: 'lawh' });
    save();
  }
  function remindOnDate(iso, dateStr) {
    const old = new Date(iso);
    const d = new Date(dateStr + 'T00:00:00');
    d.setHours(old.getHours(), old.getMinutes(), 0, 0);
    return d.toISOString();
  }
  function localInputValue(iso) {
    if (!iso) return '';
    const d = new Date(iso), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function inputToIso(v) { return v ? new Date(v).toISOString() : null; }
  function lawhById(id) { return state.lawhs.find(x => x.id === id) || null; }
  function lawhProgress(l) {
    const mem = state.memorized[l.surah] || [];
    let c = 0;
    for (let a = l.from; a <= l.to; a++) if (mem.includes(a)) c++;
    return Math.round(c * 100 / (l.to - l.from + 1));
  }
  function dueLawhs() {
    const t = todayStr();
    const nowIso = new Date().toISOString();
    return state.lawhs.filter(l => {
      if (l.type === 'new' && l.done) return false;
      if (l.remindAt) return l.remindAt <= nowIso && (l.type === 'new' || !l.nextDue || l.nextDue <= t);
      return (l.type === 'review' && l.nextDue && l.nextDue <= t) || (l.type === 'new' && !l.done);
    });
  }
  function recordLawhReview(id, passed) {
    const l = lawhById(id);
    if (!l) return;
    l.stage = passed ? Math.min((l.stage || 0) + 1, REVIEW_INTERVALS.length - 1) : 0;
    l.nextDue = addDays(todayStr(), REVIEW_INTERVALS[l.stage]);
    if (l.remindAt) l.remindAt = remindOnDate(l.remindAt, l.nextDue);
    state.pending.push({ op: 'lawh' });
    save();
  }

  /* ---------- goals ---------- */
  function addGoal(g) {
    state.goals.push(g);
    state.pending.push({ op: 'goal' });
    save();
    return g.id;
  }
  function updateGoal(id, patch) {
    const g = state.goals.find(x => x.id === id);
    if (!g) return;
    Object.assign(g, patch);
    state.pending.push({ op: 'goal' });
    save();
  }
  function deleteGoal(id) {
    state.goals = state.goals.filter(x => x.id !== id);
    state.pending.push({ op: 'goal' });
    save();
  }

  /* ---------- web push ---------- */
  const VAPID_PUBLIC = 'BKV7rQo8gr8C4_3NmX4NoJxa0f3lZhIghQXYHLGreYy3-05l2tVIKckb5h6pDCIBoKokwIoqUtBbBv35t0t2bo8';
  function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  function urlB64ToU8(b) {
    const p = '='.repeat((4 - b.length % 4) % 4), s = (b + p).replace(/-/g, '+').replace(/_/g, '/');
    return Uint8Array.from(atob(s), c => c.charCodeAt(0));
  }
  async function pushCurrent() {
    if (!pushSupported()) return null;
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  }
  async function pushSubscribe() {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('denied');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VAPID_PUBLIC) });
    const r = await fetch('/api/push-sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ subscription: sub.toJSON() }) });
    if (!r.ok) throw new Error('server');
    localStorage.setItem('almaher_notif', '1');
    return sub;
  }
  async function pushUnsubscribe() {
    const sub = await pushCurrent();
    if (sub) {
      await fetch('/api/push-unsub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
  }
  async function pushTest() {
    const r = await fetch('/api/push-test', { method: 'POST', credentials: 'same-origin' });
    return r.json();
  }

  function surahProgress(surah, totalAyahs) {
    const m = (state.memorized[surah] || []).length;
    return totalAyahs ? Math.round(m * 100 / totalAyahs) : 0;
  }

  /* ---------- server sync ---------- */
  let me = null, meLoaded = false, pushTimer = null, pulling = false;
  async function fetchJSON(url, opts) {
    const r = await fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts));
    return r.json().catch(() => ({}));
  }
  /* مين مسجّل دخول: بنسأل السيرفر، ولو الشبكة وقعت أو التطبيق لسه صاحي بنفتكر آخر حساب معروف،
     عشان ما نطردش حد لحسابه لمجرد إن أول طلب ما كمّلش. الخروج بيتمسح من السيرفر ومن هنا. */
  const ME_KEY = 'maher.me.v1';
  const cachedMe = () => { try { return JSON.parse(localStorage.getItem(ME_KEY) || 'null'); } catch (e) { return null; } };
  const saveMe = u => { try { if (u) localStorage.setItem(ME_KEY, JSON.stringify(u)); else localStorage.removeItem(ME_KEY); } catch (e) {} };
  async function loadMe() {
    if (meLoaded) return me;
    const cached = cachedMe();
    try {
      const r = await fetch('/api/me', { credentials: 'same-origin', headers: { 'content-type': 'application/json' } });
      const d = await r.json().catch(() => null);
      if (r.ok && d && 'user' in d) { me = d.user; saveMe(me); } else { me = cached; }
    } catch (e) { me = cached; }
    meLoaded = true;
    return me;
  }
  function mergeServer(remote) {
    for (const [s, arr] of Object.entries(remote.memorized || {})) {
      const local = (state.memorized[s] ||= []);
      for (const a of arr) if (!local.includes(a)) local.push(a);
    }
    for (const [s, arr] of Object.entries(remote.difficult || {})) {
      const local = (state.difficult[s] ||= []);
      for (const a of arr) if (!local.includes(a)) local.push(a);
    }
    for (const [s, rs] of Object.entries(remote.surahs || {})) {
      const local = (state.surahs[s] ||= {});
      if (!local.updatedAt || (rs.completed && !local.completed)) Object.assign(local, rs);
    }
    const norm = v => String(v || '').slice(0, 19).replace('T', ' ');
    const known = new Set(state.tests.map(t => norm(t.ts) + '|' + t.surah + '|' + t.kind));
    for (const t of (remote.tests || [])) {
      const ts = norm(t.created_at || t.ts);
      const key = ts + '|' + t.surah + '|' + t.kind;
      if (!known.has(key)) { state.tests.push({ surah: t.surah, kind: t.kind, score: t.score, total: t.total, ts }); known.add(key); }
    }
    if (Array.isArray(remote.lawhs)) {
      const byId = {};
      for (const l of state.lawhs) byId[l.id] = l;
      for (const l of remote.lawhs) byId[l.id] = l;
      state.lawhs = Object.values(byId);
    }
    if (Array.isArray(remote.goals)) {
      const byId = {};
      for (const g of state.goals) byId[g.id] = g;
      for (const g of remote.goals) byId[g.id] = g;
      state.goals = Object.values(byId);
    }
    save();
  }
  async function pullAndMerge() {
    if (pulling) return;
    pulling = true;
    try {
      const user = await loadMe();
      if (!user) return;
      const remote = await fetchJSON('/api/state');
      if (remote && !remote.error) mergeServer(remote);
    } finally { pulling = false; }
  }
  function schedulePush() {
    if (!me) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushPending, 1200);
  }
  async function pushPending() {
    if (!me || !state.pending.length) return;
    const ops = state.pending; state.pending = [];
    const body = { memorized: {}, difficult: {}, unmemorized: {}, undifficult: {}, surahs: {}, tests: [], lawhs: null, goals: null };
    for (const o of ops) {
      if (o.op === 'memorize') (body.memorized[o.surah] ||= []).push(o.ayah);
      else if (o.op === 'unmemorize') (body.unmemorized[o.surah] ||= []).push(o.ayah);
      else if (o.op === 'difficult') (body.difficult[o.surah] ||= []).push(o.ayah);
      else if (o.op === 'undifficult') (body.undifficult[o.surah] ||= []).push(o.ayah);
      else if (o.op === 'surah') body.surahs[o.surah] = state.surahs[o.surah];
      else if (o.op === 'test') body.tests.push({ surah: o.surah, kind: o.kind, score: o.score, total: o.total });
      else if (o.op === 'lawh') body.lawhs = state.lawhs;
      else if (o.op === 'goal') body.goals = state.goals;
    }
    try {
      const r = await fetchJSON('/api/state', { method: 'POST', body: JSON.stringify(body) });
      if (r.error) state.pending = ops.concat(state.pending);
    } catch (e) { state.pending = ops.concat(state.pending); }
    saveLocalOnly();
  }
  function saveLocalOnly() { localStorage.setItem(LS_KEY, JSON.stringify(state)); }

  /* ---------- quran data ---------- */
  const cache = {};
  async function loadIndex() {
    if (!cache.index) cache.index = await (await fetch('/data/index.json')).json();
    return cache.index;
  }
  async function loadSurah(n) {
    if (!cache['s' + n]) cache['s' + n] = await (await fetch('/data/surah-' + String(n).padStart(3, '0') + '.json')).json();
    return cache['s' + n];
  }
  function normalizeAr(s) {
    return (s || '').replace(/[ً-ْٰـۖ-ۭ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/^سوره?\s*/, '').trim();
  }
  function audioUrl(reciter, surahN, ayah) {
    if (reciter.map) return reciter.map[surahN - 1] || reciter.map[0];
    if (reciter.type === 'surah') return `${reciter.base}${pad3(surahN)}.mp3`;
    if (reciter.type === 'eya') return `${reciter.base}${pad3(surahN)}${pad3(ayah.n)}.mp3`;
    return `${AUDIO_BASE}/${reciter.id}/${ayah.g}.mp3`;
  }

  /* ---------- chrome ---------- */
  /* القايمة: نقل أي صفحة بين الشريط الأساسي و«المزيد» = نقل سطرها بين المصفوفتين */
  function renderHeader(active) {
    const MAIN = [
      ['/surahs.html', 'السور'], ['/lawh.html', 'الألواح'], ['/review.html', 'المراجعة'], ['/goal.html', 'هدفي'],
    ];
    const MORE = [
      ['/library.html', 'المكتبة'], ['/qurra/', 'القراء'], ['/tafsir.html', 'التفسير'], ['/mutashabihat.html', 'المتشابهات'], ['/arbaeen.html', 'الأربعون النووية'], ['/qiraat.html', 'القراءات'], ['/mutoon.html', 'المتون العلمية'], ['/tahaddi.html', 'تحدي القرآن'],
    ];
    const moreActive = MORE.some(([h]) => h === active);
    const link = ([h, t], cls) => `<a href="${h}" class="${cls}${active === h ? ' active' : ''}">${t}</a>`;
    const person = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>`;
    return `<header class="site"><div class="container">
      <a class="brand" href="/">
        <img src="/assets/emblem-light.png" alt="الماهر" style="height:34px;width:auto;display:block">
        <span class="brand-name">الماهر<span class="tagline">بِالقُرآنِ مَعَ السَّفَرَةِ الكِرَامِ البَرَرَة</span></span></a>
      <nav class="main">${link(['/', 'الرئيسية'], 'nl-home') + ' ' + MAIN.map(l => link(l, l[0] === '/account.html' ? 'nl-acct' : '')).join('') + ' ' + MORE.map(l => link(l, 'nl-more')).join('')}<button type="button" class="more-btn${moreActive ? ' active' : ''}" onclick="AL.toggleMore(event)" aria-haspopup="true">المزيد ▾</button></nav>
      <div class="more-menu" id="moreMenu" hidden>${MORE.map(l => link(l, 'mm-link')).join('')}</div>
      <button type="button" class="langtog" data-noi18n onclick="AL.setLang('${LANG === 'en' ? 'ar' : 'en'}')" aria-label="${LANG === 'en' ? 'العربية' : 'English'}">${LANG === 'en' ? 'عربي' : 'English'}</button>
    </div></header>`;
  }
  let moreWired = false;
  function toggleMore(e) {
    if (e) e.stopPropagation();
    const m = document.getElementById('moreMenu');
    if (!m) return;
    m.hidden = !m.hidden;
    if (!moreWired) {
      moreWired = true;
      document.addEventListener('click', ev => {
        const mm = document.getElementById('moreMenu');
        if (mm && !mm.hidden && !(ev.target.closest && (ev.target.closest('.more-menu') || ev.target.closest('.more-btn')))) mm.hidden = true;
      });
    }
  }
  function renderFooter() {
    return `<footer class="site"><div class="container">
      <div class="cols">
        <div><h4>الماهر</h4><p>مشروع خيري مجاني — صدقة جارية لخدمة كتاب الله: حفظ ومراجعة وإتقان التلاوة بتجربة ذاتية دون إعلانات.</p></div>
        <div><h4>الموقع</h4><p><a href="/about.html">عن المشروع</a><br><a href="/arbaeen.html">الأربعون النووية</a><br><a href="/how.html">كيف تستخدم الموقع؟</a><br><a href="/report.html">الإبلاغ عن خطأ في آية أو تلاوة</a></p></div>
        <div><h4>تواصل</h4><p><a href="/contact.html">تواصل معنا</a><br><a href="/privacy.html">سياسة الخصوصية</a></p></div>
        
      </div>
      <div class="fine" style="margin-top:18px;border-top:0;padding-top:0;font-size:.78rem;opacity:.85">النص القرآني: مشروع تنزيل — <a href="https://tanzil.net" target="_blank" rel="noopener" style="color:#D4A73A;text-decoration:none">tanzil.net</a></div>
      <div class="fine">التلاوات على الماهر مجانية للاستماع والتحميل، وحقوق التسجيلات محفوظة لأصحابها. والموقع غير ربحي ولا يتربح من أي تلاوة، ولا نقبل التبرعات.</div>
      <div class="fine">وإن كنت صاحب حق على تسجيل وترغب في إزالته، راسلنا وسنزيله فورًا.</div>
      <div class="fine">الماهر — مجاني بالكامل، بلا إعلانات، وبياناتك محفوظة بأمان.</div>
    </div></footer>`;
  }


  // ---- persistent install button (PWA) — remove this block with the matching i18n strings ----
  (function installLauncher() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone || /panel-c4f81e/.test(location.pathname)) return;
    let dp = null, btn = null;
    const css = document.createElement('style');
    css.textContent = `
      #al-install-launcher{position:relative;margin:18px auto 6px;width:fit-content;display:flex;align-items:center;gap:8px;min-height:44px;border:1px solid #D4A73A;border-radius:999px;padding:7px 14px 7px 9px;background:#0F3A2F;color:#fff;font:700 .88rem Tajawal,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer;direction:rtl}
      #al-install-launcher img{width:32px;height:32px;border-radius:50%;display:block}
      #al-install-launcher:hover{background:#14503f;transform:translateY(-1px)}
      #al-install-help{position:fixed;inset:0;z-index:10000;background:rgba(8,31,26,.58);display:flex;align-items:flex-end;justify-content:center;padding:18px;direction:rtl}
      #al-install-help .sheet{width:min(440px,100%);background:#fffaf0;color:#1b3a30;border:1px solid #D4A73A;border-radius:20px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
      #al-install-help h3{margin:0 0 8px;color:#0f3a2f;font-size:1.05rem}#al-install-help p{margin:0 0 14px;color:#6a604f;font-size:.92rem;line-height:1.8}
      #al-install-help button{border:0;border-radius:999px;background:#D4A73A;color:#152a21;padding:9px 20px;font:700 .9rem Tajawal,system-ui,sans-serif;cursor:pointer}
      @media (max-width:560px){#al-install-launcher{padding:6px 12px 6px 8px}#al-install-launcher img{width:30px;height:30px}}
    `;
    document.head.appendChild(css);
    /* القاعدة: الزرار العائم ميبقاش فوق أي خانة إدخال أو زرار أو لينك */
    let raf = 0;
    const clearOfContent = () => {
      raf = 0;
      if (!btn || !btn.isConnected) return;
      const r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4]];
      let blocked = false;
      for (const [x, y] of pts) {
        for (const el of document.elementsFromPoint(x, y)) {
          if (el === btn || btn.contains(el)) continue;
          if (el.closest('#al-install-launcher')) continue;
          if (el.closest('input,textarea,select,button,a,[contenteditable="true"],.playerbar')) { blocked = true; break; }
        }
        if (blocked) break;
      }
      btn.style.opacity = blocked ? '0' : '1';
      btn.style.pointerEvents = blocked ? 'none' : 'auto';
      btn.style.transition = 'opacity .18s';
    };
    const checkSoon = () => { if (!raf) raf = requestAnimationFrame(clearOfContent); };
    const place = () => {
      if (!btn || !btn.isConnected) return;
      checkSoon();
      const player = document.querySelector('.playerbar');
      btn.style.bottom = player ? (player.getBoundingClientRect().height + 10) + 'px' : '16px';
      checkSoon();
    };
    const hide = () => { if (btn) btn.remove(); const h = document.getElementById('al-install-help'); if (h) h.remove(); };
    const helpText = () => {
      const ua = navigator.userAgent;
      if (/iphone|ipad|ipod/i.test(ua) && !window.MSStream) return 'لتثبيت التطبيق: اضغط زر المشاركة ⎙ في Safari ثم «إضافة إلى الشاشة الرئيسية». ستظهر أيقونة «الماهر» بين تطبيقاتك.';
      if (/android/i.test(ua)) return 'لتثبيت التطبيق: افتح قائمة المتصفح ⋮ ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». ستظهر أيقونة «الماهر» بين تطبيقاتك.';
      return 'إذا كان التثبيت متاحًا في متصفحك، ستجد أيقونة التثبيت داخل شريط العنوان أو في قائمة المتصفح. بعد التثبيت ستظهر أيقونة «الماهر» بين التطبيقات.';
    };
    const showHelp = () => {
      if (document.getElementById('al-install-help')) return;
      const h = document.createElement('div'); h.id = 'al-install-help';
      h.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="al-install-title"><h3 id="al-install-title">تثبيت تطبيق الماهر</h3><p>' + helpText() + '</p><button type="button" id="al-install-ok">تم</button></div>';
      document.body.appendChild(h);
      const close = () => h.remove();
      h.addEventListener('click', e => { if (e.target === h) close(); });
      document.getElementById('al-install-ok').onclick = close;
    };
    const addButton = () => {
      if (document.getElementById('al-install-launcher')) return;
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'al-install-launcher'; btn.setAttribute('aria-label', 'تثبيت التطبيق');
      btn.innerHTML = '<img src="/assets/icon-192.png" alt=""><span>تثبيت التطبيق</span>';
      btn.addEventListener('click', async () => {
        if (dp) {
          const ev = dp; dp = null; ev.prompt();
          try { const choice = await ev.userChoice; if (choice && choice.outcome === 'accepted') hide(); } catch (_) {}
        } else showHelp();
      });
      const ftr = document.getElementById('ftr');
      if (ftr && ftr.parentNode) ftr.parentNode.insertBefore(btn, ftr); else document.body.appendChild(btn);
      place();
    };
    if (document.body) addButton(); else document.addEventListener('DOMContentLoaded', addButton, { once: true });
    window.addEventListener('resize', place);
    window.addEventListener('scroll', checkSoon, { passive: true });
    new MutationObserver(place).observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; });
    window.addEventListener('appinstalled', hide);
  })();

  document.addEventListener('DOMContentLoaded', async () => {
    try { if (!/panel-c4f81e/.test(location.pathname)) fetch('/api/hit', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: '{}' }); } catch (_) {}
    await loadMe();
    if (me) pullAndMerge();
  });

  /* ---------- language (عربي / English) — remove with assets/i18n-en.js ---------- */
  let LANG = 'ar';
  try { LANG = localStorage.getItem('al_lang') === 'en' ? 'en' : 'ar'; } catch (e) {}
  function setLang(l) { try { localStorage.setItem('al_lang', l); } catch (e) {} location.reload(); }
  return {
    lang: LANG, setLang,
    RECITERS, REVIEW_INTERVALS, toAr, todayStr, addDays,
    get state() { return state; }, save, get me() { return me; }, loadMe, pullAndMerge, pushPending,
    markMemorized, markDifficult, touchSurah, completeSurah, setMastery, recordReviewResult, setNextReview, addTest,
    dueReviews, surahProgress, loadIndex, loadSurah, normalizeAr, audioUrl, reciterById, renderHeader, renderFooter, toggleMore, fetchJSON, addLawh, updateLawh, addGoal, updateGoal, deleteGoal, remindOnDate, localInputValue, inputToIso, pushSupported, pushSubscribe, pushUnsubscribe, pushCurrent, pushTest, deleteLawh, lawhById, lawhProgress, dueLawhs, recordLawhReview,
  };
})();
/* language layer loader */
if (AL.lang === 'en') { document.write('<script src="/assets/i18n-en-x.js"><\/script>'); document.write('<script src="/assets/i18n-en.js"><\/script>'); }

