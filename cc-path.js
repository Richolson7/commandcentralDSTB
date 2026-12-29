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

  function bindFlow(host) {
    if (!host) return;
    var nav = host.querySelector('.path-flow');
    if (!nav || nav.dataset.bound) return;
    nav.dataset.bound = '1';
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#path-"]'));
    function mark() {
      var current = links[0];
      links.forEach(function (link) {
        var id = link.getAttribute('href').slice(1);
        var el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) current = link;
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
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = row.filename || (key + '.bin');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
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

  function fillLive(host, db) {
    if (!host || !db) return Promise.resolve();
    var rocksHost = host.querySelector('#path-rocks-live');
    var goalsHost = host.querySelector('#path-goals-live');
    var jobs = [];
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
    return fillLive(host, db);
  }

  return {
    bindFlow: bindFlow,
    renderRocks: renderRocks,
    renderGoals: renderGoals,
    mount: mount
  };
});
