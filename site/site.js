// cheyenneosint.com. Three small jobs, each of which the page works without:
//   1. offer this computer's installer first, and show the version and size of each file. The buttons already
//      hold the fixed address of each file in the latest GitHub release, so they download without this script;
//   2. run the clock in the top bar, in UTC as on the board;
//   3. enlarge a screenshot when it is clicked.

(() => {
  'use strict';

  const REPO = 'MJCruickshank/cheyenne';
  const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
  const CACHE = 'cheyenne.release';          // sessionStorage: one request to GitHub per visit
  const $ = (sel) => document.querySelector(sel);

  // ---------------------------------------------------------------- which computer is this

  /** 'mac', 'windows', 'linux', 'mobile', or null when it cannot be told. */
  function detectSystem() {
    const ua = navigator.userAgent || '';
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/android|iphone|ipad|ipod/i.test(ua)) return 'mobile';
    if (/mac/i.test(platform) && navigator.maxTouchPoints > 1) return 'mobile';      // an iPad that says it is a Mac
    if (/win/i.test(platform)) return 'windows';
    if (/mac/i.test(platform)) return 'mac';
    if (/linux|x11|cros/i.test(platform) || /linux|x11|cros/i.test(ua)) return 'linux';
    return null;
  }

  /** True when the browser says this Mac has an Intel processor. Most browsers do not say; then false. */
  async function macIsIntel() {
    try {
      const d = await navigator.userAgentData.getHighEntropyValues(['architecture']);
      return d.architecture === 'x86';
    } catch { return false; }
  }

  const SYSTEMS = {
    mac: { label: 'macOS', asset: 'mac-arm64', row: 'mac', note: 'Apple silicon' },
    'mac-intel': { label: 'macOS', asset: 'mac-x64', row: 'mac-intel', note: 'Intel' },
    windows: { label: 'Windows', asset: 'windows', row: 'windows', note: '' },
    linux: { label: 'Linux', asset: 'linux-appimage', row: 'linux', note: 'AppImage' },
  };

  // ---------------------------------------------------------------- the latest release

  const arm = (n) => /arm64|aarch64/i.test(n);
  // Told apart by file type and processor, not by exact name, so a renamed installer is still found.
  const KINDS = {
    'mac-arm64': (n) => /\.dmg$/i.test(n) && arm(n),
    'mac-x64': (n) => /\.dmg$/i.test(n) && !arm(n),
    windows: (n) => /\.exe$/i.test(n) && !arm(n),
    'linux-appimage': (n) => /\.appimage$/i.test(n) && !arm(n),
    'linux-deb': (n) => /\.deb$/i.test(n) && !arm(n),
  };

  function megabytes(bytes) {
    return bytes > 0 ? `${Math.round(bytes / 1048576)} MB` : '';
  }

  /** {version, assets: {kind: {url, size}}}, {none: true} when nothing is released yet, or null if GitHub cannot say. */
  async function latestRelease() {
    try {
      const kept = JSON.parse(sessionStorage.getItem(CACHE) || 'null');
      if (kept) return kept;
    } catch { /* no storage: ask */ }
    let out = null;
    try {
      const r = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } });
      if (r.status === 404) out = { none: true };
      else if (r.ok) {
        const rel = await r.json();
        const assets = {};
        for (const [kind, is] of Object.entries(KINDS)) {
          const a = (rel.assets || []).find((x) => is(x.name) && /^https:\/\/github\.com\//.test(x.browser_download_url));
          if (a) assets[kind] = { url: a.browser_download_url, size: megabytes(a.size) };
        }
        out = { version: String(rel.tag_name || '').replace(/^[^0-9]*/, ''), assets };      // 'v0.1.0' or 'desktop-v0.1.0'
      }
    } catch { /* offline, or GitHub is limiting requests: the buttons keep the fixed addresses they came with */ }
    if (out) { try { sessionStorage.setItem(CACHE, JSON.stringify(out)); } catch { /* no storage */ } }
    return out;
  }

  async function initDownloads() {
    let system = detectSystem();
    if (system === 'mac' && await macIsIntel()) system = 'mac-intel';
    const mine = SYSTEMS[system] || null;
    const cta = $('#cta'), label = $('#cta-label'), meta = $('#cta-meta');

    if (mine) {
      label.textContent = `Download for ${mine.label}`;
      const row = document.querySelector(`.dl-list [data-platform="${mine.row}"]`);
      if (row) row.classList.add('you');
      const link = document.querySelector(`[data-asset="${mine.asset}"]`);
      if (link) cta.href = link.href;          // the fixed address of this system's installer
    } else if (system === 'mobile') {
      meta.textContent = 'A desktop app for macOS, Windows and Linux. Open this page on your computer to install it.';
    }

    const rel = await latestRelease();
    if (!rel) return;
    if (rel.none) {
      $('#dl-pending').hidden = false;
      $('.dl').classList.add('pending');
      $('#dl-version').textContent = 'First release pending';
      for (const a of document.querySelectorAll('[data-asset]')) a.href = `https://github.com/${REPO}/releases`;
      cta.href = '#download';
      return;
    }
    if (rel.version) $('#dl-version').textContent = `Version ${rel.version}`;
    for (const a of document.querySelectorAll('[data-asset]')) {
      const found = rel.assets[a.dataset.asset];
      a.href = found ? found.url : `https://github.com/${REPO}/releases/latest`;      // a release without this file: its page, not a dead link
    }
    for (const s of document.querySelectorAll('[data-size]')) {
      const found = rel.assets[s.dataset.size];
      if (found) s.textContent = found.size;
    }
    const file = mine && rel.assets[mine.asset];
    if (file) {
      cta.href = file.url;
      const bits = [rel.version && `Version ${rel.version}`, mine.note, file.size].filter(Boolean);
      meta.replaceChildren(bits.join('  ·  '), '  ·  ', Object.assign(document.createElement('a'), { href: '#download', textContent: 'Other systems' }));
    } else if (mine) {
      cta.href = '#download';
    }
  }

  // ---------------------------------------------------------------- the clock

  function initClock() {
    const time = $('#clock-time'), date = $('#clock-date');
    if (!time || !date) return;
    time.closest('.clock').hidden = false;          // hidden in the page itself, so that without scripts no stopped clock shows
    const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const two = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const d = new Date();
      time.textContent = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
      date.textContent = `${two(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  // ---------------------------------------------------------------- enlarged screenshots

  function initZoom() {
    const box = $('#zoom'), img = $('#zoom-img'), cap = $('#zoom-cap');
    if (!box || typeof box.showModal !== 'function') return;      // without <dialog> the link opens the picture itself
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[data-zoom]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      const small = a.querySelector('img');
      img.src = a.href;
      img.alt = small ? small.alt : '';
      cap.textContent = small ? small.alt : '';
      box.showModal();
    });
    img.addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });       // a click on the backdrop
    box.addEventListener('close', () => { img.removeAttribute('src'); });
  }

  initClock();
  initZoom();
  initDownloads();
})();
