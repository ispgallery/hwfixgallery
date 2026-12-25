/* Unified search ranking. Pure aside from location.hash and state.ALL_ITEMS.
   Safe to import from Node (scripts/test_search.js). */
import { state } from "./state.js";

export function currentBrandId() {
  var hash = (typeof location !== "undefined" && location.hash) ? location.hash : "";
  var segs = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (segs[0] === "b") return segs[1] || "";
  return "";
}
export function sq(s) { return String(s || "").toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9]+/g, ""); }
export function searchWords(s) { return String(s || "").toLowerCase().replace(/\+/g, " plus ").split(/[^a-z0-9]+/).filter(Boolean); }
export function nameSuffixes(name) {
  var w = searchWords(name), out = [];
  for (var i = 0; i < w.length; i++) out.push(w.slice(i).join(""));
  return out;
}
export function within1(a, b) {
  var la = a.length, lb = b.length;
  if (la - lb > 1 || lb - la > 1) return false;
  var i = 0;
  while (i < la && i < lb && a.charCodeAt(i) === b.charCodeAt(i)) i++;
  if (i === la && i === lb) return true;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return i + 1 < la && a.charAt(i) === b.charAt(i + 1) && a.charAt(i + 1) === b.charAt(i) && a.slice(i + 2) === b.slice(i + 2);
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
}

export function prepItem(e) {
  var name = e.n || e.name || "";
  var suf = nameSuffixes(name);
  e.nm = suf[0] || "";
  e.suf = suf.slice(1);
  e.alt = [];
  if (e.bn) e.alt.push(sq(e.bn + " " + name));
  (e.a || e.aliases || []).forEach(function (x) { e.alt.push(sq(x)); });
  e.words = searchWords([e.bn, name].concat(e.a || e.aliases || []).concat(e.models || []).join(" "));
  e.codes = e.c || e.codes || [];
  e.sc = e.codes.map(sq);
  e.kind = e.t || e.type || "model";
  return e;
}

function rankName(e, qs, tokens) {
  var nameRank = -1, i;
  if (e.nm === qs || e.alt.indexOf(qs) !== -1) nameRank = 1;
  else if (e.nm.indexOf(qs) === 0 || e.alt.some(function (x) { return x.indexOf(qs) === 0; })) nameRank = 3;
  else {
    for (i = 0; i < e.suf.length; i++) if (e.suf[i].indexOf(qs) === 0) { nameRank = 4; break; }
    if (nameRank < 0 && tokens.length > 1 && tokens.every(function (t) { return e.words.some(function (w) { return w.indexOf(t) === 0; }); })) nameRank = 4.5;
    if (nameRank < 0 && qs.length >= 2 && e.nm.indexOf(qs) !== -1) nameRank = 6;
    if (nameRank < 0 && qs.length >= 3) {
      for (i = 0; i < e.alt.length; i++) if (e.alt[i].indexOf(qs) !== -1) { nameRank = 6; break; }
    }
  }
  return nameRank;
}

export function searchItems(raw) {
  var qs = sq(raw);
  var tokens = searchWords(raw);
  var curBrand = currentBrandId();
  var out = [];
  if (!qs) return out;
  var codeOk = qs.length >= 3;
  state.ALL_ITEMS.forEach(function (e) {
    var rank = -1, matchedCode = null, i, c;
    if (codeOk) {
      for (i = 0; i < e.sc.length; i++) {
        c = e.sc[i];
        if (c === qs) { rank = 0; matchedCode = e.codes[i]; break; }
        var at = c.indexOf(qs);
        if (at === 0) { if (rank < 0 || rank > 2) { rank = 2; matchedCode = e.codes[i]; } }
        else if (at > 0 && rank < 0) { rank = 5; matchedCode = e.codes[i]; }
      }
    }
    var nameRank = rankName(e, qs, tokens);
    if (nameRank >= 0 && (rank < 0 || nameRank < rank)) { rank = nameRank; matchedCode = null; }
    if (rank >= 0) out.push({ e: e, rank: rank, matchedCode: matchedCode });
  });
  if (out.some(function (h) { return h.rank < 5; })) out = out.filter(function (h) { return h.rank < 5; });
  if (!out.length && qs.length >= 4) {
    var L = qs.length, qDigits = qs.replace(/[^0-9]/g, "");
    var digitOk = function (x) { return !qDigits || x.replace(/[^0-9]/g, "").indexOf(qDigits) !== -1; };
    state.ALL_ITEMS.forEach(function (e) {
      var hit = digitOk(e.nm) && (within1(qs, e.nm.slice(0, L)) || within1(qs, e.nm.slice(0, L + 1)) || within1(qs, e.nm.slice(0, L - 1))), mc = null, i;
      for (i = 0; !hit && i < e.suf.length; i++) hit = digitOk(e.suf[i]) && (within1(qs, e.suf[i].slice(0, L)) || within1(qs, e.suf[i].slice(0, L + 1)));
      for (i = 0; !hit && i < e.alt.length; i++) hit = digitOk(e.alt[i]) && (within1(qs, e.alt[i].slice(0, L)) || within1(qs, e.alt[i].slice(0, L + 1)));
      for (i = 0; !hit && i < e.sc.length; i++) {
        if (digitOk(e.sc[i]) && (within1(qs, e.sc[i].slice(0, L)) || within1(qs, e.sc[i].slice(0, L + 1)))) { hit = true; mc = e.codes[i]; }
      }
      if (hit) out.push({ e: e, rank: 7, matchedCode: mc });
    });
  }
  var kindOrder = { model: 0, issue: 1, compat: 2, component: 3, solution: 4 };
  function bucket(h) {
    if (h.rank === 0) return 0;
    if (h.e.kind === "model" && h.rank <= 4) return 1;
    if (h.rank <= 1) return 2;
    return 3 + h.rank;
  }
  out.sort(function (a, b) {
    var aBoost = curBrand && a.e.b === curBrand && a.rank <= 4 ? 0 : 1;
    var bBoost = curBrand && b.e.b === curBrand && b.rank <= 4 ? 0 : 1;
    if (aBoost !== bBoost) return aBoost - bBoost;
    var ab = bucket(a), bb = bucket(b);
    if (ab !== bb) return ab - bb;
    if (a.rank !== b.rank) return a.rank - b.rank;
    var ak = kindOrder[a.e.kind] != null ? kindOrder[a.e.kind] : 9;
    var bk = kindOrder[b.e.kind] != null ? kindOrder[b.e.kind] : 9;
    if (ak !== bk) return ak - bk;
    var an = a.e.n || "", bn = b.e.n || "";
    return an < bn ? -1 : an > bn ? 1 : 0;
  });
  return out;
}

export function hrefFor(e) {
  if (e.href) return e.href;
  if (e.kind === "model") return "#/b/" + e.b + "/" + e.m;
  if (e.kind === "issue") return "#/issue/" + e.id;
  if (e.kind === "compat") return "#/compat/" + (e.pt || e.id);
  if (e.kind === "component") return "#/components/" + e.id;
  if (e.kind === "solution") return "#/solution/" + e.id;
  return "#/";
}
