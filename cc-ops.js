/* Driven Ops tab. Live quote time, vendor POs, and delivery.
   No fabricated scores. Missing dates stay empty and say who records them. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCOps = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  var QUOTE_START = ['Created in Working On Quote.', 'Moved Quote Sent to Working On Quote.', 'quote_sent -> working_on_quote'];
  var QUOTE_SENT = ['Moved Working On Quote to Quote Sent.', 'working_on_quote -> quote_sent'];
  var TARGET_HOURS = 4;
  var TARGET_LIVE = '2027-01-08';
  var ON_TIME_TARGET = 95;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function chicagoParts(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return null;
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    });
    var parts = {};
    fmt.formatToParts(date).forEach(function (part) { parts[part.type] = part.value; });
    return {
      weekday: parts.weekday,
      stamp: Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute)
    };
  }

  function weekdayHours(startIso, endIso) {
    var start = chicagoParts(startIso);
    var end = chicagoParts(endIso);
    if (!start || !end || end.stamp < start.stamp) return null;
    var hours = 0;
    var cursor = start.stamp;
    while (cursor < end.stamp) {
      var next = Math.min(cursor + 3600000, end.stamp);
      var day = new Date(cursor).getUTCDay();
      if (day !== 0 && day !== 6) hours += (next - cursor) / 3600000;
      cursor = next;
    }
    return Math.round(hours * 100) / 100;
  }

  function fmtHours(hours) {
    if (hours == null) return '—';
    if (hours < 1) return Math.max(1, Math.round(hours * 60)) + ' min';
    return (Math.round(hours * 10) / 10) + ' h';
  }

  function weekOf(iso) {
    var parts = chicagoParts(iso);
    if (!parts) return '';
    var date = new Date(parts.stamp);
    var day = date.getUTCDay();
    var back = day === 0 ? 6 : day - 1;
    date.setUTCDate(date.getUTCDate() - back);
    return date.toISOString().slice(0, 10);
  }

  function agingBucket(hours) {
    if (hours == null) return 'unknown';
    if (hours <= 4) return '4h';
    if (hours <= 24) return '1d';
    if (hours <= 48) return '2d';
    return 'over';
  }

  function buildModel(input) {
    var activity = input.activity || [];
    var deals = input.deals || [];
    var vendors = input.vendors || [];
    var now = input.now || new Date().toISOString();
    var starts = {};
    var sends = {};
    activity.forEach(function (row) {
      if (!row.deal_id) return;
      if (QUOTE_START.indexOf(row.note) >= 0) {
        if (!starts[row.deal_id]) starts[row.deal_id] = [];
        starts[row.deal_id].push(row);
      }
      if (QUOTE_SENT.indexOf(row.note) >= 0) {
        var prior = sends[row.deal_id];
        if (!prior || row.at < prior.at || (!prior.by_user && row.by_user)) sends[row.deal_id] = row;
      }
    });
    var dealById = {};
    deals.forEach(function (deal) { dealById[deal.id] = deal; });

    var completed = [];
    Object.keys(sends).forEach(function (id) {
      var sent = sends[id];
      var start = (starts[id] || []).filter(function (row) { return row.at <= sent.at; }).sort(function (a, b) {
        return String(a.at).localeCompare(String(b.at));
      }).pop();
      if (!start) return;
      var hours = weekdayHours(start.at, sent.at);
      if (hours == null) return;
      var deal = dealById[id] || {};
      completed.push({
        hours: hours,
        person: sent.by_user || deal.sales_rep || 'Unassigned',
        week: weekOf(sent.at),
        bucket: agingBucket(hours)
      });
    });

    var byPerson = {};
    completed.forEach(function (row) {
      if (!byPerson[row.person]) byPerson[row.person] = { n: 0, hours: 0, within: 0 };
      byPerson[row.person].n += 1;
      byPerson[row.person].hours += row.hours;
      if (row.hours <= TARGET_HOURS) byPerson[row.person].within += 1;
    });

    var weeks = {};
    completed.forEach(function (row) {
      if (!weeks[row.week]) weeks[row.week] = { n: 0, hours: 0 };
      weeks[row.week].n += 1;
      weeks[row.week].hours += row.hours;
    });

    var open = deals.filter(function (deal) { return deal.stage === 'working_on_quote'; }).map(function (deal) {
      var start = (starts[deal.id] || []).slice().sort(function (a, b) {
        return String(a.at).localeCompare(String(b.at));
      }).pop();
      var from = start ? start.at : deal.stage_changed_at;
      var hours = from ? weekdayHours(from, now) : null;
      return {
        person: deal.sales_rep || 'Unassigned',
        hours: hours,
        bucket: agingBucket(hours)
      };
    });
    var openBuckets = { '4h': 0, '1d': 0, '2d': 0, over: 0, unknown: 0 };
    open.forEach(function (row) { openBuckets[row.bucket] += 1; });

    var delivered = deals.filter(function (deal) {
      return deal.est_delivery_date && deal.delivered_on;
    });
    function deliverySlice(method) {
      var rows = delivered.filter(function (deal) {
        if (!method) return !deal.delivery_method;
        return deal.delivery_method === method;
      });
      var onTime = rows.filter(function (deal) { return deal.delivered_on <= deal.est_delivery_date; }).length;
      return { n: rows.length, onTime: onTime, pct: rows.length ? Math.round((onTime / rows.length) * 1000) / 10 : null };
    }

    var avg = completed.length
      ? Math.round((completed.reduce(function (sum, row) { return sum + row.hours; }, 0) / completed.length) * 10) / 10
      : null;

    return {
      completed: completed,
      avgHours: avg,
      byPerson: byPerson,
      weeks: weeks,
      open: open,
      openBuckets: openBuckets,
      vendors: vendors,
      delivery: {
        all: deliverySlice(null) && delivered.length ? {
          n: delivered.length,
          onTime: delivered.filter(function (deal) { return deal.delivered_on <= deal.est_delivery_date; }).length
        } : { n: 0, onTime: 0 },
        own: deliverySlice('own_truck'),
        carrier: deliverySlice('carrier'),
        unset: deliverySlice(null),
        promised: deals.filter(function (deal) { return !!deal.est_delivery_date; }).length,
        delivered: deals.filter(function (deal) { return !!deal.delivered_on; }).length
      },
      errors: input.errors || []
    };
  }

  function pct(n, d) {
    if (!d) return '—';
    return (Math.round((n / d) * 1000) / 10) + '%';
  }

  function render(model) {
    var personRows = Object.keys(model.byPerson).sort().map(function (name) {
      var row = model.byPerson[name];
      return '<tr><td data-label="Person">' + esc(name) + '</td><td class="num" data-label="Quotes sent">' + row.n + '</td><td class="num" data-label="Avg weekday hours">' + fmtHours(row.hours / row.n) + '</td><td class="num" data-label="Within 4 hours">' + pct(row.within, row.n) + '</td></tr>';
    }).join('') || '<tr><td colspan="4">No quote has both a Working On Quote start and a Quote Sent time yet.</td></tr>';

    var weekRows = Object.keys(model.weeks).sort().map(function (week) {
      var row = model.weeks[week];
      return '<tr><td data-label="Week of">' + esc(week) + '</td><td class="num" data-label="Quotes sent">' + row.n + '</td><td class="num" data-label="Avg weekday hours">' + fmtHours(row.hours / row.n) + '</td></tr>';
    }).join('') || '<tr><td colspan="3">No weekly quote times yet.</td></tr>';

    var vendorRows = (model.vendors || []).slice().sort(function (a, b) {
      return Number(b.po_count) - Number(a.po_count) || String(a.vendor_name).localeCompare(String(b.vendor_name));
    }).map(function (row) {
      var onTime = row.received_count ? pct(row.on_time_count, row.received_count) : 'Not recorded';
      return '<tr><td data-label="Vendor">' + esc(row.vendor_name) + '</td><td class="num" data-label="POs">' + esc(row.po_count) + '</td><td data-label="Lead time">' + esc(row.map_lead_time || 'Not on the supplier map') + '</td><td data-label="On time">' + esc(onTime) + '</td><td class="num" data-label="Received dates">' + esc(row.received_count) + '</td></tr>';
    }).join('') || '<tr><td colspan="5">No vendor purchase orders loaded.</td></tr>';

    var vendorNote = (model.vendors || []).length && model.vendors.every(function (row) { return !Number(row.received_count) && !Number(row.promised_count); })
      ? 'On-time percent and measured lead time are blank because every purchase order is missing promised date, received date, and PO date. Purchasing records those on the vendor PO. The lead time column is the supplier-map note, when that vendor is on the map.'
      : 'On-time percent uses purchase orders that have both a promised date and a received date.';

    var delivery = model.delivery;
    var deliveryBody;
    if (!delivery.all.n) {
      deliveryBody = '<p class="ops-empty">On-time delivery cannot be scored yet. A load needs a promised date and an actual delivered date. The CRM stores the promised date on the deal. Actual delivered dates were filled only where a shipped-to-delivered stage change was already recorded. Own-truck versus carrier is blank until ops sets the delivery method on the deal. Target is ' + ON_TIME_TARGET + '%.</p>';
    } else {
      deliveryBody = '<div class="summary-grid"><div class="sum-card"><div class="sum-num">' + pct(delivery.all.onTime, delivery.all.n) + '</div><div class="sum-lbl">on time, ' + delivery.all.n + ' loads, target ' + ON_TIME_TARGET + '%</div></div></div>' +
        '<div class="ops-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Lane</th><th>Loads scored</th><th>On time</th></tr></thead><tbody>' +
        '<tr><td data-label="Lane">Own truck, within 35 miles</td><td class="num" data-label="Loads">' + delivery.own.n + '</td><td class="num" data-label="On time">' + (delivery.own.n ? pct(delivery.own.onTime, delivery.own.n) : 'Method not recorded') + '</td></tr>' +
        '<tr><td data-label="Lane">Outside carrier</td><td class="num" data-label="Loads">' + delivery.carrier.n + '</td><td class="num" data-label="On time">' + (delivery.carrier.n ? pct(delivery.carrier.onTime, delivery.carrier.n) : 'Method not recorded') + '</td></tr>' +
        '<tr><td data-label="Lane">Method not recorded</td><td class="num" data-label="Loads">' + delivery.unset.n + '</td><td class="num" data-label="On time">' + (delivery.unset.n ? pct(delivery.unset.onTime, delivery.unset.n) : '—') + '</td></tr>' +
        '</tbody></table></div>';
    }

    var errors = (model.errors || []).map(function (item) { return '<p class="ops-empty">' + esc(item) + '</p>'; }).join('');

    return '<div data-ops-root>' + errors +
      '<section class="ops-stage" data-ops="quote"><div class="kpi-sec-hdr"><div class="kpi-sec-name">Quote time</div></div>' +
      '<p class="sec-sub">Weekday hours from Working On Quote to Quote Sent. Target is ' + TARGET_HOURS + ' business hours. The standard goes live Jan 8, 2027. Annie records most of these sends.</p>' +
      '<div class="summary-grid"><div class="sum-card"><div class="sum-num">' + (model.avgHours == null ? '—' : fmtHours(model.avgHours)) + '</div><div class="sum-lbl">avg quote time, ' + model.completed.length + ' quotes</div></div>' +
      '<div class="sum-card"><div class="sum-num">' + model.open.length + '</div><div class="sum-lbl">quotes still open</div></div></div>' +
      '<h3 class="ops-h">By person</h3><div class="ops-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Person</th><th>Quotes sent</th><th>Avg weekday hours</th><th>Within 4 hours</th></tr></thead><tbody>' + personRows + '</tbody></table></div>' +
      '<h3 class="ops-h">Weekly trend</h3><div class="ops-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Week of</th><th>Quotes sent</th><th>Avg weekday hours</th></tr></thead><tbody>' + weekRows + '</tbody></table></div>' +
      '<h3 class="ops-h">Open quote aging</h3><div class="summary-grid">' +
      '<div class="sum-card"><div class="sum-num">' + model.openBuckets['4h'] + '</div><div class="sum-lbl">within 4 hours</div></div>' +
      '<div class="sum-card"><div class="sum-num">' + model.openBuckets['1d'] + '</div><div class="sum-lbl">over 4 hours, within 1 day</div></div>' +
      '<div class="sum-card"><div class="sum-num">' + model.openBuckets['2d'] + '</div><div class="sum-lbl">over 1 day, within 2 days</div></div>' +
      '<div class="sum-card"><div class="sum-num">' + model.openBuckets.over + '</div><div class="sum-lbl">over 2 days</div></div></div></section>' +
      '<section class="ops-stage" data-ops="vendor"><div class="kpi-sec-hdr"><div class="kpi-sec-name">Vendor performance</div></div>' +
      '<p class="sec-sub">' + esc(vendorNote) + '</p>' +
      '<div class="ops-table-wrap"><table class="path-table stack-on-phone" data-ops-vendors><thead><tr><th>Vendor</th><th>POs</th><th>Lead time</th><th>On time</th><th>Received dates</th></tr></thead><tbody>' + vendorRows + '</tbody></table></div></section>' +
      '<section class="ops-stage" data-ops="delivery"><div class="kpi-sec-hdr"><div class="kpi-sec-name">On-time delivery</div></div>' +
      '<p class="sec-sub">Promised date is the deal delivery date. Actual date is the delivered date. Target ' + ON_TIME_TARGET + '%.</p>' +
      deliveryBody + '</section></div>';
  }

  function load(db) {
    var errors = [];
    return Promise.all([
      db.from('crm_activity').select('deal_id, note, at, by_user').in('note', QUOTE_START.concat(QUOTE_SENT)),
      db.from('crm_deals').select('id, stage, sales_rep, stage_changed_at, est_delivery_date, delivered_on, delivery_method'),
      db.rpc('cc_ops_vendors')
    ]).then(function (results) {
      var activity = [];
      var deals = [];
      var vendors = [];
      if (!results[0] || results[0].error) errors.push('Quote stage history did not load.');
      else activity = results[0].data || [];
      if (!results[1] || results[1].error) errors.push('Deals did not load. Delivery dates stay blank until that read works.');
      else deals = results[1].data || [];
      if (!results[2] || results[2].error) errors.push('Vendor purchase orders did not load.');
      else vendors = results[2].data || [];
      return buildModel({ activity: activity, deals: deals, vendors: vendors, errors: errors });
    });
  }

  function open(db) {
    var host = root.document && root.document.getElementById('ops-mount');
    if (!host) return;
    host.innerHTML = '<p class="cc-empty">Loading quote time, vendors, and delivery…</p>';
    if (!db) {
      host.innerHTML = '<p class="cc-empty">Ops loads after sign-in.</p>';
      return;
    }
    load(db).then(function (model) {
      host.innerHTML = render(model);
    }).catch(function () {
      host.innerHTML = '<p class="cc-empty">Ops data did not load.</p>';
    });
  }

  return {
    TARGET_HOURS: TARGET_HOURS,
    TARGET_LIVE: TARGET_LIVE,
    weekdayHours: weekdayHours,
    agingBucket: agingBucket,
    buildModel: buildModel,
    render: render,
    load: load,
    open: open
  };
});
