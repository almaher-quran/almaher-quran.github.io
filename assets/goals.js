/* shared goal catalogue + goal id scheme, used by goal.html and verify.html */
window.MG = (function () {
  const plain = s => String(s).replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\u0671/g, 'ا').replace(/\s+/g, ' ').trim();
  const rangeId = (g0, g1) => `r${g0}-${g1}`;
  const AR = '٠١٢٣٤٥٦٧٨٩';
  const toAr = n => String(n).replace(/\d/g, d => AR[d]);
  const MO = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const fmtLong = iso => { const [y, m, d] = iso.split('-').map(Number); return `${toAr(d)} ${MO[m - 1]} ${toAr(y)}`; };
  const fmtShort = iso => { const [, m, d] = iso.split('-').map(Number); return `${toAr(d)} ${MO[m - 1]}`; };
  /* name of a goal range for the card: whole surah, whole juz, or a count of ayahs */
  function titleOf(idx, jr, g0, g1, fallback) {
    const surahs = idx.surahs;
    for (const s of surahs) if (s.start === g0 && s.start + s.ayahs - 1 === g1) return 'حفظ ' + plain(s.name);
    const js = jr.juzStarts;
    for (let i = 0; i < js.length; i++) {
      const a = surahs[js[i][0] - 1].start + js[i][1] - 1;
      const b = i + 1 < js.length ? surahs[js[i + 1][0] - 1].start + js[i + 1][1] - 2 : 6236;
      if (a === g0 && b === g1) return 'حفظ الجزء ' + toAr(i + 1);
    }
    const n = g1 - g0 + 1;
    return fallback || ('حفظ ' + toAr(n) + (n > 2 && n <= 10 ? ' آيات' : ' آية'));
  }
  /* catalogue for verify.html: every surah and every juz */
  function catalogue(idx, jr) {
    const out = [];
    for (const s of idx.surahs) out.push({ id: rangeId(s.start, s.start + s.ayahs - 1), title: 'حفظ ' + plain(s.name) });
    const js = jr.juzStarts;
    for (let i = 0; i < js.length; i++) {
      const a = idx.surahs[js[i][0] - 1].start + js[i][1] - 1;
      const b = i + 1 < js.length ? idx.surahs[js[i + 1][0] - 1].start + js[i + 1][1] - 2 : 6236;
      out.push({ id: rangeId(a, b), title: 'حفظ الجزء ' + toAr(i + 1) });
    }
    return out;
  }
  return { plain, rangeId, toAr, fmtLong, fmtShort, titleOf, catalogue };
})();
