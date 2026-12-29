/* Command Center home scorecard.
   Weekly team numbers come from l10_scorecard_weeks, the same read the L10 scorecard uses.
   Finance rows stay behind the existing finance section check. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCHome = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  var WEEKS = ['w1', 'w2', 'w3', 'w4'];
  var L10_TRACKER = 'https://richolson7.github.io/driven-L10/index.html#tasks';
  var HEADLINES = [
    { key: 'revenue_weekly', label: 'Weekly revenue', kind: 'money', target: 115000 },
    { key: 'quote_close_rate', label: 'Close rate', kind: 'pct', target: 30 },
    { key: 'vendor_performance', label: 'Vendor performance', kind: 'pct', target: 95, needsVendorDates: true },
    { key: 'cash_on_hand', label: 'Cash on hand', kind: 'money', target: 150000, finance: true }
  ];
  var SALES = [
    { key: 'revenue_weekly', label: 'Revenue ($)', kind: 'money', target: 115000 },
    { key: 'sales_by_week', label: 'Sales by Week ($)', kind: 'money', target: 115000 },
    { key: 'rigid_sales', label: 'Rigid Sales ($)', kind: 'money', target: 50000 },
    { key: 'flexible_sales', label: 'Flexible Sales ($)', kind: 'money', target: 500000 },
    { key: 'pallets_sales', label: 'Pallets Sales ($)', kind: 'money', target: 800000 },
    { key: 'commission_freight', label: 'Commission/Freight ($)', kind: 'money', target: 50000 },
    { key: 'pipeline', label: 'Pipeline ($)', kind: 'money', target: 1000000 },
    { key: 'quote_close_rate', label: 'Close Rate %', kind: 'pct', target: 30 },
    { key: 'open_quotes', label: 'Open Quotes >48hrs', kind: 'num', target: 5 },
    { key: 'new_opportunities', label: 'New Opportunities', kind: 'num', target: 5 },
    { key: 'wins', label: 'Wins', kind: 'num', target: 3 },
    { key: 'losses', label: 'Losses', kind: 'num', target: 1 },
    { key: 'quote_time', label: 'Avg Quote Time (hrs)', kind: 'num', target: 4 }
  ];
  var OPS = [
    { key: 'quote_time', label: 'Quote Time (hrs)', kind: 'num', target: 4 },
    { key: 'fulfillment_time', label: 'Order Fulfillment %', kind: 'pct', target: 95 },
    { key: 'vendor_performance', label: 'Vendor Performance %', kind: 'pct', target: 95, needsVendorDates: true },
    { key: 'on_time_delivery', label: 'On Time Delivery %', kind: 'pct', target: 95 },
    { key: 'ar_days', label: 'A/R Days', kind: 'num', target: 28 }
  ];
  var FINANCE = [
    { key: 'cash_on_hand', label: 'Cash on hand ($)', kind: 'money', target: 150000 },
    { key: 'net_profit', label: 'Net profit ($)', kind: 'money', target: 15000 },
    { key: 'gross_margin', label: 'Gross margin %', kind: 'pct', target: 30 },
    { key: 'labor_pct_sales', label: 'Labor % of sales', kind: 'pct', target: 10 }
  ];

  var charts = {};

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function num(value) {
    if (value == null || value === '') return null;
    var n = Number(value);
    return isFinite(n) ? n : null;
  }

  function seriesFrom(source, key) {
    return WEEKS.map(function (week) { return num(source && source[key + '_' + week]); });
  }

  function latest(values) {
    for (var i = values.length - 1; i >= 0; i--) {
      if (values[i] != null) return values[i];
    }
    return null;
  }

  function format(value, kind) {
    if (value == null) return 'No data yet';
    if (kind === 'money') return '$' + Math.round(value).toLocaleString('en-US');
    if (kind === 'pct') return (Math.round(value * 10) / 10) + '%';
    return String(Math.round(value * 10) / 10);
  }

  function vendorHasDates(rows) {
    return (Array.isArray(rows) ? rows : []).some(function (row) {
      return Number(row.promised_count) > 0 || Number(row.received_count) > 0 || Number(row.po_date_count) > 0;
    });
  }

  function sourceFor(item, model) {
    if (item.finance || FINANCE.some(function (row) { return row.key === item.key; })) return model.financeWeeks || {};
    return model.weeks || {};
  }

  function missingVendor(item, model) {
    return item.needsVendorDates && model.vendorDates !== true;
  }

  function tile(item, values, missing) {
    var current = missing ? null : latest(values);
    var shown = missing || current == null ? 'No data yet' : format(current, item.kind);
    return '<article class="chart-card home-tile" data-home-tile="' + esc(item.key) + '">' +
      '<div class="chart-title"><span>' + esc(item.label) + '</span></div>' +
      '<div class="sum-num" data-home-value="' + esc(item.key) + '">' + esc(shown) + '</div>' +
      (missing
        ? '<p class="home-empty">No data yet. Vendor purchase orders do not have PO dates, promised dates, or received dates.</p>'
        : '<div class="chart-wrap"><canvas id="home-lead-' + esc(item.key) + '"></canvas></div>') +
      '</article>';
  }

  function graphCard(item, values, missing, prefix) {
    var current = missing ? null : latest(values);
    var shown = missing || current == null ? 'No data yet' : format(current, item.kind);
    return '<article class="chart-card" data-home-graph="' + esc(item.key) + '">' +
      '<div class="chart-title"><span>' + esc(item.label) + '</span><span>' + esc(shown) + '</span></div>' +
      (missing
        ? '<p class="home-empty">No data yet</p>'
        : '<div class="chart-wrap"><canvas id="' + esc(prefix + item.key) + '"></canvas></div>') +
      '</article>';
  }

  function dataTable(title, items, model, financeSource) {
    var rows = items.map(function (item) {
      var missing = missingVendor(item, model);
      var values = seriesFrom(financeSource ? (model.financeWeeks || {}) : sourceFor(item, model), item.key);
      var cells = values.map(function (value) {
        return '<td>' + esc(missing || value == null ? 'No data yet' : format(value, item.kind)) + '</td>';
      }).join('');
      return '<tr><td>' + esc(item.label) + '</td><td>' + esc(String(item.target)) + '</td>' + cells + '</tr>';
    }).join('');
    return '<div class="kpi-section"><div class="kpi-sec-hdr"><div class="kpi-sec-name">' + esc(title) + '</div></div>' +
      '<div class="path-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Metric</th><th>Target</th><th>W1</th><th>W2</th><th>W3</th><th>W4</th></tr></thead><tbody>' +
      rows + '</tbody></table></div></div>';
  }

  function render(model) {
    var finance = model.finance === true;
    var vendorMissing = model.vendorDates !== true;
    var headlines = HEADLINES.filter(function (item) { return finance || !item.finance; });
    var lead = headlines.map(function (item) {
      var missing = item.needsVendorDates && vendorMissing;
      var values = item.finance ? seriesFrom(model.financeWeeks || {}, item.key) : seriesFrom(model.weeks || {}, item.key);
      return tile(item, values, missing);
    }).join('');

    var sales = SALES.map(function (item) {
      return graphCard(item, seriesFrom(model.weeks || {}, item.key), false, 'home-sales-');
    }).join('');
    var ops = OPS.map(function (item) {
      return graphCard(item, seriesFrom(model.weeks || {}, item.key), missingVendor(item, model), 'home-ops-');
    }).join('');
    var financeGraphs = finance
      ? FINANCE.map(function (item) { return graphCard(item, seriesFrom(model.financeWeeks || {}, item.key), false, 'home-fin-'); }).join('')
      : '';

    return '<div data-home-scorecard>' +
      '<div class="sec-title">Scorecard</div>' +
      '<p class="sec-sub">Graphs come first. Each graph shows the last four saved weeks. The solid line is the weekly number. The purple dashed line is the target. A week that was never entered is left blank, not drawn as zero. The team graphs are sales, wins, ops, and A/R days. Cash, net profit, gross margin, and labor stay with Rich, Dan, and Josh. Tasks live on the <a href="' + L10_TRACKER + '">L10 Task Tracker</a>.</p>' +
      '<div class="home-lead" data-home-lead>' + lead + '</div>' +
      '<div class="sec-title">Sales graphs</div>' +
      '<div class="chart-grid">' + sales + '</div>' +
      '<div class="sec-title">Ops graphs</div>' +
      '<div class="chart-grid">' + ops + '</div>' +
      (finance
        ? '<div data-home-finance><div class="sec-title">Finance graphs</div><p class="sec-sub">Cash, net profit, gross margin, and labor stay with Rich, Dan, and Josh.</p><div class="chart-grid">' + financeGraphs + '</div></div>'
        : '') +
      '<div class="sec-title">Scorecard data</div>' +
      '<p class="sec-sub">Weekly numbers for the graphs above.</p>' +
      dataTable('Sales', SALES, model, false) +
      dataTable('Ops', OPS, model, false) +
      (finance ? '<div class="sec-title">Finance</div><p class="sec-sub">Cash, net profit, gross margin, and labor stay with Rich, Dan, and Josh.</p>' + dataTable('Finance', FINANCE, model, true) : '') +
      '</div>';
  }

  function draw(canvas, labels, values, target, label) {
    if (!canvas || !root.Chart) return;
    charts[canvas.id] = new root.Chart(canvas, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          { label: label, data: values, borderColor: '#87FC60', backgroundColor: '#87FC6022', tension: 0.3, fill: true, spanGaps: false },
          { label: 'Target', data: labels.map(function () { return target == null ? null : target; }), borderColor: '#7c3aed', borderDash: [4, 3], pointRadius: 0 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { labels: { color: '#C6C6CA', font: { size: 10 } } } },
        scales: {
          x: { ticks: { color: '#C6C6CA' }, grid: { color: 'rgba(255,255,255,.05)' } },
          y: { ticks: { color: '#C6C6CA' }, grid: { color: 'rgba(255,255,255,.05)' } }
        }
      }
    });
  }

  function drawAll(model) {
    Object.keys(charts).forEach(function (id) { charts[id].destroy(); });
    charts = {};
    if (!root.document) return;
    var labels = WEEKS.map(function (week) {
      var day = model.weeks && model.weeks.slot_weeks && model.weeks.slot_weeks[week];
      return day || week.toUpperCase();
    });
    HEADLINES.forEach(function (item) {
      if (missingVendor(item, model)) return;
      if (item.finance && !model.finance) return;
      var lead = root.document.getElementById('home-lead-' + item.key);
      if (lead) draw(lead, labels, seriesFrom(sourceFor(item, model), item.key), item.target, item.label);
    });
    [['home-sales-', SALES, false], ['home-ops-', OPS, false], ['home-fin-', model.finance ? FINANCE : [], true]].forEach(function (group) {
      group[1].forEach(function (item) {
        if (missingVendor(item, model)) return;
        var canvas = root.document.getElementById(group[0] + item.key);
        if (!canvas) return;
        var source = group[2] ? (model.financeWeeks || {}) : (model.weeks || {});
        draw(canvas, labels, seriesFrom(source, item.key), item.target, item.label);
      });
    });
  }

  function load(db, finance) {
    var jobs = [
      db.rpc('l10_scorecard_weeks'),
      db.rpc('cc_ops_vendors')
    ];
    if (finance) {
      jobs.push(db.from('dashboard_data').select('week_data').eq('id', 'driven_cmd').maybeSingle());
    }
    return Promise.all(jobs).then(function (results) {
      var weeks = results[0] && !results[0].error ? (results[0].data || {}) : {};
      var vendors = results[1] && !results[1].error ? (results[1].data || []) : [];
      var financeWeeks = {};
      if (finance && results[2] && !results[2].error && results[2].data) financeWeeks = results[2].data.week_data || {};
      return {
        weeks: weeks,
        financeWeeks: financeWeeks,
        finance: finance === true,
        vendorDates: vendorHasDates(vendors)
      };
    });
  }

  function open(db, options) {
    var host = root.document && root.document.getElementById((options && options.host) || 'dash-content');
    if (!host) return Promise.resolve();
    var finance = !!(options && options.finance);
    host.innerHTML = '<p class="cc-empty">Loading the scorecard…</p>';
    if (!db) {
      host.innerHTML = '<p class="cc-empty">The scorecard loads after sign-in.</p>';
      return Promise.resolve();
    }
    return load(db, finance).then(function (model) {
      if (finance && options && options.weekData && !Object.keys(model.financeWeeks).length) {
        model.financeWeeks = options.weekData;
      }
      host.innerHTML = render(model);
      drawAll(model);
    }).catch(function () {
      host.innerHTML = '<p class="cc-empty">The scorecard did not load.</p>';
    });
  }

  return {
    HEADLINES: HEADLINES,
    SALES: SALES,
    OPS: OPS,
    FINANCE: FINANCE,
    L10_TRACKER: L10_TRACKER,
    seriesFrom: seriesFrom,
    vendorHasDates: vendorHasDates,
    render: render,
    load: load,
    open: open
  };
});
