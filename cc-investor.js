/* Owner-only investor packet. Figures and Drive ids load from Supabase. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCInvestor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var OWNER_EMAIL = 'rich@drivensol.com';

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function canOpen(access) {
    return !!(access && access.state === 'ready' && access.role === 'owner' &&
      String(access.email || '').trim().toLowerCase() === OWNER_EMAIL);
  }

  function previewUrl(id) {
    return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview';
  }

  function driveUrl(id) {
    return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
  }

  function money(value) {
    if (value == null || value === '') return '';
    return String(value);
  }

  function summaryHtml(summary) {
    var data = summary || {};
    var cards = (data.cards || []).map(function (card) {
      return '<div class="sum-card"><div class="sum-num">' + esc(money(card.value)) + '</div><div class="sum-lbl">' + esc(card.label) + '</div></div>';
    }).join('');
    var plan = (data.plan || []).map(function (row) {
      return '<tr><td>' + esc(row.label) + '</td><td class="num">' + esc(row.value) + '</td></tr>';
    }).join('');
    var coverage = (data.coverage || []).map(function (row) {
      return '<tr><td>' + esc(row.label) + '</td><td class="num">' + esc(row.interest) + '</td><td class="num">' + esc(row.payment) + '</td></tr>';
    }).join('');
    var scenarios = (data.scenarios || []).map(function (row) {
      return '<tr><td>' + esc(row.rate) + '</td><td class="num">' + esc(row.year1) + '</td><td class="num">' + esc(row.later) + '</td><td class="num">' + esc(row.interest) + '</td><td class="num">' + esc(row.goalInterest) + ' / ' + esc(row.goalFull) + '</td><td class="num">' + esc(row.floorInterest) + ' / ' + esc(row.floorFull) + '</td></tr>';
    }).join('');
    var uses = (data.uses || []).map(function (row) {
      return '<tr><td>' + esc(row.label) + '</td><td class="num">' + esc(row.value) + '</td></tr>';
    }).join('');
    var rateBlock = scenarios
      ? '<h3>Modeled rates</h3><div class="path-table-wrap"><table class="path-table"><thead><tr><th>Rate</th><th>Year 1 interest-only</th><th>Years 2-10</th><th>Total interest</th><th>Coverage at goal</th><th>Coverage at floor</th></tr></thead><tbody>' + scenarios + '</tbody></table></div>'
      : '<div class="summary-grid investor-grid">' + cards + '</div><h3>Coverage</h3><div class="path-table-wrap"><table class="path-table"><thead><tr><th></th><th>Interest</th><th>Full payment</th></tr></thead><tbody>' + coverage + '</tbody></table></div>';
    var usesBlock = uses
      ? '<h3>Uses of funds</h3><div class="path-table-wrap"><table class="path-table"><tbody>' + uses + '</tbody></table></div>'
      : '';
    return '<section class="path-card investor-summary" data-investor-summary>' +
      '<h3>The ask</h3>' +
      '<p>' + esc(data.ask || '') + '</p>' +
      rateBlock +
      usesBlock +
      '<h3>2027 plan</h3>' +
      '<div class="path-table-wrap"><table class="path-table"><tbody>' + plan + '</tbody></table></div>' +
      '<p class="sec-sub">Projection charts use the Budget tab data: the 2027 budget and projections against actuals by month. <a href="#budget" data-investor-budget>Open Budget</a></p>' +
      '<iframe class="proj-frame investor-proj" data-investor-proj="drivenppl.html" title="Driven budget and projections" loading="lazy"></iframe>' +
      '</section>';
  }

  function docCard(doc) {
    return '<article class="path-card investor-card" data-investor-doc="' + esc(doc.id) + '">' +
      '<h3>' + esc(doc.title) + '</h3>' +
      '<div class="investor-actions">' +
      '<button type="button" class="tbtn green" data-investor-open="' + esc(doc.id) + '">View</button>' +
      '<a class="tbtn" href="' + esc(driveUrl(doc.id)) + '" target="_blank" rel="noopener">Open in Drive</a>' +
      '</div>' +
      '<div class="investor-frame" data-investor-frame="' + esc(doc.id) + '" hidden>' +
      '<iframe title="' + esc(doc.title) + '" data-investor-src="' + esc(previewUrl(doc.id)) + '" loading="lazy"></iframe>' +
      '</div></article>';
  }

  function render(access, payload) {
    if (!canOpen(access) || !payload) return '';
    var groups = (payload.groups || []).map(function (group) {
      return '<section class="investor-group" data-investor-group="' + esc(group.name) + '">' +
        '<div class="sec-title">' + esc(group.name) + '</div>' +
        '<p class="sec-sub">' + esc(group.note || '') + '</p>' +
        (group.docs || []).map(docCard).join('') +
        '</section>';
    }).join('');
    return '<div data-investor-packet>' +
      '<p class="sec-sub">Owner only. For banks, SBA lenders, and investors. These files stay private in Drive. The preview opens only for the Google login that can already open them.</p>' +
      summaryHtml(payload.summary) + groups + '</div>';
  }

  function bind(host) {
    host.querySelectorAll('[data-investor-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-investor-open');
        var frame = host.querySelector('[data-investor-frame="' + id + '"]');
        if (!frame) return;
        var iframe = frame.querySelector('iframe');
        if (iframe && !iframe.getAttribute('src')) iframe.src = iframe.getAttribute('data-investor-src');
        frame.hidden = !frame.hidden;
        btn.textContent = frame.hidden ? 'View' : 'Hide';
      });
    });
    var proj = host.querySelector('[data-investor-proj]');
    if (proj && !proj.getAttribute('src')) proj.src = proj.getAttribute('data-investor-proj');
    var budget = host.querySelector('[data-investor-budget]');
    if (budget) {
      budget.addEventListener('click', function (event) {
        event.preventDefault();
        var tab = document.getElementById('tab-budget');
        if (typeof window.showPanel === 'function') window.showPanel('budget', tab);
      });
    }
  }

  function mount(host, access, db) {
    if (!host) return Promise.resolve();
    if (!canOpen(access) || !db) {
      host.innerHTML = '';
      return Promise.resolve();
    }
    host.innerHTML = '<p class="cc-empty">Loading the investor packet…</p>';
    return db.from('cc_content').select('payload').eq('section_key', 'investor_packet').eq('kind', 'json').limit(1).then(function (res) {
      if (!res || res.error || !res.data || !res.data[0] || !res.data[0].payload) {
        host.innerHTML = '<p class="cc-empty">The investor packet is not stored yet.</p>';
        return;
      }
      host.innerHTML = render(access, res.data[0].payload);
      bind(host);
    }).catch(function () {
      host.innerHTML = '<p class="cc-empty">The investor packet did not load.</p>';
    });
  }

  return {
    canOpen: canOpen,
    previewUrl: previewUrl,
    driveUrl: driveUrl,
    render: render,
    mount: mount
  };
});
