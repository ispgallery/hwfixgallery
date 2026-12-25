/* Bootstrap, hash router, search UI, and delegated events. */
import { state } from "./state.js";
import { ic, I, esc, showToast, hooks } from "./util.js";
import { lsGet, lsSet, ssGet, ssSet, getRecents, toggleFav } from "./storage.js";
import {
  applyCore, loadBrandData, findBrand, findModel, findIssue, findComponent,
  findSolution
} from "./data.js";
import { prepItem, searchItems, hrefFor } from "./search.js";
import {
  view, renderHome, renderBrand, renderModel, renderBrandError, renderIssueIndex,
  renderIssue, renderCompat, renderComponents, renderComponent, renderSolution, renderVideos,
  wakeSync, toggleWake
} from "./views.js";
import { openLightbox, closeLightbox, setStage } from "./lightbox.js";
import { cancelSave, beginSave, confirmSave, refreshSaveBox, removeSaved } from "./offline.js";

"use strict";

document.addEventListener("error", function (e) {
  var t = e.target;
  if (!t || t.tagName !== "IMG") return;
  if (!/\b(photo-img|lb-img)\b/.test(t.className || "")) return;
  if (t.dataset.full && !t.dataset.fbFull && t.getAttribute("src") !== t.dataset.full) {
    t.dataset.fbFull = "1";
    t.src = t.dataset.full;
    return;
  }
  if (t.dataset.fb) return;
  t.dataset.fb = "1";
  t.classList.add("img-broken");
  t.alt = (t.alt || "Photo") + " — image unavailable";
  t.src = "assets/img-unavailable.svg";
}, true);

export function copyText(text) {
  function done() { showToast("Copied " + text); }
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done).catch(fallback);
    return;
  }
  fallback();
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { showToast("Couldn’t copy"); }
    ta.remove();
  }
}
export function shareLink() {
  var url = location.href;
  if (navigator.share) {
    navigator.share({ title: document.title, url: url }).catch(function (e) {
      if (e && e.name === "AbortError") return;
      copyText(url);
    });
    return;
  }
  copyText(url);
}

export function replaceHash(hash) {
  var cur = location.hash || "#/";
  if (cur === hash) return;
  try { history.replaceState(history.state, "", hash); } catch (e) {}
}

function loadAllBrands(done) {
  var pending = state.CATALOG.filter(function (b) { return !state.BRAND_FILES[b.id] && !state.FAILED_BRANDS[b.id]; });
  if (!pending.length) { done(); return; }
  var left = pending.length;
  pending.forEach(function (b) {
    loadBrandData(b.id, function () { left--; if (!left) done(); });
  });
}

