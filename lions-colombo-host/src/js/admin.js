/* Lions Club of Colombo Host — admin CMS
 * Edits /data/content.json through /api/manage/* (Azure Functions → GitHub commit). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
  const set = (obj, path, val) => { const ks = path.split('.'); const last = ks.pop(); const t = ks.reduce((o, k) => (o[k] ??= {}), obj); t[last] = val; };

  const ICONS = ['eye', 'water', 'heart', 'hands', 'globe', 'star', 'users', 'child', 'medical', 'spark', 'flag', 'cane', 'calendar'];
  const F = {
    text: (key, label, help) => ({ key, label, type: 'text', help }),
    area: (key, label, help) => ({ key, label, type: 'textarea', help }),
    num: (key, label, help) => ({ key, label, type: 'number', help }),
    img: (key, label, help) => ({ key, label, type: 'image', help }),
    url: (key, label, help) => ({ key, label, type: 'url', help }),
    icon: (key = 'icon', label = 'Icon') => ({ key, label, type: 'select', options: ICONS }),
    sel: (key, label, options) => ({ key, label, type: 'select', options }),
    bool: (key, label, help) => ({ key, label, type: 'checkbox', help }),
  };

  const SECTIONS = [
    { group: 'General' },
    { path: 'site', label: 'Club details & contact', icon: '🏛️', type: 'object', fields: [
      F.text('name', 'Club name'), F.text('tagline', 'Tagline'), F.text('motto', 'Motto'),
      F.num('foundedYear', 'Founded year', 'Used for the "years of service" counter.'), F.text('foundedDate', 'Founding date (display)'),
      F.text('district', 'District'), F.text('meeting', 'Meeting details'), F.text('email', 'Public email'), F.text('phone', 'Public phone'),
      F.text('address', 'Address / area'), F.text('mapQuery', 'Map location', 'Any place name or address Google Maps understands.'),
      F.text('lumaCalendar', 'Luma calendar', 'Paste your Luma calendar ID (cal-…), its embed URL, or the whole <iframe> embed code. Leave empty to hide.'),
      F.url('socials.facebook', 'Facebook URL'), F.url('socials.instagram', 'Instagram URL'), F.url('socials.youtube', 'YouTube URL'),
      F.url('socials.linkedin', 'LinkedIn URL'), F.url('socials.x', 'X (Twitter) URL'), F.url('socials.whatsapp', 'WhatsApp link (https://wa.me/…)'),
    ] },
    { path: 'stats', label: 'Impact numbers', icon: '🔢', type: 'list', title: 'label', sub: (x) => `${x.value}${x.suffix || ''}`, blank: { value: 0, suffix: '+', label: 'New number', icon: 'star' }, fields: [
      F.num('value', 'Number'), F.text('suffix', 'Suffix (+, M, st…)'), F.text('label', 'Label'), F.icon(),
      F.num('decimals', 'Decimal places'), F.bool('plain', 'Show without thousands separator (e.g. a year)'),
    ] },
    { group: 'Pages' },
    { path: 'home', label: 'Home page', icon: '🏠', type: 'object', fields: [
      F.text('heroEyebrow', 'Hero small heading'), F.text('heroTitle', 'Hero title'), F.text('heroHighlight', 'Hero title (highlighted words)'), F.text('heroNote', 'Hand-written note beside the photos'),
      F.area('heroText', 'Hero text'), F.img('heroImage', 'Hero photo (large)'), F.img('heroImage2', 'Hero photo (small, top)'), F.img('heroImage3', 'Hero photo (small, bottom)'),
      F.text('legacyTitle', 'Legacy title'), F.area('legacyText', 'Legacy text', 'Leave an empty line between paragraphs.'), F.img('legacyImage', 'Legacy photo'),
      F.area('quote', 'Quote'), F.text('quoteAuthor', 'Quote author'), F.text('ctaTitle', 'Call-to-action title'), F.area('ctaText', 'Call-to-action text'),
    ] },
    { path: 'pages', label: 'Page banner photos', icon: '🌅', type: 'object', fields: [
      F.img('about', 'Our Story banner'), F.img('services', 'Services banner'), F.img('impact', 'Mission & Impact banner'),
      F.img('leadership', 'Leadership banner'), F.img('gallery', 'Memory Wall banner'), F.img('join', 'Become a Lion banner'), F.img('contact', 'Contact banner'),
    ] },
    { path: 'about', label: 'Our story', icon: '📜', type: 'object', fields: [
      F.area('intro', 'Intro'), F.area('story', 'Story', 'Leave an empty line between paragraphs.'), F.img('image', 'Photo'),
      F.area('emblemText', 'Emblem text'), F.area('colorsText', 'Colours text'),
    ] },
    { path: 'timeline', label: 'Timeline', icon: '⏳', type: 'list', title: 'title', sub: (x) => x.year, blank: { year: '', title: 'New milestone', text: '', image: '', featured: false }, fields: [
      F.text('year', 'Year'), F.text('title', 'Title'), F.area('text', 'Text'), F.img('image', 'Photo (optional)'), F.bool('featured', 'Show on home page as a "Proud first"'),
    ] },
    { path: 'mission', label: 'Mission & vision', icon: '🎯', type: 'object', fields: [
      F.area('mission', 'Mission'), F.area('vision', 'Vision'), F.text('motto', 'Motto'), F.area('promise', 'Promise line'),
    ] },
    { path: 'mission.pillars', label: 'Pillars of impact', icon: '🏛', type: 'list', title: 'title', blank: { title: 'New pillar', text: '', icon: 'star' }, fields: [F.text('title', 'Title'), F.area('text', 'Text'), F.icon()] },
    { path: 'join', label: 'Membership page', icon: '🦁', type: 'object', fields: [F.text('title', 'Title'), F.area('intro', 'Intro')] },
    { path: 'join.benefits', label: 'Membership benefits', icon: '✨', type: 'list', title: 'title', blank: { title: 'New benefit', text: '', icon: 'star' }, fields: [F.text('title', 'Title'), F.area('text', 'Text'), F.icon()] },
    { path: 'join.steps', label: 'Membership steps', icon: '🪜', type: 'list', title: 'title', blank: { title: 'New step', text: '' }, fields: [F.text('title', 'Title'), F.area('text', 'Text')] },
    { group: 'Service' },
    { path: 'projects', label: 'Projects & spotlights', icon: '💛', type: 'list', title: 'title', sub: (x) => `${x.category} · ${x.status}${x.featured ? ' · ★ home' : ''}`, thumb: 'image', blank: { title: 'New project', category: 'Vision', year: '', status: 'Ongoing', summary: '', story: '', image: '', beneficiaries: '', featured: false }, fields: [
      F.text('title', 'Title'), F.text('category', 'Category', 'Projects are filtered by category on the Services page.'), F.text('year', 'Year / period'),
      F.sel('status', 'Status', ['Ongoing', 'Completed', 'Upcoming']), F.area('summary', 'Short summary'), F.area('story', 'Full story', 'Shown in the pop-up. Empty line = new paragraph.'),
      F.img('image', 'Cover photo'), F.text('beneficiaries', 'Who benefited'), F.bool('featured', 'Spotlight on the home page (max 3 shown)'),
    ] },
    { path: 'causes', label: 'Areas of service', icon: '🤝', type: 'list', title: 'title', blank: { title: 'New area', text: '', icon: 'star' }, fields: [F.text('title', 'Title'), F.area('text', 'Text'), F.icon()] },
    { path: 'upcoming', label: 'Upcoming projects', icon: '📅', type: 'list', title: 'title', sub: (x) => x.date, blank: { title: 'New event', date: '', location: '', text: '', link: '' }, fields: [
      F.text('title', 'Title'), F.text('date', 'Date'), F.text('location', 'Location'), F.area('text', 'Description'), F.url('link', 'Registration link (e.g. Luma event)'),
    ] },
    { group: 'People & memories' },
    { path: 'leaders', label: 'Leadership (EXCO)', icon: '👑', type: 'list', title: 'name', sub: (x) => x.role, thumb: 'photo', blank: { name: 'Lion ', role: '', since: '', bio: '', photo: '' }, fields: [
      F.text('name', 'Name'), F.text('role', 'Designation in the club'), F.text('since', 'Lion since (year)', 'Displayed as "A proud Lion since …"'), F.area('bio', 'Short bio'), F.img('photo', 'Portrait photo', 'Square photos look best.'),
    ], note: 'The first person is shown as the featured leader (usually the President).' },
    { path: 'gallery', label: 'Memory wall', icon: '🖼️', type: 'list', title: 'caption', sub: (x) => `${x.year} · ${x.era}`, thumb: 'image', blank: { image: '', caption: '', year: '', era: '' }, fields: [
      F.img('image', 'Photo'), F.text('caption', 'Caption'), F.text('year', 'Year'), F.text('era', 'Era / filter (e.g. 1960s)'),
    ] },
    { path: 'family', label: 'Lions family', icon: '👨‍👩‍👧', type: 'list', title: 'title', blank: { title: 'New', text: '', icon: 'heart' }, fields: [F.text('title', 'Title'), F.area('text', 'Text'), F.icon()] },
  ];

  const state = { content: null, saved: null, sha: null, user: null, mode: null, current: 'site', open: new Set(), previews: {} };
  const dirty = () => JSON.stringify(state.content) !== JSON.stringify(state.saved);

  function toast(msg, kind = 'ok', ms = 4200) {
    const t = document.createElement('div');
    t.className = `toast ${kind}`; t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 400);
  }
  async function api(path, opts = {}) {
    const res = await fetch(`/api/manage/${path}`, { ...opts, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.error || `Request failed (${res.status})`); e.status = res.status; throw e; }
    return data;
  }

  /* ---------- auth ---------- */
  async function start() {
    let principal = null;
    try { principal = (await (await fetch('/.auth/me')).json()).clientPrincipal; } catch { /* ignore */ }
    if (!principal) return screen('Sign in to manage the website', 'Use the Microsoft account registered with the club.', `<a class="btn gold" href="/.auth/login/aad?post_login_redirect_uri=/admin/">Sign in with Microsoft</a>`);
    let me;
    try { me = await api('me'); } catch (e) { return screen('Admin service unavailable', e.message, '<a class="btn" href="/">Back to website</a>'); }
    if (!me.authorized) {
      return screen('Not authorised', `${esc(me.email || principal.userDetails)} is not on the admin list. Ask an existing admin to add your email.`,
        `<a class="btn" href="/.auth/logout?post_logout_redirect_uri=/admin/">Sign in with another account</a><a class="btn ghost" href="/">Back to website</a>`);
    }
    state.user = me.email; state.mode = me.mode;
    await load();
  }
  function screen(title, text, actions) {
    $('#app').innerHTML = `<div class="gate"><div class="gate-card"><img src="/favicon.svg" alt=""><h1>${esc(title)}</h1><p>${text}</p><div class="gate-actions">${actions}</div></div></div>`;
  }
  async function load() {
    const { content, sha } = await api('content');
    state.content = content; state.saved = clone(content); state.sha = sha;
    render();
  }

  /* ---------- layout ---------- */
  function render() {
    $('#app').innerHTML = `
      <header class="top">
        <button class="menu-btn" aria-label="Sections">☰</button>
        <a class="logo" href="/" target="_blank"><img src="/favicon.svg" alt=""><span>Colombo Host <b>Admin</b></span></a>
        <span class="mode ${state.mode}">${state.mode === 'github' ? 'Live · GitHub' : 'Local mode'}</span>
        <div class="top-actions">
          <span class="who">${esc(state.user)}</span>
          <button class="btn ghost sm" data-act="export" title="Download a backup of all content">⬇ Backup</button>
          <label class="btn ghost sm" title="Restore content from a backup file">⬆ Restore<input type="file" accept="application/json" data-act="import" hidden></label>
          <a class="btn ghost sm" href="/" target="_blank">View site ↗</a>
          <button class="btn gold sm publish" data-act="publish" disabled>Publish changes</button>
          <a class="btn ghost sm" href="/.auth/logout?post_logout_redirect_uri=/">Sign out</a>
        </div>
      </header>
      <div class="layout">
        <aside class="side">${SECTIONS.map((s) => s.group ? `<p class="side-group">${s.group}</p>` : `<button class="side-link" data-path="${s.path}"><span>${s.icon}</span>${esc(s.label)}<i class="count"></i></button>`).join('')}
          <div class="side-help"><b>How publishing works</b><p>Edits stay in this browser until you click <em>Publish changes</em>. The site updates about 1–2 minutes after publishing.</p></div>
        </aside>
        <main class="editor" id="editor"></main>
      </div>`;
    $('.menu-btn').onclick = () => document.body.classList.toggle('side-open');
    $$('.side-link').forEach((b) => b.addEventListener('click', () => { state.current = b.dataset.path; document.body.classList.remove('side-open'); renderEditor(); }));
    $('[data-act=publish]').onclick = publish;
    $('[data-act=export]').onclick = exportJson;
    $('[data-act=import]').onchange = importJson;
    renderEditor();
  }
  function refreshChrome() {
    $$('.side-link').forEach((b) => {
      b.classList.toggle('active', b.dataset.path === state.current);
      const v = get(state.content, b.dataset.path);
      $('.count', b).textContent = Array.isArray(v) ? v.length : '';
    });
    const d = dirty();
    const pub = $('[data-act=publish]');
    pub.disabled = !d; pub.textContent = d ? 'Publish changes •' : 'All changes published';
  }

  /* ---------- editors ---------- */
  function fieldHtml(f, value, id) {
    const help = f.help ? `<small>${esc(f.help)}</small>` : '';
    const v = value ?? '';
    switch (f.type) {
      case 'textarea': return `<label class="fld wide"><span>${esc(f.label)}</span><textarea data-k="${f.key}" rows="${String(v).length > 300 ? 8 : 4}">${esc(v)}</textarea>${help}</label>`;
      case 'number': return `<label class="fld"><span>${esc(f.label)}</span><input type="number" step="any" data-k="${f.key}" value="${esc(v)}">${help}</label>`;
      case 'checkbox': return `<label class="fld chk wide"><input type="checkbox" data-k="${f.key}" ${v ? 'checked' : ''}><span>${esc(f.label)}</span>${help}</label>`;
      case 'select': return `<label class="fld"><span>${esc(f.label)}</span><select data-k="${f.key}">${(f.options.includes(v) || !v ? f.options : [v, ...f.options]).map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${help}</label>`;
      case 'image': {
        const src = state.previews[v] || v;
        return `<div class="fld wide img-fld" data-img="${f.key}"><span>${esc(f.label)}</span>
          <div class="img-row">
            <div class="img-prev">${src ? `<img src="${esc(src)}" alt="">` : '<em>No image</em>'}</div>
            <div class="img-ctl">
              <label class="btn gold sm">${v ? 'Replace photo' : 'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden></label>
              ${v ? '<button type="button" class="btn ghost sm" data-clear>Remove</button>' : ''}
              <input type="text" data-k="${f.key}" value="${esc(v)}" placeholder="/images/uploads/… or https://…">
              ${help}
            </div>
          </div></div>`;
      }
      default: return `<label class="fld"><span>${esc(f.label)}</span><input type="${f.type === 'url' ? 'url' : 'text'}" data-k="${f.key}" value="${esc(v)}">${help}</label>`;
    }
  }
  function bindFields(container, target, onChange) {
    $$('[data-k]', container).forEach((el) => {
      const ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, () => {
        let v = el.type === 'checkbox' ? el.checked : el.value;
        if (el.type === 'number') v = el.value === '' ? '' : Number(el.value);
        set(target, el.dataset.k, v);
        onChange && onChange(el);
        refreshChrome();
      });
    });
    $$('[data-img]', container).forEach((box) => {
      const key = box.dataset.img;
      $('input[type=file]', box).addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        const ctl = $('.img-ctl', box); ctl.classList.add('busy');
        try {
          const dataUrl = await shrink(file);
          const { url } = await api('upload', { method: 'POST', body: JSON.stringify({ name: file.name, dataUrl }) });
          state.previews[url] = dataUrl;
          set(target, key, url);
          toast('Photo uploaded. Click “Publish changes” to make it live.');
          renderEditor();
        } catch (err) { toast(err.message, 'err'); ctl.classList.remove('busy'); }
      });
      const clr = $('[data-clear]', box);
      if (clr) clr.onclick = () => { set(target, key, ''); renderEditor(); };
    });
  }
  /** Resize large photos in the browser before upload (keeps the repo and site fast). */
  function shrink(file, max = 1800, quality = 0.85) {
    return new Promise((resolve, reject) => {
      if (file.size > 25 * 1024 * 1024) return reject(new Error('That file is too large (max 25 MB).'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the file.'));
      reader.onload = () => {
        if (file.type === 'image/gif') return resolve(reader.result);
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(im, 0, 0, c.width, c.height);
          resolve(file.type === 'image/png' && file.size < 400000 ? reader.result : c.toDataURL('image/jpeg', quality));
        };
        im.onerror = () => reject(new Error('That file is not a valid image.'));
        im.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderEditor() {
    const s = SECTIONS.find((x) => x.path === state.current) || SECTIONS[1];
    const ed = $('#editor');
    if (s.type === 'object') {
      const obj = get(state.content, s.path) || {};
      ed.innerHTML = `<div class="ed-head"><h1>${s.icon} ${esc(s.label)}</h1></div>
        <div class="card"><div class="grid">${s.fields.map((f) => fieldHtml(f, get(obj, f.key))).join('')}</div></div>`;
      if (!get(state.content, s.path)) set(state.content, s.path, obj);
      bindFields(ed, get(state.content, s.path));
    } else {
      let list = get(state.content, s.path);
      if (!Array.isArray(list)) { list = []; set(state.content, s.path, list); }
      ed.innerHTML = `<div class="ed-head"><h1>${s.icon} ${esc(s.label)}</h1><button class="btn gold" data-add>+ Add new</button></div>
        ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
        <div class="items">${list.map((item, i) => itemHtml(s, item, i, list.length)).join('') || '<p class="empty">Nothing here yet. Click “Add new”.</p>'}</div>`;
      $('[data-add]', ed).onclick = () => {
        list.push(clone(s.blank)); state.open.add(`${s.path}:${list.length - 1}`); renderEditor();
        const last = $$('.item', ed).pop(); last && last.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      $$('.item', ed).forEach((el) => {
        const i = +el.dataset.i, key = `${s.path}:${i}`;
        $('.item-head', el).addEventListener('click', (e) => {
          if (e.target.closest('[data-op]')) return;
          state.open.has(key) ? state.open.delete(key) : state.open.add(key); renderEditor();
        });
        $$('[data-op]', el).forEach((b) => b.addEventListener('click', () => {
          const op = b.dataset.op;
          if (op === 'up' && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
          if (op === 'down' && i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
          if (op === 'dup') list.splice(i + 1, 0, clone(list[i]));
          if (op === 'del') { if (!confirm(`Delete “${list[i][s.title] || 'this item'}”? You can still undo by not publishing.`)) return; list.splice(i, 1); }
          state.open.clear(); renderEditor();
        }));
        if (state.open.has(key)) bindFields($('.item-body', el), list[i], (input) => {
          if (input.dataset.k === s.title || (s.sub && ['role', 'year', 'era', 'category', 'status', 'date', 'value', 'suffix', 'featured'].includes(input.dataset.k))) {
            $('.item-title', el).textContent = list[i][s.title] || '(untitled)';
            if (s.sub) $('.item-sub', el).textContent = s.sub(list[i]);
          }
        });
      });
    }
    refreshChrome();
  }
  function itemHtml(s, item, i, n) {
    const open = state.open.has(`${s.path}:${i}`);
    const thumbSrc = s.thumb ? (state.previews[item[s.thumb]] || item[s.thumb] || (s.thumb === 'photo' ? '/images/placeholders/avatar.svg' : '')) : '';
    return `<div class="item ${open ? 'open' : ''}" data-i="${i}">
      <div class="item-head">
        ${s.thumb ? `<div class="thumb">${thumbSrc ? `<img src="${esc(thumbSrc)}" alt="">` : ''}</div>` : `<div class="num">${i + 1}</div>`}
        <div class="item-txt"><b class="item-title">${esc(item[s.title] || '(untitled)')}</b>${s.sub ? `<small class="item-sub">${esc(s.sub(item))}</small>` : ''}</div>
        <div class="item-ops">
          <button data-op="up" title="Move up" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button data-op="down" title="Move down" ${i === n - 1 ? 'disabled' : ''}>↓</button>
          <button data-op="dup" class="txt" title="Duplicate">Copy</button>
          <button data-op="del" class="del" title="Delete">🗑</button>
          <span class="chev">${open ? '▾' : '▸'}</span>
        </div>
      </div>
      ${open ? `<div class="item-body"><div class="grid">${s.fields.map((f) => fieldHtml(f, item[f.key])).join('')}</div></div>` : ''}
    </div>`;
  }

  /* ---------- publish / backup ---------- */
  async function publish() {
    const btn = $('[data-act=publish]');
    btn.disabled = true; btn.textContent = 'Publishing…';
    try {
      const out = await api('content', { method: 'PUT', body: JSON.stringify({ content: state.content, sha: state.sha }) });
      state.sha = out.sha; state.saved = clone(state.content);
      toast(state.mode === 'github' ? '✅ Published! The live site will update in about 1–2 minutes.' : '✅ Saved to the local files.', 'ok', 6000);
    } catch (err) {
      toast(err.message, 'err', 8000);
    }
    refreshChrome();
  }
  function exportJson() {
    const blob = new Blob([JSON.stringify(state.content, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `colombo-host-content-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importJson(e) {
    const file = e.target.files[0]; if (!file) return;
    file.text().then((t) => {
      const data = JSON.parse(t);
      if (!data.site || !data.home) throw new Error('This does not look like a website backup file.');
      if (!confirm('Replace all current content with this backup? (Nothing goes live until you publish.)')) return;
      state.content = data; renderEditor(); toast('Backup loaded. Review it, then publish.');
    }).catch((err) => toast(err.message, 'err'));
    e.target.value = '';
  }
  window.addEventListener('beforeunload', (e) => { if (state.content && dirty()) { e.preventDefault(); e.returnValue = ''; } });

  start();
})();
