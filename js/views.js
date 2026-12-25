/* Page chrome and every hash-route view. */
import { state } from "./state.js";
import { ic, I, esc, hashFor, plural, showToast, hooks } from "./util.js";
import { lsGet, lsSet, getRecents, getFavs, isFav, pushRecent } from "./storage.js";
import {
  findBrand, findModel, findIssue, findCompat, findComponent, findSolution,
  findCompatType, findKind, solutionsForModel, compatForModel, componentsForModel,
  modelCrumbs, issueName, typeName, kindName, modelHref
} from "./data.js";
import { sq, searchWords, nameSuffixes } from "./search.js";
import { stageHtml } from "./lightbox.js";
import { saveBoxHtml } from "./offline.js";

export var view = document.getElementById("view");

export function setTitle(t) { document.title = t ? t + " - HW Fix Gallery" : "HW Fix Gallery"; }

export function noticeHtml() {
  if (!state.routeNotice) return "";
  var h = '<div class="notice" role="status">' + ic(I.info) + "<span>" + esc(state.routeNotice) +
    '</span><button type="button" data-notice-close aria-label="Dismiss">' + ic(I.x) + "</button></div>";
  state.routeNotice = "";
  return h;
}

export function headHtml(crumbs, titleHtml, sub, opts) {
  opts = opts || {};
  var c = "";
  if (crumbs && crumbs.length) {
    c = '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + crumbs.map(function (it, i) {
      var last = i === crumbs.length - 1, parent = i === crumbs.length - 2;
      if (last) return '<li><span aria-current="page">' + esc(it.label) + "</span></li>";
      return '<li' + (parent ? ' class="parent"' : "") + '><a href="' + it.href + '"' + (parent ? ' class="back"' : "") + ">" +
        (parent ? ic(I.chevL, "sm") : "") + esc(it.label) + "</a></li>";
    }).join("") + "</ol></nav>";
  }
  return noticeHtml() + c + '<div class="page-head"><div class="title-row"><h1 class="title">' + titleHtml + "</h1>" + (opts.actions || "") + "</div>" +
    (sub ? '<p class="sub">' + sub + "</p>" : "") + (opts.below || "") + "</div>";
}

export function titleActs(type, id, name, href, meta, code) {
  var on = isFav(type, id);
  var h = '<div class="title-acts">';
  if (code) h += '<button type="button" class="iconbtn" data-copy="' + esc(code) + '" aria-label="Copy ' + esc(code) + '">' + ic(I.copy) + "</button>";
  h += '<button type="button" class="iconbtn" data-fav data-t="' + esc(type) + '" data-id="' + esc(id) + '" data-n="' + esc(name) + '" data-href="' + esc(href) + '" data-meta="' + esc(meta || "") + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + (on ? "Unpin " : "Pin ") + esc(name) + '">' + ic(I.star, "star") + "</button>";
  if (wakeSupported()) h += '<button type="button" class="iconbtn" data-wake aria-pressed="' + (state.wakeWanted ? "true" : "false") + '" aria-label="Keep screen awake">' + ic(I.sun) + "</button>";
  h += '<button type="button" class="iconbtn" data-share aria-label="Share link">' + ic(I.share) + "</button></div>";
  return h;
}

export function favChipsHtml() {
  var favs = getFavs();
  if (!favs.length) return "";
  return '<div class="sec"><h2>Favourites</h2></div><div class="chips">' + favs.map(function (x) {
    return '<a class="chip" href="' + esc(x.href || "#/") + '">' + esc(x.n) + (x.meta ? "<small>" + esc(x.meta) + "</small>" : "") + "</a>";
  }).join("") + "</div>";
}

