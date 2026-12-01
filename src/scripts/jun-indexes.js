import { compileQuery, indexFields, searchScore } from "./jun-search-core.mjs";

function countLabel(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function initializeCountries(section) {
  const countrySearch = section.querySelector("[data-jun-nation-search]");
  const countryFilter = section.querySelector("[data-jun-nation-filter]");
  const countryStatus = section.querySelector("[data-jun-nation-count]");
  const countryGrid = section.querySelector("[data-jun-documented-countries]");
  const queue = section.querySelector("[data-jun-research-queue]");
  const queueCount = section.querySelector("[data-jun-queue-count]");
  const countryEmpty = section.querySelector("[data-jun-nation-empty]");
  const countryIndex = [...section.querySelectorAll("[data-jun-nation-searchable]")].map((element) => ({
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
}

function initializeFigures(section) {
  const figureSearch = section.querySelector("[data-jun-figure-search]");
  const figureStatus = section.querySelector("[data-jun-figure-count]");
  const figureEmpty = section.querySelector("[data-jun-figure-empty]");
  const figureIndex = [...section.querySelectorAll("[data-jun-figure-searchable]")].map((element) => ({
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
}

const countries = document.querySelector(".jun-nations-section");
const figures = document.querySelector(".jun-figures-section");
if (countries) initializeCountries(countries);
if (figures) initializeFigures(figures);
