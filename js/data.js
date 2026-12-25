/* Catalogue loaders, lookups, and photo helpers. */
import { state } from "./state.js";
import { hashFor, esc, normCode } from "./util.js";

export function applyCore(idx, issues, compat, components) {
  state.CATALOG = (idx && idx.brands) || [];
  state.SOLUTION_BRAND = (idx && idx.solutions) || {};
  state.VIDEOS = (idx && idx.videos) || [];
  state.TOTAL_MODELS = 0;
  state.CATALOG.forEach(function (b) { state.TOTAL_MODELS += b.models || 0; });
  state.ISSUES = (issues && issues.issues) || [];
  state.ISSUE_BY = {};
  state.ISSUES.forEach(function (it) { state.ISSUE_BY[it.id] = it; });
  state.COMPAT = compat || { types: [], groups: [] };
  state.COMPAT_BY = {};
  (state.COMPAT.groups || []).forEach(function (g) { state.COMPAT_BY[g.id] = g; });
  state.COMPONENTS = components || { kinds: [], components: [] };
  state.COMP_BY = {};
  (state.COMPONENTS.components || []).forEach(function (c) { state.COMP_BY[c.id] = c; });
}

export function loadBrandData(id, done) {
  if (state.BRAND_FILES[id]) { if (done) done(); return; }
  if (state.brandLoading[id]) { state.brandLoading[id].push(done); return; }
  state.brandLoading[id] = done ? [done] : [];
  var pre = window.__brandPrefetch;
  var pending = (pre && pre.id === id) ? pre.p : fetch("data/brands/" + id + ".json").then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  });
  if (pre && pre.id === id) window.__brandPrefetch = null;
  pending.then(function (d) {
    ingestBrand(id, d);
    state.BRAND_FILES[id] = true;
    var cbs = state.brandLoading[id]; delete state.brandLoading[id];
    cbs.forEach(function (cb) { if (cb) cb(); });
  }).catch(function () {
    state.FAILED_BRANDS[id] = true;
    var cbs = state.brandLoading[id] || []; delete state.brandLoading[id];
    cbs.forEach(function (cb) { if (cb) cb(); });
  });
}

export function ingestBrand(id, d) {
  var brand = d.brand || { id: id, name: id, models: [] };
  for (var i = 0; i < state.CATALOG.length; i++) {
    if (state.CATALOG[i].id === id) {
      var meta = state.CATALOG[i];
      state.CATALOG[i] = { id: brand.id, name: brand.name, models: brand.models || [], _meta: meta };
      break;
    }
  }
  (brand.models || []).forEach(function (m) {
    state.MODELS[id + "/" + m.id] = m;
  });
  (d.solutions || []).forEach(function (s) {
    state.SOLUTIONS[s.id] = s;
    state.SOLUTION_BRAND[s.id] = id;
  });
}

export function findBrand(id) { return state.CATALOG.filter(function (b) { return b.id === id; })[0] || null; }
export function findModel(brand, id) {
  var models = brand.models || [];
  return models.filter(function (m) { return m.id === id; })[0] || null;
}
export function findIssue(id) { return state.ISSUE_BY[id] || null; }
export function findCompat(id) { return state.COMPAT_BY[id] || null; }
export function findComponent(id) { return state.COMP_BY[id] || null; }
export function findSolution(id) { return state.SOLUTIONS[id] || null; }
export function findCompatType(id) {
  return (state.COMPAT.types || []).filter(function (t) { return t.id === id; })[0] || null;
}
export function findKind(id) {
  return (state.COMPONENTS.kinds || []).filter(function (k) { return k.id === id; })[0] || null;
}

export function modelKey(brandId, modelId) { return brandId + "/" + modelId; }
export function modelHref(brandId, modelId) { return hashFor("b", brandId, modelId); }
export function modelLabel(brandId, modelId) {
  var m = state.MODELS[modelKey(brandId, modelId)];
  var b = findBrand(brandId);
  if (m) return (b ? b.name + " " : "") + m.name;
  return modelId;
}

export function solutionsForModel(brandId, modelId) {
  var m = state.MODELS[modelKey(brandId, modelId)];
  var ids = (m && m.solutions) || [];
  return ids.map(findSolution).filter(Boolean);
}
export function solutionsForIssue(issueId) {
  return Object.keys(state.SOLUTIONS).map(function (k) { return state.SOLUTIONS[k]; })
    .filter(function (s) { return s.issue === issueId; });
}
export function compatForModel(brandId, modelId) {
  var key = modelKey(brandId, modelId);
  return (state.COMPAT.groups || []).filter(function (g) {
    return (g.models || []).some(function (x) { return x.b === brandId && x.m === modelId; });
  });
}
export function componentsForModel(brandId, modelId) {
  return (state.COMPONENTS.components || []).filter(function (c) {
    return (c.models || []).some(function (x) { return x.b === brandId && x.m === modelId; }) ||
      (c.donors || []).some(function (x) { return x.b === brandId && x.m === modelId; });
  });
}

export function photoSrc(p) { return (p && p.src) || ""; }
export function thumbOf(src) { return src; }
export function midOf(src) { return src; }

export function modelCrumbs(brand, model, tail) {
  var c = [{ label: "Home", href: "#/" }, { label: brand.name, href: hashFor("b", brand.id) }];
  c.push(tail ? { label: model.name, href: hashFor("b", brand.id, model.id) } : { label: model.name });
  if (tail) c.push(tail);
  return c;
}
export function codesMatch(codes, raw) {
  var want = normCode(raw);
  if (!want) return "";
  var hit = "";
  (codes || []).forEach(function (c) { if (!hit && normCode(c) === want) hit = c; });
  return hit;
}
export function issueName(id) {
  var it = findIssue(id);
  return it ? it.name : id;
}
export function typeName(id) {
  var t = findCompatType(id);
  return t ? t.name : id;
}
export function kindName(id) {
  var k = findKind(id);
  return k ? k.name : id;
}
export function escJoin(arr, sep) { return (arr || []).map(esc).join(sep || ", "); }
