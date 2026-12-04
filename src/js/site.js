/* Lions Club of Colombo Host: public site runtime ("The light we pass on")
 * Every page renders from /data/content.json, which the club edits in /admin.
 * No framework and no build step: plain JavaScript that runs on Azure Static Web Apps. */
(function () {
  'use strict';

  /* ---------------- helpers ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const paras = (t) => String(t || '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.body.dataset.page || 'home';
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|\/)/i.test(u || '') ? u : '#');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (v) => 1 - Math.pow(1 - v, 3);

  const ICON_PATHS = {
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    water: '<path d="M12 2.7c3 4 6 7.6 6 11.3a6 6 0 0 1-12 0c0-3.7 3-7.3 6-11.3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/>',
    hands: '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.8-2.9l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.7 2.7 0 0 0 16 4a2.7 2.7 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
    child: '<circle cx="12" cy="5" r="3"/><path d="M12 8v6"/><path d="m8 22 4-8 4 8"/><path d="M6 11h12"/>',
    medical: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    spark: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    cane: '<path d="M9 22 15 6a3 3 0 0 0-5.6-2"/><path d="m10 17 1.6-4.4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    arrow: '<path d="M5 12h14M13 5l7 7-7 7"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    quote: '<path d="M3 21c3 0 7-1 7-8V5H3v8h4c0 4-2 5-4 5zM14 21c3 0 7-1 7-8V5h-7v8h4c0 4-2 5-4 5z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
  };
  const SOCIAL = {
    facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8a0 0 0 0 1 0 0z" fill="currentColor" stroke="none"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>',
    youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
    x: '<path d="M4 4l16 16M20 4 4 20"/>',
    whatsapp: '<path d="M3 21l1.7-4.6A9 9 0 1 1 8 19.6z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z" fill="currentColor"/>',
  };
  const icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[n] || ICON_PATHS.heart}</svg>`;
  const heartSolid = (cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.2 3.2 12.4a5.5 5.5 0 0 1 7.8-7.8l1 1.1 1-1.1a5.5 5.5 0 0 1 7.8 7.8z"/></svg>`;
  const socialIcons = (s = {}) => Object.keys(SOCIAL).filter((k) => s[k]).map((k) =>
    `<a class="social" href="${esc(safeUrl(s[k]))}" target="_blank" rel="noopener" aria-label="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${SOCIAL[k]}</svg></a>`).join('');
  let emN = 0;
  const emblem = (cls = 'emblem') => { const id = 'em' + (++emN); return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#e9a800"/><stop offset="1" stop-color="#a86f00"/></linearGradient></defs><circle cx="32" cy="32" r="30" fill="#4b2a7b"/><circle cx="32" cy="32" r="30" fill="none" stroke="url(#${id})" stroke-width="3"/><circle cx="32" cy="32" r="23" fill="none" stroke="url(#${id})" stroke-width="1" opacity=".55"/><path d="M25 17v27h15" fill="none" stroke="url(#${id})" stroke-width="5.5" stroke-linecap="square"/></svg>`; };
  // highlighted words with a hand-drawn gold underline
  const hl = (t) => `<span class="hl">${esc(t)}<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 13 C 45 5, 110 3, 197 9"/></svg></span>`;
  // words that rise into place
  const words = (t) => esc(t).split(/\s+/).filter(Boolean).map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');
  // photo with a warm illustrated fallback if it can't load
  const media = (src, { cls = '', ic = 'heart', label = '', alt = '', eager = false, style = '' } = {}) =>
    `<div class="media ${cls}${src ? '' : ' ph'}"${style ? ` style="${style}"` : ''}>${src ? `<img src="${esc(src)}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : ''}<span class="ph-art" data-label="${esc(label)}">${icon(ic)}</span></div>`;
  const CAT_ICON = { Vision: 'eye', Water: 'water', Children: 'child', Health: 'medical', Empowerment: 'hands', Hunger: 'heart', Environment: 'globe' };
  const catIcon = (c) => CAT_ICON[c] || 'heart';
  const initials = (n) => String(n || '').replace(/^Lion\s+/i, '').replace(/[()]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'L';
  const years = (c) => new Date().getFullYear() - (+c.site.foundedYear || 1958);

  /* ---------------- intro: lighting the lamp ----------------
     A traditional Sri Lankan clay lamp is lit. Its flame travels to Colombo on a map of
     Sri Lanka made of tiny lights, and the light spreads from hand to hand across the island. */
  const LAMP = `<svg viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <linearGradient id="ldClay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e79a63"/><stop offset=".6" stop-color="#c46a3a"/><stop offset="1" stop-color="#8f4524"/></linearGradient>
      <linearGradient id="ldRim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b85c30"/><stop offset=".5" stop-color="#f2b386"/><stop offset="1" stop-color="#b85c30"/></linearGradient>
      <radialGradient id="ldFlame" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffd45c"/><stop offset=".75" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="ldOil" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#c98a2c"/></radialGradient>
    </defs>
    <ellipse cx="100" cy="168" rx="62" ry="8" fill="#d9bf95" opacity=".55"/>
    <path d="M34 122 C 40 156, 160 156, 166 122 Z" fill="url(#ldClay)"/>
    <path d="M150 118 L 190 104 Q 186 120 162 128 Z" fill="url(#ldClay)"/>
    <ellipse cx="100" cy="122" rx="66" ry="13" fill="url(#ldRim)"/>
    <ellipse cx="100" cy="122" rx="56" ry="8.5" fill="url(#ldOil)"/>
    <g fill="none" stroke="#f6d08a" stroke-width="1.6" opacity=".85"><path d="M60 134 q8 10 16 0 q8 10 16 0 q8 10 16 0 q8 10 16 0 q8 10 16 0"/><path d="M70 146 q10 6 20 0 q10 6 20 0 q10 6 20 0" opacity=".7"/></g>
    <path d="M176 110 q4 -6 2 -10" stroke="#3a2a1a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g class="ld-flame" style="transform-box: fill-box">
      <path d="M178 104 C 160 84, 166 56, 180 30 C 194 56, 198 84, 178 104 Z" fill="url(#ldFlame)"/>
      <path d="M178 102 C 171 92, 172 80, 179 66 C 185 80, 186 92, 178 102 Z" fill="#fffdf2"/>
    </g>
  </svg>`;
  // Sri Lanka outline (lon, lat), simplified
  const ISLAND = [[79.95, 9.75], [80.15, 9.82], [80.28, 9.78], [80.4, 9.55], [80.6, 9.35], [80.8, 9.1], [81.0, 8.8], [81.2, 8.55], [81.25, 8.35], [81.4, 8.1], [81.55, 7.85], [81.7, 7.6], [81.82, 7.25], [81.88, 6.95], [81.8, 6.6], [81.65, 6.4], [81.4, 6.25], [81.15, 6.13], [80.85, 6.02], [80.6, 5.95], [80.4, 5.97], [80.2, 6.05], [80.08, 6.2], [79.98, 6.45], [79.92, 6.75], [79.86, 6.95], [79.84, 7.2], [79.82, 7.5], [79.8, 7.8], [79.82, 8.05], [79.85, 8.3], [79.9, 8.6], [79.93, 8.85], [79.98, 9.05], [80.08, 9.2], [80.05, 9.45], [79.95, 9.6]];
  const COLOMBO = [79.86, 6.93];

  function runLoader() {
    const force = /[?&]intro\b/.test(location.search);
    let seen = null; try { seen = sessionStorage.getItem('lch-intro'); } catch (e) { /* private mode */ }
    if ((seen && !force) || reduced) { document.documentElement.classList.add('no-intro'); return Promise.resolve(); }
    try { sessionStorage.setItem('lch-intro', '1'); } catch (e) { /* ignore */ }
    const el = document.createElement('div');
    el.className = 'loader';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', 'Lions Club of Colombo Host, since 1958');
    el.innerHTML = `<div class="ld-stage"><canvas class="ld-canvas"></canvas><div class="ld-halo"></div><div class="ld-lamp">${LAMP}</div></div>
      <div class="ld-text"><p class="ld-line">One light, passed from hand to hand.</p><h1 class="ld-name">Lions Club of Colombo Host</h1><p class="ld-sub">Sri Lanka's first Lions Club · Since 1958 · We Serve</p></div>
      <button class="ld-skip" type="button">Skip intro</button>`;
    document.body.appendChild(el);
    const lampFlame = $('.ld-flame', el);
    return new Promise((resolve) => {
      let done = false, raf = 0;
      const timers = [];
      const at = (ms, fn) => timers.push(setTimeout(fn, ms));
      const finish = () => {
        if (done) return; done = true;
        timers.forEach(clearTimeout);
        el.classList.add('exit');
        setTimeout(() => { cancelAnimationFrame(raf); el.remove(); }, 1000);
        resolve();
      };
      $('.ld-skip', el).addEventListener('click', finish);

      const cv = $('.ld-canvas', el), ctx = cv.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const S = Math.round(cv.clientWidth * dpr) || 500;
      cv.width = cv.height = S;
      const k = S * 0.9 / (9.9 - 5.85), ox = (S - 2.3 * k) / 2 + S * 0.02, oy = S * 0.05;
      const P = ([lon, lat]) => [ox + (lon - 79.65) * k, oy + (9.9 - lat) * k];
      const poly = ISLAND.map(P), [cx, cy] = P(COLOMBO);
      const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
      let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const g = S / 48, dots = [];
      for (let row = 0, y = oy; y < S; y += g * 0.87, row++) for (let x = ox - g + (row % 2) * g / 2; x < S; x += g) {
        const jx = x + (rnd() - .5) * g * .25, jy = y + (rnd() - .5) * g * .25;
        if (inside(jx, jy)) dots.push({ x: jx, y: jy, d: Math.hypot(jx - cx, jy - cy), ph: rnd() * 6.28, r: .8 + rnd() * .5 });
      }
      const maxD = dots.reduce((m, d) => Math.max(m, d.d), 1);
      dots.forEach((d) => { d.lt = 2050 + (d.d / maxD) * 1350 + rnd() * 220; });
      const glow = document.createElement('canvas'); glow.width = glow.height = 64;
      const gx = glow.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gg.addColorStop(0, 'rgba(255,214,110,.95)'); gg.addColorStop(.35, 'rgba(250,180,40,.45)'); gg.addColorStop(1, 'rgba(250,170,30,0)');
      gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
      // where the lamp flame sits, in canvas pixels
      const flamePos = () => { const r = lampFlame.getBoundingClientRect(), c = cv.getBoundingClientRect(); return [(r.left + r.width / 2 - c.left) * S / c.width, (r.top + r.height * .35 - c.top) * S / c.height]; };
      let from = null;
      const t0 = performance.now();
      const frame = (now) => {
        const t = now - t0;
        ctx.clearRect(0, 0, S, S);
        const bloom = clamp((t - 3300) / 900);
        if (bloom > 0) { ctx.globalAlpha = bloom * (.32 + .08 * Math.sin(t * .003)); const [bx, by] = P([80.75, 7.8]); ctx.drawImage(glow, bx - S * .42, by - S * .5, S * .84, S * 1); ctx.globalAlpha = 1; }
        const outA = clamp((t - 900) / 700);
        if (outA > 0) {
          ctx.save(); ctx.globalAlpha = outA * .9; ctx.setLineDash([S * .006, S * .012]); ctx.lineWidth = S * .003; ctx.strokeStyle = '#d8bd8c';
          ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke(); ctx.restore();
        }
        for (const d of dots) {
          const lk = clamp((t - d.lt) / 450);
          if (lk <= 0) { if (outA > 0) { ctx.globalAlpha = outA * .7; ctx.fillStyle = '#e4cfa6'; ctx.beginPath(); ctx.arc(d.x, d.y, g * .13, 0, 6.283); ctx.fill(); } continue; }
          const pop = lk < 1 ? 1 + .9 * Math.sin(lk * Math.PI) : 1;
          const tw = .78 + .22 * Math.sin(t * .004 + d.ph);
          const r = g * .2 * d.r * pop;
          ctx.globalAlpha = .55 * tw * easeOut(lk); ctx.drawImage(glow, d.x - r * 3.2, d.y - r * 3.2, r * 6.4, r * 6.4);
          ctx.globalAlpha = easeOut(lk); ctx.fillStyle = lk < 1 ? '#ffc93c' : '#eaa300'; ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // the flame travels from the lamp to Colombo
        if (t > 1450 && t < 2150) {
          if (!from) from = flamePos();
          const p = easeOut(clamp((t - 1450) / 650));
          const mx = (from[0] + cx) / 2 - S * .05, my = Math.min(from[1], cy) - S * .22;
          for (let i = 0; i < 9; i++) {
            const q = clamp(p - i * .035), u = 1 - q;
            const x = u * u * from[0] + 2 * u * q * mx + q * q * cx, y = u * u * from[1] + 2 * u * q * my + q * q * cy;
            const r = S * (.022 - i * .002);
            ctx.globalAlpha = 1 - i / 10; ctx.drawImage(glow, x - r * 2, y - r * 2, r * 4, r * 4);
          }
          ctx.globalAlpha = 1;
        }
        // Colombo: a beating heart where it all began, with ripples once the island is lit
        if (t > 2050) {
          const a = clamp((t - 2050) / 400);
          for (let i = 0; i < 2; i++) {
            const rp = ((t - 2100 - i * 900) % 1800) / 1800;
            if (t - 2100 - i * 900 > 0) { ctx.globalAlpha = (1 - rp) * .5 * a; ctx.strokeStyle = '#e86f51'; ctx.lineWidth = S * .004; ctx.beginPath(); ctx.arc(cx, cy, S * (.02 + rp * .12), 0, 6.283); ctx.stroke(); }
          }
          const b = 1 + .15 * Math.max(0, Math.sin(t * .008)), hs = S * .021 * b * a;
          ctx.globalAlpha = a; ctx.fillStyle = '#e86f51';
          ctx.beginPath(); ctx.moveTo(cx, cy + hs * .9);
          ctx.bezierCurveTo(cx - hs * 1.6, cy - hs * .2, cx - hs * .7, cy - hs * 1.4, cx, cy - hs * .45);
          ctx.bezierCurveTo(cx + hs * .7, cy - hs * 1.4, cx + hs * 1.6, cy - hs * .2, cx, cy + hs * .9); ctx.fill();
          ctx.font = `700 ${Math.round(S * .042)}px Caveat, 'Segoe Print', cursive`; ctx.textAlign = 'right'; ctx.fillStyle = '#b3512f';
          ctx.fillText('Colombo, 1958', cx - S * .04, cy + S * .012);
          ctx.globalAlpha = 1;
        }
        if (!done) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      at(250, () => el.classList.add('lit'));
      at(1400, () => el.classList.add('spread'));
      at(3500, () => el.classList.add('named'));
      at(5900, finish);
    });
  }

  /* ---------------- chrome: header + footer ---------------- */
  const NAV = [['home', '/', 'Home'], ['about', '/about.html', 'Our Story'], ['services', '/services.html', 'Service'], ['impact', '/impact.html', 'Impact'], ['leadership', '/leadership.html', 'Leaders'], ['gallery', '/gallery.html', 'Memory Wall'], ['contact', '/contact.html', 'Contact']];
  function renderChrome(c) {
    const s = c.site;
    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML = `<div class="container bar">
      <a class="brand" href="/" aria-label="${esc(s.name)}, home">${emblem()}<span class="brand-text"><small>Lions Club of</small><strong>Colombo Host</strong></span></a>
      <nav class="nav" id="site-nav" aria-label="Main">${NAV.map(([k, h, l]) => `<a href="${h}" class="${k === page ? 'active' : ''}"${k === page ? ' aria-current="page"' : ''}>${l}</a>`).join('')}
        <a class="btn gold sm" href="/join.html">Become a Lion</a></nav>
      <button class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav"><span></span></button>
    </div>`;
    document.body.prepend(header);
    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = `<div class="container">
      <div class="foot-grid">
        <div><a class="brand" href="/">${emblem()}<span class="brand-text"><small>Lions Club of</small><strong>Colombo Host</strong></span></a>
          <p class="foot-about">${esc(s.tagline)}. Serving Sri Lanka with open hearts since ${esc(s.foundedYear)}, as part of Lions Clubs International.</p>
          <div class="socials">${socialIcons(s.socials)}</div></div>
        <div><h4>Explore</h4><ul>${NAV.slice(1).map(([, h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></div>
        <div><h4>Meet us</h4><ul><li>${esc(s.meeting)}</li><li>${esc(s.district)}</li><li>${esc(s.address)}</li></ul></div>
        <div><h4>Get involved</h4><ul><li><a href="/join.html">Become a Lion</a></li><li><a href="/services.html#upcoming">Upcoming projects</a></li><li><a href="/contact.html">Partner with us</a></li>${s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ''}</ul></div>
      </div>
      <div class="foot-bottom"><span>© ${new Date().getFullYear()} ${esc(s.name)} · ${esc(s.motto)}</span><span class="love">made with love, for Sri Lanka</span><span class="site-credit">A project by <strong>Arctic Technologies</strong></span><a class="admin-link" href="/admin/" rel="nofollow">${icon('lock')} Admin</a></div>
    </div>`;
    document.body.appendChild(footer);
    const top = document.createElement('button');
    top.className = 'to-top'; top.type = 'button'; top.setAttribute('aria-label', 'Back to top'); top.innerHTML = icon('up');
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
    document.body.appendChild(top);
    const veil = document.createElement('div'); veil.className = 'page-veil'; document.body.appendChild(veil);
  }

  /* ---------------- shared sections ---------------- */
  const pageHero = (c, key, { eyebrow, title, high, text, stampIc = 'heart', stampB = '', stampS = '', label = '' }) => `
    <section class="page-hero"><div class="blob b1"></div><div class="blob b2"></div>
      <div class="container grid">
        <div>
          <p class="crumbs"><a href="/">Home</a> / ${esc(eyebrow)}</p>
          <p class="eyebrow reveal">${esc(eyebrow)}</p>
          <h1 class="display words">${words(title)} ${high ? hl(high) : ''}</h1>
          <p class="lead reveal" style="--d:.3s">${esc(text)}</p>
        </div>
        <div class="arch-wrap reveal zoom" style="--d:.2s">
          ${media((c.pages || {})[key], { cls: 'arch', ic: stampIc, label, eager: true })}
          ${stampB ? `<div class="stamp float">${icon(stampIc)}<div><b>${esc(stampB)}</b><small>${esc(stampS)}</small></div></div>` : ''}
        </div>
      </div>
    </section>`;

  const statCards = (c, n = 6) => `<div class="stats">${c.stats.slice(0, n).map((x, i) => `
      <div class="stat reveal" style="--d:${(i % 3) * .1}s"><div class="ic">${icon(x.icon)}</div>
        <div class="num" data-count="${+x.value || 0}" data-dec="${+x.decimals || 0}" data-plain="${x.plain ? 1 : ''}" data-suffix="${esc(x.suffix || '')}">${x.plain ? esc(x.value) : 0}${esc(x.suffix || '')}</div>
        <p>${esc(x.label)}</p></div>`).join('')}</div>`;

  const projectCard = (p, i, d = 0) => `
    <button type="button" class="card reveal" style="--d:${d}s" data-project="${i}" data-cat="${esc(p.category)}">
      <span class="tag chip ${p.status === 'Completed' ? 'navy' : p.status === 'Upcoming' ? 'coral' : 'gold'}">${esc(p.status || p.category)}</span>
      ${media(p.image, { ic: catIcon(p.category), label: p.title })}
      <span class="body"><span class="chip">${icon(catIcon(p.category))} ${esc(p.category)}</span>
        <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
        <span class="meta"><span>${heartSolid()} ${esc(p.beneficiaries || '')}</span><span>${esc(p.year || '')}</span></span></span>
    </button>`;

  const quoteBlock = (c) => `<section class="section quote-sec"><div class="container reveal">
      <svg class="qmark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5H3v8h4c0 4-2 5-4 5zM14 21c3 0 7-1 7-8V5h-7v8h4c0 4-2 5-4 5z"/></svg>
      <blockquote>${esc(c.home.quote)}</blockquote><cite>${esc(c.home.quoteAuthor)}</cite></div></section>`;

  const cta = (c) => `<section class="section"><div class="container">
      <div class="cta reveal zoom"><div class="hearts" aria-hidden="true"></div>
        <div><p class="eyebrow">Become a Lion</p><h2 class="h2">${esc(c.home.ctaTitle)}</h2><p>${esc(c.home.ctaText)}</p>
          <div class="hero-actions"><a class="btn" href="/join.html">Join the pride ${icon('arrow')}</a><a class="btn ghost" href="/contact.html">Talk to us</a></div></div>
        ${media((c.pages || {}).join || c.home.heroImage, { ic: 'hands', label: 'You belong here' })}
      </div></div></section>`;

  const RIBBON = ['Restoring sight', 'Clean water', 'Hope for children', 'Health for all', 'Dignity for every life', 'Since 1958', 'We Serve'];

  /* ---------------- pages ---------------- */
  const PAGES = {
    home(c) {
      const h = c.home, s = c.site;
      const featured = c.projects.map((p, i) => [p, i]).filter(([p]) => p.featured).slice(0, 3);
      const firsts = c.timeline.filter((t) => t.featured).slice(0, 4);
      return `
      <section class="hero"><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
        <div class="container hero-grid">
          <div>
            <p class="eyebrow reveal">${esc(h.heroEyebrow)}</p>
            <h1 class="display words">${words(h.heroTitle)}<br>${hl(h.heroHighlight)}</h1>
            <p class="lead reveal" style="--d:.35s">${esc(h.heroText)}</p>
            <div class="hero-actions reveal" style="--d:.5s"><a class="btn gold" href="/about.html">Discover our story ${icon('arrow')}</a><a class="btn ghost" href="/services.html">See our service</a></div>
            <div class="hero-trust reveal" style="--d:.65s"><span class="faces"><span style="background:#ffe3a3;color:#b07a00">${icon('eye')}</span><span style="background:#ffe4db;color:#e86f51">${icon('water')}</span><span style="background:#e3e9fb;color:#12307a">${icon('child')}</span></span>
              <span><strong>${years(c)} years</strong> of serving Sri Lanka<br>${esc(s.district)}</span></div>
          </div>
          <div class="collage reveal zoom" style="--d:.2s">
            ${media(h.heroImage, { cls: 'c-main', ic: 'hands', label: 'Hands that serve', eager: true })}
            ${media(h.heroImage2, { cls: 'c-a float', ic: 'child', label: 'Hope' })}
            ${media(h.heroImage3, { cls: 'c-b float d2', ic: 'eye', label: 'Sight' })}
            ${h.heroNote ? `<div class="hand-note">${esc(h.heroNote)}<svg viewBox="0 0 70 50" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 6 C 26 6, 50 14, 60 40"/><path d="M50 34 L 60 42 L 64 30"/></svg></div>` : ''}
            <div class="badge-spin float d3"><svg class="ring-text" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="ringP" d="M60 60 m -46 0 a 46 46 0 1 1 92 0 a 46 46 0 1 1 -92 0"/></defs><text><textPath href="#ringP">We Serve · Since ${esc(s.foundedYear)} · We Serve · </textPath></text></svg>${heartSolid('heart')}</div>
          </div>
        </div>
      </section>
      <div class="ribbon" aria-hidden="true"><div class="ribbon-track">${[0, 1].map(() => `<span>${RIBBON.map((r) => `${esc(r)} <i>✦</i>`).join(' ')}</span>`).join('')}</div></div>

      <section class="section"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Kindness, counted</p><h2 class="h2">Every number is a ${hl('someone')}</h2>
          <p class="lead">A child who can read the blackboard again. A mother who no longer walks miles for water. These are the lives behind our numbers.</p></div>
        ${statCards(c)}
      </div></section>

      <section class="section tint"><div class="container split">
        <figure class="polaroid reveal"><span class="tape"></span>${media(h.legacyImage, { ic: 'flag', label: 'Charter Night, 1958' })}<figcaption>Where it all began · ${esc(s.foundedYear)}</figcaption></figure>
        <div class="story-text reveal" style="--d:.15s"><p class="eyebrow">Our legacy</p><h2 class="h2">${esc(h.legacyTitle)}</h2>${paras(h.legacyText)}
          <p class="signature">The Lions of Colombo Host</p><p><a class="link-arrow" href="/about.html">Read our full story ${icon('arrow')}</a></p></div>
      </div></section>

      ${firsts.length ? `<section class="section"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Proud firsts</p><h2 class="h2">Firsts that ${hl('changed lives')}</h2></div>
        <div class="firsts">${firsts.map((t, i) => `<article class="first reveal" style="--d:${i * .1}s">${media(t.image, { ic: 'star', label: t.year })}<div class="body"><div class="yr">${esc(t.year)}</div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div></article>`).join('')}</div>
      </div></section>` : ''}

      <section class="section sand"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Stories of service</p><h2 class="h2">Small acts. ${hl('Lasting change.')}</h2>
          <p class="lead">Tap a story to read how it began and who it touched.</p></div>
        <div class="cards">${featured.map(([p, i], n) => projectCard(p, i, n * .1)).join('')}</div>
        <p class="center" style="margin-top:40px"><a class="btn" href="/services.html">See all our service ${icon('arrow')}</a></p>
      </div></section>

      ${quoteBlock(c)}
      ${cta(c)}`;
    },

    about(c) {
      const a = c.about;
      return `${pageHero(c, 'about', { eyebrow: 'Our story', title: 'A pride of Lions,', high: `since ${c.site.foundedYear}`, text: a.intro, stampIc: 'flag', stampB: c.site.foundedDate, stampS: "Sri Lanka's first Lions Club", label: 'Since 1958' })}
      <section class="section"><div class="container split">
        <div class="story-text reveal"><p class="eyebrow">How it began</p><h2 class="h2">A few friends, one promise: ${hl('We Serve')}</h2>${paras(a.story)}</div>
        <figure class="polaroid reveal" style="--d:.15s"><span class="tape"></span>${media(a.image, { ic: 'users', label: 'The founding years' })}<figcaption>The founding years</figcaption></figure>
      </div></section>

      <section class="section tint"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">The golden thread</p><h2 class="h2">One thread of service, ${hl(`${years(c)} years long`)}</h2>
          <p class="lead">Scroll on, and watch the thread run from the birth of Lionism to the work we do today.</p></div>
        <div class="thread"><span class="fill"></span>${c.timeline.map((t) => `
          <div class="t-item reveal"><span class="t-dot"></span><div class="t-card">${t.image ? media(t.image, { ic: 'star', label: t.year }) : ''}<div class="yr">${esc(t.year)}</div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></div></div>`).join('')}</div>
      </div></section>

      <section class="section"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">What we wear with pride</p><h2 class="h2">Our emblem and colours</h2></div>
        <div class="values" style="grid-template-columns:repeat(2,1fr)">
          <div class="value reveal">${emblem('ic')}<h3>The emblem</h3><p>${esc(a.emblemText)}</p></div>
          <div class="value reveal" style="--d:.1s"><div class="ic" style="display:flex;gap:8px"><span style="width:40px;height:40px;border-radius:50%;background:#4b2a7b"></span><span style="width:40px;height:40px;border-radius:50%;background:#e9a800"></span></div><h3>Purple and gold</h3><p>${esc(a.colorsText)}</p></div>
        </div>
      </div></section>

      <section class="section sand"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">The Lions family</p><h2 class="h2">Many hands, ${hl('one heart')}</h2></div>
        <div class="family">${c.family.map((f, i) => `<div class="cause reveal" style="--d:${i * .1}s"><div class="ic">${icon(f.icon)}</div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join('')}</div>
      </div></section>
      ${cta(c)}`;
    },

    services(c) {
      const cats = [...new Set(c.projects.map((p) => p.category).filter(Boolean))];
      const luma = lumaSrc(c.site.lumaCalendar);
      return `${pageHero(c, 'services', { eyebrow: 'Our service', title: 'Where compassion', high: 'becomes action', text: 'From the first white canes in 1958 to clean water and children\'s homes today, every project starts with a simple question: who needs us most?', stampIc: 'hands', stampB: `${c.projects.length} signature projects`, stampS: 'and countless small kindnesses', label: 'Service' })}
      <section class="section"><div class="container">${statCards(c)}</div></section>

      <section class="section tint"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Areas of service</p><h2 class="h2">Where our ${hl('hearts')} go</h2></div>
        <div class="causes">${c.causes.map((x, i) => `<div class="cause reveal" style="--d:${(i % 3) * .1}s"><div class="ic">${icon(x.icon)}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div>
      </div></section>

      <section class="section" id="projects"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Project spotlights</p><h2 class="h2">Stories we're ${hl('proud of')}</h2><p class="lead">Tap any story to read it in full.</p></div>
        <div class="filters reveal" role="group" aria-label="Filter projects"><button type="button" class="on" data-filter="*">All</button>${cats.map((x) => `<button type="button" data-filter="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="cards">${c.projects.map((p, i) => projectCard(p, i, (i % 3) * .08)).join('')}</div>
      </div></section>

      <section class="section sand" id="upcoming"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Coming up</p><h2 class="h2">Lend a hand at our ${hl('next project')}</h2><p class="lead">Everyone is welcome, member or not. Come as you are and leave a little lighter.</p></div>
        <div class="events">${c.upcoming.map((e, i) => `<article class="event reveal" style="--d:${i * .1}s"><div class="cal">${icon('calendar')}</div><div><p class="when">${esc(e.date)}${e.location ? ` · ${esc(e.location)}` : ''}</p><h3>${esc(e.title)}</h3><p>${esc(e.text)}</p>${e.link ? `<a class="link-arrow" href="${esc(safeUrl(e.link))}" target="_blank" rel="noopener">Register ${icon('arrow')}</a>` : ''}</div></article>`).join('')}</div>
        ${luma ? `<div class="luma reveal"><iframe src="${esc(luma)}" title="Upcoming events calendar" loading="lazy" allowfullscreen></iframe></div>` : `<p class="luma-note reveal">Our full events calendar (via Luma) will appear here.</p>`}
      </div></section>
      ${cta(c)}`;
    },

    impact(c) {
      const m = c.mission;
      return `${pageHero(c, 'impact', { eyebrow: 'Mission & impact', title: 'Why we', high: 'serve', text: 'Because a neighbour in need is never a stranger. Our purpose is simple, and it has not changed since 1958.', stampIc: 'globe', stampB: '1.4 million Lions', stampS: 'in 200+ countries, one family', label: 'Impact' })}
      <section class="section"><div class="container"><div class="mv">
        <div class="mv-card reveal"><span class="k">our mission</span><h3>What we do</h3><p>${esc(m.mission)}</p></div>
        <div class="mv-card reveal" style="--d:.1s"><span class="k">our vision</span><h3>Where we're going</h3><p>${esc(m.vision)}</p></div>
        <div class="mv-card reveal" style="--d:.2s"><span class="k">our motto</span><div class="big">${esc(m.motto)}</div><p>Two words that have guided every Lion since 1917.</p></div>
      </div>
      <div class="promise reveal">${heartSolid()}<p>${esc(m.promise)}</p></div></div></section>

      <section class="section tint"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Pillars of impact</p><h2 class="h2">Where every rupee ${hl('becomes hope')}</h2></div>
        <div class="values">${(m.pillars || []).map((x, i) => `<div class="value reveal" style="--d:${(i % 3) * .1}s">${icon(x.icon, 'ic')}<h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div>
      </div></section>

      <section class="section"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Our impact</p><h2 class="h2">The difference, ${hl('in numbers')}</h2></div>${statCards(c)}</div></section>
      ${quoteBlock(c)}
      ${cta(c)}`;
    },

    leadership(c) {
      const [lead, ...rest] = c.leaders;
      const portrait = (l, cls = '') => l.photo ? media(l.photo, { cls, ic: 'users', label: l.name, alt: l.name }) : `<div class="media mono ${cls}"><b>${esc(initials(l.name))}</b></div>`;
      return `${pageHero(c, 'leadership', { eyebrow: 'Our leaders', title: 'The hearts', high: 'leading the pride', text: 'Meet the executive committee guiding our service this Lionistic year: volunteers who give their evenings and weekends so others can have a better tomorrow.', stampIc: 'users', stampB: `${c.leaders.length} proud Lions`, stampS: 'serving on our board', label: 'Leadership' })}
      <section class="section"><div class="container">
        ${lead ? `<article class="leader-feature reveal">${portrait(lead)}
          <div><span class="chip gold">${esc(lead.role)}</span><h2>${esc(lead.name)}</h2>${lead.since ? `<p class="proud">A proud Lion from ${esc(lead.since)}</p>` : ''}<p class="lead">${esc(lead.bio)}</p></div></article>` : ''}
        <div class="leaders">${rest.map((l, i) => `<article class="leader reveal" style="--d:${(i % 4) * .08}s"><div class="portrait">${portrait(l)}<span class="role">${esc(l.role)}</span></div>
          <h3>${esc(l.name)}</h3>${l.since ? `<p class="proud">A proud Lion from ${esc(l.since)}</p>` : ''}<p class="bio">${esc(l.bio)}</p></article>`).join('')}</div>
        <p class="center reveal" style="margin-top:60px"><span class="hand" style="display:block;margin-bottom:14px">There's a seat for you, too.</span><a class="btn" href="/join.html">Become a Lion ${icon('arrow')}</a></p>
      </div></section>`;
    },

    gallery(c) {
      const eras = [...new Set(c.gallery.map((g) => g.era).filter(Boolean))];
      const AR = ['4 / 3', '3 / 4', '1 / 1', '4 / 3.6', '3 / 3.8'];
      return `${pageHero(c, 'gallery', { eyebrow: 'Memory wall', title: "Moments we'll", high: 'never forget', text: 'Six decades of service, friendship and quiet heroism, pinned up with love. Tap any photo to look closer.', stampIc: 'star', stampB: `${c.gallery.length} memories`, stampS: 'and counting', label: 'Memories' })}
      <section class="section" style="padding-top:40px"><div class="container">
        <div class="filters reveal" role="group" aria-label="Filter memories"><button type="button" class="on" data-filter="*">All years</button>${eras.map((x) => `<button type="button" data-filter="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="wall">${c.gallery.map((g, i) => `<button type="button" class="memory reveal" data-cat="${esc(g.era)}" data-memory="${i}" style="--rot:${[-3, 2, -1.5, 3, -2.5, 1.5][i % 6]}deg;--ar:${AR[i % AR.length]}" aria-label="${esc(g.caption)}, ${esc(g.year)}"><span class="pin"></span>${media(g.image, { ic: 'star', label: g.year, alt: g.caption })}<span class="cap">${esc(g.caption)}</span><span class="yr">${esc(g.year)}</span></button>`).join('')}</div>
        <p class="add-memory reveal"><span class="hand" style="display:block;font-size:1.8rem">Have an old club photo tucked away?</span>We would love to pin it on the wall. <a class="link-arrow" href="/contact.html">Share a memory ${icon('arrow')}</a></p>
      </div></section>`;
    },

    join(c) {
      const j = c.join;
      return `${pageHero(c, 'join', { eyebrow: 'Become a Lion', title: 'Your kindness,', high: 'multiplied', text: j.intro, stampIc: 'hands', stampB: 'No experience needed', stampS: 'just a big heart', label: 'Join us' })}
      <section class="section"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">Why join</p><h2 class="h2">What you'll ${hl('gain')}</h2></div>
        <div class="benefits">${j.benefits.map((b, i) => `<div class="cause reveal" style="--d:${i * .08}s"><div class="ic">${icon(b.icon)}</div><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></div>`).join('')}</div>
      </div></section>
      <section class="section tint"><div class="container">
        <div class="sec-head reveal"><p class="eyebrow">How it works</p><h2 class="h2">Four simple steps</h2></div>
        <div class="steps">${j.steps.map((s, i) => `<div class="step reveal" style="--d:${i * .1}s"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div>
      </div></section>
      <section class="section" id="apply"><div class="narrow">
        <div class="sec-head reveal"><p class="eyebrow">Apply</p><h2 class="h2">Tell us a little ${hl('about you')}</h2><p class="lead">We'll be in touch to invite you to a meeting and a service project.</p></div>
        ${form('membership', c)}
      </div></section>`;
    },

    contact(c) {
      const s = c.site;
      return `${pageHero(c, 'contact', { eyebrow: 'Contact', title: "We'd love to", high: 'hear from you', text: 'Whether you need help, want to help, or simply want to say hello, our door (and inbox) is always open.', stampIc: 'mail', stampB: 'We reply to everyone', stampS: 'usually within a few days', label: 'Say hello' })}
      <section class="section" style="padding-top:40px"><div class="container contact-grid">
        <div class="reveal">
          <ul class="info-list">
            ${s.email ? `<li><span class="ic">${icon('mail')}</span><div><b>Email</b><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></div></li>` : ''}
            ${s.phone ? `<li><span class="ic">${icon('phone')}</span><div><b>Phone</b><a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a></div></li>` : ''}
            <li><span class="ic">${icon('clock')}</span><div><b>We meet</b>${esc(s.meeting)}</div></li>
            <li><span class="ic">${icon('pin')}</span><div><b>Where</b>${esc(s.address)} · ${esc(s.district)}</div></li>
          </ul>
          <div class="socials">${socialIcons(s.socials)}</div>
          <a class="join-card" href="/join.html">${emblem()}<div><strong>Want to become a Lion?</strong><span>Apply for membership ${icon('arrow')}</span></div></a>
        </div>
        <div class="reveal" style="--d:.15s">${form('contact', c)}</div>
      </div>
      <div class="container"><div class="map-wrap reveal"><iframe title="Map of ${esc(s.mapQuery)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery || 'Colombo, Sri Lanka')}&output=embed"></iframe></div></div>
      </section>`;
    },

    notfound() {
      return `<section class="page-hero" style="min-height:80vh;display:grid;place-items:center"><div class="blob b1"></div><div class="container center">
        <p class="hand" style="font-size:3rem">Oops!</p><h1 class="display">This page has ${hl('wandered off')}</h1>
        <p class="lead" style="margin:0 auto 30px">The page you're looking for isn't here, but there's plenty of kindness to find elsewhere.</p>
        <a class="btn gold" href="/">Take me home ${icon('arrow')}</a></div></section>`;
    },
  };

  function form(type, c) {
    const m = type === 'membership';
    return `<form class="form-card js-form" data-type="${type}" novalidate>
      <div class="fields">
        <label class="fld"><span>Your name *</span><input name="name" autocomplete="name" required></label>
        <label class="fld"><span>Email *</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="fld"><span>Phone</span><input name="phone" type="tel" autocomplete="tel"></label>
        ${m ? `<label class="fld"><span>Occupation</span><input name="occupation"></label>
          <label class="fld"><span>Area you live in</span><input name="address"></label>
          <label class="fld"><span>Referred by a Lion? (name)</span><input name="referredBy"></label>
          <div class="fld wide"><span>Causes close to your heart</span><div class="checks">${c.causes.map((x) => `<label><input type="checkbox" name="interests" value="${esc(x.title)}"><span>${esc(x.title)}</span></label>`).join('')}</div></div>
          <label class="fld wide"><span>Why would you like to be a Lion?</span><textarea name="why"></textarea></label>`
        : `<label class="fld"><span>Subject</span><input name="subject"></label>
          <label class="fld wide"><span>Message *</span><textarea name="message" required></textarea></label>`}
        <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      </div>
      <div class="form-foot"><button class="btn gold" type="submit">${m ? 'Send my application' : 'Send message'} ${icon('arrow')}</button><span class="form-status" role="status" aria-live="polite"></span></div>
      <div class="form-success" hidden>${heartSolid('big-heart')}<h3>${m ? 'Welcome to the pride!' : 'Thank you!'}</h3><p class="muted">${m ? 'Your application is on its way. A Lion will contact you soon.' : 'Your message is on its way. We\'ll get back to you soon.'}</p></div>
    </form>`;
  }

  function lumaSrc(v) {
    v = String(v || '').trim();
    if (!v) return '';
    const m = v.match(/src=["']([^"']+)["']/); // pasted full <iframe> snippet
    if (m) v = m[1];
    if (/^cal-[\w-]+$/.test(v)) return `https://luma.com/embed/calendar/${v}/events`;
    if (/^https:\/\/(lu\.ma|luma\.com)\//.test(v)) return v;
    return '';
  }

  /* ---------------- interactions ---------------- */
  function wireMedia(root = document) {
    // a photo that errors, or hasn't arrived ~6s after it comes into view, becomes a warm illustration
    const swap = (im) => { const m = im.closest('.media'); if (m) m.classList.add('ph'); im.remove(); };
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return; watch.unobserve(e.target);
      const im = e.target; setTimeout(() => { if (im.isConnected && !(im.complete && im.naturalWidth > 0)) swap(im); }, 6000);
    }), { rootMargin: '200px' });
    $$('.media img', root).forEach((im) => {
      if (im.complete) { if (!im.naturalWidth) swap(im); return; }
      im.classList.add('loading');
      im.addEventListener('load', () => im.classList.remove('loading'), { once: true });
      im.addEventListener('error', () => swap(im), { once: true });
      watch.observe(im);
    });
  }

  function wireHeader() {
    const h = $('.site-header'), top = $('.to-top');
    let last = 0;
    const on = () => {
      const y = window.scrollY;
      h.classList.toggle('scrolled', y > 30);
      h.classList.toggle('hide', y > 500 && y > last && !document.body.classList.contains('menu-open'));
      top.classList.toggle('show', y > 900);
      last = y;
    };
    on(); window.addEventListener('scroll', on, { passive: true });
    const btn = $('.menu-btn');
    btn.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('.nav a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.body.classList.remove('menu-open'); });
  }

  function wireReveal() {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal, .words, .hl').forEach((el) => io.observe(el));
  }

  function wireCounters() {
    const fmt = (v, dec, plain) => (plain ? String(Math.round(v)) : v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, dec = +el.dataset.dec || 0, plain = !!el.dataset.plain, suf = el.dataset.suffix || '';
      const from = plain ? Math.max(0, to - 60) : 0, t0 = performance.now(), dur = 2000;
      const step = (now) => { const k = easeOut(clamp((now - t0) / dur)); el.textContent = fmt(from + (to - from) * k, dec, plain) + suf; if (k < 1) requestAnimationFrame(step); };
      reduced ? (el.textContent = fmt(to, dec, plain) + suf) : requestAnimationFrame(step);
    }), { threshold: .5 });
    $$('[data-count]').forEach((el) => io.observe(el));
  }

  function wireFilters() {
    $$('.filters').forEach((bar) => {
      const items = $$('[data-cat]', bar.parentElement).filter((x) => !x.matches('.filters *'));
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        $$('button', bar).forEach((x) => x.classList.toggle('on', x === b));
        const f = b.dataset.filter;
        items.forEach((it) => { const show = f === '*' || it.dataset.cat === f; it.classList.toggle('hidden', !show); if (show) it.classList.add('in'); });
      });
    });
  }

  function overlay(html, cls) {
    const ov = document.createElement('div');
    ov.className = `overlay ${cls}`; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = html + `<button class="ov-btn ov-close" type="button" aria-label="Close">${icon('close')}</button>`;
    document.body.appendChild(ov);
    const prev = document.activeElement;
    const close = () => { ov.classList.remove('open'); document.removeEventListener('keydown', key); setTimeout(() => ov.remove(), 400); if (prev) prev.focus(); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.ov-close')) close(); });
    document.addEventListener('keydown', key);
    requestAnimationFrame(() => { ov.classList.add('open'); $('.ov-close', ov).focus(); });
    wireMedia(ov);
    return { ov, close };
  }

  function wireProjects(c) {
    document.addEventListener('click', (e) => {
      const card = e.target.closest('[data-project]'); if (!card) return;
      const p = c.projects[+card.dataset.project]; if (!p) return;
      overlay(`<article class="modal">${media(p.image, { ic: catIcon(p.category), label: p.title, alt: p.title })}<div class="body">
        <span class="chip gold">${esc(p.category)}</span> <span class="chip">${esc(p.year || '')}</span>
        <h2>${esc(p.title)}</h2>${paras(p.story || p.summary)}
        ${p.beneficiaries ? `<p><span class="chip coral">${heartSolid('ico')} ${esc(p.beneficiaries)}</span></p>` : ''}
        <p style="margin-top:24px"><a class="btn sm" href="/join.html">Help us do more ${icon('arrow')}</a></p></div></article>`, '');
    });
  }

  function wireLightbox(c) {
    document.addEventListener('click', (e) => {
      const m = e.target.closest('[data-memory]'); if (!m) return;
      const list = $$('[data-memory]').filter((x) => !x.classList.contains('hidden')).map((x) => +x.dataset.memory);
      let pos = list.indexOf(+m.dataset.memory);
      const html = (i) => { const g = c.gallery[i]; return `<figure>${media(g.image, { ic: 'star', label: g.year, alt: g.caption })}<figcaption>${esc(g.caption)} · ${esc(g.year)}</figcaption></figure>`; };
      const { ov } = overlay(`<div class="lightbox">${html(list[pos])}</div><button class="ov-btn ov-prev" type="button" aria-label="Previous">${icon('left')}</button><button class="ov-btn ov-next" type="button" aria-label="Next">${icon('right')}</button>`, 'lightbox');
      const go = (d) => { pos = (pos + d + list.length) % list.length; $('.lightbox', ov).innerHTML = html(list[pos]); wireMedia(ov); };
      $('.ov-prev', ov).addEventListener('click', () => go(-1));
      $('.ov-next', ov).addEventListener('click', () => go(1));
      ov.addEventListener('keydown', (e2) => { if (e2.key === 'ArrowLeft') go(-1); if (e2.key === 'ArrowRight') go(1); });
    });
  }

  function wireThread() {
    const th = $('.thread'); if (!th) return;
    const fill = $('.fill', th);
    const on = () => { const r = th.getBoundingClientRect(), vh = window.innerHeight; fill.style.height = `${clamp((vh * .6 - r.top) / r.height) * 100}%`; };
    on(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
  }

  // little hearts drift up from the call-to-action
  function wireHearts() {
    if (reduced) return;
    $$('.cta .hearts').forEach((box) => {
      let timer = null;
      const spawn = () => {
        const h = document.createElement('span'); h.className = 'heart-float';
        const s = 14 + Math.random() * 22; h.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-duration:${6 + Math.random() * 5}s`;
        h.innerHTML = heartSolid(); box.appendChild(h); setTimeout(() => h.remove(), 11000);
      };
      new IntersectionObserver(([e]) => { if (e.isIntersecting && !timer) { for (let i = 0; i < 4; i++) setTimeout(spawn, i * 300); timer = setInterval(spawn, 900); } else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; } }).observe(box);
    });
  }

  // a gentle parallax on the hero collage
  function wireParallax() {
    const col = $('.collage'); if (!col || reduced || window.matchMedia('(hover: none)').matches) return;
    window.addEventListener('mousemove', (e) => {
      const x = e.clientX / window.innerWidth - .5, y = e.clientY / window.innerHeight - .5;
      $$('.media, .badge-spin, .hand-note', col).forEach((el, i) => { const k = [10, 22, 16, 26, 8][i] || 12; el.style.transform = `translate(${x * k}px, ${y * k}px)${el.classList.contains('c-b') ? ' rotate(-4deg)' : el.classList.contains('hand-note') ? ' rotate(-8deg)' : ''}`; });
    });
  }

  function wirePageTransitions() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith('/admin') || (url.pathname === location.pathname && url.hash)) return;
      e.preventDefault(); document.body.classList.add('leaving'); setTimeout(() => { location.href = url.href; }, 380);
    });
    window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));
  }

  function wireForms() {
    $$('.js-form').forEach((f) => {
      const started = Date.now();
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const status = $('.form-status', f), btn = $('button[type=submit]', f);
        const data = { type: f.dataset.type, startedAt: started };
        new FormData(f).forEach((v, k) => { if (k === 'interests') (data.interests = data.interests || []).push(v); else data[k] = String(v).trim(); });
        if (!data.name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email || '') || (data.type === 'contact' && !data.message)) {
          status.textContent = 'Please add your name, a valid email' + (data.type === 'contact' ? ' and a message.' : '.');
          status.className = 'form-status error';
          f.classList.add('shake'); setTimeout(() => f.classList.remove('shake'), 500);
          return;
        }
        btn.disabled = true; btn.classList.add('loading'); status.textContent = 'Sending…'; status.className = 'form-status';
        try {
          const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          const out = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(out.error || 'Something went wrong.');
          const ok = $('.form-success', f); ok.hidden = false; status.textContent = '';
          if (!reduced) for (let i = 0; i < 18; i++) { const s = document.createElement('i'); s.className = 'spark'; const a = Math.random() * 6.28, d = 60 + Math.random() * 110; s.style.setProperty('--x', `${Math.cos(a) * d}px`); s.style.setProperty('--y', `${Math.sin(a) * d}px`); s.innerHTML = heartSolid(); ok.appendChild(s); setTimeout(() => s.remove(), 1200); }
          f.reset();
        } catch (err) {
          status.textContent = err.message || 'Could not send. Please try again.'; status.className = 'form-status error';
        } finally { btn.disabled = false; btn.classList.remove('loading'); }
      });
    });
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    const loader = page === 'home' ? runLoader() : (document.documentElement.classList.add('no-intro'), Promise.resolve());
    let content;
    try {
      const res = await fetch('/data/content.json', { cache: 'no-cache' });
      content = await res.json();
    } catch (err) {
      console.error(err);
      document.getElementById('main').innerHTML = '<section class="page-hero"><div class="container center"><h1 class="display">We will be right back</h1><p class="lead" style="margin:auto">The site content could not be loaded. Please refresh the page.</p></div></section>';
      await loader; document.body.classList.add('ready');
      return;
    }
    renderChrome(content);
    document.getElementById('main').innerHTML = (PAGES[page] || PAGES.notfound)(content);
    wireMedia(document); wireForms(); wireFilters(); wireProjects(content); wireLightbox(content);
    await loader;
    document.body.classList.add('ready');
    wireHeader(); wireReveal(); wireCounters(); wireThread(); wireHearts(); wireParallax(); wirePageTransitions();
    if (location.hash) setTimeout(() => { const t = document.querySelector(location.hash); if (t) t.scrollIntoView({ behavior: 'smooth' }); }, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
