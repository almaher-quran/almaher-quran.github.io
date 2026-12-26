/* هدفي — screen logic. Goal data model is unchanged (AL.state.goals); only the presentation is new. */
(async () => {
  document.getElementById('hdr').innerHTML = AL.renderHeader('/goal.html');
  document.getElementById('ftr').innerHTML = AL.renderFooter();
  const [idx, jr] = await Promise.all([AL.loadIndex(), fetch('/data/juz-rub.json').then(r => r.json())]);
  const surahs = idx.surahs;
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  const globalOf = (s, a) => surahs[s - 1].start + a - 1;
  function posOf(g) {
    let lo = 0, hi = surahs.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (surahs[m].start <= g) lo = m; else hi = m - 1; }
    const s = surahs[lo];
    return { n: s.n, a: g - s.start + 1, name: s.name, ayahs: s.ayahs };
  }
  const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const fmtDate = ds => { const d = new Date(ds + 'T00:00:00'); return WD[d.getDay()] + ' ' + AL.toAr(d.getDate()) + ' ' + MO[d.getMonth()]; };
  const nameOf = n => (surahs.find(s => s.n === n) || {}).name || ('سورة ' + n);
  const diffDays = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);

  /* demo data for preview hosts only: in memory, never saved, never synced */
  const LIVE_HOSTS = ['almaher-quran.pages.dev'];
  const demo = !LIVE_HOSTS.includes(location.hostname) ? new URLSearchParams(location.search).get('demo') : null;
  let MEM = null;
  const memOf = n => (MEM ? MEM[n] : AL.state.memorized[n]) || [];
  let goalsList;
  if (demo) {
    const mulk = surahs[66];
    const today0 = AL.todayStr();
    const fin = demo === 'done';
    const g0 = mulk.start, g1 = g0 + mulk.ayahs - 1;
    const start = AL.addDays(today0, fin ? -25 : -8);
    const sessions = [];
    for (let i = 0; i < 20; i++) { const gs = g0 + Math.round(i * mulk.ayahs / 20), ge = (i === 19 ? g1 : g0 + Math.round((i + 1) * mulk.ayahs / 20) - 1); sessions.push({ n: i + 1, gs, ge, date: AL.addDays(start, Math.round(i * 30 / 20)) }); }
    goalsList = [{ id: 1, unit: 'ayah', amount: mulk.ayahs, period: 'month', daysPerWeek: 5, g0, g1, startDate: start, sessions, doneAt: fin ? today0 : null, honored: true, title: "حفظ ٣٠ آية في شهر" }];
    MEM = { 67: Array.from({ length: fin ? mulk.ayahs : 7 }, (_, i) => i + 1) };
    $('demonote').hidden = false; $('demonote').textContent = 'عرض تجريبي — بيانات وهمية، مش بتتحفظ.';
  }
  const getGoals = () => (demo ? goalsList : (AL.state.goals || []));

  function describeRange(g0, g1) {
    const parts = []; let g = g0;
    while (g <= g1) {
      const p = posOf(g);
      const last = Math.min(g1, surahs[p.n - 1].start + p.ayahs - 1);
      const aEnd = last - surahs[p.n - 1].start + 1;
      parts.push(parts.length ? `ثم ${p.name} إلى الآية ${AL.toAr(aEnd)}` : `${p.name}: من الآية ${AL.toAr(p.a)} إلى ${AL.toAr(aEnd)}`);
      g = last + 1;
    }
    return parts.join('، ');
  }
  function segments(gs, ge) {
    const out = []; let g = gs;
    while (g <= ge) {
      const p = posOf(g);
      const last = Math.min(ge, surahs[p.n - 1].start + p.ayahs - 1);
      out.push({ n: p.n, name: p.name, from: p.a, to: last - surahs[p.n - 1].start + 1 });
      g = last + 1;
    }
    return out;
  }
  function segUrls(segs, extra) {
    const urls = new Array(segs.length);
    let next = '/goal.html', nextLabel = 'العودة إلى خطتي';
    for (let i = segs.length - 1; i >= 0; i--) {
      const sg = segs[i];
      urls[i] = `/surah.html?n=${sg.n}&from=${sg.from}&to=${sg.to}&gnext=${encodeURIComponent(next)}&glabel=${encodeURIComponent(nextLabel)}`;
      next = urls[i];
      nextLabel = `الجزء التالي: ${sg.name} من الآية ${AL.toAr(sg.from)}`;
    }
    return urls;
  }
  function segProgress(sg) {
    const mem = new Set(memOf(sg.n)); let c = 0;
    for (let a = sg.from; a <= sg.to; a++) if (mem.has(a)) c++;
    return Math.round(c * 100 / (sg.to - sg.from + 1));
  }
  function countIn(g0, g1) {
    let c = 0;
    for (const s of surahs) {
      if (s.start > g1) break;
      if (s.start + s.ayahs - 1 < g0) continue;
      for (const a of memOf(s.n)) { if (a < 1 || a > s.ayahs) continue; const ga = s.start + a - 1; if (ga >= g0 && ga <= g1) c++; }
    }
    return c;
  }
  function suggestG() {
    for (const s of surahs) { const mem = new Set(AL.state.memorized[s.n] || []); for (let a = 1; a <= s.ayahs; a++) if (!mem.has(a)) return s.start + a - 1; }
    return 1;
  }
  const sug = suggestG(), sugPos = posOf(sug);

  /* ---------- create form (unchanged logic) ---------- */
  const dpwSel = $('g-dpw'), unitSel = $('g-unit'), amountI = $('g-amount'), startRow = $('g-startrow');
  dpwSel.innerHTML = [1, 2, 3, 4, 5, 6, 7].map(d => `<option value="${d}" ${d === 5 ? 'selected' : ''}>${AL.toAr(d)}</option>`).join('');
  function refOfG(starts, g) { let r = 0; for (let i = 0; i < starts.length; i++) { if (globalOf(starts[i][0], starts[i][1]) <= g) r = i; else break; } return r + 1; }
  let fullMode = false;
  function fillFrom(sN, val) {
    const meta = surahs[sN - 1], s = $('g-from');
    if (!meta || !s) return;
    s.innerHTML = Array.from({ length: meta.ayahs }, (_, i) => `<option value="${i + 1}" ${i + 1 === val ? 'selected' : ''}>${AL.toAr(i + 1)}</option>`).join('');
  }
  function paintFull() {
    const b = $('g-full'); if (!b) return;
    const m = surahs[+$('g-surah').value - 1];
    const on = !!fullMode && +$('g-from').value === 1 && Math.max(1, +amountI.value || 1) === m.ayahs;
    b.classList.toggle('on', on);
    b.textContent = on ? `السورة كاملة ✓ (${AL.toAr(m.ayahs)} آية)` : 'السورة كاملة';
  }
  function renderStartRow() {
    const u = unitSel.value;
    if (u === 'ayah') {
      startRow.innerHTML = `<label>ابدأ من السورة<br><select id="g-surah" style="min-width:200px">${surahs.map(s => `<option value="${s.n}" ${s.n === sugPos.n ? 'selected' : ''}>${AL.toAr(s.n)}. ${s.name}</option>`).join('')}</select></label>
        <label>من الآية<br><select id="g-from" style="min-width:104px"></select></label>
        <div class="g-fullrow"><button type="button" class="g-full" id="g-full">السورة كاملة</button></div>`;
      fillFrom(+$('g-surah').value, sugPos.a);
      $('g-surah').onchange = () => {
        const m = surahs[+$('g-surah').value - 1];
        fillFrom(m.n, 1);
        if (fullMode) amountI.value = m.ayahs;
        paintFull(); preview();
      };
      $('g-from').onchange = () => { fullMode = false; paintFull(); preview(); };
      $('g-full').onclick = () => {
        const m = surahs[+$('g-surah').value - 1];
        fullMode = true; fillFrom(m.n, 1); amountI.value = m.ayahs;
        paintFull(); preview();
      };
    } else {
      const starts = u === 'rub' ? jr.rubStarts : jr.juzStarts;
      const label = u === 'rub' ? 'ابدأ من الربع' : 'ابدأ من الجزء';
      const def = refOfG(starts, sug);
      startRow.innerHTML = `<label>${label}<br><select id="g-ref" style="min-width:280px">${starts.map((st, i) => `<option value="${i + 1}" ${i + 1 === def ? 'selected' : ''}>${u === 'rub' ? 'الربع' : 'الجزء'} ${AL.toAr(i + 1)} — يبدأ من ${nameOf(st[0])} آية ${AL.toAr(st[1])}</option>`).join('')}</select></label>`;
      $('g-ref').onchange = preview;
    }
    preview();
  }
  const period = () => document.querySelector('input[name=g-period]:checked').value;  function computeRange() {
    const u = unitSel.value, amount = Math.max(1, +amountI.value || 1);
    let g0, g1, err = null;
    if (u === 'ayah') {
      const sN = +$('g-surah').value, from = +$('g-from').value, meta = surahs[sN - 1];
      if (!from || from < 1 || from > meta.ayahs) err = `تأكد من رقم الآية (من ١ إلى ${AL.toAr(meta.ayahs)}).`;
      g0 = globalOf(sN, Math.min(Math.max(from || 1, 1), meta.ayahs));
      g1 = Math.min(g0 + amount - 1, 6236);
      if (amount > 6236 - g0 + 1) err = 'المقدار أكبر مما تبقى من المصحف بعد نقطة البداية.';
    } else {
      const starts = u === 'rub' ? jr.rubStarts : jr.juzStarts, ref = +$('g-ref').value;
      const last = Math.min(ref + amount - 1, starts.length);
      if (ref + amount - 1 > starts.length) err = `المقدار أكبر مما تبقى (آخر ${u === 'rub' ? 'ربع' : 'جزء'} هو ${AL.toAr(starts.length)}).`;
      g0 = globalOf(starts[ref - 1][0], starts[ref - 1][1]);
      g1 = last === starts.length ? 6236 : globalOf(starts[last][0], starts[last][1]) - 1;
    }
    return { g0, g1, err };
  }
  function preview() {
    const { g0, g1, err } = computeRange(), el = $('g-preview');
    if (err) { el.textContent = err; return; }
    const span = g1 - g0 + 1, dpw = +dpwSel.value, count = period() === 'week' ? dpw : dpw * 4, per = Math.ceil(span / count);
    const sessWord = count === 1 ? 'حصة واحدة' : count === 2 ? 'حصتان' : count <= 10 ? `${AL.toAr(count)} حصص` : `${AL.toAr(count)} حصة`;
    el.textContent = `الخطة: ${sessWord} × نحو ${AL.toAr(per)} ${per > 2 ? 'آيات' : 'آية'} — ${describeRange(g0, g1)}`;
  }
  unitSel.onchange = () => { fullMode = false; amountI.value = unitSel.value === 'ayah' ? 10 : 1; renderStartRow(); };
  amountI.oninput = () => { fullMode = false; paintFull(); preview(); }; dpwSel.onchange = preview;
  document.querySelectorAll('input[name=g-period]').forEach(r => r.onchange = preview);
  renderStartRow();
  function unitTitle(u, amount) {
    if (u === 'ayah') return `${AL.toAr(amount)} آية`;
    if (u === 'rub') return amount === 1 ? 'ربعًا' : `${AL.toAr(amount)} أرباع`;
    return amount === 1 ? 'جزءًا' : amount === 2 ? 'جزأين' : `${AL.toAr(amount)} أجزاء`;
  }
  $('g-create').onclick = () => {
    if (demo) { $('g-msg').textContent = ' (عرض تجريبي — مش بيحفظ)'; return; }
    const msg = $('g-msg'), { g0, g1, err } = computeRange();
    if (err) { msg.innerHTML = `<span style="color:#a33a3a"> ${esc(err)}</span>`; return; }
    const u = unitSel.value, amount = Math.max(1, +amountI.value || 1), per7 = +dpwSel.value, pd = period();
    const count = pd === 'week' ? per7 : per7 * 4, span = g1 - g0 + 1, per = Math.ceil(span / count), periodDays = pd === 'week' ? 7 : 30, start = AL.todayStr();
    const sessions = [];
    for (let i = 0; i < count; i++) { const gs = g0 + i * per; if (gs > g1) break; sessions.push({ n: i + 1, gs, ge: Math.min(gs + per - 1, g1), date: AL.addDays(start, Math.round(i * periodDays / count)) }); }
    const g = { id: Date.now(), unit: u, amount, period: pd, daysPerWeek: per7, g0, g1, startDate: start, sessions, doneAt: null, honored: false, title: `حفظ ${unitTitle(u, amount)} في ${pd === 'week' ? 'أسبوع' : 'شهر'}` };
    if (u === 'ayah') { g.startSurah = +$('g-surah').value; g.startAyah = +$('g-from').value; } else g.startRef = +$('g-ref').value;
    AL.addGoal(g);
    msg.textContent = ''; $('newgoal').style.display = 'none';
    render();
  };

  async function award(g) {
    if (demo) return;
    if (!g.doneAt) AL.updateGoal(g.id, { doneAt: AL.todayStr() });
    if (g.honored) return;
    if (AL.me) {
      try { await AL.fetchJSON('/api/state', { method: 'POST', body: JSON.stringify({ selfHonor: 'أتم هدف ' + g.title }) }); AL.updateGoal(g.id, { honored: true }); } catch (e) {}
    }
  }

  /* ---------- derived numbers ---------- */
  const ROSETTE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8a6414" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="5"/><circle cx="12" cy="16" r="5"/><circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5"/></svg>';
  const sessWord = n => n === 1 ? 'حصة' : n === 2 ? 'حصتان' : n <= 10 ? 'حصص' : 'حصة';
  function stats(g) {
    const total = g.g1 - g.g0 + 1, got = countIn(g.g0, g.g1);
    const today = AL.todayStr();
    const periodDays = g.period === 'week' ? 7 : 30;
    const endDate = AL.addDays(g.startDate, periodDays - 1);
    const sess = g.sessions.map(s => { const span = s.ge - s.gs + 1, c = countIn(s.gs, s.ge); return Object.assign({}, s, { span, c, full: c >= span }); });
    const doneN = sess.filter(s => s.full).length;
    let lead = 0; while (lead < sess.length && sess[lead].full) lead++;
    let cur = sess.find(s => !s.full && s.date <= today) || sess.find(s => !s.full) || null;
    return { total, got, pct: Math.round(got * 100 / total), today, endDate, sess, doneN, streak: lead, cur, daysLeft: Math.max(0, diffDays(today, endDate)) };
  }
  const goalTitle = g => MG.titleOf(idx, jr, g.g0, g.g1, g.title.replace(/ في (أسبوع|شهر)$/, ''));
  const goalMeta = g => `${AL.toAr(g.g1 - g.g0 + 1)} آية في ${g.period === 'week' ? 'أسبوع' : 'شهر'}`;

  /* ---------- sections ---------- */
  function heroActive(g, st) {
    const R = 45, C = 2 * Math.PI * R, dash = C * st.pct / 100;
    return `<div class="goal-hero">
      <div class="toprow"><span class="badge2">هدف نشِط</span><span class="sp"></span><span>ينتهي ${MG.fmtShort(st.endDate)}</span></div>
      <h2>${esc(goalTitle(g))}</h2>
      <div class="meta">${goalMeta(g)} · ${AL.toAr(g.daysPerWeek)} أيام في الأسبوع</div>
      <div class="ringrow">
        <div class="ring"><svg width="106" height="106" viewBox="0 0 106 106"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6D98A"/><stop offset="1" stop-color="#C79A2E"/></linearGradient></defs>
          <circle cx="53" cy="53" r="${R}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/>
          <circle cx="53" cy="53" r="${R}" fill="none" stroke="url(#rg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${C.toFixed(1)}"/></svg>
          <div class="mid"><b>${AL.toAr(st.pct)}٪</b><span>من الهدف</span></div></div>
        <div class="stats2">
          <div><b>${AL.toAr(st.got)}</b><span>آيات حفظتها</span></div>
          <div><b>${AL.toAr(st.total - st.got)}</b><span>آية باقية</span></div>
          <div><b>${AL.toAr(st.doneN)} من ${AL.toAr(st.sess.length)}</b><span>حصص خلصت</span></div>
          <div><b>${AL.toAr(st.daysLeft)}</b><span>يوم باقي</span></div>
        </div></div></div>`;
  }
  function heroEmpty(hasDone) {
    return `<div class="goal-empty"><h2>مافيش هدف نشِط</h2><p>اختار هدفك وجوّبك — سورة، جزء، أو الأربعين النووية.</p><button class="gl-btn gold" id="startNew">ابدأ هدف جديد</button></div>`;
  }
  function heroFinished(g) {
    return `<div class="goal-finished"><h2>أتممت هدفك بحمد الله</h2><p>${esc(goalTitle(g))}<br>${MG.fmtLong(g.doneAt)}</p><button class="gl-btn gold" data-card="${g.id}">حمّل كارت الإنجاز</button></div>`;
  }
  function mapCard(g, st) {
    const pd = g.period === 'week' ? 7 : 30;
    const byDate = {}; st.sess.forEach(s => byDate[s.date] = s);
    const revDates = new Set(demo ? [] : (AL.state.lawhs || []).filter(l => l.type === 'review' && l.nextDue).map(l => l.nextDue));
    const first = new Date(g.startDate + 'T00:00:00').getDay();
    let cells = ''; for (let i = 0; i < first; i++) cells += '<div class="c blank"></div>';
    for (let i = 0; i < pd; i++) {
      const d = AL.addDays(g.startDate, i), s = byDate[d];
      const cls = d === st.today ? 'today' : s && s.full ? 'done' : s ? '' : revDates.has(d) ? 'rev' : 'rest';
      cells += `<div class="c ${cls}">${AL.toAr(+d.slice(8))}</div>`;
    }
    return `<div class="gl-card"><div class="gl-cardhead"><strong>خريطة الشهر</strong><span>${MG.fmtShort(g.startDate)} — ${MG.fmtShort(st.endDate)}</span></div>
      <div class="mapgrid">${['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(l => `<div class="dl">${l}</div>`).join('')}${cells}</div>
      <div class="legend"><span><i class="done"></i>حصة خلصتها</span><span><i class="today"></i>النهاردة</span><span><i></i>حصة جاية</span><span><i class="rev"></i>مراجعة</span><span><i class="rest"></i>راحة</span></div></div>`;
  }
  async function todayCard(g, st) {
    const s = st.cur; if (!s) return '';
    const segs = segments(s.gs, s.ge), urls = segUrls(segs);
    const sps = segs.map(segProgress); let fo = sps.findIndex(x => x < 100); if (fo < 0) fo = 0;
    const mem = new Set(memOf(segs[fo].n));
    let a0 = segs[fo].from; while (a0 < segs[fo].to && mem.has(a0)) a0++;
    let text = '';
    try { const d = await AL.loadSurah(segs[fo].n); const ay = (d.ayahs || []).find(x => x.n === a0); text = ay ? ay.text : ''; } catch (e) {}
    const heading = s.span === 1 ? `${MG.plain(segs[0].name)} — الآية ${AL.toAr(a0)}` : describeRange(s.gs, s.ge);
    return `<div class="today-card"><div class="tp"><span class="pill">${s.date <= st.today ? 'حصتك النهاردة' : 'حصتك الجاية'}</span><span>الحصة ${AL.toAr(s.n)} من ${AL.toAr(st.sess.length)}</span></div>
      <h3>${heading}</h3>${text ? `<div class="ay">${esc(text)}</div>` : ''}
      <div class="hint">استمع ٣ مرات • اقرأ من غير ما تبص • اختبر نفسك</div>
      <div class="btns"><a class="gl-btn gold" href="${urls[fo]}">ابدأ الحصة</a><a class="gl-btn ghost" href="${urls[fo]}&hide=1">سمّع بصوتك</a></div></div>`;
  }
  function achCard(doneGoal) {
    if (!doneGoal) return `<div class="ach"><div class="tx"><b>أوسمتي</b><span>أتمم هدفك وهيظهر هنا كارت الإنجاز باسمك.</span></div></div>`;
    return `<div class="ach"><div class="thumb" id="thumb"></div><div class="tx"><b>أوسمتي</b><span>كارت الإنجاز — اكتب اسمك وحمّله</span></div><button class="gl-btn gold" data-card="${doneGoal.id}">حمّل الصورة</button></div>`;
  }
  function nextCard(g, st) {
    const rest = st.sess.filter(s => !s.full && s !== st.cur);
    const line = s => { const sg = segments(s.gs, s.ge)[0]; return `<div class="sess-line">${AL.toAr(s.n)} — ${fmtDate(s.date)} · ${sg.name.replace(/^سُورَةُ /, '')} آية ${AL.toAr(sg.from)}</div>`; };
    const full = st.sess.map(s => {
      const sp = Math.round(s.c * 100 / s.span), segs = segments(s.gs, s.ge), urls = segUrls(segs), sps = segs.map(segProgress), fo = sps.findIndex(x => x < 100);
      return `<div class="sess ${s.date === st.today ? 'today' : ''}" style="display:block"><div class="row" style="display:flex;align-items:center;gap:10px"><div class="grow"><strong>الحصة ${AL.toAr(s.n)}</strong> — ${fmtDate(s.date)}${segs.length === 1 ? `<br><span class="muted" style="font-size:.9rem">${describeRange(s.gs, s.ge)}</span>` : ''}</div><span class="chip">${sp >= 100 ? '✓ تمت' : AL.toAr(sp) + '٪'}</span></div>
        ${segs.map((sg, i) => `<div style="display:flex;align-items:center;gap:10px;margin-top:6px"><div class="grow" style="font-size:.95rem">${segs.length > 1 ? `<strong>الجزء ${AL.toAr(i + 1)} من ${AL.toAr(segs.length)}:</strong> ` : ''}${sg.name} من الآية ${AL.toAr(sg.from)} إلى ${AL.toAr(sg.to)}</div><span class="chip">${sps[i] >= 100 ? '✓' : AL.toAr(sps[i]) + '٪'}</span><a class="btn ${i === fo ? 'btn-green' : 'btn-ghost'} btn-small" href="${urls[i]}">${sps[i] >= 100 ? 'مراجعة' : 'احفظ'}</a></div>`).join('')}</div>`;
    }).join('');
    return `<div class="gl-item"><div class="gl-cardhead"><strong>حصصك الجاية</strong><span>${AL.toAr(rest.length)} ${sessWord(rest.length)}</span></div>
      <div style="margin-top:6px">${rest.slice(0, 6).map(line).join('') || '<div class="sess-line">مافيش حصص جاية.</div>'}</div>
      <button class="gl-btn ghost" id="planAllBtn">الخطة كلها</button><div class="plan-all" id="planAll" hidden>${full}<div style="margin-top:8px"><button class="gl-btn ghost" id="g-del" style="margin:0">حذف الهدف</button></div></div></div>`;
  }

  /* ---------- card + name sheet ---------- */
  let cardGoal = null, stageData = null;
  const stage = $('cardStage');
  async function dataFor(g, name) {
    const dayN = Math.max(1, diffDays(g.startDate, g.doneAt) + 1 - 1 || 1);
    const verse = await MC.loadVerse();
    const code = await MC.cardCode(name || '—', g.doneAt, MG.rangeId(g.g0, g.g1));
    return { name: name || '—', goal: goalTitle(g), goalMeta: goalMeta(g), verse, code,
      facts: [[AL.toAr(g.sessions.length), 'حصة'], [AL.toAr(dayN), 'يوم'], [AL.toAr(g.daysPerWeek), 'أيام في الأسبوع']],
      date: `أتمّه يوم ${MG.fmtLong(g.doneAt)}`, isoDate: g.doneAt };
  }
  async function paint(g, name) {
    stage.innerHTML = ''; const el = MC.build(); stage.appendChild(el);
    await MC.fontsReady();
    MC.fill(el, await dataFor(g, name));
    await MC.imagesReady(el);
    return el;
  }
  async function thumb(g) {
    const t = $('thumb'); if (!t) return;
    const el = await paint(g, MC.savedName() || 'اسمك');
    t.innerHTML = ''; t.appendChild(el.cloneNode(true));
  }
  const sheet = $('sheetbd'), nameI = $('childName'), dlBtn = $('dlBtn');
  let lastFocus = null, deb = null, done1 = false;
  async function refreshPreview() {
    const n = MC.clean(nameI.value);
    dlBtn.disabled = !n;
    const el = await paint(cardGoal, n || 'اسمك');
    $('prevwrap').innerHTML = ''; $('prevwrap').appendChild(el.cloneNode(true));
  }
  const demoPassed = new Set();
  const checkOk = g => !!(g && (g.checkPassed || (demo && demoPassed.has(g.id))));
  function openSheet(id) {
    cardGoal = getGoals().find(x => x.id === id); if (!cardGoal) return;
    if (!checkOk(cardGoal) && window.MCK) {
      const g = cardGoal;
      MCK.start({
        goal: g, goalName: goalTitle(g),
        onPass: res => {
          if (demo) demoPassed.add(g.id);
          else AL.updateGoal(g.id, { checkPassed: { at: new Date().toISOString(), score: res.score, total: res.total } });
          openSheet(id);
        },
      });
      return;
    }
    lastFocus = document.activeElement; done1 = false; dlBtn.textContent = 'حمّل الكارت'; $('sheetMsg').textContent = '';
    nameI.value = MC.savedName(); sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    refreshPreview(); setTimeout(() => nameI.focus(), 50);
  }
  function closeSheet() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  nameI.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(refreshPreview, 80); });
  $('cancelBtn').onclick = closeSheet;
  sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
  function toast(t) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; setTimeout(() => el.style.display = 'none', 3500); }
  function showInlineCard(url) {
    const w = $('prevwrap'); if (!w) return;
    w.innerHTML = '';
    const img = document.createElement('img');
    img.src = url; img.alt = 'كارت الإنجاز'; img.style.cssText = 'width:100%;height:auto;display:block';
    w.appendChild(img);
    $('sheetMsg').textContent = 'دوس مطوّلاً على الصورة اللي فوق ← «حفظ الصورة».';
  }
  async function download() {
    if (done1) return closeSheet();
    const n = MC.clean(nameI.value); if (!n) return;
    dlBtn.disabled = true;
    try {
      MC.saveName(n);
      const data = await dataFor(cardGoal, n);
      const canvas = await MCC.render(data);
      const blob = await MCC.toBlob(canvas);
      const r = await MC.saveCard(blob, 'maher-card.png');
      if (r.how === 'share' || r.how === 'download') { toast('الكارت اتحمّل — ربنا يبارك'); done1 = true; dlBtn.textContent = 'خلاص'; }
      else if (r.how === 'tab') { $('sheetMsg').textContent = 'الكارت اتفتح في تاب جديد — دوس مطوّلاً على الصورة ← «حفظ الصورة».'; done1 = true; dlBtn.textContent = 'خلاص'; }
      else if (r.how === 'cancel') { $('sheetMsg').textContent = 'ماحفظتش حاجة. دوس «حمّل الكارت» تاني لو عايز تحفظه.'; }
      else { showInlineCard(r.url); }
    } catch (e) {
      console.error('card save failed', e);
      try { sessionStorage.setItem('maher.card.err', (e && (e.name + ': ' + e.message)) || String(e)); } catch (_) {}
      $('sheetMsg').textContent = 'تعذّر تجهيز الصورة: ' + ((e && e.message) || e) + ' — اقفل الشيت وافتحه تاني وجرّب.';
    }
    dlBtn.disabled = false;
  }
  dlBtn.onclick = download;
  document.addEventListener('keydown', e => {
    if (!sheet.classList.contains('open')) return;
    if (e.key === 'Escape') closeSheet();
    else if (e.key === 'Enter') { e.preventDefault(); download(); }
    else if (e.key === 'Tab') { const f = [nameI, dlBtn, $('cancelBtn')].filter(x => !x.disabled); const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  });

  /* ---------- render ---------- */
  async function render() {
    const goals = getGoals();
    const active = goals.filter(g => !g.doneAt).sort((a, b) => b.id - a.id)[0];
    const done = goals.filter(g => g.doneAt).sort((a, b) => b.id - a.id);
    const hero = $('hero'), strk = $('streak');
    for (const k of ['mapwrap', 'todaywrap', 'achwrap', 'nextwrap']) $(k).innerHTML = '';
    strk.hidden = true;
    if (active) {
      const st = stats(active);
      if (st.got >= st.total) { await award(active); if (!demo) { render(); return; } }
      else {
        hero.innerHTML = heroActive(active, st);
        if (st.streak) { strk.hidden = false; strk.innerHTML = ROSETTE + `${AL.toAr(st.streak)} ${sessWord(st.streak)} متتالية`; }
        $('mapwrap').innerHTML = mapCard(active, st);
        $('todaywrap').innerHTML = await todayCard(active, st);
        $('achwrap').innerHTML = achCard(done[0]);
        $('nextwrap').innerHTML = nextCard(active, st);
        $('planAllBtn').onclick = () => { const p = $('planAll'); p.hidden = !p.hidden; };
        $('g-del').onclick = () => { if (demo) return; if (confirm('احذف الهدف الحالي؟')) { AL.deleteGoal(active.id); render(); } };
        bind(done[0]); return;
      }
    }
    if (done.length && (!active || active)) { hero.innerHTML = heroFinished(done[0]); $('achwrap').innerHTML = achCard(done[0]); }
    else hero.innerHTML = heroEmpty();
    const sn = $('startNew'); if (sn) sn.onclick = () => { $('newgoal').style.display = ''; sn.disabled = true; $('newgoal').scrollIntoView({ behavior: 'smooth' }); };
    if (done.length) { const b = document.createElement('div'); b.className = 'gl-item'; b.innerHTML = '<button class="gl-btn gold" id="startNew2" style="width:100%">ابدأ هدف جديد</button>'; $('nextwrap').appendChild(b); $('startNew2').onclick = () => { $('newgoal').style.display = ''; $('newgoal').scrollIntoView({ behavior: 'smooth' }); }; }
    bind(done[0]);
  }
  function bind(d) {
    document.querySelectorAll('[data-card]').forEach(b => b.onclick = () => openSheet(+b.dataset.card));
    if (d) thumb(d);
  }
  render();
})();
