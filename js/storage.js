/* localStorage / sessionStorage helpers. Keys stay hwfg.*. */
import { showToast } from "./util.js";

export function lsGet(key, dflt) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : dflt; } catch (e) { return dflt; } }
export function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

export function getRecents() { var r = lsGet("hwfg.recent", []); return Array.isArray(r) ? r : []; }
export function pushRecent(item) {
  var list = getRecents().filter(function (x) { return !(x.t === item.t && x.id === item.id); });
  list.unshift(item);
  lsSet("hwfg.recent", list.slice(0, 8));
}

export function getFavs() { var r = lsGet("hwfg.fav", []); return Array.isArray(r) ? r : []; }
export function isFav(type, id) {
  return getFavs().some(function (x) { return x.t === type && x.id === id; });
}
export function toggleFav(btn) {
  var item = {
    t: btn.getAttribute("data-t"),
    id: btn.getAttribute("data-id"),
    n: btn.getAttribute("data-n"),
    href: btn.getAttribute("data-href"),
    meta: btn.getAttribute("data-meta") || ""
  };
  var list = getFavs().filter(function (x) { return !(x.t === item.t && x.id === item.id); });
  var on = btn.getAttribute("aria-pressed") !== "true";
  if (on) list.unshift(item);
  lsSet("hwfg.fav", list.slice(0, 24));
  btn.setAttribute("aria-pressed", on ? "true" : "false");
  btn.setAttribute("aria-label", (on ? "Unpin " : "Pin ") + item.n);
  showToast(on ? "Pinned " + item.n : "Unpinned " + item.n);
}

export function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
export function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
export function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
