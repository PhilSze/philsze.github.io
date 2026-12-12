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
  // Refresh the preference when the browser restores a page from its cache.
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) { preference = stored(); apply(); }
  });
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
      var icon = document.createElement("span");
      icon.className = "ps-theme-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
        '<g class="ps-system"><rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/></g>' +
        '<g class="ps-light"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>' +
        '<path class="ps-dark" d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/></svg>';
      label.appendChild(icon);
      // The order of keyboard focus follows the visible header at each width.
      var small = window.matchMedia && window.matchMedia("(max-width: 720px)");
      function placeControl() {
        var menu = header.querySelector(".menu-toggle");
        header.insertBefore(label, small && small.matches && menu ? menu : null);
      }
      placeControl();
      if (small && small.addEventListener) small.addEventListener("change", placeControl);
      else if (small && small.addListener) small.addListener(placeControl);
    }
    var body = document.body;
    if (body && (body.classList.contains("football-reading") || body.classList.contains("insights-page"))) {
      var progress = document.createElement("progress");
      progress.className = "ps-reading-progress";
      progress.max = 1;
      progress.value = 0;
      progress.setAttribute("aria-hidden", "true");
      body.appendChild(progress);
      function update() {
        var scroller = document.scrollingElement || root;
        var total = scroller.scrollHeight - scroller.clientHeight;
        progress.hidden = total <= 0;
        progress.value = total > 0 ? Math.max(0, Math.min(1, scroller.scrollTop / total)) : 0;
      }
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      window.addEventListener("pageshow", update);
      // Filtering Insights or opening the mobile menu changes the page height.
      if (window.ResizeObserver) new ResizeObserver(update).observe(body);
      update();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
  else ready();
})();
