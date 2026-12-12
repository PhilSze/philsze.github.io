/* Appearance only: no network request, analytics or campaign data. */
(function () {
  "use strict";
  var root = document.documentElement;
  var key = "ps.appearance.v1";
  var media = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var select = null;
  function normalize(value) { return value === "dark" || value === "light" ? value : "system"; }
  function stored() { try { return normalize(window.localStorage.getItem(key)); } catch (_) { return "system"; } }
  var preference = stored();
  function apply() {
    var resolved = preference === "system" ? (media && media.matches ? "dark" : "light") : preference;
    root.setAttribute("data-theme", resolved);
    root.setAttribute("data-theme-preference", preference);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#111b19" : "#173d3a");
    if (select) select.value = preference;
  }
  function choose(value) {
    preference = normalize(value);
    try {
      if (preference === "system") window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, preference);
    } catch (_) { /* The choice remains active for this page. */ }
    apply();
  }
  function onSystemChange() { if (preference === "system") apply(); }
  if (media) {
    if (typeof media.addEventListener === "function") media.addEventListener("change", onSystemChange);
    else if (typeof media.addListener === "function") media.addListener(onSystemChange);
  }
  window.addEventListener("storage", function (event) {
    if (event.key === key || event.key === null) { preference = stored(); apply(); }
  });
  apply();
  function ready() {
    var header = document.querySelector(".site-header");
    var en = (root.lang || "").toLowerCase().indexOf("en") === 0;
    if (header && !header.querySelector(".ps-theme-control")) {
      var label = document.createElement("label");
      label.className = "ps-theme-control";
      var title = document.createElement("span");
      title.className = "ps-theme-label";
      title.textContent = en ? "Appearance" : "Apparence";
      select = document.createElement("select");
      select.name = "appearance";
      [["system", en ? "System" : "Système"], ["light", en ? "Light" : "Clair"], ["dark", en ? "Dark" : "Sombre"]].forEach(function (item) {
        var option = document.createElement("option");
        option.value = item[0];
        option.textContent = item[1];
        select.appendChild(option);
      });
      select.value = preference;
      select.addEventListener("change", function () { choose(select.value); });
      label.appendChild(title);
      label.appendChild(select);
      header.appendChild(label);
    }
    var body = document.body;
    if (body && (body.classList.contains("football-reading") || body.classList.contains("insights-page"))) {
      var progress = document.createElement("progress");
      progress.className = "ps-reading-progress";
      progress.max = 1;
      progress.value = 0;
      progress.setAttribute("aria-hidden", "true");
      body.appendChild(progress);
      var pending = false;
      function update() {
        pending = false;
        var scroller = document.scrollingElement || root;
        var total = scroller.scrollHeight - scroller.clientHeight;
        progress.hidden = total <= 0;
        progress.value = total > 0 ? Math.max(0, Math.min(1, scroller.scrollTop / total)) : 0;
      }
      function schedule() {
        if (pending) return;
        pending = true;
        if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(update);
        else update();
      }
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      window.addEventListener("pageshow", schedule);
      update();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
  else ready();
})();