export function videoBrandId(v) {
  return (v && (v.brand || state.SOLUTION_BRAND[v.id])) || "";
}
export function videoBrandLabel(id) {
  var b = findBrand(id);
  if (b && b.name) return b.name;
  if (!id) return "Other";
  return id.charAt(0).toUpperCase() + id.slice(1);
}
export function videoBrandFolders(vids) {
  var counts = {};
  (vids || []).forEach(function (v) {
    var id = videoBrandId(v);
    if (!id) return;
    counts[id] = (counts[id] || 0) + 1;
  });
  var seen = {};
  var folders = [];
  (state.CATALOG || []).forEach(function (b) {
    if (!counts[b.id]) return;
    folders.push({ id: b.id, name: b.name || videoBrandLabel(b.id), count: counts[b.id] });
    seen[b.id] = 1;
  });
  Object.keys(counts).forEach(function (id) {
    if (seen[id]) return;
    folders.push({ id: id, name: videoBrandLabel(id), count: counts[id] });
  });
  return folders;
}
export function videoFixesHtml() {
  var vids = state.VIDEOS || [];
  if (!vids.length) return "";
  var filter = state.videoBrandFilter || "";
  var folders = videoBrandFolders(vids);
  var shown = filter ? vids.filter(function (v) { return videoBrandId(v) === filter; }).length : vids.length;
  var html = '<div class="sec" id="videoFixes"><h2>Video Fixes</h2><span class="aside" id="videoCount">' + shown + "</span></div>";
  html += '<div class="chips vfolders" role="group" aria-label="Filter videos by brand">';
  html += '<button type="button" class="chip" data-video-brand="" aria-pressed="' + (!filter ? "true" : "false") + '">All (' + vids.length + ")</button>";
  html += folders.map(function (f) {
    return '<button type="button" class="chip" data-video-brand="' + esc(f.id) + '" aria-pressed="' + (filter === f.id ? "true" : "false") + '">' +
      esc(f.name) + " (" + f.count + ")</button>";
  }).join("");
  html += '</div><div class="vgrid" id="videoGrid">' +
    vids.map(function (v) {
      var brand = videoBrandId(v);
      var hide = filter && brand !== filter;
      return '<a class="vcard" href="' + esc(v.href || hashFor("solution", v.id)) + '" data-brand="' + esc(brand) + '"' + (hide ? " hidden" : "") + ">" +
        '<span class="vthumb"><img src="' + esc(v.poster) + '" alt="" width="180" height="320" loading="lazy" decoding="async">' +
        (v.duration ? '<span class="vdur">' + esc(v.duration) + "</span>" : "") + "</span>" +
        '<span class="vbody"><b>' + esc(v.title) + '</b><span class="badge reel">' + esc(issueName(v.issue) || "Reel") + "</span></span></a>";
    }).join("") + "</div>";
  return html;
}
export function applyVideoBrandFilter() {
  var filter = state.videoBrandFilter || "";
  var cards = view.querySelectorAll("#videoGrid .vcard");
  if (!cards.length) return;
  var vis = 0;
  cards.forEach(function (c) {
    var ok = !filter || c.getAttribute("data-brand") === filter;
    c.hidden = !ok;
    if (ok) vis++;
  });
  var count = document.getElementById("videoCount");
  if (count) count.textContent = String(vis);
  view.querySelectorAll("[data-video-brand]").forEach(function (x) {
    x.setAttribute("aria-pressed", (x.getAttribute("data-video-brand") || "") === filter ? "true" : "false");
  });
}
export function mountVideoBrandFilter() {
  var root = view.querySelector(".vfolders");
  if (!root) return;
  root.querySelectorAll("[data-video-brand]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.videoBrandFilter = b.getAttribute("data-video-brand") || "";
      applyVideoBrandFilter();
    });
  });
  applyVideoBrandFilter();
}
export function renderVideos() {
  setTitle("Video Fixes");
  view.innerHTML = headHtml([{ label: "Home", href: "#/" }, { label: "Video Fixes" }], "Video Fixes", "Watch the repair reels on this page. Community / Reel cards.") +
    videoFixesHtml();
  mountVideoBrandFilter();
}
export function videoStageHtml(s) {
  var v = s.video || {};
  return '<div class="vstage"><video class="vplayer" controls playsinline preload="metadata" poster="' + esc(v.poster || "") + '" aria-label="' + esc(s.title) + '">' +
    '<source src="' + esc(v.src || "") + '" type="video/mp4"></video>' +
    (v.duration ? '<p class="vcap">' + esc(v.duration) + " · plays in the gallery</p>" : "") + "</div>";
}

