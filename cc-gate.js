/* Sign-in gate. Same email, password, and Google pattern as the Driven CRM.
   The page stays closed until the server allowlist returns this user. */
(function () {
  var URL = 'https://igaylyhkssahczubiztb.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlnYXlseWhrc3NhaGN6dWJpenRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyOTk3MzQsImV4cCI6MjA5Mjg3NTczNH0.iiRC320be1-kLa8tQoTupqWTu_8yTaEaJGVpdI4dnAo';
  var client = null;
  var mode = 'signin';
  var bound = false;
  var started = false;
  var openEmail = '';
  var onReady = function () {};

  function $(id) { return document.getElementById(id); }
  function accessApi() { return window.CCAccess; }

  function gateHtml() {
    return '' +
      '<form class="cc-gate-card" id="cc-gate-form">' +
        '<h1>Command Center</h1>' +
        '<p id="cc-gate-lead">Sign in with your work email and password. Day-to-day sign-in does not send email.</p>' +
        '<label for="cc-gate-email">Email</label>' +
        '<input id="cc-gate-email" name="email" type="email" autocomplete="username" required placeholder="you@drivensol.com">' +
        '<label for="cc-gate-password" id="cc-gate-password-label">Password</label>' +
        '<input id="cc-gate-password" name="password" type="password" autocomplete="current-password" required>' +
        '<div id="cc-gate-password2-wrap" hidden>' +
          '<label for="cc-gate-password2">Password again</label>' +
          '<input id="cc-gate-password2" name="password2" type="password" autocomplete="new-password">' +
        '</div>' +
        '<button class="cc-gate-primary" type="submit" id="cc-gate-submit">Sign in</button>' +
        '<button class="cc-gate-ghost" type="button" id="cc-gate-google">Sign in with Google</button>' +
        '<button class="cc-gate-ghost" type="button" id="cc-gate-mode">First time? Create your password</button>' +
        '<button class="cc-gate-link" type="button" id="cc-gate-forgot">Forgot password</button>' +
        '<p id="cc-gate-msg" class="cc-gate-msg" role="status"></p>' +
        '<details class="cc-help">' +
          '<summary>How sign-in works</summary>' +
          '<ol>' +
            '<li>Use the same Driven email and password as the CRM, or choose Google.</li>' +
            '<li>Only the Command Center list can enter. Any other signed-in account is turned away.</li>' +
            '<li>Numbers, the Path, and customer mix stay in the database. This screen does not contain them.</li>' +
          '</ol>' +
        '</details>' +
      '</form>';
  }

  function setMessage(text, kind) {
    var el = $('cc-gate-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'cc-gate-msg' + (kind === 'bad' ? ' bad' : '');
  }

  function plainAuthError(error) {
    var msg = (error && (error.message || error.msg)) || '';
    var code = String((error && error.code) || '');
    var low = msg.toLowerCase();
    if (code === 'invalid_credentials' || low.indexOf('invalid login') >= 0) return 'That email or password is wrong.';
    if (code === 'email_not_confirmed' || low.indexOf('email not confirmed') >= 0) return 'This email is not confirmed, so a password sign-in cannot finish.';
    if (low.indexOf('already registered') >= 0 || low.indexOf('already been registered') >= 0) return 'An account already exists for this email. Sign in with that password.';
    if (low.indexOf('rate limit') >= 0 || low.indexOf('too many') >= 0) return 'Too many tries. Wait a minute and try again.';
    return msg || 'Sign-in did not work.';
  }

  function setMode(next) {
    mode = next;
    var lead = $('cc-gate-lead');
    var submit = $('cc-gate-submit');
    var toggle = $('cc-gate-mode');
    var forgot = $('cc-gate-forgot');
    var google = $('cc-gate-google');
    var wrap2 = $('cc-gate-password2-wrap');
    var pass = $('cc-gate-password');
    if (wrap2) wrap2.hidden = next === 'signin';
    if (pass) pass.setAttribute('autocomplete', next === 'signin' ? 'current-password' : 'new-password');
    if (forgot) forgot.hidden = next === 'recovery';
    if (google) google.hidden = next === 'recovery';
    if (toggle) toggle.hidden = next === 'recovery';
    if (lead) {
      lead.textContent = next === 'create'
        ? 'Create a password for your work email. This does not send email.'
        : next === 'recovery'
          ? 'Choose a new password. Saving it does not send another email.'
          : 'Sign in with your work email and password. Day-to-day sign-in does not send email.';
    }
    if (submit) submit.textContent = next === 'create' ? 'Create password and sign in' : next === 'recovery' ? 'Save new password' : 'Sign in';
    if (toggle && next !== 'recovery') toggle.textContent = next === 'create' ? 'Already have a password? Sign in' : 'First time? Create your password';
  }

  function lock() {
    openEmail = '';
    document.documentElement.classList.remove('cc-open');
    document.documentElement.classList.add('cc-locked');
    ['cc-mix-mount', 'path-mount', 'budget-mount', 'pay-mount', 'people-mount', 'margins-mount'].forEach(function (id) {
      var el = $(id);
      if (el) el.innerHTML = '';
    });
    document.dispatchEvent(new CustomEvent('cc-locked'));
  }

  function openApp(detail) {
    if (openEmail && openEmail === detail.access.email && document.documentElement.classList.contains('cc-open')) return;
    openEmail = detail.access.email;
    document.documentElement.classList.remove('cc-locked');
    document.documentElement.classList.add('cc-open');
    ensureSignOut(detail);
    document.dispatchEvent(new CustomEvent('cc-ready', { detail: detail }));
    try { onReady(detail); } catch (err) { setMessage(err.message || 'The page could not open.', 'bad'); lock(); }
  }

  function ensureSignOut(detail) {
    if ($('cc-signout')) return;
    var btn = document.createElement('button');
    btn.id = 'cc-signout';
    btn.type = 'button';
    btn.className = 'tbtn';
    btn.textContent = 'Sign out' + (detail && detail.access && detail.access.displayName ? ' · ' + detail.access.displayName : '');
    btn.addEventListener('click', function () {
      if (client) client.auth.signOut();
    });
    var host = document.querySelector('.h-actions') || document.querySelector('.h-top div[style]') || document.querySelector('header') || document.body;
    host.appendChild(btn);
  }

  function privateFetch(input, init) {
    var next = Object.assign({}, init || {});
    next.cache = 'no-store';
    return fetch(input, next);
  }

  function redirectTo() {
    return location.origin + location.pathname;
  }

  async function rejectSignedIn(message) {
    setMessage(message, 'bad');
    lock();
    if (client) await client.auth.signOut();
  }

  async function acceptSession(session) {
    var api = accessApi();
    if (!session || !session.user) { lock(); return; }
    var email = api.normalizeEmail(session.user.email);
    var who = await client.from('cc_allowlist').select('email, display_name, role').eq('email', email).limit(1);
    if (who.error) {
      await rejectSignedIn('Sign-in worked, but the private list is not available yet. No company data was loaded.');
      return;
    }
    var row = who.data && who.data[0];
    var decision = api.decideAccess(session, row || null);
    if (decision.state !== 'ready') {
      await rejectSignedIn('This account is not on the Command Center list.');
      return;
    }
    var vis = await client.from('cc_section_visibility').select('section_key, visibility');
    if (vis.error) {
      await rejectSignedIn('Sign-in worked, but section access is not available yet. No company data was loaded.');
      return;
    }
    openApp({ client: client, access: decision, sections: vis.data || [], session: session });
  }

  function emailOk(email) { return email.indexOf('@') > 0 && email.indexOf(' ') < 0; }
  function passwordProblem(password, again) {
    if (!password || password.length < 8) return 'Use a password of at least 8 characters.';
    if (again != null && password !== again) return 'Those passwords do not match.';
    return '';
  }

  async function signIn() {
    var email = ($('cc-gate-email').value || '').trim();
    var password = $('cc-gate-password').value;
    if (!emailOk(email)) { setMessage('Enter the work email on the Command Center list.', 'bad'); return; }
    var problem = passwordProblem(password, null);
    if (problem) { setMessage(problem, 'bad'); return; }
    $('cc-gate-submit').disabled = true;
    setMessage('Checking the password…');
    var res = await client.auth.signInWithPassword({ email: email, password: password });
    $('cc-gate-submit').disabled = false;
    if (res.error) setMessage(plainAuthError(res.error), 'bad');
  }

  async function createPassword() {
    var email = ($('cc-gate-email').value || '').trim();
    var password = $('cc-gate-password').value;
    var again = $('cc-gate-password2') ? $('cc-gate-password2').value : '';
    if (!emailOk(email)) { setMessage('Enter the work email on the Command Center list.', 'bad'); return; }
    var problem = passwordProblem(password, again);
    if (problem) { setMessage(problem, 'bad'); return; }
    $('cc-gate-submit').disabled = true;
    setMessage('Creating the password…');
    var res = await client.auth.signUp({ email: email, password: password });
    $('cc-gate-submit').disabled = false;
    if (res.error) { setMessage(plainAuthError(res.error), 'bad'); return; }
    var user = res.data && res.data.user;
    if (user && user.identities && user.identities.length === 0) {
      setMessage('An account already exists for ' + email + '. Sign in with that password.', 'bad');
      return;
    }
    if (!(res.data && res.data.session)) setMessage('Supabase did not sign you in. Confirm email has to be off, then create the password again.', 'bad');
  }

  async function forgotPassword() {
    var email = ($('cc-gate-email').value || '').trim();
    if (!emailOk(email)) { setMessage('Enter your work email first.', 'bad'); return; }
    setMessage('Asking Supabase to email a reset link…');
    var res = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
    if (res.error) setMessage(plainAuthError(res.error), 'bad');
    else setMessage('If that account exists, a reset link was requested. This is the only step that sends email.');
  }

  async function saveNewPassword() {
    var password = $('cc-gate-password').value;
    var again = $('cc-gate-password2') ? $('cc-gate-password2').value : '';
    var problem = passwordProblem(password, again);
    if (problem) { setMessage(problem, 'bad'); return; }
    setMessage('Saving the new password…');
    var res = await client.auth.updateUser({ password: password });
    if (res.error) { setMessage(plainAuthError(res.error), 'bad'); return; }
    if (window.history && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    setMode('signin');
    var sessionRes = await client.auth.getSession();
    var session = sessionRes.data && sessionRes.data.session;
    if (!session) { setMessage('Password saved. Sign in with it.'); return; }
    await acceptSession(session);
  }

  async function signInWithGoogle() {
    setMessage('Opening Google…');
    var res = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } });
    if (res.error) setMessage(plainAuthError(res.error), 'bad');
  }

  function bindGate() {
    if (bound || !$('cc-gate-form')) return;
    bound = true;
    var recovery = /(?:^|[?#&])type=recovery(?:&|$)/.test(location.hash + location.search);
    setMode(recovery ? 'recovery' : 'signin');
    $('cc-gate-form').addEventListener('submit', function (event) {
      event.preventDefault();
      if (mode === 'create') createPassword();
      else if (mode === 'recovery') saveNewPassword();
      else signIn();
    });
    $('cc-gate-mode').addEventListener('click', function () {
      setMode(mode === 'create' ? 'signin' : 'create');
      setMessage('');
    });
    $('cc-gate-forgot').addEventListener('click', forgotPassword);
    $('cc-gate-google').addEventListener('click', signInWithGoogle);
  }

  function ensureDom() {
    if (!document.body) return;
    if (!$('cc-gate')) {
      var gate = document.createElement('div');
      gate.id = 'cc-gate';
      document.body.insertBefore(gate, document.body.firstChild);
    }
    if (!$('cc-gate-form')) $('cc-gate').innerHTML = gateHtml();
    if (!$('cc-app')) {
      var app = document.createElement('div');
      app.id = 'cc-app';
      Array.prototype.slice.call(document.body.childNodes).forEach(function (node) {
        if (node.id === 'cc-gate') return;
        app.appendChild(node);
      });
      document.body.appendChild(app);
    }
    bindGate();
  }

  function start(nextClient, options) {
    if (started) return;
    started = true;
    client = nextClient;
    onReady = (options && options.onReady) || onReady;
    window.CCGate.client = client;
    ensureDom();
    if (!document.documentElement.classList.contains('cc-open')) lock();
    client.auth.onAuthStateChange(function (event, session) {
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
      if (event === 'PASSWORD_RECOVERY') { setMode('recovery'); lock(); return; }
      if (!session) { lock(); return; }
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') acceptSession(session);
    });
  }

  function attach(nextClient, options) {
    window.CC_GATE_MANUAL = true;
    start(nextClient, options || {});
  }

  function auto() {
    if (window.CC_GATE_MANUAL || started) return;
    if (!window.supabase || !window.supabase.createClient) return;
    start(window.supabase.createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
      global: { fetch: privateFetch }
    }), {});
  }

  window.CCGate = {
    attach: attach,
    client: null,
    setMessage: setMessage,
    lock: lock
  };

  function boot() {
    ensureDom();
    if (!document.documentElement.classList.contains('cc-open')) lock();
    auto();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
