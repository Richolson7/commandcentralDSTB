/* Renders the Sales customer-mix donut and ranked table from already-loaded rows. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCMix = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var COLORS = ['#39FF14', '#7CFF6B', '#C6FF4D', '#FFB800', '#FF8A00', '#5CB800', '#2ECC0E', '#6CC4FF', '#C9A6FF', '#FF7A90', '#5EEAD4', '#B6F5A0'];

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function money(value) {
    var n = Number(value) || 0;
    return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function pct(value) {
    return ((Number(value) || 0) * 100).toFixed(1) + '%';
  }

  function donut(slices) {
    var total = slices.reduce(function (sum, slice) { return sum + (Number(slice.ttm) || 0); }, 0) || 1;
    var radius = 58;
    var circ = 2 * Math.PI * radius;
    var offset = 0;
    var rings = slices.map(function (slice, index) {
      var frac = (Number(slice.ttm) || 0) / total;
      var dash = Math.max(frac * circ - 0.8, 0);
      var color = slice.customer === 'Other' ? '#4A5E58' : COLORS[index % COLORS.length];
      var ring = '<circle cx="80" cy="80" r="' + radius + '" fill="none" stroke="' + color + '" stroke-width="22" stroke-linecap="butt" stroke-dasharray="' + dash + ' ' + (circ - dash) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 80 80)"><title>' + esc(slice.customer) + ' ' + pct(slice.pct) + '</title></circle>';
      offset += frac * circ;
      return ring;
    }).join('');
    return '<svg data-mix-chart viewBox="0 0 160 160" role="img" aria-label="Donut of trailing 12 month sales by customer">' + rings + '<circle cx="80" cy="80" r="42" fill="#121818"/></svg>';
  }

  function legend(slices) {
    return slices.map(function (slice, index) {
      var color = slice.customer === 'Other' ? '#4A5E58' : COLORS[index % COLORS.length];
      return '<span><i class="cc-swatch" style="background:' + color + '"></i>' + esc(slice.customer) + ' ' + pct(slice.pct) + '</span>';
    }).join('');
  }

  function warning(model) {
    if (!model.warning) return '';
    var parts = [];
    if (model.topShare > 0.25) parts.push('the largest customer is ' + pct(model.topShare) + ' of trailing-12-month sales');
    if (model.top5Share > 0.60) parts.push('the top 5 are ' + pct(model.top5Share));
    return '<div class="cc-warn" data-mix-warning role="status">Concentration warning: ' + parts.join(', and ') + '.</div>';
  }

  function table(rows) {
    var body = rows.map(function (row) {
      var due = row.daysPastDue > 0 ? String(row.daysPastDue) : '—';
      return '<tr data-mix-row data-tag="' + esc(row.tag) + '">' +
        '<td data-label="#">' + row.rank + '</td>' +
        '<td data-label="Customer">' + esc(row.customer) + '</td>' +
        '<td class="num" data-label="TTM sales">' + money(row.ttm) + '</td>' +
        '<td class="num" data-label="% of total">' + pct(row.pct) + '</td>' +
        '<td class="num" data-label="Cumulative %">' + pct(row.cumulative) + '</td>' +
        '<td data-label="Last order">' + esc(row.lastOrder || '—') + '</td>' +
        '<td class="num" data-label="Open AR">' + money(row.openAr) + '</td>' +
        '<td class="num" data-label="Days past due">' + due + '</td>' +
        '<td data-label="Where to spend time"><span class="cc-tag ' + esc(row.tag.toLowerCase()) + '">' + esc(row.tag) + '</span></td>' +
        '</tr>';
    }).join('');
    return '<div class="path-table-wrap"><table class="path-table stack-on-phone"><thead><tr>' +
      '<th>#</th><th>Customer</th><th>TTM sales</th><th>% of total</th><th>Cumulative %</th><th>Last order</th><th>Open AR</th><th>Days past due</th><th>Where to spend time</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function html(model) {
    if (!model || !model.rows || !model.rows.length) {
      return '<p class="cc-empty">No trailing-12-month invoices are in the QuickBooks mirror yet.</p>';
    }
    return warning(model) +
      '<div class="cc-mix">' +
        '<div class="cc-mix-chart">' + donut(model.slices) + '<div class="cc-mix-legend">' + legend(model.slices) + '</div></div>' +
        '<div>' + table(model.rows) + '</div>' +
      '</div>';
  }

  function render(host, model) {
    if (!host) return '';
    var markup = html(model);
    host.innerHTML = markup;
    return markup;
  }

  return { html: html, render: render, esc: esc };
});
