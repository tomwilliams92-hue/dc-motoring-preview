/* DC Motoring. Works on every page; each part checks its elements exist.
   Without JS the page still works (html.no-js). Without GSAP the pin and parallax are skipped. */
var DC = { still: window.matchMedia('(prefers-reduced-motion: reduce)'), lenis: null };

// Header: solid once you scroll past the hero (always solid on pages without one); phone menu.
(function () {
  var hdr = document.querySelector('.hdr');
  if (!hdr) return;
  var hasHero = !!document.querySelector('.hero');
  function onScroll() { hdr.classList.toggle('solid', !hasHero || scrollY > 80); }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var btn = document.querySelector('.menu-btn'), sheet = document.getElementById('sheet');
  if (!btn || !sheet) return;
  function setMenu(open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.hidden = !open;
  }
  btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
  sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); btn.focus(); }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
})();

// Reveals: rise, masked lines, photo wipes. Once each.
(function () {
  var els = document.querySelectorAll('.rv, .mr, .wipe');
  if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('seen'); }); return; }
  // A photo wipes in once it has arrived, so its space is never left empty by a wipe that ran over nothing.
  // Two seconds is the longest it waits.
  function show(el) {
    var img = el.classList.contains('wipe') && el.querySelector('img');
    if (!img || img.complete) { el.classList.add('seen'); return; }
    var done = function () { el.classList.add('seen'); };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
    setTimeout(done, 2000);
  }
  // Fetch each picture about two screens before it is reached (phones start lazy pictures late).
  var ahead = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.loading = 'eager'; ahead.unobserve(e.target); } });
  }, { rootMargin: '0px 0px 1600px 0px' });
  document.querySelectorAll('img[loading="lazy"]').forEach(function (img) { ahead.observe(img); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  els.forEach(function (el) { io.observe(el); });
})();

// Tabs (How it works, the checks): roving tabindex, arrow keys, Home and End.
(function () {
  document.querySelectorAll('[role=tablist]').forEach(function (list) {
    var ts = Array.prototype.slice.call(list.querySelectorAll('[role=tab]'));
    var ps = ts.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    ps.forEach(function (p) {
      p.querySelectorAll('.chk li').forEach(function (li, j) { li.style.setProperty('--i', j); });
    });
    function go(i, focus) {
      ts.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('on', on);
        ps[k].classList.toggle('on', on);
        ps[k].inert = !on;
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
        e.preventDefault();
        pick(j, true);
      });
    });
    list._go = go;
    go(0, false);
  });
})();

