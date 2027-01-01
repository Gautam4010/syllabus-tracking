(function () {
  const SYLLABUS_KEY = 'custom_uploaded_syllabus_v1';

  const SAMPLE_SYLLABUS = `MA-301 Probability, Statistics & Queuing Theory
Unit 1: Random Variables
- Introduction to Probability
- Random variables (discrete and continuous)
- Probability mass function and density function
- Expectation, variance and moments
- Binomial, Poisson and Normal distributions

Unit 2: Statistics & Correlation
- Curve fitting by method of least squares
- Correlation and Regression analysis
- Sampling distributions and Hypothesis testing

EC-302 Signals & Systems
Unit 1: Introduction to Signals
- Continuous-time and discrete-time signals
- Basic operations on signals
- Classification of systems (LTI, Causal, Stable)

Unit 2: Fourier & Laplace Transforms
- Fourier Series and Fourier Transform
- Properties of Laplace Transform and ROC`;

  function loadData() {
    try {
      const raw = localStorage.getItem(SYLLABUS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveData(data) {
    localStorage.setItem(SYLLABUS_KEY, JSON.stringify(data));
  }

  // ===== GOOGLE AUTHENTICATION (AUTH ONLY — NO FIRESTORE DATA) =====
  // Paste your Firebase config below OR configure directly via Menu -> Google Sign-In Setup
  const DEFAULT_FIREBASE_CONFIG = {
    apiKey: "AIzaSyCOa0S7a7WrTT3xYJqfSUBbz9NZzxQZ34w",
    authDomain: "syllabus-tracking-cc474.firebaseapp.com",
    projectId: "syllabus-tracking-cc474",
    storageBucket: "syllabus-tracking-cc474.firebasestorage.app",
    messagingSenderId: "1076431033213",
    appId: "1:1076431033213:web:dbe670b82692830015f214",
    measurementId: "G-7HSES2N6PK"
  };
  const FB_CFG_KEY = 'sf_firebase_config_v1';
  let fbAuth = null;
  let fbUser = null;
  let fbReady = false;

  function getSavedFirebaseConfig() {
    if (DEFAULT_FIREBASE_CONFIG && DEFAULT_FIREBASE_CONFIG.apiKey) return DEFAULT_FIREBASE_CONFIG;
    try {
      const raw = localStorage.getItem(FB_CFG_KEY);
      if (!raw) return null;
      const cfg = JSON.parse(raw);
      return cfg && cfg.apiKey && cfg.projectId ? cfg : null;
    } catch {
      return null;
    }
  }

  function initFirebaseIfConfigured() {
    if (fbReady || typeof firebase === 'undefined') return;
    const cfg = getSavedFirebaseConfig();
    if (!cfg) return;
    try {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      fbAuth = firebase.auth();
      fbReady = true;
      fbAuth.onAuthStateChanged(user => {
        fbUser = user || null;
        render();
      });
    } catch (e) {
      console.warn('Firebase init failed:', e);
    }
  }

  function openAuthSetupModal() {
    const existing = getSavedFirebaseConfig() || {};
    const old = document.getElementById('sf-auth-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'sf-auth-overlay';
    ov.className = 'sf-modal-overlay';
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.innerHTML = `
      <div class="sf-modal" style="max-width:440px;padding:24px 20px;">
        <div class="sf-modal-head">
          <h3 style="display:flex;align-items:center;gap:8px;">🔐 Google Sign-In Setup</h3>
          <button class="sf-btn" id="sf-auth-close" style="padding:4px 10px;">✕</button>
        </div>
        <p style="font-size:0.82rem;color:#94a3b8;line-height:1.5;margin:0 0 14px;">
          Apne Firebase project ka config paste karein (Firebase Console → Project Settings → Web App). Firebase sirf <b>Google Authentication</b> ke liye use hoga — aapka syllabus data browser ke <code>localStorage</code> mein private rahega.
        </p>
        <form id="sf-fb-form" style="display:flex;flex-direction:column;gap:10px;">
          <input class="sf-input" id="sf-fb-apiKey" placeholder="apiKey" value="${esc(existing.apiKey || '')}" required />
          <input class="sf-input" id="sf-fb-authDomain" placeholder="authDomain (e.g. app.firebaseapp.com)" value="${esc(existing.authDomain || '')}" required />
          <input class="sf-input" id="sf-fb-projectId" placeholder="projectId" value="${esc(existing.projectId || '')}" required />
          <input class="sf-input" id="sf-fb-appId" placeholder="appId (optional)" value="${esc(existing.appId || '')}" />
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;">
            <button type="button" class="sf-btn" id="sf-fb-clear">Remove Config</button>
            <button type="submit" class="sf-btn sf-btn-primary">Save &amp; Connect</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('sf-auth-close').onclick = () => ov.remove();
    document.getElementById('sf-fb-clear').onclick = () => {
      localStorage.removeItem(FB_CFG_KEY);
      ov.remove();
      location.reload();
    };
    document.getElementById('sf-fb-form').onsubmit = e => {
      e.preventDefault();
      const cfg = {
        apiKey: document.getElementById('sf-fb-apiKey').value.trim(),
        authDomain: document.getElementById('sf-fb-authDomain').value.trim(),
        projectId: document.getElementById('sf-fb-projectId').value.trim(),
        appId: document.getElementById('sf-fb-appId').value.trim()
      };
      localStorage.setItem(FB_CFG_KEY, JSON.stringify(cfg));
      ov.remove();
      initFirebaseIfConfigured();
      if (fbAuth) window.__sfGoogleSignIn();
    };
  }

  window.__sfGoogleSignIn = async () => {
    menuOpen = false;
    initFirebaseIfConfigured();
    if (!fbAuth) {
      openAuthSetupModal();
      return;
    }
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      await fbAuth.signInWithPopup(provider);
    } catch (err) {
      openConfirmDialog({
        icon: '⚠️',
        title: 'Google Sign-In Failed',
        message: esc(err && err.message ? err.message : 'Check your Firebase Auth settings and authorized domains.'),
        confirmLabel: 'OK',
        onConfirm: () => {}
      });
    }
  };

  window.__sfGoogleSignOut = async () => {
    menuOpen = false;
    if (fbAuth) {
      try { await fbAuth.signOut(); } catch {}
    }
    fbUser = null;
    render();
  };

  window.__sfOpenAuthSetup = () => {
    menuOpen = false;
    openAuthSetupModal();
  };

  window.__sfOpenProfileModal = () => {
    menuOpen = false;
    if (!fbUser) { window.__sfGoogleSignIn(); return; }
    const old = document.getElementById('sf-profile-overlay');
    if (old) old.remove();
    const data = loadData();
    const allTopics = data.flatMap(s => s.units.flatMap(u => u.topics.map(normalizeTopic)));
    const doneCount = allTopics.filter(t => t.done).length;
    const ytCount = allTopics.reduce((a, t) => a + t.yt.length, 0);
    const doubtCount = allTopics.reduce((a, t) => a + t.doubts.filter(d => !d.resolved).length, 0);
    const name = fbUser.displayName || 'Student';
    const email = fbUser.email || '';
    const initial = (name[0] || 'U').toUpperCase();

    const ov = document.createElement('div');
    ov.id = 'sf-profile-overlay';
    ov.className = 'sf-modal-overlay';
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.innerHTML = `
      <div class="sf-modal" style="max-width:310px;width:90%;text-align:center;padding:18px 16px;border-radius:18px;">
        <div style="display:flex;justify-content:flex-end;margin:-6px -4px 0 0;">
          <button class="sf-btn" id="sf-prof-close" style="padding:3px 8px;font-size:0.78rem;">✕</button>
        </div>
        ${fbUser.photoURL
          ? `<img src="${esc(fbUser.photoURL)}" referrerpolicy="no-referrer" alt="${esc(initial)}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2.5px solid #dc2626;margin:0 auto 10px;display:block;" /><div style="width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#dc2626,#e11d48);color:#fff;font-size:1.5rem;font-weight:800;display:none;place-items:center;margin:0 auto 10px;">${esc(initial)}</div>`
          : `<div style="width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#dc2626,#e11d48);color:#fff;font-size:1.5rem;font-weight:800;display:grid;place-items:center;margin:0 auto 10px;">${esc(initial)}</div>`
        }
        <h3 style="margin:0 0 2px;font-size:1.05rem;font-weight:800;">${esc(name)}</h3>
        <div style="font-size:0.76rem;color:#94a3b8;margin-bottom:8px;word-break:break-all;">${esc(email)}</div>
        <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);color:#6ee7b7;font-size:0.7rem;font-weight:700;margin-bottom:14px;">
          <span style="width:5px;height:5px;border-radius:50%;background:#10b981;"></span>
          Signed in with Google
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px;">
          <div style="background:#0b0f17;border:1px solid #222a3a;border-radius:10px;padding:8px 4px;">
            <strong style="display:block;font-size:0.95rem;color:#fff;">${data.length}</strong>
            <span style="font-size:0.65rem;color:#94a3b8;">Subjects</span>
          </div>
          <div style="background:#0b0f17;border:1px solid #222a3a;border-radius:10px;padding:8px 4px;">
            <strong style="display:block;font-size:0.95rem;color:#10b981;">${doneCount}/${allTopics.length}</strong>
            <span style="font-size:0.65rem;color:#94a3b8;">Done</span>
          </div>
          <div style="background:#0b0f17;border:1px solid #222a3a;border-radius:10px;padding:8px 4px;">
            <strong style="display:block;font-size:0.95rem;color:#f87171;">${ytCount}</strong>
            <span style="font-size:0.65rem;color:#94a3b8;">Videos</span>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="sf-btn" id="sf-prof-close2" style="padding:8px;font-size:0.82rem;">Close</button>
          <button class="sf-btn sf-btn-primary" id="sf-prof-signout" style="padding:8px;font-size:0.82rem;">Sign Out</button>
        </div>
        ${doubtCount > 0 ? `<div style="font-size:0.7rem;color:#94a3b8;margin-top:10px;">${doubtCount} open doubt${doubtCount > 1 ? 's' : ''} pending</div>` : ''}
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('sf-prof-close').onclick = () => ov.remove();
    document.getElementById('sf-prof-close2').onclick = () => ov.remove();
    document.getElementById('sf-prof-signout').onclick = () => {
      ov.remove();
      window.__sfGoogleSignOut();
    };
  };

  window.__sfOpenLoginModal = () => {
    menuOpen = false;
    const old = document.getElementById('sf-login-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'sf-login-overlay';
    ov.className = 'sf-modal-overlay';
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.innerHTML = `
      <div class="sf-modal" style="max-width:295px;width:88%;text-align:center;padding:20px 16px;border-radius:18px;">
        <div style="width:40px;height:40px;border-radius:12px;background:#dc2626;color:#fff;font-weight:800;font-size:1rem;display:grid;place-items:center;margin:0 auto 10px;">ST</div>
        <h3 style="margin:0 0 5px;font-size:1.05rem;font-weight:800;">Welcome to Syllabus Tracker</h3>
        <p style="margin:0 0 16px;font-size:0.78rem;color:#94a3b8;line-height:1.45;">
          Google account se login karein. Aapka syllabus browser mein hi private rahega.
        </p>
        <button id="sf-modal-google-btn" style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px;background:#fff;color:#0f172a;border:none;border-radius:10px;padding:10px 12px;font-size:0.84rem;font-weight:700;cursor:pointer;font-family:inherit;margin-bottom:8px;">
          <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9z"/></svg>
          <span>Continue with Google</span>
        </button>
        <button class="sf-btn" id="sf-login-cancel" style="width:100%;padding:8px;font-size:0.8rem;">Maybe Later</button>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('sf-login-cancel').onclick = () => ov.remove();
    document.getElementById('sf-modal-google-btn').onclick = () => {
      ov.remove();
      window.__sfGoogleSignIn();
    };
  };

  function authMenuItemHtml() {
    if (fbUser) {
      const name = fbUser.displayName || fbUser.email || 'User';
      const initial = (name[0] || 'U').toUpperCase();
      return `
        <button class="sf-menu-item" onclick="window.__sfOpenProfileModal()" style="padding:8px 10px;">
          <span style="display:inline-flex;align-items:center;gap:9px;min-width:0;">
            ${fbUser.photoURL
              ? `<img src="${esc(fbUser.photoURL)}" referrerpolicy="no-referrer" alt="${esc(initial)}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1.5px solid #dc2626;flex-shrink:0;" /><span style="width:28px;height:28px;border-radius:50%;background:#dc2626;color:#fff;font-size:0.78rem;font-weight:800;display:none;place-items:center;flex-shrink:0;">${esc(initial)}</span>`
              : `<span style="width:28px;height:28px;border-radius:50%;background:#dc2626;color:#fff;font-size:0.78rem;font-weight:800;display:grid;place-items:center;flex-shrink:0;">${esc(initial)}</span>`
            }
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">${esc(name.split(' ')[0])}</span>
          </span>
          <span style="font-size:0.72rem;color:#94a3b8;">Profile</span>
        </button>
        <div class="sf-menu-sep"></div>
      `;
    }
    return `
      <button class="sf-menu-item" onclick="window.__sfOpenLoginModal()">
        <span>🔐 Login with Google</span>
      </button>
      <div class="sf-menu-sep"></div>
    `;
  }

  function authPillHtml() {
    return '';
  }

  // ===== PWA INSTALL PROMPT =====
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
  });

  window.__sfInstallApp = async () => {
    menuOpen = false;
    render();
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch {}
      deferredInstallPrompt = null;
      return;
    }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const msg = isIos
      ? 'Safari mein neeche <b>Share</b> icon dabakar <b>"Add to Home Screen"</b> select karein.'
      : 'Browser ke top-right <b>⋮</b> menu se <b>"Install app"</b> ya <b>"Add to Home screen"</b> select karein.';
    openConfirmDialog({
      icon: '📲',
      title: 'Install Syllabus Tracker App',
      message: msg,
      confirmLabel: 'Got it',
      onConfirm: () => {}
    });
  };

  function openConfirmDialog({ icon = '🗑', title = 'Are you sure?', message = '', confirmLabel = 'Confirm', onConfirm }) {
    const old = document.getElementById('sf-confirm-overlay');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'sf-confirm-overlay';
    ov.className = 'sf-modal-overlay';
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.innerHTML = `
      <div class="sf-modal" style="max-width:295px;width:88%;text-align:center;padding:18px 16px;border-radius:16px;">
        <div style="width:42px;height:42px;border-radius:12px;background:rgba(220,38,38,0.14);border:1px solid rgba(220,38,38,0.38);display:grid;place-items:center;font-size:1.2rem;margin:0 auto 10px;">${icon}</div>
        <h3 style="margin:0 0 6px;font-size:1.02rem;font-weight:700;">${esc(title)}</h3>
        <p style="margin:0 0 16px;font-size:0.78rem;color:#94a3b8;line-height:1.45;">${message}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button class="sf-btn" id="sf-dlg-cancel" style="padding:8px;font-size:0.8rem;">Cancel</button>
          <button class="sf-btn sf-btn-primary" id="sf-dlg-ok" style="padding:8px;font-size:0.8rem;">${esc(confirmLabel)}</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('sf-dlg-cancel').onclick = () => ov.remove();
    document.getElementById('sf-dlg-ok').onclick = () => {
      ov.remove();
      if (typeof onConfirm === 'function') onConfirm();
    };
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getYouTubeId(url) {
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace('/', '').trim();
        return id || null;
      }
      if (u.hostname.includes('youtube.com')) {
        const v = u.searchParams.get('v');
        if (v) return v;
        const m = u.pathname.match(/\/embed\/([^/?]+)/);
        if (m) return m[1];
      }
    } catch {}
    return null;
  }

  // ===== AUTO YOUTUBE DURATION FETCHER (NO API KEY NEEDED) =====
  const DUR_CACHE_KEY = 'sf_yt_dur_cache_v1';
  const durPending = new Set();
  const durQueue = [];
  let durBusy = false;
  let ytApiReady = false;
  let ytApiLoading = false;

  function loadDurCache() {
    try { return JSON.parse(localStorage.getItem(DUR_CACHE_KEY) || '{}'); } catch { return {}; }
  }
  function saveDurCache(cache) {
    try { localStorage.setItem(DUR_CACHE_KEY, JSON.stringify(cache)); } catch {}
  }
  function formatDur(secs) {
    const s = Math.floor(Number(secs) || 0);
    if (s <= 0) return '';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const pad = n => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
  }
  function getCachedDuration(videoId) {
    if (!videoId) return '';
    const cache = loadDurCache();
    return cache[videoId] || '';
  }
  function ensureYtApi(cb) {
    if (ytApiReady && window.YT && window.YT.Player) { cb(); return; }
    if (!ytApiLoading) {
      ytApiLoading = true;
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        ytApiReady = true;
        if (typeof prev === 'function') prev();
        processDurQueue();
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }
  function processDurQueue() {
    if (durBusy || !durQueue.length) return;
    if (!ytApiReady || !window.YT || !window.YT.Player) {
      ensureYtApi(processDurQueue);
      return;
    }
    const videoId = durQueue.shift();
    durBusy = true;
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;width:1px;height:1px;left:-9999px;top:-9999px;opacity:0;pointer-events:none;';
    const inner = document.createElement('div');
    const domId = 'sf-yt-probe-' + videoId + '-' + Math.random().toString(36).slice(2, 6);
    inner.id = domId;
    holder.appendChild(inner);
    document.body.appendChild(holder);

    let finished = false;
    const cleanup = (player) => {
      if (finished) return;
      finished = true;
      try { if (player && player.destroy) player.destroy(); } catch {}
      holder.remove();
      durBusy = false;
      setTimeout(processDurQueue, 80);
    };
    const timer = setTimeout(() => cleanup(null), 9000);
    try {
      new window.YT.Player(domId, {
        videoId,
        width: '1',
        height: '1',
        playerVars: { autoplay: 0, controls: 0, rel: 0, modestbranding: 1 },
        events: {
          onReady: ev => {
            try {
              const dur = ev.target.getDuration();
              const formatted = formatDur(dur);
              if (formatted) {
                const c = loadDurCache();
                c[videoId] = formatted;
                saveDurCache(c);
                // Live-update any visible badge with this videoId without resetting scroll/iframe
                document.querySelectorAll(`[data-dur-id="${videoId}"]`).forEach(el => {
                  el.textContent = formatted;
                  el.style.display = 'inline-block';
                });
              }
            } catch {}
            clearTimeout(timer);
            cleanup(ev.target);
          },
          onError: ev => {
            clearTimeout(timer);
            cleanup(ev.target);
          }
        }
      });
    } catch {
      clearTimeout(timer);
      cleanup(null);
    }
  }
  function queueAutoDuration(videoId) {
    if (!videoId) return;
    if (getCachedDuration(videoId) || durPending.has(videoId)) return;
    durPending.add(videoId);
    durQueue.push(videoId);
    ensureYtApi(processDurQueue);
  }

  function getYouTubeEmbedUrl(url) {
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtu.be')) {
        const id = u.pathname.replace('/', '').trim();
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (u.hostname.includes('youtube.com')) {
        const id = u.searchParams.get('v');
        if (id) return `https://www.youtube.com/embed/${id}`;
        const list = u.searchParams.get('list');
        if (list) return `https://www.youtube.com/embed/videoseries?list=${list}`;
      }
    } catch {}
    return null;
  }

  // Inject styles
  const style = document.createElement('style');
  style.textContent = `
    #sf-custom-root {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #0c0f17;
      color: #f8fafc;
      overflow-y: scroll;
      scrollbar-gutter: stable;
      font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 20px 16px 48px;
      box-sizing: border-box;
    }
    #sf-custom-root * { box-sizing: border-box; }
    .sf-container { max-width: 1080px; margin: 0 auto; }
    .sf-cards-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .sf-cards-grid .sf-sub-card { margin-bottom: 0; display: flex; flex-direction: column; }
    .sf-cards-grid .sf-open-btn { margin-top: auto; }
    @media (max-width: 760px) { .sf-cards-grid { grid-template-columns: 1fr; } }
    .sf-header {
      display: flex; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 20px; flex-wrap: wrap;
    }
    .sf-header h2 { margin: 0; font-size: 1.25rem; font-weight: 700; letter-spacing: -0.01em; }
    .sf-btn {
      border: 1px solid #283044; background: #141923; color: #f8fafc;
      border-radius: 10px; padding: 8px 14px; font-size: 0.84rem;
      font-weight: 600; cursor: pointer; transition: 0.15s ease;
    }
    .sf-btn:hover { background: #1c2333; border-color: #3a4561; }
    .sf-btn-primary { background: #dc2626; border-color: #dc2626; color: #fff; }
    .sf-btn-primary:hover { background: #b91c1c; border-color: #b91c1c; }
    .sf-btn-success { background: #10b981; border-color: #10b981; color: #fff; }
    .sf-btn-success:hover { background: #059669; border-color: #059669; }
    .sf-btn-danger { background: rgba(239,68,68,0.12); border-color: rgba(239,68,68,0.35); color: #fca5a5; }
    .sf-btn-danger:hover { background: rgba(239,68,68,0.22); }
    .sf-upload-card {
      max-width: 580px; margin: 48px auto 0; background: #141923;
      border: 1px solid #232938; border-radius: 20px; padding: 32px 26px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.45);
    }
    .sf-dropzone {
      border: 2px dashed #334155; border-radius: 14px; padding: 26px 16px;
      text-align: center; background: #0c0f17; margin-bottom: 16px;
      transition: 0.15s ease;
    }
    .sf-dropzone.dragover { border-color: #6366f1; background: rgba(99,102,241,0.08); }
    .sf-textarea {
      width: 100%; background: #0c0f17; color: #f8fafc;
      border: 1px solid #232938; border-radius: 12px; padding: 12px 14px;
      font-size: 0.88rem; font-family: inherit; line-height: 1.5;
      margin-bottom: 14px; resize: vertical; outline: none;
    }
    .sf-textarea:focus, .sf-input:focus { border-color: #6366f1; }
    .sf-input {
      width: 100%; background: #0c0f17; color: #f8fafc;
      border: 1px solid #232938; border-radius: 10px; padding: 10px 12px;
      font-size: 0.88rem; font-family: inherit; outline: none;
    }
    .sf-sub-card {
      background: #141923; border: 1px solid #232938; border-radius: 18px;
      padding: 20px; margin-bottom: 16px;
    }
    .sf-sub-top {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 12px;
    }
    .sf-code-badge {
      background: #0c0f17; border: 1px solid #232938; color: #f8fafc;
      padding: 5px 12px; border-radius: 8px; font-size: 0.82rem; font-weight: 700;
    }
    .sf-pct-pill {
      padding: 4px 12px; border-radius: 999px; font-size: 0.8rem; font-weight: 700;
    }
    .sf-pct-zero { background: #fff1f2; color: #e11d48; }
    .sf-pct-mid { background: #fffbeb; color: #d97706; }
    .sf-pct-done { background: #ecfdf5; color: #059669; }
    .sf-sub-title { margin: 0 0 10px; font-size: 1.2rem; font-weight: 700; line-height: 1.3; }
    .sf-meta { font-size: 0.84rem; color: #94a3b8; margin-bottom: 14px; line-height: 1.6; }
    .sf-meta .c-red { color: #f87171; font-weight: 600; }
    .sf-meta .c-amber { color: #fbbf24; font-weight: 600; }
    .sf-meta .c-purple { color: #a78bfa; font-weight: 600; }
    .sf-track {
      height: 7px; background: #d1d5db; border-radius: 999px;
      overflow: hidden; margin-bottom: 16px;
    }
    .sf-fill { height: 100%; background: #10b981; transition: width 0.25s ease; }
    .sf-open-btn {
      width: 100%; background: #05070c; color: #fff; border: 1px solid #1e2433;
      padding: 13px; border-radius: 12px; font-weight: 600; font-size: 0.94rem;
      cursor: pointer; transition: 0.15s ease;
    }
    .sf-open-btn:hover { background: #0a0e17; border-color: #334155; }
    .sf-unit-card {
      background: #141923; border: 1px solid #232938; border-radius: 18px;
      overflow: hidden; margin-bottom: 14px;
    }
    .sf-unit-head {
      padding: 16px; display: flex; align-items: center; gap: 14px; cursor: pointer;
    }
    .sf-unit-num {
      background: #e11d48; color: #fff; width: 40px; height: 40px;
      border-radius: 12px; display: grid; place-items: center;
      font-weight: 700; font-size: 1.05rem; flex-shrink: 0;
    }
    .sf-unit-info { flex: 1; min-width: 0; }
    .sf-unit-label { font-size: 0.78rem; color: #94a3b8; margin-bottom: 2px; }
    .sf-unit-title {
      font-weight: 700; font-size: 1.02rem;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .sf-unit-count {
      background: #1e2536; border: 1px solid #2c354b; padding: 4px 10px;
      border-radius: 999px; font-size: 0.8rem; font-weight: 600; color: #e2e8f0;
      flex-shrink: 0;
    }
    .sf-topic-row {
      padding: 14px 16px; border-top: 1px solid #1e2536;
      display: flex; flex-direction: column; gap: 0;
    }
    .sf-topic-main {
      display: flex; align-items: flex-start; gap: 12px; width: 100%;
    }
    .sf-checkbox {
      width: 20px; height: 20px; margin-top: 2px; cursor: pointer;
      accent-color: #10b981; flex-shrink: 0;
    }
    .sf-topic-body { flex: 1; min-width: 0; }
    .sf-topic-title { font-size: 0.96rem; font-weight: 500; line-height: 1.45; }
    .sf-topic-row.is-done {
      border-left: 3px solid #10b981;
      background: rgba(16, 185, 129, 0.045);
    }
    .sf-topic-title.done { color: #94a3b8; opacity: 0.85; }
    .sf-done-badge {
      display: inline-flex; align-items: center; gap: 3px;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.35);
      color: #6ee7b7; font-size: 0.7rem; font-weight: 700;
      padding: 2px 7px; border-radius: 999px;
      margin-left: 6px; vertical-align: middle; white-space: nowrap;
    }
    .sf-pills { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; align-items: center; }
    .sf-pill-yt {
      background: #2e161d; color: #fca5a5; border: 1px solid #5c2432;
      padding: 5px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 700;
      cursor: pointer;
    }
    .sf-pill-icon {
      background: #1a2030; color: #94a3b8; border: 1px solid #2c354b;
      padding: 5px 11px; border-radius: 8px; font-size: 0.82rem; font-weight: 600;
      cursor: pointer;
    }
    .sf-pill-icon.active-star { color: #fbbf24; border-color: rgba(251,191,36,0.45); background: rgba(251,191,36,0.1); }
    .sf-pill-icon.active-doubt { color: #fca5a5; border-color: rgba(248,113,113,0.45); background: rgba(248,113,113,0.1); }
    .sf-modal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.72);
      z-index: 100000; display: grid; place-items: center; padding: 16px;
    }
    .sf-modal {
      background: #141923; border: 1px solid #283044; border-radius: 16px;
      width: 100%; max-width: 480px; max-height: 85vh; overflow-y: auto;
      padding: 20px; color: #f8fafc;
    }
    .sf-modal-head {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 14px; gap: 10px;
    }
    .sf-modal-head h3 { margin: 0; font-size: 1.05rem; }
    .sf-list-item {
      background: #0c0f17; border: 1px solid #232938; border-radius: 10px;
      padding: 10px 12px; margin-bottom: 8px; font-size: 0.85rem;
    }
    .sf-list-row {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .sf-list-item a { color: #60a5fa; text-decoration: none; word-break: break-all; }
    .sf-list-item a:hover { text-decoration: underline; }
    .sf-embed { width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 8px; margin-top: 8px; }

    /* ===== KILLER HOME PAGE STYLES ===== */
    .sf-home-wrap {
      position: relative;
      min-height: 100vh;
      max-width: 1120px;
      margin: -20px auto -48px;
      padding: 0 20px 64px;
      overflow: hidden;
    }
    .sf-bg-glow {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      background:
        radial-gradient(circle at 18% 12%, rgba(220, 38, 38, 0.2), transparent 42%),
        radial-gradient(circle at 82% 18%, rgba(225, 29, 72, 0.14), transparent 40%),
        radial-gradient(circle at 50% 82%, rgba(16, 185, 129, 0.08), transparent 45%);
    }
    .sf-home-content { position: relative; z-index: 1; }
    .sf-navbar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 18px 0; margin-bottom: 24px;
      border-bottom: 1px solid rgba(255,255,255,0.06);
      flex-wrap: wrap; gap: 12px;
    }
    .sf-brand {
      display: flex; align-items: center; gap: 10px;
      font-weight: 800; font-size: 1.15rem; letter-spacing: -0.02em;
      cursor: pointer;
    }
    .sf-brand-icon {
      width: 38px; height: 38px; border-radius: 12px;
      background: linear-gradient(135deg, #dc2626, #e11d48);
      display: grid; place-items: center; font-size: 1.1rem;
      box-shadow: 0 6px 20px rgba(220,38,38,0.4);
    }
    .sf-nav-actions { display: flex; gap: 10px; align-items: center; }
    .sf-hero {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 40px;
      align-items: center;
      padding: 28px 0 56px;
    }
    .sf-hero-badge {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 999px;
      background: rgba(220,38,38,0.14);
      border: 1px solid rgba(220,38,38,0.35);
      color: #fecaca; font-size: 0.78rem; font-weight: 600;
      margin-bottom: 18px;
    }
    .sf-hero-dot {
      width: 7px; height: 7px; border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 10px #10b981;
    }
    .sf-hero h1 {
      margin: 0 0 16px;
      font-size: clamp(2.1rem, 4.6vw, 3.45rem);
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.03em;
    }
    .sf-gradient-text {
      background: linear-gradient(135deg, #f87171 0%, #ef4444 50%, #fb7185 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .sf-hero p {
      margin: 0 0 28px;
      color: #94a3b8;
      font-size: 1.02rem;
      line-height: 1.65;
      max-width: 520px;
    }
    .sf-hero-ctas { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
    .sf-cta-main {
      background: linear-gradient(135deg, #dc2626, #e11d48);
      color: #fff; border: none; border-radius: 12px;
      padding: 14px 24px; font-size: 0.96rem; font-weight: 700;
      cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease;
      box-shadow: 0 10px 30px rgba(220,38,38,0.38);
    }
    .sf-cta-main:hover { transform: translateY(-2px); box-shadow: 0 14px 36px rgba(220,38,38,0.52); }
    .sf-cta-ghost {
      background: rgba(255,255,255,0.05); color: #e2e8f0;
      border: 1px solid rgba(255,255,255,0.14); border-radius: 12px;
      padding: 13px 20px; font-size: 0.94rem; font-weight: 600;
      cursor: pointer; transition: 0.15s ease;
    }
    .sf-cta-ghost:hover { background: rgba(255,255,255,0.1); border-color: rgba(255,255,255,0.28); }
    .sf-hero-stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 26px;
      padding-top: 20px;
      border-top: 1px solid rgba(255,255,255,0.08);
    }
    .sf-hero-stat {
      background: rgba(20,25,35,0.72);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 12px;
      padding: 12px 10px;
      text-align: center;
    }
    .sf-hero-stat strong { display: block; font-size: 1.25rem; font-weight: 800; color: #fff; line-height: 1.2; }
    .sf-hero-stat span { display: block; font-size: 0.72rem; color: #94a3b8; margin-top: 4px; line-height: 1.25; }

    .sf-mockup-stage { position: relative; padding: 12px 0; }
    .sf-mockup-card {
      background: linear-gradient(180deg, rgba(24,30,44,0.95), rgba(15,20,31,0.95));
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 22px; padding: 22px;
      box-shadow: 0 28px 70px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.15);
      animation: sfFloat 5s ease-in-out infinite;
    }
    @keyframes sfFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-8px); }
    }
    .sf-mockup-topic {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 12px; border-radius: 10px;
      background: rgba(12,15,23,0.75); border: 1px solid rgba(255,255,255,0.06);
      margin-top: 8px; font-size: 0.82rem;
    }
    .sf-float-chip {
      position: absolute;
      padding: 8px 13px; border-radius: 999px;
      background: rgba(20,25,35,0.95);
      border: 1px solid rgba(255,255,255,0.14);
      font-size: 0.76rem; font-weight: 700;
      box-shadow: 0 12px 28px rgba(0,0,0,0.45);
    }
    .sf-chip-1 { top: -6px; right: -8px; color: #fca5a5; }
    .sf-chip-2 { bottom: -10px; left: -10px; color: #fde68a; }

    .sf-section-title { text-align: center; margin: 16px 0 32px; }
    .sf-section-title span {
      font-size: 0.75rem; font-weight: 700; letter-spacing: 0.12em;
      text-transform: uppercase; color: #f87171;
    }
    .sf-section-title h2 {
      margin: 8px 0 10px; font-size: clamp(1.5rem, 3vw, 2.2rem);
      font-weight: 800; letter-spacing: -0.02em;
    }
    .sf-section-title p { margin: 0 auto; max-width: 560px; color: #94a3b8; font-size: 0.94rem; }

    .sf-features-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 56px;
    }
    .sf-feat-card {
      background: rgba(20,25,35,0.72);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 18px; padding: 22px;
      backdrop-filter: blur(8px);
      transition: transform 0.18s ease, border-color 0.18s ease;
    }
    .sf-feat-card:hover { transform: translateY(-4px); border-color: rgba(220,38,38,0.5); }
    .sf-feat-icon {
      width: 44px; height: 44px; border-radius: 12px;
      display: grid; place-items: center; font-size: 1.3rem;
      background: rgba(220,38,38,0.14); border: 1px solid rgba(220,38,38,0.28);
      margin-bottom: 14px;
    }
    .sf-feat-card h3 { margin: 0 0 8px; font-size: 1.02rem; font-weight: 700; }
    .sf-feat-card p { margin: 0; font-size: 0.85rem; color: #94a3b8; line-height: 1.55; }

    .sf-steps-grid {
      display: grid; grid-template-columns: repeat(3, 1fr);
      gap: 16px; margin-bottom: 56px;
    }
    .sf-step-card {
      background: rgba(15,20,31,0.78);
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 18px; padding: 22px;
    }
    .sf-step-num {
      font-size: 0.78rem; font-weight: 800; color: #10b981;
      letter-spacing: 0.08em; margin-bottom: 10px;
    }
    .sf-step-card h4 { margin: 0 0 6px; font-size: 1rem; font-weight: 700; }
    .sf-step-card p { margin: 0; font-size: 0.84rem; color: #94a3b8; line-height: 1.5; }

    .sf-banner-cta {
      background: linear-gradient(135deg, rgba(220,38,38,0.2), rgba(20,25,35,0.92));
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 24px; padding: 38px 24px; text-align: center;
      margin-bottom: 32px;
    }
    .sf-banner-cta h2 { margin: 0 0 10px; font-size: clamp(1.4rem, 2.8vw, 2rem); font-weight: 800; }
    .sf-banner-cta p { margin: 0 auto 22px; max-width: 500px; color: #cbd5e1; font-size: 0.94rem; }
    .sf-home-footer {
      text-align: center; font-size: 0.8rem; color: #64748b;
      padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.06);
    }

    /* ===== BTECHHUB EXACT THEME HOME ===== */
    .bh-wrap { max-width: 1120px; margin: 0 auto; padding: 0 4px 48px; }
    .bh-nav {
      display: flex; justify-content: space-between; align-items: center;
      gap: 14px; padding: 12px 0 22px; flex-wrap: nowrap;
    }
    .bh-logo { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 1.08rem; white-space: nowrap; }
    .bh-logo-box {
      width: 34px; height: 34px; border-radius: 9px;
      background: #dc2626; color: #fff; font-weight: 800; font-size: 0.88rem;
      display: grid; place-items: center; flex-shrink: 0;
    }
    .bh-logo-sub { color: #94a3b8; font-weight: 500; font-size: 0.85rem; }
    .bh-nav-mid { display: flex; align-items: center; gap: 10px; }
    .bh-seg {
      display: inline-flex; background: #141923; border: 1px solid #262e3d;
      border-radius: 999px; padding: 3px; gap: 2px;
    }
    .bh-seg button {
      border: none; background: transparent; color: #94a3b8;
      padding: 6px 14px; border-radius: 999px; font-size: 0.82rem; font-weight: 600;
      cursor: pointer; font-family: inherit;
    }
    .bh-seg button.active { background: #0c0f17; color: #fff; }
    .bh-hero-card {
      background: radial-gradient(circle at 92% 28%, rgba(220,38,38,0.22), transparent 55%),
                  linear-gradient(125deg, #0d111a 0%, #11131b 60%, #1e1015 100%);
      border: 1px solid #232a38; border-radius: 22px;
      padding: 36px 38px; margin-bottom: 18px;
      display: grid; grid-template-columns: 1.35fr 0.75fr; gap: 36px; align-items: center;
    }
    .bh-status-pill {
      display: inline-flex; align-items: center; gap: 7px;
      padding: 5px 12px; border-radius: 999px;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
      color: #e2e8f0; font-size: 0.78rem; font-weight: 600; margin-bottom: 18px;
    }
    .bh-hero-card h1 {
      margin: 0 0 14px; font-size: clamp(2rem, 4.1vw, 3.25rem);
      font-weight: 800; line-height: 1.07; letter-spacing: -0.03em; color: #fff;
    }
    .bh-hero-card h1 span { color: #f87171; }
    .bh-hero-desc { margin: 0 0 26px; color: #cbd5e1; font-size: 0.96rem; line-height: 1.55; max-width: 540px; }
    .bh-hero-btns { display: flex; gap: 12px; flex-wrap: wrap; }
    .bh-btn-red {
      background: #dc2626; color: #fff; border: none; border-radius: 12px;
      padding: 13px 22px; font-size: 0.92rem; font-weight: 700; cursor: pointer; font-family: inherit;
    }
    .bh-btn-red:hover { background: #b91c1c; }
    .bh-btn-dark {
      background: rgba(255,255,255,0.06); color: #f8fafc;
      border: 1px solid rgba(255,255,255,0.14); border-radius: 12px;
      padding: 12px 20px; font-size: 0.92rem; font-weight: 600; cursor: pointer; font-family: inherit;
    }
    .bh-btn-dark:hover { background: rgba(255,255,255,0.12); }
    .bh-prog-card {
      background: rgba(255,255,255,0.035); border: 1px solid rgba(255,255,255,0.09);
      border-radius: 18px; padding: 22px;
    }
    .bh-prog-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; }
    .bh-prog-head span { font-size: 0.74rem; font-weight: 700; letter-spacing: 0.08em; color: #cbd5e1; text-transform: uppercase; }
    .bh-prog-head strong { font-size: 1.65rem; font-weight: 800; color: #fff; }
    .bh-prog-track { height: 7px; background: rgba(255,255,255,0.12); border-radius: 999px; overflow: hidden; margin-bottom: 16px; }
    .bh-prog-fill { height: 100%; background: #10b981; transition: width 0.25s ease; }
    .bh-mini-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 16px; }
    .bh-mini-tile {
      background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.07);
      border-radius: 12px; padding: 10px;
    }
    .bh-mini-tile span { display: block; font-size: 0.7rem; color: #94a3b8; margin-bottom: 3px; }
    .bh-mini-tile strong { font-size: 1.02rem; font-weight: 800; color: #fff; }
    .bh-search-panel {
      background: #10151f; border: 1px solid #202736; border-radius: 16px;
      padding: 14px 16px; margin-bottom: 16px;
    }
    .bh-search-inner {
      display: flex; align-items: center; gap: 10px;
      background: #0b0f17; border: 1px solid #262e3d; border-radius: 11px;
      padding: 11px 14px;
    }
    .bh-search-inner input {
      background: transparent; border: none; color: #f8fafc;
      width: 100%; font-size: 0.92rem; font-family: inherit; outline: none;
    }
    .bh-sem-panel {
      background: #10151f; border: 1px solid #202736; border-radius: 16px;
      padding: 20px 22px; display: flex; justify-content: space-between;
      align-items: center; gap: 16px; flex-wrap: wrap;
    }
    .bh-sem-eyebrow { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.1em; color: #f87171; text-transform: uppercase; margin-bottom: 4px; }
    .bh-sem-title { margin: 0; font-size: 1.35rem; font-weight: 800; }
    .bh-sem-pills { display: flex; gap: 7px; flex-wrap: wrap; }
    .bh-sem-pill {
      background: #0c0f17; border: 1px solid #283044; color: #e2e8f0;
      padding: 7px 14px; border-radius: 999px; font-size: 0.8rem; font-weight: 700;
      cursor: pointer; font-family: inherit;
    }
    .bh-sem-pill:hover { border-color: #475569; }
    .bh-sem-pill.active { background: #dc2626; border-color: #dc2626; color: #fff; }
    @media (max-width: 860px) {
      .bh-hero-card { grid-template-columns: 1fr; padding: 24px 20px; gap: 22px; }
      .bh-logo-sub { display: none; }
      .bh-logo { font-size: 0.98rem; gap: 8px; }
      .bh-logo-box { width: 30px; height: 30px; font-size: 0.78rem; }
      .bh-nav { flex-wrap: wrap; gap: 10px; padding: 10px 0 18px; }
      .bh-nav-mid { order: 3; width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .bh-nav-mid .bh-seg { flex-shrink: 0; }
      .bh-hero-btns .bh-btn-red, .bh-hero-btns .bh-btn-dark { width: 100%; text-align: center; }
    }

    @media (max-width: 860px) {
      .sf-hero { grid-template-columns: 1fr; padding-top: 10px; gap: 32px; }
      .sf-hero-ctas { flex-direction: column; align-items: stretch; }
      .sf-hero-ctas .sf-cta-main, .sf-hero-ctas .sf-cta-ghost { width: 100%; text-align: center; }
      .sf-features-grid, .sf-steps-grid { grid-template-columns: 1fr; }
      .sf-float-chip { position: static; display: inline-block; margin-top: 10px; margin-right: 8px; }
    }

    /* ===== THREE-DOT MENU & GLOBAL VIEWS ===== */
    .sf-menu-wrap { position: relative; }
    .sf-dots-btn {
      width: 38px; height: 38px; border-radius: 10px;
      border: 1px solid #283044; background: #141923; color: #f8fafc;
      font-size: 1.25rem; line-height: 1; cursor: pointer;
      display: grid; place-items: center; transition: 0.15s ease;
    }
    .sf-dots-btn:hover { background: #1c2333; border-color: #3a4561; }
    .sf-dropdown {
      position: absolute; top: 44px; right: 0; min-width: 225px;
      background: #141923; border: 1px solid #2c354b; border-radius: 14px;
      box-shadow: 0 18px 45px rgba(0,0,0,0.6); padding: 6px;
      z-index: 1000;
    }
    .sf-menu-item {
      width: 100%; display: flex; align-items: center; justify-content: space-between;
      gap: 10px; padding: 9px 12px; border: none; background: transparent;
      color: #e2e8f0; border-radius: 9px; font-size: 0.85rem; font-weight: 500;
      cursor: pointer; text-align: left; font-family: inherit;
    }
    .sf-menu-item:hover { background: #1e2638; color: #fff; }
    .sf-menu-item.danger { color: #fca5a5; }
    .sf-menu-item.danger:hover { background: rgba(239,68,68,0.16); }
    .sf-menu-sep { height: 1px; background: #232938; margin: 5px 4px; }
    .sf-menu-badge {
      background: rgba(99,102,241,0.22); color: #c7d2fe;
      padding: 2px 7px; border-radius: 999px; font-size: 0.72rem; font-weight: 700;
    }
    .sf-global-card {
      background: #141923; border: 1px solid #232938; border-radius: 14px;
      padding: 14px 16px; margin-bottom: 10px;
    }
    .sf-global-meta { font-size: 0.75rem; color: #94a3b8; margin-bottom: 5px; }
    .sf-auth-pill {
      display: inline-flex; align-items: center; gap: 6px;
      background: #141923; border: 1px solid #283044; color: #f8fafc;
      padding: 6px 11px; border-radius: 999px; font-size: 0.78rem;
      font-weight: 600; cursor: pointer; font-family: inherit;
      white-space: nowrap; flex-shrink: 0; transition: 0.15s ease;
    }
    .sf-auth-pill:hover { background: #1c2333; border-color: #3a4561; }
    .sf-auth-pill img { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; }
    .sf-auth-avatar-btn {
      width: 36px; height: 36px; border-radius: 50%; padding: 0;
      border: 2px solid #dc2626; background: #141923;
      cursor: pointer; overflow: hidden; flex-shrink: 0;
      display: grid; place-items: center; transition: transform 0.15s ease;
    }
    .sf-auth-avatar-btn:hover { transform: scale(1.06); }
    .sf-auth-avatar-btn img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sf-avatar-fallback {
      width: 100%; height: 100%; display: grid; place-items: center;
      background: linear-gradient(135deg, #dc2626, #e11d48);
      color: #fff; font-size: 0.9rem; font-weight: 800;
    }

    /* ===== SUBJECT DETAIL SCREEN (EXACT SCREENSHOT STYLE) ===== */
    .sf-det-container { max-width: 920px; margin: 0 auto; }
    .sf-det-topbar {
      display: flex; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 16px; flex-wrap: wrap;
    }
    .sf-det-crumb {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      font-size: 0.9rem; color: #94a3b8;
    }
    .sf-det-select {
      background: #0c0f17; color: #f8fafc;
      border: 1px solid #283044; border-radius: 10px;
      padding: 7px 12px; font-size: 0.88rem; font-weight: 600;
      font-family: inherit; cursor: pointer; outline: none;
    }
    .sf-det-select:focus { border-color: #e11d48; }
    .sf-det-reset {
      background: transparent; border: none; color: #94a3b8;
      font-size: 0.84rem; font-weight: 500; cursor: pointer;
      padding: 6px 8px; border-radius: 8px; font-family: inherit;
    }
    .sf-det-reset:hover { color: #fca5a5; background: rgba(239,68,68,0.1); }
    .sf-det-panel {
      background: #0d111a; border: 1px solid #1f2637;
      border-radius: 20px; padding: 18px;
    }
    .sf-unit-tabs {
      display: grid; grid-auto-flow: column; grid-auto-columns: 1fr;
      gap: 8px; margin-bottom: 18px;
    }
    .sf-unit-tab {
      background: #1a202e; border: 1px solid #283044; color: #e2e8f0;
      padding: 9px 10px; border-radius: 10px; font-weight: 700;
      font-size: 0.92rem; cursor: pointer; text-align: center;
      transform: skewX(-12deg); transition: 0.15s ease;
    }
    .sf-unit-tab > span { display: inline-block; transform: skewX(12deg); }
    .sf-unit-tab:hover { background: #232b3e; border-color: #3d4863; }
    .sf-unit-tab.active-done { background: #0f2c24; border-color: #10b981; color: #6ee7b7; }
    .sf-continue-banner {
      display: flex; justify-content: space-between; align-items: center; gap: 14px;
      background: linear-gradient(135deg, #c81e1e, #dc2626);
      color: #fff; border: none; border-radius: 14px; width: 100%;
      padding: 16px 20px; margin-bottom: 16px; cursor: pointer; text-align: left;
      box-shadow: 0 10px 28px rgba(220,38,38,0.28); transition: transform 0.15s ease;
    }
    .sf-continue-banner:hover { transform: translateY(-1px); }
    .sf-continue-banner.all-done {
      background: linear-gradient(135deg, #059669, #10b981);
      box-shadow: 0 10px 28px rgba(16,185,129,0.25);
    }
    .sf-continue-sub { font-size: 0.8rem; opacity: 0.9; margin-bottom: 4px; font-weight: 500; }
    .sf-continue-title { font-size: 1.08rem; font-weight: 700; line-height: 1.3; }
    .sf-det-search {
      display: flex; align-items: center; gap: 10px;
      background: #0b0f18; border: 1px solid #262e40; border-radius: 12px;
      padding: 10px 14px; margin-bottom: 14px;
    }
    .sf-det-search input {
      background: transparent; border: none; color: #f8fafc;
      width: 100%; font-size: 0.92rem; font-family: inherit; outline: none;
    }
    .sf-det-filter-row {
      display: flex; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 18px; flex-wrap: wrap;
    }
    .sf-filter-bar {
      display: inline-flex; gap: 4px; align-items: center; flex-wrap: wrap;
      background: #131824; border: 1px solid #232a3c;
      padding: 5px; border-radius: 12px;
    }
    .sf-filter-pill {
      background: transparent; border: none; color: #94a3b8;
      padding: 7px 14px; border-radius: 8px; font-size: 0.84rem;
      font-weight: 600; cursor: pointer; font-family: inherit; transition: 0.15s ease;
    }
    .sf-filter-pill:hover { color: #f8fafc; background: rgba(255,255,255,0.05); }
    .sf-filter-pill.active { background: #dc2626; color: #fff; }
    .sf-openall-btn {
      background: transparent; border: none; color: #f87171;
      font-size: 0.85rem; font-weight: 700; cursor: pointer; font-family: inherit;
    }
    .sf-openall-btn:hover { text-decoration: underline; }

    /* ===== INLINE YOUTUBE V1/V2/V3 THUMBNAIL PLAYER ===== */
    .sf-topic-head-line {
      display: flex; justify-content: space-between; align-items: flex-start;
      gap: 12px; flex-wrap: wrap;
    }
    .sf-topic-head-line .sf-pills { margin-top: 0; flex-shrink: 0; }
    .sf-yt-panel {
      margin-top: 12px;
      padding: 12px;
      background: #0b0f17;
      border: 1px solid #222a3a;
      border-radius: 14px;
      width: 100%;
    }
    .sf-yt-top-row {
      display: flex; align-items: center; gap: 6px; flex-wrap: nowrap;
      width: 100%; margin-bottom: 10px;
    }
    .sf-yt-pills-scroll {
      display: flex; align-items: center; gap: 6px; flex-wrap: nowrap;
      overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none;
    }
    .sf-yt-pills-scroll::-webkit-scrollbar { display: none; }
    .sf-v-pill {
      background: #1a2030; color: #cbd5e1; border: 1px solid #2c354b;
      padding: 5px 11px; border-radius: 8px; font-size: 0.76rem; font-weight: 700;
      cursor: pointer; font-family: inherit; white-space: nowrap; flex-shrink: 0;
    }
    .sf-v-pill.active { background: #dc2626; border-color: #dc2626; color: #fff; }
    .sf-v-pill.watched { border-color: #10b981; color: #6ee7b7; }
    .sf-v-pill.active.watched { background: #10b981; border-color: #10b981; color: #fff; }
    .sf-yt-watched-meta {
      font-size: 0.74rem; color: #94a3b8; font-weight: 600;
      white-space: nowrap; flex-shrink: 0;
    }
    .sf-yt-player-wrap {
      position: relative; width: 100%; max-width: 400px;
      aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden;
      background: #000; border: 1px solid #283044; cursor: pointer;
    }
    .sf-yt-player-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .sf-yt-player-wrap iframe { width: 100%; height: 100%; border: 0; display: block; }
    .sf-yt-duration {
      position: absolute; bottom: 8px; right: 8px;
      background: rgba(0,0,0,0.85); color: #fff;
      padding: 2px 7px; border-radius: 6px;
      font-size: 0.72rem; font-weight: 700; letter-spacing: 0.02em;
      pointer-events: none;
    }
    .sf-yt-action-bar {
      display: flex; align-items: center; gap: 8px; flex-wrap: nowrap;
      width: 100%; max-width: 400px; margin-top: 10px;
    }
    .sf-yt-mark-btn {
      flex: 1; background: #141923; color: #e2e8f0; border: 1px solid #334155;
      padding: 7px 10px; border-radius: 8px; font-size: 0.76rem; font-weight: 600;
      cursor: pointer; font-family: inherit; white-space: nowrap; text-align: center;
    }
    .sf-yt-mark-btn.done { background: rgba(16,185,129,0.14); border-color: #10b981; color: #6ee7b7; }
    .sf-yt-open-link {
      color: #f87171; font-size: 0.76rem; font-weight: 700;
      text-decoration: none; display: inline-flex; align-items: center; gap: 3px;
      white-space: nowrap; flex-shrink: 0; padding: 7px 10px; border-radius: 8px;
      background: rgba(220,38,38,0.1); border: 1px solid rgba(220,38,38,0.28);
    }
    .sf-yt-open-link:hover { background: rgba(220,38,38,0.18); }
    .sf-yt-add-row {
      display: flex; gap: 6px; margin-top: 10px; max-width: 400px; flex-wrap: nowrap;
    }
    .sf-yt-play-btn {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 56px; height: 40px; border-radius: 12px;
      background: #dc2626; color: #fff; border: none;
      display: grid; place-items: center; font-size: 1.15rem;
      box-shadow: 0 8px 24px rgba(0,0,0,0.55); cursor: pointer;
    }
    .sf-yt-player-wrap iframe { width: 100%; height: 100%; border: 0; display: block; }
    .sf-yt-duration {
      position: absolute; bottom: 8px; right: 8px;
      background: rgba(0,0,0,0.85); color: #fff;
      padding: 2px 7px; border-radius: 6px;
      font-size: 0.72rem; font-weight: 700; letter-spacing: 0.02em;
      pointer-events: none;
    }
    .sf-yt-add-row {
      display: flex; gap: 8px; margin-top: 10px; max-width: 480px; flex-wrap: wrap;
    }
  `;
  document.head.appendChild(style);

  // Remove any previously created root
  const oldRoot = document.getElementById('sf-custom-root');
  if (oldRoot) oldRoot.remove();

  const rootApp = document.createElement('div');
  rootApp.id = 'sf-custom-root';
  document.body.appendChild(rootApp);

  let currentView = 'home'; // 'home' | 'upload' | 'subjects' | 'detail' | 'doubts' | 'bookmarks'
  let activeSubjectIndex = null;
  let selectedSemester = 'all'; // 'all' | 1..8
  let menuOpen = false;
  let searchOpen = false;
  let searchQuery = '';
  let detailFilter = 'all'; // 'all' | 'remaining' | 'completed' | 'doubts' | 'imp'
  let detailSearch = '';
  let openYtKey = null; // 'si-ui-ti'
  let activeVideoMap = {}; // { 'si-ui-ti': 0 }
  let playingYtKey = null; // 'si-ui-ti-vi'
  let addYtFormKey = null; // 'si-ui-ti'
  let modalState = null; // { type: 'yt'|'doubt'|'bm', si, ui, ti }

  function semOptionsHtml(selected) {
    const sel = Number(selected) || 1;
    return [1, 2, 3, 4, 5, 6, 7, 8]
      .map(n => `<option value="${n}" ${n === sel ? 'selected' : ''}>Sem ${n}</option>`)
      .join('');
  }

  // Smart PDF line extractor (preserves lines by Y-coordinate)
  async function extractPdfText(arrayBuffer) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const allLines = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const rows = [];
      for (const item of content.items) {
        const str = (item.str || '').trim();
        if (!str) continue;
        const y = Math.round(item.transform[5] / 4) * 4;
        let row = rows.find(r => Math.abs(r.y - y) <= 4);
        if (!row) {
          row = { y, items: [] };
          rows.push(row);
        }
        row.items.push({ x: item.transform[4], str });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) {
        r.items.sort((a, b) => a.x - b.x);
        const line = r.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
        if (line) allLines.push(line);
      }
    }
    return { text: allLines.join('\n'), pages: pdf.numPages };
  }

  function splitTopicsRespectingParens(str) {
    const parts = [];
    let current = '';
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if ((ch === ',' || ch === ';' || ch === '•') && depth === 0) {
        const piece = current.trim().replace(/^and\s+/i, '').replace(/\.$/, '').trim();
        if (piece.length > 2) parts.push(piece);
        current = '';
      } else {
        current += ch;
      }
    }
    const last = current.trim().replace(/^and\s+/i, '').replace(/\.$/, '').trim();
    if (last.length > 2) parts.push(last);
    return parts;
  }

  function isEndOfSyllabusSection(line) {
    return /^(text\s*books?|reference\s*books?|references|suggested\s+readings?|recommended\s+books?|bibliography|web\s+resources?|e[\-\s]?books?|online\s+resources?|course\s+outcomes?|program\s+outcomes?|co[\-\s]?po\s+mapping|evaluation\s+scheme|assessment\s+scheme|marking\s+scheme)\s*[:\-]?$/i.test(line);
  }

  function isNoiseLine(line) {
    return (
      /^(syllabus|contents|course\s+objectives?|prerequisites?|credits?|hours?|lectures?)\s*[:\-]?$/i.test(line) ||
      /^page\s+\d+(\s+of\s+\d+)?$/i.test(line) ||
      /^[\-_=*•\s:.,;]+$/.test(line)
    );
  }

  function isAllCapsHeading(line) {
    if (line.length < 4 || line.length > 80) return false;
    const letters = line.replace(/[^A-Za-z]/g, '');
    if (letters.length < 4) return false;
    return letters === letters.toUpperCase() && !/^(UNIT|MODULE|CHAPTER)\b/i.test(line);
  }

  function parseUnitHeader(line) {
    // Matches: "Unit 1", "Unit - I", "Module 2: Foo", "UNIT-1: Bar", "Module 1 - Baz", "## Foo"
    if (/^##\s+/.test(line)) {
      return { title: line.replace(/^##\s+/, '').trim() };
    }
    const m = line.match(/^(?:unit|module|chapter|section)\s*[-:.\s]*([0-9]{1,2}|[IVX]{1,4})?\s*[-:.–—]?\s*(.*)$/i);
    if (!m) return null;
    const rest = (m[2] || '').replace(/^[-:.–—\s]+/, '').trim();
    // Avoid treating just a bare number as a unit title
    if (/^\d+$/.test(rest)) return { title: '' };
    return { title: rest };
  }

  function shouldMergeLines(prev, next) {
    if (!prev || !next) return false;
    if (/[,;:\-–—]$/.test(prev)) return true;
    if (/\b(and|or|of|the|to|in|for|with|by|from|on|at|as|its|their|between|into|using)$/i.test(prev)) return true;
    if (/^[a-z(]/.test(next)) return true;
    // Unclosed parenthesis
    const opens = (prev.match(/\(/g) || []).length;
    const closes = (prev.match(/\)/g) || []).length;
    if (opens > closes) return true;
    return false;
  }

  function parseSyllabus(text) {
    const rawLines = text
      .split(/\r?\n/)
      .map(l => l.replace(/\s+/g, ' ').trim())
      .filter(l => l && !isNoiseLine(l));

    const subjects = [];
    let currentSub = null;
    let currentUnit = null;
    let pendingUnitTitle = false;
    let pendingCode = null;

    // Collect raw topic lines per unit so wrapped lines can be merged before splitting on commas
    const flushBuffer = (unit, buffer) => {
      if (!unit || !buffer.length) return;
      const merged = [];
      for (const line of buffer) {
        const clean = line.replace(/^[-*•●▪]\s+/, '').trim();
        if (!clean) continue;
        if (merged.length && shouldMergeLines(merged[merged.length - 1], clean)) {
          merged[merged.length - 1] = merged[merged.length - 1].replace(/\s+$/, '') + ' ' + clean;
        } else {
          merged.push(clean);
        }
      }
      for (const block of merged) {
        // Strip leading "Subheading:" inside a block only if it's very long after colon
        const colonIdx = block.indexOf(':');
        if (colonIdx > 0 && colonIdx < 50 && block.length - colonIdx > 25) {
          const head = block.slice(0, colonIdx).trim();
          const tail = block.slice(colonIdx + 1).trim();
          const subTopics = splitTopicsRespectingParens(tail);
          if (subTopics.length > 1) {
            unit.topics.push(...subTopics.map(makeTopic));
            continue;
          }
          if (head && tail) {
            unit.topics.push(makeTopic(`${head}: ${tail}`));
            continue;
          }
        }
        const split = splitTopicsRespectingParens(block);
        if (split.length > 1) {
          unit.topics.push(...split.map(makeTopic));
        } else if (block.length > 2) {
          unit.topics.push(makeTopic(block.replace(/\.$/, '').trim()));
        }
      }
      buffer.length = 0;
    };

    const makeTopic = title => ({
      title,
      done: false,
      yt: [],
      bookmarked: false,
      doubts: [],
      questions: []
    });

    let topicBuffer = [];
    let skippingTrailingSection = false;

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];

      // Stop adding topics when hitting Text Books / Reference Books / Course Outcomes etc.
      if (isEndOfSyllabusSection(line)) {
        flushBuffer(currentUnit, topicBuffer);
        skippingTrailingSection = true;
        pendingUnitTitle = false;
        continue;
      }

      // Check standalone course code like "MA-301"
      const soloCode = line.match(/^([A-Z]{2,5}[-\s]?\d{3}[A-Z]?)$/);
      if (soloCode) {
        skippingTrailingSection = false;
        pendingCode = soloCode[1].replace(/\s+/, '-');
        continue;
      }

      // Check course code + title on same line like "MA-301 Probability & Statistics"
      const codeMatch = line.match(/^([A-Z]{2,5}[-\s]?\d{3}[A-Z]?)\s*[:\-–—]?\s+(.+)$/);
      const isExplicitSub = /^(subject|course|paper)\s*[:\-]/i.test(line) || /^#\s+/.test(line);
      const isCapsSub = isAllCapsHeading(line) && (!currentSub || !currentUnit || pendingCode);

      if (isExplicitSub || (codeMatch && line.length < 95) || isCapsSub) {
        skippingTrailingSection = false;
        flushBuffer(currentUnit, topicBuffer);
        let code = pendingCode || `SUB-${subjects.length + 1}`;
        let name = line;
        if (codeMatch) {
          code = codeMatch[1].replace(/\s+/, '-');
          name = codeMatch[2].trim();
        } else if (isExplicitSub) {
          name = line.replace(/^(subject|course|paper)\s*[:\-]\s*/i, '').replace(/^#\s+/, '').trim();
        }
        pendingCode = null;
        pendingUnitTitle = false;
        currentSub = { code, name: name || 'Subject', units: [] };
        subjects.push(currentSub);
        currentUnit = null;
        continue;
      }

      // Skip all book references / trailing lines until a new subject starts
      if (skippingTrailingSection) continue;

      // Check Unit / Module header
      const unitInfo = parseUnitHeader(line);
      if (unitInfo) {
        flushBuffer(currentUnit, topicBuffer);
        if (!currentSub) {
          currentSub = { code: pendingCode || `SUB-${subjects.length + 1}`, name: 'My Syllabus', units: [] };
          subjects.push(currentSub);
          pendingCode = null;
        }
        if (unitInfo.title) {
          currentUnit = { title: unitInfo.title.replace(/:$/, '').trim(), topics: [], open: true };
          pendingUnitTitle = false;
        } else {
          // Wait for next line to become the unit title
          currentUnit = { title: `Unit ${currentSub.units.length + 1}`, topics: [], open: true };
          pendingUnitTitle = true;
        }
        currentSub.units.push(currentUnit);
        continue;
      }

      // If previous line was just "Module 1" / "Unit 1", use this line as its title!
      if (pendingUnitTitle && currentUnit) {
        currentUnit.title = line.replace(/^[-:.–—\s]+/, '').replace(/:$/, '').trim() || currentUnit.title;
        pendingUnitTitle = false;
        continue;
      }

      // Skip stray pure numbers or short header artifacts
      if (/^\d{1,2}$/.test(line)) continue;

      if (!currentSub) {
        currentSub = { code: pendingCode || `SUB-${subjects.length + 1}`, name: 'My Syllabus', units: [] };
        subjects.push(currentSub);
        pendingCode = null;
      }
      if (!currentUnit) {
        currentUnit = { title: 'Unit 1', topics: [], open: true };
        currentSub.units.push(currentUnit);
      }

      topicBuffer.push(line);
    }

    flushBuffer(currentUnit, topicBuffer);
    // Drop any empty units
    for (const sub of subjects) {
      sub.units = sub.units.filter(u => u.topics.length > 0);
    }
    return subjects.filter(s => s.units.length > 0);
  }

  function normalizeTopic(t) {
    t.yt = Array.isArray(t.yt)
      ? t.yt.map(v => (typeof v === 'string' ? { url: v, label: '' } : v))
      : [];
    t.doubts = Array.isArray(t.doubts)
      ? t.doubts.map(d => (typeof d === 'string' ? { text: d, resolved: false } : d))
      : [];
    t.questions = Array.isArray(t.questions) ? t.questions : [];
    return t;
  }

  function render() {
    const data = loadData();
    // Gate Upload, Tracker, Doubts & Bookmarks behind Google Login
    if (!fbUser && currentView !== 'home') {
      currentView = 'home';
      activeSubjectIndex = null;
    }
    if (currentView === 'home') {
      renderHomePage(data);
    } else if (currentView === 'upload') {
      renderUploadScreen(true);
    } else if (currentView === 'doubts') {
      renderAllDoubtsView(data);
    } else if (currentView === 'bookmarks') {
      renderAllBookmarksView(data);
    } else if (activeSubjectIndex !== null && data[activeSubjectIndex]) {
      renderSubjectDetail(data[activeSubjectIndex], activeSubjectIndex);
    } else if (data.length) {
      renderSubjectsGrid(data);
    } else {
      currentView = 'home';
      renderHomePage(data);
    }
    renderModal();
  }

  function renderHomePage(data) {
    const activeSem = selectedSemester === 'all' ? 1 : Number(selectedSemester) || 1;
    const totalSubs = data.length;
    const allTopics = data.flatMap(s => s.units.flatMap(u => u.topics.map(normalizeTopic)));
    const totalTopics = allTopics.length;
    const doneTopics = allTopics.filter(t => t.done).length;
    const overallPct = totalTopics ? Math.round((doneTopics / totalTopics) * 100) : 0;
    const openDoubtsTotal = allTopics.reduce((acc, t) => acc + t.doubts.filter(d => !d.resolved).length, 0);
    const starredTotal = allTopics.filter(t => t.bookmarked || t.questions.length).length;

    // Active semester stats
    const semSubs = data.filter(s => (Number(s.semester) || 1) === activeSem);
    const semTopics = semSubs.flatMap(s => s.units.flatMap(u => u.topics.map(normalizeTopic)));
    const semDone = semTopics.filter(t => t.done).length;
    const semTotal = semTopics.length;
    const semPct = semTotal ? Math.round((semDone / semTotal) * 100) : 0;
    const semVideos = semTopics.reduce((acc, t) => acc + t.yt.length, 0);
    const semStarred = semTopics.filter(t => t.bookmarked || t.questions.length).length;
    const semSubNames = semSubs.length
      ? semSubs.map(s => s.name).slice(0, 4).join(', ')
      : 'Upload PDF, Word (.docx), ya text syllabus — unit-wise topics, YouTube links, doubts & important questions.';

    rootApp.innerHTML = `
      <div class="bh-wrap">
        <!-- Top BtechHub Navbar -->
        <nav class="bh-nav">
          <div class="bh-logo">
            <div class="bh-logo-box">ST</div>
            <span>Syllabus Tracker</span>
            <span class="bh-logo-sub">&bull; B.Tech 1–8 Sem</span>
          </div>
          <div class="bh-nav-mid">
            <div class="bh-seg">
              <button class="active">Home</button>
              <button id="bh-nav-tracker">Tracker</button>
            </div>
            <button class="sf-btn sf-btn-primary" id="sf-nav-upload" style="padding:8px 13px;font-size:0.82rem;white-space:nowrap;">+ Upload</button>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-shrink:0;">
            ${authPillHtml()}
            <div class="sf-menu-wrap">
              <button class="sf-dots-btn" id="sf-home-dots-btn" title="Menu" aria-label="Menu">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>
              </button>
              ${menuOpen ? `
                <div class="sf-dropdown">
                  ${authMenuItemHtml()}
                  ${totalSubs > 0 ? `<button class="sf-menu-item" id="sf-hm-subjects"><span>🎓 My Subjects</span><span class="sf-menu-badge">${totalSubs}</span></button>` : ''}
                  <button class="sf-menu-item" id="sf-hm-upload"><span>📤 Upload Syllabus</span></button>
                  <button class="sf-menu-item" id="sf-hm-doubts"><span>❓ All Doubts</span><span class="sf-menu-badge">${openDoubtsTotal}</span></button>
                  <button class="sf-menu-item" id="sf-hm-bookmarks"><span>⭐ Bookmarked Qs</span><span class="sf-menu-badge">${starredTotal}</span></button>
                  <div class="sf-menu-sep"></div>
                  <label class="sf-menu-item" style="cursor:pointer;">
                    <span>📥 Import JSON</span>
                    <input type="file" id="sf-hm-import" accept=".json" hidden />
                  </label>
                  <button class="sf-menu-item" id="sf-hm-export"><span>💾 Export JSON</span></button>
                  <button class="sf-menu-item" onclick="window.__sfInstallApp()"><span>📲 Install App</span></button>
                  <button class="sf-menu-item" onclick="window.__sfOpenAuthSetup()"><span>🔐 Google Sync Setup</span></button>
                  ${totalSubs > 0 ? `<div class="sf-menu-sep"></div><button class="sf-menu-item danger" id="sf-hm-clear"><span>🗑 Clear All Data</span></button>` : ''}
                </div>
              ` : ''}
            </div>
          </div>
        </nav>

        <!-- Hero Banner Card -->
        <section class="bh-hero-card">
          <div>
            <div class="bh-status-pill">
              <span class="sf-hero-dot"></span>
              <span>B.Tech &bull; Semester ${activeSem} &bull; ${semSubs.length ? `${semSubs.length} Subjects Loaded` : 'Ready to Upload'}</span>
            </div>
            <h1>All 8 semesters. <span>One syllabus hub</span> that moves with you.</h1>
            <p class="bh-hero-desc">${esc(semSubNames)}</p>
            <div class="bh-hero-btns">
              ${totalSubs > 0
                ? `<button class="bh-btn-red" id="sf-hero-open">Continue Studying →</button>
                   <button class="bh-btn-dark" id="sf-hero-upload">Upload Syllabus</button>`
                : `<button class="bh-btn-red" id="sf-hero-upload">Upload Syllabus →</button>`
              }
            </div>
          </div>

          <div class="bh-prog-card">
            <div class="bh-prog-head">
              <span>Sem ${activeSem} Progress</span>
              <strong>${semPct}%</strong>
            </div>
            <div class="bh-prog-track">
              <div class="bh-prog-fill" style="width:${semPct}%;"></div>
            </div>
            <div class="bh-mini-grid">
              <div class="bh-mini-tile">
                <span>Done</span>
                <strong>${semDone}/${semTotal}</strong>
              </div>
              <div class="bh-mini-tile">
                <span>Videos</span>
                <strong style="color:#f87171;">${semVideos}</strong>
              </div>
              <div class="bh-mini-tile">
                <span>Starred</span>
                <strong style="color:#38bdf8;">${semStarred}</strong>
              </div>
            </div>
            <div style="font-size:0.78rem;color:#94a3b8;line-height:1.45;">
              B.Tech Overall:<br/>
              <strong style="color:#f8fafc;">${overallPct}% (${doneTopics}/${totalTopics} topics across 8 sems)</strong>
            </div>
          </div>
        </section>

        <!-- Features Section -->
        <div class="sf-section-title" style="margin-top:44px;">
          <span>Powerful Features</span>
          <h2>Everything You Need To Crack Your Exams</h2>
          <p>PDF se lekar exam revision tak — poora study workflow ek single fast workspace mein.</p>
        </div>
        <div class="sf-features-grid">
          <div class="sf-feat-card">
            <div class="sf-feat-icon">📄</div>
            <h3>PDF, Word &amp; TXT Upload</h3>
            <p>Direct syllabus PDF ya .docx file upload karein. Reference Books aur Text Books automatically skip ho jaate hain.</p>
          </div>
          <div class="sf-feat-card">
            <div class="sf-feat-icon">🧩</div>
            <h3>Manual Unit-Wise Paste</h3>
            <p>Extracted text se copy karke seedha Unit 1, Unit 2, Unit 3 mein paste karein — brackets aur wrapped lines cleanly merge hongi.</p>
          </div>
          <div class="sf-feat-card">
            <div class="sf-feat-icon">📺</div>
            <h3>YouTube Links &amp; Preview</h3>
            <p>Har topic ke neeche apna favorite YouTube lecture ya playlist link save karein aur modal mein inline watch karein.</p>
          </div>
          <div class="sf-feat-card">
            <div class="sf-feat-icon">📊</div>
            <h3>Real-Time Progress Tracking</h3>
            <p>Har topic checkbox ke saath unit-wise aur subject-wise percentage bars live update hote hain.</p>
          </div>
          <div class="sf-feat-card">
            <div class="sf-feat-icon">❓</div>
            <h3>Topic-Wise Doubt Tracker</h3>
            <p>Padhte waqt jo bhi doubt aaye usi topic ke <code>?</code> button mein likhein aur solve hone par Resolved mark karein.</p>
          </div>
          <div class="sf-feat-card">
            <div class="sf-feat-icon">⭐</div>
            <h3>Important Questions &amp; Backup</h3>
            <p>Har topic ke important questions star/bookmark karein. JSON Export ke saath data hamesha safe rakhein.</p>
          </div>
        </div>

        <!-- How It Works -->
        <div class="sf-section-title">
          <span>How It Works</span>
          <h2>3 Simple Steps Mein Ready</h2>
        </div>
        <div class="sf-steps-grid">
          <div class="sf-step-card">
            <div class="sf-step-num">STEP 01</div>
            <h4>Upload Your Syllabus</h4>
            <p>Apna PDF, Word (.docx), TXT file drag &amp; drop karein ya text paste karein.</p>
          </div>
          <div class="sf-step-card">
            <div class="sf-step-num">STEP 02</div>
            <h4>Separate Unit-Wise</h4>
            <p>Auto-preview mein edit karein ya manual Unit-Wise boxes mein copy-paste karke clean save karein.</p>
          </div>
          <div class="sf-step-card">
            <div class="sf-step-num">STEP 03</div>
            <h4>Track, Watch &amp; Master</h4>
            <p>YouTube lectures add karein, doubts note karein, important Qs bookmark karein aur 100% complete karein.</p>
          </div>
        </div>

        <!-- Bottom CTA -->
        <div class="sf-banner-cta">
          <h2>Ready to organize your entire semester?</h2>
          <p>Koi signup nahi, koi clutter nahi. Apna syllabus upload karein aur turant tracking start karein.</p>
          <button class="bh-btn-red" id="sf-bottom-upload">Upload Syllabus Now →</button>
        </div>

        <footer class="sf-home-footer">
          Syllabus Tracker &bull; Smart Syllabus &amp; Study Tracker &bull; Saved privately in your browser
        </footer>
      </div>
    `;

    const requireLogin = () => {
      menuOpen = false;
      render();
      window.__sfOpenLoginModal();
    };
    const goUpload = () => { if (!fbUser) return requireLogin(); menuOpen = false; currentView = 'upload'; activeSubjectIndex = null; render(); };
    const goSubjects = () => { if (!fbUser) return requireLogin(); menuOpen = false; currentView = 'subjects'; activeSubjectIndex = null; render(); };

    document.getElementById('sf-nav-upload').onclick = goUpload;
    document.getElementById('sf-hero-upload').onclick = goUpload;
    const bottomUpload = document.getElementById('sf-bottom-upload');
    if (bottomUpload) bottomUpload.onclick = goUpload;

    const navTracker = document.getElementById('bh-nav-tracker');
    if (navTracker) navTracker.onclick = goSubjects;

    const semSel = document.getElementById('bh-sem-select');
    if (semSel) semSel.onchange = e => { selectedSemester = Number(e.target.value); render(); };

    const sForm = document.getElementById('bh-search-form');
    if (sForm) {
      sForm.onsubmit = e => {
        e.preventDefault();
        const val = document.getElementById('bh-search-input').value.trim();
        searchQuery = val;
        searchOpen = Boolean(val);
        selectedSemester = 'all';
        currentView = 'subjects';
        render();
      };
    }

    document.getElementById('sf-home-dots-btn').onclick = e => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      render();
    };

    if (menuOpen) {
      const hmSubs = document.getElementById('sf-hm-subjects');
      if (hmSubs) hmSubs.onclick = goSubjects;
      const hmUp = document.getElementById('sf-hm-upload');
      if (hmUp) hmUp.onclick = goUpload;
      const hmD = document.getElementById('sf-hm-doubts');
      if (hmD) hmD.onclick = () => { if (!fbUser) return requireLogin(); menuOpen = false; currentView = 'doubts'; render(); };
      const hmB = document.getElementById('sf-hm-bookmarks');
      if (hmB) hmB.onclick = () => { if (!fbUser) return requireLogin(); menuOpen = false; currentView = 'bookmarks'; render(); };
      const hmImp = document.getElementById('sf-hm-import');
      if (hmImp) {
        hmImp.onchange = async e => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            const parsed = JSON.parse(await file.text());
            if (Array.isArray(parsed)) {
              saveData(parsed);
              menuOpen = false;
              currentView = 'subjects';
              selectedSemester = 'all';
              render();
            } else {
              alert('Invalid JSON backup file.');
            }
          } catch {
            alert('Invalid JSON backup file.');
          }
        };
      }
      const hmExp = document.getElementById('sf-hm-export');
      if (hmExp) hmExp.onclick = () => {
        menuOpen = false;
        const blob = new Blob([JSON.stringify(loadData(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'syllabus-tracking-backup.json';
        a.click();
        render();
      };
      const hmClr = document.getElementById('sf-hm-clear');
      if (hmClr) hmClr.onclick = () => {
        menuOpen = false;
        render();
        openConfirmDialog({
          icon: '⚠️',
          title: 'Clear All Data?',
          message: 'Saara uploaded syllabus, subjects, YouTube links, doubts aur progress permanently delete ho jayega.',
          confirmLabel: 'Clear Everything',
          onConfirm: () => {
            saveData([]);
            activeSubjectIndex = null;
            selectedSemester = 'all';
            currentView = 'home';
            render();
          }
        });
      };
      setTimeout(() => {
        const closeOutside = ev => {
          if (!ev.target.closest || !ev.target.closest('.sf-menu-wrap')) {
            menuOpen = false;
            document.removeEventListener('click', closeOutside);
            render();
          }
        };
        document.addEventListener('click', closeOutside);
      }, 0);
    }

    const heroOpen = document.getElementById('sf-hero-open');
    if (heroOpen) heroOpen.onclick = goSubjects;

    const heroDemo = document.getElementById('sf-hero-demo');
    if (heroDemo) {
      heroDemo.onclick = () => {
        const demo = parseSyllabus(SAMPLE_SYLLABUS).map(s => ({ ...s, semester: activeSem }));
        saveData(demo);
        currentView = 'subjects';
        activeSubjectIndex = null;
        render();
      };
    }
  }

  window.__sfHomeSwitchSem = n => { selectedSemester = n; render(); };

  function renderUploadScreen(showBack) {
    rootApp.innerHTML = `
      <div class="sf-upload-card">
        <div class="sf-header" style="margin-bottom:8px;">
          <h2>📤 Upload Syllabus</h2>
          ${showBack ? `<button class="sf-btn" id="sf-back-btn">← Back</button>` : ''}
        </div>
        <p style="color:#94a3b8;font-size:0.9rem;margin:0 0 20px;line-height:1.5;">
          Apna syllabus upload karein (<b>.pdf</b>, <b>.docx</b>, <b>.txt</b>, <b>.md</b>, <b>.csv</b>) ya neeche paste karein. Subject-wise cards aur tracking automatically ban jayega.
        </p>
        <div class="sf-dropzone" id="sf-dropzone">
          <label for="sf-file-input" class="sf-btn sf-btn-primary" style="display:inline-block;padding:11px 22px;font-size:0.92rem;">
            📄 Choose Syllabus File
          </label>
          <input type="file" id="sf-file-input" accept=".pdf,.docx,.txt,.md,.csv,.text" hidden />
          <div id="sf-file-status" style="margin-top:10px;font-size:0.82rem;color:#94a3b8;">
            PDF, Word (.docx), TXT, MD, CSV — ya file yahan drag &amp; drop karein
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:0.8rem;color:#94a3b8;">Ya syllabus text paste karein:</span>
          <button class="sf-btn" id="sf-sample-btn" style="padding:5px 10px;font-size:0.76rem;">Load Sample</button>
        </div>
        <textarea id="sf-textarea" class="sf-textarea" rows="8" placeholder="MA-301 Probability, Statistics & Queuing Theory&#10;Unit 1: Random Variables&#10;- Introduction to Probability&#10;- Random variables (discrete and continuous)"></textarea>
        <button id="sf-generate-btn" class="sf-btn sf-btn-success" style="width:100%;padding:13px;font-size:0.96rem;">
          Generate Subject-Wise Syllabus →
        </button>

        <div style="margin-top:24px;padding-top:20px;border-top:1px solid #232938;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:1rem;">🧩 Manual Unit-Wise Paste</h3>
              <p style="margin:3px 0 0;font-size:0.78rem;color:#94a3b8;">Upar se copy karke niche Unit 1, Unit 2, Unit 3 mein paste karein — topics automatically split ho jayenge.</p>
            </div>
            <button type="button" class="sf-btn sf-btn-primary" id="sf-manual-add-unit" style="padding:6px 12px;font-size:0.8rem;">+ Add Unit</button>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
            <select id="sf-manual-sem" class="sf-input" style="max-width:110px;font-weight:600;">
              ${semOptionsHtml(selectedSemester === 'all' ? 1 : selectedSemester)}
            </select>
            <input type="text" id="sf-manual-code" class="sf-input" style="max-width:120px;font-weight:700;" placeholder="Code (MA-301)" />
            <input type="text" id="sf-manual-subject" class="sf-input" style="flex:1;min-width:160px;" placeholder="Subject Name (e.g. Probability & Statistics)" />
          </div>
          <div id="sf-manual-units-container"></div>
          <button type="button" id="sf-manual-save-btn" class="sf-btn sf-btn-success" style="width:100%;padding:12px;font-size:0.94rem;margin-top:6px;">
            ✅ Save Unit-Wise Syllabus →
          </button>
        </div>
      </div>
    `;

    if (showBack) {
      document.getElementById('sf-back-btn').onclick = () => {
        activeSubjectIndex = null;
        currentView = loadData().length ? 'subjects' : 'home';
        render();
      };
    }

    document.getElementById('sf-sample-btn').onclick = () => {
      document.getElementById('sf-textarea').value = SAMPLE_SYLLABUS;
    };

    const handleFile = async file => {
      if (!file) return;
      const statusEl = document.getElementById('sf-file-status');
      const textarea = document.getElementById('sf-textarea');
      const ext = file.name.split('.').pop().toLowerCase();
      statusEl.textContent = `Reading ${file.name}...`;
      try {
        if (ext === 'pdf') {
          const { text, pages } = await extractPdfText(await file.arrayBuffer());
          textarea.value = text;
          statusEl.textContent = `✅ Loaded PDF: ${file.name} (${pages} pages)`;
        } else if (ext === 'docx') {
          const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
          textarea.value = (res.value || '').trim();
          statusEl.textContent = `✅ Loaded Word: ${file.name}`;
        } else {
          textarea.value = await file.text();
          statusEl.textContent = `✅ Loaded: ${file.name}`;
        }
      } catch (err) {
        statusEl.textContent = `❌ Error: ${err.message}`;
      }
    };

    document.getElementById('sf-file-input').addEventListener('change', e => handleFile(e.target.files[0]));

    const dz = document.getElementById('sf-dropzone');
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('dragover');
      handleFile(e.dataTransfer.files[0]);
    });

    document.getElementById('sf-generate-btn').onclick = () => {
      const text = document.getElementById('sf-textarea').value.trim();
      if (!text) return;
      const parsed = parseSyllabus(text);
      if (!parsed.length) {
        alert('Koi unit ya topic detect nahi hua. Text check karke dubara try karein.');
        return;
      }
      renderUnitWisePreview(parsed, showBack);
    };

    // Inline Manual Unit-Wise Builder
    const manualUnitsContainer = document.getElementById('sf-manual-units-container');
    let manualUnitCounter = 0;

    function addManualUnitRow(defaultTitle = '') {
      manualUnitCounter++;
      const row = document.createElement('div');
      row.className = 'sf-manual-unit-row';
      row.style.cssText = 'background:#0c0f17;border:1px solid #232938;border-radius:12px;padding:12px;margin-bottom:10px;';
      row.innerHTML = `
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
          <span style="background:#e11d48;color:#fff;font-size:0.74rem;font-weight:700;padding:4px 9px;border-radius:6px;flex-shrink:0;">Unit ${manualUnitCounter}</span>
          <input type="text" class="sf-input sf-mu-title" style="flex:1;padding:7px 10px;" value="${esc(defaultTitle)}" placeholder="Unit title (e.g. Random Variables)" />
          <button type="button" class="sf-btn sf-btn-danger sf-mu-del" style="padding:5px 8px;font-size:0.74rem;" title="Remove Unit">✕</button>
        </div>
        <textarea class="sf-textarea sf-mu-topics" rows="3" style="margin:0;font-size:0.82rem;" placeholder="Upar se is Unit ke topics yahan paste karein..."></textarea>
      `;
      row.querySelector('.sf-mu-del').onclick = () => {
        if (manualUnitsContainer.children.length <= 1) return;
        row.remove();
        [...manualUnitsContainer.children].forEach((el, idx) => {
          const badge = el.querySelector('span');
          if (badge) badge.textContent = `Unit ${idx + 1}`;
        });
      };
      manualUnitsContainer.appendChild(row);
    }

    addManualUnitRow();
    document.getElementById('sf-manual-add-unit').onclick = () => addManualUnitRow();

    document.getElementById('sf-manual-save-btn').onclick = () => {
      const semester = Number(document.getElementById('sf-manual-sem').value) || 1;
      const code = document.getElementById('sf-manual-code').value.trim() || `SUB-${loadData().length + 1}`;
      const name = document.getElementById('sf-manual-subject').value.trim() || 'My Syllabus';
      const rows = [...manualUnitsContainer.querySelectorAll('.sf-manual-unit-row')];
      const units = [];

      rows.forEach((row, idx) => {
        const title = row.querySelector('.sf-mu-title').value.trim() || `Unit ${idx + 1}`;
        const rawText = row.querySelector('.sf-mu-topics').value.trim();
        if (!rawText) return;

        // Merge wrapped lines then split cleanly by commas/semicolons/newlines while respecting ()
        const rawLines = rawText.split(/\r?\n/).map(l => l.replace(/^[-*•●▪]\s+/, '').trim()).filter(Boolean);
        const merged = [];
        for (const l of rawLines) {
          if (merged.length && shouldMergeLines(merged[merged.length - 1], l)) {
            merged[merged.length - 1] += ' ' + l;
          } else {
            merged.push(l);
          }
        }
        const topics = [];
        for (const block of merged) {
          const parts = splitTopicsRespectingParens(block);
          for (const p of parts) {
            if (p.length > 1) {
              topics.push({ title: p, done: false, yt: [], bookmarked: false, doubts: [], questions: [] });
            }
          }
        }
        if (topics.length) {
          units.push({ title, topics, open: true });
        }
      });

      if (!units.length) {
        alert('Kam se kam 1 unit mein topics paste karein.');
        return;
      }

      saveData([...loadData(), { semester, code, name, units }]);
      selectedSemester = semester;
      currentView = 'subjects';
      activeSubjectIndex = null;
      render();
    };
  }

  function renderUnitWisePreview(parsedSubjects, showBack) {
    rootApp.innerHTML = `
      <div class="sf-upload-card" style="max-width:680px;margin-top:20px;">
        <div class="sf-header" style="margin-bottom:8px;">
          <h2>🧩 Unit-Wise Preview &amp; Edit</h2>
          <button class="sf-btn" id="sf-preview-back-btn">← Raw Text</button>
        </div>
        <p style="color:#94a3b8;font-size:0.86rem;margin:0 0 16px;">
          Text Books / Reference Books automatically hata diye gaye hain. Niche har <b>Unit</b> alag card mein hai — save karne se pehle Title ya Topics (1 topic per line) edit kar sakte hain.
        </p>
        <div id="sf-preview-list">
          ${parsedSubjects.map((sub, si) => `
            <div style="background:#0c0f17;border:1px solid #283044;border-radius:14px;padding:16px;margin-bottom:16px;">
              <div style="display:flex;gap:8px;margin-bottom:12px;align-items:center;flex-wrap:wrap;">
                <select class="sf-input" style="max-width:100px;font-weight:600;" onchange="window.__sfPrevSubField(${si}, 'semester', Number(this.value))">
                  ${semOptionsHtml(sub.semester || (selectedSemester === 'all' ? 1 : selectedSemester))}
                </select>
                <input class="sf-input" style="max-width:110px;font-weight:700;" value="${esc(sub.code)}" onchange="window.__sfPrevSubField(${si}, 'code', this.value)" placeholder="Code" />
                <input class="sf-input" style="flex:1;min-width:140px;font-weight:600;" value="${esc(sub.name)}" onchange="window.__sfPrevSubField(${si}, 'name', this.value)" placeholder="Subject Name" />
                <button class="sf-btn sf-btn-danger" style="padding:8px 10px;" onclick="window.__sfPrevDelSub(${si})" title="Delete Subject">✕</button>
              </div>
              ${sub.units.map((u, ui) => `
                <div style="background:#141923;border:1px solid #232938;border-radius:12px;padding:12px;margin-bottom:10px;">
                  <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
                    <span style="background:#e11d48;color:#fff;font-size:0.75rem;font-weight:700;padding:4px 9px;border-radius:6px;flex-shrink:0;">Unit ${ui + 1}</span>
                    <input class="sf-input" style="flex:1;padding:7px 10px;" value="${esc(u.title)}" onchange="window.__sfPrevUnitTitle(${si}, ${ui}, this.value)" placeholder="Unit title..." />
                    <button class="sf-btn sf-btn-danger" style="padding:5px 8px;font-size:0.74rem;" onclick="window.__sfPrevDelUnit(${si}, ${ui})" title="Delete Unit">✕</button>
                  </div>
                  <textarea class="sf-textarea" rows="${Math.max(3, Math.min(8, u.topics.length))}" style="margin:0;font-size:0.82rem;" onchange="window.__sfPrevUnitTopics(${si}, ${ui}, this.value)" placeholder="Har topic alag line par likhein...">${esc(u.topics.map(t => t.title).join('\n'))}</textarea>
                </div>
              `).join('')}
              <button class="sf-btn" style="width:100%;font-size:0.82rem;" onclick="window.__sfPrevAddUnit(${si})">+ Add Unit</button>
            </div>
          `).join('')}
        </div>
        <button id="sf-preview-save-btn" class="sf-btn sf-btn-success" style="width:100%;padding:13px;font-size:0.96rem;">
          ✅ Save &amp; Open Syllabus Cards →
        </button>
      </div>
    `;

    window.__sfPrevData = parsedSubjects;
    window.__sfPrevShowBack = showBack;

    document.getElementById('sf-preview-back-btn').onclick = () => renderUploadScreen(showBack);
    document.getElementById('sf-preview-save-btn').onclick = () => {
      const defaultSem = selectedSemester === 'all' ? 1 : selectedSemester;
      const cleaned = window.__sfPrevData
        .map(s => ({
          ...s,
          semester: Number(s.semester) || defaultSem,
          units: s.units.filter(u => u.topics.length > 0)
        }))
        .filter(s => s.units.length > 0);
      if (!cleaned.length) return;
      saveData([...loadData(), ...cleaned]);
      currentView = 'subjects';
      activeSubjectIndex = null;
      render();
    };
  }

  window.__sfPrevSubField = (si, field, val) => {
    window.__sfPrevData[si][field] = typeof val === 'string' ? val.trim() : val;
  };
  window.__sfPrevDelSub = si => {
    window.__sfPrevData.splice(si, 1);
    renderUnitWisePreview(window.__sfPrevData, window.__sfPrevShowBack);
  };
  window.__sfPrevUnitTitle = (si, ui, val) => {
    window.__sfPrevData[si].units[ui].title = val.trim() || `Unit ${ui + 1}`;
  };
  window.__sfPrevDelUnit = (si, ui) => {
    window.__sfPrevData[si].units.splice(ui, 1);
    renderUnitWisePreview(window.__sfPrevData, window.__sfPrevShowBack);
  };
  window.__sfPrevAddUnit = si => {
    const sub = window.__sfPrevData[si];
    sub.units.push({
      title: `Unit ${sub.units.length + 1}`,
      topics: [{ title: 'New Topic', done: false, yt: [], bookmarked: false, doubts: [], questions: [] }],
      open: true
    });
    renderUnitWisePreview(window.__sfPrevData, window.__sfPrevShowBack);
  };
  window.__sfPrevUnitTopics = (si, ui, val) => {
    const lines = val.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    window.__sfPrevData[si].units[ui].topics = lines.map(title => ({
      title, done: false, yt: [], bookmarked: false, doubts: [], questions: []
    }));
  };

  function renderSubjectsGrid(data) {
    // Normalize semester for backward compatibility
    const indexed = data.map((sub, idx) => ({
      sub: { ...sub, semester: Number(sub.semester) || 1 },
      idx
    }));

    const journeyTopics = indexed.flatMap(x => x.sub.units.flatMap(u => u.topics.map(normalizeTopic)));
    const journeyDone = journeyTopics.filter(t => t.done).length;
    const journeyTotal = journeyTopics.length;
    const journeyPct = journeyTotal ? Math.round((journeyDone / journeyTotal) * 100) : 0;
    const journeyVideos = journeyTopics.reduce((a, t) => a + t.yt.length, 0);
    const journeyDoubts = journeyTopics.reduce((a, t) => a + t.doubts.filter(d => !d.resolved).length, 0);

    const semTabsHtml = [
      `<button class="sf-btn ${selectedSemester === 'all' ? 'sf-btn-primary' : ''}" style="padding:6px 12px;font-size:0.78rem;border-radius:999px;flex-shrink:0;" onclick="window.__sfSelectSemester('all')">All (${indexed.length})</button>`,
      ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => {
        const cnt = indexed.filter(x => x.sub.semester === n).length;
        const active = selectedSemester === n;
        return `<button class="sf-btn ${active ? 'sf-btn-primary' : ''}" style="padding:6px 12px;font-size:0.78rem;border-radius:999px;flex-shrink:0;opacity:${cnt || active ? '1' : '0.6'};" onclick="window.__sfSelectSemester(${n})">Sem ${n}${cnt ? ` (${cnt})` : ''}</button>`;
      })
    ].join('');

    const journeyStarred = journeyTopics.filter(t => t.bookmarked || t.questions.length).length;

    const q = searchQuery.trim().toLowerCase();
    const visibleItems = (selectedSemester === 'all'
      ? indexed
      : indexed.filter(x => x.sub.semester === selectedSemester)
    ).filter(x => {
      if (!q) return true;
      const inSub = x.sub.name.toLowerCase().includes(q) || x.sub.code.toLowerCase().includes(q);
      const inTopic = x.sub.units.some(u =>
        u.title.toLowerCase().includes(q) || u.topics.some(t => t.title.toLowerCase().includes(q))
      );
      return inSub || inTopic;
    });

    // Group by semester
    const groupedMap = new Map();
    for (const item of visibleItems) {
      const s = item.sub.semester;
      if (!groupedMap.has(s)) groupedMap.set(s, []);
      groupedMap.get(s).push(item);
    }
    const sortedSems = [...groupedMap.keys()].sort((a, b) => a - b);

    const renderCard = ({ sub, idx }) => {
      const allTopics = sub.units.flatMap(u => u.topics.map(normalizeTopic));
      const done = allTopics.filter(t => t.done).length;
      const total = allTopics.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const ytCount = allTopics.reduce((acc, t) => acc + t.yt.length, 0);
      const doubtCount = allTopics.reduce((acc, t) => acc + t.doubts.filter(d => !d.resolved).length, 0);
      const starCount = allTopics.filter(t => t.bookmarked || t.questions.length).length;
      const pctCls = pct === 0 ? 'sf-pct-zero' : pct === 100 ? 'sf-pct-done' : 'sf-pct-mid';
      return `
        <div class="sf-sub-card">
          <div class="sf-sub-top">
            <span class="sf-code-badge">${esc(sub.code)}</span>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="sf-pct-pill ${pctCls}">${pct}%</span>
              <button class="sf-btn sf-btn-danger" style="padding:3px 8px;font-size:0.74rem;" onclick="window.__sfDeleteSubject(${idx})" title="Delete subject">✕</button>
            </div>
          </div>
          <h3 class="sf-sub-title">${esc(sub.name)}</h3>
          <div class="sf-meta">
            ${sub.units.length} Units &bull; ${done}/${total} Topics &bull;
            <span class="c-red">${ytCount} Videos</span> &bull;
            <span class="c-amber">${starCount} Starred</span> &bull;
            <span class="c-purple">${doubtCount} Doubts</span>
          </div>
          <div class="sf-track">
            <div class="sf-fill" style="width:${pct}%;"></div>
          </div>
          <button class="sf-open-btn" onclick="window.__sfOpenSubject(${idx})">
            Open Syllabus →
          </button>
        </div>
      `;
    };

    rootApp.innerHTML = `
      <div class="bh-wrap">
        <nav class="bh-nav">
          <div class="bh-logo">
            <div class="bh-logo-box">ST</div>
            <span>Syllabus Tracker</span>
            <span class="bh-logo-sub">&bull; B.Tech 1–8 Sem</span>
          </div>
          <div class="bh-nav-mid">
            <div class="bh-seg">
              <button id="bh-tr-home">Home</button>
              <button class="active">Tracker</button>
            </div>
            <button class="sf-btn sf-btn-primary" id="sf-add-more-btn" style="padding:8px 13px;font-size:0.82rem;white-space:nowrap;">+ Upload</button>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-shrink:0;">
            ${authPillHtml()}
            <div class="sf-menu-wrap">
              <button class="sf-dots-btn" id="sf-dots-btn" title="More options" aria-label="Menu">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>
              </button>
              ${menuOpen ? `
                <div class="sf-dropdown" id="sf-dropdown">
                  ${authMenuItemHtml()}
                  <button class="sf-menu-item" id="sf-m-home"><span>🏠 Home</span></button>
                  <button class="sf-menu-item" id="sf-m-search"><span>🔍 Search Topics</span></button>
                  <button class="sf-menu-item" id="sf-m-doubts">
                    <span>❓ All Doubts</span>
                    <span class="sf-menu-badge">${journeyDoubts}</span>
                  </button>
                  <button class="sf-menu-item" id="sf-m-bookmarks">
                    <span>⭐ Bookmarked Qs</span>
                    <span class="sf-menu-badge">${journeyStarred}</span>
                  </button>
                  <div class="sf-menu-sep"></div>
                  <label class="sf-menu-item" style="cursor:pointer;">
                    <span>📥 Import JSON</span>
                    <input type="file" id="sf-import-input" accept=".json" hidden />
                  </label>
                  <button class="sf-menu-item" id="sf-export-btn"><span>💾 Export JSON</span></button>
                  <button class="sf-menu-item" onclick="window.__sfInstallApp()"><span>📲 Install App</span></button>
                  <button class="sf-menu-item" onclick="window.__sfOpenAuthSetup()"><span>🔐 Google Sync Setup</span></button>
                  <div class="sf-menu-sep"></div>
                  <button class="sf-menu-item danger" id="sf-clear-btn"><span>🗑 Clear All Data</span></button>
                </div>
              ` : ''}
            </div>
          </div>
        </nav>

        ${searchOpen ? `
          <div style="display:flex;gap:8px;margin-bottom:14px;">
            <input type="text" id="sf-search-input" class="sf-input" placeholder="Search subject, code, unit or topic..." value="${esc(searchQuery)}" />
            <button class="sf-btn" id="sf-search-close">✕</button>
          </div>
        ` : ''}

        <!-- Semester Tabs (clean wrap, no scrollbar) -->
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px;">
          ${semTabsHtml}
        </div>

        <!-- Grouped Subject Cards -->
        ${sortedSems.length
          ? sortedSems.map(semNum => {
              const group = groupedMap.get(semNum);
              const gTopics = group.flatMap(x => x.sub.units.flatMap(u => u.topics));
              const gDone = gTopics.filter(t => t.done).length;
              const gPct = gTopics.length ? Math.round((gDone / gTopics.length) * 100) : 0;
              return `
                <div style="margin-bottom:26px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding:0 2px;">
                    <h3 style="margin:0;font-size:1.02rem;color:#f8fafc;">Semester ${semNum} <span style="color:#64748b;font-weight:500;font-size:0.82rem;">(${group.length} subject${group.length > 1 ? 's' : ''})</span></h3>
                    <span style="font-size:0.8rem;color:#10b981;font-weight:700;">${gPct}% done</span>
                  </div>
                  <div class="sf-cards-grid">
                    ${group.map(renderCard).join('')}
                  </div>
                </div>
              `;
            }).join('')
          : `<div style="background:#141923;border:1px dashed #334155;border-radius:16px;padding:34px 20px;text-align:center;color:#94a3b8;">
               <div style="font-size:1.8rem;margin-bottom:8px;">📂</div>
               <div style="font-weight:600;color:#e2e8f0;margin-bottom:6px;">Semester ${selectedSemester} mein abhi koi subject nahi hai</div>
               <p style="font-size:0.84rem;margin:0 0 16px;">Is semester ka syllabus upload karein aur apni journey track karein.</p>
               <button class="sf-btn sf-btn-primary" onclick="window.__sfGoUploadForSem(${selectedSemester})">📤 Upload Sem ${selectedSemester} Syllabus</button>
             </div>`
        }
      </div>
    `;

    const trHome = document.getElementById('bh-tr-home');
    if (trHome) trHome.onclick = () => { menuOpen = false; currentView = 'home'; render(); };
    document.getElementById('sf-add-more-btn').onclick = () => { menuOpen = false; currentView = 'upload'; render(); };
    document.getElementById('sf-dots-btn').onclick = e => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      render();
    };

    const searchInput = document.getElementById('sf-search-input');
    if (searchInput) {
      searchInput.oninput = e => {
        searchQuery = e.target.value;
        const pos = searchInput.selectionStart;
        render();
        const next = document.getElementById('sf-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      };
    }
    const searchClose = document.getElementById('sf-search-close');
    if (searchClose) {
      searchClose.onclick = () => { searchOpen = false; searchQuery = ''; render(); };
    }

    if (menuOpen) {
      const mHome = document.getElementById('sf-m-home');
      if (mHome) mHome.onclick = () => { menuOpen = false; currentView = 'home'; render(); };
      const mSearch = document.getElementById('sf-m-search');
      if (mSearch) mSearch.onclick = () => { menuOpen = false; searchOpen = true; render(); setTimeout(() => { const el = document.getElementById('sf-search-input'); if (el) el.focus(); }, 20); };
      const mDoubts = document.getElementById('sf-m-doubts');
      if (mDoubts) mDoubts.onclick = () => { menuOpen = false; currentView = 'doubts'; render(); };
      const mBm = document.getElementById('sf-m-bookmarks');
      if (mBm) mBm.onclick = () => { menuOpen = false; currentView = 'bookmarks'; render(); };

      const impInput = document.getElementById('sf-import-input');
      if (impInput) {
        impInput.onchange = async e => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            const parsed = JSON.parse(await file.text());
            if (Array.isArray(parsed)) {
              saveData(parsed);
              menuOpen = false;
              selectedSemester = 'all';
              render();
            } else {
              alert('Invalid JSON backup file.');
            }
          } catch {
            alert('Invalid JSON backup file.');
          }
        };
      }

      document.getElementById('sf-export-btn').onclick = () => {
        menuOpen = false;
        const blob = new Blob([JSON.stringify(loadData(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'syllabus-tracking-backup.json';
        a.click();
        render();
      };
      document.getElementById('sf-clear-btn').onclick = () => {
        menuOpen = false;
        render();
        openConfirmDialog({
          icon: '⚠️',
          title: 'Clear All Data?',
          message: 'Saara uploaded syllabus, subjects, YouTube links, doubts aur progress permanently delete ho jayega.',
          confirmLabel: 'Clear Everything',
          onConfirm: () => {
            saveData([]);
            activeSubjectIndex = null;
            selectedSemester = 'all';
            currentView = 'home';
            render();
          }
        });
      };

      setTimeout(() => {
        const closeOutside = ev => {
          if (!ev.target.closest || !ev.target.closest('.sf-menu-wrap')) {
            menuOpen = false;
            document.removeEventListener('click', closeOutside);
            render();
          }
        };
        document.addEventListener('click', closeOutside);
      }, 0);
    }
  }

  function renderAllDoubtsView(data) {
    const items = [];
    data.forEach((sub, si) => {
      const sem = Number(sub.semester) || 1;
      sub.units.forEach((u, ui) => {
        u.topics.forEach((rawT, ti) => {
          const t = normalizeTopic(rawT);
          t.doubts.forEach((d, di) => {
            items.push({ sem, subName: sub.name, code: sub.code, unitTitle: u.title, topicTitle: t.title, d, si, ui, ti, di });
          });
        });
      });
    });

    rootApp.innerHTML = `
      <div class="sf-container">
        <div class="sf-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <button class="sf-btn" onclick="window.__sfBackToGrid()">← Back</button>
            <h2>❓ All Doubts (${items.length})</h2>
          </div>
        </div>
        ${items.length ? items.map(it => `
          <div class="sf-global-card">
            <div class="sf-global-meta">Sem ${it.sem} &bull; ${esc(it.code)} &bull; ${esc(it.topicTitle)}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div style="font-size:0.92rem;${it.d.resolved ? 'text-decoration:line-through;color:#64748b;' : ''}">${esc(it.d.text)}</div>
              <button class="sf-btn" style="padding:4px 10px;font-size:0.74rem;color:${it.d.resolved ? '#6ee7b7' : '#fca5a5'};flex-shrink:0;" onclick="window.__sfGlobalToggleDoubt(${it.si},${it.ui},${it.ti},${it.di})">
                ${it.d.resolved ? 'Resolved' : 'Open'}
              </button>
            </div>
          </div>
        `).join('') : `<div style="text-align:center;padding:40px 20px;color:#94a3b8;background:#141923;border:1px dashed #334155;border-radius:16px;">Koi doubt mention nahi hai. Kisi bhi topic ke <b>?</b> button par click karke doubt add karein.</div>`}
      </div>
    `;
  }

  function renderAllBookmarksView(data) {
    const items = [];
    data.forEach((sub, si) => {
      const sem = Number(sub.semester) || 1;
      sub.units.forEach((u, ui) => {
        u.topics.forEach((rawT, ti) => {
          const t = normalizeTopic(rawT);
          if (t.bookmarked || t.questions.length) {
            items.push({ sem, subName: sub.name, code: sub.code, topicTitle: t.title, bookmarked: t.bookmarked, questions: t.questions, si, ui, ti });
          }
        });
      });
    });

    rootApp.innerHTML = `
      <div class="sf-container">
        <div class="sf-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <button class="sf-btn" onclick="window.__sfBackToGrid()">← Back</button>
            <h2>⭐ Bookmarked Qs (${items.length})</h2>
          </div>
        </div>
        ${items.length ? items.map(it => `
          <div class="sf-global-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <div class="sf-global-meta" style="margin:0;">Sem ${it.sem} &bull; ${esc(it.code)} &bull; ${esc(it.subName)}</div>
              <button class="sf-btn" style="padding:3px 9px;font-size:0.72rem;" onclick="window.__sfOpenSubject(${it.si})">Open →</button>
            </div>
            <div style="font-weight:600;color:#fbbf24;margin-bottom:6px;">★ ${esc(it.topicTitle)}</div>
            ${it.questions.length ? it.questions.map(q => `<div style="font-size:0.84rem;color:#e2e8f0;padding:4px 0;border-top:1px solid #1e2536;">• ${esc(q)}</div>`).join('') : ''}
          </div>
        `).join('') : `<div style="text-align:center;padding:40px 20px;color:#94a3b8;background:#141923;border:1px dashed #334155;border-radius:16px;">Abhi koi bookmark ya important question save nahi hai. Topic ke <b>☆</b> button par click karein.</div>`}
      </div>
    `;
  }

  window.__sfGlobalToggleDoubt = (si, ui, ti, di) => {
    const d = loadData();
    const t = normalizeTopic(d[si].units[ui].topics[ti]);
    t.doubts[di].resolved = !t.doubts[di].resolved;
    saveData(d);
    render();
  };

  window.__sfSelectSemester = sem => { selectedSemester = sem; render(); };
  window.__sfGoUploadForSem = sem => { selectedSemester = sem; currentView = 'upload'; render(); };
  window.__sfMoveSubjectSemester = (idx, sem) => {
    const d = loadData();
    if (d[idx]) {
      d[idx].semester = sem;
      saveData(d);
      render();
    }
  };

  function renderSubjectDetail(sub, subIdx) {
    const allData = loadData();
    const curSem = Number(sub.semester) || 1;
    const sameSemSubjects = allData
      .map((s, i) => ({ s, i, sem: Number(s.semester) || 1 }))
      .filter(x => x.sem === curSem);
    const dropdownSubjects = sameSemSubjects.length ? sameSemSubjects : allData.map((s, i) => ({ s, i }));

    // Find first uncompleted topic for Continue banner
    let nextTopic = null;
    for (let uIdx = 0; uIdx < sub.units.length; uIdx++) {
      const u = sub.units[uIdx];
      const tIdx = u.topics.findIndex(t => !t.done);
      if (tIdx !== -1) {
        nextTopic = { uIdx, tIdx, title: u.topics[tIdx].title };
        break;
      }
    }

    const q = detailSearch.trim().toLowerCase();
    const anyOpen = sub.units.some(u => u.open !== false);

    rootApp.innerHTML = `
      <div class="sf-det-container">
        <!-- Top Breadcrumb Bar: Sem X / Subject Dropdown  |  Reset Subject Progress -->
        <div class="sf-det-topbar">
          <div class="sf-det-crumb">
            <button class="sf-btn" style="padding:6px 10px;" onclick="window.__sfBackToGrid()" title="Back to Journey">←</button>
            <select class="sf-det-select" onchange="window.__sfDetSwitchSem(Number(this.value))" title="Switch Semester">
              ${semOptionsHtml(curSem)}
            </select>
            <span>/</span>
            <select class="sf-det-select" style="max-width:300px;" onchange="window.__sfOpenSubject(Number(this.value))" title="Switch Subject">
              ${dropdownSubjects.map(x => `<option value="${x.i}" ${x.i === subIdx ? 'selected' : ''}>${esc(x.s.name)}</option>`).join('')}
            </select>
          </div>
          <button class="sf-det-reset" onclick="window.__sfResetSubjectProgress(${subIdx})">Reset Subject Progress</button>
        </div>

        <div class="sf-det-panel">
          <!-- Unit Quick-Jump Slanted Tabs -->
          ${sub.units.length ? `
            <div class="sf-unit-tabs">
              ${sub.units.map((u, uIdx) => {
                const uDone = u.topics.length && u.topics.every(t => t.done);
                return `<button class="sf-unit-tab ${uDone ? 'active-done' : ''}" onclick="window.__sfJumpToUnit(${subIdx}, ${uIdx})"><span>${uIdx + 1}</span></button>`;
              }).join('')}
            </div>
          ` : ''}

          <!-- Red Continue-From Banner -->
          ${nextTopic
            ? `<button class="sf-continue-banner" onclick="window.__sfJumpToUnit(${subIdx}, ${nextTopic.uIdx})">
                 <div>
                   <div class="sf-continue-sub">Continue from &bull; ${esc(sub.code)} &bull; Unit ${nextTopic.uIdx + 1}</div>
                   <div class="sf-continue-title">${esc(nextTopic.title)}</div>
                 </div>
                 <span style="font-size:1.35rem;flex-shrink:0;">→</span>
               </button>`
            : `<div class="sf-continue-banner all-done" style="cursor:default;">
                 <div>
                   <div class="sf-continue-sub">${esc(sub.code)} &bull; 100% Complete</div>
                   <div class="sf-continue-title">🎉 All topics completed in ${esc(sub.name)}!</div>
                 </div>
               </div>`
          }

          <!-- Search a topic -->
          <div class="sf-det-search">
            <span style="color:#64748b;">🔍</span>
            <input type="text" id="sf-det-search-input" placeholder="Search a topic" value="${esc(detailSearch)}" />
          </div>

          <!-- Filter Pills + Open all -->
          <div class="sf-det-filter-row">
            <div class="sf-filter-bar">
              ${[
                ['all', 'All'],
                ['remaining', 'Remaining'],
                ['completed', 'Completed'],
                ['doubts', '? Doubts'],
                ['imp', '★ IMP']
              ].map(([key, label]) => `
                <button class="sf-filter-pill ${detailFilter === key ? 'active' : ''}" onclick="window.__sfSetDetFilter('${key}')">${label}</button>
              `).join('')}
            </div>
            <button class="sf-openall-btn" onclick="window.__sfToggleAllUnits(${subIdx}, ${!anyOpen})">${anyOpen ? 'Close all' : 'Open all'}</button>
          </div>

          <!-- Unit Cards -->
          ${sub.units.map((u, uIdx) => {
            const done = u.topics.filter(t => t.done).length;
            const total = u.topics.length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            const isOpen = u.open !== false;

            const filteredTopics = u.topics
              .map((rawT, tIdx) => ({ t: normalizeTopic(rawT), tIdx }))
              .filter(({ t }) => {
                if (detailFilter === 'remaining' && t.done) return false;
                if (detailFilter === 'completed' && !t.done) return false;
                if (detailFilter === 'doubts' && t.doubts.filter(d => !d.resolved).length === 0 && t.doubts.length === 0) return false;
                if (detailFilter === 'imp' && !t.bookmarked && t.questions.length === 0) return false;
                if (q && !t.title.toLowerCase().includes(q)) return false;
                return true;
              });

            if (filteredTopics.length === 0 && (q || detailFilter !== 'all')) return '';

            return `
              <div class="sf-unit-card" id="sf-unit-anchor-${uIdx}">
                <div class="sf-unit-head" onclick="window.__sfToggleUnit(${subIdx}, ${uIdx})">
                  <div class="sf-unit-num">${uIdx + 1}</div>
                  <div class="sf-unit-info">
                    <div class="sf-unit-label">Unit ${uIdx + 1}</div>
                    <div class="sf-unit-title">${esc(u.title)}</div>
                    <div class="sf-track" style="height:5px;margin:8px 0 0;">
                      <div class="sf-fill" style="width:${pct}%;"></div>
                    </div>
                  </div>
                  <span class="sf-unit-count">${done}/${total}</span>
                  <span style="color:#94a3b8;font-size:0.85rem;">${isOpen ? '▲' : '▼'}</span>
                </div>
                ${isOpen ? `
                  <div>
                    ${filteredTopics.map(({ t, tIdx }) => {
                      const hasStar = t.bookmarked || t.questions.length > 0;
                      const openDoubts = t.doubts.filter(d => !d.resolved).length;
                      const tKey = `${subIdx}-${uIdx}-${tIdx}`;
                      const isYtOpen = openYtKey === tKey;
                      const vIdx = Math.min(activeVideoMap[tKey] || 0, Math.max(0, t.yt.length - 1));
                      const activeVid = t.yt[vIdx];
                      const watchedCount = t.yt.filter(v => v.watched).length;
                      const vidId = activeVid ? getYouTubeId(activeVid.url) : null;
                      const autoDur = vidId ? (getCachedDuration(vidId) || activeVid.duration || '') : '';
                      if (isYtOpen && vidId && !autoDur) {
                        setTimeout(() => queueAutoDuration(vidId), 50);
                      }
                      const embedBase = activeVid ? getYouTubeEmbedUrl(activeVid.url) : null;
                      const isPlaying = playingYtKey === `${tKey}-${vIdx}`;
                      const showAddInput = t.yt.length === 0 || addYtFormKey === tKey;
                      return `
                        <div class="sf-topic-row ${t.done ? 'is-done' : ''}">
                          <div class="sf-topic-main">
                            <input type="checkbox" class="sf-checkbox" ${t.done ? 'checked' : ''} onchange="window.__sfToggleTopic(${subIdx}, ${uIdx}, ${tIdx}, this.checked)" />
                            <div class="sf-topic-body">
                              <div class="sf-topic-head-line">
                                <div class="sf-topic-title ${t.done ? 'done' : ''}" style="flex:1;min-width:160px;">${esc(t.title)}${t.done ? '<span class="sf-done-badge">✓ Done</span>' : ''}</div>
                                <div class="sf-pills">
                                  <button class="${t.yt.length > 0 ? 'sf-pill-yt' : 'sf-pill-icon'}" onclick="window.__sfToggleYtPanel('${tKey}')" title="${t.yt.length > 0 ? 'Watch YouTube videos' : 'Add YouTube video'}">
                                    ${t.yt.length > 0 ? `YT (${t.yt.length})` : '+'}
                                  </button>
                                  <button class="sf-pill-icon ${hasStar ? 'active-star' : ''}" onclick="window.__sfOpenModal('bm', ${subIdx}, ${uIdx}, ${tIdx})" title="Important Questions & Bookmark">
                                    ${hasStar ? '★' : '☆'}${t.questions.length ? ` (${t.questions.length})` : ''}
                                  </button>
                                  <button class="sf-pill-icon ${openDoubts ? 'active-doubt' : ''}" onclick="window.__sfOpenModal('doubt', ${subIdx}, ${uIdx}, ${tIdx})" title="Doubts">
                                    ?${t.doubts.length ? ` (${t.doubts.length})` : ''}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          ${isYtOpen ? `
                            <div class="sf-yt-panel">
                              ${t.yt.length ? `
                                <div class="sf-yt-top-row">
                                  <div class="sf-yt-pills-scroll">
                                    ${t.yt.map((v, i) => `
                                      <button class="sf-v-pill ${i === vIdx ? 'active' : ''} ${v.watched ? 'watched' : ''}" onclick="window.__sfSelectVideo('${tKey}', ${i})">V${i + 1}</button>
                                    `).join('')}
                                  </div>
                                  <button class="sf-v-pill" onclick="window.__sfToggleAddYtForm('${tKey}')" title="Add another YouTube video">+ Add</button>
                                  <span class="sf-yt-watched-meta">${watchedCount}/${t.yt.length}</span>
                                </div>

                                ${embedBase ? `
                                  <div class="sf-yt-player-wrap" onclick="window.__sfPlayInlineYt('${tKey}-${vIdx}')">
                                    ${isPlaying
                                      ? `<iframe src="${esc(embedBase)}${embedBase.includes('?') ? '&' : '?'}autoplay=1" allowfullscreen allow="autoplay; encrypted-media"></iframe>`
                                      : `${vidId
                                          ? `<img src="https://i.ytimg.com/vi/${esc(vidId)}/hqdefault.jpg" alt="YouTube thumbnail" loading="lazy" />`
                                          : `<div style="width:100%;height:100%;display:grid;place-items:center;color:#94a3b8;font-size:0.85rem;">YouTube Playlist</div>`
                                        }
                                         <button class="sf-yt-play-btn" type="button" aria-label="Play video">▶</button>
                                         <span class="sf-yt-duration" data-dur-id="${esc(vidId || '')}" style="display:${autoDur ? 'inline-block' : 'none'};">${esc(autoDur)}</span>`
                                    }
                                  </div>
                                ` : ''}

                                <div class="sf-yt-action-bar">
                                  <button class="sf-yt-mark-btn ${activeVid.watched ? 'done' : ''}" onclick="window.__sfToggleVideoWatched(${subIdx}, ${uIdx}, ${tIdx}, ${vIdx})">
                                    ${activeVid.watched ? '✓ Watched' : 'Mark Watched'}
                                  </button>
                                  <a class="sf-yt-open-link" href="${esc(activeVid.url)}" target="_blank" rel="noopener">YouTube ↗</a>
                                  <button class="sf-btn sf-btn-danger" style="padding:6px 10px;font-size:0.76rem;flex-shrink:0;" onclick="window.__sfDeleteInlineYt(${subIdx}, ${uIdx}, ${tIdx}, ${vIdx})" title="Remove video">✕</button>
                                </div>
                              ` : `<div style="font-size:0.82rem;color:#94a3b8;margin-bottom:6px;">Is topic ke liye YouTube link paste karein:</div>`}

                              ${showAddInput ? `
                                <form class="sf-yt-add-row" onsubmit="window.__sfAddInlineYt(event, ${subIdx}, ${uIdx}, ${tIdx}, '${tKey}')">
                                  <input type="url" class="sf-input" name="yturl" style="flex:1;min-width:0;padding:7px 10px;font-size:0.8rem;" placeholder="Paste YouTube link..." required />
                                  <button type="submit" class="sf-btn sf-btn-primary" style="padding:7px 12px;font-size:0.78rem;white-space:nowrap;flex-shrink:0;">+ Add</button>
                                </form>
                              ` : ''}
                            </div>
                          ` : ''}
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const detSearch = document.getElementById('sf-det-search-input');
    if (detSearch) {
      detSearch.oninput = e => {
        detailSearch = e.target.value;
        const pos = detSearch.selectionStart;
        render();
        const next = document.getElementById('sf-det-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      };
    }
  }

  window.__sfSetDetFilter = f => { detailFilter = f; render(); };
  window.__sfToggleAllUnits = (si, openState) => {
    const d = loadData();
    if (d[si]) {
      d[si].units.forEach(u => { u.open = openState; });
      saveData(d);
      render();
    }
  };
  window.__sfJumpToUnit = (si, ui) => {
    const d = loadData();
    if (d[si] && d[si].units[ui]) {
      d[si].units[ui].open = true;
      saveData(d);
      render();
      setTimeout(() => {
        const el = document.getElementById(`sf-unit-anchor-${ui}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    }
  };
  window.__sfDetSwitchSem = sem => {
    const d = loadData();
    const firstIdx = d.findIndex(s => (Number(s.semester) || 1) === sem);
    selectedSemester = sem;
    if (firstIdx !== -1) {
      activeSubjectIndex = firstIdx;
      currentView = 'subjects';
    } else {
      activeSubjectIndex = null;
      currentView = 'subjects';
    }
    detailSearch = '';
    detailFilter = 'all';
    render();
  };
  window.__sfResetSubjectProgress = si => {
    const d0 = loadData();
    const sName = d0[si] ? esc(d0[si].name) : 'this subject';
    openConfirmDialog({
      icon: '↺',
      title: 'Reset Subject Progress?',
      message: `<b style="color:#e2e8f0;">${sName}</b> ke saare checkboxes reset ho jayenge. YouTube links, doubts &amp; bookmarks safe rahenge.`,
      confirmLabel: 'Reset Progress',
      onConfirm: () => {
        const d = loadData();
        if (d[si]) {
          d[si].units.forEach(u => u.topics.forEach(t => { t.done = false; }));
          saveData(d);
          render();
        }
      }
    });
  };

  window.__sfToggleYtPanel = tKey => {
    openYtKey = openYtKey === tKey ? null : tKey;
    playingYtKey = null;
    addYtFormKey = null;
    render();
  };
  window.__sfSelectVideo = (tKey, idx) => {
    activeVideoMap[tKey] = idx;
    playingYtKey = null;
    render();
  };
  window.__sfToggleAddYtForm = tKey => {
    addYtFormKey = addYtFormKey === tKey ? null : tKey;
    render();
  };
  window.__sfPlayInlineYt = playKey => {
    playingYtKey = playKey;
    render();
  };
  window.__sfToggleVideoWatched = (si, ui, ti, vi) => {
    const d = loadData();
    const t = normalizeTopic(d[si].units[ui].topics[ti]);
    if (t.yt[vi]) {
      t.yt[vi].watched = !t.yt[vi].watched;
      saveData(d);
      render();
    }
  };
  window.__sfAddInlineYt = (e, si, ui, ti, tKey) => {
    e.preventDefault();
    const urlInput = e.target.querySelector('[name="yturl"]') || e.target.querySelector('input');
    const durInput = e.target.querySelector('[name="ytdur"]');
    const url = urlInput ? urlInput.value.trim() : '';
    const duration = durInput ? durInput.value.trim() : '';
    if (!url) return;
    const d = loadData();
    const t = normalizeTopic(d[si].units[ui].topics[ti]);
    t.yt.push({ url, label: '', duration, watched: false });
    activeVideoMap[tKey] = t.yt.length - 1;
    addYtFormKey = null;
    playingYtKey = null;
    saveData(d);
    render();
  };
  window.__sfSetVideoDuration = (si, ui, ti, vi) => {
    modalState = { type: 'setDuration', si, ui, ti, vi };
    renderModal();
  };
  window.__sfDeleteInlineYt = (si, ui, ti, vi) => {
    modalState = { type: 'confirmDeleteYt', si, ui, ti, vi };
    renderModal();
  };
  window.__sfConfirmDeleteYt = () => {
    if (!modalState || modalState.type !== 'confirmDeleteYt') return;
    const { si, ui, ti, vi } = modalState;
    const d = loadData();
    const t = normalizeTopic(d[si].units[ui].topics[ti]);
    t.yt.splice(vi, 1);
    const tKey = `${si}-${ui}-${ti}`;
    activeVideoMap[tKey] = Math.max(0, Math.min(activeVideoMap[tKey] || 0, t.yt.length - 1));
    playingYtKey = null;
    modalState = null;
    saveData(d);
    render();
  };

  function renderModal() {
    const existing = document.getElementById('sf-modal-overlay');
    if (existing) existing.remove();
    if (!modalState) return;

    const data = loadData();
    const { type, si, ui, ti } = modalState;
    const topic = data[si] && data[si].units[ui] && data[si].units[ui].topics[ti];
    if (!topic) { modalState = null; return; }
    normalizeTopic(topic);

    const overlay = document.createElement('div');
    overlay.id = 'sf-modal-overlay';
    overlay.className = 'sf-modal-overlay';
    overlay.onclick = e => { if (e.target === overlay) { modalState = null; renderModal(); } };

    let title = '';
    let bodyHtml = '';

    if (type === 'setDuration') {
      const vid = topic.yt[modalState.vi] || {};
      const ovDur = document.createElement('div');
      ovDur.id = 'sf-modal-overlay';
      ovDur.className = 'sf-modal-overlay';
      ovDur.onclick = e => { if (e.target === ovDur) { modalState = null; renderModal(); } };
      ovDur.innerHTML = `
        <div class="sf-modal" style="max-width:340px;padding:22px 20px;">
          <div class="sf-modal-head">
            <h3 style="display:flex;align-items:center;gap:8px;">⏱ Video V${modalState.vi + 1} Timing</h3>
            <button class="sf-btn" id="sf-dur-close" style="padding:4px 10px;">✕</button>
          </div>
          <p style="margin:0 0 12px;font-size:0.82rem;color:#94a3b8;">Thumbnail ke corner mein dikhane ke liye timing likhein (e.g. <code>52:09</code> ya <code>1:12:40</code>).</p>
          <form id="sf-dur-form" style="display:flex;flex-direction:column;gap:12px;">
            <input type="text" class="sf-input" id="sf-dur-input" placeholder="52:09" value="${esc(vid.duration || '')}" />
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <button type="button" class="sf-btn" id="sf-dur-cancel">Cancel</button>
              <button type="submit" class="sf-btn sf-btn-primary">Save Time</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(ovDur);
      document.getElementById('sf-dur-close').onclick = () => { modalState = null; renderModal(); };
      document.getElementById('sf-dur-cancel').onclick = () => { modalState = null; renderModal(); };
      document.getElementById('sf-dur-form').onsubmit = e => {
        e.preventDefault();
        const val = document.getElementById('sf-dur-input').value.trim();
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        if (t.yt[modalState.vi]) {
          t.yt[modalState.vi].duration = val;
          saveData(d);
        }
        modalState = null;
        render();
      };
      return;
    }

    if (type === 'confirmDeleteYt') {
      const overlayConfirm = document.createElement('div');
      overlayConfirm.id = 'sf-modal-overlay';
      overlayConfirm.className = 'sf-modal-overlay';
      overlayConfirm.onclick = e => { if (e.target === overlayConfirm) { modalState = null; renderModal(); } };
      overlayConfirm.innerHTML = `
        <div class="sf-modal" style="max-width:295px;width:88%;text-align:center;padding:18px 16px;border-radius:16px;">
          <div style="width:42px;height:42px;border-radius:12px;background:rgba(220,38,38,0.14);border:1px solid rgba(220,38,38,0.35);display:grid;place-items:center;font-size:1.2rem;margin:0 auto 10px;">🗑</div>
          <h3 style="margin:0 0 6px;font-size:1.02rem;">Delete Video V${modalState.vi + 1}?</h3>
          <p style="margin:0 0 16px;font-size:0.78rem;color:#94a3b8;line-height:1.45;">
            Ye video link <b style="color:#e2e8f0;">${esc(topic.title)}</b> se remove ho jayega.
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="sf-btn" id="sf-cancel-del-yt" style="padding:8px;font-size:0.8rem;">Cancel</button>
            <button class="sf-btn sf-btn-primary" id="sf-confirm-del-yt" style="padding:8px;font-size:0.8rem;">Delete Video</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlayConfirm);
      document.getElementById('sf-cancel-del-yt').onclick = () => { modalState = null; renderModal(); };
      document.getElementById('sf-confirm-del-yt').onclick = () => window.__sfConfirmDeleteYt();
      return;
    }

    if (type === 'yt') {
      title = '📺 YouTube Links';
      bodyHtml = `
        <p style="font-size:0.82rem;color:#94a3b8;margin:0 0 12px;">${esc(topic.title)}</p>
        <form id="sf-yt-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
          <input type="url" class="sf-input" id="sf-yt-url" placeholder="Paste YouTube video / playlist link..." required />
          <div style="display:flex;gap:8px;">
            <input type="text" class="sf-input" id="sf-yt-label" placeholder="Optional title (e.g. Gate Smashers)" />
            <button type="submit" class="sf-btn sf-btn-primary" style="flex-shrink:0;">+ Add</button>
          </div>
        </form>
        ${topic.yt.length ? topic.yt.map((v, i) => {
          const embed = getYouTubeEmbedUrl(v.url);
          return `
            <div class="sf-list-item">
              <div class="sf-list-row">
                <a href="${esc(v.url)}" target="_blank" rel="noopener">📺 ${esc(v.label || v.url)}</a>
                <button class="sf-btn sf-btn-danger" style="padding:3px 8px;font-size:0.75rem;" onclick="window.__sfRemoveYt(${i})">✕</button>
              </div>
              ${embed ? `<iframe class="sf-embed" src="${esc(embed)}" allowfullscreen loading="lazy"></iframe>` : ''}
            </div>
          `;
        }).join('') : '<div style="font-size:0.84rem;color:#64748b;text-align:center;padding:12px;">Abhi koi YouTube link add nahi hai.</div>'}
      `;
    } else if (type === 'doubt') {
      const openCnt = topic.doubts.filter(d => !d.resolved).length;
      title = `<span style="display:inline-flex;align-items:center;gap:10px;"><span style="width:32px;height:32px;border-radius:10px;background:rgba(220,38,38,0.16);border:1px solid rgba(220,38,38,0.35);display:grid;place-items:center;color:#f87171;font-weight:800;">?</span><span>Doubts</span><span class="sf-menu-badge">${openCnt} open</span></span>`;
      bodyHtml = `
        <div style="background:#0b0f17;border:1px solid #222a3a;border-radius:10px;padding:9px 12px;font-size:0.82rem;color:#cbd5e1;margin-bottom:14px;line-height:1.4;">
          ${esc(topic.title)}
        </div>
        <form id="sf-doubt-form" style="display:flex;gap:8px;margin-bottom:16px;">
          <input type="text" class="sf-input" id="sf-doubt-text" placeholder="Apna doubt likhein..." required />
          <button type="submit" class="sf-btn sf-btn-primary" style="flex-shrink:0;padding:0 16px;">+ Add</button>
        </form>
        ${topic.doubts.length ? topic.doubts.map((d, i) => `
          <div style="background:#0b0f17;border:1px solid ${d.resolved ? '#1d3a30' : '#2c354b'};border-radius:12px;padding:12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="font-size:0.88rem;line-height:1.45;${d.resolved ? 'text-decoration:line-through;color:#64748b;' : 'color:#f1f5f9;'}">${esc(d.text)}</div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <button class="sf-btn" style="padding:4px 9px;font-size:0.72rem;border-color:${d.resolved ? '#10b981' : 'rgba(248,113,113,0.4)'};color:${d.resolved ? '#6ee7b7' : '#fca5a5'};background:${d.resolved ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)'};" onclick="window.__sfToggleDoubt(${i})">
                  ${d.resolved ? '✓ Resolved' : 'Open'}
                </button>
                <button class="sf-btn sf-btn-danger" style="padding:4px 8px;font-size:0.72rem;" onclick="window.__sfRemoveDoubt(${i})" title="Delete doubt">✕</button>
              </div>
            </div>
          </div>
        `).join('') : `
          <div style="border:1px dashed #2c354b;border-radius:12px;padding:24px 16px;text-align:center;background:#0b0f17;">
            <div style="font-size:1.4rem;margin-bottom:6px;opacity:0.7;">💭</div>
            <div style="font-size:0.86rem;color:#94a3b8;font-weight:500;">Koi doubt mention nahi hai.</div>
            <div style="font-size:0.76rem;color:#64748b;margin-top:4px;">Upar box mein doubt likh kar add karein.</div>
          </div>
        `}
      `;
    } else if (type === 'bm') {
      title = `<span style="display:inline-flex;align-items:center;gap:10px;"><span style="width:32px;height:32px;border-radius:10px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.35);display:grid;place-items:center;color:#fbbf24;font-size:1rem;">★</span><span>Important Questions</span><span class="sf-menu-badge" style="background:rgba(251,191,36,0.16);color:#fde68a;">${topic.questions.length}</span></span>`;
      bodyHtml = `
        <div style="background:#0b0f17;border:1px solid #222a3a;border-radius:10px;padding:9px 12px;font-size:0.82rem;color:#cbd5e1;margin-bottom:14px;line-height:1.4;">
          ${esc(topic.title)}
        </div>
        <button class="sf-btn" style="width:100%;margin-bottom:14px;padding:11px;display:flex;align-items:center;justify-content:center;gap:8px;${topic.bookmarked ? 'background:rgba(251,191,36,0.14);border-color:rgba(251,191,36,0.5);color:#fde68a;' : 'background:#0b0f17;'}" onclick="window.__sfToggleTopicBookmark()">
          <span>${topic.bookmarked ? '★' : '☆'}</span>
          <span>${topic.bookmarked ? 'Topic Bookmarked (Remove)' : 'Bookmark This Topic'}</span>
        </button>
        <form id="sf-q-form" style="display:flex;gap:8px;margin-bottom:16px;">
          <input type="text" class="sf-input" id="sf-q-text" placeholder="Important question add karein..." required />
          <button type="submit" class="sf-btn sf-btn-primary" style="flex-shrink:0;padding:0 16px;">Save</button>
        </form>
        ${topic.questions.length ? topic.questions.map((q, i) => `
          <div style="background:#0b0f17;border:1px solid #283044;border-radius:12px;padding:11px 12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div style="display:flex;align-items:flex-start;gap:10px;min-width:0;">
              <span style="background:rgba(251,191,36,0.16);color:#fbbf24;font-size:0.72rem;font-weight:800;padding:3px 7px;border-radius:6px;flex-shrink:0;">Q${i + 1}</span>
              <span style="font-size:0.86rem;line-height:1.45;color:#f1f5f9;">${esc(q)}</span>
            </div>
            <button class="sf-btn sf-btn-danger" style="padding:4px 8px;font-size:0.72rem;flex-shrink:0;" onclick="window.__sfRemoveQuestion(${i})" title="Delete question">✕</button>
          </div>
        `).join('') : `
          <div style="border:1px dashed #2c354b;border-radius:12px;padding:24px 16px;text-align:center;background:#0b0f17;">
            <div style="font-size:1.4rem;margin-bottom:6px;opacity:0.7;">⭐</div>
            <div style="font-size:0.86rem;color:#94a3b8;font-weight:500;">Koi important question save nahi hai.</div>
            <div style="font-size:0.76rem;color:#64748b;margin-top:4px;">Exam ke important questions yahan save karein.</div>
          </div>
        `}
      `;
    }

    overlay.innerHTML = `
      <div class="sf-modal">
        <div class="sf-modal-head">
          <h3>${title}</h3>
          <button class="sf-btn" id="sf-modal-close" style="padding:4px 10px;">✕</button>
        </div>
        ${bodyHtml}
      </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById('sf-modal-close').onclick = () => { modalState = null; renderModal(); };

    const ytForm = document.getElementById('sf-yt-form');
    if (ytForm) {
      ytForm.onsubmit = e => {
        e.preventDefault();
        const url = document.getElementById('sf-yt-url').value.trim();
        const label = document.getElementById('sf-yt-label').value.trim();
        if (!url) return;
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        t.yt.push({ url, label });
        saveData(d);
        render();
      };
    }

    const doubtForm = document.getElementById('sf-doubt-form');
    if (doubtForm) {
      doubtForm.onsubmit = e => {
        e.preventDefault();
        const text = document.getElementById('sf-doubt-text').value.trim();
        if (!text) return;
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        t.doubts.push({ text, resolved: false });
        saveData(d);
        render();
      };
    }

    const qForm = document.getElementById('sf-q-form');
    if (qForm) {
      qForm.onsubmit = e => {
        e.preventDefault();
        const text = document.getElementById('sf-q-text').value.trim();
        if (!text) return;
        const d = loadData();
        const t = normalizeTopic(d[si].units[ui].topics[ti]);
        t.questions.push(text);
        saveData(d);
        render();
      };
    }
  }

  window.__sfOpenSubject = idx => { activeSubjectIndex = idx; render(); };
  window.__sfBackToGrid = () => { activeSubjectIndex = null; currentView = 'subjects'; render(); };
  window.__sfDeleteSubject = idx => {
    const d0 = loadData();
    const sName = d0[idx] ? esc(d0[idx].name) : 'this subject';
    openConfirmDialog({
      icon: '🗑',
      title: 'Delete Subject?',
      message: `<b style="color:#e2e8f0;">${sName}</b> aur uske saare units, videos, doubts aur bookmarks delete ho jayenge.`,
      confirmLabel: 'Delete Subject',
      onConfirm: () => {
        const data = loadData();
        data.splice(idx, 1);
        saveData(data);
        render();
      }
    });
  };
  window.__sfToggleUnit = (si, ui) => {
    const data = loadData();
    data[si].units[ui].open = data[si].units[ui].open === false;
    saveData(data);
    render();
  };
  window.__sfToggleTopic = (si, ui, ti, checked) => {
    const data = loadData();
    data[si].units[ui].topics[ti].done = checked;
    saveData(data);
    render();
  };
  window.__sfOpenModal = (type, si, ui, ti) => {
    modalState = { type, si, ui, ti };
    renderModal();
  };
  window.__sfRemoveYt = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.yt.splice(idx, 1);
    saveData(d);
    render();
  };
  window.__sfToggleDoubt = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.doubts[idx].resolved = !t.doubts[idx].resolved;
    saveData(d);
    render();
  };
  window.__sfRemoveDoubt = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.doubts.splice(idx, 1);
    saveData(d);
    render();
  };
  window.__sfToggleTopicBookmark = () => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.bookmarked = !t.bookmarked;
    saveData(d);
    render();
  };
  window.__sfRemoveQuestion = idx => {
    if (!modalState) return;
    const d = loadData();
    const t = normalizeTopic(d[modalState.si].units[modalState.ui].topics[modalState.ti]);
    t.questions.splice(idx, 1);
    saveData(d);
    render();
  };

  initFirebaseIfConfigured();
  render();
})();
