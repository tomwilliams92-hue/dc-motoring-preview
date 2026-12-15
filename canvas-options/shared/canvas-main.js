/* DC Motoring canvas options: shared behaviour for versions A, B and C.
   Works without GSAP (adds html.no-gs) and without JS (html.no-js stays). */
(function () {
  var doc = document.documentElement, body = document.body;
  var V = body.dataset.v || '';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Header: frosted after 80px; phone menu */
  var hdr = document.querySelector('.hdr');
  /* Switcher hides while scrolling down, comes back on scroll up and near the top or bottom */
  var sw = document.querySelector('.sw'), lastY = scrollY;
  function onScroll() {
    var y = scrollY;
    if (hdr) hdr.classList.toggle('solid', y > 80);
    if (sw) {
      var nearEnd = y < 160 || innerHeight + y > document.documentElement.scrollHeight - 160;
      if (Math.abs(y - lastY) > 8) {
        sw.classList.toggle('hide', y > lastY && !nearEnd && !sw.contains(document.activeElement));
        lastY = y;
      } else if (nearEnd) sw.classList.remove('hide');
    }
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var menuBtn = document.querySelector('.menu-btn'), sheet = document.getElementById('sheet');
  function setMenu(open) {
    if (!menuBtn || !sheet) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.hidden = !open;
  }
  if (menuBtn && sheet) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); }
    });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* Reveals: rise, mask lines, photo wipes. Once each. */
  var revs = document.querySelectorAll('.rv, .mr, .wipe');
  if ('IntersectionObserver' in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); rio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    revs.forEach(function (el) { rio.observe(el); });
  } else revs.forEach(function (el) { el.classList.add('seen'); });

  /* Tabs (How it works, the checks): roving tabindex, arrows, Home, End */
  function tabs(list) {
    var ts = Array.prototype.slice.call(list.querySelectorAll('[role=tab]'));
    var ps = ts.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    function go(i, focus) {
      ts.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('on', on);
        ps[k].classList.toggle('on', on);
        ps[k].inert = !on;
        ps[k].setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      list._i = i;
      if (focus) ts[i].focus();
    }
    function pick(i, focus) { if (list._click) list._click(i, focus); else go(i, focus); }
    ts.forEach(function (t, k) {
      t.addEventListener('click', function () { pick(k, false); });
      t.addEventListener('keydown', function (e) {
        var n = ts.length, j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (k + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (k - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j === null) return;
        e.preventDefault(); pick(j, true);
      });
    });
    list._go = go;
    go(0, false);
  }
  document.querySelectorAll('[role=tablist]').forEach(tabs);

  /* FAQ filter pills */
  document.querySelectorAll('[data-filter]').forEach(function (grp) {
    var box = document.querySelector(grp.dataset.filter);
    var bs = grp.querySelectorAll('button[data-f]');
    bs.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.f;
        bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        box.querySelectorAll('[data-cat]').forEach(function (q) {
          q.hidden = !(f === 'all' || q.dataset.cat.split(' ').indexOf(f) > -1);
        });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      });
    });
  });

  /* Rail progress bar (native scroll; B's pinned rail drives it from GSAP) */
  var rail = document.getElementById('rail'), bar = document.querySelector('.rail-bar span');
  function railBar() {
    if (!rail || !bar || rail.closest('.hpin')) return;
    bar.style.transform = 'scaleX(' + Math.min(1, (rail.scrollLeft + rail.clientWidth) / rail.scrollWidth) + ')';
  }
  if (rail) { rail.addEventListener('scroll', railBar, { passive: true }); addEventListener('resize', railBar); railBar(); }

  /* Rail arrows (from site.js): each one switches off at its end */
  (function () {
    var btns = document.querySelectorAll('[data-dir]');
    if (!rail || !btns.length) return;
    function ends() {
      var max = rail.scrollWidth - rail.clientWidth - 2;
      btns.forEach(function (b) { b.disabled = +b.dataset.dir < 0 ? rail.scrollLeft <= 2 : rail.scrollLeft >= max; });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        rail.scrollBy({ left: Math.max(rail.clientWidth * 0.75, 280) * +b.dataset.dir, behavior: still.matches ? 'auto' : 'smooth' });
      });
    });
    rail.addEventListener('scroll', ends, { passive: true });
    addEventListener('resize', ends);
    ends();
  })();

  /* Count-up (from site.js). Numbers stay as written with reduced motion or already on screen. */
  (function () {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length || !('IntersectionObserver' in window) || still.matches) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, t0 = null;
        function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0) / 900, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.textContent = '0';
      io.observe(el);
    });
  })();

  /* Call form (from site.js): own error messages, example mode when there is no webhook */
  (function () {
    var form = document.getElementById('call-form');
    if (!form) return;
    var PHONE = '07791 513695';
    var status = form.querySelector('.form-status');
    var live = document.getElementById('cf-live');
    var btn = form.querySelector('button[type=submit]');
    var done = document.getElementById('call-done');
    var fields = Array.prototype.slice.call(form.querySelectorAll('[data-error]'));
    var touched = [], liveTimer, focusQueued = false;
    function msg(el) { return document.getElementById(el.dataset.error); }
    function sync(el) {
      var bad = touched.indexOf(el) > -1 && !el.validity.valid;
      var id = el.dataset.error;
      var ids = (el.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
      if (bad) {
        ids.push(id);
        var text = el.validity.valueMissing ? el.dataset.missing : el.dataset.mismatch;
        if (text) msg(el).querySelector('span').textContent = text;
      }
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby');
      return bad;
    }
    function touch(el) { if (touched.indexOf(el) < 0) touched.push(el); }
    fields.forEach(function (el) {
      el.addEventListener('change', function () { touch(el); sync(el); });
      el.addEventListener('input', function () { if (!sync(el)) { clearTimeout(liveTimer); live.textContent = ''; } });
      el.addEventListener('blur', function () {
        clearTimeout(liveTimer);
        if (!sync(el)) return;
        liveTimer = setTimeout(function () {
          live.textContent = form.querySelector('label[for="' + el.id + '"]').textContent + ': ' + msg(el).querySelector('span').textContent;
        }, 500);
      });
      el.addEventListener('invalid', function (e) {
        e.preventDefault();
        touch(el); sync(el);
        if (focusQueued) return;
        focusQueued = true;
        setTimeout(function () {
          focusQueued = false;
          var first = fields.filter(function (f) { return !f.validity.valid; })[0];
          if (first) first.focus();
        }, 0);
      });
    });
    form.addEventListener('reset', function () {
      touched = [];
      setTimeout(function () { fields.forEach(sync); status.textContent = ''; live.textContent = ''; }, 0);
    });
    function finish(data, example) {
      var first = String(data.get('name') || '').trim().split(/\s+/)[0];
      done.querySelector('h3').textContent = first ? 'Thanks, ' + first : 'Thanks';
      document.getElementById('call-example').hidden = !example;
      form.hidden = true;
      done.hidden = false;
      done.focus();
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
    function fail(text) {
      btn.disabled = false;
      btn.textContent = 'Request a call';
      status.textContent = text;
      if (!document.activeElement || document.activeElement === document.body) btn.focus();
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;
      status.textContent = '';
      var data = new FormData(form);
      var hook = form.dataset.webhook;
      if (data.get('website')) return finish(data, false);
      if (!hook) return finish(data, true);
      if (navigator.onLine === false) return fail("You're offline. Check your connection and try again, or ring me on " + PHONE + '.');
      data.delete('website');
      btn.disabled = true;
      btn.textContent = 'Sending…';
      var ctl = new AbortController();
      var timer = setTimeout(function () { ctl.abort(); }, 15000);
      fetch(hook, { method: 'POST', body: new URLSearchParams(data), signal: ctl.signal })
        .then(function (r) { if (!r.ok) throw new Error(r.status); finish(data, false); })
        .catch(function () { fail("Sorry, that didn't send. Please try again, or ring me on " + PHONE + '.'); })
        .then(function () { clearTimeout(timer); });
    });
  })();

  /* C: the page ground changes colour as each section reaches the middle of the screen */
  if (body.hasAttribute('data-shift') && 'IntersectionObserver' in window) {
    var gio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) body.dataset.ground = e.target.dataset.ground; });
    }, { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('main > [data-ground], footer[data-ground]').forEach(function (s) { gio.observe(s); });
  }

  /* Switcher: "Choose this one" */
  var pickBtn = document.querySelector('.sw .pick');
  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  if (pickBtn) {
    var paint = function () {
      var on = read('dc-canvas') === pickBtn.dataset.v;
      pickBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      pickBtn.textContent = on ? 'Chosen' : 'Choose this one';
    };
    pickBtn.addEventListener('click', function () {
      store('dc-canvas', read('dc-canvas') === pickBtn.dataset.v ? null : pickBtn.dataset.v);
      paint();
    });
    paint();
  }

  /* Chooser page */
  var ch = document.querySelector('.ch');
  if (ch) {
    var KEY = 'dc-canvas-board', st = {};
    try { st = JSON.parse(read(KEY) || '{}') || {}; } catch (e) { st = {}; }
    var chosen = read('dc-canvas');
    if (chosen) { Object.keys(st).forEach(function (k) { if (st[k].s === 'choose') st[k].s = ''; }); st[chosen] = st[chosen] || {}; st[chosen].s = 'choose'; }
    var cards = ch.querySelectorAll('.ch-card');
    var save = function () { store(KEY, JSON.stringify(st)); };
    var draw = function () {
      cards.forEach(function (c) {
        var v = c.dataset.v, s = (st[v] || {}).s || '';
        c.classList.toggle('chosen', s === 'choose');
        c.querySelectorAll('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === s ? 'true' : 'false'); });
      });
    };
    cards.forEach(function (c) {
      var v = c.dataset.v; st[v] = st[v] || { s: '', note: '' };
      var ta = c.querySelector('textarea');
      ta.value = st[v].note || '';
      ta.addEventListener('input', function () { st[v].note = ta.value; save(); });
      c.querySelectorAll('.seg button').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = b.dataset.s, now = st[v].s === s ? '' : s;
          if (now === 'choose') Object.keys(st).forEach(function (k) { if (st[k].s === 'choose') st[k].s = ''; });
          st[v].s = now;
          store('dc-canvas', now === 'choose' ? v : (read('dc-canvas') === v ? null : read('dc-canvas')));
          save(); draw();
        });
      });
    });
    draw();
    var copyBtn = ch.querySelector('.ch-copy button'), out = ch.querySelector('.ch-copy [role=status]');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var lines = ['DC Motoring canvas options: my choice', ''];
      cards.forEach(function (c) {
        var v = c.dataset.v, s = st[v] || {};
        lines.push(c.querySelector('h2').textContent + ': ' + (s.s === 'choose' ? 'CHOSEN' : s.s === 'hold' ? 'Hold' : 'No decision') + (s.note ? ' – ' + s.note.trim() : ''));
      });
      var txt = lines.join('\n');
      var ok = function () { out.textContent = 'Copied. Paste it into a message to Claude.'; };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () { out.textContent = txt; });
      else out.textContent = txt;
    });
  }

  /* ---------- A: Tomoni-style intro, then the hero words ease in (WAAPI, no GSAP needed) ---------- */
  (function intro() {
    if (V !== 'a' || !doc.classList.contains('mo')) return;
    clearTimeout(window.dcT);
    var OUT = 'cubic-bezier(.16,1,.3,1)', INOUT = 'cubic-bezier(.77,0,.18,1)', TEXT = 'cubic-bezier(.1,0,0,1)', IMG = 'cubic-bezier(.17,.84,.44,1)';
    var REV = 1500, first = doc.classList.contains('intro');
    var img = document.querySelector('.hero-a .hero-media img');
    function an(el, kf, o) {
      if (!el || !el.animate) return;
      o.fill = o.fill || 'backwards';
      el.animate(kf, o);
    }
    var UP = [{ opacity: 0, transform: 'translate3d(0,18px,0)' }, { opacity: 1, transform: 'none' }];
    function heroIn(d) {
      doc.classList.add('mo-go');
      document.querySelectorAll('.hero-a h1 .ln > span').forEach(function (s, i) {
        an(s, [{ transform: 'translate3d(0,110%,0)' }, { transform: 'none' }], { duration: 850, delay: d + i * 90, easing: TEXT });
      });
      an(document.querySelector('.hero-a .hero-sub'), UP, { duration: 900, delay: d + 400, easing: OUT });
      an(document.querySelector('.hero-a .lede'), UP, { duration: 900, delay: d + 480, easing: OUT });
      an(document.querySelector('.hero-a .btns'), UP, { duration: 900, delay: d + 600, easing: OUT });
      document.querySelectorAll('.hdr .logo, .hdr nav li, .hdr .menu-btn').forEach(function (el, i) {
        an(el, [{ opacity: 0, transform: 'translateY(-140%)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: d + 300 + i * 60, easing: OUT });
      });
    }
    function done() {
      doc.classList.remove('intro');
      try { sessionStorage.setItem('dcIntro', '1'); } catch (e) {}
      if (lenis) lenis.start();
    }
    if (!first) { an(img, [{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 1600, easing: IMG }); heroIn(80); done(); return; }
    var loader = document.getElementById('loader');
    var count = loader.querySelector('.loader__count'), line = loader.querySelector('.loader__line'), panels = loader.querySelectorAll('.loader__panel');
    var t0 = performance.now();
    (function tick(now) {
      var p = Math.min(1, (now - t0) / REV);
      count.textContent = Math.round((1 - Math.pow(2, -10 * p)) * 100) + '%';
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    an(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: REV, easing: OUT, fill: 'forwards' });
    an(count, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: REV, fill: 'forwards' });
    an(line, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: REV + 300, fill: 'forwards' });
    an(panels[0], [{ transform: 'none' }, { transform: 'translateY(-100%)' }], { duration: 1500, delay: REV, easing: INOUT, fill: 'forwards' });
    an(panels[1], [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 1500, delay: REV, easing: INOUT, fill: 'forwards' });
    an(img, [{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 2000, delay: REV + 400, easing: IMG });
    heroIn(REV + 550);
    setTimeout(done, REV + 1500);
  })();

  /* ---------- GSAP moments ---------- */
  if (!window.gsap || !window.ScrollTrigger) { doc.classList.add('no-gs'); return; }
  gsap.registerPlugin(ScrollTrigger);

  var lenis = null;
  if (window.Lenis && !still.matches) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    if (doc.classList.contains('intro')) lenis.stop();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || !lenis || a.classList.contains('skip') || a.getAttribute('href').length < 2) return;
    var el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: V === 'a' ? -64 : -88 });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  var mm = gsap.matchMedia();
  var hero = document.querySelector('.hero'), heroImg = document.querySelector('.hero-media img');
  function M() { return getComputedStyle(doc).getPropertyValue('--m').trim() || '60px'; }

  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', function () {
    var rounded = 'inset(12px ' + M() + ' 0px ' + M() + ' round 28px)';
    var full = 'inset(0px 0px 0px 0px round 0px)';

    if (V === 'b' && hero) {
      /* Moment 1: pull back. Full screen close-up shrinks into the canvas. */
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=100%', pin: true, scrub: 0.6 } })
        .fromTo(hero, { clipPath: full }, { clipPath: rounded, ease: 'none' }, 0)
        .fromTo(heroImg, { scale: 1.6 }, { scale: 1, ease: 'none' }, 0);
    }

    var how = document.getElementById('how'), list = how && how.querySelector('.how-list');
    if ((V === 'a') && how && list) {
      /* Moment 2 (A): pinned How it works. Steps change as you scroll. */
      how.classList.add('how-pin');
      /* Pin a margin-free wrapper: GSAP adds a pinned element's side margins to its width */
      var wrap = document.createElement('div');
      wrap.className = 'how-wrap';
      how.parentNode.insertBefore(wrap, how); wrap.appendChild(how);
      var n = list.querySelectorAll('[role=tab]').length;
      var st = ScrollTrigger.create({
        trigger: wrap, start: 'top -4px', end: function () { return '+=' + innerHeight * 0.55 * (n - 1); }, pin: true,
        onUpdate: function (s) { var i = Math.min(n - 1, Math.floor(s.progress * n)); if (i !== list._i) list._go(i, false); }
      });
      list._click = function (i, focus) {
        var y = st.start + (st.end - st.start) * (i + 0.5) / n;
        if (lenis) lenis.scrollTo(y, { immediate: false }); else scrollTo({ top: y, behavior: 'smooth' });
        list._go(i, focus);
      };
      return function () {
        how.classList.remove('how-pin'); delete list._click;
        if (wrap.parentNode) { wrap.parentNode.insertBefore(how, wrap); wrap.remove(); }
      };
    }

    var cars = document.querySelector('#cars[data-hpin]');
    if (V === 'b' && cars) {
      /* Moment 2 (B): the cars slide sideways while the section holds still. */
      cars.classList.add('hpin');
      /* pin a plain wrapper: pinning the section itself makes GSAP add its side margins to its width */
      var cwrap = document.createElement('div');
      cwrap.className = 'hpin-wrap';
      cars.parentNode.insertBefore(cwrap, cars); cwrap.appendChild(cars);
      var track = cars.querySelector('.track');
      var dist = function () { return Math.max(0, track.scrollWidth - cars.querySelector('.rail').clientWidth); };
      gsap.to(track, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: {
          trigger: cars, start: 'top top', end: function () { return '+=' + dist(); }, pin: cwrap, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: function (s) { if (bar) bar.style.transform = 'scaleX(' + (0.3 + 0.7 * s.progress) + ')'; }
        }
      });
      return function () { cars.classList.remove('hpin'); gsap.set(track, { clearProps: 'transform' }); if (cwrap.parentNode) { cwrap.parentNode.insertBefore(cars, cwrap); cwrap.remove(); } railBar(); };
    }
  });

  /* C: the promise sentence inks in word by word (all widths) */
  if (V === 'c') {
    mm.add('(prefers-reduced-motion: no-preference)', function () {
      var p = document.querySelector('.statement p');
      if (!p) return;
      gsap.fromTo(p.querySelectorAll('.w'), { opacity: 0.16 }, {
        opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 40%', scrub: true }
      });
    });
  }

  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
