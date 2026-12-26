/* اختبار الإتمام — أسئلة مولّدة من بيانات الآيات في الموقع، مش مكتوبة بإيد.
   ملف مستقل: يتشال بحذف هذا الملف + check.css + سطر التحميل من goal.html. */
window.MCK = (function () {
  const PER_Q = 30;        // ثانية لكل سؤال
  const SHOW_AT = 10;      // العدّاد يظهر في آخر ١٠ ثواني بس
  const PASS_RATIO = 0.8;  // ٨٠٪

  const strip = t => String(t)
    .replace(/[\u0610-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();

  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  const uniqBy = (arr, f) => { const seen = new Set(); return arr.filter(x => { const k = f(x); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const MARKS = /^[\u0610-\u061A\u06D6-\u06ED]+$/;
  /* يفصل آخر ٣ كلمات (من غير علامات الوقف اللي لوحدها) عن أول الآية */
  function splitTail(text) {
    const parts = String(text).split(/\s+/).filter(Boolean);
    let idx = parts.length, count = 0;
    while (idx > 0 && count < 3) { idx--; if (!MARKS.test(parts[idx])) count++; }
    const head = parts.slice(0, idx).join(' ').replace(/[\s\u06D6-\u06ED]+$/, '');
    const tail = parts.slice(idx).join(' ').replace(/^[\u0610-\u061A\u06D6-\u06ED]+\s*/, '');
    return { head, tail };
  }
  const tailOf = t => splitTail(t).tail;
  const similar = (pool, target, n) => {
    const scored = pool.map(z => ({ z, d: Math.abs(z.text.length - target.text.length) })).sort((a, b) => a.d - b.d);
    return shuffle(scored.slice(0, Math.max(n * 2, n))).slice(0, n).map(x => x.z);
  };

  async function loadRange(g0, g1) {
    const idx = await AL.loadIndex();
    const out = [];
    for (const s of idx.surahs) {
      const first = s.start, last = s.start + s.ayahs - 1;
      if (last < g0) continue;
      if (first > g1) break;
      const d = await AL.loadSurah(s.n);
      for (const ay of d.ayahs) {
        const g = s.start + ay.n - 1;
        if (g < g0 || g > g1) continue;
        out.push({ n: s.n, a: ay.n, text: ay.text, total: s.ayahs, name: s.name, g });
      }
    }
    return out;
  }

  /* أسئلة استُخدمت في المحاولات السابقة في نفس الجلسة، عشان «جرّب تاني» يجيب أسئلة مختلفة */
  const seen = new Set();
  const sigOf = c => c.t + ':' + c.x.n + ':' + c.x.a;

  /* آيات من برّه الهدف، بتستخدم كبدائل لما السورة قصيرة ومفيهاش بدائل كفاية */
  async function loadExtras(ayat) {
    try {
      const idx = await AL.loadIndex();
      const have = new Set(ayat.map(x => x.n));
      const out = [];
      for (const s of idx.surahs) {
        if (have.has(s.n) || s.ayahs < 8) continue;
        const d = await AL.loadSurah(s.n);
        out.push(...d.ayahs.filter(a => a.text.split(/\s+/).length >= 4 && a.text.length >= 20).map(a => ({ n: s.n, a: a.n, text: a.text, total: s.ayahs, name: s.name })));
        if (out.length >= 40) break;
      }
      return out;
    } catch (e) { return []; }
  }

  /* يبني أسئلة من الآيات: كل سؤال من آية واحدة، وأنواع قابلة للتوليد من النص */
  function build(ayat, extra) {
    extra = extra || [];
    if (!ayat.length) return [];
    const byS = new Map();
    ayat.forEach(x => { if (!byS.has(x.n)) byS.set(x.n, []); byS.get(x.n).push(x); });
    const dup = new Map();
    ayat.forEach(x => { const k = strip(x.text); dup.set(k, (dup.get(k) || 0) + 1); });
    const pos = new Map(ayat.map((x, i) => [x.n + ':' + x.a, i]));
    const total = ayat.length;
    const want = Math.min(15, Math.max(10, Math.ceil(total / 3)));
    const count = Math.max(4, Math.min(want, total * 2));

    const cands = [];
    for (const x of ayat) {
      const i = pos.get(x.n + ':' + x.a);
      const sib = byS.get(x.n);
      const nxt = sib.find(y => y.a === x.a + 1);
      if (nxt && x.text.length <= 190 && nxt.text.length <= 190 && dup.get(strip(nxt.text)) === 1) {
        cands.push({ t: 'follow', i, x, y: nxt });
      }
      const w = x.text.split(/\s+/);
      if (w.length >= 7 && w.length <= 60) {
        const { head, tail } = splitTail(x.text);
        const tailKey = strip(tail);
        const endsWith = sib.filter(z => strip(z.text).endsWith(tailKey)).length;
        if (tailKey.length >= 6 && endsWith === 1) cands.push({ t: 'complete', i, x, head, tail });
      }
      const y2 = sib.find(y => y.a === x.a + 1), y3 = sib.find(y => y.a === x.a + 2);
      if (y2 && y3 && [x, y2, y3].every(z => z.text.length <= 150 && dup.get(strip(z.text)) === 1)) {
        cands.push({ t: 'order', i, x, trio: [x, y2, y3] });
      }
    }
    if (!cands.length) return [];

    const chosen = [], used = new Set();
    if (cands.every(c => seen.has(sigOf(c)))) seen.clear();
    for (let b = 0; b < count; b++) {
      const lo = Math.floor(b * total / count), hi = Math.floor((b + 1) * total / count) - 1;
      const inB = cands.filter(c => c.i >= lo && c.i <= hi && !used.has(c.i));
      if (!inB.length) continue;
      const fresh = inB.filter(c => !seen.has(sigOf(c)));
      const pool = fresh.length ? fresh : inB;
      const lastT = chosen.slice(-2).map(c => c.t);
      const pref = pool.filter(c => !lastT.includes(c.t));
      const one = shuffle(pref.length ? pref : pool)[0];
      chosen.push(one); used.add(one.i); seen.add(sigOf(one));
      if (one.t === 'order') { used.add(one.i + 1); used.add(one.i + 2); }
    }
    for (const c of shuffle(cands)) {
      if (chosen.length >= count) break;
      if (chosen.some(x => x.t === c.t && x.i === c.i)) continue;
      if (c.t === 'order' && chosen.some(x => x.t === 'order' && Math.abs(x.i - c.i) < 3)) continue;
      chosen.push(c); seen.add(sigOf(c));
    }
    chosen.sort((a, b) => a.i - b.i);

    const qs = [];
    for (const c of chosen) {
      if (c.t === 'follow') {
        const pool = byS.get(c.x.n).filter(z => z.a !== c.x.a && z.a !== c.y.a && z.text.length <= 190 && dup.get(strip(z.text)) === 1);
        let ds = similar(pool, c.y, 3);
        if (ds.length < 3) ds = ds.concat(similar(extra, c.y, 3 - ds.length));
        const opts = uniqBy([c.y, ...ds], z => strip(z.text));
        if (opts.length < 4) continue;
        qs.push({ type: 'follow', s: c.x.n, a: c.x.a, q: 'أي آية تلي هذه الآية؟', ayah: c.x.text, options: shuffle(opts.map(z => ({ text: z.text, ok: z.a === c.y.a }))) });
      } else if (c.t === 'complete') {
        const pool = ayat.filter(z => z.a !== c.x.a && z.n === c.x.n);
        const tails = uniqBy(pool.map(z => ({ text: tailOf(z.text) })), z => strip(z.text)).filter(z => strip(z.text) !== strip(c.tail) && strip(z.text).length >= 5);
        let ds = similar(tails, { text: c.tail }, 3);
        if (ds.length < 3) {
          const far = uniqBy(ayat.filter(z => z.n !== c.x.n).concat(extra).map(z => ({ text: tailOf(z.text) })), z => strip(z.text));
          ds = ds.concat(similar(far.filter(z => strip(z.text) !== strip(c.tail)), { text: c.tail }, 3 - ds.length));
        }
        if (ds.length < 3) continue;
        qs.push({ type: 'complete', s: c.x.n, a: c.x.a, q: 'كمّل الآية', ayah: c.head + ' …', options: shuffle([{ text: c.tail, ok: true }, ...ds.map(z => ({ text: z.text, ok: false }))]) });
      } else {
        const chips = shuffle(c.trio.map((z, k) => ({ text: z.text, rank: k })));
        qs.push({ type: 'order', s: c.x.n, a: c.x.a, q: 'رتّب الآيات بترتيب المصحف', chips });
      }
    }
    return qs;
  }

  /* ---------- الواجهة ---------- */
  let root = null, st = null, onPassCb = null, onCloseCb = null;

  const esc = t => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

  function ensure() {
    if (root) return root;
    root = document.createElement('div');
    root.className = 'mck';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="mck-sheet" id="mckSheet"></div>';
    document.body.appendChild(root);
    return root;
  }
  function close() {
    if (st && st.timer) clearInterval(st.timer);
    if (root) { root.classList.remove('open'); root.innerHTML = '<div class="mck-sheet" id="mckSheet"></div>'; }
    document.body.style.overflow = '';
    st = null;
    if (onCloseCb) { const f = onCloseCb; onCloseCb = null; f(); }
  }
  const sheet = () => root.querySelector('#mckSheet');

  async function start(opts) {
    ensure();
    onPassCb = opts.onPass; onCloseCb = opts.onClose || null;
    root.classList.add('open');
    document.body.style.overflow = 'hidden';
    const g = opts.goal;
    sheet().innerHTML = '<div class="mck-load"><span class="mck-spin"></span>بنجهّز الأسئلة…</div>';
    let ayat = [];
    try { ayat = await loadRange(g.g0, g.g1); } catch (e) {}
    const extra = ayat.length < 12 ? await loadExtras(ayat) : [];
    const qs = build(ayat, extra);
    if (!qs.length) {
      sheet().innerHTML = '<div class="mck-head"><h3>اختبار الإتمام</h3></div><p class="mck-note">مش لاقي آيات كفاية في الهدف ده عشان نعمل أسئلة. جرّب تاني بعد شوية.</p><div class="mck-foot"><button class="mck-btn ghost" data-mck="close">رجوع</button></div>';
      bind(); return;
    }
    st = { goal: g, goalName: opts.goalName || '', all: qs, i: 0, score: 0, timer: null, left: 0, answered: false };
    intro();
  }

  function intro() {
    const q = st.all.length, need = Math.ceil(q * PASS_RATIO);
    sheet().innerHTML = `
      <div class="mck-head"><h3>اختبار الإتمام</h3><span class="mck-step">قبل كارت الإنجاز</span></div>
      ${st.goalName ? `<p class="mck-q">${esc(st.goalName)}</p>` : ''}
      <ul class="mck-list">
        <li><b>${AL.toAr(q)}</b> سؤال من آيات هدفك، مولّدة من نص المصحف اللي في الموقع.</li>
        <li>٣٠ ثانية للسؤال — والعدّاد بيبان في آخر ١٠ ثواني بس.</li>
        <li>النجاح من <b>${AL.toAr(need)}</b> صح من ${AL.toAr(q)} (٨٠٪).</li>
        <li>لو ما نجحتش، تقدر تعيده بأسئلة تانية.</li>
      </ul>
      <p class="mck-note">الاختبار ده <b>تشجيع مش إثبات</b> — محدش يمنعك تفتح المصحف، بس الغرض إنه يطمّنك إن الحفظ ثابت فعلًا.</p>
      <div class="mck-foot"><button class="mck-btn gold" data-mck="go">ابدأ الاختبار</button><button class="mck-btn ghost" data-mck="close">رجوع</button></div>`;
    bind();
  }

  function renderQ() {
    const q = st.all[st.i];
    st.answered = false;
    const pct = Math.round(st.i * 100 / st.all.length);
    let body;
    if (q.type === 'order') {
      body = `<div class="mck-chips">${q.chips.map((c, k) => `<button type="button" class="mck-chip" data-chip="${k}"><span class="mck-rank"></span><span class="mck-txt">${esc(c.text)}</span></button>`).join('')}</div>
        <div class="mck-foot"><button class="mck-btn gold" data-mck="check" disabled>تحقق</button><button class="mck-btn ghost" data-mck="next" hidden>التالي</button></div>`;
    } else {
      body = `<div class="mck-ayah">${esc(q.ayah)}</div>
        <div class="mck-opts">${q.options.map((o, k) => `<button type="button" class="mck-opt" data-opt="${k}">${esc(o.text)}</button>`).join('')}</div>
        <div class="mck-foot"><button class="mck-btn ghost" data-mck="next" hidden>التالي</button></div>`;
    }
    sheet().innerHTML = `
      <div class="mck-head"><h3>اختبار الإتمام</h3><span class="mck-step">${AL.toAr(st.i + 1)} من ${AL.toAr(st.all.length)}</span><span class="mck-timer hide" id="mckTimer"></span></div>
      <div class="mck-bar"><i style="width:${pct}%"></i></div>
      <p class="mck-q">${esc(q.q)}</p>
      ${body}`;
    bind();
    sheet().scrollTop = 0;
    startTimer();
  }

  function startTimer() {
    const el = () => root.querySelector('#mckTimer');
    st.left = PER_Q;
    if (st.timer) clearInterval(st.timer);
    const paint = () => {
      const t = el(); if (!t) return;
      if (st.left > SHOW_AT) { t.classList.add('hide'); return; }
      t.classList.remove('hide');
      t.classList.toggle('hot', st.left <= 5);
      t.textContent = AL.toAr(Math.max(0, st.left)) + ' ث';
    };
    paint();
    st.timer = setInterval(() => {
      st.left--;
      paint();
      if (st.left <= 0) { clearInterval(st.timer); st.timer = null; timeUp(); }
    }, 1000);
  }

  function stopTimer() { if (st.timer) { clearInterval(st.timer); st.timer = null; } const t = root.querySelector('#mckTimer'); if (t) t.classList.add('hide'); }

  function timeUp() {
    if (st.answered) return;
    const q = st.all[st.i];
    st.answered = true;
    if (q.type === 'order') {
      revealOrder(q);
      const b = root.querySelector('[data-mck="check"]'); if (b) b.hidden = true;
    } else {
      root.querySelectorAll('.mck-opt').forEach(o => { o.disabled = true; if (q.options[+o.dataset.opt].ok) o.classList.add('ok'); else o.classList.add('dim'); });
    }
    showNext('انتهى الوقت');
  }

  /* يعرض الترتيب الصح بإعادة ترتيب الشرائح */
  function revealOrder(q) {
    const box = root.querySelector('.mck-chips');
    if (!box) return;
    const els = [...box.children].sort((a, b) => q.chips[+a.dataset.chip].rank - q.chips[+b.dataset.chip].rank);
    els.forEach((el, i) => {
      el.disabled = true;
      el.classList.add('ok');
      const r = el.querySelector('.mck-rank'); if (r) r.textContent = AL.toAr(i + 1);
      box.appendChild(el);
    });
  }

  function showNext(note) {
    const foot = root.querySelector('.mck-foot');
    if (!foot) return;
    const btn = foot.querySelector('[data-mck="next"]');
    if (btn) {
      btn.hidden = false;
      btn.textContent = st.i + 1 >= st.all.length ? 'النتيجة' : 'التالي';
      btn.dataset.note = note || '';
      if (note) { const n = document.createElement('span'); n.className = 'mck-why'; n.textContent = note; foot.insertBefore(n, btn); }
      setTimeout(() => { try { btn.scrollIntoView({ block: 'nearest' }); } catch (e) {} }, 30);
    }
  }

  function markOrder(ok) {}

  function answer(optIdx) {
    if (st.answered) return;
    const q = st.all[st.i];
    st.answered = true;
    stopTimer();
    const ok = !!q.options[optIdx].ok;
    if (ok) st.score++;
    root.querySelectorAll('.mck-opt').forEach(o => {
      o.disabled = true;
      const good = q.options[+o.dataset.opt].ok;
      if (good) o.classList.add('ok');
      else if (+o.dataset.opt === optIdx) o.classList.add('bad');
      else o.classList.add('dim');
    });
    showNext(ok ? '' : 'الإجابة الصح مظللة');
  }

  let picks = [];
  function chipTap(k) {
    if (st.answered) return;
    const chips = [...root.querySelectorAll('.mck-chip')];
    const idx = picks.indexOf(k);
    if (idx >= 0) { picks.splice(idx, 1); }
    else if (picks.length < 3) picks.push(k);
    chips.forEach(c => { const p = picks.indexOf(+c.dataset.chip); const r = c.querySelector('.mck-rank'); r.textContent = p >= 0 ? AL.toAr(p + 1) : ''; c.classList.toggle('picked', p >= 0); });
    const b = root.querySelector('[data-mck="check"]'); if (b) b.disabled = picks.length !== 3;
  }

  function checkOrder() {
    if (st.answered || picks.length !== 3) return;
    const q = st.all[st.i];
    st.answered = true;
    stopTimer();
    const ok = picks.every((k, i) => q.chips[k].rank === i);
    if (ok) st.score++;
    root.querySelectorAll('.mck-chip').forEach(c => {
      c.disabled = true;
      const p = picks.indexOf(+c.dataset.chip);
      c.classList.add(ok || p === q.chips[+c.dataset.chip].rank ? 'ok' : 'bad');
    });
    if (ok) showNext('');
    else { revealOrder(q); showNext('ده الترتيب الصح'); }
  }

  function next() {
    if (st.i + 1 >= st.all.length) return result();
    st.i++; picks = [];
    renderQ();
  }

  function result() {
    const total = st.all.length, score = st.score;
    const pct = Math.round(score * 100 / total);
    const pass = pct >= Math.round(PASS_RATIO * 100);
    const need = Math.ceil(total * PASS_RATIO);
    sheet().innerHTML = `
      <div class="mck-head"><h3>${pass ? 'عدّيت الاختبار' : 'محتاج محاولة تانية'}</h3></div>
      <div class="mck-score ${pass ? 'ok' : 'bad'}"><b>${AL.toAr(score)} من ${AL.toAr(total)}</b><span>${AL.toAr(pct)}٪</span></div>
      <p class="mck-note">${pass
        ? 'ما شاء الله. الاختبار ده تشجيع مش إثبات — كارت الإنجاز بقى مفتوح باسمك.'
        : `النجاح من ${AL.toAr(need)} صح من ${AL.toAr(total)}. جرّب تاني — الأسئلة بتتغير كل محاولة.`}</p>
      <div class="mck-foot">
        ${pass ? '<button class="mck-btn gold" data-mck="pass">افتح كارت الإنجاز</button>' : '<button class="mck-btn gold" data-mck="retry">جرّب تاني</button>'}
        <button class="mck-btn ghost" data-mck="close">رجوع</button>
      </div>`;
    bind();
  }

  function bind() {
    root.querySelectorAll('[data-mck]').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.mck;
        if (k === 'go') renderQ();
        else if (k === 'next') next();
        else if (k === 'check') checkOrder();
        else if (k === 'retry') start({ goal: st.goal, goalName: st.goalName, onPass: onPassCb, onClose: onCloseCb });
        else if (k === 'pass') { const cb = onPassCb; const res = { score: st.score, total: st.all.length }; const g = st.goal; close(); if (cb) cb(res, g); }
        else if (k === 'close') close();
      };
    });
    root.querySelectorAll('.mck-opt').forEach(o => o.onclick = () => answer(+o.dataset.opt));
    root.querySelectorAll('.mck-chip').forEach(c => c.onclick = () => chipTap(+c.dataset.chip));
  }

  return { start, close };
})();