export function renderHome() {
  setTitle("");
  var html = noticeHtml() + '<section class="hero"><h1>Every hardware fix, on the bench.</h1>' +
    '<p>Search <span id="modelTotal">' + state.TOTAL_MODELS.toLocaleString("en-US") + "</span> starter models, issues, compatible parts, and board components. Works offline after the first visit.</p>" +
    '<div class="hero-search" id="heroSearch"></div>' +
    '<p class="starter">Starter catalogue for layout and search. Replace the JSON under data/ with verified bench notes.</p></section>';
  html += videoFixesHtml();
  html += favChipsHtml();
  var recents = getRecents();
  if (recents.length) {
    html += '<div class="sec"><h2>Recent</h2><button type="button" class="linkbtn" data-clear-recent>Clear</button></div>' +
      '<div class="chips">' + recents.map(function (x) {
        return '<a class="chip" href="' + esc(x.href || "#/") + '">' + esc(x.n) + (x.meta ? "<small>" + esc(x.meta) + "</small>" : "") + "</a>";
      }).join("") + "</div>";
  }
  html += '<div class="sec"><h2>Quick browse</h2></div><div class="quick">' +
    '<a class="qtile" href="#/issue/no-backlight">' + ic(I.wrench) + "<b>Issues</b><span>" + plural(state.ISSUES.length, "symptom") + "</span></a>" +
    '<a class="qtile" href="#/compat">' + ic(I.layers) + "<b>Part Compatibility</b><span>" + plural((state.COMPAT.groups || []).length, "group") + "</span></a>" +
    '<a class="qtile" href="#/components">' + ic(I.chip) + "<b>Components</b><span>" + plural((state.COMPONENTS.components || []).length, "part") + "</span></a>" +
    '<a class="qtile" href="#/b/' + esc((state.CATALOG[0] || {}).id || "samsung") + '">' + ic(I.box) + "<b>Brands</b><span>" + plural(state.CATALOG.length, "brand") + "</span></a>" +
    "</div>";
  html += '<div class="sec"><h2>Issues</h2></div><div class="chips wrap">' + state.ISSUES.map(function (it) {
    return '<a class="chip" href="' + hashFor("issue", it.id) + '">' + esc(it.name) + "</a>";
  }).join("") + "</div>";
  html += saveBoxHtml("all", "");
  html += '<div class="sec"><h2>Brands</h2><span class="aside num">' + state.CATALOG.length + "</span></div><div class=\"grid\">" +
    state.CATALOG.map(function (b) {
      return '<a class="tile" href="' + hashFor("b", b.id) + '"><span class="tile-name">' + esc(b.name) +
        '</span><span class="tile-count">' + (b.models || 0).toLocaleString("en-US") + "</span></a>";
    }).join("") + "</div>";
  view.innerHTML = html;
  hooks.placeSearch(true);
  mountVideoBrandFilter();
}

export function renderBrandError(brand) {
  setTitle(brand.name);
  view.innerHTML = headHtml([{ label: "Home", href: "#/" }, { label: brand.name }], esc(brand.name), "") +
    '<div class="empty" role="alert">' + ic(I.wifi) + "<strong>Couldn\u2019t load " + esc(brand.name) + "</strong>Check your connection and try again." +
    '<br><button type="button" class="btn" data-retry-brand="' + esc(brand.id) + '">Retry</button></div>';
}

export function renderBrand(brand) {
  setTitle(brand.name);
  var models = brand.models || [];
  var issues = {};
  models.forEach(function (m) { (m.issues || []).forEach(function (id) { issues[id] = 1; }); });
  var chips = state.ISSUES.filter(function (it) { return issues[it.id]; }).map(function (it) {
    return '<button type="button" class="chip" data-issue-filter="' + esc(it.id) + '" aria-pressed="' + (state.issueFilter === it.id) + '">' + esc(it.name) + "</button>";
  }).join("");
  var rows = models.map(function (m) {
    var codes = m.codes || [];
    return '<a class="row" href="' + hashFor("b", brand.id, m.id) + '" data-name="' + esc((brand.name + " " + m.name).toLowerCase()) +
      '" data-codes="' + esc(codes.map(function (c) { return c.toUpperCase().replace(/[^A-Z0-9]+/g, ""); }).join(" ")) +
      '" data-issues="' + esc((m.issues || []).join(" ")) + '">' +
      '<span class="row-main"><span class="row-title">' + esc(m.name) + '</span><span class="row-sub">' +
      (codes.length ? '<span class="mono">' + esc(codes.slice(0, 3).join("  ")) + "</span>" : plural((m.solutions || []).length, "solution")) +
      "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
  }).join("");
  view.innerHTML = headHtml([{ label: "Home", href: "#/" }, { label: brand.name }], esc(brand.name), plural(models.length, "model")) +
    saveBoxHtml("brand", brand.id) +
    '<div class="toolbar"><label class="field">' + ic(I.search) +
    '<input type="search" id="modelFilter" placeholder="Filter by name or code" aria-label="Filter models by name or code" autocomplete="off" value="' + esc(state.modelFilters[brand.id] || "") + '"></label>' +
    (chips ? '<div class="chips chipf" role="group" aria-label="Issue">' + chips + "</div>" : "") +
    "</div>" +
    '<p class="list-status" id="listStatus" aria-live="polite"></p>' +
    '<div class="list" id="modelList">' + rows + "</div>" +
    '<div class="empty" id="listEmpty" hidden>' + ic(I.search) + "<strong>No models match</strong>Try fewer characters or another issue.</div>";
  mountBrandFilter(brand.id);
}

