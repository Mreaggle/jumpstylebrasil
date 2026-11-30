import { compileQuery, indexFields, searchScore } from "./jun-search-core.mjs";

const form = document.querySelector("[data-jun-search-form]");
const query = form.querySelector("[data-jun-search]");
const era = form.querySelector("[data-jun-era]");
const country = form.querySelector("[data-jun-country]");
const sources = form.querySelector("[data-jun-source-filter]");
const media = form.querySelector("[data-jun-media-filter]");
const filterCount = form.querySelector("[data-jun-filter-count]");
const tabs = [...document.querySelectorAll("[data-jun-view]")];
const panels = [...document.querySelectorAll("[data-jun-view-panel]")];
const status = document.querySelector("[data-jun-count]");
const empty = document.querySelector("[data-jun-empty]");
const otherView = document.querySelector("[data-jun-other-view]");
const best = document.querySelector("[data-jun-best]");
const bestList = best.querySelector("ul");

const records = [...document.querySelectorAll("[data-jun-record]")].map((element) => {
  const [title, text, date, countries, citation] = JSON.parse(element.dataset.junSearchFields);
  return {
    element, title, date, view: element.dataset.junRecord, score: 0,
    era: element.dataset.recordEra, codes: element.dataset.recordCountries.split(" "),
    cited: element.dataset.recordSource === "true", media: element.dataset.recordMedia === "true",
    index: indexFields([[title, 6], [text, 3], [date, 3], [countries, 4], [citation, 1]]),
  };
});
const recordsByElement = new Map(records.map((record) => [record.element, record]));
const groups = (selector) => [...document.querySelectorAll(selector)].map((element) => ({
  element, records: [...element.querySelectorAll("[data-jun-record]")].map((item) => recordsByElement.get(item)),
}));
const chapters = groups("[data-jun-chapter]");
const years = groups("[data-jun-full-year]");
const fullEras = [...document.querySelectorAll("[data-jun-full-era]")];
const players = [...document.querySelectorAll("[data-jun-player]")];

const initial = new URLSearchParams(location.search);
query.value = initial.get("q") ?? "";
if ([...era.options].some(({ value }) => value === initial.get("era"))) era.value = initial.get("era");
if ([...country.options].some(({ value }) => value === initial.get("country"))) country.value = initial.get("country");
sources.checked = initial.get("sources") === "1";
media.checked = initial.get("media") === "1";
let view = viewForHash(location.hash) ?? (initial.get("view") === "complete" ? "complete" : "curated");
let expandedYears;
let queuedUpdate = 0;

function viewForHash(hash) {
  if (/^#(?:complete-archive$|jun-(?:full|record)-)/.test(hash)) return "complete";
  if (hash.startsWith("#jun-highlight-")) return "curated";
  return null;
}

function updateTimeline() {
  const compiled = compileQuery(query.value);
  const hasQuery = compiled.parts.length > 0;
  const activeFilters = Number(era.value !== "all") + Number(country.value !== "all") + Number(sources.checked) + Number(media.checked);
  filterCount.textContent = activeFilters ? `· ${activeFilters} active` : "";
  const filtered = hasQuery || activeFilters > 0;
  if (filtered && !expandedYears) expandedYears = new Set(years.filter(({ element }) => element.open).map(({ element }) => element));
  const matches = { curated: [], complete: [] };

  for (const record of records) {
    const passesFilters = (era.value === "all" || era.value === record.era)
      && (country.value === "all" || record.codes.includes(country.value))
      && (!sources.checked || record.cited)
      && (!media.checked || record.media);
    record.score = passesFilters ? searchScore(record.index, compiled) : 0;
    record.element.hidden = !record.score;
    if (record.score) matches[record.view].push(record);
  }
  for (const group of chapters) group.element.hidden = !group.records.some(({ score }) => score);
  for (const { element, records: inYear } of years) {
    const visible = inYear.filter(({ score }) => score).length;
    element.hidden = filtered && !visible;
    if (filtered) element.open = visible > 0;
    else if (expandedYears) element.open = expandedYears.has(element);
    element.querySelector("[data-jun-year-count]").textContent = countLabel(visible, "record");
  }
  if (!filtered) expandedYears = undefined;
  for (const element of fullEras) element.hidden = !element.querySelector("[data-jun-full-year]:not([hidden])");

  const count = matches[view].length;
  const alternate = view === "curated" ? "complete" : "curated";
  const alternateCount = matches[alternate].length;
  const currentLabel = view === "curated" ? "exhibition" : "complete record";
  const noun = view === "curated" ? "highlight" : "record";
  status.textContent = `${countLabel(count, noun)} in the ${currentLabel}${filtered && view === "curated" ? ` · ${countLabel(alternateCount, "match", "matches")} in the complete record` : ""}`;
  empty.hidden = count > 0;
  otherView.hidden = !alternateCount;
  otherView.textContent = alternate === "complete" ? "See matches in the complete record" : "See matches in the exhibition";
  otherView.dataset.targetView = alternate;
  best.hidden = !hasQuery || !count;
  bestList.replaceChildren();
  if (!best.hidden) {
    const ranked = matches[view].sort((a, b) => b.score - a.score).slice(0, 5);
    for (const result of ranked) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#${result.element.id}`;
      link.textContent = result.title.length > 150 ? `${result.title.slice(0, 148).trimEnd()}…` : result.title;
      item.append(link);
      bestList.append(item);
    }
  }
  players.forEach(syncPlayer);
}

