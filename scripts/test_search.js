#!/usr/bin/env node
/* Regression tests for unified search. Imports js/search.js directly. */
const fs = require("fs"), path = require("path");
const { pathToFileURL } = require("url");
const root = path.join(__dirname, "..");

(async function () {
  globalThis.location = { hash: "" };
  const { state } = await import(pathToFileURL(path.join(root, "js/state.js")).href);
  const { prepItem, searchItems } = await import(pathToFileURL(path.join(root, "js/search.js")).href);
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/search.json"), "utf8"));
  state.ALL_ITEMS = (data.items || []).map(prepItem);

  const cases = [
    ["Galaxy A12", "model", "samsung/galaxy-a12"],
    ["A12", "model", "samsung/galaxy-a12"],
    ["SM-A125F", "model", "samsung/galaxy-a12"],
    ["Redmi Note 11", "model", "redmi/redmi-note-11"],
    ["iPhone 13", "model", "apple/iphone-13"],
    ["No Backlight", "issue", "no-backlight"],
    ["backlight", "issue", "no-backlight"],
    ["LCD compatibility", "compat", "lcd-a12-a13"],
    ["Galaxy A12 LCD", "compat", "lcd-a12-a13"],
    ["L3201", "component", "l3201-a12"],
    ["4.7", "component", "l3201-a12"],
    ["Oppo A18", "model", "oppo/a18"],
  ];
  let fail = 0;
  for (const [q, kind, id] of cases) {
    const hits = searchItems(q);
    const top = hits[0] ? hits[0].e : null;
    const got = top ? (top.kind + ":" + top.id) : "(none)";
    const ok = !!(top && top.kind === kind && top.id === id);
    console.log((ok ? "PASS" : "FAIL") + "  " + q + " -> " + got + " (" + hits.length + " hits)");
    if (!ok) fail++;
  }

  const typo = searchItems("Galxy A12");
  const typoOk = typo.some(h => h.e.kind === "model" && h.e.id === "samsung/galaxy-a12");
  console.log((typoOk ? "PASS" : "FAIL") + "  Galxy A12 typo -> " +
    typo.slice(0, 3).map(h => h.e.n).join(", "));
  if (!typoOk) fail++;

  const videoQueries = [
    ["A12 no service", "samsung-a12-no-service"],
    ["Note 9 logo restart", "redmi-note-9-logo-restart"],
    ["PQA2 F5", "redmi-note-9-logo-restart"],
    ["A53 charging", "samsung-a53-5g-charging-error"],
    ["Oppo A18 combo", "oppo-a18-universal-combo-list"],
    ["power flex", "power-flex-universal-series"],
    ["sim tray", "universal-sim-trays-compatible-models"],
    ["Tecno Pop 9", "mobile-display-folder-models"],
    ["capacitors", "mobile-phones-capacitors-and-ic-name"],
  ];
  for (const [q, id] of videoQueries) {
    const hits = searchItems(q);
    const ok = hits.some(h => h.e.kind === "solution" && h.e.id === id);
    console.log((ok ? "PASS" : "FAIL") + "  " + q + " -> " +
      hits.slice(0, 3).map(h => h.e.kind + ":" + h.e.id).join(", "));
    if (!ok) fail++;
  }

  const typoIssue = searchItems("backligt");
  const issueOk = typoIssue.some(h => h.e.kind === "issue" && h.e.id === "no-backlight");
  console.log((issueOk ? "PASS" : "FAIL") + "  backligt typo -> " +
    typoIssue.slice(0, 3).map(h => h.e.n).join(", "));
  if (!issueOk) fail++;

  process.exit(fail ? 1 : 0);
})().catch(function (err) {
  console.error(err);
  process.exit(1);
});
