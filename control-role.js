// 🔍 בקרה (07/12/2026, the owner: a manager role with every system except the employees, recruitment, payslips and
// forms; plus the live attendance and the schedule). Superstar only. A בקרה manager sees every branch and:
//   📊 the reports — view only: 🚦 חדר בקרה · לוח מכירות · אופטימייזר מגוון · מלאי בשר
//   🛠 working: 📦 ספירת מלאי · 🥩 ספירת מלאי בשר · 📝 הזמנות · 📥 קבלת סחורה · 🧾 קליטת חשבונית · 🏷️ שילוט
//   ⏱ נוכחות בזמן אמת and the schedule board — view only (the board does not edit: shifts.html canEditBoard)
//   👤 his own password, two-step verification, Push
// Everything else in the managers' menus is hidden here (body.role-control, set by shifts.html setAuthUI). The server
// decides for itself (_shared/control-role.ts): an action not allowed to בקרה is refused there whatever the screen shows.
(function () {
  'use strict';
  const ALLOW = {
    menuAttDrop: ['liveBtn'],
    menuBizDrop: ['crMgrBtn', 'sdMgrBtn', 'asMgrBtn', 'miMgrBtn', 'bzMeatCount', 'invMgrBtn', 'poMgrBtn', 'rcvMgrBtn', 'icMgrBtn', 'signsBtn', 'opMeatCount'],
    menuMeDrop: ['mpwBtn', 'mfaMenuBtn', 'mgrPushBtn2'],
  };
  const SECTIONS = ['נוכחות', 'דוחות', 'תפעול'];   // menus.js's sub-menu titles that keep something
  const all = Object.values(ALLOW).flat();
  const R = 'body.role-control ';
  const css = Object.entries(ALLOW).map(([drop, ids]) => R + '#' + drop + ' > button' + ids.map((id) => ':not(#' + id + ')').join('')).join(',') +
    ',' + R + '.mgr-sec' + SECTIONS.map((s) => ':not([data-sec="' + s + '"])').join('') +
    ',' + R + '#saveBtn,' + R + '#dirtyBadge,' + R + '#deptMgrBtn,' + R + '#crOv [data-done]' +
    '{display:none!important}';
  document.head.insertAdjacentHTML('beforeend', '<style id="controlRoleCss">' + css + '</style>');

  const isControl = () => document.body.classList.contains('role-control');
  /** may the signed-in manager open the screen of this menu button? (the control room's links ask) */
  window.mgrMayOpen = (id) => !isControl() || all.includes(id);
  window.ROLE_CONTROL_ALLOW = all;
})();
