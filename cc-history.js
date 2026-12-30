/* Weekly history reader. Finance payload is omitted by the server when the caller cannot see finance. */
(function () {
  function cell(value) {
    if (value == null || value === '') return 'Pending';
    if (typeof value === 'object') return 'Saved';
    return String(value);
  }
  async function open(db) {
    var host = document.getElementById('history-table-wrap');
    if (!host || !db) return;
    var res = await db.rpc('cc_week_history_read');
    if (res.error) {
      host.innerHTML = '<p class="cc-empty">History could not load.</p>';
      return;
    }
    var rows = res.data || [];
    if (!rows.length) {
      host.innerHTML = '<p class="cc-empty">No weekly snapshot is saved yet.</p>';
      return;
    }
    var options = rows.map(function (row) {
      return '<option value="' + row.week_of + '">Week of ' + row.week_of + '</option>';
    }).join('');
    host.innerHTML = '<label class="sec-sub">Week <select id="history-week">' + options + '</select></label><div id="history-week-view"></div><div id="history-trend"></div>';
    function paint() {
      var week = document.getElementById('history-week').value;
      var row = rows.filter(function (item) { return item.week_of === week; })[0] || rows[0];
      var team = row.team || {};
      var html = '<div class="path-table-wrap"><table class="path-table"><tbody>' +
        '<tr><td>Weekly revenue</td><td>' + cell(team.revenue_weekly) + '</td></tr>' +
        '<tr><td>Close rate</td><td>' + cell(team.quote_close_rate) + '</td></tr>' +
        '<tr><td>Vendor performance</td><td>' + cell(team.vendor_performance) + '</td></tr>' +
        '</tbody></table></div>';
      if (row.finance) {
        html += '<div class="path-table-wrap"><table class="path-table"><tbody>' +
          '<tr><td>Cash on hand</td><td>' + cell(row.finance.cash_on_hand) + '</td></tr>' +
          '<tr><td>Net profit</td><td>' + cell(row.finance.net_profit) + '</td></tr>' +
          '<tr><td>Gross margin</td><td>' + cell(row.finance.gross_margin) + '</td></tr>' +
          '<tr><td>AP aging</td><td>' + cell(row.finance.ap_aging) + '</td></tr>' +
          '<tr><td>14-day bills</td><td>' + cell(row.finance.due_next_14d) + '</td></tr>' +
          '</tbody></table></div>';
      }
      document.getElementById('history-week-view').innerHTML = html;
      var trend = rows.slice().reverse().map(function (item) {
        return '<tr><td>' + item.week_of + '</td><td>' + cell(item.team && item.team.revenue_weekly) + '</td><td>' + cell(item.team && item.team.quote_close_rate) + '</td></tr>';
      }).join('');
      document.getElementById('history-trend').innerHTML = '<div class="sec-title" style="font-size:1.2rem">Trend</div><div class="path-table-wrap"><table class="path-table"><thead><tr><th>Week</th><th>Revenue</th><th>Close rate</th></tr></thead><tbody>' + trend + '</tbody></table></div>';
    }
    document.getElementById('history-week').addEventListener('change', paint);
    paint();
  }
  window.CCHistory = { open: open };
})();
