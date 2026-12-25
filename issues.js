// 👕 ביגוד וציוד (24/12/2026, the owner) — the same file in the Sidurit template web/app/ and on the Superstar site;
// server: _shared/issue-handlers.ts (issueList / issueGet / issueCreate / issueSignHere / issueRemind / issueReturn /
// issueCancel; the employee: myIssues / myIssueSign).
//   📁 טפסים ותלושים ← 👕 ביגוד וציוד (any manager — his branch; the admin — all)
//     ➕ קבלת ביגוד — חולצת חורף / חולצת קיץ / מעיל (how many, the size) + more items
//     ➕ קבלת ציוד — a free list: the item, how many, a serial number / a note
//     the employee signs: ✍ now on this screen, or 📲 in his app (Push; "👕 ביגוד וציוד" on his home screen + a banner)
//     a form: print / PDF · ✍ sign here · ⏰ reminder · ↩ returned · cancel (only before it is signed)
//   🗂 כרטיס עובד ← 👕 ביגוד וציוד (25/12/2026): the same forms of one employee, what he holds now, ➕ new forms for him
// Uses the app's own globals: apiPost, mgrAuth, state, toast.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const e = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const appState = () => (typeof state !== 'undefined' ? state : null);
  const say = (msg, cls) => { if (typeof toast === 'function') toast(msg, cls); };
  const mAuth = () => (typeof mgrAuth === 'function' ? mgrAuth() : {});
  const empAuth = () => { const s = appState(); return s && s.emp ? { username: s.emp.username, password: s.emp.pw } : {}; };
  const when = (d) => { if (!d) return ''; const t = new Date(d); return isNaN(t) ? String(d) : t.toLocaleDateString('he-IL') + ' ' + t.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); };
  const day = (d) => when(d).split(' ')[0];
  const KIND_IC = { clothing: '👕', equipment: '🧰' };
  const CLOTHES = ['חולצת חורף', 'חולצת קיץ', 'מעיל'];
  const SIZES = ['', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];
  const ST = { pending: ['ממתין לחתימה', '#fef3c7;#92400e'], signed: ['✓ נחתם', '#dcfce7;#166534'], returned: ['↩ הוחזר', '#e0e7ff;#3730a3'], cancelled: ['בוטל', '#f3f4f6;#6b7280'] };
  const chip = (s) => { const [t, c] = ST[s] || [s, '#f3f4f6;#374151']; const [bg, fg] = c.split(';'); return '<span class="is-st" style="background:' + bg + ';color:' + fg + '">' + t + '</span>'; };
  const itemsTxt = (items) => items.map((i) => i.name + (i.size ? ' ' + i.size : '') + ' ×' + i.qty).join(' · ');

  document.head.insertAdjacentHTML('beforeend', '<style>' +
    '.is-st{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.is-acts{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}.is-acts .btn{font-size:12.5px;padding:6px 11px}' +
    '.is-card{display:flex;gap:10px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px;margin:6px 0;cursor:pointer;background:#fff}' +
    '.is-card:hover{background:#f8fafc}.is-card .ic{font-size:22px}.is-card b{display:block}.is-meta{color:#6b7280;font-size:12.5px}' +
    '.is-f{display:grid;grid-template-columns:1fr 1fr;gap:8px}.is-f label{display:flex;flex-direction:column;gap:3px;font-size:12.5px;font-weight:700;color:#374151}' +
    '.is-f .full{grid-column:1/-1}.is-in{font:inherit;font-size:14px;padding:7px 9px;border:1px solid #d1d5db;border-radius:9px;background:#fff;width:100%;box-sizing:border-box}' +
    '.is-rows{width:100%;border-collapse:collapse;font-size:13.5px}.is-rows th{text-align:start;color:#6b7280;font-size:12px;padding:4px}.is-rows td{padding:3px 4px;border-bottom:1px solid #f1f5f9}' +
    '.is-rows input,.is-rows select{font:inherit;font-size:13.5px;padding:5px 7px;border:1px solid #d1d5db;border-radius:8px;width:100%;box-sizing:border-box}' +
    '.is-rows .q{width:64px}.is-rows .x{border:0;background:none;cursor:pointer;font-size:15px;color:#b91c1c}' +
    '.is-commit{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;font-size:13.5px;line-height:1.55;margin:10px 0}' +
    '.is-pad{border:1.5px dashed #94a3b8;border-radius:10px;background:#fff;width:100%;height:170px;touch-action:none;display:block}' +
    '.is-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.is-tabs button{font:inherit;font-size:12.5px;border:1px solid #d1d5db;background:#fff;border-radius:999px;padding:4px 11px;cursor:pointer}' +
    '.is-tabs button.on{background:#1e3a5f;color:#fff;border-color:#1e3a5f}' +
    '#isBanner{background:#fef3c7;border:1px solid #fcd34d;color:#92400e;border-radius:12px;padding:10px 12px;margin:10px 0;font-weight:700;cursor:pointer}' +
    '@media (max-width:600px){.is-f{grid-template-columns:1fr}}' +
    '</style>');

  function overlay(id, title, sub, wide) {
    if (!$(id)) {
      document.body.insertAdjacentHTML('beforeend',
        '<div class="overlay hidden" id="' + id + '"><div class="modal" style="max-width:' + (wide || 760) + 'px">' +
        '<header><h3 id="' + id + 'T"></h3><p id="' + id + 'S"></p></header>' +
        '<div class="mbody" id="' + id + 'B"></div><div class="merr" id="' + id + 'E" style="padding:0 18px"></div>' +
        '<div class="mfoot"><span class="spacer"></span><button class="btn plain" data-close>סגירה</button></div></div></div>');
      $(id).querySelector('[data-close]').addEventListener('click', () => $(id).classList.add('hidden'));
    }
    $(id + 'T').textContent = title; $(id + 'S').textContent = sub || ''; $(id + 'E').textContent = '';
    if ($(id).classList.contains('hidden')) document.body.appendChild($(id));   // on top of the employee card
    $(id).classList.remove('hidden');
    return $(id + 'B');
  }
  const err = (id, t) => { if ($(id + 'E')) $(id + 'E').textContent = t || ''; };
  async function call(body, emp) {
    try { return await apiPost(Object.assign({}, emp ? empAuth() : mAuth(), body)); } catch (_) { return { ok: false, error: 'אין חיבור לשרת' }; }
  }

  /* ---------- a signature pad ---------- */
  function pad(canvas) {
    const ctx = canvas.getContext('2d');
    let drawn = false, down = false, last = null;
    const fit = () => { const r = canvas.getBoundingClientRect(), k = window.devicePixelRatio || 1; canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0f172a'; drawn = false; };
    const pt = (ev) => { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
    canvas.addEventListener('pointerdown', (ev) => { down = true; last = pt(ev); canvas.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    canvas.addEventListener('pointermove', (ev) => { if (!down) return; const p = pt(ev); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; drawn = true; ev.preventDefault(); });
    const up = () => { down = false; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    requestAnimationFrame(fit);
    return { clear: fit, data: () => (drawn ? canvas.toDataURL('image/png') : '') };
  }
  function signBlock(prefix, name, commit) {
    return '<div class="is-commit">✍ ' + e(commit) + '</div>' +
      '<div class="is-f"><label class="full">שם מלא של החותם/ת<input class="is-in" id="' + prefix + 'Nm" maxlength="80" value="' + e(name) + '"></label></div>' +
      '<div style="margin-top:8px;font-size:12.5px;font-weight:700;color:#374151">חתימה (באצבע או בעכבר)</div>' +
      '<canvas class="is-pad" id="' + prefix + 'Pad"></canvas><button class="btn plain" id="' + prefix + 'Clr" style="margin-top:4px;font-size:12px;padding:3px 10px">ניקוי החתימה</button>';
  }
  function wirePad(prefix) { const p = pad($(prefix + 'Pad')); $(prefix + 'Clr').addEventListener('click', p.clear); return p; }
  const itemsTable = (items) => '<table class="is-rows"><thead><tr><th>פריט</th><th>מידה</th><th>כמות</th><th>הערה / מספר סידורי</th></tr></thead><tbody>' +
    items.map((i) => '<tr><td>' + e(i.name) + '</td><td>' + e(i.size || '—') + '</td><td>' + e(i.qty) + '</td><td>' + e(i.note || '') + '</td></tr>').join('') + '</tbody></table>';

  /* ---------- print / PDF ---------- */
  function printForm(it, company) {
    const html = '<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>' + e(it.kindName + ' — ' + it.employee) + '</title><style>' +
      'body{font-family:Arial,"Segoe UI",sans-serif;color:#111;margin:28px;font-size:14px}h1{font-size:22px;margin:0 0 4px}.m{color:#555;margin:0 0 16px}' +
      'table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #999;padding:6px 8px;text-align:start}th{background:#f1f5f9}' +
      '.c{border:1px solid #999;padding:10px;margin:14px 0;line-height:1.6}.s{display:flex;gap:30px;align-items:flex-end;margin-top:14px}.s img{height:90px;border-bottom:1px solid #333}' +
      '</style></head><body><h1>' + e(company || '') + ' — טופס ' + e(it.kindName) + '</h1>' +
      '<p class="m">עובד/ת: <b>' + e(it.employee) + '</b>' + (it.branch ? ' · סניף ' + e(it.branch) : '') + ' · תאריך: ' + e(day(it.createdAt)) + ' · הונפק ע"י ' + e(it.createdBy) + '</p>' +
      itemsTable(it.items) + (it.note ? '<p>הערה: ' + e(it.note) + '</p>' : '') +
      '<div class="c">' + e(it.commit) + '</div>' +
      (it.signedAt ? '<div class="s"><div>שם: <b>' + e(it.signedName) + '</b><br>נחתם: ' + e(when(it.signedAt)) + '<br><span style="color:#555;font-size:12px">' + e(it.signedWhere) + '</span></div>' +
        (it.sig ? '<img src="' + it.sig + '" alt="חתימה">' : '') + '</div>' : '<p><b>טרם נחתם</b></p>') +
      (it.returnedAt ? '<p style="margin-top:18px">↩ הפריטים הוחזרו ב-' + e(day(it.returnedAt)) + ' (קיבל/ה: ' + e(it.returnedBy) + ')' + (it.returnNote ? ' — ' + e(it.returnNote) : '') + '</p>' : '') +
      '</body></html>';
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(() => f.remove(), 60000); }, 350);
  }

  /* ================= the manager ================= */
  let L = null, tab = 'all', q = '', src = 'mgr', cardCtx = null;
  // after a change: refresh where the manager came from — the list, or the employee card
  async function reload() {
    if (src === 'card' && cardCtx && onCardTab(cardCtx.pane)) return renderCard(cardCtx.name, cardCtx.pane);
    if (src === 'card') return;
    return openMgr();
  }
  async function openMgr() {
    src = 'mgr';
    const body = overlay('isMgr', '👕 ביגוד וציוד', 'טופסי קבלת ביגוד וציוד — העובד/ת חותם/ת על הקבלה ומתחייב/ת להחזיר בסיום העסקה', 820);
    body.innerHTML = '<p class="is-meta">טוען…</p>';
    const x = await call({ action: 'issueList' });
    if (!x.ok) { body.innerHTML = ''; err('isMgr', x.error); return; }
    L = x; drawMgr();
  }
  function drawMgr() {
    const body = $('isMgrB');
    const n = (s) => L.items.filter((i) => i.status === s).length;
    body.innerHTML = '<div class="is-acts"><button class="btn primary" id="isNewC">➕ קבלת ביגוד</button><button class="btn primary" id="isNewE">➕ קבלת ציוד</button></div>' +
      '<input class="is-in" id="isQ" placeholder="🔍 חיפוש לפי עובד/ת או פריט" value="' + e(q) + '">' +
      '<div class="is-tabs">' + [['all', 'הכל'], ['pending', 'ממתין לחתימה (' + n('pending') + ')'], ['signed', 'נחתם (' + n('signed') + ')'], ['returned', 'הוחזר (' + n('returned') + ')'], ['cancelled', 'בוטל']]
        .map(([k, t]) => '<button data-tab="' + k + '"' + (tab === k ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div><div id="isList"></div>';
    $('isNewC').addEventListener('click', () => form('clothing'));
    $('isNewE').addEventListener('click', () => form('equipment'));
    $('isQ').addEventListener('input', (ev) => { q = ev.target.value; drawList(); });
    body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; drawMgr(); }));
    drawList();
  }
  function drawList() {
    const s = q.trim().toLowerCase();
    const rows = L.items.filter((i) => (tab === 'all' ? i.status !== 'cancelled' : i.status === tab) &&
      (!s || (i.employee + ' ' + itemsTxt(i.items) + ' ' + i.note).toLowerCase().includes(s)));
    $('isList').innerHTML = rows.map((i) => '<div class="is-card" data-id="' + i.id + '"><span class="ic">' + (KIND_IC[i.kind] || '📄') + '</span><div style="flex:1;min-width:0">' +
      '<b>' + e(i.employee) + ' — ' + e(i.kindName) + '</b><div class="is-meta">' + e(itemsTxt(i.items)) + '</div><div class="is-meta">' + e(day(i.createdAt)) + (i.branch ? ' · ' + e(i.branch) : '') +
      ' · ' + e(i.createdBy) + '</div></div>' + chip(i.status) + '</div>').join('') || '<p class="is-meta">אין טפסים' + (s ? ' שמתאימים לחיפוש' : '') + '</p>';
    $('isList').querySelectorAll('[data-id]').forEach((c) => c.addEventListener('click', () => detail(Number(c.dataset.id))));
  }
  function form(kind, preset) {
    const isC = kind === 'clothing';
    const body = overlay('isForm', isC ? '👕 קבלת ביגוד' : '🧰 קבלת ציוד', isC ? 'כמות 0 = לא נמסר. אפשר להוסיף פריטים נוספים.' : 'רשימה חופשית: הפריט, הכמות ומספר סידורי או הערה', 700);
    const emps = (L && L.employees) || [];
    const row = (name, fixed) => '<tr><td>' + (fixed ? '<b>' + e(name) + '</b><input type="hidden" class="n" value="' + e(name) + '">' : '<input class="n" maxlength="80" placeholder="' + (isC ? 'למשל: כובע' : 'למשל: מפתח, סורק, סכין') + '">') + '</td>' +
      (isC ? '<td><select class="sz">' + SIZES.map((z) => '<option>' + z + '</option>').join('') + '</select></td>' : '') +
      '<td><input class="q" type="number" min="0" max="999" inputmode="numeric" value="' + (fixed ? 0 : 1) + '"></td><td><input class="nt" maxlength="120"></td>' +
      '<td>' + (fixed ? '' : '<button class="x" title="הסרה">✕</button>') + '</td></tr>';
    body.innerHTML = '<div class="is-f"><label class="full">עובד/ת<select class="is-in" id="ifEmp"><option value="">— בחירה —</option>' +
      emps.map((x) => '<option value="' + e(x.name) + '"' + (x.name === preset ? ' selected' : '') + '>' + e(x.name) + (x.branch ? ' · ' + e(x.branch) : '') + '</option>').join('') + '</select></label></div>' +
      '<table class="is-rows" style="margin-top:10px"><thead><tr><th>פריט</th>' + (isC ? '<th>מידה</th>' : '') + '<th>כמות</th><th>' + (isC ? 'הערה' : 'מספר סידורי / הערה') + '</th><th></th></tr></thead><tbody id="ifRows">' +
      (isC ? CLOTHES.map((c) => row(c, true)).join('') : row('', false)) + '</tbody></table>' +
      '<button class="btn plain" id="ifAdd" style="margin-top:6px;font-size:12.5px">+ פריט נוסף</button>' +
      '<div class="is-f" style="margin-top:10px"><label class="full">הערה (לא חובה)<input class="is-in" id="ifNote" maxlength="400"></label></div>' +
      '<div style="margin-top:12px;font-weight:700">איך העובד/ת חותם/ת?</div>' +
      '<label class="ds-chk" style="display:flex;gap:7px;align-items:center;margin:5px 0"><input type="radio" name="ifMode" value="here" checked> ✍ עכשיו, על המסך הזה</label>' +
      '<label class="ds-chk" style="display:flex;gap:7px;align-items:center;margin:5px 0"><input type="radio" name="ifMode" value="app"> 📲 שליחה לאפליקציה של העובד/ת לחתימה</label>' +
      '<div id="ifSign"></div><div style="margin-top:12px"><button class="btn primary" id="ifGo">💾 שמירה</button></div>';
    const wireX = () => $('ifRows').querySelectorAll('.x').forEach((b) => { b.onclick = () => b.closest('tr').remove(); });
    $('ifAdd').addEventListener('click', () => { $('ifRows').insertAdjacentHTML('beforeend', row('', false)); wireX(); });
    wireX();
    let p = null;
    const mode = () => (body.querySelector('[name=ifMode]:checked') || {}).value;
    const drawSign = () => {
      if (mode() === 'here') { $('ifSign').innerHTML = signBlock('if', $('ifEmp').value, L.commit); p = wirePad('if'); }
      else { $('ifSign').innerHTML = '<p class="is-meta" style="margin:8px 0 0">הטופס יחכה לעובד/ת באפליקציה ("👕 ביגוד וציוד" במסך הבית) ותישלח הודעת Push. כשיחתום/תחתום — יופיע כאן "✓ נחתם".</p>'; p = null; }
    };
    body.querySelectorAll('[name=ifMode]').forEach((r) => r.addEventListener('change', drawSign));
    $('ifEmp').addEventListener('change', () => { if ($('ifNm') && !$('ifNm').dataset.typed) $('ifNm').value = $('ifEmp').value; });
    drawSign();
    body.addEventListener('input', (ev) => { if (ev.target.id === 'ifNm') ev.target.dataset.typed = '1'; });
    $('ifGo').addEventListener('click', async (ev) => {
      const b = ev.currentTarget; err('isForm', '');
      const items = [...$('ifRows').querySelectorAll('tr')].map((tr) => ({ name: tr.querySelector('.n').value.trim(), qty: Number(tr.querySelector('.q').value) || 0,
        size: tr.querySelector('.sz') ? tr.querySelector('.sz').value : '', note: tr.querySelector('.nt').value.trim() })).filter((i) => i.name && i.qty > 0);
      if (!$('ifEmp').value) { err('isForm', 'בחר/י עובד/ת'); return; }
      if (!items.length) { err('isForm', 'לא נבחר אף פריט (כמות 1 לפחות)'); return; }
      const req = { action: 'issueCreate', kind, employee: $('ifEmp').value, items, note: $('ifNote').value.trim(), mode: mode() };
      if (req.mode === 'here') { req.signedName = $('ifNm').value.trim(); req.sig = p.data(); if (!req.signedName) { err('isForm', 'שם החותם/ת'); return; } if (!req.sig) { err('isForm', 'חסרה חתימה של העובד/ת'); return; } }
      b.disabled = true; const x = await call(req); b.disabled = false;
      if (!x.ok) { err('isForm', x.error); return; }
      $('isForm').classList.add('hidden');
      say(req.mode === 'here' ? 'הטופס נחתם ונשמר ✓' : 'הטופס נשלח לעובד/ת לחתימה באפליקציה', 'ok');
      await reload(); detail(x.id);
    });
  }
  async function detail(id) {
    const body = overlay('isForm', 'טוען…', '', 700);
    body.innerHTML = '<p class="is-meta">טוען…</p>';
    const x = await call({ action: 'issueGet', id });
    if (!x.ok) { body.innerHTML = ''; err('isForm', x.error); return; }
    const it = x.item;
    $('isFormT').textContent = (KIND_IC[it.kind] || '') + ' ' + it.kindName + ' — ' + it.employee;
    $('isFormS').textContent = day(it.createdAt) + (it.branch ? ' · ' + it.branch : '') + ' · הונפק ע"י ' + it.createdBy + (it.mode === 'app' ? ' · נשלח לאפליקציה' : '');
    body.innerHTML = '<div style="margin-bottom:8px">' + chip(it.status) + '</div>' + itemsTable(it.items) + (it.note ? '<p class="is-meta">הערה: ' + e(it.note) + '</p>' : '') +
      '<div class="is-commit">' + e(it.commit) + '</div>' +
      (it.signedAt ? '<div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap"><div><b>' + e(it.signedName) + '</b><div class="is-meta">נחתם ' + e(when(it.signedAt)) + ' · ' + e(it.signedWhere) + '</div></div>' +
        (it.sig ? '<img src="' + it.sig + '" alt="חתימה" style="height:80px;border-bottom:1px solid #cbd5e1">' : '') + '</div>' : '') +
      (it.returnedAt ? '<p class="is-meta" style="margin-top:10px">↩ הוחזר ' + e(day(it.returnedAt)) + ' · קיבל/ה ' + e(it.returnedBy) + (it.returnNote ? ' — ' + e(it.returnNote) : '') + '</p>' : '') +
      '<div class="is-acts" style="margin-top:12px"><button class="btn plain" id="idPr">🖨 הדפסה / PDF</button>' +
      (it.status === 'pending' ? '<button class="btn primary" id="idHere">✍ חתימה עכשיו על המסך</button>' + (it.mode === 'app' ? '<button class="btn plain" id="idRem">⏰ תזכורת (Push)</button>' : '') + '<button class="btn plain" id="idCan" style="color:#b91c1c">ביטול הטופס</button>' : '') +
      (it.status === 'signed' ? '<button class="btn plain" id="idRet">↩ הפריטים הוחזרו</button>' : '') + (it.status === 'returned' ? '<button class="btn plain" id="idUnRet">ביטול סימון "הוחזר"</button>' : '') + '</div><div id="idSign"></div>';
    const on = (k, fn) => { if ($(k)) $(k).addEventListener('click', fn); };
    on('idPr', () => printForm(it, x.company));
    on('idRem', async () => { const r = await call({ action: 'issueRemind', id }); if (r.ok) say('נשלחה תזכורת', 'ok'); else err('isForm', r.error); });
    on('idCan', async () => { if (!confirm('לבטל את הטופס? הוא יישמר כ"בוטל" ולא יופיע לעובד/ת.')) return; const r = await call({ action: 'issueCancel', id }); if (!r.ok) { err('isForm', r.error); return; } say('הטופס בוטל', 'ok'); await reload(); detail(id); });
    on('idRet', async () => { const note = prompt('הפריטים הוחזרו. הערה (לא חובה), למשל מה חסר או במה המצב:', ''); if (note === null) return; const r = await call({ action: 'issueReturn', id, note }); if (!r.ok) { err('isForm', r.error); return; } say('סומן: הוחזר', 'ok'); await reload(); detail(id); });
    on('idUnRet', async () => { const r = await call({ action: 'issueReturn', id, undo: true }); if (!r.ok) { err('isForm', r.error); return; } await reload(); detail(id); });
    on('idHere', () => {
      $('idSign').innerHTML = signBlock('id', it.employee, it.commit) + '<div style="margin-top:10px"><button class="btn primary" id="idGo">✍ שמירת החתימה</button></div>';
      const p = wirePad('id');
      $('idGo').addEventListener('click', async () => {
        const name = $('idNm').value.trim(), sig = p.data();
        if (!name || !sig) { err('isForm', 'חסרים שם וחתימה'); return; }
        const r = await call({ action: 'issueSignHere', id, signedName: name, sig });
        if (!r.ok) { err('isForm', r.error); return; }
        say('נחתם ✓', 'ok'); await reload(); detail(id);
      });
    });
  }

  /* ================= inside the employee card (hr.js — tab 👕) ================= */
  // the card's pane is shared by its tabs — draw only while 👕 is the open tab
  const onCardTab = (pane) => document.body.contains(pane) && !!document.querySelector('#hrOverlay:not(.hidden) [data-t="issues"].on');
  async function renderCard(name, pane) {
    src = 'card'; cardCtx = { name, pane };
    if (!pane.innerHTML.trim()) pane.innerHTML = '<p class="is-meta">טוען…</p>';
    const x = await call({ action: 'issueList' });
    if (!onCardTab(pane)) return;   // the manager moved to another tab meanwhile
    if (!x.ok) { pane.innerHTML = '<p class="merr">' + e(x.error || 'שגיאה') + '</p>'; return; }
    L = x;
    const rows = x.items.filter((i) => i.employee === name);
    const canNew = (x.employees || []).some((m) => m.name === name);
    // what the employee holds now: signed and not returned
    const held = {};
    rows.filter((i) => i.status === 'signed').forEach((i) => i.items.forEach((it) => { const k = it.name + (it.size ? ' ' + it.size : ''); held[k] = (held[k] || 0) + it.qty; }));
    const heldTxt = Object.entries(held).map(([k, n]) => k + ' ×' + n).join(' · ');
    const wait = rows.filter((i) => i.status === 'pending').length;
    pane.innerHTML = '<h4 style="margin:4px 0">👕 ביגוד וציוד</h4>' +
      (canNew ? '<div class="is-acts"><button class="btn primary" id="iscC">➕ קבלת ביגוד</button><button class="btn primary" id="iscE">➕ קבלת ציוד</button></div>'
        : '<p class="is-meta">אי אפשר להנפיק טופס חדש: העובד/ת לא פעיל/ה או לא בסניף שלך.</p>') +
      '<div class="is-commit" style="margin:6px 0 10px"><b>אצל העובד/ת כרגע:</b> ' + (heldTxt ? e(heldTxt) : 'אין פריטים חתומים שלא הוחזרו') +
      (wait ? '<div class="is-meta">' + wait + ' ' + (wait === 1 ? 'טופס ממתין' : 'טפסים ממתינים') + ' לחתימה</div>' : '') + '</div>' +
      (rows.map((i) => '<div class="is-card" data-id="' + i.id + '"><span class="ic">' + (KIND_IC[i.kind] || '📄') + '</span><div style="flex:1;min-width:0">' +
        '<b>' + e(i.kindName) + '</b><div class="is-meta">' + e(itemsTxt(i.items)) + '</div><div class="is-meta">' + e(day(i.createdAt)) + ' · ' + e(i.createdBy) + '</div></div>' + chip(i.status) + '</div>').join('') ||
        '<p class="is-meta">אין טפסי ביגוד או ציוד לעובד/ת.</p>');
    if ($('iscC')) $('iscC').addEventListener('click', () => { src = 'card'; form('clothing', name); });
    if ($('iscE')) $('iscE').addEventListener('click', () => { src = 'card'; form('equipment', name); });
    pane.querySelectorAll('[data-id]').forEach((c) => c.addEventListener('click', () => { src = 'card'; detail(Number(c.dataset.id)); }));
  }
  window.renderEmpIssues = renderCard;

  /* ================= the employee ================= */
  let mine = [], myCompany = '';
  async function fetchMine() {
    const s = appState();
    if (!s || !s.emp) return;
    const r = await call({ action: 'myIssues' }, true);
    if (!r || !r.ok) return;
    mine = r.items || []; myCompany = r.company || '';
    if ($('isBanner')) $('isBanner').remove();
    const wait = mine.filter((d) => d.status === 'pending'), home = $('empHome');
    if (home && wait.length) {
      const links = home.querySelector('.eh-links');
      (links || home).insertAdjacentHTML(links ? 'beforebegin' : 'afterbegin', '<div id="isBanner">✍ ' + (wait.length === 1 ? 'טופס ' + e(wait[0].kindName) + ' ממתין לחתימתך' : wait.length + ' טפסי ביגוד וציוד ממתינים לחתימתך') + '</div>');
      $('isBanner').addEventListener('click', () => (wait.length === 1 ? mySign(wait[0]) : openMine()));
    }
    if ($('ehIssues')) $('ehIssues').style.display = mine.length ? '' : 'none';
  }
  function openMine() {
    const body = overlay('isMine', '👕 ביגוד וציוד', 'מה קיבלת מ' + (myCompany || 'החברה'), 640);
    body.innerHTML = mine.map((d, i) => '<div class="is-card" data-i="' + i + '"><span class="ic">' + (KIND_IC[d.kind] || '📄') + '</span><div style="flex:1;min-width:0"><b>' + e(d.kindName) + '</b>' +
      '<div class="is-meta">' + e(itemsTxt(d.items)) + '</div><div class="is-meta">' + e(day(d.createdAt)) + ' · ' + e(d.createdBy) + '</div></div>' + chip(d.status) + '</div>').join('') || '<p class="is-meta">אין טפסים</p>';
    body.querySelectorAll('[data-i]').forEach((c) => c.addEventListener('click', () => mySign(mine[Number(c.dataset.i)])));
  }
  function mySign(d) {
    const body = overlay('isSign', (KIND_IC[d.kind] || '') + ' ' + d.kindName, 'מאת ' + d.createdBy + ' · ' + day(d.createdAt), 640);
    body.innerHTML = itemsTable(d.items) + (d.note ? '<p class="is-meta">הערה: ' + e(d.note) + '</p>' : '') +
      (d.status === 'pending' ? signBlock('ms', d.employee, d.commit) + '<div style="margin-top:10px"><button class="btn primary" id="msGo">✍ חתימה ואישור</button></div>'
        : '<div class="is-commit">' + e(d.commit) + '</div><p>' + chip(d.status) + (d.signedAt ? ' <span class="is-meta">נחתם ' + e(when(d.signedAt)) + '</span>' : '') + '</p>');
    if (d.status !== 'pending') return;
    const p = wirePad('ms');
    $('msGo').addEventListener('click', async (ev) => {
      const name = $('msNm').value.trim(), sig = p.data();
      if (!name) { err('isSign', 'נא לכתוב את שמך'); return; }
      if (!sig) { err('isSign', 'נא לחתום במסגרת'); return; }
      ev.currentTarget.disabled = true;
      const r = await call({ action: 'myIssueSign', id: d.id, signedName: name, sig }, true);
      ev.currentTarget.disabled = false;
      if (!r.ok) { err('isSign', r.error); return; }
      $('isSign').classList.add('hidden'); if ($('isMine')) $('isMine').classList.add('hidden');
      say('תודה — החתימה נשמרה ✓', 'ok'); fetchMine();
    });
  }

  /* ================= wiring ================= */
  function start() {
    const drop = $('menuAdminDrop');
    if (drop && !$('isMgrBtn')) {
      drop.insertAdjacentHTML('beforeend', '<button id="isMgrBtn">👕 ביגוד וציוד</button>');
      $('isMgrBtn').addEventListener('click', openMgr);
    }
    const links = document.querySelector('#empHome .eh-links');
    if (links && !$('ehIssues')) {
      links.insertAdjacentHTML('beforeend', '<button data-go="issues" id="ehIssues" style="display:none"><span class="ic">👕</span>ביגוד וציוד</button>');
      $('ehIssues').addEventListener('click', openMine);
    }
    const home = $('empHome');
    if (home) {
      let shown = !home.classList.contains('hidden');
      if (shown) fetchMine();
      new MutationObserver(() => { const now = !home.classList.contains('hidden'); if (now && !shown) fetchMine(); shown = now; })
        .observe(home, { attributes: true, attributeFilter: ['class'] });
    }
  }
  window.openIssues = openMgr;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
