/* Weekly Morning Huddle. Finance figures come only from cc_weekly_huddle. */
(function () {
  function money(value) {
    if (value == null || value === '') return 'Pending';
    var n = Number(value);
    if (!isFinite(n)) return 'Pending';
    return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
  function pct(value) {
    if (value == null || value === '') return 'Pending';
    var n = Number(value);
    if (!isFinite(n)) return 'Pending';
    return n + '%';
  }
  function mondayOf(date) {
    var copy = new Date(date.getTime());
    var day = copy.getDay();
    var back = day === 0 ? 6 : day - 1;
    copy.setDate(copy.getDate() - back);
    return copy.toISOString().slice(0, 10);
  }
  function tile(label, value) {
    return '<div class="sum-card"><div class="sum-num">' + value + '</div><div class="sum-lbl">' + label + '</div></div>';
  }
  async function open(db, finance) {
    var host = document.getElementById('huddle-mount');
    if (!host || !db) return;
    var res = await db.rpc('cc_weekly_huddle');
    if (res.error || !res.data) {
      host.innerHTML = '<p class="cc-empty">The weekly huddle did not load.</p>';
      return;
    }
    var data = res.data;
    var html = '<div class="summary-grid">' + tile('Weekly revenue', money(data.revenue_weekly));
    if (finance && Object.prototype.hasOwnProperty.call(data, 'cash_on_hand')) {
      html += tile('Cash on hand', money(data.cash_on_hand));
      html += tile('Net profit', money(data.net_profit));
      html += tile('Gross margin', pct(data.gross_margin));
      html += tile('AP outstanding', money(data.ap_outstanding));
      html += tile('Labor % of sales', pct(data.labor_pct_sales));
    }
    html += '</div>';
    host.innerHTML = html;
    await roles(db);
    await followups(db);
  }
  async function roles(db) {
    var host = document.getElementById('role-metrics');
    if (!host || !window.CCOps) return;
    var model = await window.CCOps.load(db);
    var annie = null;
    Object.keys((model && model.byPerson) || {}).forEach(function (name) {
      if (/annie/i.test(name)) annie = model.byPerson[name];
    });
    var annieText = annie && annie.n ? ((Math.round((annie.hours / annie.n) * 10) / 10) + ' h') : (model && model.avgHours != null ? model.avgHours + ' h' : 'Pending');
    var reviews = await db.from('mkt_gbp_reviews').select('review_count, week_of').order('week_of', { ascending: false }).limit(1);
    var reviewCount = reviews.data && reviews.data[0] ? reviews.data[0].review_count : null;
    var deals = await db.from('crm_deals').select('id, stage, thank_you_sent, est_ship_date, delivered_on');
    var weekStart = mondayOf(new Date());
    var shipped = (deals.data || []).filter(function (deal) {
      var day = String(deal.est_ship_date || deal.delivered_on || '').slice(0, 10);
      return ['shipped', 'delivered', 'invoice_sent', 'paid'].indexOf(deal.stage) >= 0 && day >= weekStart;
    });
    var noted = shipped.filter(function (deal) { return deal.thank_you_sent === true; }).length;
    var thankText = shipped.length ? (Math.round((noted / shipped.length) * 1000) / 10) + '%' : 'Pending';
    var vendors = model && model.vendors || [];
    var received = 0;
    var onTime = 0;
    vendors.forEach(function (row) {
      received += Number(row.received_count) || 0;
      onTime += Number(row.on_time_count) || 0;
    });
    var vendorText = received ? (Math.round((onTime / received) * 1000) / 10) + '%' : 'Pending';
    host.innerHTML = '<div class="sec-title" style="font-size:1.2rem">Role numbers</div>' +
      '<p class="sec-sub">Annie: quote time ' + annieText + '.</p>' +
      '<p class="sec-sub">Amber: Google reviews ' + (reviewCount == null ? 'Pending' : reviewCount) + ' toward 25 by Mar 31, 2027. Thank-you notes ' + thankText + '. Vendor on-time ' + vendorText + '.</p>';
  }
  async function followups(db) {
    var host = document.getElementById('followups-mount');
    if (!host) return;
    var people = ['Rich', 'Annie', 'Landon', 'Amber', 'Josh', 'Dan'];
    var tasks = await db.from('crm_tasks').select('assignee, due, done');
    var driven = await db.from('driven_tasks').select('owner, due, done');
    var deals = await db.from('crm_deals').select('sales_rep, stage');
    var today = new Date().toISOString().slice(0, 10);
    var lines = people.map(function (name) {
      var follow = (tasks.data || []).filter(function (row) { return !row.done && row.assignee === name; }).length;
      var mine = (driven.data || []).filter(function (row) { return row.owner === name; });
      var open = mine.filter(function (row) { return !row.done; }).length;
      var overdue = mine.filter(function (row) { return !row.done && row.due && row.due < today; }).length;
      var done = mine.filter(function (row) { return row.done; }).length;
      var quotes = (deals.data || []).filter(function (row) {
        return row.sales_rep === name && (row.stage === 'working_on_quote' || row.stage === 'quote_sent');
      }).length;
      return {
        follow: '<p class="sec-sub"><a href="https://richolson7.github.io/driven-L10/huddle.html">' + name + '</a>: ' + follow + ' follow-ups, ' + overdue + ' overdue tasks, ' + quotes + ' quotes working</p>',
        need: '<p class="sec-sub"><a href="https://richolson7.github.io/driven-L10/index.html#tasks">' + name + '</a>: ' + open + ' open, ' + overdue + ' overdue, ' + done + ' done, ' + quotes + ' open quotes</p>'
      };
    });
    host.innerHTML = '<div class="sec-title" style="font-size:1.2rem">Follow-ups &amp; Tasks</div>' + lines.map(function (row) { return row.follow; }).join('') +
      '<div class="sec-title" style="font-size:1.2rem">What we need to do</div>' + lines.map(function (row) { return row.need; }).join('');
  }
  window.CCHuddle = { open: open };
})();
