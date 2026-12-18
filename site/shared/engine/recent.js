/* Recent searches: the places picked in the globe search, kept in this browser only (localStorage geo.recent.v1), never sent
   anywhere. No sign-in needed. Newest first, at most 8; picking the same place again moves it to the top.
   When storage is off (some private windows), the list lasts for this visit only. */
window.RECENT = (() => {
'use strict';
const KEY = 'geo.recent.v1', MAX = 8;
const KEEP = ['type', 'k', 'm', 'cs', 'll', 'ext', 'zoom', 'pt', 'ov', 'country', 'on']; // plain fields only: enough to fly back there
let mem = null; // this visit's copy when storage is off
const clean = (e) => {
  if (!e || typeof e !== 'object' || typeof e.k !== 'string' || !e.k.trim() || typeof e.type !== 'string') return null;
  const o = {};
  KEEP.forEach((f) => { if (e[f] != null) o[f] = e[f]; });
  o.k = o.k.slice(0, 120); o.m = typeof o.m === 'string' ? o.m.slice(0, 200) : '';
  o.cs = Array.isArray(o.cs) ? o.cs.filter((c) => typeof c === 'string').slice(0, 12) : [];
  if (o.ll && !(Array.isArray(o.ll) && o.ll.length === 2 && o.ll.every(Number.isFinite))) delete o.ll;
  return o;
};
const id = (e) => e.type + '|' + String(e.k).toLowerCase() + '|' + (e.cs[0] || '') + (e.ll ? '|' + e.ll.map((v) => v.toFixed(3)).join(',') : '');
function list() {
  if (mem) return mem.slice();
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.map(clean).filter(Boolean).slice(0, MAX) : []; } catch (e) { return []; }
}
function save(a) {
  try { if (a.length) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); mem = null; } catch (e) { mem = a.slice(); } // storage off: this visit only
}
function add(e) {
  const o = clean(e); if (!o) return;
  const k = id(o);
  save([o].concat(list().filter((x) => id(x) !== k)).slice(0, MAX));
}
function remove(i) { const a = list(); if (i >= 0 && i < a.length) { a.splice(i, 1); save(a); } }
function clear() { save([]); }
return {list, add, remove, clear, KEY, MAX};
})();
