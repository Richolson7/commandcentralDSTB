/* Sales-tab Customer mix. Anonymous visitors get the sign-in form only.
   Live rows come from public.crm_customer_mix after a crm_team session.
   The fictional sample loads only on a local host with ?mix=sample. */
(function () {
  'use strict';
  var model = window.CustomerMixModel;
  var gateMode = 'signin';
  var listening = false;
  var admitGen = 0;
  var chart = null;
  var lastPrepared = null;
  var signedInLabel = '';

  function $(id) { return document.getElementById(id); }
  function section() { return $('customer-mix'); }
  function body() { return $('customer-mix-body'); }
  function driven() { return typeof co === 'undefined' || co === 'driven'; }
  function sampleMode() {
    if (!model) return false;
    return model.sampleAllowed(location.hostname, location.search);
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }
  function money(value) {
    var n = Number(value) || 0;
    var sign = n < 0 ? '-' : '';
    return sign + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
  }
  function pct(value) {
    return (Number(value) * 100).toFixed(1) + '%';
  }
  function fmtDate(value) {
    if (!value) return '—';
    var day = String(value).slice(0, 10);
    var parts = day.split('-');
    if (parts.length !== 3 || parts[0].length !== 4) return '—';
    return parts[1] + '/' + parts[2] + '/' + parts[0];
  }
  function setState(state) {
    var el = section();
    if (el) el.dataset.state = state;
  }
  function destroyChart() {
    if (chart) {
      chart.destroy();
      chart = null;
    }
  }
  function fillHelp() {
    var host = $('customer-mix-help-body');
    if (!host || host.dataset.ready || !model) return;
    model.helpParagraphs().forEach(function (text) {
      var p = document.createElement('p');
      p.textContent = text;
      host.appendChild(p);
    });
    host.dataset.ready = '1';
  }
  function showSection() {
    var el = section();
    if (!el) return;
    el.hidden = !driven();
  }
  function plainAuthError(error) {
    var msg = (error && (error.message || error.msg)) || '';
    var code = String((error && error.code) || '');
    var low = msg.toLowerCase();
    if (code === 'invalid_credentials' || low.indexOf('invalid login') >= 0) return 'That email or password is wrong.';
    if (code === 'email_not_confirmed' || low.indexOf('email not confirmed') >= 0) {
      return 'This email is not confirmed, so a password sign-in cannot finish. Confirm email has to be off in Supabase, then create the password again.';
    }
    if (code === 'user_already_exists' || low.indexOf('already registered') >= 0 || low.indexOf('already been registered') >= 0) {
      return 'An account already exists for this email. Sign in with that password.';
    }
    if (low.indexOf('not an active driven team') >= 0 || code === 'hook_rejected' || (error && error.status === 403)) {
      return 'That email is not on the Driven team. Only an active team address can create a password.';
    }
    if (low.indexOf('rate limit') >= 0 || low.indexOf('too many') >= 0) return 'Too many tries. Wait a minute and try again.';
    if (low.indexOf('signups not allowed') >= 0 || (low.indexOf('signup') >= 0 && low.indexOf('disabled') >= 0)) {
      return 'New passwords are turned off in Supabase. The team hook still blocks every other email.';
    }
    return msg || 'Sign-in did not work.';
  }
  function setMessage(text, kind) {
    var el = $('customer-mix-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'mix-msg' + (kind === 'bad' ? ' bad' : '');
  }
  function emailOk(email) {
    return email.indexOf('@') > 0 && email.indexOf(' ') < 0;
  }
  function passwordProblem(password, again) {
    if (!password || password.length < 8) return 'Use a password of at least 8 characters.';
    if (again != null && password !== again) return 'Those passwords do not match.';
    return '';
  }
  function authRedirect() {
    return location.origin + location.pathname;
  }
  function renderGate(message, kind) {
    destroyChart();
    lastPrepared = null;
    signedInLabel = '';
    admitGen += 1;
    showSection();
    fillHelp();
    setState('gate');
    var host = body();
    if (!host) return;
    var create = gateMode === 'create';
    var recovery = gateMode === 'recovery';
    var lead = recovery
      ? 'Choose a new password. Saving it does not send another email.'
      : create
        ? 'Create a password for your work email. This does not send email. Confirm email has to be off in Supabase, or this cannot finish.'
        : 'Sign in with your work email and password. Day-to-day sign-in does not send email.';
    var submit = recovery ? 'Save new password' : create ? 'Create password and sign in' : 'Sign in';
    var toggle = create ? 'Already have a password? Sign in' : 'First time? Create your password';
    host.innerHTML =
      '<form class="mix-gate" id="customer-mix-form" autocomplete="on">' +
        '<h3>Sign in to see Customer mix</h3>' +
        '<p>' + esc(lead) + '</p>' +
        '<label for="customer-mix-email">Email</label>' +
        '<input id="customer-mix-email" name="email" type="email" autocomplete="username" required placeholder="you@drivensol.com">' +
        '<label for="customer-mix-password">Password</label>' +
        '<input id="customer-mix-password" name="password" type="password" autocomplete="' + (gateMode === 'signin' ? 'current-password' : 'new-password') + '" required>' +
        '<div id="customer-mix-password2-wrap"' + (gateMode === 'signin' ? ' hidden' : '') + '>' +
          '<label for="customer-mix-password2">Password again</label>' +
          '<input id="customer-mix-password2" name="password2" type="password" autocomplete="new-password">' +
        '</div>' +
        '<div class="mix-actions">' +
          '<button class="btn-g" type="submit" id="customer-mix-submit">' + esc(submit) + '</button>' +
          (recovery ? '' : '<button class="tbtn" type="button" data-mix-act="google">Sign in with Google</button>') +
          (recovery ? '' : '<button class="tbtn" type="button" data-mix-act="mode">' + esc(toggle) + '</button>') +
          (recovery ? '' : '<button class="tbtn" type="button" data-mix-act="forgot">Forgot password</button>') +
        '</div>' +
        '<p id="customer-mix-msg" class="mix-msg" role="status"></p>' +
      '</form>';
    if (message) setMessage(message, kind);
  }
  function warningHtml(info) {
    if (!info.warn) return '';
    var bits = [];
    if (info.top1Hot) bits.push('The largest customer is ' + pct(info.top1) + ' of trailing-12-month sales (over 25%).');
    if (info.top5Hot) bits.push('The top 5 customers are ' + pct(info.top5) + ' of trailing-12-month sales (over 60%).');
    return '<div class="mix-warn" role="status">Concentration warning. ' + bits.join(' ') + '</div>';
  }
  function tagClass(tag) {
    return 'mix-tag ' + String(tag || '').toLowerCase();
  }
  function dueCell(row) {
    if (row.daysPastDue > 0) return '<span class="mix-late">' + row.daysPastDue + '</span>';
    if (row.openAr > 0) return 'Current';
    return '—';
  }
  function renderTable(prepared) {
    var rows = prepared.map(function (row) {
      return '<tr data-tag="' + esc(row.tag) + '">' +
        '<td>' + esc(row.customer) + '</td>' +
        '<td class="num">' + esc(money(row.ttmSales)) + '</td>' +
        '<td class="num">' + esc(pct(row.share)) + '</td>' +
        '<td class="num">' + esc(pct(row.cumulative)) + '</td>' +
        '<td>' + esc(fmtDate(row.lastOrder)) + '</td>' +
        '<td class="num">' + esc(money(row.openAr)) + '</td>' +
        '<td class="num">' + dueCell(row) + '</td>' +
        '<td><span class="' + tagClass(row.tag) + '">' + esc(row.tag) + '</span></td>' +
      '</tr>';
    }).join('');
    return '<div class="path-table-wrap"><table class="path-table mix-table">' +
      '<thead><tr>' +
        '<th>Customer</th><th>TTM sales</th><th>% of total</th><th>Cumulative %</th>' +
        '<th>Last order</th><th>Open AR</th><th>Days past due</th><th>Where to spend time</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function drawChart(prepared) {
    destroyChart();
    var slices = prepared.filter(function (row) { return row.ttmSales > 0; });
    var canvas = $('customer-mix-chart');
    if (!canvas || !slices.length || typeof Chart === 'undefined') return;
    var colors = slices.map(function (_, i) {
      var hue = Math.round((118 + i * 137.508) % 360);
      return 'hsl(' + hue + ' 58% 48%)';
    });
    chart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: slices.map(function (row) { return row.customer; }),
        datasets: [{
          data: slices.map(function (row) { return Math.round(row.ttmSales); }),
          backgroundColor: colors,
          borderColor: '#0C1010',
          borderWidth: 1
        }]
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        cutout: '58%',
        plugins: {
          legend: {
            position: window.innerWidth < 900 ? 'bottom' : 'right',
            labels: { color: '#8FA8A0', boxWidth: 10, font: { size: 10 }, padding: 8 }
          },
          tooltip: {
            callbacks: {
              label: function (item) {
                var row = slices[item.dataIndex];
                return ' ' + money(row.ttmSales) + ' · ' + pct(row.share);
              }
            }
          }
        }
      }
    });
  }
  function renderMix(prepared, options) {
    options = options || {};
    lastPrepared = prepared;
    showSection();
    fillHelp();
    var host = body();
    if (!host) return;
    var info = model.concentration(prepared);
    var banner = options.sample
      ? '<div class="mix-sample" role="status">Sample data for a local check. Every company name on this chart is fictional.</div>'
      : '';
    var who = '<div class="mix-who"><span>' + esc(signedInLabel) + '</span>' +
      '<button class="tbtn" type="button" data-mix-act="' + (options.sample ? 'leave-sample' : 'signout') + '">' +
      (options.sample ? 'Leave sample' : 'Sign out') + '</button></div>';
    var chartNote = typeof Chart === 'undefined'
      ? '<p class="mix-note">The chart library did not load. The table is the same mix.</p>'
      : '';
    var empty = prepared.length
      ? ''
      : '<p class="mix-note">No trailing-12-month sales or open receivables are on the customer mix view yet.</p>';
    host.innerHTML = banner + who + warningHtml(info) + chartNote + empty +
      '<div class="mix-layout">' +
        '<div class="mix-chart-card"><div class="chart-title"><span>Trailing 12 months by customer</span></div>' +
          '<div class="mix-chart-wrap"><canvas id="customer-mix-chart" aria-label="Donut chart of trailing-12-month sales by customer"></canvas></div></div>' +
        '<div>' + renderTable(prepared) + '</div>' +
      '</div>';
    if (salesVisible()) drawChart(prepared);
  }
  function salesVisible() {
    var panel = $('panel-Sales');
    return !!(panel && panel.classList.contains('active'));
  }
  function viewMissing(error) {
    var msg = ((error && (error.message || error.details || error.hint)) || '').toLowerCase();
    var code = String((error && error.code) || '');
    if (code === 'PGRST205' || code === '42P01' || code === 'PGRST204') return true;
    return msg.indexOf('crm_customer_mix') >= 0 && (msg.indexOf('does not exist') >= 0 || msg.indexOf('could not find') >= 0 || msg.indexOf('schema cache') >= 0);
  }
  function renderPending() {
    destroyChart();
    lastPrepared = null;
    showSection();
    fillHelp();
    setState('pending');
    var host = body();
    if (!host) return;
    host.innerHTML =
      '<div class="mix-who"><span>' + esc(signedInLabel) + '</span>' +
        '<button class="tbtn" type="button" data-mix-act="signout">Sign out</button></div>' +
      '<p class="mix-note">Customer mix is not on the database yet. The view public.crm_customer_mix is proposed in supabase/migrations and waits for Rich to approve it. No customer list is loaded.</p>';
  }
  function renderFailed() {
    destroyChart();
    lastPrepared = null;
    showSection();
    fillHelp();
    setState('error');
    var host = body();
    if (!host) return;
    host.innerHTML =
      '<div class="mix-who"><span>' + esc(signedInLabel) + '</span>' +
        '<button class="tbtn" type="button" data-mix-act="signout">Sign out</button></div>' +
      '<p class="mix-note">Customer mix could not be loaded. No customer list is shown.</p>';
  }
  async function loadLive() {
    var my = admitGen;
    var res = await window.commandCenter.db.from('crm_customer_mix')
      .select('customer,ttm_sales,last_order_date,open_ar,days_past_due,unassigned')
      .limit(200);
    if (my !== admitGen) return;
    if (res.error) {
      if (viewMissing(res.error)) renderPending();
      else renderFailed();
      return;
    }
    var prepared = model.prepareMix(res.data || []);
    if (my !== admitGen) return;
    setState('live');
    renderMix(prepared, { sample: false });
  }
  async function lookupTeam(email) {
    var pattern = email.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
    return window.commandCenter.db.from('crm_team').select('id,name,email,active').ilike('email', pattern).eq('active', true).limit(2);
  }
  async function rejectSession(message) {
    renderGate(message, 'bad');
  }
  async function admit(session) {
    if (sampleMode() || !driven()) return;
    var email = String((session && session.user && session.user.email) || '').trim();
    if (!email) {
      await rejectSession('That sign-in had no email. No customer list was loaded.');
      return;
    }
    var my = ++admitGen;
    showSection();
    fillHelp();
    setState('checking');
    var host = body();
    if (host) host.innerHTML = '<p class="mix-note">Checking ' + esc(email) + ' on the Driven team…</p>';
    var res = await lookupTeam(email);
    if (res.error || !(res.data || []).length) res = await lookupTeam(email);
    if (my !== admitGen) return;
    var key = email.toLowerCase();
    var mine = !res.error && (res.data || []).find(function (person) {
      return String(person.email || '').toLowerCase() === key && person.active !== false;
    });
    if (res.error || !mine) {
      var why = res.error
        ? 'Could not confirm this email on the team. No customer list was loaded.'
        : email + ' is not an active Driven team address. No customer list was loaded.';
      await rejectSession(why);
      return;
    }
    if (my !== admitGen) return;
    signedInLabel = 'Signed in as ' + (mine.name || email);
    await loadLive();
  }
  async function signIn() {
    var email = ($('customer-mix-email') && $('customer-mix-email').value || '').trim();
    var password = $('customer-mix-password') ? $('customer-mix-password').value : '';
    if (!emailOk(email)) { setMessage('Enter the work email on your team row.', 'bad'); return; }
    var problem = passwordProblem(password, null);
    if (problem) { setMessage(problem, 'bad'); return; }
    var btn = $('customer-mix-submit');
    if (btn) btn.disabled = true;
    setMessage('Checking the password…');
    var res = await window.commandCenter.db.auth.signInWithPassword({ email: email, password: password });
    if (btn) btn.disabled = false;
    if (res.error) setMessage(plainAuthError(res.error), 'bad');
  }
  async function createPassword() {
    var email = ($('customer-mix-email') && $('customer-mix-email').value || '').trim();
    var password = $('customer-mix-password') ? $('customer-mix-password').value : '';
    var again = $('customer-mix-password2') ? $('customer-mix-password2').value : '';
    if (!emailOk(email)) { setMessage('Enter the work email on your team row.', 'bad'); return; }
    var problem = passwordProblem(password, again);
    if (problem) { setMessage(problem, 'bad'); return; }
    var btn = $('customer-mix-submit');
    if (btn) btn.disabled = true;
    setMessage('Creating the password…');
    var res = await window.commandCenter.db.auth.signUp({ email: email, password: password });
    if (btn) btn.disabled = false;
    if (res.error) { setMessage(plainAuthError(res.error), 'bad'); return; }
    var user = res.data && res.data.user;
    var identities = user && user.identities;
    if (user && identities && identities.length === 0) {
      setMessage('An account already exists for ' + email + '. Sign in with that password.', 'bad');
      return;
    }
    if (!(res.data && res.data.session)) {
      setMessage('Supabase did not sign you in. Turn off Confirm email under Authentication, then create the password again. No customer was emailed.', 'bad');
    }
  }
  async function forgotPassword() {
    var email = ($('customer-mix-email') && $('customer-mix-email').value || '').trim();
    if (!emailOk(email)) { setMessage('Enter your work email first.', 'bad'); return; }
    setMessage('Asking Supabase to email a reset link…');
    var res = await window.commandCenter.db.auth.resetPasswordForEmail(email, { redirectTo: authRedirect() });
    if (res.error) { setMessage(plainAuthError(res.error), 'bad'); return; }
    setMessage('If that account exists, Supabase tried to email a reset link. This is the only step that sends email. No customer was emailed.');
  }
  async function saveNewPassword() {
    var password = $('customer-mix-password') ? $('customer-mix-password').value : '';
    var again = $('customer-mix-password2') ? $('customer-mix-password2').value : '';
    var problem = passwordProblem(password, again);
    if (problem) { setMessage(problem, 'bad'); return; }
    var btn = $('customer-mix-submit');
    if (btn) btn.disabled = true;
    setMessage('Saving the new password…');
    var res = await window.commandCenter.db.auth.updateUser({ password: password });
    if (btn) btn.disabled = false;
    if (res.error) { setMessage(plainAuthError(res.error), 'bad'); return; }
    gateMode = 'signin';
    if (window.history && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    var sessionRes = await window.commandCenter.db.auth.getSession();
    var session = sessionRes.data && sessionRes.data.session;
    if (!session) { renderGate('Password saved. Sign in with it.'); return; }
    await admit(session);
  }
  async function signInWithGoogle() {
    setMessage('Opening Google…');
    var res = await window.commandCenter.db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: authRedirect() } });
    if (res && res.error) setMessage(plainAuthError(res.error), 'bad');
  }
  function leaveSample() {
    var url = new URL(location.href);
    url.searchParams.delete('mix');
    location.href = url.pathname + url.search + url.hash;
  }
  async function onSubmit(event) {
    var form = event.target;
    if (!form || form.id !== 'customer-mix-form') return;
    event.preventDefault();
    if (gateMode === 'create') await createPassword();
    else if (gateMode === 'recovery') await saveNewPassword();
    else await signIn();
  }
  function onClick(event) {
    var btn = event.target && event.target.closest ? event.target.closest('[data-mix-act]') : null;
    if (!btn || !section() || !section().contains(btn)) return;
    var act = btn.getAttribute('data-mix-act');
    if (act === 'mode') {
      gateMode = gateMode === 'create' ? 'signin' : 'create';
      renderGate('');
    } else if (act === 'forgot') {
      forgotPassword();
    } else if (act === 'google') {
      signInWithGoogle();
    } else if (act === 'signout') {
      admitGen += 1;
      window.commandCenter.db.auth.signOut().then(function () { renderGate('Signed out.'); }, function () { renderGate('Signed out.'); });
    } else if (act === 'leave-sample') {
      leaveSample();
    }
  }
  function bindSection() {
    var el = section();
    if (!el || el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    el.addEventListener('submit', onSubmit);
    el.addEventListener('click', onClick);
  }
  function bindAuth() {
    if (listening || !window.commandCenter || !window.commandCenter.db) return;
    listening = true;
    window.commandCenter.db.auth.onAuthStateChange(function (event, session) {
      if (sampleMode() || !driven()) return;
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
      if (event === 'PASSWORD_RECOVERY') {
        gateMode = 'recovery';
        renderGate('Choose a new password. Saving it does not send another email.');
        return;
      }
      if (!session) {
        renderGate(event === 'SIGNED_OUT' ? 'Signed out.' : '');
        return;
      }
      if (gateMode === 'recovery') return;
      if (event === 'SIGNED_IN') admit(session);
    });
  }
  async function refreshSession() {
    try {
      if (!window.commandCenter || !window.commandCenter.db) {
        renderGate('Sign-in is not available. Reload the page.', 'bad');
        return;
      }
      if (gateMode === 'recovery') {
        renderGate('Choose a new password. Saving it does not send another email.');
        return;
      }
      var res = await window.commandCenter.db.auth.getSession();
      var session = res.data && res.data.session;
      if (!session) renderGate('');
      else admit(session);
    } catch (e) {
      renderGate('Sign-in could not be checked. No customer list is shown.', 'bad');
    }
  }
  function loadSampleScript() {
    return new Promise(function (resolve, reject) {
      if (window.CUSTOMER_MIX_SAMPLE) { resolve(window.CUSTOMER_MIX_SAMPLE); return; }
      var script = document.createElement('script');
      script.src = 'customer-mix-sample.js';
      script.onload = function () { resolve(window.CUSTOMER_MIX_SAMPLE || []); };
      script.onerror = function () { reject(new Error('sample')); };
      document.body.appendChild(script);
    });
  }
  async function renderSample() {
    showSection();
    fillHelp();
    signedInLabel = 'Signed in as Sample teammate · sample@example.com';
    setState('sample');
    var host = body();
    if (host) host.innerHTML = '<p class="mix-note">Loading the fictional sample…</p>';
    try {
      var rows = await loadSampleScript();
      var prepared = model.prepareMix(rows);
      setState('sample');
      renderMix(prepared, { sample: true });
    } catch (e) {
      setState('error');
      if (host) host.innerHTML = '<p class="mix-note">The fictional sample did not load. No customer list is shown.</p>';
    }
  }
  function recoveryPending() {
    return /(?:^|[?#&])type=recovery(?:&|$)/.test(location.hash + location.search);
  }
  function boot() {
    if (!section()) return;
    bindSection();
    fillHelp();
    if (!model) {
      showSection();
      setState('error');
      if (body()) body().innerHTML = '<p class="mix-note">Customer mix did not load. Reload the page. No customer list is shown.</p>';
      return;
    }
    if (!driven()) {
      destroyChart();
      lastPrepared = null;
      if (body()) body().innerHTML = '';
      section().hidden = true;
      setState('other');
      return;
    }
    if (sampleMode()) {
      renderSample();
      return;
    }
    if (recoveryPending()) gateMode = 'recovery';
    showSection();
    setState('checking');
    if (body()) body().innerHTML = '<p class="mix-note">Checking sign-in…</p>';
    bindAuth();
    refreshSession();
  }

  window.customerMix = {
    onShow: function () {
      if (lastPrepared && salesVisible()) drawChart(lastPrepared);
      else if (chart) chart.resize();
    },
    onCompany: function () { boot(); },
    sampleAllowed: function (hostname, search) { return model ? model.sampleAllowed(hostname, search) : false; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