export function mountBrandFilter(fkey) {
  var mf = document.getElementById("modelFilter");
  if (!mf) return;
  mf.addEventListener("input", function () { state.modelFilters[fkey] = mf.value; applyBrandFilter(); });
  view.querySelectorAll("[data-issue-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-issue-filter");
      state.issueFilter = state.issueFilter === id ? "" : id;
      try { sessionStorage.setItem("hwfg.issue", state.issueFilter); } catch (e) {}
      view.querySelectorAll("[data-issue-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed", x.getAttribute("data-issue-filter") === state.issueFilter ? "true" : "false");
      });
      applyBrandFilter();
    });
  });
  applyBrandFilter();
}
export function rowMatchesText(row, raw) {
  var q = raw.trim().toLowerCase();
  if (!q) return true;
  var tokens = searchWords(raw);
  var words = searchWords(row.getAttribute("data-name"));
  if (tokens.length && tokens.every(function (t) { return words.some(function (w) { return w.indexOf(t) === 0; }); })) return true;
  var qs = sq(raw);
  if (qs.length >= 2 && nameSuffixes(row.getAttribute("data-name")).some(function (x) { return x.indexOf(qs) === 0; })) return true;
  var qc = raw.toUpperCase().replace(/[^A-Z0-9]+/g, "");
  return qc.length >= 2 && (row.getAttribute("data-codes") || "").split(" ").some(function (c) { return c.indexOf(qc) === 0; });
}
export function applyBrandFilter() {
  var mf = document.getElementById("modelFilter");
  if (!mf) return;
  var rows = view.querySelectorAll("#modelList .row"), vis = 0;
  rows.forEach(function (r) {
    var ok = rowMatchesText(r, mf.value) && (!state.issueFilter || (" " + r.getAttribute("data-issues") + " ").indexOf(" " + state.issueFilter + " ") !== -1);
    r.hidden = !ok;
    if (ok) vis++;
  });
  document.getElementById("listStatus").textContent = vis !== rows.length && vis ? "Showing " + vis + " of " + rows.length : "";
  document.getElementById("listEmpty").hidden = vis > 0;
  document.getElementById("modelList").hidden = vis === 0;
}

export function solutionRow(s) {
  var badge = s.verified ? '<span class="badge ok">Verified</span>' : '<span class="badge reel">Community / Reel</span>';
  return '<a class="row" href="' + hashFor("solution", s.id) + '"><span class="row-main"><span class="row-title">' + esc(s.title) +
    '</span><span class="row-sub">' + esc(issueName(s.issue)) + (s.source && s.source.date ? " · " + esc(s.source.date) : "") +
    "</span></span><span class=\"row-end\">" + badge + ic(I.chevR, "sm") + "</span></a>";
}

