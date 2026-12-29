/* Driven Finance scorecard.
   Reads cc_finance_scorecard() only. Cash is Driven cash. Trailblazers cash is not shown.
   Net profit switches between operating income and after debt service. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCFinance = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  var mode = 'operating';
  var cache = null;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function num(value) {
    if (value == null || value === '') return null;
    var n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function money(value) {
    if (value == null) return '—';
    var body = Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 0 });
    return (value < 0 ? '-$' : '$') + body;
  }

  function pct(value) {
    if (value == null) return '—';
    return (Math.round(value * 10) / 10) + '%';
  }

  function status(actual, target, floor, reverse) {
    if (actual == null || target == null) return 'na';
    if (reverse) {
      if (actual <= target) return 'g';
      if (floor != null && actual <= floor) return 'a';
      return 'r';
    }
    if (actual >= target) return 'g';
    if (floor != null && actual >= floor) return 'a';
    return 'r';
  }

  function spark(values) {
    var nums = values.filter(function (v) { return v != null; });
    if (nums.length < 2) return '<p class="fin-score-note">Only one reading is stored, so there is no trend yet.</p>';
    var min = Math.min.apply(null, nums);
    var max = Math.max.apply(null, nums);
    var span = max - min || 1;
    var points = values.map(function (v, i) {
      var x = values.length === 1 ? 0 : (i / (values.length - 1)) * 280;
      var y = v == null ? 36 : 36 - ((v - min) / span) * 28;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg class="fin-score-chart" viewBox="0 0 280 44" role="img" aria-label="Trend"><polyline fill="none" stroke="#C9A6FF" stroke-width="2" points="' + points + '"></polyline></svg>';
  }

  function latestMonth(payload) {
    var months = (payload && payload.months) || [];
    return months.length ? months[months.length - 1] : null;
  }

  function buildCards(payload, targets, profitMode) {
    var month = latestMonth(payload) || {};
    var cashRows = (payload && payload.cash) || [];
    var cash = cashRows.length ? num(cashRows[cashRows.length - 1].cash_driven) : null;
    var income = num(month.income);
    var operating = num(month.net_operating_income);
    var afterDebt = num(month.after_debt_service);
    var profit = profitMode === 'after_debt' ? afterDebt : operating;
    var profitPct = income ? (profit / income) * 100 : null;
    var t = targets || {};
    return [
      { key: 'revenue', label: 'Revenue', actual: income, display: money(income), target: null, floor: null, trend: ((payload && payload.months) || []).map(function (row) { return num(row.income); }), note: 'Latest month in the QuickBooks monthly P&L. No monthly revenue target is stored.' },
      { key: 'gross_profit', label: 'Gross margin $', actual: num(month.gross_profit), display: money(num(month.gross_profit)), target: null, floor: null, trend: ((payload && payload.months) || []).map(function (row) { return num(row.gross_profit); }), note: 'Gross profit dollars for the same month.' },
      { key: 'gross_margin', label: 'Gross margin %', actual: num(month.gm_pct), display: pct(num(month.gm_pct)), target: t.gross_margin && t.gross_margin.target, floor: t.gross_margin && t.gross_margin.floor, trend: ((payload && payload.months) || []).map(function (row) { return num(row.gm_pct); }), note: 'Target and floor come from the Command Center KPI targets.' },
      { key: 'net_profit', label: profitMode === 'after_debt' ? 'Net profit after debt service' : 'Net profit, operating', actual: profit, display: money(profit), target: null, floor: null, trend: ((payload && payload.months) || []).map(function (row) { return num(profitMode === 'after_debt' ? row.after_debt_service : row.net_operating_income); }), note: profitPct == null ? 'Profit percent needs monthly income.' : 'This is ' + pct(profitPct) + ' of monthly income. The 2027 plan goal is 15% and the floor is 12%.' },
      { key: 'cash', label: 'Cash on hand', actual: cash, display: money(cash), target: t.cash_on_hand && t.cash_on_hand.target, floor: t.cash_on_hand && t.cash_on_hand.floor, trend: cashRows.map(function (row) { return num(row.cash_driven); }), note: 'Driven cash from the weekly finance log. Trailblazers cash is left out.' },
      { key: 'labor', label: 'Labor % of sales', actual: num(month.labor_pct), display: pct(num(month.labor_pct)), target: t.labor_pct_sales && t.labor_pct_sales.target, floor: t.labor_pct_sales && t.labor_pct_sales.floor, reverse: true, trend: ((payload && payload.months) || []).map(function (row) { return num(row.labor_pct); }), note: 'Payroll divided by monthly income, from the same monthly P&L.' },
      { key: 'ar', label: 'AR days', actual: num(payload && payload.ar_days), display: num(payload && payload.ar_days) == null ? '—' : String(num(payload.ar_days)), target: t.ar_days && t.ar_days.target, floor: t.ar_days && t.ar_days.floor, reverse: true, trend: [num(payload && payload.ar_days)], note: 'Current AR days from the QuickBooks pull. A weekly AR history is not stored.' }
    ];
  }

  function render(payload, targets, profitMode) {
    if (!payload || !((payload.months || []).length)) {
      return '<p class="cc-empty">The finance scorecard has no monthly P&L yet. It fills when the QuickBooks monthly pull is stored.</p>';
    }
    var month = latestMonth(payload);
    var cards = buildCards(payload, targets, profitMode).map(function (card) {
      var tone = status(card.actual, card.target, card.floor, card.reverse);
      var targetText = card.target == null ? 'No target stored' : ('Target ' + card.target + (card.key === 'gross_margin' || card.key === 'labor' ? '%' : ''));
      return '<article class="fin-score-card ' + tone + '" data-fin-metric="' + card.key + '">' +
        '<div class="fin-score-top"><div class="kpi-sec-name">' + esc(card.label) + '</div><div class="fin-score-tone">' + (tone === 'g' ? 'On track' : tone === 'a' ? 'Watch' : tone === 'r' ? 'Off track' : 'No target') + '</div></div>' +
        '<div class="fin-score-actual">' + esc(card.display) + '</div>' +
        '<div class="fin-score-target">' + esc(targetText) + '</div>' +
        spark(card.trend) +
        '<p class="fin-score-note">' + esc(card.note) + '</p></article>';
    }).join('');
    var tb = num(month.tb_intercompany_expense);
    var tbNote = tb ? '<p class="fin-score-note">This month records a Trailblazers intercompany amount of ' + money(tb) + '. It is listed here and is not added to Driven cash.</p>' : '';
    return '<div data-fin-scorecard>' +
      '<div class="fin-score-toggle" role="group" aria-label="Profit view">' +
      '<button type="button" class="fin-tab' + (profitMode === 'operating' ? ' active' : '') + '" data-fin-profit="operating">Operating (before debt payments)</button>' +
      '<button type="button" class="fin-tab' + (profitMode === 'after_debt' ? ' active' : '') + '" data-fin-profit="after_debt">After debt service</button></div>' +
      '<p class="sec-sub">Month ' + esc(month.month) + ', QuickBooks through ' + esc(payload.as_of || 'the latest pull') + '. These figures are the current stored pull. The QuickBooks reconciliation notes are still open.</p>' +
      tbNote +
      '<div class="fin-score-grid">' + cards + '</div></div>';
  }

  function targetsFromKpis() {
    var out = {};
    var finance = root.KPIS && root.KPIS.driven && root.KPIS.driven.Finance;
    (finance || []).forEach(function (kpi) {
      out[kpi.key] = { target: kpi.target, floor: kpi.floor };
    });
    return out;
  }

  function paint() {
    var host = root.document && root.document.getElementById('finance-mount');
    if (!host || !cache) return;
    host.innerHTML = render(cache, targetsFromKpis(), mode);
    host.onclick = function (ev) {
      var btn = ev.target.closest('[data-fin-profit]');
      if (!btn) return;
      mode = btn.getAttribute('data-fin-profit');
      paint();
    };
  }

  function open(db) {
    var host = root.document && root.document.getElementById('finance-mount');
    if (!host) return;
    if (!db) {
      host.innerHTML = '<p class="cc-empty">Finance loads after sign-in.</p>';
      return;
    }
    host.innerHTML = '<p class="cc-empty">Loading the finance scorecard…</p>';
    db.rpc('cc_finance_scorecard').then(function (res) {
      if (!res || res.error) {
        host.innerHTML = '<p class="cc-empty">The finance scorecard did not load. No stand-in figures are shown.</p>';
        return;
      }
      cache = res.data;
      paint();
    });
  }

  return {
    buildCards: buildCards,
    render: render,
    open: open,
    status: status
  };
});
