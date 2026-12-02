/* Customer mix rules shared by the Sales tab and the local sample check.
   No customer names and no sales figures live in this file. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CustomerMixModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var RULES = {
    protectShare: 0.10,
    protectRank: 3,
    growShare: 0.03,
    top1Warn: 0.25,
    top5Warn: 0.60,
    top5Count: 5
  };

  function sampleAllowed(hostname, search) {
    var host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
    var local = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '0.0.0.0';
    var params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
    return local && params.get('mix') === 'sample';
  }

  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function cleanRow(row) {
    var src = row || {};
    var openAr = num(src.open_ar != null ? src.open_ar : src.openAr);
    var days = parseInt(src.days_past_due != null ? src.days_past_due : src.daysPastDue, 10);
    if (!Number.isFinite(days) || days < 0) days = 0;
    if (openAr <= 0) days = 0;
    var customer = String(src.customer || '').trim();
    var unassigned = src.unassigned === true || src.unassigned === 'true' || src.unassigned === 't';
    if (!customer) {
      customer = 'Other / unassigned';
      unassigned = true;
    }
    return {
      customer: customer,
      ttmSales: num(src.ttm_sales != null ? src.ttm_sales : src.ttmSales),
      lastOrder: src.last_order_date || src.lastOrder || null,
      openAr: openAr,
      daysPastDue: days,
      unassigned: unassigned
    };
  }

  function tagFor(row, share, namedRank) {
    if (row.daysPastDue > 0 && row.openAr > 0) return 'Collect';
    if (row.unassigned || row.ttmSales <= 0) return 'Nurture';
    if (share >= RULES.protectShare || (namedRank && namedRank <= RULES.protectRank)) return 'Protect';
    if (share >= RULES.growShare) return 'Grow';
    return 'Nurture';
  }

  function prepareMix(rows) {
    var cleaned = (rows || []).map(cleanRow);
    var total = cleaned.reduce(function (sum, row) { return sum + row.ttmSales; }, 0);
    var named = cleaned.filter(function (row) { return !row.unassigned && row.ttmSales > 0; })
      .sort(function (a, b) { return b.ttmSales - a.ttmSales || a.customer.localeCompare(b.customer); });
    var rank = new Map();
    named.forEach(function (row, index) { rank.set(row, index + 1); });
    var ranked = cleaned.slice().sort(function (a, b) {
      return b.ttmSales - a.ttmSales || a.customer.localeCompare(b.customer);
    });
    var running = 0;
    return ranked.map(function (row) {
      running += row.ttmSales;
      var share = total !== 0 ? row.ttmSales / total : 0;
      var cumulative = total !== 0 ? running / total : 0;
      return {
        customer: row.customer,
        ttmSales: row.ttmSales,
        lastOrder: row.lastOrder,
        openAr: row.openAr,
        daysPastDue: row.daysPastDue,
        unassigned: row.unassigned,
        share: share,
        cumulative: cumulative,
        tag: tagFor(row, share, rank.get(row) || null)
      };
    });
  }

  function concentration(prepared) {
    var rows = prepared || [];
    var total = rows.reduce(function (sum, row) { return sum + row.ttmSales; }, 0);
    var named = rows.filter(function (row) { return !row.unassigned; })
      .slice()
      .sort(function (a, b) { return b.ttmSales - a.ttmSales; });
    var top1 = total > 0 && named.length ? named[0].ttmSales / total : 0;
    var top5 = 0;
    if (total > 0) {
      top5 = named.slice(0, RULES.top5Count).reduce(function (sum, row) { return sum + row.ttmSales; }, 0) / total;
    }
    return {
      warn: top1 > RULES.top1Warn || top5 > RULES.top5Warn,
      top1: top1,
      top5: top5,
      top1Hot: top1 > RULES.top1Warn,
      top5Hot: top5 > RULES.top5Warn
    };
  }

  function helpParagraphs() {
    return [
      'Protect is an anchor: one of the top 3 accounts by trailing-12-month sales, or any account at 10% or more, and the invoices are not past due. Keep that relationship.',
      'Grow is mid-size: at least 3% and under 10% of sales, outside those anchors, and not past due. There is room to sell more.',
      'Nurture is a small account under 3%. Stay in touch, and do not spend the week here while an anchor or a past-due bill is waiting. Other / unassigned uses this tag unless that bucket itself is past due.',
      'Collect means open invoices are past due. This tag wins over the others. Get paid before asking for the next order.',
      'The warning shows when the largest named customer is more than 25% of trailing-12-month sales, or the largest five named customers are more than 60%. Those shares use the full total, including Other / unassigned.'
    ];
  }

  return {
    RULES: RULES,
    sampleAllowed: sampleAllowed,
    prepareMix: prepareMix,
    concentration: concentration,
    tagFor: tagFor,
    helpParagraphs: helpParagraphs
  };
});