export function renderModel(brand, model) {
  pushRecent({ t: "model", id: brand.id + "/" + model.id, n: model.name, href: hashFor("b", brand.id, model.id), meta: brand.name });
  setTitle(brand.name + " " + model.name);
  var codes = model.codes || [];
  var below = codes.length ? '<div class="codes">' + codes.map(function (c) {
    return '<button type="button" class="chip mono" data-copy="' + esc(c) + '" aria-label="Copy ' + esc(c) + '">' + esc(c) + "</button>";
  }).join("") + "</div>" : "";
  var sols = solutionsForModel(brand.id, model.id);
  var comps = compatForModel(brand.id, model.id);
  var parts = componentsForModel(brand.id, model.id);
  var html = headHtml(modelCrumbs(brand, model), esc(model.name), esc(brand.name), {
    actions: titleActs("model", brand.id + "/" + model.id, model.name, hashFor("b", brand.id, model.id), brand.name, codes[0]),
    below: below
  });
  if ((model.issues || []).length) {
    html += '<div class="sec"><h2>Known issues</h2></div><div class="chips wrap">' + model.issues.map(function (id) {
      return '<a class="chip" href="' + hashFor("issue", id) + '">' + esc(issueName(id)) + "</a>";
    }).join("") + "</div>";
  }
  html += '<div class="sec"><h2>Solutions</h2><span class="aside">' + sols.length + "</span></div>";
  html += sols.length ? '<div class="list">' + sols.map(solutionRow).join("") + "</div>"
    : '<div class="empty compact">' + ic(I.wrench) + "<div><strong>No solutions yet</strong>Add a bench or reel card for this model.</div></div>";
  if (comps.length) {
    html += '<div class="sec"><h2>Compatible parts</h2></div><div class="list">' + comps.map(function (g) {
      return '<a class="row" href="' + hashFor("compat", g.type) + '"><span class="row-main"><span class="row-title">' + esc(g.name) +
        '</span><span class="row-sub">' + esc(typeName(g.type)) + " · " + esc(g.fit || "see notes") + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>";
  }
  if (parts.length) {
    html += '<div class="sec"><h2>Board components</h2></div><div class="list">' + parts.map(function (c) {
      return '<a class="row" href="' + hashFor("components", c.id) + '"><span class="row-main"><span class="row-title">' + esc(c.name) +
        '</span><span class="row-sub">' + esc(kindName(c.kind)) + (c.value ? " · " + esc(c.value) : "") + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>";
  }
  view.innerHTML = html;
}

export function renderIssueIndex() {
  setTitle("Issues");
  view.innerHTML = headHtml([{ label: "Home", href: "#/" }, { label: "Issues" }], "Hardware issues", plural(state.ISSUES.length, "symptom")) +
    '<div class="list">' + state.ISSUES.map(function (it) {
      return '<a class="row" href="' + hashFor("issue", it.id) + '"><span class="row-main"><span class="row-title">' + esc(it.name) +
        '</span><span class="row-sub">' + esc(it.summary || "") + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>";
}

export function renderIssue(issue) {
  setTitle(issue.name);
  var sols = Object.keys(state.SOLUTIONS).map(function (k) { return state.SOLUTIONS[k]; }).filter(function (s) { return s.issue === issue.id; });
  var brands = {};
  sols.forEach(function (s) { (s.models || []).forEach(function (m) { brands[m.b] = 1; }); });
  var chips = state.CATALOG.filter(function (b) { return brands[b.id]; }).map(function (b) {
    return '<button type="button" class="chip" data-brand-filter="' + esc(b.id) + '" aria-pressed="' + (state.brandFilter === b.id) + '">' + esc(b.name) + "</button>";
  }).join("");
  view.innerHTML = headHtml([{ label: "Home", href: "#/" }, { label: "Issues", href: "#/issue" }, { label: issue.name }], esc(issue.name), esc(issue.summary || "")) +
    '<div class="toolbar"><label class="field">' + ic(I.search) +
    '<input type="search" id="issueFilter" placeholder="Filter solutions" aria-label="Filter solutions" autocomplete="off"></label>' +
    (chips ? '<div class="chips chipf">' + chips + "</div>" : "") + "</div>" +
    '<div class="list" id="solList">' + sols.map(function (s) {
      var brand = ((s.models || [])[0] || {}).b || "";
      return solutionRow(s).replace("<a class=\"row\"", '<a class="row" data-brand="' + esc(brand) + '" data-name="' + esc((s.title + " " + issue.name).toLowerCase()) + '"');
    }).join("") + "</div>" +
    (sols.length ? "" : '<div class="empty">' + ic(I.wrench) + "<strong>No solutions yet</strong>Nothing filed under this issue.</div>") +
    '<div class="empty" id="listEmpty" hidden>' + ic(I.search) + "<strong>No solutions match</strong>Try another brand or fewer characters.</div>";
  mountIssueFilter();
}
export function mountIssueFilter() {
  var mf = document.getElementById("issueFilter");
  if (!mf) return;
  function apply() {
    var rows = view.querySelectorAll("#solList .row"), vis = 0, q = mf.value.trim().toLowerCase();
    rows.forEach(function (r) {
      var ok = (!q || (r.getAttribute("data-name") || "").indexOf(q) !== -1) &&
        (!state.brandFilter || r.getAttribute("data-brand") === state.brandFilter);
      r.hidden = !ok;
      if (ok) vis++;
    });
    var empty = document.getElementById("listEmpty");
    if (empty) empty.hidden = vis > 0 || !rows.length;
    var list = document.getElementById("solList");
    if (list) list.hidden = vis === 0 && rows.length > 0;
  }
  mf.addEventListener("input", apply);
  view.querySelectorAll("[data-brand-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-brand-filter");
      state.brandFilter = state.brandFilter === id ? "" : id;
      try { sessionStorage.setItem("hwfg.brand", state.brandFilter); } catch (e) {}
      view.querySelectorAll("[data-brand-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed", x.getAttribute("data-brand-filter") === state.brandFilter ? "true" : "false");
      });
      apply();
    });
  });
}