export function route() {
  if (state.saveRun) cancelSave(true);
  var parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  var bench = (parts[0] === "b" && parts.length >= 3) || parts[0] === "solution" || (parts[0] === "components" && parts.length >= 2);
  wakeSync(bench);
  closeLightbox(true);
  closeSearch();
  if (searchInput.value) { searchInput.value = ""; searchField.classList.remove("has-value"); }
  var home = !parts.length;
  document.documentElement.classList.toggle("is-home", home);
  if (!home) placeSearch(false);
  window.scrollTo(0, 0);
  state.routeNotice = "";
  if (!parts.length) return renderHome();

  if (parts[0] === "issue") {
    if (parts.length === 1) return renderIssueIndex();
    var issue = findIssue(parts[1]);
    if (!issue) {
      state.routeNotice = "We couldn’t find ‘" + parts[1] + "’ — showing Home";
      replaceHash("#/");
      document.documentElement.classList.add("is-home");
      return renderHome();
    }
    view.innerHTML = '<div class="empty" style="margin-top:24px">Loading solutions…</div>';
    loadAllBrands(function () { renderIssue(issue); });
    return;
  }
  if (parts[0] === "videos") return renderVideos();
  if (parts[0] === "compat") {
    var ok = renderCompat(parts[1] || "");
    if (ok === false) {
      state.routeNotice = "We couldn’t find ‘" + parts[1] + "’ — showing compatibility";
      replaceHash("#/compat");
      return renderCompat("");
    }
    return;
  }
  if (parts[0] === "components") {
    if (parts.length === 1) return renderComponents("");
    var comp = findComponent(parts[1]);
    if (comp) return renderComponent(comp);
    var kind = (state.COMPONENTS.kinds || []).filter(function (k) { return k.id === parts[1]; })[0];
    if (kind) return renderComponents(kind.id);
    state.routeNotice = "We couldn’t find ‘" + parts[1] + "’ — showing components";
    replaceHash("#/components");
    return renderComponents("");
  }
  if (parts[0] === "solution") {
    var sid = parts[1];
    var brandId = state.SOLUTION_BRAND[sid];
    if (!sid || !brandId) {
      state.routeNotice = "We couldn’t find that solution — showing Home";
      replaceHash("#/");
      document.documentElement.classList.add("is-home");
      return renderHome();
    }
    if (state.FAILED_BRANDS[brandId]) return renderBrandError(findBrand(brandId) || { id: brandId, name: brandId });
    if (!state.BRAND_FILES[brandId]) { loadBrandData(brandId, route); return; }
    var sol = findSolution(sid);
    if (!sol) {
      state.routeNotice = "We couldn’t find that solution — showing Home";
      replaceHash("#/");
      document.documentElement.classList.add("is-home");
      return renderHome();
    }
    return renderSolution(sol);
  }
  if (parts[0] !== "b") {
    state.routeNotice = "We couldn’t find that page — showing Home";
    replaceHash("#/");
    document.documentElement.classList.add("is-home");
    return renderHome();
  }
  var brand = findBrand(parts[1]);
  if (!brand) {
    state.routeNotice = "We couldn’t find ‘" + parts[1] + "’ — showing Home";
    replaceHash("#/");
    document.documentElement.classList.add("is-home");
    return renderHome();
  }
  if (state.FAILED_BRANDS[brand.id]) return renderBrandError(brand);
  if (!state.BRAND_FILES[brand.id]) { loadBrandData(brand.id, route); return; }
  brand = findBrand(brand.id);
  if (parts.length === 2) return renderBrand(brand);
  var model = findModel(brand, parts[2]);
  if (model) {
    var missing = (model.solutions || []).some(function (id) { return !state.SOLUTIONS[id]; });
    if (missing) {
      loadAllBrands(function () { renderModel(findBrand(brand.id), findModel(findBrand(brand.id), model.id)); });
      return;
    }
  }
  if (!model) {
    state.routeNotice = "We couldn’t find ‘" + parts[2] + "’ — showing " + brand.name;
    replaceHash("#/b/" + brand.id);
    return renderBrand(brand);
  }
  return renderModel(brand, model);
}
window.addEventListener("hashchange", route);

var searchWrap = document.getElementById("searchWrap");
var searchField = document.getElementById("searchField");
var searchInput = document.getElementById("searchInput");
var searchResults = document.getElementById("searchResults");
var searchClear = document.getElementById("searchClear");
var hdrSearch = document.getElementById("hdrSearch");
hooks.placeSearch = placeSearch;

