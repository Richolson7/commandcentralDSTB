/* Command Center feedback. Inserts one row. Does not send email. */
(function () {
  function sectionKey() {
    return (document.body && document.body.dataset.section) || 'dashboard';
  }
  function openForm() {
    var modal = document.getElementById('feedback-modal');
    if (modal) modal.hidden = false;
    var box = document.getElementById('feedback-message');
    if (box) box.focus();
  }
  function closeForm() {
    var modal = document.getElementById('feedback-modal');
    if (modal) modal.hidden = true;
  }
  async function submit(event) {
    event.preventDefault();
    var access = window.ccAccess || (window.commandCenter && window.commandCenter.access);
    var db = window.commandCenter && window.commandCenter.db;
    var message = (document.getElementById('feedback-message').value || '').trim();
    if (!db || !message) return;
    var email = '';
    var name = '';
    try {
      var session = await db.auth.getSession();
      email = session && session.data && session.data.user && session.data.user.email || '';
    } catch (e) { email = ''; }
    name = email;
    var res = await db.from('cc_feedback').insert({
      section_key: sectionKey(),
      page_url: location.href,
      user_name: name,
      user_email: String(email).trim().toLowerCase(),
      message: message,
      status: 'new'
    });
    if (res.error) {
      if (typeof toast === 'function') toast('Feedback did not save.', 'err');
      return;
    }
    document.getElementById('feedback-message').value = '';
    closeForm();
    if (typeof toast === 'function') toast('Feedback saved.', 'ok');
  }
  function renderList(rows, status) {
    var list = (rows || []).filter(function (row) { return !status || status === 'all' || row.status === status; });
    if (!list.length) return '<p class="cc-empty">No feedback in this filter.</p>';
    return '<div class="path-table-wrap"><table class="path-table"><thead><tr><th>When</th><th>Section</th><th>From</th><th>Message</th><th>Status</th></tr></thead><tbody>' +
      list.map(function (row) {
        return '<tr><td>' + String(row.created_at || '').replace('T', ' ').slice(0, 16) + '</td><td>' + String(row.section_key || '') + '</td><td>' + String(row.user_email || '') + '</td><td>' + String(row.message || '').replace(/</g, '&lt;') + '</td><td>' + String(row.status || '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  async function loadOwnerList() {
    var host = document.getElementById('feedback-mount');
    var db = window.commandCenter && window.commandCenter.db;
    if (!host || !db) return;
    var filter = document.getElementById('feedback-status');
    var status = filter ? filter.value : 'all';
    var res = await db.from('cc_feedback').select('id, created_at, section_key, page_url, user_name, user_email, message, status, resolved_at, resolution_note').order('created_at', { ascending: false });
    if (res.error) {
      host.innerHTML = '<p class="cc-empty">Feedback could not load.</p>';
      return;
    }
    host.innerHTML = '<label class="sec-sub">Status <select id="feedback-status"><option value="all">All</option><option value="new">New</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></label>' + renderList(res.data || [], status);
    var next = document.getElementById('feedback-status');
    if (next) {
      next.value = status;
      next.addEventListener('change', loadOwnerList);
    }
  }
  document.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'feedback-open') openForm();
    if (event.target && event.target.id === 'feedback-cancel') closeForm();
  });
  document.addEventListener('submit', function (event) {
    if (event.target && event.target.id === 'feedback-form') submit(event);
  });
  window.CCFeedback = { loadOwnerList: loadOwnerList };
})();