// Homepage intro: the green panels count to 100% and part, then the hero words come in.
// Shown once per visit; on later loads the hero simply eases in. The head script sets html.mo and html.intro.
(function () {
  var doc = document.documentElement;
  if (!doc.classList.contains('mo')) return;
  clearTimeout(window.dcT);
  var OUT = 'cubic-bezier(.16,1,.3,1)', INOUT = 'cubic-bezier(.77,0,.18,1)', TEXT = 'cubic-bezier(.1,0,0,1)', IMG = 'cubic-bezier(.17,.84,.44,1)';
  var REV = 1500, first = doc.classList.contains('intro');
  var img = document.querySelector('.hero-media img');
  function an(el, kf, o) {
    if (!el || !el.animate) return;
    o.fill = o.fill || 'backwards';
    el.animate(kf, o);
  }
  var UP = [{ opacity: 0, transform: 'translate3d(0,18px,0)' }, { opacity: 1, transform: 'none' }];
  function heroIn(d) {
    doc.classList.add('mo-go');
    if (DC.still.matches) return;
    document.querySelectorAll('.hero h1 .ln > span').forEach(function (s, i) {
      an(s, [{ transform: 'translate3d(0,110%,0)' }, { transform: 'none' }], { duration: 850, delay: d + i * 90, easing: TEXT });
    });
    an(document.querySelector('.hero-sub'), UP, { duration: 900, delay: d + 400, easing: OUT });
    an(document.querySelector('.hero .lede'), UP, { duration: 900, delay: d + 480, easing: OUT });
    an(document.querySelector('.hero .btns'), UP, { duration: 900, delay: d + 600, easing: OUT });
    document.querySelectorAll('.hdr .logo, .hdr nav li, .hdr .menu-btn').forEach(function (el, i) {
      an(el, [{ opacity: 0, transform: 'translateY(-140%)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: d + 300 + i * 60, easing: OUT });
    });
  }
  function done() {
    doc.classList.remove('intro');
    try { sessionStorage.setItem('dcIntro', '1'); } catch (e) {}
    if (DC.lenis) DC.lenis.start();
  }
  if (!first || DC.still.matches) {
    if (!DC.still.matches) an(img, [{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 1600, easing: IMG });
    heroIn(80);
    done();
    return;
  }
  var loader = document.getElementById('loader');
  if (!loader) { heroIn(0); done(); return; }
  var count = loader.querySelector('.loader__count'), line = loader.querySelector('.loader__line');
  var panels = loader.querySelectorAll('.loader__panel');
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

// Hero photo: a slow drift that never stops (uses the separate scale property, so it can't fight the intro).
(function () {
  var img = document.querySelector('.hero-media img');
  if (!img || !img.animate || DC.still.matches) return;
  img.animate([{ scale: '1' }, { scale: '1.06' }], { duration: 24000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
})();

// Cars rail: arrow buttons scroll it, each switches off at its end; the bar shows how far along you are.
(function () {
  var rail = document.getElementById('rail');
  var btns = document.querySelectorAll('[data-dir]');
  var bar = document.querySelector('.rail-bar span');
  if (!rail) return;
  function ends() {
    var max = rail.scrollWidth - rail.clientWidth - 2;
    btns.forEach(function (b) {
      b.disabled = +b.dataset.dir < 0 ? rail.scrollLeft <= 2 : rail.scrollLeft >= max;
    });
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, (rail.scrollLeft + rail.clientWidth) / rail.scrollWidth) + ')';
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      rail.scrollBy({ left: Math.max(rail.clientWidth * 0.75, 280) * +b.dataset.dir, behavior: DC.still.matches ? 'auto' : 'smooth' });
    });
  });
  rail.addEventListener('scroll', ends, { passive: true });
  addEventListener('resize', ends);
  addEventListener('load', ends);
  ends();
})();

// Count-up. Numbers stay as written with reduced motion or no observer.
(function () {
  var els = document.querySelectorAll('[data-count]');
  if (!els.length || !('IntersectionObserver' in window) || DC.still.matches) return;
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
    if (el.getBoundingClientRect().top < innerHeight) return;   // already on screen: leave it as written
    el.textContent = '0';
    io.observe(el);
  });
})();

// Car photos: on a mouse, the photo drifts a little towards the pointer.
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || DC.still.matches) return;
  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--px', (((e.clientX - r.left) / r.width) - 0.5).toFixed(3));
      card.style.setProperty('--py', (((e.clientY - r.top) / r.height) - 0.5).toFixed(3));
    });
    card.addEventListener('pointerleave', function () {
      card.style.setProperty('--px', 0);
      card.style.setProperty('--py', 0);
    });
  });
})();

// Call form: our own error messages, then a post to the webhook (or example mode when there isn't one).
(function () {
  var form = document.getElementById('call-form');
  if (!form) return;
  var PHONE = '07791 513695';
  var status = form.querySelector('.form-status');
  var live = document.getElementById('cf-live');
  var btn = form.querySelector('button[type=submit]');
  var done = document.getElementById('call-done');
  var fields = Array.prototype.slice.call(form.querySelectorAll('[data-error]'));
  var touched = [];
  var liveTimer, focusQueued = false;

  function msg(el) { return document.getElementById(el.dataset.error); }

  // Keep aria-invalid, the described-by link and the message wording in step with the field.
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
    el.addEventListener('input', function () {
      if (!sync(el)) { clearTimeout(liveTimer); live.textContent = ''; }
    });
    el.addEventListener('blur', function () {
      clearTimeout(liveTimer);
      if (!sync(el)) return;
      liveTimer = setTimeout(function () {
        live.textContent = form.querySelector('label[for="' + el.id + '"]').textContent + ': ' + msg(el).querySelector('span').textContent;
      }, 500);
    });
    el.addEventListener('invalid', function (e) {
      e.preventDefault();               // our own messages, not the browser's bubbles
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
    done.querySelector('h3').textContent = first ? 'Thanks, ' + first + '.' : 'Thanks.';
    document.getElementById('call-example').hidden = !example;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  }
  function fail(text) {
    btn.disabled = false;
    (btn.querySelector('.bl') || btn).textContent = 'Request a call';
    status.textContent = text;
    // a disabled button drops focus to the page; put it back so keyboard users can try again
    if (!document.activeElement || document.activeElement === document.body) btn.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn.disabled) return;
    status.textContent = '';
    var data = new FormData(form);
    var hook = form.dataset.webhook;
    if (data.get('website')) return finish(data, false);   // filled the hidden field: not a person
    if (!hook) return finish(data, true);                  // example site: nothing is sent
    if (navigator.onLine === false) return fail("You're offline. Check your connection and try again, or ring me on " + PHONE + '.');
    data.delete('website');
    btn.disabled = true;                                   // only after a valid submit, to stop double sends
    (btn.querySelector('.bl') || btn).textContent = 'Sending…';
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 15000);
    fetch(hook, { method: 'POST', body: new URLSearchParams(data), signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw new Error(r.status); finish(data, false); })
      .catch(function () { fail("Sorry, that didn't send. Please try again, or ring me on " + PHONE + '.'); })
      .then(function () { clearTimeout(timer); });
  });
})();