export function renderCompat(typeId) {
  var types = state.COMPAT.types || [];
  var groups = state.COMPAT.groups || [];
  var type = typeId ? findCompatType(typeId) : null;
  if (typeId && !type) return false;
  setTitle(type ? type.name : "Part compatibility");
  var shown = type ? groups.filter(function (g) { return g.type === type.id; }) : groups;
  var chips = types.map(function (t) {
    return '<a class="chip" href="' + hashFor("compat", t.id) + '"' + (type && type.id === t.id ? ' aria-current="page"' : "") + ">" + esc(t.name) + "</a>";
  }).join("");
  var html = headHtml(
    type ? [{ label: "Home", href: "#/" }, { label: "Compatibility", href: "#/compat" }, { label: type.name }]
      : [{ label: "Home", href: "#/" }, { label: "Compatibility" }],
    type ? esc(type.name) : "Part compatibility",
    "Cross-compatible models, drop-in vs adaptation, and reverse lookup."
  );
  html += '<div class="chips wrap" style="margin-bottom:12px"><a class="chip" href="#/compat"' + (!type ? ' aria-current="page"' : "") + ">All</a>" + chips + "</div>";
  html += '<div class="toolbar"><label class="field">' + ic(I.search) +
    '<input type="search" id="compatFilter" placeholder="Filter by model or code" aria-label="Filter compatible parts by model" autocomplete="off"></label></div>';
  html += '<div id="compatList">' + shown.map(compatGroupHtml).join("") + "</div>";
  html += '<div class="empty" id="listEmpty" hidden>' + ic(I.search) + "<strong>No groups match</strong>Try a model name or code.</div>";
  view.innerHTML = html;
  var mf = document.getElementById("compatFilter");
  mf.addEventListener("input", function () {
    var q = sq(mf.value), vis = 0;
    view.querySelectorAll(".group").forEach(function (g) {
      var hay = sq(g.getAttribute("data-hay") || "");
      var ok = !q || hay.indexOf(q) !== -1;
      g.hidden = !ok;
      if (ok) vis++;
    });
    document.getElementById("listEmpty").hidden = vis > 0;
  });
  return true;
}
export function compatGroupHtml(g) {
  var hay = [g.name, g.part, g.notes, g.fit].concat((g.models || []).map(function (m) {
    return (m.n || "") + " " + ((m.codes || []).join(" "));
  })).join(" ");
  return '<article class="group" data-hay="' + esc(hay) + '"><div class="title-row"><h3>' + esc(g.name) +
    '</h3><span class="badge fit">' + esc(g.fit || "check notes") + "</span></div>" +
    (g.part ? "<p>" + esc(g.part) + "</p>" : "") +
    (g.notes ? "<p>" + esc(g.notes) + "</p>" : "") +
    '<div class="chips wrap">' + (g.models || []).map(function (m) {
      return '<a class="chip" href="' + modelHref(m.b, m.m) + '">' + esc(m.n || m.m) +
        (m.fit && m.fit !== g.fit ? "<small>" + esc(m.fit) + "</small>" : "") + "</a>";
    }).join("") + "</div></article>";
}

