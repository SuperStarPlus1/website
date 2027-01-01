// 📘 פוסט לפייסבוק (04/12/2026, the owner: "scan Superstar's Facebook page, check the posts of the latest deals, build a
// template from them per season — Christmas, Black Friday… — and a system in the marketing site that makes the post in
// the same format; I give the list of deals by name or by code, it pulls the product and arranges the post").
// What the page's posts are (read 04/12/2026): an album — an opening image (the campaign, the dates, the logo) and one
// square image per product: the season's header at the top left, the logo at the top right, the product's photo in the
// middle, the name at the bottom right (2 lines) and the deal at the bottom left ("3 ק"ג ב- 10 ₪", the agorot raised);
// the text: the opening line + emoji, (day dd/mm/yyyy - day dd/mm/yyyy), 📍 the address ☎️ the phone, Waze, 🟡 the terms.
// Here: the season (template) → the list (barcode / last digits / #promotion code / name, an optional price at the end of
// the line) → the products from the site's catalog and promotions (data/products-he.json, promos-he.json — what the main
// register sends; Comax is never touched) and their photos (Supabase products/<barcode>.webp, the white background cut
// out) → every card can be fixed → the images (JPEG 1080×1080, a ZIP or the phone's share) + the text to copy.
// 04/12/2026 (the owner): ➕ a barcode typed / scanned + Enter adds its card at once; 📘 "פרסום עכשיו" posts the album
// straight onto the page through the recruitment's approved Facebook connection (api/club-fb.ts) — after a confirm.
// A tab of club-send.html (the marketing site): window.FbPost.mount(element).
(function () {
  'use strict';
  const W = 1080;
  const IMG_SB = 'https://otjhhljgdevazanrretx.supabase.co/storage/v1/object/public/products/';
  const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
  const SHOP = { place: 'מג׳ד אלכרום, כניסה מזרחית', phone: '04-9076772', waze: 'https://waze.com/ul/hsvc562y69' };
  const TERMS = (to) => 'המבצע לחברי מועדון ומצטרפים חדשים בלבד (ההצטרפות חינם) | המבצע בתוקף עד ' + to + ' | הרשת רשאית להפסיק ולהגביל מבצעים בכל עת | אין מכירה סיטונאית | אין כפל מבצעים | לפי תנאי מבצע | ט.ל.ח';
  // 05/12/2026 (the owner): Ramadan and the two Eids are drawn and written in Arabic — Cairo carries the Arabic letters
  const HE = '"Heebo","Cairo","Rubik","Arial Hebrew",Arial,sans-serif', SC = '"Great Vibes","Brush Script MT",cursive';
  const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const UNITS = ["יח'", 'ק"ג', 'קופסה', 'מארז', 'צרור', 'שקית', 'בקבוק'];
  const UNIT_AR = { "יח'": 'وحدة', 'ק"ג': 'كغم', 'קופסה': 'علبة', 'מארז': 'رزمة', 'צרור': 'ربطة', 'שקית': 'كيس', 'בקבוק': 'زجاجة' };
  const SHOP_AR = { place: 'مجد الكروم، المدخل الشرقي' };
  const TERMS_AR = (to) => 'العرض لأعضاء النادي والمنتسبين الجدد فقط (الانتساب مجاني) | العرض ساري حتى ' + to + ' | يحق للشبكة إيقاف العروض أو تحديدها في أي وقت | لا بيع بالجملة | لا يُجمع بين العروض | حسب شروط العرض | الخطأ وارد';
  const isAr = () => !!(THEMES[S.theme] || {}).ar;

  const $ = (id) => document.getElementById(id);
  const e = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const say = (m, c) => { const t = document.createElement('div'); t.className = 'toast' + (c === 'err' ? ' err' : ''); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); };
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };
  const nb = (b) => String(b || '').replace(/\D/g, '').replace(/^0+/, '');
  const money = (v) => { const n = Number(v); return v !== '' && isFinite(n) ? n.toFixed(2) : ''; };
  const loadScript = (src) => new Promise((res, rej) => { if (document.querySelector('script[src="' + src + '"]')) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const isoToday = (add) => { const d = new Date(Date.now() + (add || 0) * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dmy = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
  const dm = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
  const dayOf = (iso) => (iso ? (isAr() ? DAYS_AR : DAYS)[new Date(iso + 'T12:00:00').getDay()] : '');
  const fromDmy = (s) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '')); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };

  /* ---------- drawing helpers ---------- */
  const font = (g, w, px, fam) => { g.font = w + ' ' + px + 'px ' + (fam || HE); };
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function gold(g, y0, y1) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff6c4'); gr.addColorStop(0.45, '#f6c744'); gr.addColorStop(1, '#b7791f'); return gr; }
  function rtl(g) { try { g.direction = 'rtl'; } catch (_) {} }
  function ltr(g) { try { g.direction = 'ltr'; } catch (_) {} }
  /** a rounded label with its text; (x, y) = its right edge and its middle (left / center by align) */
  function pill(g, text, x, y, o) {
    if (!String(text || '').trim()) return 0;
    o = Object.assign({ bg: '#fff', fg: '#0b2a6b', px: 40, rot: 0, align: 'right', pad: 26, border: '' }, o);
    g.save(); rtl(g); font(g, 900, o.px);
    const w = g.measureText(text).width + o.pad * 2, h = o.px * 1.55;
    const x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    g.translate(x0 + w / 2, y); g.rotate(o.rot);
    g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
    rr(g, -w / 2, -h / 2, w, h, h * 0.28); g.fillStyle = o.bg; g.fill();
    g.shadowColor = 'transparent';
    if (o.border) { g.lineWidth = 4; g.strokeStyle = o.border; g.stroke(); }
    g.fillStyle = o.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, o.px * 0.06);
    g.restore();
    return w;
  }
  /** a heavy headline with an outline, right-aligned at x */
  function head(g, text, x, y, px, fill, stroke, lw, maxW) {
    g.save(); rtl(g); font(g, 900, px); g.textAlign = 'right'; g.lineJoin = 'round';
    let p = px; while (p > 40 && g.measureText(text).width > (maxW || 540)) { p -= 4; font(g, 900, p); }
    g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 6;
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 12; g.strokeText(text, x, y); g.shadowColor = 'transparent'; }
    g.fillStyle = fill; g.fillText(text, x, y); g.restore();
  }
  function flake(g, x, y, r, a) {
    g.save(); g.translate(x, y); g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = Math.max(2, r / 8); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r); g.moveTo(0, r * 0.55); g.lineTo(r * 0.22, r * 0.75); g.moveTo(0, r * 0.55); g.lineTo(-r * 0.22, r * 0.75); g.stroke(); }
    g.restore();
  }
  function star(g, x, y, r, col) {
    g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    g.closePath(); g.fill(); g.restore();
  }
  function ornament(g, x, len, r) {
    g.save(); g.strokeStyle = '#f6c744'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, len); g.stroke();
    g.fillStyle = gold(g, len - 6, len + 8); g.fillRect(x - 10, len - 6, 20, 14);
    const cy = len + 8 + r, gr = g.createRadialGradient(x - r * 0.35, cy - r * 0.35, r * 0.1, x, cy, r);
    gr.addColorStop(0, '#fff6c4'); gr.addColorStop(0.5, '#e0a82e'); gr.addColorStop(1, '#8a5a12');
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.beginPath(); g.arc(x, cy, r, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(120,70,10,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(x, cy, r * 0.62, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  function gift(g, x, y, s, box, rib, rot) {
    g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(rot || 0);
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 6;
    g.fillStyle = box; g.fillRect(-s / 2, -s / 2, s, s); g.shadowColor = 'transparent';
    g.fillStyle = rib; g.fillRect(-s * 0.09, -s / 2, s * 0.18, s); g.fillRect(-s / 2, -s * 0.09, s, s * 0.18);
    g.beginPath(); g.ellipse(-s * 0.16, -s / 2 - s * 0.08, s * 0.17, s * 0.1, -0.5, 0, Math.PI * 2); g.ellipse(s * 0.16, -s / 2 - s * 0.08, s * 0.17, s * 0.1, 0.5, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function burst(g, x, y, r, col) {
    g.save(); g.translate(x, y); g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; g.lineWidth = i % 2 ? 2 : 4; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25); g.lineTo(Math.cos(a) * r * (i % 2 ? 0.75 : 1), Math.sin(a) * r * (i % 2 ? 0.75 : 1)); g.stroke(); }
    g.restore();
  }
  function crescent(g, x, y, r) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2 + 4; const q = c.getContext('2d');
    q.fillStyle = gold(q, 0, r * 2); q.beginPath(); q.arc(r + 2, r + 2, r, 0, Math.PI * 2); q.fill();
    q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(r + 2 + r * 0.45, r + 2 - r * 0.2, r * 0.85, 0, Math.PI * 2); q.fill();
    g.save(); g.shadowColor = 'rgba(255,215,100,.6)'; g.shadowBlur = 24; g.drawImage(c, x - r - 2, y - r - 2); g.restore();
  }
  function candles(g, x0, y, n, gap) {
    for (let i = 0; i < n; i++) {
      const mid = i === (n - 1) / 2, x = x0 + i * gap, h = mid ? 80 : 60, top = y - h;
      g.fillStyle = mid ? '#f6c744' : '#e0f2fe'; rr(g, x - 9, top, 18, h, 4); g.fill();
      g.save(); g.shadowColor = 'rgba(255,180,0,.9)'; g.shadowBlur = 18; g.fillStyle = '#fbbf24';
      g.beginPath(); g.moveTo(x, top - 34); g.quadraticCurveTo(x + 13, top - 10, x, top - 4); g.quadraticCurveTo(x - 13, top - 10, x, top - 34); g.fill(); g.restore();
    }
    g.fillStyle = gold(g, y, y + 16); g.fillRect(x0 - 20, y, (n - 1) * gap + 40, 14);
  }
  function pomegranate(g, x, y, r) {
    g.save(); const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, '#ff6b6b'); gr.addColorStop(1, '#8b0f1f');
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = '#8b0f1f'; g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.85); g.lineTo(x - r * 0.18, y - r * 1.25); g.lineTo(x, y - r * 0.95); g.lineTo(x + r * 0.18, y - r * 1.25); g.lineTo(x + r * 0.3, y - r * 0.85); g.fill();
    g.restore();
  }
  function flower(g, x, y, r, col) {
    g.save(); g.translate(x, y); g.fillStyle = col;
    for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.32, r * 0.55, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, r * 0.28, 0, Math.PI * 2); g.fill(); g.restore();
  }
  function sun(g, x, y, r) {
    g.save(); g.translate(x, y); g.strokeStyle = '#fde047'; g.lineWidth = 8; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, r * 1.2); g.lineTo(0, r * 1.55); g.stroke(); }
    g.shadowColor = 'rgba(253,224,71,.8)'; g.shadowBlur = 30; g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.restore();
  }
  /* 05/12/2026: the Islamic signs — a Ramadan lantern (fanous), a mosque with two minarets, the eight-pointed star */
  function lantern(g, x, y, s, glow, from) {   // hangs from the top edge; (x, y) = where its ring is
    g.save(); g.strokeStyle = '#f6c744'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, from || 0); g.lineTo(x, y); g.stroke();
    g.translate(x, y); g.lineWidth = 3;
    g.beginPath(); g.arc(0, s * 0.08, s * 0.08, 0, Math.PI * 2); g.stroke();
    g.fillStyle = gold(g, s * 0.1, s * 0.5); g.beginPath(); g.moveTo(-s * 0.24, s * 0.48); g.quadraticCurveTo(0, s * 0.05, s * 0.24, s * 0.48); g.closePath(); g.fill();
    g.shadowColor = 'rgba(255,200,80,.95)'; g.shadowBlur = 34;
    g.beginPath(); g.moveTo(-s * 0.28, s * 0.5); g.lineTo(s * 0.28, s * 0.5); g.lineTo(s * 0.4, s * 0.9); g.lineTo(s * 0.28, s * 1.3); g.lineTo(-s * 0.28, s * 1.3); g.lineTo(-s * 0.4, s * 0.9); g.closePath();
    g.fillStyle = glow || '#fde68a'; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#b7791f'; g.stroke();
    g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(0, s * 1.3); g.moveTo(-s * 0.4, s * 0.9); g.lineTo(s * 0.4, s * 0.9); g.stroke();
    g.fillStyle = gold(g, s * 1.3, s * 1.6); g.beginPath(); g.moveTo(-s * 0.28, s * 1.3); g.lineTo(s * 0.28, s * 1.3); g.lineTo(0, s * 1.58); g.closePath(); g.fill();
    g.restore();
  }
  function mosque(g, x, base, w) {   // x = its middle, base = the ground line
    g.save(); g.fillStyle = gold(g, base - w * 0.9, base); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 12;
    const h = w * 0.32;
    g.fillRect(x - w * 0.34, base - h, w * 0.68, h);
    g.beginPath(); g.ellipse(x, base - h, w * 0.24, w * 0.27, 0, Math.PI, 0); g.closePath(); g.fill();
    g.fillRect(x - 2, base - h - w * 0.27 - w * 0.1, 4, w * 0.1);
    for (const sx of [-1, 1]) {
      const mx = x + sx * w * 0.44, top = base - h * 2.3;
      g.fillRect(mx - w * 0.045, top, w * 0.09, h * 2.3);
      g.fillRect(mx - w * 0.07, base - h * 1.55, w * 0.14, w * 0.035);
      g.beginPath(); g.moveTo(mx - w * 0.055, top); g.lineTo(mx, top - w * 0.15); g.lineTo(mx + w * 0.055, top); g.closePath(); g.fill();
    }
    g.shadowColor = 'transparent'; g.fillStyle = 'rgba(0,0,0,.28)';
    g.beginPath(); g.moveTo(x - w * 0.07, base); g.lineTo(x - w * 0.07, base - h * 0.55); g.quadraticCurveTo(x, base - h * 0.95, x + w * 0.07, base - h * 0.55); g.lineTo(x + w * 0.07, base); g.closePath(); g.fill();
    g.restore();
    crescent(g, x + w * 0.02, base - h - w * 0.27 - w * 0.17, w * 0.06);
  }
  function star8(g, x, y, r, col, fill) {   // two squares — the eight-pointed Islamic star
    g.save(); g.translate(x, y); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(2, r / 10);
    for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); if (fill) g.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); else g.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); g.restore(); }
    g.restore();
  }
  const ttl = (S, d) => String(S.title || '').trim() || d;   // 05/12/2026: the headline can be typed by hand

  /* ---------- the seasons (templates) ----------
     badge(g, S): the header at the top left (x 30‥580, y 20‥320) — the logo has the top right.
     open: the post's first line; emo: its emoji; tag: the default label in the header. */
  const THEMES = {
    christmas: {
      name: 'חג המולד', icon: '🎄', bg: ['#2b8be6', '#0d4aa6', '#062a6b'], open: 'מבצעי חגים בסופר סטאר!', emo: '🎄🎅', tag: 'עשרות מוצרים בעשרה שקלים',
      decor(g) { [[60, 380, 26, 0.22], [980, 420, 34, 0.18], [140, 760, 22, 0.16], [1010, 700, 28, 0.2], [600, 290, 18, 0.14], [880, 300, 20, 0.15]].forEach((f) => flake(g, ...f)); },
      badge(g, S) {
        if (S.title) head(g, S.title, 565, 225, 110, gold(g, 130, 230), '#062a6b', 6, 400);
        else { g.save(); ltr(g); g.textAlign = 'left'; font(g, 400, 122, SC); g.fillStyle = gold(g, 40, 250); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 10;
          g.fillText('Merry', 70, 130); g.fillText('Christmas', 40, 238); g.restore(); }
        ornament(g, S.title ? 90 : 420, 40, 38);
        pill(g, S.tag, 330, 292, { bg: '#3b2fc9', fg: '#fff', px: 36, rot: -0.04, align: 'center', border: '#fff' });
      },
    },
    newyear: {
      name: 'שנה חדשה', icon: '🎆', bg: ['#2c3e91', '#141e52', '#070b26'], open: 'חוגגים שנה חדשה עם מבצעים בסופר סטאר!', emo: '🎉🥂', tag: 'מבצעי סוף שנה',
      decor(g) { burst(g, 90, 420, 70, 'rgba(246,199,68,.35)'); burst(g, 990, 380, 90, 'rgba(244,114,182,.3)'); burst(g, 960, 760, 60, 'rgba(125,211,252,.3)'); burst(g, 120, 780, 50, 'rgba(246,199,68,.25)'); },
      badge(g, S) {
        if (S.title) head(g, S.title, 565, 225, 110, gold(g, 130, 230), '#141e52', 6, 400);
        else { g.save(); ltr(g); g.textAlign = 'left'; font(g, 400, 116, SC); g.fillStyle = gold(g, 40, 250); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10;
          g.fillText('Happy', 60, 125); g.fillText('New Year', 50, 232); g.restore(); }
        burst(g, S.title ? 90 : 470, 80, 60, '#f6c744');
        pill(g, S.tag, 320, 292, { bg: '#f6c744', fg: '#141e52', px: 36, rot: -0.03, align: 'center' });
      },
    },
    blackfriday: {
      name: 'בלאק פריידי', icon: '🖤', bg: ['#3a95ff', '#0a5ce0', '#0039a6'], open: 'טירוף המבצעים מגיע לסופר סטאר!', emo: '🔥🖤🖤', tag: 'טירוף מבצעים',
      decor(g) { for (let i = 0; i < 26; i++) { const x = (i * 197) % W, y = 300 + ((i * 131) % 520); g.fillStyle = ['rgba(246,199,68,.55)', 'rgba(255,255,255,.4)', 'rgba(17,24,39,.35)'][i % 3]; g.save(); g.translate(x, y); g.rotate(i); g.fillRect(-6, -3, 12, 6); g.restore(); } },
      badge(g, S) {
        gift(g, 26, 26, 78, '#111827', '#d4a017', -0.2); gift(g, 590, 40, 84, '#f8fafc', '#2563eb', 0.15); gift(g, 610, 190, 56, '#111827', '#cbd5e1', -0.1);
        if (S.title) head(g, S.title, 565, 215, 110, '#facc15', '#1e293b', 12, 440);
        else { g.save(); ltr(g); g.translate(95, 70); g.rotate(-0.1); font(g, 'italic 900', 112); g.textAlign = 'left'; g.lineJoin = 'round';
          const gr = g.createLinearGradient(0, 0, 0, 220); gr.addColorStop(0, '#fff3a3'); gr.addColorStop(0.5, '#facc15'); gr.addColorStop(1, '#d97706');
          g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
          g.strokeStyle = '#1e293b'; g.lineWidth = 14; g.strokeText('BLACK', 0, 100); g.strokeText('FRIDAY', 26, 205);
          g.shadowColor = 'transparent'; g.fillStyle = gr; g.fillText('BLACK', 0, 100); g.fillText('FRIDAY', 26, 205); g.restore(); }
        pill(g, S.tag, 315, 296, { bg: '#6d28d9', fg: '#fff', px: 38, rot: -0.08, align: 'center', border: '#fff' });
      },
    },
    shuk: {
      name: 'סופר שוק', icon: '🍅', bg: ['#3a95ff', '#0a5ce0', '#0039a6'], open: 'סופר שוק בסופר סטאר!', emo: '🍅🥒🍋', tag: '',
      decor() {},
      badge(g, S) {
        pill(g, 'סופר סטאר', 565, 78, { bg: '#f59e0b', fg: '#0b2a6b', px: 50, rot: -0.02, pad: 22 });
        head(g, ttl(S, 'סופר שוק!'), 565, 225, 130, '#fff', '#0b2a6b', 12);
        if (S.tag) { g.save(); rtl(g); font(g, 800, 38); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(S.tag, 560, 292); g.restore(); }
      },
    },
    weekly: {
      name: 'מבצעי השבוע', icon: '⭐', bg: ['#3a95ff', '#0a5ce0', '#0039a6'], open: 'מבצעי השבוע בסופר סטאר!', emo: '⭐🛒', tag: 'רק השבוע!',
      decor(g) { [[80, 420, 16], [1000, 380, 20], [990, 760, 14], [90, 800, 12]].forEach((s) => star(g, s[0], s[1], s[2], 'rgba(250,204,21,.5)')); },
      badge(g, S) {
        pill(g, ttl(S, 'מבצעי השבוע'), 565, 110, { bg: '#facc15', fg: '#0b2a6b', px: 76, rot: -0.03, pad: 30 });
        if (S.tag) head(g, S.tag, 560, 260, 70, '#fff', '#0b2a6b', 8);
      },
    },
    // 05/12/2026 (the owner: "in Ramadan the design is in Arabic; the Eid by al-Adha or al-Fitr, also in Arabic, with Islamic signs")
    ramadan: {
      ar: true, name: 'רמדאן (ערבית)', icon: '🌙', bg: ['#4b3a9e', '#2a1b6b', '#140c3d'], open: 'عروض رمضان في سوبر ستار! رمضان كريم', emo: '🌙🏮✨', tag: 'عروض طوال الشهر الفضيل', cover: 'عروض رمضان',
      decor(g) { [[90, 400, 12], [1000, 360, 16], [960, 780, 10], [130, 820, 14], [620, 310, 9]].forEach((s) => star(g, s[0], s[1], s[2], 'rgba(246,199,68,.6)')); [[40, 470, 30], [1040, 520, 26]].forEach((s) => star8(g, s[0], s[1], s[2], 'rgba(246,199,68,.35)')); },
      badge(g, S) {
        lantern(g, 62, 34, 82); lantern(g, 150, 14, 52, '#fca5a5');
        crescent(g, 250, 82, 50); star(g, 312, 52, 13, '#f6c744');
        head(g, ttl(S, 'رمضان كريم'), 565, 222, 108, gold(g, 130, 230), '#2a1b6b', 6, 520);
        if (S.tag) { g.save(); rtl(g); font(g, 800, 44); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(S.tag, 560, 296); g.restore(); }
      },
    },
    eidfitr: {
      ar: true, name: 'עיד אל-פיטר (ערבית)', icon: '🕌', bg: ['#22a06b', '#0b6b47', '#053d29'], open: 'عروض عيد الفطر في سوبر ستار! كل عام وأنتم بخير', emo: '🌙🎉🍬', tag: 'كل عام وأنتم بخير', cover: 'عروض العيد',
      decor(g) { [[60, 420, 34], [1020, 400, 28], [990, 790, 24], [90, 800, 22]].forEach((s) => star8(g, s[0], s[1], s[2], 'rgba(246,199,68,.38)')); [[600, 300, 9], [940, 330, 12]].forEach((s) => star(g, s[0], s[1], s[2], 'rgba(246,199,68,.6)')); },
      badge(g, S) {
        mosque(g, 120, 168, 170); lantern(g, 300, 20, 56); lantern(g, 370, 8, 40, '#bbf7d0'); star(g, 450, 60, 14, '#f6c744');
        head(g, ttl(S, 'عيد فطر سعيد'), 565, 252, 100, gold(g, 170, 260), '#053d29', 6, 540);
        if (S.tag) { g.save(); rtl(g); font(g, 800, 40); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(S.tag, 560, 308); g.restore(); }
      },
    },
    eidadha: {
      ar: true, name: 'עיד אל-אדחא (ערבית)', icon: '🕋', bg: ['#2a7fa3', '#0e4560', '#062536'], open: 'عروض عيد الأضحى في سوبر ستار! عيد أضحى مبارك', emo: '🌙🐑✨', tag: 'كل عام وأنتم بخير', cover: 'عروض العيد',
      decor(g) { [[60, 420, 34], [1020, 400, 28], [990, 790, 24], [90, 800, 22]].forEach((s) => star8(g, s[0], s[1], s[2], 'rgba(246,199,68,.38)')); [[600, 300, 9], [940, 330, 12]].forEach((s) => star(g, s[0], s[1], s[2], 'rgba(246,199,68,.6)')); },
      badge(g, S) {
        mosque(g, 120, 168, 170); star8(g, 300, 80, 34, '#f6c744'); lantern(g, 390, 16, 52); star(g, 460, 60, 13, '#f6c744');
        head(g, ttl(S, 'عيد أضحى مبارك'), 565, 252, 100, gold(g, 170, 260), '#062536', 6, 540);
        if (S.tag) { g.save(); rtl(g); font(g, 800, 40); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(S.tag, 560, 308); g.restore(); }
      },
    },
    hanukka: {
      name: 'חנוכה', icon: '🕎', bg: ['#3b82f6', '#1d4ed8', '#0b1f5c'], open: 'מבצעי חנוכה בסופר סטאר!', emo: '🕎✨', tag: 'חג אורים שמח',
      decor(g) { [[70, 400, 22, 0.16], [1000, 420, 28, 0.16], [980, 760, 20, 0.14]].forEach((f) => flake(g, ...f)); },
      badge(g, S) {
        candles(g, 150, 130, 9, 48);
        head(g, ttl(S, 'חנוכה שמח'), 565, 250, 112, gold(g, 160, 260), '#0b1f5c', 8);
        pill(g, S.tag, 330, 302, { bg: '#fff', fg: '#1d4ed8', px: 32, align: 'center' });
      },
    },
    rosh: {
      name: 'ראש השנה', icon: '🍎', bg: ['#c81e3a', '#8a0f22', '#4a0712'], open: 'מבצעי ראש השנה בסופר סטאר! שנה טובה', emo: '🍎🍯', tag: 'שנה טובה ומתוקה',
      decor(g) { [[90, 420, 14], [1000, 380, 18], [970, 780, 12]].forEach((s) => star(g, s[0], s[1], s[2], 'rgba(246,199,68,.45)')); },
      badge(g, S) {
        pomegranate(g, 100, 95, 52);
        head(g, ttl(S, 'שנה טובה'), 565, 220, 124, gold(g, 120, 230), '#4a0712', 6);
        pill(g, S.tag, 330, 292, { bg: '#f6c744', fg: '#4a0712', px: 34, align: 'center', rot: -0.03 });
      },
    },
    pesach: {
      name: 'פסח', icon: '🌸', bg: ['#14b8a6', '#0f766e', '#064e3b'], open: 'מבצעי פסח בסופר סטאר! חג שמח', emo: '🌸🍷', tag: 'חג חירות שמח',
      decor(g) { [[80, 410, 26, 'rgba(251,207,232,.5)'], [1000, 400, 30, 'rgba(255,255,255,.35)'], [980, 790, 22, 'rgba(251,207,232,.45)'], [110, 800, 20, 'rgba(255,255,255,.3)']].forEach((f) => flower(g, ...f)); },
      badge(g, S) {
        flower(g, 90, 80, 44, '#f9a8d4'); flower(g, 165, 130, 30, '#fff');
        head(g, ttl(S, 'חג פסח שמח'), 565, 220, 108, gold(g, 120, 230), '#064e3b', 6);
        pill(g, S.tag, 330, 292, { bg: '#fff', fg: '#0f766e', px: 34, align: 'center', rot: -0.03 });
      },
    },
    summer: {
      name: 'קיץ', icon: '☀️', bg: ['#22d3ee', '#0891b2', '#0c4a6e'], open: 'מבצעי קיץ בסופר סטאר!', emo: '☀️🍉', tag: 'מרעננים את הקיץ',
      decor() {},
      badge(g, S) {
        sun(g, 95, 95, 46);
        head(g, ttl(S, 'מבצעי קיץ'), 565, 225, 124, '#fff', '#0c4a6e', 12);
        pill(g, S.tag, 330, 292, { bg: '#facc15', fg: '#0c4a6e', px: 34, align: 'center', rot: -0.03 });
      },
    },
  };


  /* ================= 🎨 the design book engine (31/12/2026, the owner approved the design book learned from his past
     posts — C:\Dropbox\סריקות חנות\מבצעים): one engine for any campaign instead of one drawing per season. The fixed
     skeleton of every Superstar card (the campaign's header top left, the logo top right, the product in the middle on a
     soft shadow, the name bottom right, the deal bottom left: qty · ק"ג/יח' ב- · a big price, the agorot raised, a small ₪,
     a tiny note); what changes — the header's style, its words and the colours — is data (S.studio), not code.
     head: 'wordmark' (white heavy letters, a dark outline, a small plate above — "סופר סטאר / סופר שוק!")
           'number'   (a huge 3D number in gold or red — 10⁹⁰, 8, 5)
           'phrase'   (golden words with a blue outline — Happy New Sale!, Flash Sale, Black Friday)
     pal:  the palette — blue (the weekly), gold (the Eids: beige and gold, a gold ribbon under the price), ramadan
           (blue with an arabesque border), night (deep blue and gold), red (the 3D red number), custom (from a picture) ================= */
  const PALS = {
    blue: { name: 'כחול שבועי', bg: ['#3d9bff', '#0a63e6', '#0040b0'], ink: '#fff', stroke: '#0b2a6b', accent: '#f59e0b', accInk: '#0b2a6b', pill: '#1e2a8a', pillInk: '#fff', face: 'gold' },
    gold: { name: 'זהב ובז׳ (עיד)', bg: ['#f6efe2', '#e6d9c1', '#c9b48f'], ink: '#3b2a12', stroke: '#fff', accent: '#c99a2e', accInk: '#fff', pill: '#b8892a', pillInk: '#fff', face: 'gold', ribbon: true },
    ramadan: { name: 'רמדאן כחול', bg: ['#4fb0ff', '#1677e6', '#0a4fb8'], ink: '#fff', stroke: '#0b2a6b', accent: '#f6c744', accInk: '#0b2a6b', pill: '#f6c744', pillInk: '#0b2a6b', face: 'gold', arabesque: true },
    night: { name: 'לילה וזהב', bg: ['#2f56c9', '#16308f', '#0a174d'], ink: '#fff', stroke: '#0a174d', accent: '#f6c744', accInk: '#0a174d', pill: '#1d4ed8', pillInk: '#fff', face: 'gold' },
    red: { name: 'כחול ואדום', bg: ['#3d9bff', '#0a63e6', '#0040b0'], ink: '#fff', stroke: '#0b2a6b', accent: '#ef4444', accInk: '#fff', pill: '#1e2a8a', pillInk: '#fff', face: 'red' },
  };
  const HEADS = { wordmark: 'מילת מותג (סופר שוק!)', number: 'מספר תלת-ממדי (10.90)', phrase: 'ביטוי זהב (Happy New Sale!)' };
  const ST0 = { head: 'wordmark', text: 'סופר שוק!', plate: 'סופר סטאר', pal: 'blue', custom: null, fan: true };
  const stu = () => Object.assign({}, ST0, S.studio || {});
  const palOf = (st) => (st.pal === 'custom' && st.custom ? Object.assign({}, PALS.blue, st.custom) : PALS[st.pal] || PALS.blue);
  let INK = '#fff';   // the colour of the name and the deal (the gold palette writes them dark)

  /** the background: light in the middle, darker to the bottom — as in every post of the archive */
  function studioBg(g, P) {
    const r = g.createRadialGradient(W / 2, W * 0.42, 40, W / 2, W * 0.5, W * 0.78);
    r.addColorStop(0, P.bg[0]); r.addColorStop(0.55, P.bg[1]); r.addColorStop(1, P.bg[2]);
    g.fillStyle = r; g.fillRect(0, 0, W, W);
    const b = g.createLinearGradient(0, W * 0.78, 0, W); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,20,70,' + (P.ink === '#fff' ? 0.28 : 0.12) + ')');
    g.fillStyle = b; g.fillRect(0, W * 0.78, W, W * 0.22);
    if (P.arabesque) { g.save(); g.globalAlpha = 0.16; for (let y = 40; y < W; y += 120) for (const x of [36, W - 36]) star8(g, x, y, 34, '#fff'); g.restore(); }
  }
  function faceGrad(g, P, y0, y1) {
    if (P.face === 'red') { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#ff8a8a'); gr.addColorStop(0.5, '#ef2b2b'); gr.addColorStop(1, '#a50f0f'); return gr; }
    return gold(g, y0, y1);
  }
  /** the campaign's header, in the box (right edge x, top y, width w, height h) — top left of a card, the middle of the cover */
  function studioHead(g, st, P, x, y, w, h) {
    const text = String(st.text || '').trim() || 'מבצעים!';
    g.save();
    if (st.head === 'number') {
      // a huge number with depth: the same text drawn again and again down-right in a dark tone, then the gradient face
      const m = /^(\d+)(?:[.,](\d+))?/.exec(text), int = m ? m[1] : text, cents = m && m[2] ? m[2] : '', rest = m ? text.slice(m[0].length).trim() : '';
      ltr(g); let px = h * (rest ? 0.78 : 0.95); font(g, 900, px);
      const wOf = () => g.measureText(int).width + (cents ? g.measureText(cents).width * 0.45 : 0);
      while (px > 40 && wOf() > w) { px -= 4; font(g, 900, px); }
      const tw = wOf(), x0 = x - w / 2 - tw / 2, base = y + px * 0.9;
      const intW = () => { font(g, 900, px); return g.measureText(int).width; };
      const layer = (dx, dy, fill) => { g.fillStyle = fill; font(g, 900, px); g.fillText(int, x0 + dx, base + dy); if (cents) { const cw = intW() + 4; font(g, 900, px * 0.45); g.fillText(cents, x0 + dx + cw, base - px * 0.42 + dy); } };
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 10;
      for (let d = Math.round(px * 0.07); d > 0; d -= 2) layer(d * 0.6, d, P.face === 'red' ? '#7a0a0a' : '#8a5a12');
      g.shadowColor = 'transparent'; g.lineJoin = 'round'; g.strokeStyle = P.stroke; g.lineWidth = Math.max(6, px * 0.05);
      font(g, 900, px); g.strokeText(int, x0, base); g.fillStyle = faceGrad(g, P, base - px, base); g.fillText(int, x0, base);
      if (cents) { const cx = x0 + g.measureText(int).width + 4; font(g, 900, px * 0.45); g.strokeText(cents, cx, base - px * 0.42); g.fillText(cents, cx, base - px * 0.42); }
      if (rest) { g.restore(); g.save(); head(g, rest, x - 10, y + h - 6, h * 0.2, P.ink, P.stroke, 8, w); }
    } else if (st.head === 'phrase') {
      // golden words, two lines when long, a little tilt, a heavy blue outline
      const words = text.split(/\s+/); let lines = [text];
      if (words.length > 1) { let best = 1, diff = 1e9; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' ').length, b = words.slice(i).join(' ').length; if (Math.abs(a - b) < diff) { diff = Math.abs(a - b); best = i; } } lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')]; }
      const isLatin = !/[\u0590-\u06ff]/.test(text); if (isLatin) ltr(g); else rtl(g);
      let px = h / lines.length * 0.86; font(g, 'italic 900', px);
      while (px > 30 && lines.some((l) => g.measureText(l).width > w * 0.96)) { px -= 3; font(g, 'italic 900', px); }
      g.translate(x - w / 2, y + h / 2); g.rotate(-0.05); g.textAlign = 'center'; g.lineJoin = 'round';
      lines.forEach((l, i) => {
        const yy = (i - (lines.length - 1) / 2) * px * 1.02 + px * 0.34;
        g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 7;
        g.strokeStyle = P.stroke; g.lineWidth = Math.max(8, px * 0.13); g.strokeText(l, 0, yy);
        g.shadowColor = 'transparent'; g.fillStyle = faceGrad(g, P, yy - px, yy); g.fillText(l, 0, yy);
      });
    } else {
      // the wordmark: a small plate above ("סופר סטאר"), the heavy white words with a dark outline under it
      const plate = String(st.plate || '').trim();
      if (plate) pill(g, plate, x - 10, y + h * 0.17, { bg: P.accent, fg: P.accInk, px: Math.round(h * 0.2), rot: -0.02, pad: 20 });
      head(g, text, x, y + h * (plate ? 0.86 : 0.7), Math.round(h * (plate ? 0.5 : 0.62)), P.ink, P.stroke, Math.max(8, h * 0.05), w);
    }
    g.restore();
  }
  /** the product's photos, by what it is: a pack of 2–4 units with one photo → that many copies, side by side (the archive) */
  async function studioPhotos(it) {
    const list = await photosOf(it); const st = stu();
    const q = parseInt(deal(it).q, 10);
    if (st.fan !== false && list.length === 1 && list[0] && /יח|מארז|בקבוק|קופסה|שקית|وحدة/.test(String(it.unit || deal(it).word || '')) && q >= 2 && q <= 4) return Array(q).fill(list[0]);
    return list;
  }
  async function renderStudioCard(it, cv) {
    const g = cv.getContext('2d'), st = stu(), P = palOf(st);
    studioBg(g, P);
    studioHead(g, st, P, 560, 18, 520, 270);
    await drawLogo(g, W - 50 - 250, 30, 250);
    drawPhotos(g, await studioPhotos(it), 110, 300, 860, 560);
    if (P.ribbon) {   // the Eid's gold ribbon under the deal, its tip to the right
      g.save(); const gr = g.createLinearGradient(0, 900, 0, 1060); gr.addColorStop(0, '#f3d27a'); gr.addColorStop(1, '#b8862a');
      g.fillStyle = gr; g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 12; g.beginPath(); g.moveTo(0, 905); g.lineTo(610, 905); g.lineTo(660, 980); g.lineTo(610, 1058); g.lineTo(0, 1058); g.closePath(); g.fill(); g.restore();
    }
    INK = P.ribbon ? '#fff' : P.ink; const end = shukPrice(g, it); INK = P.ink; shukName(g, it, end); drawNote(g, it); INK = '#fff';
  }
  async function renderStudioCover(cv) {
    const g = cv.getContext('2d'), st = stu(), P = palOf(st);
    studioBg(g, P);
    studioHead(g, st, P, W / 2 + 420, 70, 840, 380);
    const dates = S.cover || coverDates();
    if (dates) pill(g, dates, W / 2, 500, { bg: P.pill, fg: P.pillInk, px: 46, align: 'center', rot: -0.02 });
    // the symbol: the post's first products, standing together (instead of a fixed drawing)
    const lead = [...S.items.filter((i) => i.star), ...S.items.filter((i) => !i.star)].slice(0, 4);
    const ph = (await Promise.all(lead.map((i) => photosOf(i).then((l) => l[0]).catch(() => null)))).filter(Boolean);
    if (ph.length) drawPhotos(g, ph, 120, 560, 840, 330); else concept(g, 'weekly');
    await drawLogo(g, W / 2 - 140, 900, 280);
  }

  /* ---------- 🎨 colours from a picture (a past post): the background, the dark outline and the accent ---------- */
  function paletteFrom(img) {
    const c = document.createElement('canvas'), k = 160 / Math.max(img.naturalWidth, img.naturalHeight);
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data, bins = new Map();
    for (let i = 0; i < d.length; i += 4) { const key = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); bins.set(key, (bins.get(key) || 0) + 1); }
    const top = [...bins.entries()].sort((a, b) => b[1] - a[1]).map(([kk, n]) => ({ c: kk.split(',').map((v) => Number(v) * 16 + 8), n }));
    const hex = (c3) => '#' + c3.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const lum = (c3) => c3[0] * 0.299 + c3[1] * 0.587 + c3[2] * 0.114, sat = (c3) => Math.max(...c3) - Math.min(...c3);
    const bg = top[0].c, shade = (c3, f) => c3.map((v) => v * f);
    const accent = (top.find((t) => sat(t.c) > 90 && Math.abs(lum(t.c) - lum(bg)) > 40 && t.n > top[0].n * 0.01) || { c: [245, 158, 11] }).c;
    const lightBg = lum(bg) > 160;
    return { bg: [hex(shade(bg, 1.18)), hex(bg), hex(shade(bg, 0.62))], ink: lightBg ? '#2b2210' : '#fff', stroke: lightBg ? '#fff' : hex(shade(bg, 0.32)),
      accent: hex(accent), accInk: lum(accent) > 150 ? '#1f2937' : '#fff', pill: hex(shade(bg, 0.45)), pillInk: '#fff', face: 'gold' };
  }

  /* ---------- 🧠 learning (api clubFbStyleGet / clubFbStyleSave): what the owner chose last time for this kind of post —
     Monday's market, the weekend, a holiday… — is offered the next time (saved on download / publish / the deals page) ---------- */
  const kindOf = () => { const d = S.from ? new Date(S.from + 'T12:00:00').getDay() : -1; return S.theme === 'studio' ? 'studio:' + (d === 1 ? 'shuk' : d === 4 ? 'weekend' : 'other') : S.theme; };
  const kindName = (k) => ({ 'studio:shuk': 'סופר שוק (יום שני)', 'studio:weekend': 'סוף שבוע (חמישי)', 'studio:other': 'קמפיין' }[k] || ((THEMES[k] || {}).name || k));
  const snap = () => ({ theme: S.theme, studio: S.theme === 'studio' ? stu() : null, tag: S.tag, coverOn: S.coverOn, cutOn: S.cutOn !== false, covPos: S.covPos, coverLib: S.coverLib || '', title: S.title, open: S.open });
  let styleMem = null;
  async function learn(why) {
    if (!API) return;
    try { await API({ action: 'clubFbStyleSave', kind: kindOf(), style: snap(), why }); styleMem = null; } catch (_) { /* not critical */ }
  }
  async function suggestBar() {
    const box = $('fbLearn'); if (!box || !API) return;
    if (!styleMem) { const r = await API({ action: 'clubFbStyleGet' }).catch(() => null); styleMem = r && r.ok ? r.mem || {} : {}; }
    const dow = S.from ? new Date(S.from + 'T12:00:00').getDay() : -1, k = dow === 1 ? 'studio:shuk' : dow === 4 ? 'studio:weekend' : null;
    const m = styleMem[kindOf()] || (k && styleMem[k]) || null;
    if (!m || !m.style || JSON.stringify(m.style) === JSON.stringify(snap())) { box.innerHTML = ''; return; }
    const when = (() => { try { return new Date(m.at).toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' }); } catch (_) { return ''; } })();
    const desc = m.style.theme === 'studio' && m.style.studio ? '🎨 ' + (m.style.studio.text || '') + ' · ' + ((PALS[m.style.studio.pal] || {}).name || 'צבעים מתמונה') : (THEMES[m.style.theme] || {}).name || '';
    box.innerHTML = '<div style="background:#ecfdf5;border:1px solid #86efac;border-radius:10px;padding:8px 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">💡 בפעם הקודמת (' + e(when) + ', ' + e(kindName(m.kind || kindOf())) + ') בחרת: <b>' + e(desc) + '</b>' +
      (m.n > 1 ? ' <span class="note">(' + m.n + ' פעמים)</span>' : '') + ' <button class="btn primary" id="fbLearnGo">להחיל</button></div>';
    $('fbLearnGo').addEventListener('click', () => { const st = m.style; Object.assign(S, { theme: THEMES[st.theme] ? st.theme : S.theme, studio: st.studio || S.studio, tag: st.tag, coverOn: st.coverOn, cutOn: st.cutOn, covPos: st.covPos || S.covPos, coverLib: st.coverLib !== undefined ? st.coverLib : S.coverLib, title: st.title || '', open: st.open || '' }); save(); draw(); });
  }
  /** the 🎨 panel of the free campaign: the header's style and words, the palette, colours from a picture */
  function studioPanel() {
    const st = stu();
    return '<div style="margin-top:10px;padding:10px;border:1px dashed #93c5fd;border-radius:12px;background:#f8fbff"><b>🎨 קמפיין לפי ספר העיצוב</b>' +
      '<div class="row" style="margin-top:6px"><label class="c">סגנון הכותרת<select id="stHead">' + Object.entries(HEADS).map(([k, v]) => '<option value="' + k + '"' + (k === st.head ? ' selected' : '') + '>' + e(v) + '</option>').join('') + '</select></label>' +
      '<label class="c" style="flex:2 1 200px">מילות הכותרת<input type="text" id="stText" value="' + e(st.text) + '" placeholder="סופר שוק! / 10.90 / Happy New Sale!"></label>' +
      (st.head === 'wordmark' ? '<label class="c">תווית מעל<input type="text" id="stPlate" value="' + e(st.plate) + '" placeholder="ריק — בלי תווית"></label>' : '') +
      '<label class="c">צבעים<select id="stPal">' + Object.entries(PALS).map(([k, v]) => '<option value="' + k + '"' + (k === st.pal ? ' selected' : '') + '>' + e(v.name) + '</option>').join('') + (st.custom ? '<option value="custom"' + (st.pal === 'custom' ? ' selected' : '') + '>מהתמונה שהעליתי</option>' : '') + '</select></label>' +
      '<label class="c">🖼 צבעים מפרסום קודם<input type="file" id="stFrom" accept="image/*"></label></div>' +
      '<label style="display:flex;gap:6px;align-items:center;font-size:13px;margin-top:4px"><input type="checkbox" id="stFan"' + (st.fan !== false ? ' checked' : '') + '> מארז של 2–4 יחידות — להציג את המוצר כמספר היחידות</label>' +
      '<div class="note">התגית (שורה 1) מופיעה מתחת לכותרת בתמונת הפתיחה. הכרטיסים נבנים לפי השלד הקבוע של סופרסטאר: כותרת משמאל, לוגו מימין, מוצר במרכז, שם ומחיר למטה.</div></div>';
  }
  function bindStudio() {
    if (!$('stHead')) return;
    const upd = (f, v, redraw) => { S.studio = Object.assign(stu(), { [f]: v }); save(); if (redraw) draw(); else reRenderSoon('all'); };
    $('stHead').addEventListener('change', () => { const h = $('stHead').value, t = { wordmark: 'סופר שוק!', number: '10.90', phrase: 'Happy New Sale!' }[h]; const cur = stu(); S.studio = Object.assign(cur, { head: h, text: Object.values({ wordmark: 'סופר שוק!', number: '10.90', phrase: 'Happy New Sale!' }).includes(cur.text) || !cur.text ? t : cur.text }); save(); draw(); });
    $('stText').addEventListener('input', () => upd('text', $('stText').value));
    if ($('stPlate')) $('stPlate').addEventListener('input', () => upd('plate', $('stPlate').value));
    $('stPal').addEventListener('change', () => upd('pal', $('stPal').value));
    $('stFan').addEventListener('change', () => upd('fan', $('stFan').checked));
    $('stFrom').addEventListener('change', (ev) => {
      const f = ev.target.files[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const pal = paletteFrom(im); URL.revokeObjectURL(u); S.studio = Object.assign(stu(), { custom: pal, pal: 'custom' }); save(); say('הצבעים נלקחו מהתמונה ✓'); draw(); };
      im.onerror = () => say('לא תמונה', 'err'); im.src = u;
    });
  }

  // 31/12/2026: the free campaign — drawn by the design book engine (above), not by a badge of its own
  THEMES.studio = { name: 'קמפיין חופשי 🎨', icon: '🎨', bg: PALS.blue.bg, open: 'מבצעים חמים בסופר סטאר!', emo: '🔥🛒', tag: '', decor() {}, badge(g) { studioHead(g, stu(), palOf(stu()), 565, 18, 520, 270); } };

  /* ---------- the data: the site's catalog and promotions ---------- */
  let D = null, Dp = null;
  function data() {
    if (D && Date.now() - D.at < 5 * 60e3) return Promise.resolve(D);
    if (Dp) return Dp;
    const get = (f) => fetch('data/' + f + '?v=' + new Date().toISOString().slice(0, 16), { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    // 04/12/2026: + the future promotions (start after today; the club page's session only — never in the site's files)
    const fut = API ? API({ action: 'clubCatalogFuture' }).catch(() => null) : Promise.resolve(null);
    // 05/12/2026: + the Arabic names (the site's Arabic files) — for the Arabic templates (Ramadan, the Eids)
    const opt = (f) => get(f).catch(() => null);
    Dp = Promise.all([get('promos-he.json'), get('products-he.json'), fut, opt('promos-ar.json'), opt('products-ar.json')]).then(([pr, pp, fu, par, ppar]) => {
      const obj = (f) => f.rows.map((r) => Object.fromEntries(f.cols.map((c, i) => [c, r[i] == null ? '' : String(r[i])])));
      const arPromo = new Map(), arProd = new Map();
      if (par && par.rows) obj(par).forEach((o) => { if (o.PromoCode && !arPromo.has(o.PromoCode)) arPromo.set(o.PromoCode, o); });
      if (ppar && ppar.rows) obj(ppar).forEach((o) => arProd.set(nb(o.Barcode), o));
      const today = isoToday();
      const promos = obj(pr).filter((o) => { const v = fromDmy(o.Valid); return !v || v >= today; });
      if (fu && fu.ok && Array.isArray(fu.rows)) obj(fu).forEach((o) => { o._future = true; promos.push(o); });
      const prods = new Map(), list = obj(pp);
      for (const p of list) prods.set(nb(p.Barcode), p);
      const byCode = new Map(), keys = new Set();
      for (const o of promos) {
        let a = []; try { a = JSON.parse(o.AllBarcodes || '[]'); } catch (_) { a = []; }
        o._bcs = (a.length ? a : [o.Barcode]).map(String).filter(Boolean); o._keys = new Set(o._bcs.map(nb));
        o._keys.forEach((k) => keys.add(k));
        if (o.PromoCode && !byCode.has(o.PromoCode)) byCode.set(o.PromoCode, o);
      }
      D = { promos, prods, list, byCode, keys, arPromo, arProd, at: Date.now() }; Dp = null;
      return D;
    }).catch((x) => { Dp = null; throw x; });
    return Dp;
  }
  const promosFor = (bc) => D.promos.filter((o) => o._keys.has(nb(bc)));

  // a price at the end of a line / a promotion's description: "… 3 ק"ג ב 10 ש"ח", "… 2 ב 10", "… 19.90 ש"ח", "… ב-10"
  const PRICE_RE = /\s*(?:(\d+(?:\.\d+)?)\s*(ק"ג|קג|ק״ג|יח'?|יח׳|קופסה|קופסאות|מארז|מארזים|צרור|צרורות|שקית|שקיות|בקבוק|בקבוקים)?\s*)?ב[-\s]*(\d+(?:\.\d+)?)\s*(ש"ח|ש״ח|ש"|ש|₪)?\s*$|\s+(\d+(?:\.\d+)?)\s*(ש"ח|ש״ח|₪)\s*$/;
  function parsePrice(s) {
    const m = PRICE_RE.exec(s);
    if (!m) return null;
    if (m[5]) return { at: m.index, qty: '', unit: '', price: m[5] };
    let unit = m[2] || '';
    if (/^ק/.test(unit)) unit = 'ק"ג'; else if (/^יח/.test(unit)) unit = "יח'"; else if (/^קופס/.test(unit)) unit = 'קופסה'; else if (/^מארז/.test(unit)) unit = 'מארז'; else if (/^צרור/.test(unit)) unit = 'צרור'; else if (/^שקי/.test(unit)) unit = 'שקית'; else if (/^בקבוק/.test(unit)) unit = 'בקבוק';
    return { at: m.index, qty: m[1] || '', unit, price: m[3] };
  }
  /** the name on two lines: the size ("250 גרם", "3 ליטר", "32 גלילים") goes down; a long name splits in the middle */
  function split(name) {
    const w = String(name || '').replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);   // "פטרוזיליה/נענע/…" can break
    const i = w.findIndex((x, k) => k > 0 && /^\d/.test(x));
    if (i > 0) return [w.slice(0, i).join(' '), w.slice(i).join(' ')];
    const s = w.join(' ');
    if (s.length <= 13 || w.length < 2) return [s, ''];
    let best = 1, bd = 1e9;
    for (let k = 1; k < w.length; k++) { const d = Math.abs(w.slice(0, k).join(' ').length - w.slice(k).join(' ').length); if (d < bd) { bd = d; best = k; } }
    return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
  }
  function candidates(q) {
    q = q.trim();
    if (/^#\d+$/.test(q)) { const o = D.byCode.get(q.slice(1)); return o ? [{ bc: o._bcs[0], promo: o }] : []; }
    if (/^\d+$/.test(q)) {
      const k = nb(q);
      if (D.prods.has(k)) return [{ bc: D.prods.get(k).Barcode }];
      if (D.byCode.has(q)) { const o = D.byCode.get(q); return [{ bc: o._bcs[0], promo: o }]; }
      const pr = D.promos.find((o) => o._keys.has(k)); if (pr) return [{ bc: q, promo: pr }];
      if (q.length >= 4 && q.length <= 7) {
        const hit = D.list.filter((p) => nb(p.Barcode).endsWith(k));
        hit.sort((a, b) => (D.keys.has(nb(b.Barcode)) ? 1 : 0) - (D.keys.has(nb(a.Barcode)) ? 1 : 0) || a.Name.length - b.Name.length);
        return hit.slice(0, 15).map((p) => ({ bc: p.Barcode }));
      }
      return [];
    }
    const words = q.replace(/["״']/g, '').split(/\s+/).filter(Boolean);
    const has = (s) => { s = String(s || '').replace(/["״']/g, ''); return words.every((w) => s.includes(w)); };
    const hit = D.list.filter((p) => has(p.Name));
    hit.sort((a, b) => (D.keys.has(nb(b.Barcode)) ? 1 : 0) - (D.keys.has(nb(a.Barcode)) ? 1 : 0) ||
      (a.Name.startsWith(words[0]) ? 0 : 1) - (b.Name.startsWith(words[0]) ? 0 : 1) || a.Name.length - b.Name.length);
    const out = hit.slice(0, 15).map((p) => ({ bc: p.Barcode }));
    if (!out.length) D.promos.filter((o) => has(o.PrintName) || has(o.Discreption) || has(o.Name)).slice(0, 10).forEach((o) => out.push({ bc: o._bcs[0], promo: o }));
    return out;
  }
  const imgUrl = (b) => IMG_SB + encodeURIComponent(String(b).trim().replace(/\.0$/, '')) + '.webp';
  // an Arabic promotion's description without its deal at the end ("… 2 كيلو بـ 100 شيكل")
  const AR_PRICE_RE = /\s*(\d+(?:\.\d+)?\s*(كيلو|كغم|كجم|كغ|وحدات|وحدة|قطع)?\s*)?(بـ|ب)\s*-?\s*\d+(?:\.\d+)?\s*(شيكل|شواكل|ش\.ج|₪)?\s*$/;
  /** the small note in Arabic — the known Hebrew ones translated, any other Hebrew left out */
  function noteAr(s) {
    return String(s || '').split(' · ').map((x) => {
      let m = /מוגבל\s*ל-?\s*(\d+(?:\.\d+)?)\s*(ק"ג|ק״ג|קג|יח'|יח׳|יחידות)?/.exec(x);
      if (m) return 'حد أقصى ' + m[1] + (m[2] && /^ק/.test(m[2]) ? ' كغم' : ' وحدات');
      m = /בקנייה מעל\s*(\d+(?:\.\d+)?)/.exec(x); if (m) return 'عند الشراء بأكثر من ' + m[1] + ' ₪';
      m = /בתוקף עד\s*(\d{2}\/\d{2})/.exec(x); if (m) return 'ساري حتى ' + m[1];
      return /[֐-׿]/.test(x) ? '' : x;
    }).filter(Boolean).join(' · ');
  }
  function build(c, over) {
    const bc = String(c.bc), p = D.prods.get(nb(bc)), pr = c.promo || promosFor(bc)[0] || null;
    const it = { bc, promo: !!pr, name: '', n1: '', n2: '', qty: '', unit: '', price: '', note: '', src: imgUrl(bc), srcs: null, from: '', to: '' };
    let arName = '';
    if (pr) {
      const desc = String(pr.Discreption || pr.Name || '').trim(), m = parsePrice(desc);
      const n = Number(pr.Quanity), weight = n > 0 && n < 1;
      it.name = String(pr.PrintName || '').trim() || (m ? desc.slice(0, m.at).trim() : desc) || pr.Name;
      if (m) { it.qty = m.qty; it.unit = m.unit || (m.qty && m.qty !== '1' ? "יח'" : ''); it.price = m.price; }   // "2 ב 25" = 2 units, not 2 kg
      else { it.qty = n > 1 ? String(n) : ''; it.price = n > 1 ? pr.PriceDiscount : (pr.UnitPrice || pr.PriceDiscount); }
      // 05/12/2026 (the owner: "put the quantity by the promotion — 2 ב, 3 ב"): a whole quantity in Comax wins when the text had none
      if (!it.qty && Number.isInteger(n) && n > 1) { it.qty = String(n); it.price = pr.PriceDiscount; }
      if (!it.unit) it.unit = weight || (nb(bc).length <= 6 && !(Number(it.qty) > 1)) ? 'ק"ג' : "יח'";   // "10 ב-10" bunches — units
      if (!it.qty) it.qty = '1';
      it.note = String(pr.PromoNote || '').split('|').map((x) => x.trim()).filter((x) => x && !/9{4,}/.test(x)).join(' · ');
      it.from = fromDmy(pr.ValidFrom); it.to = fromDmy(pr.Valid); it.future = !!pr._future;
      // 05/12/2026 (the owner: "more than one barcode in the deal — show up to 6 of their photos")
      const bcs = [bc, ...(pr._bcs || []).filter((b) => nb(b) !== nb(bc))];
      if (bcs.length > 1) it.srcs = bcs.slice(0, 14).map(imgUrl);
      const ap = D.arPromo && D.arPromo.get(pr.PromoCode);
      if (ap) { const d = String(ap.Discreption || ap.Name || '').trim(), am = AR_PRICE_RE.exec(d); arName = (am ? d.slice(0, am.index) : d).trim() || ap.Name; }
    } else if (p) {
      it.name = p.Name; it.price = p.Price; it.qty = '1'; it.unit = nb(bc).length <= 6 ? 'ק"ג' : "יח'";
    } else it.name = c.name || bc;
    const heb = (s) => /[֐-׿]/.test(s);   // a description the site never translated stays Hebrew — then the product's Arabic name
    if ((!arName || heb(arName)) && D.arProd && D.arProd.get(nb(bc)) && !heb(D.arProd.get(nb(bc)).Name)) arName = D.arProd.get(nb(bc)).Name;
    if (arName && heb(arName)) arName = '';
    if (over) { it.qty = over.qty || '1'; it.unit = over.unit || it.unit || "יח'"; it.price = over.price; it.promo = true; }
    it.price = money(it.price);
    const he = split(it.name.replace(/\s*\d+(\.\d+)?\s*(ש"ח|ש״ח|₪)\s*$/, '')), ar = arName ? split(arName) : he;
    it.L = { he: { n1: he[0], n2: he[1], note: it.note }, ar: { n1: ar[0], n2: ar[1], note: noteAr(it.note) } };
    it.lang = isAr() ? 'ar' : 'he'; Object.assign(it, it.L[it.lang]);
    return it;
  }
  /** the theme's language changed (Hebrew ↔ Arabic): each card keeps what was typed in the other one */
  function relang() {
    const want = isAr() ? 'ar' : 'he';
    for (const it of S.items) {
      if (!it.L || it.lang === want) continue;
      it.L[it.lang] = { n1: it.n1, n2: it.n2, note: it.note }; it.lang = want; Object.assign(it, it.L[want]);
    }
  }

  /* ---------- the photos: the white background cut out ---------- */
  const imgP = new Map();
  function loadImg(src) {
    if (!imgP.has(src)) imgP.set(src, new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('no image')); i.src = src; }));
    return imgP.get(src);
  }
  // 05/12/2026 (the owner deleted the first real post: "the products lost part of their shape when the background was made
  // transparent" — white packaging touching the white background was cut too): the photo stays whole by default (on a
  // white card); removing the background is a choice — for the whole post or per card, seen on the screen before posting
  const cutP = new Map();
  function photo(src, doCut) {
    const k = (doCut ? 'c|' : 'w|') + src;
    if (!cutP.has(k)) cutP.set(k, loadImg(src).then((img) => cutout(img, doCut)).catch(() => null));
    return cutP.get(k);
  }
  const cutOf = (it) => (it && it.cut != null ? it.cut : S.cutOn !== false);   // 05/12/2026: transparent by default again (the edge-aware removal)
  /** the edge band — see cutout (05/12/2026): rings next to the removed (seen) pixels, alpha by the distance from the
   *  background's colour, the background un-mixed out of the colour; inward only through fringe pixels */
  function defringe(d, w, h, seen, bgc) {
    const N = w * h;
    const SPAN = [0, 100, 90, 80, 70, 60, 52, 45, 40];   // how far from the background's colour counts as fully product, per ring (8 rings: some photos come with a wide white rim)
    const bgDist = (i) => Math.max(Math.abs(d[i * 4] - bgc[0]), Math.abs(d[i * 4 + 1] - bgc[1]), Math.abs(d[i * 4 + 2] - bgc[2]));
    const ring = new Uint8Array(N); let cur = [];
    for (let i = 0; i < N; i++) { if (seen[i]) continue; const x = i % w; if ((x > 0 && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || (i >= w && seen[i - w]) || (i + w < N && seen[i + w])) { ring[i] = 1; cur.push(i); } }
    for (let r = 2; r < SPAN.length; r++) {   // inward only through fringe pixels — the product's own outline stops it (a white body behind it stays whole)
      const nx = [];
      for (const i of cur) {
        if (bgDist(i) >= SPAN[r - 1]) continue;
        const x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && !seen[j] && !ring[j]) { ring[j] = r; nx.push(j); }
      }
      cur = nx;
    }
    // the product's own colour right there: the strongest (farthest from the background) solid pixel within 3 px, deeper
    // in — an edge pixel's opacity = its distance from the background ÷ that colour's (a green leaf's rim gets its green back,
    // a white product's rim — whose own colour is close to white — stays opaque)
    const src = d.slice(), dOf = (i) => Math.max(Math.abs(src[i * 4] - bgc[0]), Math.abs(src[i * 4 + 1] - bgc[1]), Math.abs(src[i * 4 + 2] - bgc[2]));
    for (let i = 0; i < N; i++) {
      const r = ring[i]; if (!r) continue;
      const o = i * 4, x = i % w, y = (i - x) / w, dist = dOf(i);
      let fg = 0;
      for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++) for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) {
        const j = yy * w + xx; if (seen[j] || src[j * 4 + 3] < 200 || (ring[j] && ring[j] <= r)) continue;
        const dj = dOf(j); if (dj > fg) fg = dj;
      }
      if (!fg) fg = SPAN[r];
      const a = Math.min(1, dist / Math.max(24, fg));
      if (a >= 0.97) continue;
      if (a < 0.08) { d[o + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) d[o + c] = Math.max(0, Math.min(255, Math.round((src[o + c] - (1 - a) * bgc[c]) / a)));
      d[o + 3] = Math.round(src[o + 3] * a);
    }
  }
  /** → { cv, box, cut } — the image on a canvas, the box of what is not background, cut = the background removed */
  function cutout(img, doCut) {
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    let id; try { id = g.getImageData(0, 0, w, h); } catch (_) { return { cv, box: [0, 0, w, h], cut: false }; }
    const d = id.data, N = w * h;
    const clear = (i) => d[i * 4 + 3] < 24;
    const white = (i) => { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; return d[i * 4 + 3] < 24 || (r > 214 && gg > 214 && b > 214 && Math.max(r, gg, b) - Math.min(r, gg, b) < 16); };
    const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
    const nClear = edge.filter(clear).length, nWhite = edge.filter(white).length;
    const bbox = () => { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? [0, 0, w, h] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
    if (nClear > edge.length * 0.5) {   // already without a background — some were cut elsewhere with a white rim left: cleaned the same way
      if (doCut) { const seen = new Uint8Array(N); for (let i = 0; i < N; i++) if (d[i * 4 + 3] < 24) seen[i] = 1; defringe(d, w, h, seen, [255, 255, 255]); g.putImageData(id, 0, 0); }
      return { cv, box: bbox(), cut: true };
    }
    if (!doCut) {   // whole: only the empty white margins are trimmed (the product itself is never touched)
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!white(y * w + x)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return { cv, box: [0, 0, w, h], cut: false };
      const m = Math.round(Math.max(w, h) * 0.03); x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
      return { cv, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], cut: false };
    }
    if (nWhite < edge.length * 0.55) return { cv, box: [0, 0, w, h], cut: false };
    // 05/12/2026 (the owner: "transparent — and beat the problem of a white product"): the background is removed only up to
    // the product's outline. (1) the background's own colour = the median of the light border pixels, and only what is very
    // close to it (≤ 16) may go; (2) the fill never crosses an edge — a pixel where the brightness changes (Sobel > 14) stops
    // it, so a white box / bottle / bag keeps its body behind its thin outline or shading; (3) enclosed parts always stay.
    const bgc = [0, 1, 2].map((c) => { const v = edge.filter(white).map((i) => d[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1] || 255; });
    const near = (i) => d[i * 4 + 3] < 24 || Math.max(Math.abs(d[i * 4] - bgc[0]), Math.abs(d[i * 4 + 1] - bgc[1]), Math.abs(d[i * 4 + 2] - bgc[2])) <= 16;
    const L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    // a step to the next pixel: both close to the background's colour and almost the same brightness (≤ 6). Inside a white
    // background the steps are tiny (also in the narrow gaps between leaves); the product's outline or shading is a bigger step.
    const open = (i, j) => near(j) && Math.abs(L[j] - L[i]) <= 6;
    const seen = new Uint8Array(N), st = new Int32Array(N); let sp = 0, n = 0;
    for (const i of edge) if (!seen[i] && near(i)) { seen[i] = 1; st[sp++] = i; }
    while (sp) {
      const i = st[--sp]; n++; const x = i % w;
      const nb4 = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb4) if (j >= 0 && j < N && !seen[j] && open(i, j)) { seen[j] = 1; st[sp++] = j; }
    }
    if (n < N * 0.04 || n > N * 0.97) return { cv, box: [0, 0, w, h], cut: false };
    for (let i = 0; i < N; i++) if (seen[i]) d[i * 4 + 3] = 0;
    // 05/12/2026 (the owner: "milk drinks, parsley, mint — a white halo around the product"): the edge band. The pixels along
    // the outline are part product, part white background (anti-aliasing), and the fill stops before them. For the 4 rings
    // next to the removed background: the closer to the background's colour, the more transparent (alpha by distance), and
    // the white taken out of the colour (un-mixing: c = (c − (1 − a)·bg) / a) — no light rim on the coloured background.
    defringe(d, w, h, seen, bgc);
    g.putImageData(id, 0, 0);
    return { cv, box: bbox(), cut: true };
  }
  let logoP = null;
  const logo = () => (logoP = logoP || loadImg('logo.png').catch(() => null));

  /* ---------- one image ---------- */
  // 05/12/2026 (the owner: "the whole background in one colour"): a flat fill — no gradient, glow, shade or sprinkles
  function background(g, T) {
    g.fillStyle = T.bg[1]; g.fillRect(0, 0, W, W);
  }
  async function drawLogo(g, x, y, w) {
    const L = await logo(); if (!L) return;
    const h = w * L.naturalHeight / L.naturalWidth;
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 14; g.drawImage(L, x, y, w, h); g.restore();
  }
  function drawPhoto(g, ph, x, y, w, h, small) {
    if (!ph) {
      if (small) return;
      g.save(); g.setLineDash([16, 12]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; rr(g, x + 160, y + 40, w - 320, h - 80, 30); g.stroke();
      rtl(g); font(g, 800, 42); g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.fillText('אין תמונה — העלו תמונה', x + w / 2, y + h / 2 + 14); g.restore();
      return;
    }
    const [bx, by, bw, bh] = ph.box, pad = ph.cut ? 0 : (small ? 12 : 30);
    const s = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh, ph.cut ? 3 : 2.4);
    const dw = bw * s, dh = bh * s, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
    g.save();
    const k = small ? 0.5 : 1;
    if (!ph.cut) { g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 30 * k; g.shadowOffsetY = 12 * k; rr(g, dx - pad, dy - pad, dw + pad * 2, dh + pad * 2, 34 * k); g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent'; }
    else { g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = 34 * k; g.shadowOffsetY = 16 * k; }
    g.drawImage(ph.cv, bx, by, bw, bh, dx, dy, dw, dh);
    g.restore();
  }
  /** a deal on several barcodes: up to 6 of their photos (the ones that exist) — 2/3 in a row, 4 = 2×2, 5–6 = 3×2 */
  async function photosOf(it) {
    const c = cutOf(it);
    if (!it.srcs || it.custom) return [await photo(it.src, c)];
    const all = (await Promise.all(it.srcs.map((s) => photo(s, c)))).filter(Boolean).slice(0, 6);
    return all.length ? all : [null];
  }

  // 05/12/2026 (the owner: "not a flyer — like 6 products close to one another, e.g. 6 different cans shown together, packed
  // like 6 cans"): a group shot — every product the same height, standing on one line, touching (a little overlap); many →
  // two rows: the back one higher and a bit smaller, the front one before it, half a product to the side
  function drawPhotos(g, list, x, y, w, h) {
    const P = list.filter(Boolean).slice(0, 6), n = P.length;
    if (n <= 1) return drawPhoto(g, list[0] || null, x, y, w, h);
    const asp = (ph) => Math.max(0.25, Math.min(3, ph.box[2] / ph.box[3])), OV = 0.1;
    const rowW = (arr, H) => arr.reduce((t, ph) => t + asp(ph) * H, 0) - (arr.length - 1) * OV * H * (arr.reduce((t, ph) => t + asp(ph), 0) / arr.length);
    const fitH = (arr, maxH) => Math.min(maxH, maxH * w / Math.max(1, rowW(arr, maxH)));
    const one = fitH(P, h * 0.96);
    const back = P.slice(0, Math.ceil(n / 2)), front = P.slice(Math.ceil(n / 2)), K = 0.86, UP = 0.5;
    const two = n >= 3 ? Math.min(fitH(front, h / (UP + K)), fitH(back, h / (UP + K) * K) / K) : 0;
    const drawRow = (arr, H, base, shift) => {
      const tot = rowW(arr, H), mean = arr.reduce((t, ph) => t + asp(ph), 0) / arr.length;
      let cx = x + (w - tot) / 2 + shift;
      arr.forEach((ph) => { const pw = asp(ph) * H; drawPhoto(g, ph, cx, base - H, pw, H, true); cx += pw - OV * H * mean; });
    };
    if (two * 1.15 > one) {   // two rows give the products more size
      const Hb = two * K, mean = P.reduce((t, ph) => t + asp(ph), 0) / n, half = two * mean / 4;
      drawRow(back, Hb, y + h - two * UP, -half);
      drawRow(front, two, y + h, half);
    } else drawRow(P, one, y + h - (h - one) / 2, 0);
  }
  /** the name at the bottom right — as wide as the room the price leaves (priceEnd: where the price ends, from the left) */
  function drawName(g, it, priceEnd) {
    const lines = [it.n1, it.n2].map((s) => String(s || '').trim()).filter(Boolean);
    g.save(); rtl(g); g.textAlign = 'right'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8;
    const sz = [70, 52], maxW = Math.max(300, Math.min(480, W - 60 - (priceEnd || 0) - 36));
    lines.forEach((s, i) => {
      let p = lines.length === 1 ? 78 : sz[i]; font(g, i ? 700 : 900, p);
      while (p > 28 && g.measureText(s).width > maxW) { p -= 2; font(g, i ? 700 : 900, p); }
      const y = lines.length === 1 ? 985 : (i ? 1000 : 930);
      g.fillText(s, W - 60, y);
    });
    g.restore();
  }
  /** the deal at the bottom left — read right to left: [qty] [unit ב-] [price, the agorot raised] [₪] */
  /** 05/12/2026: the deal's words — "2 ב-" (a unit only when it says something: 3 ק"ג ב-), one unit = the price alone; Arabic "2 بـ" */
  function deal(it, lang) {
    const ar = lang ? lang === 'ar' : it.lang === 'ar' || (!it.lang && isAr()), q = String(it.qty || '').trim(), u = String(it.unit || '').trim();
    // 31/12/2026, the design book: every deal reads "qty · unit ב- · price" — also 1 and יח' ("1 ק״ג ב-", "6 יח׳ ב-")
    if (S.theme === 'studio') { const un = u || "יח'"; return { q: q || '1', word: (ar ? UNIT_AR[un] || un : un) + ' ' + (ar ? 'بـ' : 'ב-') }; }
    const plain = !u || u === "יח'" || u === 'יח׳', uw = plain ? '' : (ar ? UNIT_AR[u] || u : u);
    if (q && q !== '1') return { q, word: (uw ? uw + ' ' : '') + (ar ? 'بـ' : 'ב-') };
    return { q: '', word: uw ? (ar ? 'لل' + uw : 'ל' + uw) : '' };
  }
  function drawPrice(g, it) {
    const pr = money(it.price); if (!pr) return 60;
    const [int, dec] = pr.split('.'), cents = dec && dec !== '00' ? dec : '';
    const d = deal(it), unitWord = d.word;
    const T = [];   // left to right
    T.push({ t: '₪', w: 700, p: 40, dy: 0 });
    T.push({ t: int, w: 900, p: 170, dy: 0, gap: 4 });
    if (cents) T.push({ t: cents, w: 900, p: 70, dy: -86, u: true, gap: 4 });
    if (unitWord) T.push({ t: unitWord, w: 800, p: 50, dy: -6, rtl: true, gap: 20 });
    if (d.q) T.push({ t: d.q, w: 900, p: 130, dy: 0, gap: 14 });
    g.save(); ltr(g);
    const mw = (o) => { font(g, o.w, o.p); return g.measureText(o.t).width; };
    let tot = 0; T.forEach((o) => { tot += mw(o) + (o.gap || 0); });
    const k = Math.min(1, 520 / tot);
    let x = 60; const base = 1008;
    g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.textAlign = 'left';
    T.forEach((o) => {
      x += (o.gap || 0) * k; const p = o.p * k; font(g, o.w, p);
      if (o.rtl) rtl(g); else ltr(g);
      const ww = g.measureText(o.t).width;
      if (o.rtl) { g.textAlign = 'right'; g.fillText(o.t, x + ww, base + o.dy * k); g.textAlign = 'left'; } else g.fillText(o.t, x, base + o.dy * k);
      if (o.u) g.fillRect(x, base + o.dy * k + 8 * k, ww, 6 * k);
      x += ww;
    });
    g.restore();
    return x;
  }
  function drawNote(g, it) {
    const s = String(it.note || '').trim(); if (!s) return;
    g.save(); rtl(g); g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.9)'; font(g, 600, 26);
    let t = '*' + s; while (t.length > 4 && g.measureText(t).width > 560) t = t.slice(0, -2);
    if (t !== '*' + s) t += '…';
    g.textAlign = 'right';
    g.fillText(t, 60 + Math.min(560, g.measureText(t).width), 1052); g.restore();
  }
  async function renderCard(it, cv) {
    cv.width = cv.height = W; const g = cv.getContext('2d'); const T = THEMES[S.theme] || THEMES.weekly;
    if (S.theme === 'studio') return renderStudioCard(it, cv);
    // 06/12/2026 (the owner sent his own סופר שוק product image, כרוב לבן): the סופר שוק card is his design — its background,
    // the "סופר סטאר / סופר שוק!" title top left and the logo top right come from that file (fb-shuk-card.jpg, the product and
    // texts taken out); the name and the deal written in his fonts. A title typed by hand → the drawn design as before
    if (S.theme === 'shuk' && !S.title) {
      const plate = await loadImg('fb-shuk-card.jpg').catch(() => null);
      if (plate) {
        g.drawImage(plate, 0, 0, W, W);
        drawPhotos(g, await photosOf(it), 110, 320, 860, 540);
        const end = shukPrice(g, it); shukName(g, it, end); drawNote(g, it);
        return;
      }
    }
    background(g, T); T.badge(g, S);
    await drawLogo(g, W - 50 - 270, 26, 270);
    drawPhotos(g, await photosOf(it), 90, 330, 900, 500);
    const end = drawPrice(g, it); drawName(g, it, end); drawNote(g, it);
  }
  // the owner's סופר שוק card, measured on his file (06/12/2026): the deal bottom left, read right to left —
  // [qty: Heebo Black 143] [unit ב-: Heebo Regular 72] [price: Heebo Black 177] [₪: Heebo Bold 36], the Black digits
  // narrowed to 85% as in his design; the name bottom right, Heebo SemiBold 61, both lines the same size
  const SQ = 0.85;
  function shukPrice(g, it) {
    const pr = money(it.price); if (!pr) return 60;
    const [int, dec] = pr.split('.'), cents = dec && dec !== '00' ? dec : '', d = deal(it);
    const T = [   // left to right
      { t: '₪', w: 700, p: 36, base: 1014 },
      { t: int, w: 900, p: 177, base: 1017, sq: true },
    ];
    if (cents) T.push({ t: cents, w: 900, p: 72, base: 1017 - 70, sq: true, u: true, gap: 6 });
    // the unit as in his design: narrowed like the digits, gershayim (ק״ג) and the words close together (ק״גב-)
    if (d.word) T.push({ t: d.word.replace(/"/g, '״').replace(/ /g, ' '), w: 400, p: 72, base: 1012, rtl: true, sq: true, gap: 12 });
    if (d.q) T.push({ t: d.q, w: 900, p: 143, base: 1014, sq: true, gap: 8 });
    g.save(); g.fillStyle = INK; g.shadowColor = 'rgba(0,20,80,.25)'; g.shadowBlur = 6; g.textAlign = 'left';
    const wOf = (o) => { font(g, o.w, o.p); if (o.rtl) rtl(g); else ltr(g); return g.measureText(o.t).width * (o.sq ? SQ : 1); };
    let tot = 0; T.forEach((o) => { tot += wOf(o) + (o.gap || 0); });
    const k = Math.min(1, 560 / tot);
    let x = 65;
    T.forEach((o) => {
      x += (o.gap || 0) * k; const ww = wOf(o) * k; font(g, o.w, o.p * k);
      if (o.rtl) rtl(g); else ltr(g);
      g.save(); g.translate(x, o.base); if (o.sq) g.scale(SQ, 1);
      if (o.rtl) { g.textAlign = 'right'; g.fillText(o.t, ww / (o.sq ? SQ : 1), 0); } else g.fillText(o.t, 0, 0);
      g.restore();
      if (o.u) g.fillRect(x, o.base + 8 * k, ww, 6 * k);
      x += ww;
    });
    g.restore();
    return x;
  }
  function shukName(g, it, priceEnd) {
    let lines = [it.n1, it.n2].map((s) => String(s || '').trim()).filter(Boolean);
    // one line of two words or more → two lines, as in his design (כרוב / לבן): the split that leaves the lines closest in length
    if (lines.length === 1 && /\s/.test(lines[0])) {
      const w = lines[0].split(/\s+/); let best = 1, diff = 1e9;
      for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' ').length, b = w.slice(i).join(' ').length; if (Math.abs(a - b) < diff) { diff = Math.abs(a - b); best = i; } }
      lines = [w.slice(0, best).join(' '), w.slice(best).join(' ')];
    }
    g.save(); rtl(g); g.textAlign = 'right'; g.fillStyle = INK; g.shadowColor = 'rgba(0,20,80,.25)'; g.shadowBlur = 6;
    const maxW = Math.max(260, W - 68 - (priceEnd || 0) - 40);
    let p = 61; font(g, 600, p);
    while (p > 30 && lines.some((s) => g.measureText(s).width > maxW)) { p -= 2; font(g, 600, p); }
    const ys = lines.length === 1 ? [1014] : [948, 1014];
    lines.forEach((s, i) => g.fillText(s, W - 68, ys[i]));
    g.restore();
  }
  /* ---------- 🗂 the design folder of opening images (31/12/2026, api/club-covers.ts) ----------
     the owner: "תמונת הפתיחה … ייחודית ולא בנויה על המוצרים … תשמור אותם בתיק עיצוב ורק תאפשר עריכה" — the opening he
     designed is kept whole; a post only wipes the old dates in the box he marked once on that image and writes the new ones */
  const DESIGN_SB = 'https://otjhhljgdevazanrretx.supabase.co/storage/v1/object/public/design/';
  const KIND_NAMES = { shuk: 'סופר שוק', weekend: 'סוף שבוע', holiday: 'חגים', other: 'אחר' };
  let lib = null;
  async function loadLib(force) {
    if (!API) return [];
    if (!lib || force) { const r = await API({ action: 'clubCoverList' }).catch(() => null); lib = r && r.ok ? r.items || [] : (lib || []); }
    return lib;
  }
  const libItem = () => (S.coverLib && lib ? lib.find((x) => x.id === S.coverLib) : null);
  const libUrl = (it) => DESIGN_SB + it.path;
  // the dates written in the marked box: one line ("שני 28/12 - רביעי 30/12") or two (the days, then the dates)
  function libDates(g, it, force) {
    const [bx, by, bw, bh] = it.box;
    const typed = String(S.cover || '').trim();
    if (!force && !typed && !(S.from && S.to)) return;
    const from = bx < 60 ? 'right' : bx + bw > W - 60 ? 'left' : 'both';
    wipe(g, bx, by, bw, bh, from, Math.max(4, Math.min(14, Math.round(bh / 6))), from === 'both');
    g.save(); g.fillStyle = it.color || '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.shadowColor = 'rgba(0,20,80,.45)'; g.shadowBlur = 8; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
    const cx = bx + bw / 2, fit = (t, px) => { font(g, 700, px); while (px > 18 && g.measureText(t).width > bw - 20) { px -= 2; font(g, 700, px); } return px; };
    const a = S.from || '', b = S.to || '';
    if (it.lines === 2 && !typed) {
      const l1 = dayOf(a) + ' - ' + dayOf(b), l2 = dm(b) + ' - ' + dm(a), px = Math.round(bh * 0.36);
      rtl(g); fit(l1, px); g.fillText(l1, cx, by + bh * 0.3);
      ltr(g); fit(l2, px); g.fillText(l2, cx, by + bh * 0.74);
    } else {
      const t = typed || (dayOf(a) + ' ' + dm(a) + ' - ' + dayOf(b) + ' ' + dm(b));
      rtl(g); fit(t, Math.round(bh * 0.62)); g.fillText(t, cx, by + bh / 2 + 2);
    }
    g.restore();
  }
  const ovl = (html) => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px';
    ov.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:860px;width:100%;max-height:94vh;overflow:auto;padding:16px;direction:rtl">' + html + '</div>';
    document.body.appendChild(ov); return ov;
  };
  // the folder: pick an opening, add one, move one to the archive (never deleted)
  async function openLib() {
    let kind = (S.from && new Date(S.from + 'T12:00:00').getDay() === 1) ? 'shuk' : 'all', arch = false;
    const ov = ovl('<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h4 style="margin:0">🗂 תיק עיצוב — תמונות פתיחה</h4><button class="btn" data-x>סגירה</button></div>' +
      '<div class="note">בוחרים תמונה. התמונה נשארת כמו שעיצבת אותה — רק התאריכים מתעדכנים במקום שסימנת עליה.</div>' +
      '<div class="row" style="margin:8px 0;flex-wrap:wrap;gap:6px" data-tabs></div>' +
      '<div data-grid style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px"></div>' +
      '<div style="border-top:1px solid #e5e7eb;margin-top:12px;padding-top:10px"><b>➕ הוספה לתיק</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">' +
      '<input type="text" data-nm placeholder="שם (למשל: סופר שוק — כחול)" style="flex:1;min-width:180px"><select data-kd>' + Object.keys(KIND_NAMES).map((k) => '<option value="' + k + '">' + KIND_NAMES[k] + '</option>').join('') + '</select>' +
      '<label class="btn" style="cursor:pointer">🖼 בחירת קובץ<input type="file" accept="image/*" data-file hidden></label></div><div class="note" data-st></div></div>');
    const close = () => ov.remove(); ov.querySelector('[data-x]').addEventListener('click', close);
    const st = (t) => { ov.querySelector('[data-st]').innerHTML = t; };
    const paint = async () => {
      const items = await loadLib();
      const tabs = [['all', 'הכול'], ...Object.entries(KIND_NAMES)];
      ov.querySelector('[data-tabs]').innerHTML = tabs.map(([k, n]) => '<button class="btn' + (k === kind && !arch ? ' primary' : '') + '" data-k="' + k + '">' + n + ' (' + items.filter((x) => !x.archived && (k === 'all' || x.kind === k)).length + ')</button>').join('') +
        '<button class="btn' + (arch ? ' primary' : '') + '" data-arch>🗄 ארכיון (' + items.filter((x) => x.archived).length + ')</button>';
      const list = items.filter((x) => (arch ? x.archived : !x.archived && (kind === 'all' || x.kind === kind)));
      ov.querySelector('[data-grid]').innerHTML = list.length ? list.map((x) => '<div style="border:2px solid ' + (x.id === S.coverLib ? '#0A6CF0' : '#e5e7eb') + ';border-radius:10px;padding:6px;text-align:center">' +
        '<img src="' + e(libUrl(x)) + '" loading="lazy" data-pick="' + e(x.id) + '" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;cursor:pointer">' +
        '<div style="font-size:12.5px;font-weight:700;margin-top:4px">' + e(x.name) + '</div><div class="note" style="font-size:11.5px">' + e(KIND_NAMES[x.kind] || '') + (x.box ? '' : ' · ⚠ עוד לא סומן מקום התאריכים') + '</div>' +
        '<button class="btn" data-ar="' + e(x.id) + '" style="padding:2px 8px;font-size:11.5px;margin-top:4px">' + (x.archived ? '↩ החזרה' : '🗄 לארכיון') + '</button></div>').join('') : '<div class="note">אין כאן תמונות.</div>';
      ov.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; arch = false; paint(); }));
      ov.querySelector('[data-arch]').addEventListener('click', () => { arch = true; paint(); });
      ov.querySelectorAll('[data-pick]').forEach((im) => im.addEventListener('click', () => {
        const it = lib.find((x) => x.id === im.dataset.pick); if (!it || it.archived) return;
        S.coverLib = it.id; S.coverOn = true; save(); close(); drawOut();
        if (!it.box) markDates(it);
      }));
      ov.querySelectorAll('[data-ar]').forEach((b) => b.addEventListener('click', async () => {
        const it = lib.find((x) => x.id === b.dataset.ar); if (!it) return;
        const r = await API({ action: 'clubCoverEdit', id: it.id, archived: !it.archived }).catch(() => null);
        if (r && r.ok) { Object.assign(it, r.item); if (it.archived && S.coverLib === it.id) { S.coverLib = ''; save(); drawOut(); } paint(); } else st('<span class="bad">לא נשמר</span>');
      }));
    };
    ov.querySelector('[data-file]').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return; st('מעלה לתיק…');
      try {
        const url = URL.createObjectURL(f), img = await loadImg(url);
        const c = document.createElement('canvas'); c.width = c.height = W; coverFit(c.getContext('2d'), img); URL.revokeObjectURL(url);
        const data = c.toDataURL('image/jpeg', 0.9).split(',')[1];
        const r = await API({ action: 'clubCoverAdd', name: ov.querySelector('[data-nm]').value, kind: ov.querySelector('[data-kd]').value, data });
        if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
        lib.unshift(r.item); st('✓ נוסף לתיק'); kind = r.item.kind; arch = false; paint();
      } catch (err) { st('<span class="bad">לא נוסף: ' + e(err.message || '') + '</span>'); }
    });
    paint();
  }
  // ✏ marking, once per image, where the old dates are — a box drawn with the finger or the mouse; seen at once with the new dates
  async function markDates(it) {
    let box = it.box ? it.box.slice() : null, lines = it.lines || 1, color = it.color || '#ffffff', drag = null;
    const ov = ovl('<h4 style="margin:0 0 6px">✏ מקום התאריכים — ' + e(it.name) + '</h4>' +
      '<div class="note">מסמנים מלבן (גוררים עם האצבע או העכבר) על התאריכים הישנים שבתמונה. רואים מיד איך ייראו התאריכים החדשים. מסמנים פעם אחת — זה נשמר בתיק לכל הפוסטים.</div>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px"><canvas data-cv style="width:min(520px,86vw);aspect-ratio:1;border-radius:8px;touch-action:none;cursor:crosshair;border:1px solid #e5e7eb"></canvas>' +
      '<div style="flex:1;min-width:200px"><label class="c">כמה שורות<select data-ln><option value="1">שורה אחת: "שני 28/12 - רביעי 30/12"</option><option value="2">שתי שורות: הימים, ומתחת התאריכים</option></select></label>' +
      '<label class="c" style="margin-top:6px">צבע התאריכים<select data-co><option value="#ffffff">לבן</option><option value="#ffd400">צהוב</option><option value="#0b2a6b">כחול כהה</option><option value="#111111">שחור</option></select></label>' +
      '<label style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" data-pv checked> לראות את התוצאה</label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" data-sv>💾 שמירה בתיק</button><button class="btn" data-x>ביטול</button></div><div class="note" data-st style="margin-top:6px"></div></div></div>');
    const cv = ov.querySelector('[data-cv]'); cv.width = cv.height = W; const g = cv.getContext('2d');
    ov.querySelector('[data-ln]').value = String(lines); ov.querySelector('[data-co]').value = color;
    const img = await loadImg(libUrl(it)).catch(() => null);
    const paint = () => {
      g.clearRect(0, 0, W, W); if (img) coverFit(g, img);
      if (!box) return;
      if (ov.querySelector('[data-pv]').checked && !drag) libDates(g, { ...it, box, lines, color }, true);
      else { g.save(); g.strokeStyle = '#ff2d55'; g.lineWidth = 5; g.setLineDash([16, 10]); g.strokeRect(box[0], box[1], box[2], box[3]); g.restore(); }
    };
    const at = (ev) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(W, (ev.clientX - r.left) * W / r.width)), Math.max(0, Math.min(W, (ev.clientY - r.top) * W / r.height))]; };
    cv.addEventListener('pointerdown', (ev) => { drag = at(ev); cv.setPointerCapture(ev.pointerId); });
    cv.addEventListener('pointermove', (ev) => { if (!drag) return; const p = at(ev); box = [Math.min(drag[0], p[0]), Math.min(drag[1], p[1]), Math.abs(p[0] - drag[0]), Math.abs(p[1] - drag[1])].map(Math.round); paint(); });
    cv.addEventListener('pointerup', () => { drag = null; if (box && (box[2] < 20 || box[3] < 20)) box = null; paint(); });
    ov.querySelector('[data-ln]').addEventListener('change', (ev) => { lines = Number(ev.target.value); paint(); });
    ov.querySelector('[data-co]').addEventListener('change', (ev) => { color = ev.target.value; paint(); });
    ov.querySelector('[data-pv]').addEventListener('change', paint);
    ov.querySelector('[data-x]').addEventListener('click', () => ov.remove());
    ov.querySelector('[data-sv]').addEventListener('click', async () => {
      const st = ov.querySelector('[data-st]');
      if (!box) { st.innerHTML = '<span class="bad">קודם מסמנים מלבן על התאריכים</span>'; return; }
      const r = await API({ action: 'clubCoverEdit', id: it.id, box, lines, color }).catch(() => null);
      if (!r || !r.ok) { st.innerHTML = '<span class="bad">לא נשמר: ' + e((r && r.error) || '') + '</span>'; return; }
      Object.assign(it, r.item); ov.remove(); reRenderSoon('cover'); drawOut();
    });
    paint();
  }
  async function renderCover(cv) {
    cv.width = cv.height = W; const g = cv.getContext('2d'); const T = THEMES[S.theme] || THEMES.weekly;
    // 06/12/2026 (the owner: "take my existing concept — a post I published on the page — only let the dates be updated"):
    // the owner's own opening image is the whole opening, as designed; only its dates' corner is wiped and written again
    // 31/12/2026: an opening from 🗂 the design folder — whole, as designed; only its dates
    if (S.coverLib) { await loadLib(); const it = libItem(); const im = it && await loadImg(libUrl(it)).catch(() => null); if (im) { coverFit(g, im); if (it.box) libDates(g, it); return; } }
    const mine = S.coverImg ? await loadImg(S.coverImg).catch(() => null) : null;
    if (mine) { coverFit(g, mine); if (S.covPos !== 'none') ownDates(g); return; }
    if (S.theme === 'studio') return renderStudioCover(cv);
    // 06/12/2026 (the owner: "the סופר שוק template exactly as I sent"): the סופר שוק theme's opening IS the owner's image
    // (fb-shuk.jpg, from the 29/11 post) — on every computer and phone, and in the automatic run; only the date line is replaced
    if (S.theme === 'shuk') {
      const own = await loadImg('fb-shuk.jpg').catch(() => null);
      if (own) { coverFit(g, own); const k = S.covPos; S.covPos = 'mid'; ownDates(g); S.covPos = k; return; }
    }
    background(g, T);
    g.save(); const sc = 1.5; g.translate((W - 560 * sc) / 2 - 20 * sc, 30); g.scale(sc, sc); T.badge(g, S); g.restore();
    const dates = S.cover || coverDates();
    pill(g, dates, W / 2, 560, { bg: '#fff', fg: '#0b2a6b', px: 48, align: 'center' });
    concept(g, S.theme);   // 05/12/2026: no product photos on the opening — the theme's drawing
    await drawLogo(g, W / 2 - 150, 868, 300);
  }
  /* ---------- the owner's own opening image (06/12/2026) ---------- */
  // the image fills the square (cut to the middle when it is not square)
  function coverFit(g, img) {
    const s = Math.max(W / img.naturalWidth, W / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
    g.drawImage(img, (W - w) / 2, (W - h) / 2, w, h);
  }
  // where the dates sit (06/12/2026). mid — the owner's concept, the "סופר שוק!" post (29/11/2026): one white line centred
  // under the title, "שני 30/11 - רביעי 02/12", a soft shadow. bl / br — as in the Christmas post (02/12): two white lines
  // in a bottom corner, "חמישי - ראשון" and below it "06/12 - 03/12"
  const OWN_POS = {
    mid: { box: [232, 476, 616, 84], from: 'both', f: 6, below: true },   // 06/12: measured on the owner's full-size file — the title's outline ends at 475, the old date line runs 486–542
    bl: { box: [44, 922, 284, 128], from: 'right' },
    br: { box: [W - 44 - 284, 922, 284, 128], from: 'left' },
  };
  function ownDates(g) {
    const key = OWN_POS[S.covPos] ? S.covPos : 'mid', P = OWN_POS[key], [bx, by, bw, bh] = P.box;
    const typed = String(S.cover || '').trim();
    if (!typed && !(S.from && S.to)) return;
    wipe(g, bx, by, bw, bh, P.from, P.f, P.below);
    g.save(); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    if (key === 'mid') {
      const t = typed || dayOf(S.from) + ' ' + dm(S.from) + ' - ' + dayOf(S.to) + ' ' + dm(S.to);
      let px = 52; font(g, 700, px); rtl(g);
      while (px > 30 && g.measureText(t).width > bw - 24) { px -= 2; font(g, 700, px); }   // a long line gets smaller, never wider than the space
      g.shadowColor = 'rgba(0,20,80,.45)'; g.shadowBlur = 8; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
      g.textAlign = 'center'; g.fillText(t, W / 2, 531);
    } else {
      const left = key === 'bl', tx = left ? bx + 28 : bx + bw - 28;
      g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 4; font(g, 700, 35); g.textAlign = left ? 'left' : 'right';
      if (typed) { rtl(g); g.fillText(typed, tx, 1014); }   // a line typed by hand ("עד גמר המלאי") instead of the two lines
      else {
        rtl(g); g.fillText(dayOf(S.from) + ' - ' + dayOf(S.to), tx, 971);
        ltr(g); g.fillText(dm(S.to) + ' - ' + dm(S.from), tx, 1014);
      }
    }
    g.restore();
  }
  // the old dates wiped: every row of the box takes the colour of the image just beside it — from both sides, blended
  // across (the light rays of the background), or from one side (a corner: the edge of the image is fireworks) — and the
  // box's edges blended into the image so no frame shows
  function wipe(g, bx, by, bw, bh, from, f, below) {
    const F = f || 14, SW = 12;   // F — how soft the box's edges are; a thin margin (the 'mid' line) needs a short one
    const strip = (x) => g.getImageData(Math.max(0, Math.min(W - SW, x)), by, SW, bh).data;
    const L = from !== 'right' ? strip(bx - SW - 2) : null, R = from !== 'left' ? strip(bx + bw + 2) : null;
    const med = (d, y, k) => { const v = []; for (let i = 0; i < SW; i++) v.push(d[(y * SW + i) * 4 + k]); v.sort((a, b) => a - b); return v[SW >> 1]; };
    const im = g.getImageData(bx, by, bw, bh), d = im.data;
    // below — the fill also slides, row by row, into the colour just under the box (column by column), so the background's
    // light rays carry on and the box's bottom edge doesn't show (06/12, the owner's full-size סופר שוק file)
    const B = below && g.getImageData(bx, Math.min(W - SW, by + bh + 2), bw, SW).data;
    const colB = B && Array.from({ length: bw }, (_, x) => [0, 1, 2].map((k) => { const v = []; for (let j = 0; j < SW; j++) v.push(B[(j * bw + x) * 4 + k]); v.sort((a, b) => a - b); return v[SW >> 1]; }));
    const sideAt = (y, x, k) => { const t = x / (bw - 1); return L && R ? med(L, y, k) * (1 - t) + med(R, y, k) * t : med(L || R, y, k); };
    const lastRow = colB && Float32Array.from({ length: bw * 3 }, (_, i) => sideAt(bh - 1, (i / 3) | 0, i % 3));
    for (let y = 0; y < bh; y++) {
      const cl = L && [0, 1, 2].map((k) => med(L, y, k)), cr = R && [0, 1, 2].map((k) => med(R, y, k));
      const ay = Math.min(1, Math.min(y, bh - 1 - y) / F);
      for (let x = 0; x < bw; x++) {
        const t = x / (bw - 1), a = ay * Math.min(1, Math.min(x, bw - 1 - x) / F), p = (y * bw + x) * 4;
        for (let k = 0; k < 3; k++) {
          let c = cl && cr ? cl[k] * (1 - t) + cr[k] * t : (cl || cr)[k];
          if (colB) c += (colB[x][k] - lastRow[x * 3 + k]) * (y / (bh - 1));
          d[p + k] = Math.round(d[p + k] * (1 - a) + c * a);
        }
      }
    }
    g.putImageData(im, bx, by);
  }
  // the uploaded image turned once into a 1080 square JPEG and kept in this browser — every post uses it until replaced
  async function keepOwn(file) {
    const url = URL.createObjectURL(file), img = await loadImg(url);
    const c = document.createElement('canvas'); c.width = c.height = W; coverFit(c.getContext('2d'), img);
    URL.revokeObjectURL(url);
    const du = c.toDataURL('image/jpeg', 0.92);
    ls.set('fbCoverOwn', du);
    return { du, kept: ls.get('fbCoverOwn') === du };
  }
  /* ---------- the concept image of the opening: a full shopping cart and the season's signs around it ---------- */
  function cart(g, cx, top, w) {
    const h = w * 0.62;
    const goods = [['#ef4444', -0.30, 0.20, 0.10], ['#22c55e', -0.12, 0.12, 0.11], ['#facc15', 0.06, 0.18, 0.09], ['#f97316', 0.22, 0.14, 0.10], ['#a855f7', -0.22, 0.04, 0.08], ['#16a34a', 0.12, 0.02, 0.08]];
    g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 10;
    g.fillStyle = '#fde68a'; g.fillRect(cx - w * 0.04, top - h * 0.12, w * 0.12, h * 0.42);   // a box
    g.fillStyle = '#60a5fa'; rr(g, cx + w * 0.3, top - h * 0.18, w * 0.08, h * 0.5, 8); g.fill();   // a bottle
    for (const [c, dx, dy, r] of goods) { g.fillStyle = c; g.beginPath(); g.arc(cx + dx * w, top + dy * h + h * 0.1, r * w, 0, Math.PI * 2); g.fill(); }
    g.shadowColor = 'transparent';
    const p = [[-0.5, 0.3], [0.42, 0.3], [0.32, 0.8], [-0.38, 0.8]].map(([a, b]) => [cx + a * w, top + b * h]);
    g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke();
    g.lineWidth = 4;
    for (let i = 1; i < 6; i++) { const t = i / 6; g.beginPath(); g.moveTo(p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1]); g.lineTo(p[3][0] + (p[2][0] - p[3][0]) * t, p[3][1]); g.stroke(); }
    g.beginPath(); g.moveTo((p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2); g.lineTo((p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2); g.stroke();
    g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(p[1][0], p[1][1]); g.lineTo(cx + w * 0.5, top + h * 0.1); g.lineTo(cx + w * 0.62, top + h * 0.1); g.stroke();
    g.beginPath(); g.moveTo(p[3][0], p[3][1]); g.lineTo(cx - w * 0.36, top + h * 0.94); g.lineTo(cx + w * 0.3, top + h * 0.94); g.stroke();
    g.fillStyle = '#fff'; [-0.3, 0.24].forEach((a) => { g.beginPath(); g.arc(cx + a * w, top + h * 1.04, w * 0.05, 0, Math.PI * 2); g.fill(); });
    g.restore();
  }
  function saleTag(g, x, y, s, rot, bg) {
    g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 10;
    g.fillStyle = bg; g.beginPath(); g.moveTo(-s * 0.5, -s * 0.3); g.lineTo(s * 0.3, -s * 0.3); g.lineTo(s * 0.55, 0); g.lineTo(s * 0.3, s * 0.3); g.lineTo(-s * 0.5, s * 0.3); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.3, 0, s * 0.06, 0, Math.PI * 2); g.fill();
    ltr(g); font(g, 900, s * 0.42); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('%', -s * 0.1, s * 0.03); g.restore();
  }
  function concept(g, th) {
    const L = 270, R = 810, Y = 740;   // the cart in the middle; the season's signs on its two sides
    cart(g, W / 2 - 20, 640, 300);
    const both = (f) => { f(L, -1); f(R, 1); };
    switch (th) {
      case 'christmas': gift(g, 130, 700, 110, '#dc2626', '#facc15', -0.15); gift(g, 230, 760, 80, '#16a34a', '#fff', 0.1); gift(g, 820, 700, 100, '#f8fafc', '#dc2626', 0.12); gift(g, 920, 770, 74, '#1d4ed8', '#facc15', -0.1); break;
      case 'newyear': burst(g, 170, 720, 110, '#f6c744'); burst(g, 910, 710, 100, '#f472b6'); star(g, 260, 650, 18, '#fde68a'); star(g, 820, 820, 16, '#fde68a'); break;
      case 'blackfriday': gift(g, 110, 700, 110, '#111827', '#d4a017', -0.15); saleTag(g, 270, 790, 110, -0.25, '#dc2626'); saleTag(g, 820, 690, 120, 0.2, '#111827'); gift(g, 870, 760, 90, '#f8fafc', '#2563eb', 0.1); break;
      case 'shuk': both((x, s) => { [['#ef4444', 0, 0, 46], ['#22c55e', s * 70, 40, 40], ['#facc15', -s * 60, 50, 38], ['#f97316', s * 20, 80, 36]].forEach(([c, dx, dy, r]) => { g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 12; g.fillStyle = c; g.beginPath(); g.arc(x - s * 40 + dx, Y - 50 + dy, r, 0, Math.PI * 2); g.fill(); g.restore(); }); }); break;
      case 'ramadan': lantern(g, 170, 600, 110, '', 560); lantern(g, 900, 610, 100, '#fca5a5', 570); crescent(g, 290, 680, 40); star(g, 800, 680, 16, '#f6c744'); break;
      case 'eidfitr': case 'eidadha': mosque(g, 175, 850, 200); mosque(g, 905, 850, 170); lantern(g, 300, 610, 60, '', 570); star8(g, 790, 670, 36, '#f6c744'); break;
      case 'hanukka': candles(g, 70, 820, 5, 46); candles(g, 830, 820, 5, 46); break;
      case 'rosh': pomegranate(g, 170, 750, 70); pomegranate(g, 910, 760, 62); star(g, 280, 660, 16, '#f6c744'); break;
      case 'pesach': flower(g, 160, 720, 70, '#f9a8d4'); flower(g, 260, 800, 44, '#fff'); flower(g, 910, 720, 64, '#fff'); flower(g, 820, 810, 40, '#f9a8d4'); break;
      case 'summer': sun(g, 170, 720, 60); sun(g, 910, 730, 50); break;
      default: saleTag(g, 200, 720, 120, -0.2, '#f59e0b'); saleTag(g, 880, 730, 110, 0.2, '#ef4444'); [[300, 650], [790, 820], [140, 830]].forEach(([x, y]) => star(g, x, y, 18, '#fde68a'));
    }
  }
  // the dates kept left to right inside the Hebrew line (an LTR isolate), else they come out reversed ("06/12–03/12")
  const coverDates = () => (S.from && S.to ? dayOf(S.from) + '–' + dayOf(S.to) + ' ⁦' + dm(S.from) + '–' + dm(S.to) + '⁩' : '');

  /* ---------- the text ---------- */
  function priceText(it, lang) {
    const p = money(it.price); if (!p) return '';
    const v = p.endsWith('.00') ? p.slice(0, -3) : p, d = deal(it, lang);
    return (d.q ? d.q + ' ' : '') + (d.word ? d.word + ' ' : '') + v + ' ₪';
  }
  function caption() {
    const T = THEMES[S.theme] || THEMES.weekly, ar = isAr();
    const L = [(S.open || T.open) + ' ' + T.emo];
    // 05/12/2026: the dates' line can be typed by hand (any period — "כל חודש דצמבר", "עד גמר המלאי")
    if (String(S.capDates || '').trim()) L.push(S.capDates.trim());
    else if (S.from && S.to) L.push('(' + dayOf(S.from) + ' ' + dmy(S.from) + ' - ' + dayOf(S.to) + ' ' + dmy(S.to) + ')');
    if (S.list) { L.push(''); S.items.filter((it) => priceText(it)).forEach((it) => L.push('✅ ' + [it.n1, it.n2].filter(Boolean).join(' ') + ' — ' + priceText(it))); L.push(''); }
    L.push('📍' + (ar ? SHOP_AR.place : SHOP.place) + ' ☎️ ' + SHOP.phone);
    L.push((ar ? 'ويز ' : 'וויז ') + SHOP.waze);
    L.push('🟡 ' + (ar ? TERMS_AR : TERMS)(dmy(S.to) || '—'));
    return L.join('\n');
  }

  /* ---------- the state and the page ---------- */
  // 05/12/2026: coverOn — the opening image or not ("not every deal needs a headline"); title / capDates — typed by hand
  const S = Object.assign({ theme: 'weekly', from: isoToday(), to: isoToday(3), tag: null, open: '', cover: '', list: false, lines: '', items: [], coverOn: true, title: '', capDates: '', covPos: 'mid' }, (() => { try { const x = JSON.parse(ls.get('fbPostDraft') || '{}'); delete x.items; return x; } catch (_) { return {}; } })());
  S.coverImg = ls.get('fbCoverOwn') || '';   // 06/12/2026: the owner's own opening image, kept in this browser
  const save = () => ls.set('fbPostDraft', JSON.stringify({ theme: S.theme, from: S.from, to: S.to, tag: S.tag, open: S.open, cover: S.cover, list: S.list, lines: S.lines, coverOn: S.coverOn, title: S.title, capDates: S.capDates, covPos: S.covPos, cutOn: S.cutOn !== false, studio: S.studio || null, coverLib: S.coverLib || '', pf: S.pf || '', pt: S.pt || '' }));
  if (!THEMES[S.theme]) S.theme = 'weekly';
  if (S.tag == null) S.tag = THEMES[S.theme] ? THEMES[S.theme].tag : '';
  let root = null, capDirty = false;

  async function fontsReady() {
    if (!document.fonts || !document.fonts.load) return;
    try { await Promise.all(['900 60px Heebo', '800 60px Heebo', '700 60px Heebo', '600 30px Heebo', '400 60px Heebo', '400 60px "Great Vibes"'].map((f) => document.fonts.load(f, 'אבג Abc'))); } catch (_) {}
    try { await Promise.all(['900 60px Cairo', '800 60px Cairo', '700 60px Cairo', '600 30px Cairo'].map((f) => document.fonts.load(f, 'عروض رمضان'))); } catch (_) {}
  }

  let API = null;   // the club page's api() (its session) — for publishing straight onto the page
  function mount(el, opt) {
    root = el; API = (opt && opt.api) || null;
    if (!document.querySelector('link[data-fbfonts]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.fbfonts = '1';
      l.href = 'https://fonts.googleapis.com/css2?family=Heebo:wght@400;600;700;800;900&family=Cairo:wght@600;700;800;900&family=Great+Vibes&display=swap'; document.head.appendChild(l);
    }
    if (!document.getElementById('fbCss')) document.head.insertAdjacentHTML('beforeend', '<style id="fbCss">' +
      '.fb-th{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px}.fb-th button{border:2px solid #dbe3ec;border-radius:12px;padding:8px 4px;background:#fff;font:inherit;font-weight:800;cursor:pointer;display:grid;gap:2px;justify-items:center}' +
      '.fb-th button i{display:block;width:100%;height:26px;border-radius:8px}.fb-th button.on{border-color:#0076DA;box-shadow:0 0 0 3px #bfdbfe}' +
      '.fb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}.fb-it{border:1px solid #e5e7eb;border-radius:12px;padding:8px;background:#fafcff}' +
      '.fb-it canvas,.fb-cov canvas{width:100%;height:auto;border-radius:10px;display:block}.fb-it .g2{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px}.fb-it .g3{display:grid;grid-template-columns:.7fr 1fr 1fr;gap:4px;margin-top:4px}' +
      '.fb-it input,.fb-it select{font-size:13px;padding:5px 6px;width:100%;min-width:0;box-sizing:border-box}.fb-it .g2>*,.fb-it .g3>*{min-width:0}.fb-it .acts{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}.fb-it .acts .btn{padding:4px 8px;font-size:12.5px}.fb-it .bc{font-size:11.5px;color:#64748b;direction:ltr;text-align:right}' +
      '.fb-tag{display:inline-block;border-radius:99px;padding:1px 8px;font-size:11.5px;font-weight:800}.fb-tag.p{background:#fff7ed;color:#c2410c}.fb-tag.r{background:#f1f5f9;color:#334155}.fb-tag.x{background:#fef2f2;color:#b91c1c}' +
      '</style>');
    draw();
  }

  function draw() {
    const T = THEMES[S.theme];
    root.innerHTML =
      '<div class="box"><h4>📘 פוסט לפייסבוק — באותו פורמט של הפוסטים בדף</h4><div class="note">בוחרים תקופה, רושמים את המוצרים (שם או קוד), והמערכת מושכת את המוצר, המחיר והתמונה ובונה את התמונות והטקסט. לפני ההורדה אפשר לתקן כל כרטיס.</div></div>' +
      (API ? '<div class="box" id="fbAuto"><h4>🤖 פרסום אוטומטי</h4><div class="note">טוען…</div></div>' : '') +
      '<div class="box"><h4>1. התקופה והתאריכים</h4><div class="fb-th">' + Object.keys(THEMES).map((k) => { const t = THEMES[k]; return '<button data-th="' + k + '" class="' + (k === S.theme ? 'on' : '') + '"><i style="background:radial-gradient(circle at 50% 40%,' + t.bg[0] + ',' + t.bg[2] + ')"></i>' + t.icon + ' ' + e(t.name) + '</button>'; }).join('') + '</div>' +
      (S.theme === 'studio' ? studioPanel() : '') + '<div id="fbLearn" style="margin-top:8px"></div>' +
      (T.ar ? '<div class="note" style="margin-top:8px">🌙 תבנית בערבית: הכותרות, שמות המוצרים (מהאתר בערבית), המחיר והטקסט בערבית. אפשר לתקן כל שם בכרטיס.</div>' : '') +
      '<div class="row" style="margin-top:10px"><label class="c">מתאריך<input type="date" id="fbFrom" value="' + e(S.from) + '"></label><label class="c">עד תאריך<input type="date" id="fbTo" value="' + e(S.to) + '"></label>' +
      '<label class="c" style="flex:2 1 200px">כותרת (ידנית)<input type="text" id="fbTitle" value="' + e(S.title) + '" placeholder="ריק = הכותרת של התבנית"></label>' +
      '<label class="c" style="flex:2 1 200px">תגית בכותרת התמונה<input type="text" id="fbTag" value="' + e(S.tag) + '" placeholder="' + e(T.tag || 'ריק — בלי תגית') + '"></label></div>' +
      '<div class="row" style="margin-top:6px"><label class="c" style="flex:2 1 260px">שורת הפתיחה של הפוסט<input type="text" id="fbOpen" value="' + e(S.open) + '" placeholder="' + e(T.open) + '"></label>' +
      '<label class="c">התאריכים בטקסט (ידני)<input type="text" id="fbCapDates" value="' + e(S.capDates) + '" placeholder="ריק = לפי התאריכים למעלה"></label>' +
      '<label class="c">התאריכים בתמונת הפתיחה<input type="text" id="fbCover" value="' + e(S.cover) + '" placeholder="' + e(coverDates() || 'חמישי–ראשון 03/12–06/12') + '"></label></div></div>' +
      '<div class="box"><h4>2. המוצרים</h4>' +
      // 04/12/2026 (the owner: "type a barcode and get the product and its picture, not write everything"): one code → a card at once
      '<form id="fbQuick" class="row" autocomplete="off" style="align-items:stretch"><input type="text" id="fbBc" inputmode="numeric" enterkeyhint="go" placeholder="הקלידו או סרקו ברקוד ולחצו Enter — המוצר נוסף מיד" style="flex:1 1 220px;font-size:16px;padding:10px 12px">' +
      '<button type="button" class="btn" id="fbAbc" title="חיפוש לפי שם">אבג</button><button type="submit" class="btn primary">➕ הוספה</button></form><div id="fbQRes" class="note" style="margin-top:6px;min-height:1.2em"></div>' +
      '<details style="margin-top:6px"' + (S.lines ? ' open' : '') + '><summary style="cursor:pointer;font-weight:700;font-size:13.5px">📝 או רשימה שלמה בבת אחת</summary>' +
      '<div class="note" style="margin-top:6px">שורה לכל מוצר: ברקוד, 6 הספרות האחרונות, קוד מבצע עם # (למשל #7939377) או שם. מוצר במבצע מקבל את מחיר המבצע. אפשר לרשום מחיר בסוף השורה: <b>כרוב בלדי 3 ק"ג ב 10</b> · <b>טחינה אלהילאל 19.90 ₪</b></div>' +
      '<textarea id="fbLines" rows="8" style="margin-top:8px" placeholder="777004&#10;עגבניה 3 ק&quot;ג ב 10&#10;#7939377&#10;שמן חמניות אסלי">' + e(S.lines) + '</textarea>' +
      '<div class="row" style="margin-top:8px"><button class="btn primary" id="fbGo">🔎 משיכת המוצרים ובניית התמונות</button><button class="btn" id="fbAll">⭐ כל המבצעים הפעילים</button><span class="note" id="fbSt"></span></div></details>' +
      // 01/01/2027 (the owner): pull the promotions by their start and end dates (also future ones, opened in Comax ahead)
      '<div class="row" style="margin-top:8px;align-items:end;background:#f0f7ff;border:1px solid #cfe0f5;border-radius:10px;padding:8px"><b style="align-self:center">📅 מבצעים לפי תאריכים:</b>' +
      '<label class="c">מתחיל ב-<input type="date" id="fbPF" value="' + e(S.pf || '') + '"></label><label class="c">נגמר ב-<input type="date" id="fbPT" value="' + e(S.pt || '') + '"></label>' +
      '<button class="btn primary" id="fbByDate">📅 משיכה</button><div id="fbPairs" class="note" style="flex-basis:100%">טוען את התאריכים שיש עכשיו בקומקס…</div></div></div>' +
      '<div id="fbOut"></div>';
    root.querySelectorAll('[data-th]').forEach((b) => b.addEventListener('click', () => {
      const old = THEMES[S.theme]; S.theme = b.dataset.th;
      if (!S.tag || S.tag === old.tag) S.tag = THEMES[S.theme].tag;
      if (!!old.ar !== !!THEMES[S.theme].ar) { S.title = ''; S.open = ''; S.cover = ''; S.capDates = ''; capDirty = false; }   // another language — the typed texts start over
      relang(); save(); draw();
    }));
    const bind = (id, f, re) => $(id).addEventListener('input', () => { S[f] = $(id).value; save(); if (re) reRenderSoon(re); });
    bind('fbFrom', 'from', 'all'); bind('fbTo', 'to', 'cap');
    // once the dates are changed by hand, the promotions' dates no longer replace them
    ['fbFrom', 'fbTo'].forEach((id) => $(id).addEventListener('input', () => { S.datesSet = true; })); bind('fbTag', 'tag', 'all'); bind('fbTitle', 'title', 'all'); bind('fbCapDates', 'capDates', 'cap'); bind('fbOpen', 'open', 'cap'); bind('fbCover', 'cover', 'cover'); bind('fbLines', 'lines');
    $('fbFrom').addEventListener('change', () => { $('fbCover').placeholder = coverDates(); reRenderSoon('cover'); });
    $('fbTo').addEventListener('change', () => { $('fbCover').placeholder = coverDates(); reRenderSoon('cover'); });
    $('fbGo').addEventListener('click', go);
    $('fbQuick').addEventListener('submit', (ev) => { ev.preventDefault(); quick($('fbBc').value); });
    $('fbAbc').addEventListener('click', () => { const i = $('fbBc'), t = i.inputMode !== 'text'; i.inputMode = t ? 'text' : 'numeric'; $('fbAbc').textContent = t ? '123' : 'אבג'; i.placeholder = t ? 'שם המוצר — למשל שמן חמניות' : 'הקלידו או סרקו ברקוד ולחצו Enter — המוצר נוסף מיד'; i.blur(); setTimeout(() => i.focus(), 50); });
    $('fbAll').addEventListener('click', async () => {
      $('fbSt').textContent = 'טוען מבצעים…';
      try { await data(); } catch (_) { $('fbSt').textContent = 'לא הצלחתי לטעון את המבצעים — בדקו חיבור'; return; }
      const seen = new Set(), L = [];
      D.promos.forEach((o) => { if (o._future) return; const k = o.PromoCode || o._bcs[0]; if (seen.has(k)) return; seen.add(k); L.push(o.PromoCode ? '#' + o.PromoCode : o._bcs[0]); });
      $('fbLines').value = S.lines = L.join('\n'); save();
      $('fbSt').textContent = L.length + ' מבצעים פעילים ברשימה — אפשר למחוק שורות ואז "משיכת המוצרים"';
    });
    // 📅 by dates: an empty field = any date; both → the post's dates become these
    const pairOf = (o) => [fromDmy(o.ValidFrom), fromDmy(o.Valid)];
    const dayDm = (iso) => (iso ? DAYS[new Date(iso + 'T12:00:00').getDay()] + ' ' + dm(iso) : '?');
    async function byDates(f, t) {
      $('fbSt').textContent = 'טוען מבצעים…';
      try { await data(); } catch (_) { $('fbSt').textContent = 'לא הצלחתי לטעון את המבצעים — בדקו חיבור'; return; }
      const seen = new Set(), L = [];
      D.promos.forEach((o) => { const [a, b] = pairOf(o); if ((f && a !== f) || (t && b !== t)) return; const k = o.PromoCode || o._bcs[0]; if (seen.has(k)) return; seen.add(k); L.push(o.PromoCode ? '#' + o.PromoCode : o._bcs[0]); });
      S.pf = f; S.pt = t;
      if (!L.length) { save(); $('fbSt').textContent = ''; pairs(); return say('אין מבצעים בתאריכים האלה — בחרו מהרשימה שמתחת', 'err'); }
      if (L.length > 60) { L.length = 60; say('יש יותר מ-60 מבצעים — נלקחו 60 הראשונים', 'err'); }
      if (f && t) { S.from = f; S.to = t; S.datesSet = true; $('fbFrom').value = f; $('fbTo').value = t; $('fbCover').placeholder = coverDates(); }
      $('fbLines').value = S.lines = L.join('\n'); save(); $('fbLines').closest('details').open = true;
      $('fbSt').textContent = L.length + ' מבצעים ' + (f ? 'מ-' + dm(f) + ' ' : '') + (t ? 'עד ' + dm(t) : '');
      go();
    }
    async function pairs() {
      const box = $('fbPairs'); if (!box) return;
      try { await data(); } catch (_) { box.textContent = 'לא הצלחתי לטעון את המבצעים'; return; }
      const m = new Map(), today = isoToday(), done = new Set();
      D.promos.forEach((o) => { const [a, b] = pairOf(o); if (!a || !b || b < today) return; const k = a + '|' + b, c = (o.PromoCode || o._bcs[0]) + k; if (done.has(c)) return; done.add(c); m.set(k, (m.get(k) || 0) + 1); });
      const list = [...m].sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, 16);   // the latest starts first
      box.innerHTML = list.length ? 'התאריכים שיש עכשיו (לחיצה = משיכה):<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">' + list.map(([k, n]) => { const [a, b] = k.split('|');
        return '<button type="button" class="btn" data-pair="' + k + '" style="padding:4px 8px;font-size:12.5px">' + e(dayDm(a) + ' – ' + dayDm(b)) + ' · ' + n + (a > today ? ' 🕒' : '') + '</button>'; }).join('') + '</div>' : 'אין מבצעים עם תאריכים';
      box.querySelectorAll('[data-pair]').forEach((x) => x.addEventListener('click', () => { const [a, b] = x.dataset.pair.split('|'); $('fbPF').value = a; $('fbPT').value = b; byDates(a, b); }));
    }
    $('fbByDate').addEventListener('click', () => { const f = $('fbPF').value, t = $('fbPT').value; if (!f && !t) return say('בחרו תאריך התחלה, תאריך סיום או שניהם', 'err'); byDates(f, t); });
    pairs();
    bindStudio(); suggestBar();
    if (S.items.length) drawOut();
    if (API) drawAuto();
  }

  /* ---------- 🤖 the automatic posting's settings (api clubFbAutoGet / clubFbAutoSet) ---------- */
  async function drawAuto(saved) {
    const box = $('fbAuto'); if (!box) return;
    const r = saved || await API({ action: 'clubFbAutoGet' });
    if (!$('fbAuto')) return;
    if (!r || !r.ok) { box.innerHTML = '<h4>🤖 פרסום אוטומטי</h4><p class="bad">' + e((r && r.error) || 'שגיאה') + '</p>'; return; }
    const covers = (await loadLib().catch(() => [])).filter((x) => !x.archived);
    if (!$('fbAuto')) return;
    const libSel = (id, v) => '<label class="c">🗂 פתיחה מהתיק<select id="' + id + '"><option value="">הפתיחה של התבנית</option>' +
      covers.map((x) => '<option value="' + e(x.id) + '"' + (x.id === v ? ' selected' : '') + '>' + e(x.name) + (x.box ? '' : ' (בלי סימון תאריכים)') + '</option>').join('') +
      (v && !covers.some((x) => x.id === v) ? '<option value="" selected>⚠ התמונה שנבחרה הועברה לארכיון — הפתיחה של התבנית</option>' : '') + '</select></label>';
    const c = r.cfg, opt = (v) => Object.keys(THEMES).filter((k) => k !== 'studio').map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + THEMES[k].icon + ' ' + e(THEMES[k].name) + '</option>').join('');
    const cov = (id, v) => '<label style="display:flex;gap:4px;align-items:center;font-size:13px;align-self:end;padding-bottom:6px"><input type="checkbox" id="' + id + '"' + (v !== false ? ' checked' : '') + '> תמונת פתיחה</label>';
    const when = (s) => { try { return new Date(s).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
    box.innerHTML = '<h4>🤖 פרסום אוטומטי לדף הפייסבוק</h4>' +
      '<label style="display:flex;gap:8px;align-items:center;font-weight:800;font-size:15px"><input type="checkbox" id="faOn"' + (c.on ? ' checked' : '') + ' style="width:20px;height:20px"> מופעל — המערכת מפרסמת לבד, בלי אישור</label>' +
      '<div class="note" style="margin:4px 0 8px">כל מבצע חדש שנפתח בקומקס מתפרסם פעם אחת. <b>מבצע קצר</b> (עד 7 ימים): פוסט אחד לכל תאריך התחלה, מתוזמן ל-20:00 בערב שלפני (מבצע שמתחיל ביום שני מקבל את תבנית השוק, וכל השאר את תבנית סוף השבוע). <b>מבצע ארוך</b>: אחרי שהתחיל, פוסט אחד ביום עם עד 20 מבצעים. כשמחכים פחות מ-15, מחכים עד שהוותיק שבהם מחכה יומיים. מבצעים שכבר רצים ברגע ההפעלה לא מתפרסמים. מחשב הקופה הראשית צריך להיות דולק, כי הוא בודק כל חצי שעה ומכין את הפוסטים.</div>' +
      '<div class="row"><label class="c">שוק (יום שני)<select id="faMT">' + opt(c.marketTheme) + '</select></label><label class="c">תגית<input type="text" id="faMTag" value="' + e(c.marketTag) + '"></label>' + cov('faMC', c.marketCover) + libSel('faML', c.marketLib) +
      '<label class="c">סוף שבוע (חמישי ואחר)<select id="faWT">' + opt(c.weekendTheme) + '</select></label><label class="c">תגית<input type="text" id="faWTag" value="' + e(c.weekendTag) + '"></label>' + cov('faWC', c.weekendCover) + libSel('faWL', c.weekendLib) + '</div>' +
      '<div class="row" style="margin-top:6px"><label class="c">מבצעים ארוכים<select id="faLT">' + opt(c.longTheme) + '</select></label><label class="c">תגית<input type="text" id="faLTag" value="' + e(c.longTag) + '"></label>' + cov('faLC', c.longCover) + libSel('faLL', c.longLib) +
      '<label class="c">משעה<select id="faLH">' + Array.from({ length: 13 }, (_, i) => i + 8).map((h) => '<option' + (h === c.longHour ? ' selected' : '') + '>' + h + '</option>').join('') + '</select></label>' +
      '<button class="btn primary" id="faSave" style="align-self:end">💾 שמירה</button></div>' +
      (c.on ? '<div style="margin-top:10px"><b>ממתינים:</b> ' + (r.jobs.length ? '<ul style="margin:4px 0;padding-inline-start:18px">' + r.jobs.map((j) => '<li>' + (j.kind === 'short' ? '⏱ קצר · מתחיל ' + e(j.from.slice(8, 10) + '/' + j.from.slice(5, 7)) : '📅 ארוכים') + ' · ' + j.n + ' מבצעים · ' + (j.due ? '<b>עכשיו</b>' : e(j.when)) +
        '<div class="note">' + e(j.names.join(' · ')) + (j.n > j.names.length ? '…' : '') + '</div></li>').join('') + '</ul>' : '<span class="note">אין מבצעים חדשים שמחכים</span>') + '</div>' : '') +
      (r.log.length ? '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">📜 מה פורסם (' + r.log.length + ')</summary><ul style="margin:4px 0;padding-inline-start:18px;font-size:13px">' + r.log.map((l) =>
        '<li>' + e(when(l.at)) + ' · ' + (l.kind === 'on' ? 'הופעל (' + e(l.by || '') + ')' : (l.ok ? '✓ ' : '✗ ') + (l.kind === 'long' ? 'ארוכים' : 'קצר') + (l.n ? ' · ' + l.n + ' מבצעים' : '') + (l.scheduled ? ' · מתוזמן ל-' + e(when(l.scheduled)) : '') +
          (l.url ? ' · <a href="' + e(l.url) + '" target="_blank" rel="noopener">לפוסט</a>' : '') + (l.error ? ' · <span class="bad">' + e(l.error) + '</span>' : '')) + '</li>').join('') + '</ul></details>' : '');
    $('faSave').addEventListener('click', async () => {
      const on = $('faOn').checked;
      if (on && !c.on && !confirm('להפעיל פרסום אוטומטי?\n\nמעכשיו כל מבצע חדש מקומקס יתפרסם לבד בדף הפייסבוק, בלי אישור נוסף.\nמבצעים שכבר רצים עכשיו לא יתפרסמו.')) return;
      $('faSave').disabled = true;
      const x = await API({ action: 'clubFbAutoSet', cfg: { on, marketTheme: $('faMT').value, marketTag: $('faMTag').value, weekendTheme: $('faWT').value, weekendTag: $('faWTag').value, longTheme: $('faLT').value, longTag: $('faLTag').value, longHour: Number($('faLH').value),
        marketCover: $('faMC').checked, weekendCover: $('faWC').checked, longCover: $('faLC').checked,
        marketLib: $('faML').value, weekendLib: $('faWL').value, longLib: $('faLL').value } });
      if (!x || !x.ok) { $('faSave').disabled = false; return say((x && x.error) || 'השמירה נכשלה', 'err'); }
      say(on ? 'הפרסום האוטומטי מופעל ✓' : 'נשמר ✓'); drawAuto();
    });
  }

  /* one code → one card at once (a barcode, its last digits, #promotion code or a name; a price at the end overrides) */
  async function quick(v) {
    v = String(v || '').trim(); if (!v) return;
    const box = $('fbQRes'); box.textContent = '🔎 מחפש ' + v + '…';
    try { await data(); } catch (_) { box.innerHTML = '<span class="bad">לא הצלחתי לטעון את הקטלוג — בדקו חיבור</span>'; return; }
    const pp = parsePrice(v), q = pp && pp.at > 0 && !/^\d+$/.test(v) ? v.slice(0, pp.at).trim() : v, over = pp && q !== v ? pp : null;
    const c = candidates(q);
    if (!c.length) { box.innerHTML = '<span class="bad">לא נמצא מוצר: ' + e(v) + '</span>'; $('fbBc').select(); return; }
    if (c.length > 1) {   // a name or last digits that fit several — the user picks (⭐ = in a promotion now)
      box.innerHTML = 'נמצאו ' + c.length + ' — בחרו:<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">' + c.map((x, k) => { const p = D.prods.get(nb(x.bc));
        return '<button type="button" class="btn" data-pick="' + k + '" style="padding:4px 8px;font-size:12.5px">' + e(p ? p.Name : x.promo ? x.promo.PrintName || x.promo.Name : x.bc) + (D.keys.has(nb(x.bc)) ? ' ⭐' : '') + '</button>'; }).join('') + '</div>';
      box.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => addItem(c[Number(b.dataset.pick)], over, v, c)));
      return;
    }
    addItem(c[0], over, v, c);
  }
  function addItem(cand, over, line, alts) {
    if (S.items.length >= 60) return say('עד 60 מוצרים בפוסט אחד', 'err');
    const it = build(cand, over); it.q = line; it.over = over; it.alts = alts && alts.length ? alts : [cand];
    const fresh = !S.items.length;   // the first card of a new post — an old list (kept from the last time) starts over
    S.items.push(it);
    S.lines = (!fresh && String(S.lines || '').trim() ? String(S.lines).trim() + '\n' : '') + (over || /^#/.test(line) ? line : it.bc); save();
    if ($('fbLines')) $('fbLines').value = S.lines;
    const fr = S.items.map((i) => i.from).filter(Boolean).sort(), to = S.items.map((i) => i.to).filter(Boolean).sort();
    if (fr.length && to.length && !S.datesSet) { S.from = fr[fr.length - 1]; S.to = to[0]; $('fbFrom').value = S.from; $('fbTo').value = S.to; $('fbCover').placeholder = coverDates(); save(); }
    $('fbQRes').innerHTML = '✓ נוסף (' + S.items.length + '): <b>' + e([it.n1, it.n2].filter(Boolean).join(' ')) + '</b> — ' + e(priceText(it) || 'בלי מחיר') + (it.over ? '' : it.future ? ' · 🕒 מבצע עתידי, מתחיל ' + e(dm(it.from)) : it.promo ? ' · מבצע' : ' · מחיר רגיל');
    $('fbBc').value = ''; $('fbBc').focus();
    drawOut();
  }

  async function go() {
    const lines = String(S.lines || '').split(/\n/).map((s) => s.trim()).filter(Boolean);
    if (!lines.length) return say('רשמו לפחות מוצר אחד', 'err');
    if (lines.length > 60) return say('עד 60 מוצרים בפוסט אחד', 'err');
    $('fbSt').textContent = 'טוען את הקטלוג…'; $('fbGo').disabled = true;
    try { await data(); } catch (_) { $('fbSt').textContent = ''; $('fbGo').disabled = false; return say('לא הצלחתי לטעון את הקטלוג — בדקו חיבור', 'err'); }
    const items = [];
    for (const line of lines) {
      const pp = parsePrice(line), q = pp && pp.at > 0 && !/^\d+$/.test(line) ? line.slice(0, pp.at).trim() : line;
      const over = pp && q !== line ? pp : null;
      const c = candidates(q);
      if (!c.length) { items.push({ missing: true, q: line, n1: q, n2: '', bc: '', qty: over ? over.qty || '1' : '1', unit: over ? over.unit || "יח'" : "יח'", price: over ? money(over.price) : '', note: '', src: '', alts: [] }); continue; }
      const it = build(c[0], over); it.q = line; it.over = over; it.alts = c; items.push(it);
    }
    // the dates: from the promotions found, when the user did not change them
    const fr = items.map((i) => i.from).filter(Boolean).sort(), to = items.map((i) => i.to).filter(Boolean).sort();
    if (fr.length && to.length && !S.datesSet) { S.from = fr[fr.length - 1]; S.to = to[0]; $('fbFrom').value = S.from; $('fbTo').value = S.to; save(); }
    S.items = items; capDirty = false;
    if ($('fbCover')) $('fbCover').placeholder = coverDates();
    $('fbGo').disabled = false;
    const miss = items.filter((i) => i.missing).length;
    $('fbSt').textContent = items.length + ' מוצרים' + (miss ? ' · ' + miss + ' לא נמצאו (מסומנים באדום — אפשר להשלים ידנית)' : '');
    drawOut();
  }

  function drawOut() {
    const o = $('fbOut'); if (!o) return;
    o.innerHTML =
      '<div class="box"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h4 style="margin:0">3. התמונות (' + nImg() + ')</h4><button class="btn" id="fbClear" style="padding:4px 10px;font-size:12.5px">🗑 פוסט חדש</button></div><div class="note">לחיצה על שדה מתקנת את הכרטיס מיד. אם אין תמונה או שהיא לא טובה, מעלים תמונה אחרת. מבצע על כמה ברקודים מציג עד 6 תמונות שלהם.</div>' +
      '<label style="display:flex;gap:6px;align-items:center;font-weight:800;margin-top:6px"><input type="checkbox" id="fbCovOn"' + (S.coverOn !== false ? ' checked' : '') + '> עם תמונת פתיחה (כותרת ותאריכים) — בלי סימון, הפוסט הוא רק המוצרים</label>' +
      '<label style="display:flex;gap:6px;align-items:center;font-weight:700;margin-top:4px"><input type="checkbox" id="fbCutAll"' + (S.cutOn !== false ? ' checked' : '') + '> ✂ רקע שקוף בכל התמונות (בלי סימון — התמונה שלמה על כרטיס לבן). אפשר גם לכל מוצר בנפרד — בודקים בתמונה שהמוצר שלם</label>' +
      '<div class="fb-grid" style="margin-top:8px"><div class="fb-it fb-cov"' + (S.coverOn !== false ? '' : ' style="opacity:.35"') + '><canvas id="fbCv"></canvas><div style="font-weight:800;margin-top:6px">' + (S.coverOn !== false ? '⭐ תמונת פתיחה' : '⭐ תמונת פתיחה — לא בפוסט') + '</div>' +
      '<div class="acts">' + (API ? '<button class="btn" id="fbLib">🗂 תיק עיצוב</button>' : '') + (S.coverLib ? '<button class="btn" id="fbLibMark">✏ מקום התאריכים</button><button class="btn" id="fbLibX">✕ בלי תיק</button>' : '') + '<label class="btn" style="cursor:pointer">🖼 תמונת קונספט משלי<input type="file" accept="image/*" id="fbCovImg" hidden></label>' + (S.coverImg ? '<button class="btn" id="fbCovImgX">↺ הציור של התבנית</button>' : '') + '</div>' +
        (S.coverImg ? '<label class="c" style="margin-top:6px;font-size:13px">התאריכים על התמונה שלי<select id="fbCovPos"><option value="mid"' + (!['bl', 'br', 'none'].includes(S.covPos) ? ' selected' : '') + '>שורה אחת מתחת לכותרת (כמו בסופר שוק)</option><option value="bl"' + (S.covPos === 'bl' ? ' selected' : '') + '>בפינה השמאלית למטה (כמו בחג המולד)</option><option value="br"' + (S.covPos === 'br' ? ' selected' : '') + '>בפינה הימנית למטה</option><option value="none"' + (S.covPos === 'none' ? ' selected' : '') + '>בלי לגעת בתאריכים</option></select></label>' +
          '<div class="note" style="margin-top:4px">' + (S.ownNote || 'התמונה שלך נשמרת ומשמשת בכל פוסט. רק התאריכים מתעדכנים לפי "מתאריך / עד תאריך" (או לפי מה שנכתב ב"התאריכים בתמונת הפתיחה").') + '</div>' : '') + '</div>' +
      S.items.map((it, i) => itemHtml(it, i)).join('') + '</div></div>' +
      '<div class="box"><h4>4. הטקסט של הפוסט</h4><label style="display:flex;gap:6px;align-items:center;font-size:13.5px"><input type="checkbox" id="fbList"' + (S.list ? ' checked' : '') + '> להוסיף לטקסט את רשימת המוצרים והמחירים</label>' +
      '<textarea id="fbCap" rows="9" style="margin-top:6px"></textarea><div class="row" style="margin-top:6px"><button class="btn" id="fbCopy">📋 העתקת הטקסט</button><button class="btn" id="fbCapReset">↺ טקסט מחדש</button></div></div>' +
      '<div class="box"><h4>5. פרסום בפייסבוק</h4><div id="fbDirect" style="margin-bottom:10px"></div><div class="bar" id="fbBarW" style="display:none;margin-bottom:8px"><i id="fbBar"></i></div>' +
      '<div class="note" style="margin-bottom:6px">או בלי פרסום ישיר:</div><div class="row"><button class="btn" id="fbZip">⬇ הורדת כל התמונות (ZIP)</button>' +
      (navigator.canShare ? '<button class="btn" id="fbShare">📤 שיתוף מהטלפון</button>' : '') +
      '<span class="note" id="fbProg"></span></div>' +
      '<div class="note" style="margin-top:8px">בהורדה: מעלים את התמונות לפי הסדר (00, 01, 02…) ומדביקים את הטקסט. בשיתוף מהטלפון הטקסט מועתק קודם, כי פייסבוק לא מקבל טקסט משיתוף, ואז מדביקים אותו בפוסט.</div>' +
      (API ? '<div style="margin-top:10px;border-top:1px solid #e5e7eb;padding-top:8px"><b>🖼 דף המבצעים באתר</b> <span class="note">— אותן תמונות גם ב-superstar-plus.co.il/mivtzaim (במקביל לפוסט; התמונות שבדף מוחלפות. ההעלאה הרגילה בלשונית "דף המבצעים" נשארת כמו שהיא)</span>' +
        '<div class="row" style="margin-top:6px"><button class="btn" id="fbMiv">🖼 עדכון דף המבצעים באותן תמונות</button><span class="note" id="fbMivRes"></span></div></div>' : '') + '</div>' +
      (API ? '<div class="box" id="fbSms"></div>' : '');
    S.items.forEach((it, i) => bindItem(it, i));
    $('fbCovOn').addEventListener('change', () => { S.coverOn = $('fbCovOn').checked; save(); drawOut(); });
    $('fbCutAll').addEventListener('change', () => { S.cutOn = $('fbCutAll').checked; S.items.forEach((it) => { delete it.cut; }); save(); drawOut(); });
    $('fbCovImg').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try { const r = await keepOwn(f); S.coverImg = r.du; S.ownNote = r.kept ? '' : 'התמונה בשימוש עכשיו, אבל לא נשמרה בדפדפן (אין מקום). בפעם הבאה יהיה צריך להעלות אותה שוב.'; }
      catch (_) { S.ownNote = 'לא הצלחתי לפתוח את התמונה. נסו קובץ JPG או PNG.'; }
      drawOut();
    });
    if ($('fbCovImgX')) $('fbCovImgX').addEventListener('click', () => { if (!confirm('לחזור לציור של התבנית? התמונה שלך תימחק מהדפדפן הזה.')) return; S.coverImg = ''; S.ownNote = ''; try { localStorage.removeItem('fbCoverOwn'); } catch (_) {} drawOut(); });
    if ($('fbLib')) $('fbLib').addEventListener('click', openLib);
    if ($('fbLibMark')) $('fbLibMark').addEventListener('click', async () => { await loadLib(); const it = libItem(); if (it) markDates(it); });
    if ($('fbLibX')) $('fbLibX').addEventListener('click', () => { S.coverLib = ''; save(); drawOut(); });
    if ($('fbCovPos')) $('fbCovPos').addEventListener('change', () => { S.covPos = $('fbCovPos').value; save(); reRenderSoon('cover'); });
    $('fbList').addEventListener('change', () => { S.list = $('fbList').checked; save(); if (!capDirty) $('fbCap').value = caption(); });
    $('fbCap').value = caption();
    $('fbCap').addEventListener('input', () => { capDirty = true; });
    $('fbCapReset').addEventListener('click', () => { capDirty = false; $('fbCap').value = caption(); });
    $('fbCopy').addEventListener('click', copyCap);
    $('fbZip').addEventListener('click', zip);
    $('fbClear').addEventListener('click', () => { if (!confirm('לנקות את כל המוצרים ולהתחיל פוסט חדש?')) return; S.items = []; S.lines = ''; S.datesSet = false; capDirty = false; save(); draw(); });
    if ($('fbShare')) $('fbShare').addEventListener('click', share);
    if ($('fbMiv')) $('fbMiv').addEventListener('click', publishMiv);
    if ($('fbSms')) drawSms();
    paintFb(); if (API && !fbInfo) loadFbInfo();
    renderAll();
  }

  /* ---------- straight onto the page: the recruitment's approved Facebook connection (api/club-fb.ts) ---------- */
  let fbInfo = null, fbBusy = false;
  const nImg = () => S.items.length + (S.coverOn !== false ? 1 : 0);
  async function loadFbInfo() { const r = await API({ action: 'clubFbInfo' }); fbInfo = r && r.ok ? r : { connected: false, err: (r && r.error) || 'שגיאה' }; paintFb(); }
  function paintFb() {
    const b = $('fbDirect'); if (!b) return;
    if (!API) { b.innerHTML = ''; return; }
    if (!fbInfo) { b.innerHTML = '<span class="note">בודק את החיבור לדף הפייסבוק…</span>'; return; }
    if (!fbInfo.connected) { b.innerHTML = '<div class="warn">דף הפייסבוק לא מחובר' + (fbInfo.err ? ' (' + e(fbInfo.err) + ')' : '') + '. החיבור הוא אותו חיבור של פרסום המשרות: במערכת הניהול ← ערוצי פרסום ← התחברות עם פייסבוק. עד אז אפשר להוריד ולפרסם ידנית.</div>'; return; }
    if (!fbInfo.consent) { b.innerHTML = '<div class="warn">צריך לאשר קודם את הרשאת הפרסום במערכת הניהול (ערוצי פרסום).</div>'; return; }
    // 02/01/2027 (the owner): now or scheduled — the default time is 20:00 on the evening before the deals start
    if (!S.pubAt || new Date(S.pubAt).getTime() < Date.now() + 11 * 60e3) S.pubAt = defPubAt();
    b.innerHTML = '<div class="row" style="align-items:center;gap:12px"><label style="display:flex;gap:4px;align-items:center;font-weight:700"><input type="radio" name="fbWhen" value="now"' + (S.pubMode !== 'at' ? ' checked' : '') + '> עכשיו</label>' +
      '<label style="display:flex;gap:4px;align-items:center;font-weight:700"><input type="radio" name="fbWhen" value="at"' + (S.pubMode === 'at' ? ' checked' : '') + '> 🕒 לתזמן ל-</label>' +
      '<input type="datetime-local" id="fbPubAt" value="' + e(S.pubAt) + '"' + (S.pubMode === 'at' ? '' : ' disabled') + '></div>' +
      '<div class="row" style="margin-top:6px"><button class="btn primary" id="fbPub" style="font-size:16px;padding:10px 18px"' + (fbBusy ? ' disabled' : '') + '></button>' +
      '<span class="note">דרך החיבור המאושר של מערכת הגיוס · ' + nImg() + ' תמונות + הטקסט שבתיבה</span></div><div id="fbPubRes" class="note" style="margin-top:6px"></div>';
    const lbl = () => { $('fbPub').textContent = S.pubMode === 'at' ? '🕒 תזמון בדף "' + fbInfo.page + '" ל-' + whenTxt(S.pubAt) : '📘 פרסום עכשיו בדף "' + fbInfo.page + '"'; };
    b.querySelectorAll('[name=fbWhen]').forEach((r) => r.addEventListener('change', () => { S.pubMode = r.value; $('fbPubAt').disabled = r.value !== 'at'; lbl(); }));
    $('fbPubAt').addEventListener('input', () => { S.pubAt = $('fbPubAt').value; lbl(); });
    lbl();
    $('fbPub').addEventListener('click', publishFb);
  }
  const pad2 = (n) => String(n).padStart(2, '0');
  const localDT = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  function defPubAt() {   // 20:00 on the evening before the deals start; if that passed — in an hour, on the round hour
    if (S.from) { const d = new Date(S.from + 'T20:00:00'); d.setDate(d.getDate() - 1); if (d.getTime() > Date.now() + 15 * 60e3) return localDT(d); }
    const d = new Date(Date.now() + 90 * 60e3); d.setMinutes(0, 0, 0); return localDT(d);
  }
  const whenTxt = (v) => { const d = new Date(v); return isNaN(d) ? '?' : DAYS[d.getDay()] + ' ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  async function publishFb() {
    if (fbBusy) return;
    const n = nImg(), max = fbInfo.max || 40;
    if (!S.items.length) return say('אין מוצרים בפוסט', 'err');
    if (n > max) return say('עד ' + max + ' תמונות בפוסט אחד — הסירו ' + (n - max) + ' מוצרים', 'err');
    if (S.items.some((i) => !money(i.price))) return say('יש מוצר בלי מחיר — השלימו או הסירו אותו', 'err');
    const text = $('fbCap').value.trim(); if (!text) return say('הטקסט ריק', 'err');
    const fut = S.items.filter((i) => i.future && !i.over);
    if (fut.length && !confirm('שימו לב: ' + fut.length + ' מוצרים בפוסט הם מבצע עתידי שעוד לא פעיל בקופה (מתחיל ' + dm(fut[0].from) + ').\nלקוח שיגיע לפני כן לא יקבל את המחיר. להמשיך?')) return;
    const sched = S.pubMode === 'at', atMs = sched ? new Date(S.pubAt).getTime() : 0;
    if (sched && (isNaN(atMs) || atMs < Date.now() + 10 * 60e3 || atMs > Date.now() + 30 * 864e5)) return say('אפשר לתזמן רק בין 10 דקות ל-30 יום קדימה', 'err');
    if (!confirm(sched ? 'לתזמן פוסט בדף הפייסבוק "' + fbInfo.page + '" ל-' + whenTxt(S.pubAt) + '?\n\n' + n + ' תמונות והטקסט שבתיבה.\nפייסבוק יפרסם אותו לבד בשעה הזו. אפשר לשנות או לבטל אותו ב-Meta Business Suite ← תוכן ← מתוזמנים.'
      : 'לפרסם עכשיו בדף הפייסבוק "' + fbInfo.page + '"?\n\n' + n + ' תמונות והטקסט שבתיבה.\nהפוסט יופיע מיד לכל העוקבים.')) return;
    fbBusy = true; $('fbPub').disabled = true; $('fbBarW').style.display = ''; const res = $('fbPubRes'), bar = $('fbBar');
    try {
      res.textContent = 'מכין את התמונות…'; await renderAll();
      const cvs = [...(S.coverOn !== false ? [$('fbCv')] : []), ...S.items.map((i) => i._cv)], ids = [];
      for (let i = 0; i < cvs.length; i++) {
        res.textContent = 'מעלה תמונה ' + (i + 1) + ' מתוך ' + cvs.length + '…'; bar.style.width = Math.round(i * 90 / cvs.length) + '%';
        const r = await API({ action: 'clubFbPhoto', data: cvs[i].toDataURL('image/jpeg', 0.9).split(',')[1] });
        if (!r || !r.ok) throw new Error('תמונה ' + (i + 1) + ': ' + ((r && r.error) || 'שגיאה'));
        ids.push(r.id);
      }
      res.textContent = 'מפרסם את הפוסט…';
      const r = await API({ action: 'clubFbPublish', ids, text, confirm: true, at: sched ? Math.floor(atMs / 1000) : 0 });
      if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
      bar.style.width = '100%';
      if (r.scheduled) { res.innerHTML = '<b class="ok">🕒 תוזמן בדף ' + e(r.page) + ' ל-' + e(whenTxt(S.pubAt)) + '</b> — פייסבוק יפרסם לבד. לשינוי או ביטול: Meta Business Suite ← תוכן ← מתוזמנים.'; say('הפוסט תוזמן ✓'); }
      else { res.innerHTML = '<b class="ok">✓ פורסם בדף ' + e(r.page) + '</b> — <a href="' + e(r.url) + '" target="_blank" rel="noopener">לצפייה בפוסט</a>'; say('הפוסט פורסם ✓'); }
      learn('publish');
    } catch (x) { res.innerHTML = '<span class="bad">הפרסום נכשל: ' + e(x.message) + '</span>'; }
    fbBusy = false; if ($('fbPub')) $('fbPub').disabled = false;
  }
  /* ---------- 🖼 the deals page on the site — the same images, alongside the post (api clubMivBlob / clubMivPublish) ---------- */
  async function publishMiv() {
    const res = $('fbMivRes'); if (!S.items.length) return say('אין מוצרים', 'err');
    if (!confirm('לעדכן את דף המבצעים באתר (superstar-plus.co.il/mivtzaim) ב-' + nImg() + ' התמונות של הפוסט?\n\nהתמונות שבדף עכשיו יוחלפו.')) return;
    $('fbMiv').disabled = true;
    try {
      res.textContent = 'מכין…'; await renderAll();
      const cvs = [...(S.coverOn !== false ? [$('fbCv')] : []), ...S.items.map((i) => i._cv)], shas = [];
      for (let i = 0; i < cvs.length; i++) {
        res.textContent = 'מעלה ' + (i + 1) + '/' + cvs.length + '…';
        const x = await API({ action: 'clubMivBlob', data: cvs[i].toDataURL('image/jpeg', 0.85).split(',')[1] });
        if (!x || !x.ok) throw new Error((x && x.error) || 'שגיאה'); shas.push(x.sha);
      }
      res.textContent = 'מפרסם…';
      const x = await API({ action: 'clubMivPublish', shas }); if (!x || !x.ok) throw new Error((x && x.error) || 'שגיאה');
      res.innerHTML = '<b class="ok">✓ הדף עודכן (' + x.images + ' תמונות) — יופיע בתוך כדקה:</b> <a href="https://www.superstar-plus.co.il/mivtzaim" target="_blank" rel="noopener">לצפייה</a>';
      say('דף המבצעים עודכן ✓'); learn('miv');
    } catch (err) { res.innerHTML = '<span class="bad">' + e(err.message) + '</span>'; }
    $('fbMiv').disabled = false;
  }

  /* ---------- 📱 SMS to the club's UP Send groups — two messages, Hebrew and Arabic (api club-groupsms.ts) ---------- */
  const MIV = 'https://www.superstar-plus.co.il/mivtzaim';
  const SMS_OPEN = { shuk: ['סופר שוק בסופר סטאר!', 'سوبر شوك في سوبر ستار!'], weekly: ['מבצעי סוף השבוע בסופר סטאר!', 'عروض نهاية الأسبوع في سوبر ستار!'] };
  const SM = { he: '', ar: '', dirty: { he: false, ar: false }, link: MIV, at: '', info: null };
  const segs = (t) => (t.length <= 70 ? 1 : Math.ceil(t.length / 67));
  const smsFull = (lang, text) => text.trim() + (SM.link.trim() ? '\n' + SM.link.trim().replace(/^https?:\/\/(www\.)?/, '') : '') + '\n' + (lang === 'ar' ? 'للإزالة أرسلوا: הסר' : 'להסרה השיבו: הסר');
  function smsDraft(lang) {
    const ar = lang === 'ar', T = THEMES[S.theme] || THEMES.weekly, o = SMS_OPEN[S.theme];
    let open = o ? o[ar ? 1 : 0] : (ar === !!T.ar ? String(S.open || T.open) : (ar ? 'عروض في سوبر ستار!' : 'מבצעים בסופר סטאר!'));
    if (S.title && ar === !!T.ar) open = S.title + (ar ? ' في سوبر ستار!' : ' בסופר סטאר!');
    const dd = (iso) => (ar ? DAYS_AR : DAYS)[new Date(iso + 'T12:00:00').getDay()] + ' ' + dm(iso);   // words between the dates — a dash flips them in a right-to-left SMS
    const days = S.from && S.to ? ' ' + dd(S.from) + (S.to !== S.from ? (ar ? ' حتى ' : ' עד ') + dd(S.to) : '') : '';
    const names = S.items.filter((it) => it.star).map((it) => {
      const L = (it.L && it.L[lang]) || (it.lang === lang ? it : null) || it;
      return [L.n1, L.n2].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() + ' ' + priceText(it, lang);
    });
    // 06/12/2026 (the owner): every product on its own line, not one run separated by commas
    return open + days + (names.length ? ':\n' + names.join('\n') + '\n' + (ar ? 'والمزيد!' : 'ועוד!') : '');
  }
  function smsRefresh() {
    if (!$('fbSms')) return;
    ['he', 'ar'].forEach((l) => { if (!SM.dirty[l]) { SM[l] = smsDraft(l); const t = $('smT_' + l); if (t) t.value = SM[l]; } smsPrev(l); });
  }
  function smsPrev(l) {
    const p = $('smP_' + l); if (!p) return;
    const full = smsFull(l, SM[l] || '…'), n = segs(full);
    p.textContent = full; $('smN_' + l).textContent = full.length + ' תווים · ' + n + (n === 1 ? ' מקטע' : ' מקטעים') + ' לכל נמען' + (n > 3 ? ' — ארוך: כדאי לקצר (פחות מוצרים)' : '');
  }
  async function drawSms(fresh) {
    const box = $('fbSms'); if (!box) return;
    if (!SM.info || fresh) { box.innerHTML = '<h4>6. 📱 הודעת SMS לחברי המועדון</h4><p class="note">טוען…</p>'; SM.info = await API({ action: 'clubGroupSms' }); if (!$('fbSms')) return; }
    const r = SM.info;
    if (!r || !r.ok) { box.innerHTML = '<h4>6. 📱 הודעת SMS לחברי המועדון</h4><p class="bad">' + e((r && r.error) || 'שגיאה') + '</p>'; return; }
    if (!SM.at && S.from > isoToday()) SM.at = (() => { const d = new Date(S.from + 'T12:00:00'); d.setDate(d.getDate() - 1); return isoOf(d) + 'T20:00'; })();
    const G = r.groups, gl = (l) => G.length ? G.map((g) => '<label style="display:inline-flex;gap:4px;align-items:center;margin-inline-end:10px"><input type="checkbox" data-g="' + l + '" value="' + g.n + '"' + (g.lang === l ? ' checked' : '') + '> ' + e(g.name || 'קבוצה') + ' <span class="note">(' + g.n + ')</span></label>').join('') : '<span class="bad">עוד אין קבוצות — הוסיפו למטה</span>';
    const msg = (l, t) => '<div class="c" style="flex:1 1 320px;min-width:0"><b>' + t + '</b><textarea id="smT_' + l + '" rows="8" maxlength="600"' + (l === 'ar' ? ' dir="rtl" lang="ar"' : '') + ' style="margin-top:4px"></textarea>' +
      '<div class="note">נשלח לקבוצות: ' + gl(l) + '</div><pre id="smP_' + l + '" dir="rtl" style="white-space:pre-wrap;background:#f1f5f9;border-radius:8px;padding:6px 8px;font:inherit;font-size:12.5px;margin:4px 0"></pre><div class="note" id="smN_' + l + '"></div></div>';
    box.innerHTML = '<h4>6. 📱 הודעת SMS לחברי המועדון — עברית וערבית</h4>' +
      (r.ready ? '' : '<div class="warn">שליחת SMS עוד לא מופעלת בשרת.</div>') +
      '<div class="note">מסמנים בכרטיסים <b>☆ ל-SMS</b> את המוצרים המובילים, וההודעה נכתבת לבד בשתי השפות. אפשר לערוך. המערכת מוסיפה בסוף "להסרה השיבו: הסר". ספק ה-SMS (UP Send) לא שולח למי שביקש הסרה. השולח: <b dir="ltr">' + e(r.sender || '—') + '</b>.</div>' +
      '<div class="row" style="margin-top:6px"><label class="c" style="flex:2 1 260px">קישור בהודעה<input type="text" id="smLink" dir="ltr" value="' + e(SM.link) + '" placeholder="ריק = בלי קישור"></label><button class="btn" id="smRe" style="align-self:end">↺ ניסוח מחדש</button></div>' +
      '<div class="row" style="margin-top:6px;align-items:flex-start">' + msg('he', 'עברית') + msg('ar', 'ערבית') + '</div>' +
      '<div class="row" style="margin-top:6px"><label class="c" style="flex:0 1 230px">מתי (ריק = עכשיו)<input type="datetime-local" id="smAt" value="' + e(SM.at) + '"></label>' +
      '<button class="btn primary" id="smGo" style="align-self:end"' + (r.ready ? '' : ' disabled') + '>📱 שליחה / תזמון</button>' +
      '<label class="c" style="flex:0 1 170px">בדיקה לטלפון<input type="tel" id="smPh" dir="ltr" placeholder="05X-XXXXXXX"></label><button class="btn" id="smTest" style="align-self:end"' + (r.ready ? '' : ' disabled') + '>🧪 בדיקה (שתי ההודעות)</button></div>' +
      (r.jobs.length ? '<div style="margin-top:8px"><b>הודעות אחרונות</b><ul style="margin:4px 0;padding-inline-start:18px;font-size:13px">' + r.jobs.map((j) => '<li>' + (j.lang === 'ar' ? 'ערבית' : 'עברית') + ' · ' + e(j.name) + ' · קבוצות ' + e(j.groups.join(', ')) + ' · ' +
        ({ scheduled: '⏰ מתוזמנת ל-' + e(whenIL(j.at)), sending: '⏳ נשלחת', sent: '✓ נשלחה ' + e(whenIL(j.sentAt)) + (j.count ? ' ל-' + j.count + ' נמענים' : ''), failed: '<span class="bad">✗ ' + e(j.error || 'נכשלה') + '</span>', cancelled: 'בוטלה' }[j.state] || j.state) +
        (j.state === 'scheduled' ? ' <button class="btn" data-smx="' + e(j.id) + '" style="padding:1px 8px;font-size:12px">ביטול</button>' : '') + '</li>').join('') + '</ul></div>' : '') +
      '<details style="margin-top:8px"' + (G.length ? '' : ' open') + '><summary style="cursor:pointer;font-weight:700">⚙️ הקבוצות (מאתר UP Send)</summary><div class="note" style="margin:4px 0">את הקבוצות מגדירים באתר של UP Send, ושם רואים את המספר של כל קבוצה. כאן רושמים את המספר, שם לזיהוי והשפה שלה. קבוצה עם שפה מסומנת לבד בהודעה של אותה שפה.</div>' +
        '<div id="smGs">' + G.map(grow).join('') + '</div><div class="row" style="margin-top:4px"><button class="btn" id="smFetch">↻ משיכה מ-UP Send</button><button class="btn" id="smAdd">➕ קבוצה</button><span class="note" id="smFRes"></span><button class="btn primary" id="smGSave">💾 שמירת הקבוצות</button></div></details>';
    ['he', 'ar'].forEach((l) => { $('smT_' + l).value = SM[l]; $('smT_' + l).addEventListener('input', () => { SM[l] = $('smT_' + l).value; SM.dirty[l] = true; smsPrev(l); }); });
    $('smLink').addEventListener('input', () => { SM.link = $('smLink').value; smsPrev('he'); smsPrev('ar'); });
    $('smAt').addEventListener('input', () => { SM.at = $('smAt').value; });
    $('smRe').addEventListener('click', () => { SM.dirty = { he: false, ar: false }; smsRefresh(); });
    smsRefresh();
    $('smFetch').addEventListener('click', async () => {   // the groups from UP Send, when its interface gives them — merged, a language already set kept
      $('smFRes').textContent = 'מושך…';
      const x = await API({ action: 'clubGroupSmsFetch' });
      if (!x || !x.ok) { $('smFRes').innerHTML = '<span class="bad">' + e((x && x.error) || 'שגיאה') + '</span>'; return; }
      const rows = [...$('smGs').querySelectorAll('.smg')], have = new Map(rows.map((row) => [Number(row.querySelector('[data-gn]').value), row]));
      x.groups.forEach((g) => { const row = have.get(g.n); if (row) { if (!row.querySelector('[data-gname]').value) row.querySelector('[data-gname]').value = g.name; } else $('smGs').insertAdjacentHTML('beforeend', grow({ n: g.n, name: g.name, lang: /ערבית|arab|عرب/i.test(g.name) ? 'ar' : /עברית|hebrew/i.test(g.name) ? 'he' : '' })); });
      $('smFRes').textContent = x.groups.length + ' קבוצות מ-UP Send — בדקו את השפה של כל אחת ולחצו שמירה';
    });
    $('smAdd').addEventListener('click', () => $('smGs').insertAdjacentHTML('beforeend', grow({ n: '', name: '', lang: 'he' })));
    $('smGSave').addEventListener('click', async () => {
      const groups = [...$('smGs').querySelectorAll('.smg')].map((row) => ({ n: row.querySelector('[data-gn]').value, name: row.querySelector('[data-gname]').value, lang: row.querySelector('[data-glang]').value })).filter((g) => String(g.n).trim());
      const x = await API({ action: 'clubGroupSmsGroups', groups }); if (!x || !x.ok) return say((x && x.error) || 'שגיאה', 'err');
      say('הקבוצות נשמרו ✓'); drawSms(true);
    });
    box.querySelectorAll('[data-smx]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('לבטל את ההודעה המתוזמנת?')) return;
      const x = await API({ action: 'clubGroupSmsCancel', id: b.dataset.smx }); say(x && x.ok ? 'בוטלה' : (x && x.error) || 'שגיאה', x && x.ok ? '' : 'err'); drawSms(true);
    }));
    $('smTest').addEventListener('click', async () => {
      const ph = $('smPh').value.trim(); if (!ph) return say('רשמו טלפון לבדיקה', 'err');
      for (const l of ['he', 'ar']) { if (!SM[l].trim()) continue; const x = await API({ action: 'clubGroupSmsTest', lang: l, text: SM[l], link: SM.link.trim(), phone: ph }); if (!x || !x.ok) return say((x && x.error) || 'שגיאה', 'err'); }
      say('נשלחו הודעות בדיקה ✓');
    });
    $('smGo').addEventListener('click', async () => {
      const pick = (l) => [...box.querySelectorAll('[data-g="' + l + '"]:checked')].map((c) => Number(c.value));
      const jobs = ['he', 'ar'].map((l) => ({ l, groups: pick(l), text: SM[l].trim() })).filter((j) => j.groups.length && j.text);
      if (!jobs.length) return say('אין מה לשלוח — בחרו קבוצות להודעה', 'err');
      const at = $('smAt').value, gname = (n) => ((G.find((g) => g.n === n) || {}).name || n);
      if (!confirm((at ? 'לתזמן ל-' + whenIL(at) : 'לשלוח עכשיו') + ':\n\n' + jobs.map((j) => (j.l === 'ar' ? 'ערבית' : 'עברית') + ' → ' + j.groups.map(gname).join(', ')).join('\n') + '\n\nההודעה תגיע לכל חברי הקבוצות שנבחרו.')) return;
      $('smGo').disabled = true;
      const name = (THEMES[S.theme] || {}).name + ' ' + (S.from ? dm(S.from) : '');
      for (const j of jobs) {
        const x = await API({ action: 'clubGroupSmsCreate', lang: j.l, text: j.text, link: SM.link.trim(), groups: j.groups, at: at || undefined, name, confirm: true });
        if (!x || !x.ok) { say((j.l === 'ar' ? 'ערבית: ' : 'עברית: ') + ((x && x.error) || 'שגיאה'), 'err'); break; }
      }
      say(at ? 'תוזמן ✓' : 'נשלח ✓'); drawSms(true);
    });
  }
  const grow = (g) => '<div class="row smg" style="margin:3px 0"><label class="c" style="flex:0 1 110px">מספר<input type="number" data-gn value="' + e(g.n) + '"></label><label class="c" style="flex:1 1 160px">שם<input type="text" data-gname maxlength="40" value="' + e(g.name) + '"></label>' +
    '<label class="c" style="flex:0 1 110px">שפה<select data-glang><option value="he"' + (g.lang === 'he' ? ' selected' : '') + '>עברית</option><option value="ar"' + (g.lang === 'ar' ? ' selected' : '') + '>ערבית</option><option value=""' + (!g.lang ? ' selected' : '') + '>שתיהן</option></select></label>' +
    '<button class="btn" type="button" onclick="this.parentNode.remove()" style="align-self:end">🗑</button></div>';
  const isoOf = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const whenIL = (s) => { if (!s) return ''; const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? null : new Date(s); if (!d) return s.slice(8, 10) + '/' + s.slice(5, 7) + ' ' + s.slice(11, 16); try { return d.toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return s; } };

  function itemHtml(it, i) {
    const tag = it.missing ? '<span class="fb-tag x">לא נמצא: ' + e(it.q) + '</span>' : it.over ? '<span class="fb-tag p">מחיר מהרשימה</span>' : it.future ? '<span class="fb-tag p">🕒 מבצע עתידי · מתחיל ' + e(dm(it.from)) + '</span>' : it.promo ? '<span class="fb-tag p">מבצע</span>' : '<span class="fb-tag r">מחיר רגיל</span>';
    return '<div class="fb-it" data-i="' + i + '"><canvas></canvas><div style="display:flex;justify-content:space-between;gap:4px;margin-top:6px;align-items:center"><b>' + String(i + 1).padStart(2, '0') + '</b>' + tag + '</div>' +
      (it.bc ? '<div class="bc">' + e(it.bc) + '</div>' : '') +
      (it.alts && it.alts.length > 1 ? '<select data-alt style="width:100%;margin-top:4px">' + it.alts.map((c, k) => { const p = D.prods.get(nb(c.bc)); return '<option value="' + k + '"' + (nb(c.bc) === nb(it.bc) ? ' selected' : '') + '>' + e((p ? p.Name : c.promo ? c.promo.PrintName || c.promo.Name : c.bc) + (D.keys.has(nb(c.bc)) ? ' ⭐' : '')) + '</option>'; }).join('') + '</select>' : '') +
      '<div class="g2"><input data-f="n1" value="' + e(it.n1) + '" placeholder="שם"><input data-f="n2" value="' + e(it.n2) + '" placeholder="שורה שנייה (גודל)"></div>' +
      '<div class="g3"><input data-f="qty" inputmode="decimal" value="' + e(it.qty) + '" placeholder="כמות"><input data-f="unit" list="fbUnits" value="' + e(it.unit) + '" placeholder="יחידה"><input data-f="price" inputmode="decimal" value="' + e(it.price) + '" placeholder="מחיר ₪"></div>' +
      '<input data-f="note" value="' + e(it.note) + '" placeholder="הערה קטנה (מוגבל ל-…)" style="width:100%;margin-top:4px">' +
      '<div class="acts"><label class="btn" style="cursor:pointer">🖼 תמונה אחרת<input type="file" accept="image/*" data-img hidden></label>' +
      '<a class="btn" target="_blank" rel="noopener" style="text-decoration:none" href="https://www.google.com/search?tbm=isch&q=' + encodeURIComponent([it.n1, it.n2].join(' ').trim()) + '">🔎 חיפוש</a>' +
      '<button class="btn" data-star title="מוצר מוביל — נכנס להודעת ה-SMS"' + (it.star ? ' style="background:#fef3c7;border-color:#f59e0b"' : '') + '>' + (it.star ? '⭐ ב-SMS' : '☆ ל-SMS') + '</button>' +
      '<button class="btn" data-cut title="הסרת הרקע הלבן — בודקים בתמונה שהמוצר נשאר שלם">' + (cutOf(it) ? '✂ רקע הוסר ↺' : '✂ הסרת רקע') + '</button>' +
      '<button class="btn" data-mv="-1" title="למעלה">▲</button><button class="btn" data-mv="1" title="למטה">▼</button><button class="btn" data-del title="הסרה">🗑</button></div>' +
      (i ? '' : '<datalist id="fbUnits">' + UNITS.map((u) => '<option value="' + e(u) + '">').join('') + '</datalist>') + '</div>';
  }
  function bindItem(it, i) {
    const box = root.querySelector('.fb-it[data-i="' + i + '"]'); if (!box) return;
    it._cv = box.querySelector('canvas');
    box.querySelectorAll('[data-f]').forEach((el) => el.addEventListener('input', () => { it[el.dataset.f] = el.value; it.missing = false; reRenderSoon(it); }));
    const alt = box.querySelector('[data-alt]');
    if (alt) alt.addEventListener('change', () => { const n = build(it.alts[Number(alt.value)], it.over); n.q = it.q; n.over = it.over; n.alts = it.alts; S.items[i] = n; drawOut(); });
    box.querySelector('[data-img]').addEventListener('change', (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) replacePhoto(it, f); });
    box.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => { const j = i + Number(b.dataset.mv); if (j < 0 || j >= S.items.length) return; [S.items[i], S.items[j]] = [S.items[j], S.items[i]]; drawOut(); }));
    box.querySelector('[data-del]').addEventListener('click', () => { S.items.splice(i, 1); drawOut(); });
    box.querySelector('[data-star]').addEventListener('click', (ev) => {
      it.star = !it.star; const b = ev.target; b.textContent = it.star ? '⭐ ב-SMS' : '☆ ל-SMS'; b.style.background = it.star ? '#fef3c7' : ''; b.style.borderColor = it.star ? '#f59e0b' : '';
      smsRefresh();
    });
    box.querySelector('[data-cut]').addEventListener('click', (ev) => { it.cut = !cutOf(it); ev.target.textContent = it.cut ? '✂ רקע הוסר ↺' : '✂ הסרת רקע'; renderOne(it); });
  }
  /* ---------- 31/12/2026 (the owner): a photo replaced by hand — transparent, checked on the screen, and kept ONCE in the
     general photo store (api catalogImageReplace → products/<barcode>.webp: the site, the catalog, the signs, the next
     posts; never "חדש על המדף"; the store PC copies it into the Dropbox catalog folder instead of the original) ---------- */
  const CHECK = 'background:repeating-conic-gradient(#e5e7eb 0% 25%,#fff 0% 50%) 50%/22px 22px';
  /** the cut photo → a trimmed square-ish transparent image (at most 800px), WebP (PNG where the browser cannot) */
  async function exportCut(res) {
    const [x, y, w, h] = res.box, k = Math.min(1, 800 / Math.max(w, h)), m = Math.round(Math.max(w, h) * 0.04);
    const c = document.createElement('canvas'); c.width = Math.round((w + m * 2) * k); c.height = Math.round((h + m * 2) * k);
    const g = c.getContext('2d'); if (!res.cut) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(res.cv, x, y, w, h, Math.round(m * k), Math.round(m * k), Math.round(w * k), Math.round(h * k));
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.9));
    const b = blob && blob.type === 'image/webp' ? blob : await new Promise((r) => c.toBlob(r, 'image/png'));
    const b64 = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(b); });
    return { b64, url: URL.createObjectURL(b), width: c.width };
  }
  function replacePhoto(it, file) {
    const raw = URL.createObjectURL(file); let cut = true, res = null;
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px';
    ov.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:720px;width:100%;max-height:94vh;overflow:auto;padding:16px;direction:rtl">' +
      '<h4 style="margin:0 0 6px">🖼 החלפת תמונה — ' + e(it.n1 || it.bc || '') + (it.bc ? ' <span style="color:#64748b;font-weight:400">' + e(it.bc) + '</span>' : '') + '</h4>' +
      '<div class="note">בודקים שהמוצר שלם ושהרקע נעלם — משמאל על משבצות (שקוף), מימין על הכחול של הפוסט.</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0"><div style="' + CHECK + ';border-radius:10px;aspect-ratio:1;display:flex;align-items:center;justify-content:center"><img data-pv style="max-width:92%;max-height:92%"></div>' +
      '<div style="background:#0A6CF0;border-radius:10px;aspect-ratio:1;display:flex;align-items:center;justify-content:center"><img data-pv style="max-width:92%;max-height:92%;filter:drop-shadow(0 10px 14px rgba(0,0,0,.35))"></div></div>' +
      '<label style="display:flex;gap:6px;align-items:center;font-weight:700"><input type="checkbox" data-cutchk checked> ✂ להסיר את הרקע (בתמונה שכבר שקופה — רק מנקה שוליים לבנים)</label>' +
      '<div class="note" data-st style="margin-top:6px"></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      (it.bc && API ? '<button class="btn primary" data-save>💾 שמירה במאגר התמונות (אתר, קטלוג, שילוט ופוסטים)</button>' : '') +
      '<button class="btn" data-once>רק לפוסט הזה</button><button class="btn" data-x>ביטול</button></div>' +
      (it.bc && API ? '<div class="note" style="margin-top:8px">השמירה מחליפה את התמונה של הברקוד הזה בכל המערכת — פעם אחת. המוצר <b>לא</b> יופיע ב"חדש על המדף". התמונה המקורית לא נמחקת: המחשב בחנות מעביר אותה לתיקייה _לפני_החלפה בלילה.</div>' : '') + '</div>';
    document.body.appendChild(ov);
    const st = (t) => { ov.querySelector('[data-st]').innerHTML = t; };
    const show = async () => {
      st('מכין…');
      try { const img = await new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = raw; }); res = cutout(img, cut); }
      catch (_) { st('<span class="bad">לא תמונה</span>'); return; }
      const x = await exportCut(res); ov.querySelectorAll('[data-pv]').forEach((im) => { im.src = x.url; }); res.x = x;
      st(cut && !res.cut ? '⚠ לא הצלחתי להפריד את הרקע בתמונה הזו — היא תופיע על כרטיס לבן. עדיף תמונה על רקע לבן אחיד או PNG שקוף.' : '');
    };
    const close = () => { ov.remove(); URL.revokeObjectURL(raw); };
    ov.querySelector('[data-cutchk]').addEventListener('change', (ev) => { cut = ev.target.checked; show(); });
    ov.querySelector('[data-x]').addEventListener('click', close);
    const useLocal = (src) => { it.src = src; it.custom = true; it.cut = false; renderOne(it); reRenderSoon('cover'); };
    ov.querySelector('[data-once]').addEventListener('click', () => { if (!res) return; useLocal(res.x.url); close(); });
    const sv = ov.querySelector('[data-save]');
    if (sv) sv.addEventListener('click', async () => {
      if (!res) return; sv.disabled = true; st('שומר במאגר…');
      try {
        const r = await API({ action: 'catalogImageReplace', barcode: it.bc, data: res.x.b64, width: res.x.width, name: [it.n1, it.n2].join(' ').trim() });
        if (!r || !r.ok) throw new Error((r && r.error) || 'שגיאה');
        const url = IMG_SB + encodeURIComponent(r.barcode) + '.webp?v=' + Date.now();
        [...imgP.keys()].forEach((k) => { if (k.includes('/' + r.barcode + '.webp')) imgP.delete(k); });
        [...cutP.keys()].forEach((k) => { if (k.includes('/' + r.barcode + '.webp')) cutP.delete(k); });
        it.src = url; it.custom = true; it.cut = false; renderOne(it); reRenderSoon('cover');
        say('התמונה נשמרה במאגר ✓'); close();
      } catch (err) { st('<span class="bad">' + e(err.message) + '</span>'); sv.disabled = false; }
    });
    show();
  }

  let renderSeq = 0;
  async function renderAll() {
    const seq = ++renderSeq; await fontsReady();
    if (seq !== renderSeq) return;
    if ($('fbCv')) await renderCover($('fbCv'));
    for (const it of S.items) { if (seq !== renderSeq) return; if (it._cv) await renderCard(it, it._cv); }
  }
  async function renderOne(it) { await fontsReady(); if (it._cv) await renderCard(it, it._cv); if (!capDirty && $('fbCap')) $('fbCap').value = caption(); }
  let tmr = null, pend = new Set();
  function reRenderSoon(what) {
    pend.add(what); clearTimeout(tmr);
    tmr = setTimeout(async () => {
      const p = [...pend]; pend.clear();
      if (!capDirty && $('fbCap')) $('fbCap').value = caption();
      if (p.includes('all')) return renderAll();
      if (p.includes('cover') && $('fbCv')) renderCover($('fbCv'));
      for (const x of p) if (typeof x === 'object') await renderOne(x);
    }, 250);
  }

  /* ---------- the files ---------- */
  const safe = (s) => String(s || '').replace(/[\\/:*?"<>|']/g, '').replace(/\s+/g, '_').slice(0, 40);
  const blobOf = (cv) => new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.92));
  async function files() {
    await renderAll();
    const out = [];
    try {
      if (S.coverOn !== false) out.push({ name: '00_פתיחה.jpg', blob: await blobOf($('fbCv')) });
      for (let i = 0; i < S.items.length; i++) { const it = S.items[i]; out.push({ name: String(i + 1).padStart(2, '0') + '_' + safe(it.n1 || it.bc) + '.jpg', blob: await blobOf(it._cv) }); }
    } catch (x) { say('לא הצלחתי ליצור את התמונות: ' + x.message, 'err'); return null; }
    if (out.some((f) => !f.blob)) { say('לא הצלחתי ליצור חלק מהתמונות', 'err'); return null; }
    return out;
  }
  async function copyCap() {
    const t = $('fbCap').value;
    try { await navigator.clipboard.writeText(t); say('הטקסט הועתק ✓'); return true; } catch (_) { $('fbCap').select(); try { document.execCommand('copy'); say('הטקסט הועתק ✓'); return true; } catch (__) { say('לא הצלחתי להעתיק — סמנו והעתיקו ידנית', 'err'); return false; } }
  }
  async function zip() {
    learn('zip');
    $('fbProg').textContent = 'מכין…';
    try { await loadScript(JSZIP); } catch (_) { $('fbProg').textContent = ''; return say('לא הצלחתי לטעון את כלי ה-ZIP — בדקו חיבור', 'err'); }
    const F = await files(); if (!F) { $('fbProg').textContent = ''; return; }
    const z = new window.JSZip();
    F.forEach((f) => z.file(f.name, f.blob));
    z.file('טקסט_הפוסט.txt', $('fbCap').value);
    const b = await z.generateAsync({ type: 'blob' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'פוסט_' + safe((THEMES[S.theme] || {}).name) + '_' + (S.from || isoToday()) + '.zip';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    $('fbProg').textContent = '✓ ירד קובץ עם ' + F.length + ' תמונות והטקסט';
  }
  async function share() {
    const F = await files(); if (!F) return;
    await copyCap();
    const fl = F.map((f) => new File([f.blob], f.name, { type: 'image/jpeg' }));
    if (!navigator.canShare({ files: fl })) return say('הטלפון לא מאפשר לשתף את כל התמונות — השתמשו בהורדה', 'err');
    try { await navigator.share({ files: fl, title: 'סופר סטאר' }); } catch (x) { if (x && x.name !== 'AbortError') say('השיתוף נכשל: ' + x.message, 'err'); }
  }

  /* ---------- 🤖 the automatic run (fb-auto.html, a hidden Edge on the store PC — api/club-fb.ts fbAuto*) ----------
     call(body) → the server's answer (the store PC's key added by the page). The same drawing and text as the screen. */
  async function auto(call, say2) {
    const log = say2 || (() => {});
    const r = await call({ action: 'fbAutoJobs' });
    if (!r || !r.ok) { log('jobs: ' + ((r && r.error) || 'no answer')); return; }
    if (!r.jobs || !r.jobs.length) { log('nothing due'); return; }
    await fontsReady(); await data();
    for (const job of r.jobs) {
      try {
        const lng = job.kind === 'long';   // long deals: each card says until when; the opening says "new deals"
        const th = THEMES[job.theme] ? job.theme : 'weekly', ar = !!THEMES[th].ar;
        Object.assign(S, { theme: th, tag: job.tag || '', title: '', capDates: '', open: lng ? (ar ? 'عروض جديدة في سوبر ستار!' : 'מבצעים חדשים בסופר סטאר!') : '', cover: lng ? (ar ? 'عروض جديدة' : 'מבצעים חדשים') : '', list: false, from: job.from, to: job.to, coverOn: job.cover !== false, coverLib: '' });
        // 01/01/2027: an opening chosen from the 🗂 design folder (the server sends the item) — else the theme's opening
        if (job.lib && job.lib.path) { lib = [job.lib]; S.coverLib = job.lib.id; }
        S.items = job.rows.map((he) => {
          const o = Object.assign({}, he); let a = []; try { a = JSON.parse(o.AllBarcodes || '[]'); } catch (_) { a = []; }
          o._bcs = (a.length ? a : [o.Barcode]).map(String).filter(Boolean); o._keys = new Set(o._bcs.map(nb));
          const it = build({ bc: o._bcs[0] || o.Barcode, promo: o });
          if (lng && o.Valid) it.note = [it.note, (ar ? 'ساري حتى ' : 'בתוקף עד ') + String(o.Valid).slice(0, 5)].filter(Boolean).join(' · ');
          return it;
        }).filter((it) => money(it.price));
        if (!S.items.length) throw new Error('no priced items');
        const cvs = [];
        if (S.coverOn) { cvs.push(document.createElement('canvas')); await renderCover(cvs[0]); }
        for (const it of S.items) { const c = document.createElement('canvas'); await renderCard(it, c); cvs.push(c); }
        const ids = [];
        for (let i = 0; i < cvs.length; i++) {
          const x = await call({ action: 'fbAutoPhoto', data: cvs[i].toDataURL('image/jpeg', 0.9).split(',')[1] });
          if (!x || !x.ok) throw new Error('image ' + (i + 1) + ': ' + ((x && x.error) || 'error'));
          ids.push(x.id);
        }
        const p = await call({ action: 'fbAutoPost', job: job.id, ids, text: caption(), keys: job.keys, at: job.at });
        if (!p || !p.ok) throw new Error((p && p.error) || 'post failed');
        log('✓ ' + job.id + ' — ' + S.items.length + ' items' + (p.scheduled ? ' (scheduled)' : ''));
      } catch (x) {
        log('✗ ' + job.id + ': ' + x.message);
        await call({ action: 'fbAutoFail', job: job.id, error: String(x.message || x) }).catch(() => null);
      }
    }
  }

  window.FbPost = { mount, auto };
})();
