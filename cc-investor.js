/* Owner-only investor packet. Drive files stay private. This file only embeds the preview. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCInvestor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var OWNER_EMAIL = 'rich@drivensol.com';
  var GROUPS = [
    {
      name: 'General',
      note: 'Use for new investors.',
      docs: [
        { id: '1WwskuVMt2m70AZdjrgum_FSNx8bB8NUN', title: 'Investor Pitch' },
        { id: '1BmzT3xPHf-rkE0b7rKUr8JTksPMhyA48', title: 'Financial Summary' }
      ]
    },
    {
      name: 'Eli versions',
      note: 'Prime + 2%, Dec 29.',
      docs: [
        { id: '1ZwE1P0PmkOFuLi8L3Fd-vOajHrjRVtwf', title: 'Investor Pitch' },
        { id: '1I6WOGKmTuXxpHkmLMXysvQOavf4uJ6hk', title: 'Financial Summary' }
      ]
    },
    {
      name: 'Original term sheet',
      note: 'Dec 10, 2026. Older terms, for reference.',
      docs: [
        { id: '1b5DT15jeJqmhZyIWHpc2nwGzimaE44yc', title: 'Original term sheet' }
      ]
    }
  ];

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

  function summaryHtml() {
    return '<section class="path-card investor-summary" data-investor-summary>' +
      '<h3>The ask</h3>' +
      '<p>$1.2M at Prime + 2% (9.25% with WSJ prime at 7.25%).</p>' +
      '<div class="summary-grid investor-grid">' +
      '<div class="sum-card"><div class="sum-num">$9,250</div><div class="sum-lbl">Year 1 interest-only / mo</div></div>' +
      '<div class="sum-card"><div class="sum-num">$111,000</div><div class="sum-lbl">Year 1 interest / yr</div></div>' +
      '<div class="sum-card"><div class="sum-num">$16,410.93</div><div class="sum-lbl">Years 2-10 / mo</div></div>' +
      '<div class="sum-card"><div class="sum-num">$196,931</div><div class="sum-lbl">Years 2-10 / yr</div></div>' +
      '<div class="sum-card"><div class="sum-num">$683,380</div><div class="sum-lbl">Total interest, 10 years</div></div>' +
      '<div class="sum-card"><div class="sum-num">$1,883,380</div><div class="sum-lbl">Total paid, 10 years</div></div>' +
      '</div>' +
      '<h3>2027 plan</h3>' +
      '<div class="path-table-wrap"><table class="path-table"><tbody>' +
      '<tr><td>Revenue</td><td class="num">$5,000,000</td></tr>' +
      '<tr><td>Gross margin 30%</td><td class="num">$1,500,000</td></tr>' +
      '<tr><td>Sales commissions</td><td class="num">~$375,000</td></tr>' +
      '<tr><td>Operating costs</td><td class="num">$375,000</td></tr>' +
      '<tr><td>All-in costs at or under 15%</td><td class="num">$750,000</td></tr>' +
      '<tr><td>Net goal</td><td class="num">$750,000</td></tr>' +
      '<tr><td>Net floor</td><td class="num">$600,000</td></tr>' +
      '</tbody></table></div>' +
      '<h3>Coverage</h3>' +
      '<div class="path-table-wrap"><table class="path-table"><thead><tr><th></th><th>Interest</th><th>Full payment</th></tr></thead><tbody>' +
      '<tr><td>At goal</td><td class="num">6.76x</td><td class="num">3.81x</td></tr>' +
      '<tr><td>At floor</td><td class="num">5.41x</td><td class="num">3.05x</td></tr>' +
      '</tbody></table></div>' +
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

  function render(access) {
    if (!canOpen(access)) return '';
    var groups = GROUPS.map(function (group) {
      return '<section class="investor-group" data-investor-group="' + esc(group.name) + '">' +
        '<div class="sec-title">' + esc(group.name) + '</div>' +
        '<p class="sec-sub">' + esc(group.note) + '</p>' +
        group.docs.map(docCard).join('') +
        '</section>';
    }).join('');
    return '<div data-investor-packet>' +
      '<p class="sec-sub">Owner only. These files stay private in Drive. The preview opens only for the Google login that can already open them.</p>' +
      summaryHtml() + groups + '</div>';
  }

  function mount(host, access) {
    if (!host) return;
    if (!canOpen(access)) {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = render(access);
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
        if (typeof root.showPanel === 'function') root.showPanel('budget', tab);
      });
    }
  }

  return {
    GROUPS: GROUPS,
    canOpen: canOpen,
    previewUrl: previewUrl,
    driveUrl: driveUrl,
    render: render,
    mount: mount
  };
});
