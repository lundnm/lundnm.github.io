// Live previews: each app runs for real inside a 600×600 lens, composited as
// light over a world backdrop, like the Glasses Studio twin. The apps are on
// this same origin, so arrow keys and the on-screen pad drive them the way the
// glasses do: focus moves to the nearest control in that direction (spatial
// navigation), Select presses it, and Back walks the app's history.
{
  const FOCUSABLE = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';
  const KEY = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'back'};
  const CODE = {ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13};
  const DIRKEY = {up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', select: 'Enter'};

  // ---- spatial navigation (an approximation of Chromium's, as in the studio twin)
  const isCand = (el, w) => {
    if (!el || el.disabled || el.closest('[inert]')) return false;
    const ti = el.getAttribute('tabindex');
    if (ti !== null && Number(ti) < 0) return false;
    const cs = w.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility !== 'visible') return false;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1 && el.getClientRects().length > 0;
  };
  const cut = (a, b) => {
    const r = {left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom)};
    return r.right - r.left >= 1 && r.bottom - r.top >= 1 ? r : null;
  };
  const shown = (el, w) => {
    const r = el.getBoundingClientRect();
    let box = {left: r.left, top: r.top, right: r.right, bottom: r.bottom};
    for (let a = el.parentElement; a && a !== el.ownerDocument.documentElement; a = a.parentElement) {
      const cs = w.getComputedStyle(a);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) { box = cut(box, a.getBoundingClientRect()); if (!box) return null; }
    }
    return cut(box, {left: 0, top: 0, right: w.innerWidth, bottom: w.innerHeight});
  };
  const edge = (w, d) => {
    const W = w.innerWidth, H = w.innerHeight;
    return {down: {left: 0, right: W, top: -1, bottom: 0}, up: {left: 0, right: W, top: H, bottom: H + 1},
      right: {left: -1, right: 0, top: 0, bottom: H}, left: {left: W, right: W + 1, top: 0, bottom: H}}[d];
  };
  const ahead = (o, c, d, strict) => {
    if (strict) return d === 'down' ? c.top >= o.bottom - 1 : d === 'up' ? c.bottom <= o.top + 1 : d === 'right' ? c.left >= o.right - 1 : c.right <= o.left + 1;
    const ox = (o.left + o.right) / 2, oy = (o.top + o.bottom) / 2, cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2;
    return d === 'down' ? cy > oy + 1 && c.bottom > o.bottom : d === 'up' ? cy < oy - 1 && c.top < o.top : d === 'right' ? cx > ox + 1 && c.right > o.right : cx < ox - 1 && c.left < o.left;
  };
  const score = (o, c, d) => {
    const v = d === 'up' || d === 'down';
    const nav = Math.max(0, d === 'down' ? c.top - o.bottom : d === 'up' ? o.top - c.bottom : d === 'right' ? c.left - o.right : o.left - c.right);
    const [oa, ob, ca, cb] = v ? [o.left, o.right, c.left, c.right] : [o.top, o.bottom, c.top, c.bottom];
    const lap = Math.max(0, Math.min(ob, cb) - Math.max(oa, ca));
    const orth = lap > 0 ? 0 : Math.max(ca - ob, oa - cb);
    return Math.hypot(nav, orth) + nav + orth * 2 - Math.sqrt(lap);
  };
  const scroller = (start, d, w) => {
    const v = d === 'up' || d === 'down';
    const can = (el) => {
      const ov = w.getComputedStyle(el)[v ? 'overflowY' : 'overflowX'];
      if (el !== el.ownerDocument.scrollingElement && !/(auto|scroll)/.test(ov)) return false;
      if (v) return el.scrollHeight > el.clientHeight + 1 && (d === 'down' ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0);
      return el.scrollWidth > el.clientWidth + 1 && (d === 'right' ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : el.scrollLeft > 0);
    };
    for (let a = start.parentElement; a && a !== start.ownerDocument.documentElement; a = a.parentElement) if (can(a)) return a;
    return null;
  };
  const navigate = (doc, w, d) => {
    const act = doc.activeElement;
    const cur = act && act !== doc.body && act !== doc.documentElement && isCand(act, w) ? act : null;
    const o = cur ? cur.getBoundingClientRect() : edge(w, d);
    const seen = [];
    for (const el of doc.querySelectorAll(FOCUSABLE)) {
      if (el === cur || (cur && el.contains(cur)) || !isCand(el, w)) continue;
      const r = shown(el, w); if (r) seen.push([el, r]);
    }
    for (const strict of [true, false]) {
      let best = null, bs = Infinity;
      for (const [el, r] of seen) { if (!ahead(o, r, d, strict)) continue; const s = score(o, r, d); if (s < bs) { best = el; bs = s; } }
      if (best) { best.focus({preventScroll: true, focusVisible: true}); return; }
    }
    const sc = scroller(cur || doc.body, d, w);
    if (sc) sc.scrollBy({left: d === 'left' ? -40 : d === 'right' ? 40 : 0, top: d === 'up' ? -40 : d === 'down' ? 40 : 0});
  };
  const isField = (el) => {
    if (!el || !el.tagName) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === 'TEXTAREA') return !el.disabled && !el.readOnly;
    return el.tagName === 'INPUT' && !el.disabled && !el.readOnly && /^(text|search|email|url|tel|number)$/i.test(el.type || 'text');
  };

  // What each app does while nobody is touching it: [first press after ms, ms between, presses, loop from]
  const S = 'select', L = 'left', R = 'right', U = 'up', D = 'down', _ = null;
  const DEMOS = {
    'Calculator': [1900, 520, [S, R, S, _, L, L, L, S, _, R, R, S, U, S, _, L, L, U, S, _, _, _, _, _, _, R, S, _, D, D, D], 0],
    'Drink Counter': [6500, 1300, [S, _, S, _, R, _, D, _, L, _, U, _], 4],
    'Pixel Gallery': [2600, 3600, [R], 0],
    'Laser Shooter': [2500, 420, [S, _, _, _, _, S, _, _, S, S, _, S, _, _, S, _, S, _, _, S, _, S], 5],
    'Quick Notes': [2600, 1500, [D, U, _], 0],
  };

  // ---- one lens
  class Lens {
    constructor(fig) {
      this.fig = fig;
      this.lens = fig.querySelector('.pv-lens');
      this.view = fig.querySelector('.pv-view');
      this.disp = fig.querySelector('.pv-disp');
      this.sys = fig.querySelector('.pv-sys');
      this.home = fig.querySelector('.pv-home');
      this.label = fig.querySelector('.pv-now');
      this.frame = null; this.app = null; this.overlay = null; this.engaged = false;
      new ResizeObserver(() => this.view.style.setProperty('--s', this.view.clientWidth / 600)).observe(this.view);
      fig.addEventListener('keydown', (e) => this.onKey(e));
      this.lens.addEventListener('pointerdown', () => this.take());
      // Fingers: a sheet over the running app turns a tap into a press on what is
      // under it and a sideways swipe into a band swipe. Up and down still scroll the page.
      const sheet = document.createElement('div');
      sheet.className = 'pv-touch';
      this.disp.after(sheet);
      let from = null;
      sheet.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; });
      sheet.addEventListener('pointercancel', () => { from = null; });
      sheet.addEventListener('pointerup', (e) => {
        if (!from) return;
        const dx = e.clientX - from[0], dy = e.clientY - from[1];
        from = null;
        this.take();
        if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) this.input(dx > 0 ? 'right' : 'left');
        else if (Math.hypot(dx, dy) < 12) this.tap(e.clientX, e.clientY);
      });
      fig.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => { this.take(); this.input(b.dataset.act); }));
      fig.querySelectorAll('[data-world]').forEach((b) => b.addEventListener('click', () => this.world(b)));
      if (fig.dataset.app && !this.home) {
        if (fig.dataset.heavy) this.offer({url: fig.dataset.app, name: fig.dataset.name, heavy: fig.dataset.heavy}, false);
        else this.whenVisible(() => this.run({url: fig.dataset.app, name: fig.dataset.name}, true));
      }
    }
    world(btn) {
      window.World?.set(Number(btn.dataset.world));
      this.fig.querySelectorAll('[data-world]').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    }
    whenVisible(fn) {
      if (!('IntersectionObserver' in window)) return fn();
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, {rootMargin: '200px'});
      io.observe(this.lens);
    }
    // A heavy app asks first, inside the lens, before it downloads anything.
    offer(app, fromHome) {
      this.show({type: 'offer', app, fromHome});
    }
    // quiet: the page started this app, not the visitor, so it stays silent and plays its demo.
    run(app, quiet) {
      this.endDemo();
      this.close();
      this.app = app;
      if (this.home) this.home.hidden = true;
      if (this.label) this.label.textContent = app.name;
      this.fig.classList.add('running');
      this.disp.replaceChildren();
      const f = document.createElement('iframe');
      f.title = `${app.name}, running live`;
      if (quiet) try { this.kept = {...localStorage}; } catch { this.kept = null; }
      f.src = app.url;
      f.tabIndex = -1;
      if (quiet) f.allow = "autoplay 'none'";
      // The frame stays dark until the app itself is there. An error page from
      // the host is a bright white square in the lens, so try again, then say so.
      let tries = 0;
      this.disp.classList.remove('on');
      f.addEventListener('load', () => {
        if (f !== this.frame) return;
        if (!this.win()?.document.querySelector('meta[name="mrbd-web-app-capable"]')) {
          if (tries++ < 2) setTimeout(() => { if (f === this.frame) f.src = app.url; }, 900 * tries);
          else { this.disp.replaceChildren(); this.frame = null; this.show({type: 'failed'}); }
          return;
        }
        this.hook(f);
        this.disp.classList.add('on');
        if (quiet) this.demo(app);
      });
      this.disp.append(f);
      this.frame = f;
    }
    // The visitor took over: stop the demo and leave the app as it is.
    take() {
      this.engaged = true;
      this.demoStop?.(); this.demoStop = null; this.kept = null;
    }
    // Leave no trace of a demo nobody touched: put this browser's saved data back.
    endDemo() {
      this.demoStop?.(); this.demoStop = null;
      if (!this.kept) return;
      const kept = this.kept; this.kept = null;
      this.disp.replaceChildren(); this.frame = null;
      try {
        for (const k of Object.keys(localStorage)) if (!(k in kept)) localStorage.removeItem(k);
        for (const k in kept) if (localStorage.getItem(k) !== kept[k]) localStorage.setItem(k, kept[k]);
      } catch { /* storage blocked: nothing was saved either */ }
    }
    demo(app) {
      const steps = DEMOS[app.name];
      if (!steps || this.engaged || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const [wait, gap, keys, loop] = steps;
      let i = 0, timer = 0;
      const next = () => {
        if (document.hidden || document.activeElement === this.frame) { timer = setTimeout(next, 1000); return; }
        const k = keys[i++];
        if (k) {
          this.input(k, true);
          const b = this.fig.querySelector(`[data-act="${k}"]`);
          if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 180); }
        }
        if (i >= keys.length) { if (loop === undefined) return; i = loop; }
        timer = setTimeout(next, gap);
      };
      timer = setTimeout(next, wait);
      this.demoStop = () => clearTimeout(timer);
    }
    stop(quiet) {
      this.endDemo();
      this.close();
      this.disp.replaceChildren();
      this.frame = null; this.app = null;
      this.fig.classList.remove('running');
      if (this.label) this.label.textContent = '';
      if (this.home) { this.home.hidden = false; if (!quiet) this.home.querySelector('.tile')?.focus({preventScroll: true}); }
    }
    win() { try { return this.frame?.contentWindow?.document ? this.frame.contentWindow : null; } catch { return null; } }
    // Keys typed while the app itself has focus get the same treatment.
    hook(f) {
      const w = this.win(); if (!w) return;
      let depth = 0;
      // A frame that loses focus forgets its focused element, so remember it.
      w.document.addEventListener('focusin', (e) => { this.last = e.target; });
      this.last = w.document.activeElement;
      const push = w.history.pushState.bind(w.history);
      w.history.pushState = (...a) => { depth++; return push(...a); };
      w.addEventListener('popstate', () => { depth = Math.max(0, depth - 1); });
      this.depth = () => { try { return w.navigation ? w.navigation.currentEntry.index : depth; } catch { return depth; } };
      w.addEventListener('keydown', (e) => {
        if (!e.isTrusted || e.defaultPrevented) return;
        this.take();
        const a = KEY[e.key] || (e.key === 'Backspace' && !isField(e.target) ? 'back' : null);
        if (!a) return;
        if (a === 'select') { if (isField(e.target)) { e.preventDefault(); this.composer(e.target); } return; }
        if (a === 'back') { e.preventDefault(); this.back(); return; }
        if (isField(e.target) && (a === 'left' || a === 'right')) return;
        e.preventDefault();
        navigate(w.document, w, a);
      });
      // Keep the visitor's page where it was: don't let an app grab focus on load.
      setTimeout(() => { if (!this.engaged && document.activeElement === f) f.blur(); }, 400);
    }
    onKey(e) {
      if (e.target.closest('.pv-sys input, .pv-sys textarea')) return;
      const a = KEY[e.key] || (e.key === 'Backspace' ? 'back' : null);
      if (!a || (a === 'select' && e.target.closest('.pv-bar'))) return;
      e.preventDefault();
      this.take();
      this.input(a);
    }
    input(a) {
      if (this.overlay) return this.overlayInput(a);
      if (!this.frame) return this.homeInput(a);
      if (a === 'back') return this.back();
      const w = this.win(); if (!w) return;
      const d = w.document;
      if ((!d.activeElement || d.activeElement === d.body) && this.last?.isConnected && this.last !== d.body) this.last.focus({preventScroll: true});
      const t = d.activeElement && d.activeElement !== d.documentElement ? d.activeElement : d.body;
      const key = DIRKEY[a];
      const mk = (type) => {
        const ev = new w.KeyboardEvent(type, {key, code: key, bubbles: true, cancelable: true, composed: true, view: w});
        Object.defineProperty(ev, 'keyCode', {get: () => CODE[key]});
        Object.defineProperty(ev, 'which', {get: () => CODE[key]});
        return ev;
      };
      if (t.dispatchEvent(mk('keydown'))) {
        if (a === 'select') { if (isField(t)) this.composer(t); else if (t !== d.body) t.click(); }
        else navigate(d, w, a);
      }
      (d.activeElement || d.body).dispatchEvent(mk('keyup'));
    }
    tap(x, y) {
      const w = this.win(); if (!w) return;
      const r = this.view.getBoundingClientRect(), k = 600 / r.width;
      const hit = w.document.elementFromPoint((x - r.left) * k, (y - r.top) * k)?.closest(FOCUSABLE);
      if (hit && isCand(hit, w)) hit.focus({preventScroll: true});
      this.input('select');
    }
    homeInput(a) {
      if (!this.home) {
        if (a === 'select' && this.fig.dataset.app) this.run({url: this.fig.dataset.app, name: this.fig.dataset.name});
        return;
      }
      const tiles = [...this.home.querySelectorAll('.tile')];
      let i = tiles.indexOf(document.activeElement);
      if (i < 0) { tiles[0].focus(); return; }
      if (a === 'select') return tiles[i].click();
      const cols = getComputedStyle(this.home.querySelector('.launcher')).gridTemplateColumns.split(' ').length;
      const to = i + ({right: 1, left: -1, down: cols, up: -cols}[a] || 0);
      if (to >= 0 && to < tiles.length) tiles[to].focus();
    }
    back() {
      const w = this.win();
      if (w && this.depth && this.depth() > 0) {
        try { w.navigation ? w.navigation.back() : w.history.back(); } catch { w.history.back(); }
        return;
      }
      this.show({type: 'boundary'});
    }
    composer(target) {
      this.show({type: 'composer', target});
    }
    show(o) {
      this.overlay = o;
      const s = this.sys;
      s.hidden = false;
      s.className = 'pv-sys' + (o.type === 'composer' ? ' low' : '');
      const name = (o.app || this.app || {}).name || '';
      const card = (p, item) => `<div class="pv-card"><p class="pv-h"></p><p>${p}</p><button type="button" class="pv-item" tabindex="-1">${item}</button></div>`;
      if (o.type === 'boundary') s.innerHTML = card('No earlier page. Back again leaves the app.', 'Select: resume');
      else if (o.type === 'exited') s.innerHTML = card('App closed.', 'Select: relaunch');
      else if (o.type === 'failed') s.innerHTML = card("The app didn't load.", 'Select: try again');
      else if (o.type === 'offer') s.innerHTML = card(`The first run downloads ${o.app.heavy}.`, 'Select: start it');
      else if (o.type === 'composer') {
        const label = o.target.getAttribute('aria-label') || o.target.getAttribute('placeholder') || 'Text';
        s.innerHTML = '<div class="pv-card"><p class="pv-h"></p><input class="pv-field" type="text" autocomplete="off" enterkeyhint="done"><p class="pv-tip">' + (matchMedia('(pointer: coarse)').matches ? 'Type here in place of dictation, then tap Done or Select.' : 'Type here in place of dictation. Enter saves, Esc cancels.') + '</p></div>';
        s.querySelector('.pv-h').textContent = label;
        const field = s.querySelector('.pv-field');
        field.setAttribute('aria-label', label);
        field.value = o.target.isContentEditable ? o.target.textContent : (o.target.value || '');
        field.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') { e.preventDefault(); this.commit(field.value); }
          else if (e.key === 'Escape') { e.preventDefault(); this.close(true); }
        });
        setTimeout(() => field.focus({preventScroll: true}), 0);
        return;
      }
      s.querySelector('.pv-h').textContent = name;
      s.querySelector('.pv-item').addEventListener('click', () => this.overlayInput('select'));
      if (this.engaged) this.lens.focus({preventScroll: true});
    }
    commit(text) {
      const el = this.overlay.target, w = el.ownerDocument.defaultView;
      if (el.isContentEditable) el.textContent = text;
      else Object.getOwnPropertyDescriptor((el.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement : w.HTMLInputElement).prototype, 'value').set.call(el, text);
      el.dispatchEvent(new w.InputEvent('input', {bubbles: true, inputType: 'insertText', data: text}));
      el.dispatchEvent(new w.Event('change', {bubbles: true}));
      this.close(true);
    }
    close(refocus) {
      const o = this.overlay;
      this.overlay = null;
      this.sys.hidden = true;
      this.sys.innerHTML = '';
      if (refocus) {
        this.lens.focus({preventScroll: true});
        if (o?.target?.isConnected) o.target.focus({preventScroll: true});
      }
    }
    overlayInput(a) {
      const o = this.overlay;
      if (o.type === 'composer') {
        if (a === 'back') this.close(true);
        else if (a === 'select') this.commit(this.sys.querySelector('.pv-field').value);
        return;
      }
      if (o.type === 'offer') {
        if (a === 'select') this.run(o.app);
        else if (a === 'back') { this.close(); if (o.fromHome) this.stop(); }
        return;
      }
      if (o.type === 'boundary') {
        if (a === 'select') this.close(true);
        else if (a === 'back') { if (this.home) this.stop(); else { this.disp.replaceChildren(); this.frame = null; this.show({type: 'exited'}); } }
        return;
      }
      if (o.type === 'failed' && a === 'back' && this.home) return this.stop();
      if ((o.type === 'exited' || o.type === 'failed') && a === 'select') this.run(this.app);
    }
  }

  const lenses = [...document.querySelectorAll('.pv')].map((f) => new Lens(f));

  // Index: the launcher tiles start apps in the hero lens, and so do the cards' "Try it live" buttons.
  const hero = lenses.find((l) => l.home);
  if (hero) {
    const launch = (el, quiet) => {
      const app = {url: el.dataset.url, name: el.dataset.name, heavy: el.dataset.heavy};
      hero.endDemo();
      hero.engaged = !quiet;
      if (app.heavy) { hero.stop(true); hero.home.hidden = true; hero.offer(app, true); } else hero.run(app, quiet);
      if (!quiet) hero.lens.focus({preventScroll: true});
    };
    const tile = (name) => hero.home.querySelector(`.tile[data-name="${name}"]`);
    hero.home.querySelectorAll('.tile[data-url]').forEach((t) => t.addEventListener('click', () => launch(t)));
    document.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => {
      const t = tile(b.dataset.try); if (t) launch(t);
    }));

    // Scrolling moves the evening along: the city's hour follows the page, and
    // each chapter puts its app in the lens once the visitor settles on it.
    const stops = [...document.querySelectorAll('main [data-hour]')];
    const chapters = stops.filter((el) => el.classList.contains('ch'));
    const stacked = matchMedia('(max-width: 900px) and (min-height: 501px)');
    let here = chapters[0], settle = 0, queued = false;
    const read = () => {
      queued = false;
      const eye = innerHeight * .5;
      const box = stops.map((el) => { const r = el.getBoundingClientRect(); return [r.top + Math.min(r.height, innerHeight) / 2, Number(el.dataset.hour), el]; });
      let h = box[0][1];
      for (let i = 0; i < box.length - 1; i++) {
        const [y0, h0] = box[i], [y1, h1] = box[i + 1];
        if (eye >= y0) h = h0 + (h1 - h0) * Math.min(1, Math.max(0, (eye - y0) / Math.max(1, y1 - y0)));
      }
      if (eye >= box.at(-1)[0]) h = box.at(-1)[1];
      window.World?.set(h);
      document.documentElement.classList.toggle('past', box.find((b) => b[2].classList.contains('install'))[2].getBoundingClientRect().top < 120);
      if (stacked.matches) {
        // the pinned lens sits above the story here, so copy fades out as it reaches it
        const under = hero.fig.getBoundingClientRect().bottom;
        for (const c of chapters) c.style.setProperty('--cut', `${under - c.getBoundingClientRect().top}px`);
      }
      hero.fig.querySelectorAll('[data-world]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      const line = stacked.matches ? innerHeight * .8 : eye;
      const now = chapters.findLast((c) => c.getBoundingClientRect().top <= line) || chapters[0];
      if (now === here) return;
      here.classList.remove('here'); now.classList.add('here'); here = now;
      document.documentElement.style.setProperty('--a', getComputedStyle(now).getPropertyValue('--a'));
      clearTimeout(settle);
      settle = setTimeout(() => {
        const name = here.querySelector('[data-try]')?.dataset.try;
        if (!name) { hero.engaged = false; hero.stop(true); return; }
        if (hero.app?.name !== name) launch(tile(name), true);
      }, 380);
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(read); } }, {passive: true});
    addEventListener('resize', read);
    document.documentElement.classList.add('js');
    read();
    // Out of sight, the lens rests.
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !hero.engaged) { hero.stop(true); here.classList.add('here'); } else if (e.isIntersecting && !hero.app && here !== chapters[0] && !hero.overlay) { const t = tile(here.querySelector('[data-try]')?.dataset.try); if (t) launch(t, true); } }).observe(hero.lens);
  }

  // Clock in the launcher's status bar
  const clock = document.getElementById('clock');
  const tick = () => { if (clock) clock.textContent = new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}); };
  tick(); setInterval(tick, 20000);
}