function syncPlayer(slot) {
  if (slot.closest("[hidden], details:not([open])")) {
    if (slot.firstElementChild) slot.replaceChildren();
  }
  else if (!slot.firstElementChild) slot.append(slot.nextElementSibling.content.cloneNode(true));
}

document.addEventListener("toggle", ({ target }) => {
  if (target.matches("[data-jun-media], [data-jun-full-year]")) target.querySelectorAll("[data-jun-player]").forEach(syncPlayer);
}, true);

function countLabel(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function writeSearchUrl({ switchTab = false } = {}) {
  const url = new URL(location.href);
  const values = {
    q: query.value.trim(), era: era.value === "all" ? "" : era.value,
    country: country.value === "all" ? "" : country.value, sources: sources.checked ? "1" : "",
    media: media.checked ? "1" : "", view: view === "complete" ? "complete" : "",
  };
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (switchTab && viewForHash(url.hash) && viewForHash(url.hash) !== view) url.hash = "timeline";
  history.replaceState(null, "", url);
}

function setView(next, { focus = false, persist = false } = {}) {
  view = next;
  for (const tab of tabs) {
    const active = tab.dataset.junView === view;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    if (focus && active) tab.focus();
  }
  for (const panel of panels) panel.hidden = panel.dataset.junViewPanel !== view;
  updateTimeline();
  if (persist) writeSearchUrl({ switchTab: true });
}

function revealTarget(hash, { scroll = false } = {}) {
  const targetView = viewForHash(hash);
  if (!targetView) return;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  if (targetView !== view) setView(targetView);
  if (target.hidden) {
    form.reset();
    updateTimeline();
    writeSearchUrl();
  }
  const year = target.closest("[data-jun-full-year]");
  if (year) year.open = true;
  if (scroll) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
}

function queueUpdate() {
  cancelAnimationFrame(queuedUpdate);
  queuedUpdate = requestAnimationFrame(() => {
    updateTimeline();
    writeSearchUrl();
  });
}

form.addEventListener("input", queueUpdate);
form.addEventListener("reset", queueUpdate);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  queueUpdate();
});
otherView.addEventListener("click", () => setView(otherView.dataset.targetView, { focus: true, persist: true }));

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => setView(tab.dataset.junView, { persist: true }));
  tab.addEventListener("keydown", (event) => {
    const nextByKey = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(nextByKey, event.key)) return;
    event.preventDefault();
    setView(tabs[nextByKey[event.key]].dataset.junView, { focus: true, persist: true });
  });
}

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  revealTarget(link.hash, { scroll: link.hash === location.hash });
});
window.addEventListener("hashchange", () => revealTarget(location.hash, { scroll: true }));

setView(view);
revealTarget(location.hash, { scroll: true });

const countrySearch = document.querySelector("[data-jun-nation-search]");
const countryFilter = document.querySelector("[data-jun-nation-filter]");
const countryStatus = document.querySelector("[data-jun-nation-count]");
const countryGrid = document.querySelector("[data-jun-documented-countries]");
const queue = document.querySelector("[data-jun-research-queue]");
const queueCount = document.querySelector("[data-jun-queue-count]");
const countryEmpty = document.querySelector("[data-jun-nation-empty]");
const countryIndex = [...document.querySelectorAll("[data-jun-nation-searchable]")].map((element) => ({
  element, index: indexFields([[element.dataset.junNationSearchable, 1]]),
}));
let queueWasOpen;

function updateCountries() {
  const compiled = compileQuery(countrySearch.value);
  const selectedStatus = countryFilter.value;
  const filtered = compiled.parts.length > 0 || selectedStatus !== "all";
  let documented = 0;
  let pending = 0;
  for (const { element, index } of countryIndex) {
    const documentation = element.dataset.junNationStatus;
    element.hidden = (selectedStatus !== "all" && documentation !== selectedStatus) || !searchScore(index, compiled);
    if (element.hidden) continue;
    if (documentation === "documented") documented += 1;
    else pending += 1;
  }
  if (filtered) {
    queueWasOpen ??= queue.open;
    queue.open = pending > 0;
  } else if (queueWasOpen !== undefined) {
    queue.open = queueWasOpen;
    queueWasOpen = undefined;
  }
  countryGrid.hidden = !documented;
  queue.hidden = !pending;
  queueCount.textContent = countLabel(pending, "country or territory", "countries and territories");
  countryStatus.textContent = `${documented} documented · ${pending} in the research queue`;
  countryEmpty.hidden = Boolean(documented + pending);
}

countrySearch.addEventListener("input", updateCountries);
countryFilter.addEventListener("change", updateCountries);
updateCountries();

const figureSearch = document.querySelector("[data-jun-figure-search]");
const figureStatus = document.querySelector("[data-jun-figure-count]");
const figureEmpty = document.querySelector("[data-jun-figure-empty]");
const figureIndex = [...document.querySelectorAll("[data-jun-figure-searchable]")].map((element) => ({
  element, index: indexFields(JSON.parse(element.dataset.junFigureSearchable).map((field, index) => [field, index === 0 ? 5 : 1])),
}));
figureSearch.addEventListener("input", () => {
  const compiled = compileQuery(figureSearch.value);
  let count = 0;
  for (const { element, index } of figureIndex) {
    element.hidden = !searchScore(index, compiled);
    if (!element.hidden) count += 1;
  }
  figureStatus.textContent = countLabel(count, "figure");
  figureEmpty.hidden = count > 0;
});
