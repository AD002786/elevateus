(function () {
  const D = window.EVU_DATA;
  const C = window.EVU_COMMENTS;
  const $ = (id) => document.getElementById(id);
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const SEASON = byId(D.seasons);
  const SERVICE = byId(D.services);
  const MARKET = byId(D.markets);
  const FLYER = byId(D.flyers);

  const state = {
    route: { type: 'overview', id: null },
    q: '',
    layout: localGet('evu-layout') || 'grid',
    counts: {},
    sequence: [],     // flyers in on-screen order, for prev/next in the viewer
    openId: null
  };

  // ---------- helpers ----------
  function localGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function localSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) n.append(c.nodeType ? c : String(c)); });
    return n;
  }
  const svg = (path, size) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', size || 14); s.setAttribute('height', size || 14); s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = path; return s;
  };
  const ICON_COMMENT = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>';
  const thumb = (f) => `assets/flyers/thumb/${f.id}.jpg`;
  const full = (f) => `assets/flyers/full/${f.id}.jpg`;

  function searchText(f) {
    return [f.title, f.points.join(' '),
      f.seasons.map((s) => SEASON[s].name).join(' '),
      f.services.map((s) => SERVICE[s].name).join(' '),
      f.markets.map((m) => MARKET[m].name).join(' '),
      f.team ? 'team founder justin swaine ceo bio' : ''].join(' ').toLowerCase();
  }
  D.flyers.forEach((f) => { f._text = searchText(f); });
  const matches = (f) => !state.q || state.q.split(/\s+/).every((w) => f._text.includes(w));

  function flyersFor(route) {
    switch (route.type) {
      case 'season': return D.flyers.filter((f) => f.seasons.includes(route.id));
      case 'service': return D.flyers.filter((f) => f.services.includes(route.id));
      case 'market': {
        const rank = (f) => Math.min(...f.services.map((s) => D.services.findIndex((x) => x.id === s)));
        return D.flyers.filter((f) => f.markets.includes(route.id)).sort((a, b) => rank(a) - rank(b));
      }
      case 'team': return D.flyers.filter((f) => f.team);
      default: return D.flyers.slice();
    }
  }

  // ---------- routing ----------
  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query] = raw.split('?');
    const [type, id] = path.split('/');
    const params = new URLSearchParams(query || '');
    let route = { type: 'overview', id: null };
    if (type === 'season' && SEASON[id]) route = { type, id };
    else if (type === 'service' && SERVICE[id]) route = { type, id };
    else if (type === 'market' && MARKET[id]) route = { type, id };
    else if (type === 'team' || type === 'all') route = { type, id: null };
    return { route, flyer: FLYER[params.get('flyer')] ? params.get('flyer') : null };
  }
  function routeHash(route, flyerId) {
    let h = '#/' + route.type + (route.id ? '/' + route.id : '');
    if (flyerId) h += '?flyer=' + flyerId;
    return h;
  }
  function go(route) { location.hash = routeHash(route, null); closeNav(); }

  window.addEventListener('hashchange', sync);
  function sync() {
    const { route, flyer } = parseHash();
    state.route = route;
    render();
    if (flyer) openViewer(flyer, false); else closeViewer(false);
  }

  // ---------- sidebar ----------
  function navItem(label, route, count, extra) {
    const current = state.route.type === route.type && (state.route.id || null) === (route.id || null);
    return el('button', { type: 'button', class: 'nav-item', 'aria-current': current ? 'page' : null, onclick: () => go(route) },
      el('span', { class: 'dot', 'aria-hidden': 'true' }), el('span', null, label), extra || null,
      el('span', { class: 'count' }, String(count)));
  }
  const countFor = (route) => flyersFor(route).filter(matches).length;

  function renderNav() {
    const nav = $('nav');
    nav.replaceChildren(
      el('div', { class: 'nav-group' },
        el('div', { class: 'nav-label' }, 'Library'),
        navItem('Overview', { type: 'overview' }, countFor({ type: 'overview' })),
        navItem('All flyers', { type: 'all' }, countFor({ type: 'all' }))),
      el('div', { class: 'nav-group' },
        el('div', { class: 'nav-label' }, 'By season'),
        D.seasons.map((s) => navItem(s.name, { type: 'season', id: s.id }, countFor({ type: 'season', id: s.id })))),
      el('div', { class: 'nav-group' },
        el('div', { class: 'nav-label' }, 'By service'),
        D.services.map((s) => navItem(s.name, { type: 'service', id: s.id }, countFor({ type: 'service', id: s.id })))),
      el('div', { class: 'nav-group' },
        el('div', { class: 'nav-label' }, 'By market'),
        D.markets.map((m) => navItem(m.name, { type: 'market', id: m.id }, countFor({ type: 'market', id: m.id })))),
      el('div', { class: 'nav-group' },
        el('div', { class: 'nav-label' }, 'Company'),
        navItem('Founder & team', { type: 'team' }, countFor({ type: 'team' })))
    );
    $('sidebar-foot').replaceChildren(
      el('span', { class: 'mode' + (C.shared ? ' shared' : '') }, el('i'), C.shared ? 'Shared comments on' : 'Comments: this browser only'),
      el('div', null, 'ElevateUs Contracting & Consulting'));
  }

  // ---------- cards ----------
  function tagChips(f) {
    const chips = [];
    f.markets.forEach((m) => chips.push(el('span', { class: 'chip red' }, MARKET[m].name)));
    f.seasons.forEach((s) => chips.push(el('span', { class: 'chip' }, SEASON[s].name)));
    if (f.team) chips.push(el('span', { class: 'chip gray' }, 'Team'));
    return chips;
  }
  function commentBadge(f) {
    const n = state.counts[f.id] || 0;
    return el('span', { class: 'cc', 'aria-label': n + (n === 1 ? ' comment' : ' comments') }, svg(ICON_COMMENT, 13), String(n));
  }
  function card(f) {
    return el('button', { type: 'button', class: 'card', 'aria-label': 'Open ' + f.title, onclick: () => openViewer(f.id, true) },
      el('div', { class: 'thumb' }, el('img', { src: thumb(f), alt: '', loading: 'lazy' })),
      el('div', { class: 'body' },
        el('div', { class: 'name' }, f.title),
        el('div', { class: 'foot' }, tagChips(f).slice(0, 3), commentBadge(f))));
  }
  function row(f) {
    return el('button', { type: 'button', class: 'row', 'aria-label': 'Open ' + f.title, onclick: () => openViewer(f.id, true) },
      el('img', { src: thumb(f), alt: '', loading: 'lazy' }),
      el('div', { class: 'info' },
        el('div', { class: 'name' }, f.title),
        el('div', { class: 'pts' }, f.points.join(' · ')),
        el('div', { class: 'tags' }, tagChips(f), f.services.map((s) => el('span', { class: 'chip gray' }, SERVICE[s].name)))),
      commentBadge(f));
  }
  function collection(list) {
    if (state.layout === 'list') return el('div', { class: 'list' }, list.map(row));
    return el('div', { class: 'grid' }, list.map(card));
  }

  // ---------- main ----------
  function header(crumb, title, meta) {
    $('crumbs').textContent = crumb;
    $('page-title').textContent = title;
    $('page-meta').textContent = meta || '';
    document.title = title + ' — ElevateUs Flyer Library';
  }
  function summary(html) {
    return el('div', { class: 'summary' }, el('span', { class: 'bar', 'aria-hidden': 'true' }), el('div', null, html));
  }
  function emptyState() {
    return el('div', { class: 'empty' },
      el('h3', null, 'No flyers match'),
      el('p', null, 'Try another word — gutters, cleaning, plumbing or mold.'),
      el('button', { type: 'button', class: 'btn-primary', onclick: () => { $('search').value = ''; setQuery(''); } }, 'Clear search'));
  }

  function render() {
    renderNav();
    const r = state.route;
    const content = $('content');
    const searching = Boolean(state.q);
    const seen = new Set();
    state.sequence = [];
    const track = (list) => { list.forEach((f) => { if (!seen.has(f.id)) { seen.add(f.id); state.sequence.push(f.id); } }); return list; };

    if (r.type === 'overview') {
      header('Library', 'Overview', searching ? `Results for “${state.q}”` : '');
      const total = D.flyers.filter((f) => !f.team).length;
      const totalComments = Object.values(state.counts).reduce((a, b) => a + b, 0);
      const nodes = [];
      if (!searching) {
        nodes.push(el('div', { class: 'stats' },
          el('div', { class: 'stat' }, el('b', null, String(total)), el('span', null, 'Service flyers')),
          el('div', { class: 'stat' }, el('b', null, String(D.services.length)), el('span', null, 'Service lines')),
          el('div', { class: 'stat' }, el('b', null, String(D.flyers.filter((f) => f.markets.includes('commercial')).length)), el('span', null, 'Commercial flyers')),
          el('div', { class: 'stat' }, el('b', null, String(totalComments)), el('span', null, 'Comments'))));
      }
      D.seasons.forEach((s) => {
        const list = track(flyersFor({ type: 'season', id: s.id }).filter(matches));
        if (!list.length) return;
        nodes.push(el('section', { class: 'section' },
          el('div', { class: 'section-head' }, el('h2', null, s.name), el('span', { class: 'sub' }, s.months),
            el('button', { type: 'button', class: 'link', onclick: () => go({ type: 'season', id: s.id }) }, `View ${s.name} →`)),
          collection(list)));
      });
      const team = track(flyersFor({ type: 'team' }).filter(matches));
      if (team.length) {
        nodes.push(el('section', { class: 'section' },
          el('div', { class: 'section-head' }, el('h2', null, 'Founder & Team'),
            el('button', { type: 'button', class: 'link', onclick: () => go({ type: 'team' }) }, 'View →')),
          collection(team)));
      }
      content.replaceChildren(...(nodes.length ? nodes : [emptyState()]));
      return;
    }

    const list = track(flyersFor(r).filter(matches));
    let crumb = 'Library', title = 'All flyers', meta = '', intro = null;
    if (r.type === 'season') {
      const s = SEASON[r.id]; crumb = 'By season'; title = s.name; meta = s.months;
      const svcs = [...new Set(list.flatMap((f) => f.points))];
      intro = summary([el('strong', null, `${list.length} flyer${list.length === 1 ? '' : 's'} this season. `), 'Services covered: ' + svcs.join(', ') + '.']);
    } else if (r.type === 'service') {
      const s = SERVICE[r.id]; crumb = 'By service'; title = s.name; meta = s.market;
      intro = summary([el('strong', null, s.name + ': '), s.summary]);
    } else if (r.type === 'market') {
      const m = MARKET[r.id]; crumb = 'By market'; title = m.name; meta = m.summary;
      const svcs = [...new Set(list.flatMap((f) => f.services))].map((id) => SERVICE[id].name);
      intro = summary([el('strong', null, 'Service lines: '), svcs.join(' · ')]);
    } else if (r.type === 'team') {
      crumb = 'Company'; title = 'Founder & Team';
      intro = summary([el('strong', null, 'Justin Swaine, Founder & CEO. '), 'Delivering commercial and residential services across Florida.']);
    }
    header(crumb, title, searching ? `${list.length} match “${state.q}”` : meta);
    content.replaceChildren(...[searching ? null : intro, list.length ? collection(list) : emptyState()].filter(Boolean));
  }

  // ---------- search, layout, mobile nav ----------
  let qTimer;
  function setQuery(v) { state.q = v.trim().toLowerCase(); render(); }
  $('search').addEventListener('input', (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => setQuery(e.target.value), 120); });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !$('viewer').classList.contains('open')) { e.preventDefault(); $('search').focus(); }
  });

  function setLayout(l) {
    state.layout = l; localSet('evu-layout', l);
    $('view-grid').setAttribute('aria-pressed', String(l === 'grid'));
    $('view-list').setAttribute('aria-pressed', String(l === 'list'));
    render();
  }
  $('view-grid').addEventListener('click', () => setLayout('grid'));
  $('view-list').addEventListener('click', () => setLayout('list'));

  function closeNav() { $('app').classList.remove('nav-open'); $('menu-btn').setAttribute('aria-expanded', 'false'); }
  $('menu-btn').addEventListener('click', () => {
    const open = !$('app').classList.contains('nav-open');
    $('app').classList.toggle('nav-open', open); $('menu-btn').setAttribute('aria-expanded', String(open));
  });
  $('scrim').addEventListener('click', closeNav);

  // ---------- viewer ----------
  let lastFocus = null;
  function openViewer(id, push) {
    const f = FLYER[id]; if (!f) return;
    if (push) { history.pushState(null, '', routeHash(state.route, id)); }
    if (!$('viewer').classList.contains('open')) lastFocus = document.activeElement;
    state.openId = id;
    const seq = state.sequence.includes(id) ? state.sequence : [id];
    const i = seq.indexOf(id);
    $('v-img').src = full(f);
    $('v-img').alt = f.title + ' flyer';
    $('v-title').textContent = f.title;
    $('v-tags').replaceChildren(...tagChips(f), ...f.services.map((s) => el('span', { class: 'chip gray' }, SERVICE[s].name)));
    $('v-points').replaceChildren(...f.points.map((p) => el('li', null, p)));
    $('v-open').href = full(f);
    $('v-download').href = full(f);
    $('v-download').setAttribute('download', 'elevateus-' + f.id + '.jpg');
    $('v-pos').textContent = seq.length > 1 ? `${i + 1} of ${seq.length}` : '';
    $('v-prev').hidden = seq.length < 2; $('v-next').hidden = seq.length < 2;
    $('viewer').classList.add('open');
    document.body.style.overflow = 'hidden';
    $('c-status').textContent = ''; $('c-status').className = 'status';
    loadComments(id);
    $('v-close').focus();
  }
  function closeViewer(push) {
    if (!$('viewer').classList.contains('open')) return;
    $('viewer').classList.remove('open');
    document.body.style.overflow = '';
    state.openId = null;
    if (push) history.pushState(null, '', routeHash(state.route, null));
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function step(d) {
    const seq = state.sequence; if (seq.length < 2) return;
    const i = seq.indexOf(state.openId);
    const next = seq[(i + d + seq.length) % seq.length];
    history.replaceState(null, '', routeHash(state.route, next));
    openViewer(next, false);
  }
  $('v-close').addEventListener('click', () => closeViewer(true));
  $('v-prev').addEventListener('click', () => step(-1));
  $('v-next').addEventListener('click', () => step(1));
  $('viewer').addEventListener('click', (e) => { if (e.target.classList.contains('viewer-stage')) closeViewer(true); });
  $('v-copy').addEventListener('click', async () => {
    const link = location.href.split('#')[0] + routeHash(state.route, state.openId);
    try { await navigator.clipboard.writeText(link); $('v-copy').textContent = 'Link copied'; }
    catch (e) { $('v-copy').textContent = 'Copy failed'; }
    setTimeout(() => { $('v-copy').textContent = 'Copy link'; }, 1600);
  });
  document.addEventListener('keydown', (e) => {
    if (!$('viewer').classList.contains('open')) return;
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (e.key === 'Escape') closeViewer(true);
    else if (!typing && e.key === 'ArrowLeft') step(-1);
    else if (!typing && e.key === 'ArrowRight') step(1);
    else if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [...$('viewer').querySelectorAll('button:not([hidden]), a[href], input, textarea')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  // ---------- comments ----------
  const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  function renderComments(rows) {
    $('c-heading').textContent = `Comments (${rows.length})`;
    $('c-list').replaceChildren(...(rows.length
      ? rows.map((c) => el('div', { class: 'comment' },
          el('div', { class: 'who' }, el('b', null, c.author), el('time', { datetime: c.created_at }, fmt.format(new Date(c.created_at)))),
          el('p', null, c.body)))
      : [el('p', { class: 'no-comments' }, 'No comments yet — be the first.')]));
  }
  async function loadComments(id) {
    $('c-notice').hidden = C.shared;
    $('c-heading').textContent = 'Comments';
    $('c-list').replaceChildren(el('p', { class: 'no-comments' }, 'Loading…'));
    try {
      const rows = await C.list(id);
      if (state.openId === id) renderComments(rows);
    } catch (e) {
      if (state.openId === id) $('c-list').replaceChildren(el('p', { class: 'no-comments' }, 'Comments could not load. Check your connection and try again.'));
    }
  }
  $('c-name').value = localGet('evu-name') || '';
  $('c-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = state.openId; if (!id) return;
    const name = $('c-name').value, body = $('c-body').value;
    $('c-submit').disabled = true; $('c-status').className = 'status'; $('c-status').textContent = 'Saving…';
    try {
      await C.add(id, name, body);
      localSet('evu-name', name.trim());
      $('c-body').value = '';
      $('c-status').textContent = 'Comment saved.';
      state.counts[id] = (state.counts[id] || 0) + 1;
      renderComments(await C.list(id));
      render();
    } catch (err) {
      $('c-status').className = 'status err'; $('c-status').textContent = err.message || 'Could not save.';
    } finally { $('c-submit').disabled = false; }
  });

  // ---------- boot ----------
  setLayout(state.layout);
  sync();
  C.counts().then((c) => { state.counts = c; render(); }).catch(() => { /* counts are optional */ });
})();
