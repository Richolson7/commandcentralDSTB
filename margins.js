/* Driven Margins & Concentration.
   Reads fin_margin_portal_read() only. Does not write.
   Figures stay in the database. This file has no customer list and no dollars. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCMargins = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  var TARGET = 30;
  var PRODUCT_FLOOR = 10000;
  var COSTED_FLOOR = 0.5;
  var charts = {};
  var ticket = 0;
  var CAT_COLOR = {
    film: '#6CC4FF',
    custom: '#39FF14',
    standard: '#5CB800',
    bags: '#C6FF4D',
    used: '#FFB800',
    gaylord: '#FF8A00',
    commission: '#C9A6FF',
    other: '#8FA8A0',
    strapping: '#FF7A90'
  };
  var FALLBACK = ['#39FF14', '#6CC4FF', '#FFB800', '#C9A6FF', '#FF7A90', '#5EEAD4', '#FF8A00', '#C6FF4D'];

  function num(value) {
    if (value === null || value === undefined || value === '') return null;
    var n = typeof value === 'number' ? value : parseFloat(value);
    return isFinite(n) ? n : null;
  }

  function sum(rows, key) {
    return (rows || []).reduce(function (total, row) {
      return total + (num(row && row[key]) || 0);
    }, 0);
  }

  function monthKey(value) {
    return String(value || '').slice(0, 10);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function titleCase(value) {
    var text = String(value || '');
    if (!text) return '—';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function utcDate(key) {
    return new Date(monthKey(key) + 'T12:00:00Z');
  }

  function longMonth(key) {
    if (!key) return '—';
    return new Intl.DateTimeFormat('en-US', {
      month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(utcDate(key));
  }

  function shortMonth(key, partial) {
    if (!key) return '—';
    var text = new Intl.DateTimeFormat('en-US', {
      month: 'short', year: '2-digit', timeZone: 'UTC'
    }).format(utcDate(key));
    return partial ? text + '*' : text;
  }

  function fmtDay(value) {
    var key = monthKey(value);
    if (!key) return '—';
    var d = new Date(key + 'T12:00:00Z');
    if (isNaN(d.getTime())) return String(value);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
    }).format(d);
  }

  function fmtWhen(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short'
    }).format(d) + ' CT';
  }

  function money(value) {
    var n = num(value);
    if (n === null) return '—';
    var body = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
    return (n < 0 ? '-$' : '$') + body;
  }

  function pct(value, digits) {
    var n = num(value);
    if (n === null) return '—';
    return n.toLocaleString('en-US', {
      minimumFractionDigits: digits == null ? 1 : digits,
      maximumFractionDigits: digits == null ? 1 : digits
    }) + '%';
  }

  function hhiText(value) {
    var n = num(value);
    if (n === null) return '—';
    return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  function countText(value) {
    var n = num(value);
    if (n === null) return '—';
    return Math.round(n).toLocaleString('en-US');
  }

  function gmOf(gp, costed) {
    if (!costed) return null;
    return 100 * gp / costed;
  }

  function roll(rows) {
    var revenue = sum(rows, 'revenue');
    var costed = sum(rows, 'costed_revenue');
    var cost = sum(rows, 'cost');
    var gp = sum(rows, 'gp');
    var orders = sum(rows, 'orders');
    return {
      revenue: revenue,
      costed: costed,
      cost: cost,
      gp: gp,
      gm: gmOf(gp, costed),
      costedPct: revenue ? (100 * costed / revenue) : null,
      orders: orders
    };
  }

  function byMonth(rows, key) {
    var grouped = {};
    (rows || []).forEach(function (row) {
      var month = monthKey(row && row[key || 'month']);
      if (!month) return;
      if (!grouped[month]) grouped[month] = [];
      grouped[month].push(row);
    });
    return grouped;
  }

  function namesOf(payload) {
    var list = payload && payload.best3_names;
    if (!Array.isArray(list)) return [];
    return list.map(function (name) { return String(name || '').trim(); }).filter(Boolean);
  }

  function joinNames(names) {
    if (!names.length) return 'Best three';
    if (names.length === 1) return names[0];
    if (names.length === 2) return names[0] + ' and ' + names[1];
    return names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
  }

  function over30(row, target) {
    var productRevenue = num(row && row.product_revenue);
    var productCosted = num(row && row.product_costed_revenue);
    var productGp = num(row && row.product_gp);
    if (productRevenue === null || productCosted === null || productGp === null) return false;
    return productRevenue >= PRODUCT_FLOOR
      && productCosted > 0
      && productCosted >= COSTED_FLOOR * productRevenue
      && productGp >= (target / 100) * productCosted;
  }

  function mixText(mix) {
    var entries = Object.keys(mix || {}).map(function (key) {
      return { key: key, value: num(mix[key]) };
    }).filter(function (row) {
      return row.value !== null && row.value >= 1;
    });
    entries.sort(function (a, b) { return b.value - a.value || a.key.localeCompare(b.key); });
    if (!entries.length) return '—';
    return entries.map(function (row) {
      return titleCase(row.key) + ' ' + Math.round(row.value) + '%';
    }).join(' · ');
  }

  function build(payload) {
    var source = payload || {};
    var target = num(source.target_gm_pct);
    if (target === null) target = TARGET;
    var categories = source.category_monthly || [];
    var concentration = source.concentration_monthly || [];
    var categoryTtm = source.category_ttm || [];
    var concentrationTtm = source.concentration_ttm || [];
    var customers = source.customer_ttm || [];
    var catByMonth = byMonth(categories);
    var concByMonth = byMonth(concentration);
    var ttmByMonth = byMonth(categoryTtm);
    var concTtmByMonth = byMonth(concentrationTtm);
    var keys = {};
    Object.keys(catByMonth).concat(Object.keys(concByMonth)).forEach(function (key) { keys[key] = true; });
    var months = Object.keys(keys).sort();
    var full = months.filter(function (key) {
      var row = (concByMonth[key] || [])[0];
      if (row) return !row.is_partial;
      return !(catByMonth[key] || []).some(function (item) { return item.is_partial; });
    });
    var anchor = monthKey(source.anchor_month) || full[full.length - 1] || months[months.length - 1] || '';
    var anchorPartial = false;
    if (anchor) {
      var anchorConc = (concByMonth[anchor] || [])[0];
      anchorPartial = anchorConc ? !!anchorConc.is_partial : (catByMonth[anchor] || []).some(function (item) { return item.is_partial; });
    }
    var timeline = months.map(function (key) {
      var row = (concByMonth[key] || [])[0];
      var partial = row ? !!row.is_partial : (catByMonth[key] || []).some(function (item) { return item.is_partial; });
      var through = row && row.through_date;
      if (!through) {
        var dated = (catByMonth[key] || []).map(function (item) { return item.through_date; }).filter(Boolean).sort();
        through = dated[dated.length - 1] || null;
      }
      return { key: key, partial: partial, through: through, label: shortMonth(key, partial) };
    });

    function headline(concRow, rolled, label) {
      return {
        label: label,
        revenue: concRow && num(concRow.total_revenue) !== null ? num(concRow.total_revenue) : rolled.revenue,
        gm: rolled.gm,
        gp: rolled.gp,
        top3: concRow ? num(concRow.top3_share) : null,
        hhi: concRow ? num(concRow.hhi) : null,
        over30: concRow ? num(concRow.customers_over_30pct) : null
      };
    }

    var monthRoll = roll(catByMonth[anchor] || []);
    var ttmRoll = roll(ttmByMonth[anchor] || []);
    var monthConc = (concByMonth[anchor] || [])[0] || null;
    var ttmConc = (concTtmByMonth[anchor] || [])[0] || null;
    var catNames = {};
    categories.forEach(function (row) { if (row && row.category) catNames[row.category] = true; });
    categoryTtm.forEach(function (row) { if (row && row.category) catNames[row.category] = true; });
    var catList = Object.keys(catNames).sort(function (a, b) {
      return sum(categories.filter(function (row) { return row.category === b; }), 'revenue')
        - sum(categories.filter(function (row) { return row.category === a; }), 'revenue')
        || a.localeCompare(b);
    });

    var categoryRows = (ttmByMonth[anchor] || []).map(function (row) {
      var rolled = roll([row]);
      return {
        category: row.category,
        revenue: rolled.revenue,
        costed: rolled.costed,
        cost: rolled.cost,
        gp: rolled.gp,
        gm: num(row.gm_pct) !== null ? num(row.gm_pct) : rolled.gm,
        costedPct: num(row.costed_pct) !== null ? num(row.costed_pct) : rolled.costedPct,
        orders: rolled.orders
      };
    }).sort(function (a, b) {
      return b.gp - a.gp || String(a.category).localeCompare(String(b.category));
    });

    var customerRows = customers.filter(function (row) {
      return !anchor || monthKey(row.month) === anchor;
    }).map(function (row) {
      return {
        customer: row.customer || 'Unknown',
        revenue: num(row.revenue) || 0,
        gp: num(row.gp) || 0,
        gm: num(row.gm_pct),
        costedPct: num(row.costed_pct),
        orders: num(row.orders) || 0,
        mix: mixText(row.mix),
        over30: over30(row, target)
      };
    }).sort(function (a, b) {
      return b.gp - a.gp || a.customer.localeCompare(b.customer);
    });

    var best3 = {
      names: namesOf(source),
      revShare: ttmConc ? num(ttmConc.best3_rev_share) : null,
      productGpShare: ttmConc ? num(ttmConc.best3_product_gp_share) : null
    };

    var partial = timeline.filter(function (month) { return month.partial && month.key !== anchor; }).pop() || null;
    if (!partial && source.partial_month) {
      partial = {
        key: monthKey(source.partial_month),
        through: source.partial_through || null,
        partial: true,
        label: shortMonth(source.partial_month, true)
      };
    }

    return {
      empty: !months.length,
      target: target,
      refreshedAt: source.refreshed_at || null,
      anchor: anchor,
      anchorPartial: anchorPartial,
      anchorLabel: longMonth(anchor),
      partial: partial,
      timeline: timeline,
      gmMonthly: timeline.map(function (month) { return roll(catByMonth[month.key] || []).gm; }),
      gmTtm: timeline.map(function (month) { return roll(ttmByMonth[month.key] || []).gm; }),
      categories: catList,
      categoryGm: catList.map(function (name) {
        return timeline.map(function (month) {
          var row = (catByMonth[month.key] || []).filter(function (item) { return item.category === name; })[0];
          if (!row) return null;
          var stored = num(row.gm_pct);
          if (stored !== null) return stored;
          return gmOf(num(row.gp) || 0, num(row.costed_revenue) || 0);
        });
      }),
      categoryRevenue: catList.map(function (name) {
        return timeline.map(function (month) {
          var row = (catByMonth[month.key] || []).filter(function (item) { return item.category === name; })[0];
          return row ? (num(row.revenue) || 0) : 0;
        });
      }),
      top1: timeline.map(function (month) {
        var row = (concByMonth[month.key] || [])[0];
        return row ? num(row.top1_share) : null;
      }),
      top3: timeline.map(function (month) {
        var row = (concByMonth[month.key] || [])[0];
        return row ? num(row.top3_share) : null;
      }),
      top5: timeline.map(function (month) {
        var row = (concByMonth[month.key] || [])[0];
        return row ? num(row.top5_share) : null;
      }),
      hhi: timeline.map(function (month) {
        var row = (concByMonth[month.key] || [])[0];
        return row ? num(row.hhi) : null;
      }),
      monthHeadline: headline(monthConc, monthRoll, (anchorPartial ? 'Partial · ' : '') + longMonth(anchor)),
      ttmHeadline: headline(ttmConc, ttmRoll, 'Trailing 12 months through ' + longMonth(anchor)),
      categoryRows: categoryRows,
      customerRows: customerRows,
      best3: best3
    };
  }

  function gmClass(value, target) {
    if (num(value) === null) return 'na';
    if (value < 0) return 'breach';
    if (value < target) return 'warn';
    return '';
  }

  function card(value, label, tone) {
    var cardCls = tone === 'warn' ? ' amber' : tone === 'breach' ? ' red' : '';
    var numCls = tone ? ' ' + tone : '';
    return '<div class="sum-card' + cardCls + '"><div class="sum-num' + numCls + '">' + value + '</div><div class="sum-lbl">' + esc(label) + '</div></div>';
  }

  function metricRow(row, target) {
    var tone = gmClass(row.gm, target);
    return '<div class="margin-summary summary-grid">' +
      card(money(row.revenue), 'Revenue', '') +
      card(pct(row.gm), 'Costed GM %', tone) +
      card(money(row.gp), 'Gross profit', gmClass(row.gp, 0) === 'breach' ? 'breach' : '') +
      card(pct(row.top3), 'Top-3 customer share', '') +
      card(hhiText(row.hhi), 'HHI', '') +
      card(countText(row.over30), 'Accounts over 30% GM', '') +
      '</div>';
  }

  function statusText(model) {
    if (model.empty) return 'No margin months are loaded yet.';
    var bits = [];
    if (model.refreshedAt) bits.push('Refreshed ' + fmtWhen(model.refreshedAt));
    bits.push('Headlines and tables use ' + model.anchorLabel + (model.anchorPartial ? ', which is still partial' : ', the latest full month'));
    if (model.partial) {
      var through = model.partial.through ? ' through ' + fmtDay(model.partial.through) : '';
      bits.push(longMonth(model.partial.key) + ' is partial' + through + ' and stays on the charts');
    }
    return bits.join('. ') + '.';
  }

  function best3Text(model) {
    if (!model.best3 || (model.best3.revShare === null && model.best3.productGpShare === null)) return '';
    return '<div class="path-card" data-best3><p><b>' + esc(joinNames(model.best3.names)) + '</b> are ' +
      esc(pct(model.best3.revShare)) + ' of trailing revenue and ' +
      esc(pct(model.best3.productGpShare)) + ' of trailing product gross profit.</p></div>';
  }

  function categoryTable(rows, target) {
    if (!rows.length) return '<p class="cc-empty">No trailing category totals for this month.</p>';
    var body = rows.map(function (row) {
      var hot = num(row.gm) !== null && row.gm >= target;
      return '<tr' + (hot ? ' class="margin-hot" data-margin-hot' : '') + '>' +
        '<td>' + esc(titleCase(row.category)) + '</td>' +
        '<td class="num">' + money(row.revenue) + '</td>' +
        '<td class="num">' + money(row.costed) + '</td>' +
        '<td class="num">' + money(row.cost) + '</td>' +
        '<td class="num">' + money(row.gp) + '</td>' +
        '<td class="num">' + pct(row.gm) + '</td>' +
        '<td class="num">' + pct(row.costedPct) + '</td>' +
        '<td class="num">' + countText(row.orders) + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="path-table-wrap"><table class="path-table" data-category-table><thead><tr>' +
      '<th>Category</th><th>Revenue</th><th>Costed revenue</th><th>Cost</th><th>GP</th><th>GM %</th><th>Costed %</th><th>Orders</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function customerTable(rows) {
    if (!rows.length) return '<p class="cc-empty">No trailing customer totals for this month.</p>';
    var body = rows.map(function (row) {
      return '<tr' + (row.over30 ? ' class="margin-hot" data-margin-hot' : '') + '>' +
        '<td>' + esc(row.customer) + (row.over30 ? ' <span class="cc-tag protect">30%+</span>' : '') + '</td>' +
        '<td class="num">' + money(row.revenue) + '</td>' +
        '<td class="num">' + money(row.gp) + '</td>' +
        '<td class="num">' + pct(row.gm) + '</td>' +
        '<td class="num">' + pct(row.costedPct) + '</td>' +
        '<td class="num">' + countText(row.orders) + '</td>' +
        '<td class="margin-mix">' + esc(row.mix) + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="path-table-wrap"><table class="path-table" data-customer-table><thead><tr>' +
      '<th>Customer</th><th>Revenue</th><th>GP</th><th>GM %</th><th>Costed %</th><th>Orders</th><th>Mix</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function chartCard(id, title) {
    return '<div class="chart-card"><div class="chart-title"><span>' + esc(title) + '</span></div><div class="chart-wrap tall"><canvas id="' + id + '"></canvas></div></div>';
  }

  function notes(model) {
    return '<div class="path-card margin-notes" data-margin-notes><p>Margins compare product cost with the invoice price. Own-truck delivery cost is not in the cost, about 5 points on a 100-mile load. Costed-line gross margin runs about 3 points above the QuickBooks P&amp;L. The books refresh monthly.</p>' +
      '<p>The dashed line is the ' + esc(String(model.target)) + '% gross-margin target. A starred month is partial. Headlines and both tables leave that month out and use the latest full month. Accounts over 30% GM counts customers with product gross margin of at least 30%, at least $10,000 of product revenue, and at least half of that product revenue costed. Those customer rows are highlighted.</p></div>';
  }

  function html(model) {
    if (!model || model.empty) {
      return '<p class="cc-empty">No margin months are loaded yet.</p>';
    }
    return '<p class="sec-sub" data-margin-status>' + esc(statusText(model)) + '</p>' +
      '<div class="kpi-sec-hdr"><div class="kpi-sec-name">' + esc(model.monthHeadline.label) + '</div></div>' +
      '<div data-month-metrics>' + metricRow(model.monthHeadline, model.target) + '</div>' +
      '<div class="kpi-sec-hdr"><div class="kpi-sec-name">' + esc(model.ttmHeadline.label) + '</div></div>' +
      '<div data-ttm-metrics>' + metricRow(model.ttmHeadline, model.target) + '</div>' +
      '<div class="chart-grid" data-margin-charts>' +
        chartCard('margin-gm', 'Costed GM %') +
        chartCard('margin-cat-gm', 'GM % by category') +
        chartCard('margin-cat-rev', 'Revenue by category') +
        chartCard('margin-conc', 'Concentration') +
      '</div>' +
      '<p class="sec-sub">Starred months are partial. Triangles mark that month on costed GM. The purple dashed line is the ' + esc(String(model.target)) + '% target.</p>' +
      '<div class="kpi-sec-hdr"><div class="kpi-sec-name">Categories · trailing 12 months</div></div>' +
      categoryTable(model.categoryRows, model.target) +
      '<div class="kpi-sec-hdr" style="margin-top:16px"><div class="kpi-sec-name">Customers · trailing 12 months</div></div>' +
      best3Text(model) +
      customerTable(model.customerRows) +
      notes(model);
  }

  function axisColor() {
    return { ticks: { color: '#8FA8A0' }, grid: { color: 'rgba(255,255,255,.05)' } };
  }

  function baseOptions(extra) {
    var options = {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#8FA8A0', font: { size: 10 }, boxWidth: 10 } } },
      scales: {
        x: axisColor(),
        y: Object.assign({ ticks: { color: '#8FA8A0' }, grid: { color: 'rgba(255,255,255,.05)' } }, extra || {})
      }
    };
    return options;
  }

  function colorFor(name, index) {
    return CAT_COLOR[name] || FALLBACK[index % FALLBACK.length];
  }

  function destroy() {
    Object.keys(charts).forEach(function (id) {
      try { charts[id].destroy(); } catch (err) { /* canvas already gone */ }
    });
    charts = {};
  }

  function draw(model) {
    destroy();
    if (!model || model.empty || typeof Chart !== 'function') return;
    var labels = model.timeline.map(function (month) { return month.label; });
    var partialFlags = model.timeline.map(function (month) { return month.partial; });
    var gm = document.getElementById('margin-gm');
    if (gm) {
      charts['margin-gm'] = new Chart(gm, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [
            {
              label: 'Monthly costed GM',
              data: model.gmMonthly,
              borderColor: '#39FF14',
              backgroundColor: 'rgba(57,255,20,.12)',
              tension: 0.25,
              spanGaps: false,
              pointRadius: partialFlags.map(function (partial) { return partial ? 6 : 3; }),
              pointStyle: partialFlags.map(function (partial) { return partial ? 'triangle' : 'circle'; }),
              pointBackgroundColor: partialFlags.map(function (partial) { return partial ? '#FFB800' : '#39FF14'; })
            },
            {
              label: 'Trailing 12-month GM',
              data: model.gmTtm,
              borderColor: '#E8EDE8',
              borderDash: [6, 4],
              borderWidth: 2,
              tension: 0.25,
              spanGaps: false,
              pointRadius: 0
            },
            {
              label: model.target + '% target',
              data: labels.map(function () { return model.target; }),
              borderColor: '#7c3aed',
              borderDash: [6, 4],
              pointRadius: 0,
              borderWidth: 1.5
            }
          ]
        },
        options: baseOptions({ min: 0 })
      });
    }
    var catGm = document.getElementById('margin-cat-gm');
    if (catGm) {
      charts['margin-cat-gm'] = new Chart(catGm, {
        type: 'line',
        data: {
          labels: labels,
          datasets: model.categories.map(function (name, index) {
            return {
              label: titleCase(name),
              data: model.categoryGm[index],
              borderColor: colorFor(name, index),
              tension: 0.25,
              spanGaps: false,
              pointRadius: 2,
              borderWidth: 2
            };
          }).concat([{
            label: model.target + '% target',
            data: labels.map(function () { return model.target; }),
            borderColor: '#7c3aed',
            borderDash: [6, 4],
            pointRadius: 0,
            borderWidth: 1.5
          }])
        },
        options: baseOptions({ min: 0 })
      });
    }
    var catRev = document.getElementById('margin-cat-rev');
    if (catRev) {
      var revOptions = baseOptions();
      revOptions.scales.x.stacked = true;
      revOptions.scales.y.stacked = true;
      charts['margin-cat-rev'] = new Chart(catRev, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: model.categories.map(function (name, index) {
            return {
              label: titleCase(name),
              data: model.categoryRevenue[index],
              backgroundColor: colorFor(name, index),
              stack: 'revenue'
            };
          })
        },
        options: revOptions
      });
    }
    var conc = document.getElementById('margin-conc');
    if (conc) {
      var options = baseOptions({ min: 0, max: 100 });
      options.scales.y.title = { display: true, text: 'Share %', color: '#8FA8A0', font: { size: 10 } };
      options.scales.y1 = {
        position: 'right',
        min: 0,
        suggestedMax: 5000,
        ticks: { color: '#8FA8A0' },
        grid: { drawOnChartArea: false },
        title: { display: true, text: 'HHI', color: '#8FA8A0', font: { size: 10 } }
      };
      charts['margin-conc'] = new Chart(conc, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [
            { label: 'Top 1 share', data: model.top1, borderColor: '#39FF14', tension: 0.25, pointRadius: 2, yAxisID: 'y' },
            { label: 'Top 3 share', data: model.top3, borderColor: '#FFB800', tension: 0.25, pointRadius: 2, yAxisID: 'y' },
            { label: 'Top 5 share', data: model.top5, borderColor: '#6CC4FF', tension: 0.25, pointRadius: 2, yAxisID: 'y' },
            { label: 'HHI', data: model.hhi, borderColor: '#C9A6FF', borderDash: [4, 3], tension: 0.25, pointRadius: 0, yAxisID: 'y1' }
          ]
        },
        options: options
      });
    }
  }

  function render(host, payload) {
    var model = build(payload);
    if (host) {
      host.innerHTML = html(model);
      draw(model);
    }
    return model;
  }

  function client() {
    return root.commandCenter && root.commandCenter.db;
  }

  async function load() {
    var mine = ++ticket;
    var host = document.getElementById('margins-mount');
    var status = document.getElementById('margins-status');
    var company = root.commandCenter && root.commandCenter.getCompany;
    if (company && company() !== 'driven') return;
    if (!host) return;
    var db = client();
    if (!db) {
      if (status) status.textContent = 'Margins is waiting for the Command Center connection.';
      return;
    }
    if (status) status.textContent = 'Loading the latest month…';
    var res = await db.rpc('fin_margin_portal_read');
    if (mine !== ticket) return;
    if (res.error) {
      destroy();
      host.innerHTML = '';
      if (status) status.textContent = 'Margins cannot be read for this sign-in. The private read has to be applied in Supabase, and this account has to be on the finance list. No stand-in figures are shown.';
      return;
    }
    if (status) status.textContent = '';
    render(host, res.data || {});
  }

  root.marginsLoad = load;
  root.marginsPause = function () {
    ticket += 1;
    destroy();
  };

  return {
    TARGET: TARGET,
    PRODUCT_FLOOR: PRODUCT_FLOOR,
    build: build,
    html: html,
    render: render,
    destroy: destroy,
    load: load,
    over30: over30
  };
});
