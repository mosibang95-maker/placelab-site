/* PlaceLAB home — interactions. Vanilla, no dependencies. */
(function () {
  "use strict";
  var html = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;

  /* ── language (same storage key as the subpages) ── */
  var langBtn = document.getElementById("langBtn");
  function setLang(l) {
    html.dataset.lang = l; html.lang = l;
    langBtn.textContent = l === "ko" ? "EN" : "한국어";
    try { localStorage.setItem("pl_lang", l); } catch (e) {}
    requestAnimationFrame(fitSwaps);
  }
  var q = new URLSearchParams(location.search).get("lang"), saved = null;
  try { saved = localStorage.getItem("pl_lang"); } catch (e) {}

  /* ── menu ── */
  var burger = document.getElementById("burger"), menu = document.getElementById("menu");
  function closeMenu() { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
  burger.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ── hero word swap: pill resizes to fit each word ── */
  var swaps = Array.from(document.querySelectorAll(".swap"));
  function fitSwap(s) {
    var inner = s.firstElementChild; if (!inner || !s.offsetParent) return;
    var cs = getComputedStyle(s);
    s.style.width = (inner.scrollWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) * 2) + "px";
  }
  function fitSwaps() { swaps.forEach(fitSwap); }
  function nextWord() {
    swaps.forEach(function (s) {
      var w = s.dataset.words.split("|"), cur = w.indexOf(s.textContent.trim());
      var span = document.createElement("span"); span.className = "anim"; span.textContent = w[(cur + 1) % w.length];
      s.replaceChildren(span); fitSwap(s);
    });
  }

  setLang(q === "en" || q === "ko" ? q : saved || "en");
  langBtn.addEventListener("click", function () { setLang(html.dataset.lang === "ko" ? "en" : "ko"); });
  if (document.fonts) document.fonts.ready.then(fitSwaps);
  window.addEventListener("resize", fitSwaps);
  if (!still) setInterval(function () { if (!document.hidden) nextWord(); }, 2200);

  /* ── floating icons follow the pointer (parallax) ── */
  var icons = document.querySelectorAll(".fi");
  if (fine && !still && icons.length) {
    window.addEventListener("pointermove", function (e) {
      if (window.scrollY > window.innerHeight) return;
      var x = e.clientX / window.innerWidth - .5, y = e.clientY / window.innerHeight - .5;
      icons.forEach(function (im) { var d = +im.dataset.depth; im.style.translate = (x * d).toFixed(1) + "px " + (y * d).toFixed(1) + "px"; });
    }, { passive: true });
  }

  /* ── bento cards: soft 3D tilt toward the pointer ── */
  if (fine && !still) {
    document.querySelectorAll("a.card").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = "translate(-4px,-4px) perspective(900px) rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 6).toFixed(2) + "deg)";
      });
      c.addEventListener("pointerleave", function () { c.style.transform = ""; });
    });
  }

  /* ── dot globe inside the bento tile ── */
  var cv = document.getElementById("globe");
  if (cv && cv.getContext) {
    var ctx = cv.getContext("2d"), W = 0, H = 0, R = 0, cx0 = 0, cy0 = 0;
    var N = 700, pts = [];
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * rad, y, Math.sin(th) * rad]);
    }
    function ll(lat, lon) { var a = lat * Math.PI / 180, b = lon * Math.PI / 180; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]; }
    var HQ = ll(37.88, 127.73);
    var pins = [
      { p: HQ, c: "#FF5A4E", big: 1 },
      { p: ll(47.92, 106.92), c: "#9D7CF4", big: 1 },
      { p: ll(14.6, 120.98), c: "#FFB547", big: 1 }
    ];
    /* TAPA TOPIK language regions (zh, id, ja, th, uk, uz, vi; mn and fil share the pins above) */
    [[39.9, 116.4], [-6.2, 106.85], [35.68, 139.69], [13.75, 100.5], [50.45, 30.52], [41.3, 69.24], [21.03, 105.85]]
      .forEach(function (a) { pins.push({ p: ll(a[0], a[1]), c: "#1FB5A3", big: 0 }); });
    function slerp(a, b, t) {
      var d = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), s = Math.sin(d);
      if (s < 1e-6) return a;
      var k1 = Math.sin((1 - t) * d) / s, k2 = Math.sin(t * d) / s;
      return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
    }
    var arcs = pins.slice(1).map(function (pin) {
      var seg = [];
      for (var t = 0; t <= 1.0001; t += 1 / 36) { var v = slerp(HQ, pin.p, t), h = 1 + Math.sin(Math.PI * t) * 0.16; seg.push([v[0] * h, v[1] * h, v[2] * h]); }
      return { seg: seg, c: pin.c, off: Math.random() };
    });
    var rotY = -2.1, rotX = 0.5, vel = still ? 0 : 0.00012, drag = null, visible = true, last = 0;
    function resize() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * 0.52; cx0 = W * 0.68; cy0 = H * 0.42;
      draw(0);
    }
    function proj(v) {
      var cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      var x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy;
      return [cx0 + x * R, cy0 - (v[1] * cx - z * sx) * R, v[1] * sx + z * cx];
    }
    function draw(time) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = proj(pts[i]), z = p[2];
        ctx.fillStyle = "rgba(244,241,234," + (z > 0 ? 0.25 + z * 0.6 : 0.07).toFixed(3) + ")";
        var s = z > 0 ? 1 + z * 1.2 : 0.8;
        ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }
      arcs.forEach(function (arc) {
        ctx.lineWidth = 1.3; ctx.strokeStyle = arc.c; ctx.globalAlpha = .7; ctx.beginPath();
        var on = false;
        arc.seg.forEach(function (v) { var p = proj(v); if (p[2] > -0.1) { if (on) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); on = true; } } else on = false; });
        ctx.stroke(); ctx.globalAlpha = 1;
        var t = ((time / 2400) + arc.off) % 1, pp = proj(arc.seg[Math.floor(t * (arc.seg.length - 1))]);
        if (pp[2] > 0) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(pp[0], pp[1], 2, 0, 7); ctx.fill(); }
      });
      pins.forEach(function (pin) {
        var p = proj(pin.p); if (p[2] < 0.05) return;
        var r = pin.big ? 4.5 : 3, pulse = still ? 0 : (time / 1400) % 1;
        ctx.fillStyle = pin.c; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
        if (pin.big) { ctx.strokeStyle = pin.c; ctx.globalAlpha = 1 - pulse; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1], r + pulse * 14, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      });
    }
    function loop(t) {
      if (visible && !document.hidden) {
        if (!drag) { rotY += vel * Math.min(50, t - last || 16); if (!still) vel += (0.00012 - vel) * 0.02; }
        draw(t);
      }
      last = t;
      if (!still) requestAnimationFrame(loop);
    }
    cv.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, t: performance.now() }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dr = (e.clientX - drag.x) * 0.008, now = performance.now();
      vel = dr / Math.max(8, now - drag.t); rotY += dr; drag.x = e.clientX; drag.t = now;
      if (still) draw(0);
    });
    function end() { drag = null; if (still) vel = 0; }
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(loop);
  }

  /* ── reveal + counters ── */
  function count(el) {
    var to = +el.dataset.to, suf = el.dataset.suffix || "", t0 = null;
    if (still) return;
    function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1200); k = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(to * k).toLocaleString("en-US") + (k === 1 ? suf : ""); if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  var rvs = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        e.target.querySelectorAll(".count").forEach(count);
        if (e.target.classList.contains("count")) count(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add("in"); });
})();
