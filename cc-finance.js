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
  var sixCharts = {};
  var SIX = [
    { key: 'revenue_weekly', label: 'Revenue ($)', field: 'income', reverse: false },
    { key: 'gross_margin', label: 'Gross Margin %', field: 'gm_pct', reverse: false },
    { key: 'net_profit', label: 'Net Profit ($)', field: 'adjusted_earnings', reverse: false },
    { key: 'cash_on_hand', label: 'Cash On Hand ($)', field: 'cash', reverse: false },
    { key: 'ar_days', label: 'A/R Days Outstanding', field: 'ar', reverse: true },
    { key: 'labor_pct_sales', label: 'Labor % of Sales', field: 'labor_pct', reverse: true }
  ];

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

  function mondayIso(date) {
    var dt = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var day = dt.getUTCDay();
    var back = day === 0 ? 6 : day - 1;
    dt.setUTCDate(dt.getUTCDate() - back);
    return dt.toISOString().slice(0, 10);
  }

  function addDays(iso, days) {
    var parts = iso.split('-').map(Number);
    var dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
    return dt.toISOString().slice(0, 10);
  }

  function rollWeeks(data, today) {
    var source = data || {};
    var slots = source.slot_weeks || {};
    var current = mondayIso(today || new Date());
    var wanted = [addDays(current, -21), addDays(current, -14), addDays(current, -7), current];
    var byDate = {};
    ['w1', 'w2', 'w3', 'w4'].forEach(function (slot) {
      if (slots[slot]) byDate[slots[slot]] = slot;
    });
    if (wanted[0] === slots.w1 && wanted[3] === slots.w4) return source;
    var next = {};
    Object.keys(source).forEach(function (key) { next[key] = source[key]; });
    var metric = {};
    Object.keys(source).forEach(function (key) {
      var match = key.match(/^(.*)_w([1-4])$/);
      if (!match) return;
      if (!metric[match[1]]) metric[match[1]] = {};
      metric[match[1]]['w' + match[2]] = source[key];
    });
    Object.keys(metric).forEach(function (name) {
      ['w1', 'w2', 'w3', 'w4'].forEach(function (slot, index) {
        var oldSlot = byDate[wanted[index]];
        var field = name + '_' + slot;
        if (oldSlot && metric[name][oldSlot] !== undefined) next[field] = metric[name][oldSlot];
        else delete next[field];
      });
    });
    next.slot_weeks = { w1: wanted[0], w2: wanted[1], w3: wanted[2], w4: wanted[3] };
    return next;
  }

  function amberBank(basis) {
    var match = String(basis || '').match(/Amber tracker bank[^$]*\$([0-9,]+(?:\.[0-9]+)?)/i);
    if (!match) return null;
    return num(match[1].replace(/,/g, ''));
  }

  function latestMonth(payload) {
    var months = (payload && payload.months) || [];
    return months.length ? months[months.length - 1] : null;
  }

  function buildCards(payload, targets, profitMode) {
    var month = latestMonth(payload) || {};
    var cashRows = (payload && payload.cash) || [];
    var cash = num(payload && payload.cash_book);
    if (cash == null && cashRows.length) cash = num(cashRows[cashRows.length - 1].cash_driven);
    var income = num(month.income);
    var operating = num(month.adjusted_earnings);
    if (operating == null) operating = num(month.net_operating_income);
    var afterDebt = num(month.after_debt_service);
    var profit = profitMode === 'after_debt' ? afterDebt : operating;
    var amber = amberBank(payload && payload.cash_basis);
    var laborWeeks = payload && payload.labor_weeks ? ['w1', 'w2', 'w3', 'w4'].map(function (slot) { return num(payload.labor_weeks[slot]); }) : [];
    var profitPct = income ? (profit / income) * 100 : null;
    var t = targets || {};
    return [
      { key: 'revenue', label: 'Revenue', actual: income, display: money(income), target: null, floor: null, trend: ((payload && payload.months) || []).map(function (row) { return num(row.income); }), note: 'Latest month in the QuickBooks monthly P&L. No monthly revenue target is stored.' },
      { key: 'gross_profit', label: 'Gross margin $', actual: num(month.gross_profit), display: money(num(month.gross_profit)), target: null, floor: null, trend: ((payload && payload.months) || []).map(function (row) { return num(row.gross_profit); }), note: 'Gross profit dollars for the same month.' },
      { key: 'gross_margin', label: 'Gross margin %', actual: num(month.gm_pct), display: pct(num(month.gm_pct)), target: t.gross_margin && t.gross_margin.target, floor: t.gross_margin && t.gross_margin.floor, trend: ((payload && payload.months) || []).map(function (row) { return num(row.gm_pct); }), note: 'Target and floor come from the Command Center KPI targets.' },
      { key: 'net_profit', label: profitMode === 'after_debt' ? 'After debt service (B)' : 'Operating (A)', actual: profit, display: money(profit), target: null, floor: null, trend: ((payload && payload.months) || []).map(function (row) { return num(profitMode === 'after_debt' ? row.after_debt_service : (row.adjusted_earnings != null ? row.adjusted_earnings : row.net_operating_income)); }), note: (profitMode === 'after_debt' ? 'B is operating A minus estimated principal. Interest is already in operating income. Principal is a month-end balance-drop estimate.' : 'A is net operating income plus the Trailblazers add-back.') + (profitPct == null ? '' : ' This is ' + pct(profitPct) + ' of monthly income.') },
      { key: 'cash', label: 'Cash on hand', actual: cash, display: money(cash), target: t.cash_on_hand && t.cash_on_hand.target, floor: t.cash_on_hand && t.cash_on_hand.floor, trend: cashRows.map(function (row) { return num(row.cash_driven); }), note: 'QuickBooks book balance, unreconciled.' + (amber == null ? '' : ' Amber tracker bank balance: ' + money(amber) + '.') + ' Trailblazers cash is left out.' },
      { key: 'labor', label: 'Labor % of sales', actual: num(month.labor_pct), display: pct(num(month.labor_pct)), target: t.labor_pct_sales && t.labor_pct_sales.target, floor: t.labor_pct_sales && t.labor_pct_sales.floor, reverse: true, trend: ((payload && payload.months) || []).map(function (row) { return num(row.labor_pct); }), note: 'Monthly labor percent. Weekly labor swings because payroll posts every other week. Stored weeks: ' + laborWeeks.map(function (v) { return v == null ? '—' : pct(v); }).join(', ') + '.' },
      { key: 'ar', label: 'AR days', actual: num(payload && payload.ar_days), display: num(payload && payload.ar_days) == null ? '—' : String(num(payload.ar_days)), target: t.ar_days && t.ar_days.target, floor: t.ar_days && t.ar_days.floor, reverse: true, trend: [num(payload && payload.ar_days)], note: 'Current AR days from the QuickBooks pull. A weekly AR history is not stored.' }
    ];
  }

  function sixSeries(payload, item) {
    var months = (payload && payload.months) || [];
    if (item.field === 'cash') {
      var rows = (payload && payload.cash) || [];
      return {
        labels: rows.map(function (row) { return row.week_of; }),
        values: rows.map(function (row) { return num(row.cash_driven); })
      };
    }
    if (item.field === 'ar') {
      return { labels: ['Current'], values: [num(payload && payload.ar_days)] };
    }
    return {
      labels: months.map(function (row) { return row.month; }),
      values: months.map(function (row) {
        if (item.field === 'adjusted_earnings' && row.adjusted_earnings == null) return num(row.net_operating_income);
        return num(row[item.field]);
      })
    };
  }

  function renderSix(payload, targets) {
    var cards = SIX.map(function (item, index) {
      return '<div class="chart-card" data-fin-six="' + item.key + '"><div class="chart-title"><span>' + esc(item.label) + '</span></div><div class="chart-wrap"><canvas id="fin-six-' + index + '"></canvas></div></div>';
    }).join('');
    return '<div class="chart-grid" data-fin-six-grid>' + cards + '</div>';
  }

  function drawSix(payload, targets) {
    if (!root.Chart || !root.document) return;
    Object.keys(sixCharts).forEach(function (id) { sixCharts[id].destroy(); });
    sixCharts = {};
    var color = '#39FF14';
    SIX.forEach(function (item, index) {
      var canvas = root.document.getElementById('fin-six-' + index);
      if (!canvas) return;
      var series = sixSeries(payload, item);
      var kpi = targets && targets[item.key] ? targets[item.key] : {};
      var target = kpi.target;
      sixCharts[item.key] = new root.Chart(canvas, {
        type: 'line',
        data: {
          labels: series.labels,
          datasets: [
            { label: item.label, data: series.values, borderColor: color, backgroundColor: color + '22', tension: 0.3, fill: true, spanGaps: false },
            { label: 'Target', data: series.labels.map(function () { return target == null ? null : target; }), borderColor: '#7c3aed', borderDash: [4, 3], pointRadius: 0 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: '#8FA8A0', font: { size: 10 } } } },
          scales: {
            x: { ticks: { color: '#8FA8A0' }, grid: { color: 'rgba(255,255,255,.05)' } },
            y: { ticks: { color: '#8FA8A0' }, grid: { color: 'rgba(255,255,255,.05)' } }
          }
        }
      });
    });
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
      '<button type="button" class="fin-tab' + (profitMode === 'operating' ? ' active' : '') + '" data-fin-profit="operating">Operating (A)</button>' +
      '<button type="button" class="fin-tab' + (profitMode === 'after_debt' ? ' active' : '') + '" data-fin-profit="after_debt">After debt service (B)</button></div>' +
      '<p class="sec-sub">Month ' + esc(month.month) + ', QuickBooks through ' + esc(payload.as_of || 'the latest pull') + '. Weekly net income is the week figure. The plain net profit field is trailing 90 days. Cash is the QuickBooks book balance, unreconciled.</p>' +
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
    var targets = targetsFromKpis();
    host.innerHTML = renderSix(cache, targets) + render(cache, targets, mode);
    drawSix(cache, targets);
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
    SIX: SIX,
    buildCards: buildCards,
    render: render,
    renderSix: renderSix,
    sixSeries: sixSeries,
    rollWeeks: rollWeeks,
    amberBank: amberBank,
    open: open,
    status: status
  };
});
