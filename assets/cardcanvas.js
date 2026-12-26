/* كارت الإنجاز — رسم مباشر على Canvas 2D بمقاس ١٠٨٠×١٣٥٠.
   مش بيعتمد على html2canvas ولا على تصوير الـDOM: كل حاجة بتترسم بأوامر canvas، والصور بتيجي من ملفات نفس الموقع. */
window.MCC = (function () {
  const W = 1080, H = 1350;
  const INK = 'green';
  const FAM = { t: 'Tajawal, system-ui, sans-serif', a: 'Amiri, serif', q: 'Amiri Quran, Amiri, serif' };
  const COL = {
    name: '#0F3A2F', goal: '#123d31', kicker: '#8a6414', sub: '#41554b', date: '#6a604f',
    gold: '#D4A73A', goldInk: '#8a6414', cream: '#F8F3E2', footSub: '#93b1a3', code: '#F6D98A',
  };

  const imgCache = {};
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => { const done = () => res(i); (i.decode ? i.decode().then(done, done) : done()); };
      i.onerror = () => { delete imgCache[src]; rej(new Error('img ' + src)); };
      i.src = src;
    });
    return imgCache[src];
  }

  /* الخطوط: بنستنى تحميلها بسقف زمني، ولو ماجتش بنكمل بخط بديل */
  async function loadFonts() {
    const loads = [];
    try {
      ['44px Amiri', '62px Amiri', '76px Amiri', '56px "Amiri Quran"', '16px Tajawal', '600 16px Tajawal',
        '700 13px Tajawal', '800 19px Tajawal', '800 21px Tajawal', '800 36px Tajawal', '400 26px Tajawal', '800 20px Tajawal']
        .forEach(f => { try { loads.push(document.fonts.load(f)); } catch (e) {} });
      await Promise.race([Promise.all(loads).then(() => document.fonts.ready), new Promise(r => setTimeout(r, 3000))]);
    } catch (e) {}
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function diamond(ctx, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore();
  }
  /* سطر نص واحد متمركز أفقيًا، بيرجّع الارتفاع اللي خده */
  function line(ctx, text, y, o) {
    ctx.font = (o.weight ? o.weight + ' ' : '') + o.size + 'px ' + (o.fam || FAM.t);
    ctx.fillStyle = o.color;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    const lh = o.lh || 1.5, h = o.size * lh;
    ctx.fillText(text, o.x == null ? 540 : o.x, y + h / 2 + (o.dy || 0));
    return h;
  }
  /* خط ذهبي رفيع بنقطة في النص */
  function ruleRow(ctx, y, w, op) {
    const h = 12.7, cy = y + h / 2, x0 = 540 - w / 2, x1 = 540 + w / 2;
    const g1 = ctx.createLinearGradient(x0, cy, 540 - 14, cy);
    g1.addColorStop(0, 'rgba(184,137,42,0)'); g1.addColorStop(1, 'rgba(184,137,42,' + (op || 0.85) + ')');
    const g2 = ctx.createLinearGradient(540 + 14, cy, x1, cy);
    g2.addColorStop(0, 'rgba(184,137,42,' + (op || 0.85) + ')'); g2.addColorStop(1, 'rgba(184,137,42,0)');
    ctx.fillStyle = g1; ctx.fillRect(x0, cy - 0.5, 540 - 14 - x0, 1);
    ctx.fillStyle = g2; ctx.fillRect(540 + 14, cy - 0.5, x1 - 540 - 14, 1);
    ctx.fillStyle = '#C79A2E'; diamond(ctx, 540, cy, 9);
    return h;
  }

  async function render(d) {
    await loadFonts();
    const sealSrc = '/assets/seal' + (INK ? '-' + INK : '') + '.png';
    const yr = +String(d.isoDate || '').slice(0, 4);
    const sigSrc = [2026, 2027].includes(yr) ? '/assets/sig-' + yr + (INK ? '-' + INK : '') + '.png' : null;
    const [emblem, seal, sig] = await Promise.all([
      loadImg('/assets/emblem-light.png').catch(() => null),
      loadImg(sealSrc).catch(() => null),
      sigSrc ? loadImg(sigSrc).catch(() => null) : Promise.resolve(null),
    ]);

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    /* الخلفية */
    const bg = ctx.createLinearGradient(0, 0, W * 0.17, H * 0.98);
    bg.addColorStop(0, '#FBF4E6'); bg.addColorStop(0.46, '#F6EADE'); bg.addColorStop(1, '#EFE0C8');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    /* الإطار */
    ctx.strokeStyle = 'rgba(184,137,42,.65)'; ctx.lineWidth = 2;
    rr(ctx, 27, 27, W - 54, H - 54, 24); ctx.stroke();
    ctx.strokeStyle = 'rgba(184,137,42,.30)'; ctx.lineWidth = 1;
    rr(ctx, 36, 36, W - 72, H - 72, 17); ctx.stroke();
    ctx.fillStyle = '#C79A2E';
    [[27, 27], [W - 27, 27], [27, H - 27], [W - 27, H - 27]].forEach(([x, y]) => diamond(ctx, x, y, 15));

    /* الشريط العلوي */
    const hb = { x: 80, y: 60, w: 920, h: 208 };
    const g = ctx.createRadialGradient(540, hb.y - 40, 20, 540, hb.y + hb.h * 0.6, 700);
    g.addColorStop(0, '#1b6152'); g.addColorStop(0.6, '#0F3A2F'); g.addColorStop(1, '#08201a');
    ctx.fillStyle = g; rr(ctx, hb.x, hb.y, hb.w, hb.h, 22); ctx.fill();

    let y = hb.y + 22;
    if (emblem) { const eh = 86, ew = eh * emblem.width / emblem.height; ctx.drawImage(emblem, 540 - ew / 2, y, ew, eh); }
    y += 86 + 4;
    y += line(ctx, 'الماهر', y, { size: 44, fam: FAM.a, color: COL.cream, lh: 1.1 });
    y += 2;
    line(ctx, 'بِالقُرآنِ مَعَ السَّفَرَةِ الكِرَامِ البَرَرَة', y, { size: 16, weight: 600, color: COL.gold });

    /* الآية + وسام الإتمام */
    y = hb.y + hb.h + 56;
    y += ruleRow(ctx, y, 460);
    /* الآية بتصغّر لحد ما تفضل في سطر واحد جوّه الإطار (زي ما كانت في نسخة الدوم) */
    const ayText = '﴿ ' + d.verse + ' ﴾';
    let fs = 56;
    ctx.font = fs + 'px ' + FAM.q;
    while (ctx.measureText(ayText).width > 660 && fs > 30) { fs -= 2; ctx.font = fs + 'px ' + FAM.q; }
    const ayH = fs * 2;
    ctx.fillStyle = '#123d31'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    ctx.fillText(ayText, 540, y + 10 + ayH / 2);
    y += 10 + ayH + 6;
    y += ruleRow(ctx, y, 460);
    y += 16;
    y += line(ctx, 'وسام الإتمام', y, { size: 20, weight: 800, color: COL.goldInk });

    /* الاسم والهدف */
    y += 26;
    y += line(ctx, d.name, y, { size: d.name.length > 12 ? 60 : 76, fam: FAM.a, color: COL.name, lh: 1.2 });
    y += 2;
    y += line(ctx, 'أتمّ هدفه بحمد الله', y, { size: 19, weight: 800, color: COL.goldInk });
    y += 6;
    y += line(ctx, d.goal, y, { size: 62, fam: FAM.a, color: COL.goal, lh: 1.3 });
    y += 2;
    y += line(ctx, d.goalMeta, y, { size: 26, color: COL.sub });

    /* الفواصل والأرقام */
    y += 20;
    y += ruleRow(ctx, y, 430, 0.8);
    y += 18;
    const fy = y;
    ctx.font = '800 36px ' + FAM.t; ctx.fillStyle = COL.name; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    const xs = [660, 540, 420];
    d.facts.forEach((f, i) => {
      ctx.font = '800 36px ' + FAM.t; ctx.fillStyle = COL.name; ctx.fillText(String(f[0]), xs[i], fy + 22);
      ctx.font = '16px ' + FAM.t; ctx.fillStyle = '#6a604f'; ctx.fillText(String(f[1]), xs[i], fy + 22 + 30);
    });
    [600, 480].forEach(x => { ctx.fillStyle = 'rgba(184,137,42,.35)'; ctx.fillRect(x, fy + 6, 1, 56); });
    y = fy + 67 + 14;
    y += line(ctx, d.date, y, { size: 19, color: COL.date });

    /* التوقيع والختم في الفراغ اللي قبل الفوتر */
    const footY = 1202, footH = 87;
    const sealW = 300, sealH = seal ? sealW * seal.height / seal.width : 104;
    const sigH = 96, sigW = sig ? sigH * sig.width / sig.height : 225;
    const capH = 13 * 1.5 + 7;
    const srH = Math.max(sealH + capH, sigH + capH);
    const srY = y + Math.max(0, (footY - y - srH) / 2);
    if (seal) ctx.drawImage(seal, 1000 - sealW, srY, sealW, sealH);
    ctx.font = '700 13px ' + FAM.t; ctx.fillStyle = COL.goldInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    ctx.fillText('ختم الماهر', 1000 - sealW / 2, srY + sealH + 7 + 10);
    if (sig) ctx.drawImage(sig, 80, srY + (sealH - sigH), sigW, sigH);
    ctx.fillText('توقيع المشرف', 80 + sigW / 2, srY + sealH + 7 + 10);
    ctx.font = '22px ' + FAM.a; ctx.fillStyle = COL.goldInk;
    ctx.fillText('الماهر — رفيقك في رحلة حفظ القرآن', 540, srY + sealH - 18);

    /* شريط الفوتر */
    const fg = ctx.createLinearGradient(80, footY, 1000, footY + footH);
    fg.addColorStop(0, '#14503f'); fg.addColorStop(0.6, '#0F3A2F'); fg.addColorStop(1, '#081f1a');
    ctx.fillStyle = fg; rr(ctx, 80, footY, 920, footH, 22); ctx.fill();
    ctx.textAlign = 'right'; ctx.fillStyle = COL.gold; ctx.font = '800 21px ' + FAM.t;
    ctx.fillText('almaher-quran.pages.dev', 978, footY + 34);
    ctx.fillStyle = COL.footSub; ctx.font = '15px ' + FAM.t;
    ctx.fillText('مجاني بالكامل — صدقة جارية لخدمة كتاب الله', 978, footY + 60);
    const codeW = 190, codeH = 55, codeX = 102, codeY = footY + (footH - codeH) / 2;
    ctx.fillStyle = 'rgba(212,167,58,.08)'; rr(ctx, codeX, codeY, codeW, codeH, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(212,167,58,.55)'; ctx.lineWidth = 1; rr(ctx, codeX, codeY, codeW, codeH, 14); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = COL.footSub; ctx.font = '12px ' + FAM.t;
    ctx.fillText('كود التحقق', codeX + codeW / 2, codeY + 15);
    ctx.fillStyle = COL.code; ctx.font = '800 22px ' + FAM.t; ctx.direction = 'ltr';
    ctx.fillText(d.code, codeX + codeW / 2, codeY + 38);
    ctx.direction = 'rtl';

    return c;
  }
  function toBlob(canvas) {
    return new Promise((res, rej) => {
      const fb = () => {
        try {
          const parts = canvas.toDataURL('image/png').split(',');
          const bin = atob(parts[1] || ''), u = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          res(new Blob([u], { type: 'image/png' }));
        } catch (e) { rej(new Error('blob')); }
      };
      try { canvas.toBlob(b => (b && b.size ? res(b) : fb()), 'image/png'); } catch (e) { fb(); }
    });
  }
  return { render, loadFonts, toBlob };
})();
