/* ── STATE ── */
let user = null;
let token = localStorage.getItem('token');
let generatedHTML = '';

/* ── API ── */
async function api(method, path, body) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    credentials: 'include',
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), data);
  return data;
}

/* ── TOAST ── */
function toast(msg, type = 'info') {
  let wrap = document.getElementById('toasts');
  if (!wrap) { wrap = Object.assign(document.createElement('div'), { id: 'toasts', className: 'toast-wrap' }); document.body.appendChild(wrap); }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/* ── ROUTER ── */
function go(path, push = true) {
  if (push) history.pushState({}, '', path);
  const guarded = ['/builder', '/dashboard'];
  if (guarded.includes(path) && !user) { go('/login'); return; }
  document.getElementById('app').innerHTML = '';
  ({ '/': landing, '/login': loginPage, '/register': registerPage, '/builder': builderPage, '/dashboard': dashboardPage }[path] || notFound)();
}
window.addEventListener('popstate', () => go(location.pathname, false));

/* ── INIT ── */
async function init() {
  if (token) {
    try { user = await api('GET', '/auth/me'); } catch { token = null; localStorage.removeItem('token'); }
  }
  go(location.pathname, false);
}

/* ── NAV ── */
function nav() {
  return `<nav class="nav">
    <div class="logo" onclick="go('/')"><div class="logo-dot"></div><span>SiteForge AI</span></div>
    <div class="nav-links">
      ${user
        ? `<button class="btn btn-ghost btn-sm" onclick="go('/dashboard')">History</button>
           <button class="btn btn-primary btn-sm" onclick="go('/builder')">⚡ Builder</button>
           <button class="btn btn-ghost btn-sm" onclick="logout()">Sign out</button>`
        : `<button class="btn btn-ghost btn-sm" onclick="go('/login')">Sign in</button>
           <button class="btn btn-primary btn-sm" onclick="go('/register')">Get started free</button>`}
    </div>
  </nav>`;
}

/* ── LANDING ── */
function landing() {
  document.getElementById('app').innerHTML = `
  ${nav()}
  <section class="hero">
    <h1>Build beautiful websites<br><span class="grad">with just a prompt</span></h1>
    <p>Describe your website in plain English. Get a complete, production-ready HTML site in seconds.</p>
    <div class="hero-btns">
      <button class="btn btn-primary" style="font-size:16px;padding:13px 28px" onclick="go('/register')">Start building — it's free</button>
      <button class="btn btn-outline" style="font-size:16px;padding:13px 28px" onclick="go('/login')">Sign in</button>
    </div>
  </section>
  <div class="features">
    ${[['⚡','Instant','Describe it, get it. Full HTML site generated in seconds.'],
       ['🎨','Beautiful','Stunning designs with animations, responsive layouts, modern CSS.'],
       ['📦','Own your code','Download the full HTML. No lock-in, ever.'],
       ['🕐','History','All your sites saved. Revisit and download any time.']
      ].map(([i,t,d]) => `<div class="card feat"><div class="feat-icon">${i}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}
  </div>`;
}

/* ── AUTH ── */
function loginPage() {
  document.getElementById('app').innerHTML = `
  ${nav()}
  <div class="auth-page">
    <div class="card auth-card">
      <h2>Welcome back</h2>
      <p>Sign in to your account</p>
      <div id="err"></div>
      <form class="auth-form" onsubmit="doLogin(event)">
        <div class="field"><label>Email</label><input class="input" id="le" type="email" placeholder="you@example.com" required></div>
        <div class="field"><label>Password</label><input class="input" id="lp" type="password" placeholder="••••••••" required></div>
        <button class="btn btn-primary btn-full" id="lbtn">Sign in</button>
      </form>
      <div class="auth-footer">No account? <a href="/register" onclick="go('/register');return false">Sign up free</a></div>
    </div>
  </div>`;
}

async function doLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('lbtn');
  btn.disabled = true; btn.textContent = 'Signing in…';
  document.getElementById('err').innerHTML = '';
  try {
    const res = await api('POST', '/auth/login', { email: document.getElementById('le').value, password: document.getElementById('lp').value });
    user = res.user; token = res.token; localStorage.setItem('token', token);
    go('/builder');
  } catch (err) {
    document.getElementById('err').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
    btn.disabled = false; btn.textContent = 'Sign in';
  }
}

function registerPage() {
  document.getElementById('app').innerHTML = `
  ${nav()}
  <div class="auth-page">
    <div class="card auth-card">
      <h2>Create your account</h2>
      <p>Free — no credit card needed</p>
      <div id="err"></div>
      <form class="auth-form" onsubmit="doRegister(event)">
        <div class="field"><label>Name</label><input class="input" id="rn" type="text" placeholder="Jane Smith" required></div>
        <div class="field"><label>Email</label><input class="input" id="re" type="email" placeholder="you@example.com" required></div>
        <div class="field"><label>Password</label><input class="input" id="rp" type="password" placeholder="Min. 6 characters" required></div>
        <button class="btn btn-primary btn-full" id="rbtn">Create account</button>
      </form>
      <div class="auth-footer">Already have an account? <a href="/login" onclick="go('/login');return false">Sign in</a></div>
    </div>
  </div>`;
}

async function doRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('rbtn');
  btn.disabled = true; btn.textContent = 'Creating…';
  document.getElementById('err').innerHTML = '';
  try {
    const res = await api('POST', '/auth/register', { name: document.getElementById('rn').value, email: document.getElementById('re').value, password: document.getElementById('rp').value });
    user = res.user; token = res.token; localStorage.setItem('token', token);
    toast('Account created! Start building.', 'success');
    go('/builder');
  } catch (err) {
    document.getElementById('err').innerHTML = `<div class="alert alert-error">${err.message}</div>`;
    btn.disabled = false; btn.textContent = 'Create account';
  }
}

async function logout() {
  await api('POST', '/auth/logout').catch(() => {});
  user = null; token = null; localStorage.removeItem('token');
  go('/');
}

/* ── BUILDER ── */
const EXAMPLES = [
  '🍕 Restaurant with full menu, gallery, and reservations',
  '💼 Freelance portfolio with projects and contact form',
  '🚀 SaaS landing page with features, pricing, and CTA',
  '🏋️ Gym website with classes, trainers, and schedule',
  '📱 Mobile app landing with screenshots and download links',
];

const STEPS = ['Analyzing your prompt…','Designing the layout…','Writing the CSS…','Building sections…','Adding animations…','Finishing touches…'];

function builderPage() {
  document.getElementById('app').innerHTML = `
  ${nav()}
  <div class="builder">
    <!-- LEFT -->
    <div class="b-panel">
      <div class="b-panel-top">
        <h3>Describe your website</h3>
        <div class="field">
          <textarea class="input" id="prompt" placeholder="A modern SaaS landing page with hero, 6 feature cards, pricing table, and a dark navy + orange theme…" rows="6"></textarea>
        </div>
        <div class="row2">
          <div class="field">
            <label>Style</label>
            <select class="input" id="style">
              <option value="modern">Modern</option>
              <option value="dark">Dark & Bold</option>
              <option value="minimal">Minimal</option>
              <option value="colorful">Colorful</option>
              <option value="corporate">Corporate</option>
              <option value="creative">Creative</option>
            </select>
          </div>
          <div class="field">
            <label>Type</label>
            <select class="input" id="pageType">
              <option value="landing">Landing Page</option>
              <option value="portfolio">Portfolio</option>
              <option value="restaurant">Restaurant</option>
              <option value="ecommerce">E-Commerce</option>
              <option value="blog">Blog</option>
              <option value="dashboard">Dashboard UI</option>
            </select>
          </div>
        </div>
        <button class="btn btn-primary btn-full" id="genbtn" onclick="generate()">⚡ Generate Website</button>
        <p style="font-size:11px;color:var(--text-3);text-align:center">Ctrl + Enter to generate</p>
      </div>
      <div class="examples">
        <div class="ex-title">✦ Examples</div>
        ${EXAMPLES.map(ex => `<button class="ex-chip" onclick="document.getElementById('prompt').value='${ex.replace(/'/g, "\\'")}';">${ex}</button>`).join('')}
      </div>
    </div>

    <!-- RIGHT -->
    <div class="b-preview">
      <div class="prev-bar">
        <div class="prev-tabs">
          <button class="prev-tab active" id="tab-p" onclick="switchTab('preview')">Preview</button>
          <button class="prev-tab" id="tab-c" onclick="switchTab('code')">HTML</button>
        </div>
        <div class="prev-actions" id="actions" style="display:none">
          <button class="btn btn-ghost btn-sm" onclick="copyCode()">Copy</button>
          <button class="btn btn-ghost btn-sm" onclick="download()">⬇ Download</button>
          <button class="btn btn-outline btn-sm" onclick="openTab()">Open ↗</button>
        </div>
      </div>

      <div class="empty-state" id="empty">
        <div class="icon">🌐</div>
        <h3>No preview yet</h3>
        <p>Write a prompt and hit Generate</p>
      </div>
      <div class="loading-state" id="loading" style="display:none">
        <div class="spinner"></div>
        <p>Building your website…</p>
        <div class="loading-step" id="lstep">Analyzing your prompt…</div>
      </div>
      <div class="prev-pane" id="prev" style="display:none">
        <iframe id="iframe" sandbox="allow-scripts allow-same-origin"></iframe>
      </div>
      <div class="code-pane" id="code"><pre id="codepre"></pre></div>
    </div>
  </div>`;

  document.getElementById('prompt').addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') generate();
  });

  if (generatedHTML) showResult();
}

function switchTab(t) {
  document.getElementById('tab-p').classList.toggle('active', t === 'preview');
  document.getElementById('tab-c').classList.toggle('active', t === 'code');
  document.getElementById('prev').style.display = t === 'preview' ? 'block' : 'none';
  document.getElementById('code').style.display = t === 'code' ? 'flex' : 'none';
}

function showResult() {
  document.getElementById('empty').style.display = 'none';
  document.getElementById('loading').style.display = 'none';
  document.getElementById('prev').style.display = 'block';
  document.getElementById('code').style.display = 'none';
  document.getElementById('actions').style.display = '';
  document.getElementById('iframe').srcdoc = generatedHTML;
  document.getElementById('codepre').textContent = generatedHTML;
  document.getElementById('tab-p').classList.add('active');
  document.getElementById('tab-c').classList.remove('active');
}

async function generate() {
  const prompt = document.getElementById('prompt')?.value.trim();
  if (!prompt) { toast('Enter a prompt first', 'error'); return; }

  const btn = document.getElementById('genbtn');
  btn.disabled = true; btn.textContent = '⏳ Generating…';

  document.getElementById('empty').style.display = 'none';
  document.getElementById('prev').style.display = 'none';
  document.getElementById('code').style.display = 'none';
  document.getElementById('actions').style.display = 'none';
  document.getElementById('loading').style.display = 'flex';

  let i = 0;
  const stepEl = document.getElementById('lstep');
  const iv = setInterval(() => { stepEl.textContent = STEPS[i++ % STEPS.length]; }, 2200);

  try {
    const res = await api('POST', '/generate', {
      prompt,
      style: document.getElementById('style').value,
      pageType: document.getElementById('pageType').value,
    });
    generatedHTML = res.html;
    clearInterval(iv);
    showResult();
    toast('Website ready! ✨', 'success');
  } catch (err) {
    clearInterval(iv);
    document.getElementById('loading').style.display = 'none';
    document.getElementById('empty').style.display = 'flex';
    toast(err.message || 'Generation failed. Try again.', 'error');
  }

  btn.disabled = false; btn.textContent = '⚡ Generate Website';
}

function copyCode() {
  navigator.clipboard.writeText(generatedHTML).then(() => toast('Code copied!', 'success'));
}
function download() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([generatedHTML], { type: 'text/html' }));
  a.download = 'website.html'; a.click();
  toast('Downloaded!', 'success');
}
function openTab() {
  window.open(URL.createObjectURL(new Blob([generatedHTML], { type: 'text/html' })), '_blank');
}

/* ── DASHBOARD ── */
async function dashboardPage() {
  document.getElementById('app').innerHTML = `
  ${nav()}
  <div class="dash">
    <div class="sidebar">
      <div class="s-item active" onclick="go('/dashboard')">🕐 &nbsp;History</div>
      <div class="s-item" onclick="go('/builder')">⚡ &nbsp;Builder</div>
      <div class="s-item" onclick="logout()">🚪 &nbsp;Sign out</div>
    </div>
    <div class="dash-main">
      <h2>Your websites</h2>
      <p style="color:var(--text-2);font-size:14px;margin-bottom:24px">All your generated sites, ready to download</p>
      <div id="hlist"><p style="color:var(--text-3)">Loading…</p></div>
    </div>
  </div>`;

  try {
    const rows = await api('GET', '/generate/history');
    const el = document.getElementById('hlist');
    if (!rows.length) {
      el.innerHTML = `<p style="color:var(--text-3)">No websites yet. <a href="/builder" onclick="go('/builder');return false">Build your first →</a></p>`;
      return;
    }
    el.innerHTML = `<div class="history-list">${rows.map(r => `
      <div class="h-item">
        <div style="flex:1;min-width:0">
          <div class="h-prompt">${r.prompt}</div>
          <div class="h-meta">${r.style} · ${r.page_type} · ${new Date(r.created_at).toLocaleDateString()}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost btn-sm" onclick="loadSite(${r.id})">View</button>
        </div>
      </div>`).join('')}
    </div>`;
  } catch {
    document.getElementById('hlist').innerHTML = '<p style="color:var(--text-3)">Could not load history.</p>';
  }
}

async function loadSite(id) {
  try {
    const row = await api('GET', `/generate/history/${id}`);
    generatedHTML = row.html_output;
    go('/builder');
    setTimeout(showResult, 80);
  } catch { toast('Could not load site', 'error'); }
}

/* ── 404 ── */
function notFound() {
  document.getElementById('app').innerHTML = `${nav()}
  <div style="text-align:center;padding:100px 24px">
    <div style="font-size:56px;margin-bottom:16px">🌐</div>
    <h2 style="margin-bottom:12px">Page not found</h2>
    <button class="btn btn-primary" onclick="go('/')">Go home</button>
  </div>`;
}

init();