// GSAP (homepage only): smooth scrolling, the pinned How it works, and the hero parallax.
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var doc = document.documentElement;

  if (window.Lenis && !DC.still.matches) {
    var lenis = DC.lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    if (doc.classList.contains('intro')) lenis.stop();
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip') || a.getAttribute('href').length < 2) return;
      var el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      var hdr = document.querySelector('.hdr');
      lenis.scrollTo(el, { offset: -(hdr ? hdr.offsetHeight : 64) });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  }

  var mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    // Hero: the photo sinks a little slower than the page as you scroll away (translate property: no clash with the intro).
    var hero = document.querySelector('.hero'), img = document.querySelector('.hero-media img');
    if (!hero || !img) return;
    var st = ScrollTrigger.create({
      trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
      onUpdate: function (s) { img.style.translate = '0 ' + (s.progress * hero.offsetHeight * 0.25).toFixed(1) + 'px'; }
    });
    return function () { st.kill(); img.style.translate = ''; };
  });

  mm.add('(min-width: 900px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', function () {
    // How it works holds still while the six steps change as you scroll. Pins the plain wrapper, not the section.
    var wrap = document.getElementById('how-wrap'), list = wrap && wrap.querySelector('.how-list');
    if (!list) return;
    var n = list.querySelectorAll('[role=tab]').length;
    var st = ScrollTrigger.create({
      trigger: wrap, start: 'top top', end: function () { return '+=' + innerHeight * 0.55 * (n - 1); }, pin: true,
      onUpdate: function (s) { var i = Math.min(n - 1, Math.floor(s.progress * n)); if (i !== list._i) list._go(i, false); }
    });
    list._click = function (i, focus) {
      var y = st.start + (st.end - st.start) * (i + 0.5) / n;
      if (DC.lenis) DC.lenis.scrollTo(y); else scrollTo({ top: y, behavior: 'smooth' });
      list._go(i, focus);
    };
    return function () { delete list._click; };
  });

  addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
(function(){
  var rm=window.matchMedia('(prefers-reduced-motion: reduce)');
  function pulse(m){m.classList.remove('tms-hit');void m.offsetWidth;m.classList.add('tms-hit')}
  function wake(m){
    if(rm.matches||m.classList.contains('tms-go'))return;
    m.classList.add('tms-go');pulse(m);
    setTimeout(function(){m.classList.remove('tms-go')},2000);
  }
  [].forEach.call(document.querySelectorAll('.tms:not(.tms-still)'),function(m){
    var z=m.closest('.tmc,.pane,figure')||m;
    z.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')wake(m)});
    z.addEventListener('focus',function(){if(z.matches(':focus-visible'))wake(m)});
    z.addEventListener('click',function(e){
      if(rm.matches)return;
      if(m.classList.contains('tms-go'))pulse(m);else wake(m);
    });
    if('IntersectionObserver' in window&&z.matches('.tmc,.pane')){
      new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)setTimeout(function(){wake(m)},350)})},{threshold:1}).observe(m);
    }
  });
})();