export function renderComponents(kindId) {
  var kinds = state.COMPONENTS.kinds || [];
  var list = state.COMPONENTS.components || [];
  setTitle("Board components");
  var chips = kinds.map(function (k) {
    return '<button type="button" class="chip" data-kind-filter="' + esc(k.id) + '">' + esc(k.name) + "</button>";
  }).join("");
  view.innerHTML = headHtml([{ label: "Home", href: "#/" }, { label: "Components" }], "Board components", "Values, rails, diode-mode notes, and donor boards.") +
    '<div class="toolbar"><label class="field">' + ic(I.search) +
    '<input type="search" id="compFilter" placeholder="Filter components" aria-label="Filter components" autocomplete="off"></label>' +
    '<div class="chips chipf">' + chips + "</div></div>" +
    '<div class="list" id="compList">' + list.map(function (c) {
      return '<a class="row" href="' + hashFor("components", c.id) + '" data-kind="' + esc(c.kind) + '" data-name="' + esc((c.name + " " + (c.value || "") + " " + (c.rail || "")).toLowerCase()) + '">' +
        '<span class="row-main"><span class="row-title">' + esc(c.name) + '</span><span class="row-sub">' + esc(kindName(c.kind)) +
        (c.value ? " · " + esc(c.value) : "") + (c.rail ? " · " + esc(c.rail) : "") + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>" +
    '<div class="empty" id="listEmpty" hidden>' + ic(I.search) + "<strong>No components match</strong>Try a value, rail, or kind.</div>";
  var kindOn = kindId || "";
  var mf = document.getElementById("compFilter");
  function apply() {
    var q = (mf.value || "").trim().toLowerCase(), vis = 0;
    view.querySelectorAll("#compList .row").forEach(function (r) {
      var ok = (!q || (r.getAttribute("data-name") || "").indexOf(q) !== -1) && (!kindOn || r.getAttribute("data-kind") === kindOn);
      r.hidden = !ok;
      if (ok) vis++;
    });
    document.getElementById("listEmpty").hidden = vis > 0;
    document.getElementById("compList").hidden = vis === 0;
  }
  mf.addEventListener("input", apply);
  view.querySelectorAll("[data-kind-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-kind-filter");
      kindOn = kindOn === id ? "" : id;
      view.querySelectorAll("[data-kind-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed", x.getAttribute("data-kind-filter") === kindOn ? "true" : "false");
      });
      apply();
    });
  });
}

