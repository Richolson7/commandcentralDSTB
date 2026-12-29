/* Command Center access decisions and customer-mix math.
   No company figures live here. The server allowlist is the real gate. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCAccess = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var ALLOWLIST = [
    'rich@drivensol.com',
    'drdanyoung79@gmail.com',
    'josh@drivensol.com'
  ];
  var OWNER_EMAIL = 'rich@drivensol.com';
  var OWNER_ONLY_SECTIONS = ['path', 'people', 'pay', 'call_script', 'email_templates', 'investor_packet'];
  var PROTECT_SHARE = 0.10;
  var NURTURE_SHARE = 0.02;
  var WARN_TOP = 0.25;
  var WARN_TOP5 = 0.60;
  var DONUT_LIMIT = 26;

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function decideAccess(session, whoamiRow) {
    var user = session && session.user;
    if (!user || !user.email) return { state: 'anonymous' };
    var email = normalizeEmail(user.email);
    var rowEmail = normalizeEmail(whoamiRow && whoamiRow.email);
    var role = whoamiRow && whoamiRow.role === 'owner' ? 'owner' : 'member';
    if (!rowEmail || rowEmail !== email || ALLOWLIST.indexOf(email) < 0) {
      return { state: 'rejected', email: email };
    }
    if (role === 'owner' && email !== OWNER_EMAIL) role = 'member';
    return {
      state: 'ready',
      email: email,
      role: role,
      displayName: (whoamiRow && whoamiRow.display_name) || email
    };
  }

  function canSeeSection(access, sectionKey, rows) {
    if (!access || access.state !== 'ready') return false;
    var list = Array.isArray(rows) ? rows : [];
    var row = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].section_key === sectionKey) { row = list[i]; break; }
    }
    if (sectionKey === 'investor_packet') {
      return access.role === 'owner' && normalizeEmail(access.email) === OWNER_EMAIL;
    }
    if (row) return row.visibility !== 'owner' || access.role === 'owner';
    if (OWNER_ONLY_SECTIONS.indexOf(sectionKey) >= 0) return access.role === 'owner';
    return true;
  }

  function num(value) {
    var n = typeof value === 'number' ? value : parseFloat(value);
    return isFinite(n) ? n : 0;
  }

  function buildCustomerMix(rows) {
    var clean = (rows || []).map(function (row) {
      return {
        customer: String((row && (row.customer_name || row.customer)) || 'Unknown'),
        ttm: num(row && (row.ttm_sales != null ? row.ttm_sales : row.ttm)),
        lastOrder: row && (row.last_order_date || row.lastOrder) || null,
        openAr: num(row && (row.open_ar != null ? row.open_ar : row.openAr)),
        daysPastDue: Math.max(0, Math.round(num(row && (row.days_past_due != null ? row.days_past_due : row.daysPastDue))))
      };
    }).filter(function (row) {
      return row.ttm > 0 || row.openAr > 0;
    });
    clean.sort(function (a, b) {
      if (b.ttm !== a.ttm) return b.ttm - a.ttm;
      return a.customer.localeCompare(b.customer);
    });
    var total = clean.reduce(function (sum, row) { return sum + row.ttm; }, 0);
    var running = 0;
    var ranked = clean.map(function (row, index) {
      var pct = total > 0 ? row.ttm / total : 0;
      running += pct;
      var tag = 'Grow';
      if (row.daysPastDue > 0) tag = 'Collect';
      else if (pct >= PROTECT_SHARE) tag = 'Protect';
      else if (pct < NURTURE_SHARE) tag = 'Nurture';
      return {
        customer: row.customer,
        ttm: row.ttm,
        lastOrder: row.lastOrder,
        openAr: row.openAr,
        daysPastDue: row.daysPastDue,
        rank: index + 1,
        pct: pct,
        cumulative: running,
        tag: tag
      };
    });
    var top = ranked.length ? ranked[0].pct : 0;
    var top5 = ranked.slice(0, 5).reduce(function (sum, row) { return sum + row.pct; }, 0);
    var paying = ranked.filter(function (row) { return row.ttm > 0; });
    var slices = paying.slice();
    if (paying.length > DONUT_LIMIT) {
      var rest = paying.slice(DONUT_LIMIT);
      var restTtm = rest.reduce(function (sum, row) { return sum + row.ttm; }, 0);
      slices = paying.slice(0, DONUT_LIMIT).concat([{
        customer: 'Other',
        ttm: restTtm,
        pct: total > 0 ? restTtm / total : 0,
        tag: 'Other'
      }]);
    }
    return {
      total: total,
      topShare: top,
      top5Share: top5,
      warning: top > WARN_TOP || top5 > WARN_TOP5,
      rows: ranked,
      slices: slices
    };
  }

  function sanitizeHtml(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
      .replace(/\son\w+\s*=\s*[^\s>]+/gi, '')
      .replace(/javascript:/gi, '');
  }

  return {
    ALLOWLIST: ALLOWLIST,
    OWNER_EMAIL: OWNER_EMAIL,
    OWNER_ONLY_SECTIONS: OWNER_ONLY_SECTIONS,
    PROTECT_SHARE: PROTECT_SHARE,
    NURTURE_SHARE: NURTURE_SHARE,
    WARN_TOP: WARN_TOP,
    WARN_TOP5: WARN_TOP5,
    DONUT_LIMIT: DONUT_LIMIT,
    normalizeEmail: normalizeEmail,
    decideAccess: decideAccess,
    canSeeSection: canSeeSection,
    buildCustomerMix: buildCustomerMix,
    sanitizeHtml: sanitizeHtml
  };
});
