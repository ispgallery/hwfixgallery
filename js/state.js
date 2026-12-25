/* Shared mutable gallery state. Storage keys stay hwfg.*. */

export const state = {
  CATALOG: [],
  BRAND_FILES: {},
  FAILED_BRANDS: {},
  brandLoading: {},
  ISSUES: [],
  ISSUE_BY: {},
  COMPAT: { types: [], groups: [] },
  COMPAT_BY: {},
  COMPONENTS: { kinds: [], components: [] },
  COMP_BY: {},
  SOLUTIONS: {},
  SOLUTION_BRAND: {},
  VIDEOS: [],
  MODELS: {},
  TOTAL_MODELS: 0,
  ALL_ITEMS: [],
  listFilter: "all",
  issueFilter: "",
  brandFilter: "",
  videoBrandFilter: "",
  modelFilters: {},
  stage: { items: [], index: 0 },
  saveRun: null,
  routeNotice: "",
  lastModelKey: "",
  booted: false,
  searchState: 0,
  searchWaiters: [],
  wakeSentinel: null,
  wakeWanted: false,
  installEvt: null
};

try {
  var sf = sessionStorage.getItem("hwfg.filter");
  if (["all", "verified", "reel"].indexOf(sf) !== -1) state.listFilter = sf;
} catch (e) {}
try { state.issueFilter = sessionStorage.getItem("hwfg.issue") || ""; } catch (e) {}
try { state.brandFilter = sessionStorage.getItem("hwfg.brand") || ""; } catch (e) {}