export function renderComponent(c) {
  pushRecent({ t: "component", id: c.id, n: c.name, href: hashFor("components", c.id), meta: kindName(c.kind) });
  setTitle(c.name);
  var html = headHtml(
    [{ label: "Home", href: "#/" }, { label: "Components", href: "#/components" }, { label: c.name }],
    esc(c.name), esc(kindName(c.kind)) + (c.value ? " · " + esc(c.value) : ""),
    { actions: titleActs("component", c.id, c.name, hashFor("components", c.id), kindName(c.kind)) }
  );
  html += '<div class="card"><dl class="spec">' +
    (c.value ? "<dt>Value</dt><dd>" + esc(c.value) + "</dd>" : "") +
    (c.package ? "<dt>Package</dt><dd>" + esc(c.package) + "</dd>" : "") +
    (c.rail ? "<dt>Rail</dt><dd>" + esc(c.rail) + "</dd>" : "") +
    (c.diode ? "<dt>Diode mode</dt><dd>" + esc(c.diode) + "</dd>" : "") +
    (c.notes ? "<dt>Notes</dt><dd>" + esc(c.notes) + "</dd>" : "") +
    "</dl></div>";
  if ((c.symptoms || []).length) {
    html += '<div class="sec"><h2>Symptoms</h2></div><div class="chips wrap">' + c.symptoms.map(function (id) {
      return '<a class="chip" href="' + hashFor("issue", id) + '">' + esc(issueName(id)) + "</a>";
    }).join("") + "</div>";
  }
  if ((c.models || []).length) {
    html += '<div class="sec"><h2>Used on</h2></div><div class="chips wrap">' + c.models.map(function (m) {
      return '<a class="chip" href="' + modelHref(m.b, m.m) + '">' + esc(m.n || m.m) + "</a>";
    }).join("") + "</div>";
  }
  if ((c.donors || []).length) {
    html += '<div class="sec"><h2>Donor boards</h2></div><div class="list">' + c.donors.map(function (d) {
      return '<a class="row" href="' + modelHref(d.b, d.m) + '"><span class="row-main"><span class="row-title">' + esc(d.n || d.m) +
        '</span><span class="row-sub">' + esc(d.note || "Pull a matching replacement") + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>";
  }
  view.innerHTML = html;
}

export function renderSolution(s) {
  var brandId = ((s.models || [])[0] || {}).b;
  var brand = brandId ? findBrand(brandId) : null;
  pushRecent({ t: "solution", id: s.id, n: s.title, href: hashFor("solution", s.id), meta: issueName(s.issue) });
  setTitle(s.title);
  var crumbs = [{ label: "Home", href: "#/" }];
  if (brand) crumbs.push({ label: brand.name, href: hashFor("b", brand.id) });
  crumbs.push({ label: s.title });
  var badge = s.verified ? '<span class="badge ok">Verified</span>' : '<span class="badge reel">Community / Reel</span>';
  var html = headHtml(crumbs, esc(s.title), esc(issueName(s.issue)), {
    actions: titleActs("solution", s.id, s.title, hashFor("solution", s.id), issueName(s.issue)),
    below: '<div class="sol-meta">' + badge + (s.models || []).map(function (m) {
      return '<a class="chip" href="' + modelHref(m.b, m.m) + '">' + esc(m.n || m.m) + "</a>";
    }).join("") + "</div>"
  });
  if (s.summary) html += '<p class="sub" style="margin-bottom:16px">' + esc(s.summary) + "</p>";
  if (s.video && s.video.src) html += videoStageHtml(s);
  if ((s.photos || []).length) {
    html += stageHtml(s.photos.map(function (p) { return { p: p, title: p.caption || s.title }; }));
  }
  if ((s.steps || []).length) {
    html += '<div class="sec"><h2>Fix</h2></div><div class="card"><ol class="steps">' + s.steps.map(function (step, i) {
      return "<li><span class=\"n\">" + (i + 1) + "</span><span>" + esc(step) + "</span></li>";
    }).join("") + "</ol></div>";
  }
  if ((s.traps || []).length) {
    html += '<div class="sec"><h2>Traps</h2></div><div class="card">' + s.traps.map(function (t) {
      return '<div class="note warn">' + ic(I.alert) + "<span>" + esc(t) + "</span></div>";
    }).join("") + "</div>";
  }
  if ((s.components || []).length) {
    html += '<div class="sec"><h2>Components</h2></div><div class="list">' + s.components.map(function (id) {
      var c = findComponent(id);
      if (!c) return "";
      return '<a class="row" href="' + hashFor("components", c.id) + '"><span class="row-main"><span class="row-title">' + esc(c.name) +
        '</span><span class="row-sub">' + esc(c.value || kindName(c.kind)) + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>";
  }
  if ((s.donors || []).length) {
    html += '<div class="sec"><h2>Donor swaps</h2></div><div class="list">' + s.donors.map(function (d) {
      return '<a class="row" href="' + modelHref(d.b, d.m) + '"><span class="row-main"><span class="row-title">' + esc(d.n || d.m) +
        '</span><span class="row-sub">' + esc(d.note || "") + "</span></span><span class=\"row-end\">" + ic(I.chevR, "sm") + "</span></a>";
    }).join("") + "</div>";
  }
  if (s.source) {
    html += '<div class="card" style="margin-top:16px"><div class="src"><span>' + esc(s.source.label || s.source.kind || "Source") + "</span>" +
      (s.source.date ? "<span>" + esc(s.source.date) + "</span>" : "") +
      (s.source.url ? '<a href="' + esc(s.source.url) + '" target="_blank" rel="noopener">Open source</a>' : "") +
      "</div></div>";
  }
  view.innerHTML = html;
}

export function wakeSupported() { return "wakeLock" in navigator && !!navigator.wakeLock && typeof navigator.wakeLock.request === "function"; }
export function wakeButtons() {
  view.querySelectorAll("[data-wake]").forEach(function (b) { b.setAttribute("aria-pressed", state.wakeWanted ? "true" : "false"); });
}
export function wakeAcquire() {
  if (!state.wakeWanted || state.wakeSentinel || !wakeSupported() || document.visibilityState !== "visible") return;
  try {
    navigator.wakeLock.request("screen").then(function (s) {
      if (!state.wakeWanted || state.wakeSentinel) { s.release().catch(function () {}); return; }
      state.wakeSentinel = s;
      s.addEventListener("release", function () { if (state.wakeSentinel === s) state.wakeSentinel = null; });
    }).catch(function () {});
  } catch (e) {}
}
export function wakeRelease() {
  var s = state.wakeSentinel;
  state.wakeSentinel = null;
  if (s) { try { s.release().catch(function () {}); } catch (e) {} }
}
export function wakeSync(onBenchPage) {
  state.wakeWanted = !!onBenchPage && wakeSupported() && lsGet("hwfg.wake", 1) !== 0;
  if (state.wakeWanted) wakeAcquire(); else wakeRelease();
}
export function toggleWake() {
  var on = lsGet("hwfg.wake", 1) === 0;
  lsSet("hwfg.wake", on ? 1 : 0);
  state.wakeWanted = on;
  if (on) wakeAcquire(); else wakeRelease();
  wakeButtons();
  showToast(on ? "Screen stays on" : "Screen can sleep");
}
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") wakeAcquire(); });
