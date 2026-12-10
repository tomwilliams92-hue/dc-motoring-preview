/*
 * How it works: the live figure. build.py makes js/how-figure.js from three parts:
 * the Hairline kernel (@lucasmarkes/hairline, MIT licence, unchanged), this glue, and the figure (src/hairline/run.js): one supercar on six pads, one pad per step.
 * Wide screens only: site.js fetches this file when the section is near. Everyone else keeps the still picture.
 * The step in view picks the pad; pointing at a step or at a pad picks it too.
 */
(function () {
  var box = document.querySelector('.how-fig'), how = document.getElementById('how');
  if (!box || !how || box.querySelector('[data-hairline]')) return;
  var items = how.querySelectorAll('.tl-step');

  /* hairline kernel sha256:346b48bdef2cdfafd5343eba01494255cf75f9c078e6fcd1aafc62bab62980a1 */
/*
 * HL: everything a figure may call. Read this index; the code under it is the
 * package's src/core, unchanged, and a figure should not need to read it.
 *
 * Every figure is drawn in a 400 × 320 viewBox. World space is x/y on the
 * ground and z up. Plates are filled with the ground colour and painted back
 * to front, so a nearer one covers a farther one: append in that order. At
 * the default camera, Cam(45, 0.5, S), +x runs down to the right and +y down
 * to the left, so the corner with the largest x and y is nearest the viewer:
 * append by ascending x + y, from the far corner (smallest x and y) to it.
 *
 * Camera
 *   Cam(azDeg, k, S)                       a camera: azimuth in degrees, k = sin(elevation) (0.5 is the 2:1 view), S = scale
 *   fit(C, points, cx, cy)                 centres the box of [x, y, z] points on (cx, cy); call it once, before proj
 *                                          it only centres, it never scales: choose S by trying values, with the most extreme pose in points.
 *                                          The six figures use S 1.42 to 2.12; the boxes they fit come out 230 to 310 wide and 180 to 245 tall
 *   proj(C)                                returns P(x, y, z), which gives [sx, sy]
 *   unproj(C, sx, sy, z)                   the world [x, y] under a screen point, on the plane at height z
 *   facing(C)                              returns front(sample): whether a ring sample faces the camera
 * Rounded solids
 *   rrect(u0, v0, u1, v1, r, n)            a rounded rectangle, as a ring of samples {u, v, nu, nv}
 *   circ(R, n)                             a circle, as a ring
 *   rings(x0, y0, x1, y1, r, b)            [ring, inner]: a rounded footprint and its crease ring, inset by b
 *                                          r, the corner radius, is cut to half the shorter side. b, the crease's inset in world units
 *                                          (0.6 to 2.2 in the figures), must stay under half the shorter side or the crease turns inside out
 *   prism(P, front, ring, inner, z0, z1)   {sil, crease}: a solid standing from z0 to z1, as two path strings
 *   ringAt(P, ring, z)                     the ring's points, projected at height z
 *   run(ring, keep)                        the one cyclic run of samples that pass keep
 *   hull(points)                           the convex hull of screen points
 *   extremes(P, ring)                      [left, right, nearest] samples: where dashed drops fall from
 *   fillet(points, radii, n)               rounds every vertex of a closed polygon; returns the new points
 *                                          radii is an array, one radius per vertex, each cut to half its shorter edge; a single number gives NaN.
 *                                          n is the steps round each corner, default 4: each vertex becomes n + 1 points
 *   ghost(P, front, ring, z0, depth)       a reflection's path {d, y0, y1}; reflect() draws it for you
 * Paths and numbers
 *   poly(points)                           a closed path string
 *   open(points)                           an open polyline string
 *   seg(a, b)                              one segment between two screen points [sx, sy], as its own subpath; project world points with P first
 *   clamp(v, a, b)
 *   lerp(a, b, t)
 *   rad(deg)
 *   r2(n)                                  two decimals
 * The continuous clock: one spring per moving number
 *   spring(x, opts)                        at rest on x; write .t to retarget; opts {k, c, m, eps}, default k 100, c 18, m 1
 *   stepS(sp, dt)                          advances by dt seconds; returns whether it is still moving
 * The discrete clock: a 700ms tween on (.32, .72, 0, 1)
 *   tween(v, dur)                          at rest on v; dur defaults to 700 (ms)
 *   tset(tw, to, now, delay)               retargets from where it is, after delay ms: the stagger
 *                                          the same target again does nothing, so calling it on every pointer move is safe
 *   tval(tw, now)                          its value at now
 *   tdone(tw, now)                         whether it has landed
 *   bezier(x1, y1, x2, y2)                 a CSS cubic-bezier, as a function of progress
 *   EASE_LIFT                              the lift curve itself
 *   reducedMotion()                        true when the reader asked for less motion; springs and tweens already land at once
 *   setReducedMotion(on)                   the loop's business, not a figure's
 * Drawing
 *   mk(tag, attrs, parent)                 one svg element: the only way a figure makes a node
 *   solid(parent)                          {g, sil, cr}: a group holding a silhouette path and a crease path
 *   put(solid, paths)                      writes prism()'s {sil, crease} into solid()'s {sil, cr}: sil into sil, crease into cr
 *   flatDot(parent, C, r, cls)             a dot lying on the ground plane; cls is "dot", "dot m" or "dot off"
 *   place(el, point)                       moves a dot or a circle to [sx, sy]
 *   reflect(svg, parent, P, front, ring, z0, depth)   a fading mirror under a solid
 *   fade(svg, y0, y1, a0)                  a vertical fade, as a mask; returns the value for a mask attribute
 * Life
 *   register(stage, tick)                  joins the one frame loop; tick(dt in seconds, now in ms) returns true to ask for another frame; gives {wake, unregister}
 *   pointer(stage, handlers)               {move(point), down(point), leave()}, points in viewBox units; returns its disposer
 *   disposer()                             {add, on, dispose}: collects tear-down, so destroy is bag.dispose
 * The bench's business, not a figure's
 *   css(lightDark)
 *   inject(root)
 *   tour(stage, stops, onStop)             an unseen pointer that walks the stops, [x, y] in viewBox units or null to leave, and gives way to a real one; onStop(i) on each arrival; returns {stop}
 *   LAP                                    the default stops: a diamond around the centre, then a leave
 *
 * Classes, on path, polygon, ellipse and line. They are the whole palette; a
 * figure sets no colour, width or fill of its own.
 *     (none)   filled with the ground colour, medium stroke
 *     sil      the silhouette's stroke        hi    the bright stroke: the only highlight
 *     lo       the dim stroke                 nf    no fill        fo   fill only, no stroke
 *     dash     a dashed guide
 *     dot      a bright dot                   dot m   a medium dot     dot off   a dim dot
 */
var HL = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/hairline/src/core/kernel.ts
  var kernel_exports = {};
  __export(kernel_exports, {
    Cam: () => Cam,
    EASE_LIFT: () => EASE_LIFT,
    LAP: () => LAP,
    bezier: () => bezier,
    circ: () => circ,
    clamp: () => clamp,
    css: () => css,
    disposer: () => disposer,
    extremes: () => extremes,
    facing: () => facing,
    fade: () => fade,
    fillet: () => fillet,
    fit: () => fit,
    flatDot: () => flatDot,
    ghost: () => ghost,
    hull: () => hull,
    inject: () => inject,
    lerp: () => lerp,
    mk: () => mk,
    open: () => open,
    place: () => place,
    pointer: () => pointer,
    poly: () => poly,
    prism: () => prism,
    proj: () => proj,
    put: () => put,
    r2: () => r2,
    rad: () => rad,
    reducedMotion: () => reducedMotion,
    reflect: () => reflect,
    register: () => register,
    ringAt: () => ringAt,
    rings: () => rings,
    rrect: () => rrect,
    run: () => run,
    seg: () => seg,
    setReducedMotion: () => setReducedMotion,
    solid: () => solid,
    spring: () => spring,
    stepS: () => stepS,
    tdone: () => tdone,
    tour: () => tour,
    tset: () => tset,
    tval: () => tval,
    tween: () => tween,
    unproj: () => unproj
  });

  // packages/hairline/src/core/iso.ts
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var rad = (d) => d * Math.PI / 180;
  var r2 = (n) => Math.round(n * 100) / 100;
  var poly = (pts) => "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L") + "Z";
  var seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
  var open = (pts) => pts.length < 2 ? "" : "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L");
  var Cam = (azDeg, k, S) => ({ az: rad(azDeg), k, S, ox: 0, oy: 0 });
  function proj(C) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    return (x, y, z) => {
      const X = x * c - y * s, Y = x * s + y * c;
      return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)];
    };
  }
  function unproj(C, sx, sy, z) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const X = (sx - C.ox) / C.S, Y = ((sy - C.oy) / C.S + z * zf) / C.k;
    return [X * c + Y * s, -X * s + Y * c];
  }
  function fit(C, pts, cx, cy) {
    C.ox = 0;
    C.oy = 0;
    const P = proj(C);
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of pts) {
      const q = P(p[0], p[1], p[2]);
      a = Math.min(a, q[0]);
      b = Math.max(b, q[0]);
      c = Math.min(c, q[1]);
      d = Math.max(d, q[1]);
    }
    C.ox = cx - (a + b) / 2;
    C.oy = cy - (c + d) / 2;
  }
  function rrect(u0, v0, u1, v1, r, n = 4) {
    r = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
    const out = [];
    for (const [cu, cv, a0] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]])
      for (let k = 0; k <= n; k++) {
        const a = rad(a0 + 90 * k / n), ca = Math.cos(a), sa = Math.sin(a);
        out.push({ u: cu + r * ca, v: cv + r * sa, nu: ca, nv: sa });
      }
    return out;
  }
  function circ(R, n = 96) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ u: R * ca, v: R * sa, nu: ca, nv: sa });
    }
    return out;
  }
  function hull(input) {
    const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) {
      while (lo.length > 1 && x(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (up.length > 1 && x(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
      up.push(p);
    }
    lo.pop();
    up.pop();
    return lo.concat(up);
  }
  var ringAt = (P, ring, z) => ring.map((q) => P(q.u, q.v, z));
  var facing = (C) => {
    const s = Math.sin(C.az), c = Math.cos(C.az);
    return (q) => q.nu * s + q.nv * c >= -1e-6;
  };
  function run(ring, keep) {
    const n = ring.length;
    let s = -1;
    for (let i = 0; i < n; i++) if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      s = i;
      break;
    }
    if (s < 0) return keep(ring[0]) ? ring.slice() : [];
    const out = [];
    for (let k = 0; k < n && keep(ring[(s + k) % n]); k++) out.push(ring[(s + k) % n]);
    return out;
  }
  function prism(P, front, ring, inner, z0, z1) {
    return {
      sil: poly(hull(ringAt(P, ring, z1).concat(ringAt(P, ring, z0)))),
      crease: inner ? open(ringAt(P, run(inner, front), z1)) : ""
    };
  }
  var rings = (x0, y0, x1, y1, r, b) => [
    rrect(x0, y0, x1, y1, r),
    rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b))
  ];
  function extremes(P, ring) {
    const pr = ring.map((q) => P(q.u, q.v, 0));
    let a = 0, b = 0, c = 0;
    pr.forEach((p, k) => {
      if (p[0] < pr[a][0]) a = k;
      if (p[0] > pr[b][0]) b = k;
      if (p[1] > pr[c][1]) c = k;
    });
    return [ring[a], ring[b], ring[c]];
  }
  function fillet(pts, rs, n = 4) {
    const m = pts.length, out = [];
    for (let i = 0; i < m; i++) {
      const a = pts[(i + m - 1) % m], p = pts[i], b = pts[(i + 1) % m];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const t = Math.min(rs[i], la / 2, lb / 2);
      const p1 = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t];
      const p2 = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t];
      for (let k = 0; k <= n; k++) {
        const s = k / n, w = 1 - s;
        out.push([w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0], w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1]]);
      }
    }
    return out;
  }
  function ghost(P, front, ring, z0, depth) {
    const f = run(ring, front), lowP = ringAt(P, f, z0 - depth);
    return {
      d: open(lowP) + [f[0], f[f.length - 1]].map((q) => seg(P(q.u, q.v, z0), P(q.u, q.v, z0 - depth))).join(""),
      y0: Math.min(...ringAt(P, f, z0).map((p) => p[1])),
      y1: Math.max(...lowP.map((p) => p[1])) + 2
    };
  }

  // packages/hairline/src/core/motion.ts
  var reduced = false;
  var setReducedMotion = (on) => {
    reduced = on;
  };
  var reducedMotion = () => reduced;
  function spring(x, o = {}) {
    return { x, v: 0, t: x, k: o.k ?? 100, c: o.c ?? 18, m: o.m ?? 1, eps: o.eps ?? 0.01 };
  }
  function stepS(sp, dt) {
    if (reduced) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m;
      sp.v += a * h;
      sp.x += sp.v * h;
    }
    if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    return true;
  }
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u;
    const Y = (u) => ((ay * u + by) * u + cy) * u;
    const dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let u = t;
      for (let i = 0; i < 8; i++) {
        const e = X(u) - t;
        if (Math.abs(e) < 1e-5) break;
        const d = dX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      if (!(u >= 0 && u <= 1) || Math.abs(X(u) - t) > 1e-4) {
        let lo = 0, hi = 1;
        u = t;
        for (let i = 0; i < 24; i++) {
          if (X(u) < t) lo = u;
          else hi = u;
          u = (lo + hi) / 2;
        }
      }
      return Y(u);
    };
  }
  var EASE_LIFT = bezier(0.32, 0.72, 0, 1);
  var tween = (v, dur = 700) => ({ from: v, to: v, t0: -1e9, dur });
  var tval = (tw, now) => {
    const p = clamp((now - tw.t0) / tw.dur, 0, 1);
    return tw.from + (tw.to - tw.from) * (reduced ? 1 : EASE_LIFT(p));
  };
  var tset = (tw, to, now, delay) => {
    if (tw.to === to) return;
    tw.from = tval(tw, now);
    tw.to = to;
    tw.t0 = now + delay;
  };
  var tdone = (tw, now) => reduced || now >= tw.t0 + tw.dur;

  // packages/hairline/src/core/stage.ts
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function solid(parent) {
    const g = mk("g", {}, parent);
    return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  }
  var put = (el, s) => {
    el.sil.setAttribute("d", s.sil);
    el.cr.setAttribute("d", s.crease);
  };
  var flatDot = (parent, C, r, cls) => mk("ellipse", { rx: r2(r * C.S), ry: r2(r * C.S * C.k), class: cls }, parent);
  var place = (el, q) => {
    el.setAttribute("cx", String(r2(q[0])));
    el.setAttribute("cy", String(r2(q[1])));
  };
  var fid = 0;
  function fade(svg, y0, y1, a0 = 0.7) {
    const id = "hl-fd" + ++fid, defs = mk("defs", {}, svg);
    const lg = mk("linearGradient", { id: id + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: r2(y0), x2: 0, y2: r2(y1) }, defs);
    mk("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": a0 }, lg);
    mk("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, lg);
    const m = mk("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 400, height: 320 }, defs);
    mk("rect", { x: 0, y: 0, width: 400, height: 320, fill: `url(#${id}g)` }, m);
    return `url(#${id})`;
  }
  function reflect(svg, parent, P, front, ring, z0, depth) {
    const r = ghost(P, front, ring, z0, depth);
    const gh = mk("g", { class: "ghost", mask: fade(svg, r.y0, r.y1) }, parent);
    mk("path", { d: r.d }, gh);
  }
  var boards = [];
  var byStage = /* @__PURE__ */ new Map();
  var raf = 0;
  var last = 0;
  var io = null;
  var rm = null;
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
    last = now;
    let any = false;
    for (const b of boards.slice()) if (b.vis && b.awake) {
      try {
        b.awake = !!b.tick(dt, now);
      } catch (err) {
        b.awake = false;
        setTimeout(() => {
          throw err;
        });
      }
      any = any || b.awake;
    }
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  function wake(b) {
    b.awake = true;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  var onMotion = () => {
    setReducedMotion(!!rm?.matches);
    boards.forEach(wake);
  };
  function start() {
    if (io) return;
    io = new IntersectionObserver((es) => {
      for (const e of es) {
        const set = byStage.get(e.target);
        if (!set) continue;
        for (const b of set) {
          b.vis = e.isIntersecting;
          if (b.vis) wake(b);
        }
      }
    }, { rootMargin: "80px" });
    rm = matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(rm.matches);
    rm.addEventListener("change", onMotion);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    io = null;
    rm?.removeEventListener("change", onMotion);
    rm = null;
  }
  function register(stage, tick) {
    start();
    const b = { stage, tick, vis: false, awake: true };
    boards.push(b);
    const peers = byStage.get(stage);
    if (peers) {
      for (const p of peers) b.vis = p.vis;
      peers.add(b);
      if (b.vis) wake(b);
    } else {
      byStage.set(stage, /* @__PURE__ */ new Set([b]));
      io.observe(stage);
    }
    tick(0, performance.now());
    let gone = false;
    return {
      wake: () => {
        if (!gone) wake(b);
      },
      unregister: () => {
        if (gone) return;
        gone = true;
        boards = boards.filter((x) => x !== b);
        const set = byStage.get(stage);
        if (set) {
          set.delete(b);
          if (!set.size) {
            byStage.delete(stage);
            io?.unobserve(stage);
          }
        }
        if (!boards.length) stop();
      }
    };
  }
  var handlers = /* @__PURE__ */ new WeakMap();
  var touring = /* @__PURE__ */ new WeakMap();
  function pointer(stage, on) {
    handlers.set(stage, on);
    let tm = 0;
    const pt = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320];
    };
    const move = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      on.move(pt(e), e);
    };
    const down = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      if (e.pointerType !== "mouse") stage.releasePointerCapture?.(e.pointerId);
      if (on.down) on.down(pt(e), e);
      else on.move(pt(e), e);
    };
    const leave = (e) => {
      clearTimeout(tm);
      tm = window.setTimeout(() => {
        on.leave(e);
        touring.get(stage)?.release();
      }, e.pointerType === "mouse" ? 0 : 1400);
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(tm);
      if (handlers.get(stage) === on) handlers.delete(stage);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
    };
  }
  var LAP = [[128, 150], [200, 118], [272, 150], [200, 206], null];
  var TRAVEL = 900;
  var DWELL = 1200;
  var REST = 1800;
  var RESUME = 1200;
  var STAGGER = 450;
  var GHOST = { pointerType: "ghost" };
  var started = 0;
  function entry([x, y]) {
    const dx = x - 200, dy = y - 160;
    if (!dx && !dy) return [200, 320];
    const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity);
    return [200 + dx * k, 160 + dy * k];
  }
  function tour(stage, stops, onStop) {
    let i = 0;
    let wait = RESUME + STAGGER * (started++ % 4);
    let t = -1;
    let at = null;
    let origin = [200, 320];
    let hand = false, keys = stage.contains(stage.ownerDocument.activeElement);
    let gone = false;
    const leave = () => {
      at = null;
      t = -1;
      handlers.get(stage)?.leave(GHOST);
    };
    const tick = (dt) => {
      if (hand || keys || !stops.length) return false;
      if (reducedMotion()) {
        if (at) leave();
        return false;
      }
      if (wait > 0) {
        wait -= dt * 1e3;
        return true;
      }
      const stop2 = stops[i];
      if (stop2 === null) {
        if (at) leave();
        onStop?.(i);
        i = (i + 1) % stops.length;
        wait = REST;
        return true;
      }
      const h = handlers.get(stage);
      if (!h) return true;
      if (t < 0) {
        origin = at ?? entry(stop2);
        t = 0;
      }
      t = Math.min(TRAVEL, t + dt * 1e3);
      const k = EASE_LIFT(t / TRAVEL);
      at = [origin[0] + (stop2[0] - origin[0]) * k, origin[1] + (stop2[1] - origin[1]) * k];
      h.move(at, GHOST);
      if (t < TRAVEL) return true;
      onStop?.(i);
      i = (i + 1) % stops.length;
      t = -1;
      wait = DWELL;
      return true;
    };
    const take = () => {
      at = null;
      t = -1;
    };
    const give = () => {
      if (hand || keys) return;
      i = 0;
      t = -1;
      wait = RESUME;
      board.wake();
    };
    const me = {
      hold: () => {
        hand = true;
        take();
      },
      release: () => {
        if (!hand) return;
        hand = false;
        give();
      }
    };
    const focusIn = () => {
      keys = true;
      take();
    };
    const focusOut = (e) => {
      if (keys && !stage.contains(e.relatedTarget)) {
        keys = false;
        give();
      }
    };
    stage.addEventListener("focusin", focusIn);
    stage.addEventListener("focusout", focusOut);
    touring.set(stage, me);
    const board = register(stage, tick);
    return {
      stop: () => {
        if (gone) return;
        gone = true;
        board.unregister();
        stage.removeEventListener("focusin", focusIn);
        stage.removeEventListener("focusout", focusOut);
        if (touring.get(stage) === me) touring.delete(stage);
        if (at) leave();
      }
    };
  }
  function disposer() {
    let fns = [];
    return {
      add: (fn) => {
        fns.push(fn);
      },
      on: (target, type, fn, opts) => {
        const h = fn;
        target.addEventListener(type, h, opts);
        fns.push(() => target.removeEventListener(type, h, opts));
      },
      dispose: () => {
        const run2 = fns;
        fns = [];
        for (let i = run2.length - 1; i >= 0; i--) run2[i]();
      }
    };
  }

  // packages/hairline/src/core/styles.ts
  var LIGHT = { plate: "#ffffff", hi: "#232327", edge: "#a4a4ac", mid: "#c3c3c9", lo: "#e0e0e4" };
  var DARK = { plate: "#08090a", hi: "#d0d6e0", edge: "#5b5d64", mid: "#3e3e44", lo: "#29292d" };
  var KEYS = ["plate", "hi", "edge", "mid", "lo"];
  var vars = (p) => KEYS.map((k) => `--hl-${k}:var(--hairline-${k},${p[k]});`).join("");
  var EASE = "cubic-bezier(0.5,0,0.1,1)";
  var SVG = ":where([data-hairline]>svg)";
  function css(lightDark) {
    const both = Object.fromEntries(KEYS.map((k) => [k, `light-dark(${LIGHT[k]},${DARK[k]})`]));
    return [
      // the box, and the palette: light unless something below says otherwise
      `:where([data-hairline]){display:block;position:relative;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;--hl-sw:var(--hairline-stroke,0.9);${vars(LIGHT)}}`,
      // the page's color-scheme
      lightDark ? `:where([data-hairline]){${vars(both)}}` : "",
      // an ancestor that says dark
      `:where(.dark,[data-theme="dark"]) :where([data-hairline]){${vars(DARK)}}`,
      // the figure's own theme option
      `:where([data-hairline][data-hairline-theme="light"]){${vars(LIGHT)}}`,
      `:where([data-hairline][data-hairline-theme="dark"]){${vars(DARK)}}`,
      `:where([data-hairline]:focus-visible){outline:1.5px solid var(--hl-hi);outline-offset:2px}`,
      `${SVG}{position:absolute;inset:0;width:100%;height:100%;display:block}`,
      // Riffle's live region: read, not seen
      `:where([data-hairline]>[data-hairline-live]){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
      // the drawing: plates are filled with the plate colour and painted back to front
      `${SVG} :where(path,polygon,ellipse,line){fill:var(--hl-plate);stroke:var(--hl-mid);stroke-width:var(--hl-sw);vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 260ms ${EASE}}`,
      `${SVG} :where(.nf){fill:none}`,
      `${SVG} :where(.fo){stroke:none}`,
      `${SVG} :where(.sil){stroke:var(--hl-edge)}`,
      `${SVG} :where(.hi){stroke:var(--hl-hi)}`,
      `${SVG} :where(.lo){stroke:var(--hl-lo)}`,
      `${SVG} :where(.dash){stroke-dasharray:1 3}`,
      `${SVG} :where(.dot){stroke:none;fill:var(--hl-hi);transition:fill 260ms ${EASE}}`,
      `${SVG} :where(.dot.m){fill:var(--hl-edge)}`,
      `${SVG} :where(.dot.off){fill:var(--hl-lo)}`,
      `${SVG} :where(.ghost path){fill:none;stroke:var(--hl-mid)}`
    ].join("");
  }
  var done = /* @__PURE__ */ new WeakSet();
  function inject(root) {
    if (done.has(root)) return;
    done.add(root);
    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    const win = doc.defaultView;
    const text = css(!!win?.CSS?.supports?.("color", "light-dark(#000,#fff)"));
    if (win && "adoptedStyleSheets" in root) {
      try {
        const sheet = new win.CSSStyleSheet();
        sheet.replaceSync(text);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      } catch {
      }
    }
    const style = doc.createElement("style");
    style.setAttribute("data-hairline-style", "");
    style.textContent = text;
    (root.nodeType === 9 ? doc.head ?? doc.documentElement : root).appendChild(style);
  }
  return __toCommonJS(kernel_exports);
})();
/* /hairline kernel */


  function hairline(fig) {
    var stage = document.createElement('div');
    stage.className = 'how-stage';
    stage.setAttribute('data-hairline', fig.name);
    stage.setAttribute('aria-hidden', 'true');
    box.appendChild(stage);
    HL.inject(document);
    var svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);

    var scrollStep = -1, hoverStep = -1, inside = false, shown = 'rest';
    function want() { return hoverStep >= 0 ? hoverStep : scrollStep; }

    var handle = null;
    // the page picks the pad itself; a real pointer over the drawing wins while it is there
    function apply() {
      if (inside || !handle) return;
      handle.pick(want());
    }

    function mark(v) {
      var n = v === 'rest' ? -1 : parseInt(v, 10) - 1;
      for (var i = 0; i < items.length; i++) items[i].classList.toggle('on', i === n);
    }

    // The figure writes the chosen pad here: "rest", or "01" to "06".
    var read = {
      get textContent() { return shown; },
      set textContent(v) {
        shown = v;
        // let go by a real mouse while a step is still in view: go back to that step, without a flicker
        if (v === 'rest' && !inside && want() >= 0) { setTimeout(apply, 60); return; }
        mark(v);
      }
    };

    handle = fig.mount({ stage: stage, svg: svg, read: read }, fig.range[1]);

    stage.addEventListener('pointerenter', function (e) { if (e.isTrusted) inside = true; });
    stage.addEventListener('pointerleave', function (e) {
      if (!e.isTrusted) return;
      inside = false;
      setTimeout(apply, 60);
    });

    for (var i = 0; i < items.length; i++) (function (i) {
      items[i].addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        hoverStep = i; apply();
      });
      items[i].addEventListener('pointerleave', function () {
        if (hoverStep < 0) return;
        hoverStep = -1; apply();
      });
    })(i);

    // the step in view: the last one whose top has passed three fifths of the way down the screen
    var queued = false;
    function measure() {
      queued = false;
      var line = window.innerHeight * 0.6, s = -1;
      for (var i = 0; i < items.length; i++) if (items[i].getBoundingClientRect().top < line) s = i;
      if (s !== scrollStep) { scrollStep = s; apply(); }
    }
    function onScroll() { if (!queued) { queued = true; requestAnimationFrame(measure); } }
    new IntersectionObserver(function (entries) {
      var near = entries[entries.length - 1].isIntersecting;
      window[near ? 'addEventListener' : 'removeEventListener']('scroll', onScroll, { passive: true });
      window[near ? 'addEventListener' : 'removeEventListener']('resize', onScroll);
      onScroll();
    }, { rootMargin: '200px 0px' }).observe(how);

    requestAnimationFrame(function () {
      box.classList.add('live');
      how.classList.add('live');
    });
  }

  (function () {
    /**
 * Run: one supercar on a lane of six pads, standing on a thin base. The pad under
 * the pointer rises and the car rolls onto it; the pads either side rise less,
 * staggered outwards from it on the 700ms lift curve. The car rolls on a spring,
 * so it sets off gently, and each wheel rides the pad under it: crossing a seam
 * the car leans and climbs the step. Each pad's number is a row of dots along
 * its near edge, one more on each pad, and it goes to the read-out when the pad
 * is chosen. The car is the one bright mark. The slider is the lift, in world units.
 *
 * The pattern: discrete items. Tweens for which pad, a spring for where the car
 * is, a stagger by distance, identity carried by dots, and a hit test on the
 * fixed plane of the pads' resting tops, so a pad rising under the pointer
 * cannot flip the choice.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, proj, prism, put, ringAt, rrect, run, solid,
  spring, stepS, tdone, tset, tval, tween, unproj, disposer, flatDot, mk, place, pointer, register,
} = HL;

const N = 6, PITCH = 47, GAP = 4, PW = 46, PH = 5, BZ = -3, M = 4, STEP = 45;
const FALL = [1, 0.34, 0.1, 0, 0, 0], REST = [0.38, 0.14, 0.04, 0, 0, 0];
const CL = 54, CW = 30, CY = 19, Y0 = CY - CW / 2, YS = CY + CW / 2, WR = 5, WX = [-16.5, 16];
const Z_BODY = 2, Z_BELT = 8, Z_ROOF = 12.6, TOP = PH + Z_ROOF + 3;
// the cabin: its foot on the belt and its roof, as [back, front] along the lane and an inset from the sides.
// A supercar: the cabin sits forward of the middle with a long raked screen and a short nose; the engine deck runs back to a wing.
const FOOT = [-7, 15, 2.2], ROOF = [-1, 4, 7.5], PILLAR = 2.4;
// the rear wing: [back, front] along the car from its tail, its height above the belt, and its inset from the sides
const WING = [0.6, 7.5, 3.6, 1.5];
const LAMP = [6.4, 5.6, 1.4], DOT_Y = PW - 6, DOT_STEP = 7;
const mid = (i) => (i + 0.5) * PITCH;

/** A rounded footprint and its crease ring, as the kernel's rings, with finer corners. */
const round = (x0, y0, x1, y1, r, b) => [rrect(x0, y0, x1, y1, r, 9), rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b), 9)];

/** A disc of radius r standing upright: at(a, b) puts the offset a across and b up into the world. */
function disc(P, r, at) {
  const pts = [];
  for (let k = 0; k < 20; k++) {
    const t = (k / 20) * Math.PI * 2;
    pts.push(P(...at(r * Math.cos(t), r * Math.sin(t))));
  }
  return poly(pts);
}

/** The lane's height under x, given the pads' heights h: each pad's own, with a short ramp over the seam between two. */
function ground(h, x) {
  const f = clamp(x / PITCH - 0.5, 0, N - 1), i = Math.min(Math.floor(f), N - 2);
  const s = clamp(((f - i - 0.5) * PITCH) / (2 * WR) + 0.5, 0, 1);
  return lerp(h[i], h[i + 1], s * s * (3 - 2 * s));
}

/** The car, centred cx along the lane, its rear wheel on a ground at zr and its front wheel at zf. It faces +x, towards the viewer. */
function car(P, front, cx, zr, zf) {
  // the body leans from one wheel to the other: T is P for a point given above the car's own ground
  const slope = (zf - zr) / (WX[1] - WX[0]), g = zr - slope * WX[0];
  const T = (x, y, z) => P(x, y, g + z + slope * (x - cx));
  const [ring, inner] = round(cx - CL / 2, Y0, cx + CL / 2, YS, 5, 1.2);
  // the cabin tapers: a long screen raked back over the bonnet, a shorter one at the back
  const foot = rrect(cx + FOOT[0], Y0 + FOOT[2], cx + FOOT[1], YS - FOOT[2], 4, 6);
  const roof = rrect(cx + ROOF[0], Y0 + ROOF[2], cx + ROOF[1], YS - ROOF[2], 3, 6);
  // a point on the cabin's skin: t up from belt to roof, a along the near side (back to front), or across the screen
  const zt = (t) => lerp(Z_BELT, Z_ROOF, t), yt = (t) => lerp(FOOT[2], ROOF[2], t);
  const side = (a, t) => T(cx + lerp(lerp(FOOT[0], ROOF[0], t) + PILLAR, lerp(FOOT[1], ROOF[1], t) - PILLAR, a), YS - yt(t), zt(t));
  const scr = (a, t) => T(cx + lerp(FOOT[1], ROOF[1], t), lerp(Y0 + yt(t) + PILLAR, YS - yt(t) - PILLAR, a), zt(t));
  const pane = (f) => poly([f(0, 0.24), f(1, 0.24), f(1, 0.82), f(0, 0.82)]);
  const zw = [zr, zf];
  return {
    glass: pane(side) + pane(scr),
    body: prism(T, front, ring, inner, Z_BODY, Z_BELT),
    cabin: poly(hull(ringAt(T, foot, Z_BELT).concat(ringAt(T, roof, Z_ROOF)))),
    roof: open(ringAt(T, run(roof, front), Z_ROOF)),
    // the wing: a flat blade over the tail on two thin posts
    wing: (() => {
      const x0 = cx - CL / 2 + WING[0], x1 = cx - CL / 2 + WING[1], z = Z_BELT + WING[2], y0 = Y0 + WING[3], y1 = YS - WING[3];
      const blade = poly([T(x0, y0, z), T(x1, y0, z), T(x1, y1, z), T(x0, y1, z)]);
      const posts = [y0 + 5, y1 - 5].map((y) => poly([T(x0 + 3, y, Z_BELT), T(x0 + 3, y, z), T(x0 + 4.4, y, z), T(x0 + 4.4, y, Z_BELT)])).join("");
      return posts + blade;
    })(),
    // two lamps on the nose: the end the car drives towards
    lamps: [Y0 + LAMP[0], YS - LAMP[0]].map((y) => disc(T, LAMP[2], (a, b) => [cx + CL / 2, y + a, LAMP[1] + b])).join(""),
    wheels: WX.map((w, k) => disc(P, WR, (a, b) => [cx + w + a, YS, zw[k] + WR + b])),
    hubs: WX.map((w, k) => disc(P, 1.7, (a, b) => [cx + w + a, YS, zw[k] + WR + b])),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;

  // The camera is fitted to the lane with the car lifted over either end, so nothing leaves the frame in any pose.
  const C = Cam(45, 0.5, 1.5);
  fit(C, [
    [-M, -M, BZ], [N * PITCH + M, PW + M, BZ], [N * PITCH + M, -M, BZ], [-M, PW + M, BZ],
    [mid(0) - CL / 2, CY, TOP + 13], [mid(N - 1) + CL / 2, CY, TOP + 13],
  ], 200, 164);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [bRing, bInner] = round(-M, -M, N * PITCH + M, PW + M, 9, 1.4);
  put(solid(g), prism(P, front, bRing, bInner, BZ, 0));

  // the pads, back to front: each a solid and its dots, i + 1 of them
  const pads = [];
  for (let i = 0; i < N; i++) {
    const [ring, inner] = round(i * PITCH + GAP / 2, 0, (i + 1) * PITCH - GAP / 2, PW, 6, 1.6);
    const s = solid(g), dots = [];
    for (let k = 0; k <= i; k++) dots.push(flatDot(s.g, C, 1.9, "dot m"));
    pads.push({ ring, inner, s, dots, h: tween(REST[i]) });
  }

  // the car, painted last: it is always on top of the lane
  const cg = mk("g", {}, g);
  const body = solid(cg);
  const cabin = mk("path", { class: "sil hi" }, cg), roof = mk("path", { class: "nf" }, cg);
  const glass = mk("path", { class: "nf hi" }, cg), lamps = mk("path", { class: "sil" }, cg);
  const wing = mk("path", { class: "sil hi" }, cg);
  const wheels = [0, 1].map(() => mk("path", { class: "sil" }, cg));
  const hubs = [0, 1].map(() => mk("path", { class: "nf lo" }, cg));
  body.sil.classList.add("hi");
  body.cr.classList.add("sil");
  // where the car is: a soft spring, so it eases away from rest and settles without a jolt
  const cx = spring(mid(0), { k: 52, c: 14, eps: 0.03 });

  /** The pad whose resting top holds the point, on a fixed plane a little above the tops; -1 off the lane. */
  function hit([x, y]) {
    const [wx, wy] = unproj(C, x, y, PH + 5);
    if (wx < -M || wx > N * PITCH + M || wy < -14 || wy > PW + 14) return -1;
    return clamp(Math.floor(wx / PITCH), 0, N - 1);
  }

  const B = register(stage, (dt, now) => {
    let moving = stepS(cx, dt);
    const h = pads.map((p) => { if (!tdone(p.h, now)) moving = true; return tval(p.h, now) * lift; });
    pads.forEach((p, i) => {
      const z = PH + h[i];
      put(p.s, prism(P, front, p.ring, p.inner, 0, z));
      p.dots.forEach((el, k) => place(el, P(mid(i) + (k - i / 2) * DOT_STEP, DOT_Y, z)));
    });
    // each wheel rides the lane under it
    const q = car(P, front, cx.x, PH + ground(h, cx.x + WX[0]), PH + ground(h, cx.x + WX[1]));
    put(body, q.body);
    cabin.setAttribute("d", q.cabin);
    roof.setAttribute("d", q.roof);
    glass.setAttribute("d", q.glass);
    lamps.setAttribute("d", q.lamps);
    wing.setAttribute("d", q.wing);
    wheels.forEach((el, k) => el.setAttribute("d", q.wheels[k]));
    hubs.forEach((el, k) => el.setAttribute("d", q.hubs[k]));
    return moving;
  });
  bag.add(B.unregister);

  let act = -1;
  const caption = (a) => (a < 0 ? "rest" : String(a + 1).padStart(2, "0"));
  /** Chooses pad a (-1 lets them settle and sends the car home). The stagger spreads out from the pad chosen, or the one let go. */
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pads.forEach((p, i) => {
      tset(p.h, a < 0 ? REST[i] : FALL[Math.abs(i - a)], now, Math.abs(i - from) * STEP);
    });
    cx.t = mid(Math.max(a, 0));
    read.textContent = caption(a);
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; B.wake(); },
    pick: setActive,
    destroy: bag.dispose,
  };
}

hairline({
  name: "run",
  means: "One supercar on a lane of six pads: the pad under the pointer rises, and the car rolls onto it.",
  rules: [1, 2, 4, 8, 10],
  range: [3, 8, 13],
  tour: null,
  mount,
});

  })();
})();