export function placeSearch(home) {
  var slot = home ? document.getElementById("heroSearch") : hdrSearch;
  if (!slot) return;
  searchWrap.classList.toggle("lg", !!home);
  searchInput.placeholder = home ? "Model, code, issue, part — A12, SM-A125F, backlight" : "Search models, issues, parts";
  if (searchWrap.parentNode !== slot) slot.appendChild(searchWrap);
}
var searchHits = [], searchActive = -1;
export function closeSearch() {
  searchResults.hidden = true; searchResults.innerHTML = "";
  searchHits = []; searchActive = -1;
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
}
export function openResults(html) {
  searchResults.innerHTML = html;
  searchResults.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
}
export function setSearchActive(i) {
  searchActive = i;
  searchResults.querySelectorAll("a[data-hit]").forEach(function (a, j) {
    a.classList.toggle("active", j === i);
    a.setAttribute("aria-selected", j === i ? "true" : "false");
  });
  if (i >= 0) {
    searchInput.setAttribute("aria-activedescendant", "sr-" + i);
    var el = document.getElementById("sr-" + i);
    if (el) el.scrollIntoView({ block: "nearest" });
  } else searchInput.removeAttribute("aria-activedescendant");
}
export function loadSearchData(cb) {
  if (state.searchState === 2) { if (cb) cb(); return; }
  if (cb) state.searchWaiters.push(cb);
  if (state.searchState === 1) return;
  state.searchState = 1;
  fetch("data/search.json").then(function (r) { return r.json(); }).then(function (d) {
    state.ALL_ITEMS = (d.items || []).map(prepItem);
    state.searchState = 2;
    var w = state.searchWaiters; state.searchWaiters = [];
    w.forEach(function (f) { f(); });
  }).catch(function () {
    state.searchState = 0;
    var w = state.searchWaiters; state.searchWaiters = [];
    w.forEach(function (f) { f(true); });
  });
}
export function hitHtml(h, i) {
  var e = h.e;
  var kind = e.kind || "model";
  var meta = (e.bn ? esc(e.bn) : esc(kind)) + (h.matchedCode ? ' · <span class="mono">' + esc(h.matchedCode) + "</span>" : (e.meta ? " · " + esc(e.meta) : ""));
  return '<a class="hit" href="' + esc(hrefFor(e)) + '" role="option" id="sr-' + i + '" data-hit="' + i + '" aria-selected="false">' +
    '<span class="hit-kind ' + esc(kind) + '">' + esc(kind) + "</span>" +
    '<span class="hit-main"><span class="hit-name">' + esc(e.n) + '</span><span class="hit-meta">' + meta + "</span></span>" +
    '<span class="chev">' + ic(I.chevR, "sm") + "</span></a>";
}
export function runSearch() {
  var raw = searchInput.value, q = raw.trim();
  searchField.classList.toggle("has-value", raw.length > 0);
  if (!q) { closeSearch(); return; }
  if (state.searchState !== 2) {
    if (q.length >= 2) openResults('<div class="results-note">Loading search…</div>');
    loadSearchData(function (failed) {
      if (failed) openResults('<div class="results-note">Search couldn’t load. Check your connection.</div>');
      else runSearch();
    });
    return;
  }
  if (q.length === 1) { searchHits = []; searchActive = -1; openResults('<div class="results-note">Type 2 or more characters</div>'); return; }
  var all = searchItems(raw);
  searchHits = all.slice(0, 8);
  searchActive = -1;
  searchInput.removeAttribute("aria-activedescendant");
  if (!all.length) {
    openResults('<div class="results-note">No match for ‘' + esc(q) + "’. Try a model code, issue name, or fewer characters.</div>");
    return;
  }
  openResults(searchHits.map(hitHtml).join("") + (all.length > 8 ? '<div class="results-more">Showing 8 of ' + all.length + " — keep typing</div>" : ""));
}
searchInput.addEventListener("focus", function () { loadSearchData(null); });
searchInput.addEventListener("input", runSearch);
searchClear.addEventListener("click", function (e) {
  e.preventDefault();
  searchInput.value = ""; runSearch(); searchInput.focus();
});
searchInput.addEventListener("keydown", function (e) {
  var open = !searchResults.hidden && searchHits.length;
  if (e.key === "ArrowDown" && open) { e.preventDefault(); setSearchActive((searchActive + 1) % searchHits.length); }
  else if (e.key === "ArrowUp" && open) { e.preventDefault(); setSearchActive((searchActive - 1 + searchHits.length) % searchHits.length); }
  else if (e.key === "Enter") {
    var a = searchResults.querySelector("a[data-hit='" + (searchActive >= 0 ? searchActive : 0) + "']");
    if (open && a) { e.preventDefault(); a.click(); }
  } else if (e.key === "Escape") {
    if (!searchResults.hidden) closeSearch(); else { searchInput.value = ""; runSearch(); }
  }
});
searchResults.addEventListener("click", function (e) {
  if (e.target.closest("a[data-hit]")) {
    searchInput.value = ""; searchField.classList.remove("has-value");
    closeSearch(); searchInput.blur();
  }
});
document.addEventListener("click", function (e) { if (!searchWrap.contains(e.target)) closeSearch(); });

document.querySelector(".skip-link").addEventListener("click", function (e) {
  e.preventDefault();
  view.focus();
});

