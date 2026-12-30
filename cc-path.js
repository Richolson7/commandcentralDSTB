/* Growth Path live pieces. Plan text stays in cc_content. This file only
   binds the flow nav and loads owner-only rocks, goals, and plan files. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CCPath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var GOAL_OWNERS = { 2: 'Rich', 3: 'Annie', 5: 'Amber', 7: 'Josh' };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function prettyDate(value) {
    var day = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day || '—';
    var parts = day.split('-');
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];
  }

  var HASH_TARGETS = {
    documents: 'path-docs',
    docs: 'path-docs',
    accountability: 'path-accountability',
    'accountability-chart': 'path-accountability',
    vision: 'path-vision-tracker',
    'vision-tracker': 'path-vision-tracker',
    now: 'path-now',
    going: 'path-going',
    funnel: 'path-sales-plan',
    sales: 'path-sales-plan',
    marketing: 'path-mkt-plan',
    vendor: 'path-vendor',
    who: 'path-who',
    rhythm: 'path-rhythm-score',
    cash: 'path-cash-plan',
    next: 'path-next',
    l10: 'path-l10-section'
  };

  function parsePathHash(hash) {
    var raw = String(hash || '');
    if (raw.charAt(0) === '#') raw = raw.slice(1);
    raw = decodeURIComponent(raw);
    if (!raw) return null;
    if (raw === 'path') return { open: true, targetId: '' };
    if (raw.indexOf('path/') === 0) {
      var slug = raw.slice(5).replace(/\/+$/, '');
      return { open: true, targetId: HASH_TARGETS[slug] || slug };
    }
    if (raw.indexOf('path-') === 0 || raw.indexOf('seat-') === 0 || raw.indexOf('vto-') === 0) {
      return { open: true, targetId: raw };
    }
    return null;
  }

  function targetFromHref(href) {
    var parsed = parsePathHash(href);
    if (parsed && parsed.targetId) return parsed.targetId;
    var raw = String(href || '');
    if (raw.charAt(0) === '#') raw = raw.slice(1);
    return raw;
  }

  function scrollToPathTarget(id) {
    if (!id) return false;
    var el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ block: 'start' });
    return true;
  }

  function bindFlow(host) {
    if (!host) return;
    var nav = host.querySelector('.path-flow');
    if (!nav || nav.dataset.bound) return;
    nav.dataset.bound = '1';
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#path"]'));
    function mark() {
      var current = links[0];
      links.forEach(function (link) {
        var id = targetFromHref(link.getAttribute('href'));
        var el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 160) current = link;
      });
      links.forEach(function (link) { link.classList.toggle('is-current', link === current); });
    }
    links.forEach(function (link) {
      link.addEventListener('click', function () {
        requestAnimationFrame(mark);
      });
    });
    window.addEventListener('scroll', mark, { passive: true });
    mark();
  }

  function renderRocks(rows) {
    var list = (rows || []).slice().sort(function (a, b) {
      return String(a.due || '').localeCompare(String(b.due || '')) || (a.id - b.id);
    });
    if (!list.length) {
      return '<p class="path-live-empty">No rocks are saved yet. The Q1 2027 list below is the plan.</p>';
    }
    var body = list.map(function (row) {
      var track = row.on_track === false ? 'Off track' : 'On track';
      var chip = row.on_track === false ? 'st-r' : 'st-g';
      return '<tr><td data-label="Rock">' + esc(row.text) + '</td><td data-label="Owner">' + esc(row.owner || '—') +
        '</td><td data-label="Due">' + esc(prettyDate(row.due)) + '</td><td data-label="Status"><span class="status-chip ' +
        chip + '">' + track + '</span></td></tr>';
    }).join('');
    return '<div class="path-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Rock</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>' +
      body + '</tbody></table></div>';
  }

  function renderGoals(rows) {
    var list = (rows || []).filter(function (row) { return row.archived !== true; });
    if (!list.length) {
      return '<p class="path-live-empty">No team goals are saved for this cycle yet.</p>';
    }
    var body = list.map(function (row) {
      return '<tr><td data-label="Who">' + esc(GOAL_OWNERS[row.member_id] || ('Seat ' + row.member_id)) +
        '</td><td data-label="Goal">' + esc(row.title) + '</td><td data-label="Due">' + esc(prettyDate(row.target_date)) +
        '</td><td data-label="Status">' + esc(String(row.status || 'not started').replace(/_/g, ' ')) + '</td></tr>';
    }).join('');
    return '<div class="path-table-wrap"><table class="path-table stack-on-phone"><thead><tr><th>Who</th><th>Goal</th><th>Due</th><th>Status</th></tr></thead><tbody>' +
      body + '</tbody></table></div>';
  }

  function bytesFromB64(b64) {
    var raw = atob(String(b64 || ''));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  var viewerUrl = '';

  function closeViewer() {
    var box = document.getElementById('path-doc-viewer');
    if (box) box.hidden = true;
    if (viewerUrl) {
      URL.revokeObjectURL(viewerUrl);
      viewerUrl = '';
    }
  }

  function viewerShell() {
    var box = document.getElementById('path-doc-viewer');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'path-doc-viewer';
    box.className = 'path-doc-viewer';
    box.hidden = true;
    box.innerHTML = '<div class="path-doc-sheet" role="dialog" aria-modal="true" aria-labelledby="path-doc-title">' +
      '<div class="path-doc-bar"><h2 id="path-doc-title">Document</h2><div class="investor-actions">' +
      '<button type="button" class="tbtn" data-path-doc-download>Download</button>' +
      '<button type="button" class="tbtn" data-path-doc-close>Close</button></div></div>' +
      '<div class="path-doc-body" data-path-doc-body></div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (event) {
      if (event.target === box || event.target.closest('[data-path-doc-close]')) closeViewer();
    });
    return box;
  }

  function showViewer(row, blob, url) {
    var box = viewerShell();
    var title = box.querySelector('#path-doc-title');
    var body = box.querySelector('[data-path-doc-body]');
    var download = box.querySelector('[data-path-doc-download]');
    var mime = String(row.mime || '');
    var name = row.filename || 'document';
    title.textContent = name;
    download.onclick = function () {
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    if (mime === 'application/pdf' || /\.pdf$/i.test(name)) {
      body.innerHTML = '<iframe title="' + esc(name) + '" src="' + url + '"></iframe>';
    } else if (mime.indexOf('image/') === 0) {
      body.innerHTML = '<img alt="' + esc(name) + '" src="' + url + '">';
    } else if (mime.indexOf('text/') === 0 || /\.md$/i.test(name)) {
      blob.text().then(function (text) {
        body.innerHTML = '<pre>' + esc(text) + '</pre>';
      });
    } else {
      body.innerHTML = '<p class="sec-sub">This file type opens with Download. Word, Excel, and PowerPoint stay private here, so they are not sent to an outside viewer.</p>';
    }
    box.hidden = false;
  }

  function downloadDoc(db, key, button) {
    if (!db || !key) return;
    if (button) button.disabled = true;
    db.from('cc_path_docs').select('filename, mime, content_b64').eq('doc_key', key).limit(1).then(function (res) {
      if (button) button.disabled = false;
      if (!res || res.error || !res.data || !res.data[0]) {
        if (button) button.textContent = 'File is not stored yet';
        return;
      }
      var row = res.data[0];
      var blob = new Blob([bytesFromB64(row.content_b64)], { type: row.mime || 'application/octet-stream' });
      if (viewerUrl) URL.revokeObjectURL(viewerUrl);
      viewerUrl = URL.createObjectURL(blob);
      showViewer(row, blob, viewerUrl);
    }).catch(function () {
      if (button) {
        button.disabled = false;
        button.textContent = 'Could not open the file';
      }
    });
  }

  function bindDocs(host, db) {
    if (!host) return;
    host.querySelectorAll('[data-path-doc]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        downloadDoc(db, btn.getAttribute('data-path-doc'), btn);
      });
    });
  }

  function scoreText(payload) {
    if (!payload || !payload.score_count) return 'Not rated yet';
    var avg = Number(payload.avg_score);
    if (!isFinite(avg)) return 'Not rated yet';
    return (Math.round(avg * 10) / 10).toFixed(1);
  }

  function onTimeText(payload) {
    if (!payload || !payload.scored_pos) return 'Not recorded';
    var pct = Number(payload.on_time_pct);
    if (!isFinite(pct)) return 'Not recorded';
    return (Math.round(pct * 10) / 10) + '%';
  }

  function renderVendor(payload) {
    var data = payload || {};
    var active = data.active_vendors == null ? '—' : String(data.active_vendors);
    var products = data.products == null ? '—' : String(data.products);
    var scoreNote = data.score_count
      ? data.score_count + ' vendors have a complete scorecard: values fit, on-time delivery, and communication.'
      : 'No vendor scorecard ratings are saved yet. Annie rates values fit, on-time delivery, and communication. The supplier-map score is a different number and is not used here.';
    var timeNote = data.scored_pos
      ? data.on_time_pos + ' of ' + data.scored_pos + ' purchase orders with both a promised date and a received date arrived on time.'
      : 'On-time percent is blank because purchase orders do not yet have both a promised date and a received date. ' + (data.po_count == null ? '' : data.po_count + ' purchase orders are on file.');
    return '<div class="summary-grid path-summary path-vendor-summary" data-path-vendor-numbers>' +
      '<div class="sum-card"><div class="sum-num" data-path-vendor-active>' + esc(active) + '</div><div class="sum-lbl">active vendors</div></div>' +
      '<div class="sum-card"><div class="sum-num" data-path-vendor-score>' + esc(scoreText(data)) + '</div><div class="sum-lbl">avg vendor score</div></div>' +
      '<div class="sum-card"><div class="sum-num" data-path-vendor-ontime>' + esc(onTimeText(data)) + '</div><div class="sum-lbl">on-time %</div></div>' +
      '<div class="sum-card"><div class="sum-num" data-path-vendor-products>' + esc(products) + '</div><div class="sum-lbl">products in master list</div></div></div>' +
      '<p class="path-live-empty">Active vendors are supplier-map rows in the active stage. Products are active rows on the master product list.</p>' +
      '<p class="path-live-empty">' + esc(scoreNote) + '</p>' +
      '<p class="path-live-empty">' + esc(timeNote) + '</p>';
  }

  function fillLive(host, db) {
    if (!host || !db) return Promise.resolve();
    var rocksHost = host.querySelector('#path-rocks-live');
    var goalsHost = host.querySelector('#path-goals-live');
    var vendorHost = host.querySelector('#path-vendor-live');
    var jobs = [];
    if (vendorHost) {
      jobs.push(db.rpc('cc_path_vendors').then(function (res) {
        vendorHost.innerHTML = res && !res.error ? renderVendor(res.data || {}) : '<p class="path-live-empty">Vendor numbers could not load.</p>';
      }));
    }
    if (rocksHost) {
      jobs.push(db.from('driven_rocks').select('id, text, owner, due, on_track').order('due', { ascending: true }).then(function (res) {
        rocksHost.innerHTML = res && !res.error ? renderRocks(res.data || []) : '<p class="path-live-empty">Live rocks could not load. The Q1 plan list is below.</p>';
      }));
    }
    if (goalsHost) {
      jobs.push(db.from('team_goals').select('member_id, title, status, target_date, archived').eq('archived', false).order('member_id', { ascending: true }).then(function (res) {
        goalsHost.innerHTML = res && !res.error ? renderGoals(res.data || []) : '<p class="path-live-empty">Team goals could not load.</p>';
      }));
    }
    return Promise.all(jobs);
  }

  function mount(host, db) {
    bindFlow(host);
    bindDocs(host, db);
    return fillLive(host, db).then(function () {
      var parsed = parsePathHash(typeof location !== 'undefined' ? location.hash : '');
      if (parsed && parsed.targetId) scrollToPathTarget(parsed.targetId);
    });
  }

  return {
    HASH_TARGETS: HASH_TARGETS,
    parsePathHash: parsePathHash,
    scrollToPathTarget: scrollToPathTarget,
    bindFlow: bindFlow,
    renderRocks: renderRocks,
    renderGoals: renderGoals,
    renderVendor: renderVendor,
    mount: mount,
    closeViewer: closeViewer
  };
});
