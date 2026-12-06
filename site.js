/* PlaceLAB subpages — language toggle, menu, reveal. Shared by every subpage. */
(function () {
  "use strict";
  var html = document.documentElement, btn = document.getElementById("langBtn");
  function setLang(l) {
    html.dataset.lang = l; html.lang = l;
    if (btn) btn.textContent = l === "ko" ? "EN" : "한국어";
    try { localStorage.setItem("pl_lang", l); } catch (e) {}
  }
  var q = new URLSearchParams(location.search).get("lang"), saved = null;
  try { saved = localStorage.getItem("pl_lang"); } catch (e) {}
  // English by default; remember a choice made via ?lang= or the button
  setLang(q === "en" || q === "ko" ? q : saved || "en");
  if (btn) btn.addEventListener("click", function () { setLang(html.dataset.lang === "ko" ? "en" : "ko"); });

  var burger = document.getElementById("burger"), menu = document.getElementById("menu");
  function closeMenu() { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  }

  var rvs = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add("in"); });
})();
