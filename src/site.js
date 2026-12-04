(function () {
  const root = document.querySelector("[data-issue]");
  const filters = document.querySelector("[data-filters]");
  if (!root || !filters) return;

  const cards = Array.from(root.querySelectorAll("[data-card]"));
  const groups = Array.from(root.querySelectorAll("[data-section-group]"));
  const jumps = Array.from(document.querySelectorAll("[data-jump]"));
  const jumpNav = document.querySelector("[data-jump-nav]");
  const segmentButtons = Array.from(document.querySelectorAll("[data-filter-segment]"));
  const sectionButtons = Array.from(document.querySelectorAll("[data-filter-section]"));
  const status = document.querySelector("[data-filter-status]");
  const empty = document.querySelector("[data-filter-empty]");

  const params = new URLSearchParams(window.location.search);
  let segment = params.get("segment") || "all";
  let section = params.get("section") || "all";
  const knownSegments = new Set(segmentButtons.map((button) => button.dataset.filterSegment));
  const knownSections = new Set(sectionButtons.map((button) => button.dataset.filterSection));
  if (!knownSegments.has(segment)) segment = "all";
  if (!knownSections.has(section)) section = "all";

  function apply() {
    let visible = 0;
    cards.forEach((card) => {
      const segments = (card.dataset.segments || "").split("|").filter(Boolean);
      const segmentOk = segment === "all" || segments.indexOf(segment) !== -1;
      const sectionOk = section === "all" || card.dataset.section === section;
      const show = segmentOk && sectionOk;
      card.hidden = !show;
      if (show) visible += 1;
    });

    groups.forEach((group) => {
      const groupCards = Array.from(group.querySelectorAll("[data-card]"));
      if (groupCards.length === 0) {
        const sectionOk = section === "all" || group.dataset.sectionName === section;
        group.hidden = !(sectionOk && segment === "all");
        return;
      }
      group.hidden = !groupCards.some((card) => !card.hidden);
    });

    jumps.forEach((link) => {
      const group = groups.find((candidate) => candidate.dataset.sectionName === link.dataset.section);
      link.hidden = !group || group.hidden;
    });
    if (jumpNav && jumps.length) {
      jumpNav.hidden = jumps.every((link) => link.hidden);
    }

    if (empty) empty.hidden = visible !== 0;
    if (status) {
      const total = cards.length;
      const noun = total === 1 ? "item" : "items";
      status.textContent =
        segment === "all" && section === "all"
          ? total + " " + noun
          : "Showing " + visible + " of " + total + " " + noun;
    }

    segmentButtons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.filterSegment === segment ? "true" : "false");
    });
    sectionButtons.forEach((button) => {
      button.setAttribute("aria-pressed", button.dataset.filterSection === section ? "true" : "false");
    });

    try {
      const url = new URL(window.location.href);
      if (segment === "all") url.searchParams.delete("segment");
      else url.searchParams.set("segment", segment);
      if (section === "all") url.searchParams.delete("section");
      else url.searchParams.set("section", section);
      window.history.replaceState(null, "", url);
    } catch (_error) {
      /* Some preview contexts block history updates. Filters still apply. */
    }
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!target || !target.closest) return;
    const segmentButton = target.closest("[data-filter-segment]");
    const sectionButton = target.closest("[data-filter-section]");
    const clearButton = target.closest("[data-clear-filters]");
    if (segmentButton) segment = segmentButton.dataset.filterSegment;
    else if (sectionButton) section = sectionButton.dataset.filterSection;
    else if (clearButton) {
      segment = "all";
      section = "all";
    } else return;
    apply();
  });

  apply();
  filters.hidden = false;
})();