view.addEventListener("click", function (e) {
  var t = e.target;
  var lb = t.closest("[data-lb]");
  if (lb) { openLightbox(state.stage.items, state.stage.index); return; }
  var st = t.closest("[data-stage]");
  if (st) { setStage(parseInt(st.getAttribute("data-stage"), 10)); return; }
  if (t.closest("[data-clear-recent]")) { lsSet("hwfg.recent", []); renderHome(); return; }
  var copyBtn = t.closest("[data-copy]");
  if (copyBtn) { copyText(copyBtn.getAttribute("data-copy")); return; }
  var favBtn = t.closest("[data-fav]");
  if (favBtn) { toggleFav(favBtn); return; }
  if (t.closest("[data-wake]")) { toggleWake(); return; }
  if (t.closest("[data-share]")) { shareLink(); return; }
  if (t.closest("[data-save-start]")) { beginSave(t.closest(".savebox")); return; }
  if (t.closest("[data-save-go]")) { confirmSave(); return; }
  if (t.closest("[data-save-cancel]")) { cancelSave(true); refreshSaveBox(); return; }
  if (t.closest("[data-save-remove]")) { removeSaved(t.closest(".savebox")); return; }
  var close = t.closest("[data-notice-close]");
  if (close) { var n = close.closest(".notice"); if (n) n.remove(); return; }
  var retry = t.closest("[data-retry-brand]");
  if (retry) {
    delete state.FAILED_BRANDS[retry.getAttribute("data-retry-brand")];
    route();
  }
});

var installVisits = (function () {
  if (ssGet("hwfg.sess")) return +lsGet("hwfg.visits", 1) || 1;
  ssSet("hwfg.sess", "1");
  var n = (+lsGet("hwfg.visits", 0) || 0) + 1;
  lsSet("hwfg.visits", n);
  return n;
})();
export function isStandalone() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
}
export function isIosSafari() {
  var ua = navigator.userAgent || "";
  var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua);
}
var installTimer = null;
export function syncInstall() {
  var el = document.getElementById("installHint");
  if (!el) return;
  var mode = state.installEvt ? "prompt" : (isIosSafari() ? "ios" : "");
  var ok = mode && !isStandalone() && !lsGet("hwfg.install", "") &&
    document.documentElement.classList.contains("is-home") &&
    (installVisits >= 2 || getRecents().length > 0);
  clearTimeout(installTimer);
  if (!ok) { el.hidden = true; return; }
  if (!el.hidden && el.getAttribute("data-mode") === mode) return;
  installTimer = setTimeout(function () {
    document.getElementById("installText").textContent = mode === "prompt"
      ? "Add it to your home screen for one-tap access and offline use."
      : "Tap Share, then Add to Home Screen.";
    document.getElementById("installGo").hidden = mode !== "prompt";
    el.setAttribute("data-mode", mode);
    el.hidden = false;
  }, 1200);
}
window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); state.installEvt = e; syncInstall(); });
window.addEventListener("appinstalled", function () { state.installEvt = null; lsSet("hwfg.install", "done"); syncInstall(); });
window.addEventListener("hashchange", syncInstall);
document.getElementById("installX").addEventListener("click", function () { lsSet("hwfg.install", "dismissed"); syncInstall(); });
document.getElementById("installGo").addEventListener("click", function () {
  var ev = state.installEvt;
  if (!ev) return;
  state.installEvt = null;
  try {
    ev.prompt();
    ev.userChoice.then(function (c) { lsSet("hwfg.install", c && c.outcome === "accepted" ? "done" : "dismissed"); syncInstall(); }).catch(function () { syncInstall(); });
  } catch (e) { syncInstall(); }
});

function bootWith(res) {
  applyCore(res[0], res[1], res[2], res[3]);
  state.booted = true;
  route();
  syncInstall();
  setTimeout(function () { loadSearchData(null); }, 800);
}

(window.__corePrefetch || Promise.all([
  fetch("data/index.json").then(function (r) { return r.json(); }),
  fetch("data/issues.json").then(function (r) { return r.json(); }),
  fetch("data/compat.json").then(function (r) { return r.json(); }),
  fetch("data/components.json").then(function (r) { return r.json(); })
])).then(function (res) {
  if (!res[0]) throw new Error("index missing");
  bootWith(res);
}).catch(function (e) {
  console.error("Gallery data failed to load", e);
  view.innerHTML = '<div class="empty" role="alert" style="margin-top:24px">' + ic(I.wifi) + "<strong>Couldn’t load the gallery</strong>Check your connection and reload.</div>";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("Service worker registration failed", e); });
  });
}
var offlineBar = document.getElementById("offlineBar");
export function syncOnline() { offlineBar.hidden = navigator.onLine; }
window.addEventListener("online", syncOnline);
window.addEventListener("offline", syncOnline);
syncOnline();
