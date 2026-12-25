class FacetFiltersForm extends HTMLElement {
  constructor() {
    super();
    this.form = this.querySelector('form');
    if (!this.form) return;
    this.debouncedSubmit = debounce(() => this.onSubmit(), 380);
    this.form.addEventListener('input', (evt) => {
      if (evt.target && evt.target.type === 'range') return;
      this.debouncedSubmit();
    });
    this.form.addEventListener('change', (evt) => {
      if (evt.target && evt.target.name === 'sort_by') {
        const sortDisc = evt.target.closest('details.facets__sort-disclosure');
        if (sortDisc) sortDisc.open = false;
      }
      this.onSubmit();
    });
    this.addEventListener('click', (evt) => {
      const removeLink = evt.target.closest('[data-filter-remove], [data-filter-clear]');
      if (!removeLink) return;
      evt.preventDefault();
      const targetUrl = new URL(removeLink.href, window.location.origin);
      this.renderUrl(targetUrl.pathname + targetUrl.search);
    });

    // Close other filter dropdowns when one opens, and close on outside click or Escape
    this.addEventListener(
      'toggle',
      (evt) => {
        const disclosure = evt.target;
        if (!disclosure.matches || !disclosure.matches('details.facets__disclosure') || !disclosure.open) return;
        this.querySelectorAll('details.facets__disclosure[open]').forEach((other) => {
          if (other !== disclosure) other.open = false;
        });
      },
      true
    );

    if (!window._reneFacetOutsideBound) {
      window._reneFacetOutsideBound = true;
      document.addEventListener('click', (evt) => {
        if (evt.target.closest('details.facets__disclosure')) return;
        document.querySelectorAll('details.facets__disclosure[open]').forEach((d) => {
          d.open = false;
        });
      });
      document.addEventListener('keydown', (evt) => {
        if (evt.key !== 'Escape') return;
        document.querySelectorAll('details.facets__disclosure[open]').forEach((d) => {
          d.open = false;
        });
      });
    }
  }

  onSubmit() {
    const formData = new FormData(this.form);
    const params = new URLSearchParams();
    const pr = this.querySelector('price-range');
    const minBound = pr ? pr.dataset.min : '';
    const maxBound = pr ? pr.dataset.max : '';
    for (const [key, val] of formData.entries()) {
      if (key === 'filter.v.price.gte' && (val === '' || val === minBound)) continue;
      if (key === 'filter.v.price.lte' && (val === '' || val === maxBound)) continue;
      params.append(key, val);
    }
    const url = `${window.location.pathname}?${params.toString()}`;
    this.renderUrl(url);
  }

  async renderUrl(url, pushState = true) {
    const sectionEl = document.getElementById('ProductGridContainer');
    if (!sectionEl) return;
    const sectionId = sectionEl.dataset.id;
    const grid = sectionEl.querySelector('.grid');
    const previousGridHTML = grid ? grid.innerHTML : null;
    if (grid) {
      grid.innerHTML = Array.from({ length: 8 }, () =>
        '<div class="skeleton-card"><div class="skeleton skeleton-card__media"></div><div class="skeleton skeleton-card__line"></div><div class="skeleton skeleton-card__line skeleton-card__line--short"></div></div>'
      ).join('');
    }
    if (this.abortController) this.abortController.abort();
    this.abortController = new AbortController();
    const fetchUrl = new URL(url, window.location.origin);
    fetchUrl.searchParams.set('section_id', sectionId);
    try {
      const response = await fetch(fetchUrl.toString(), { signal: this.abortController.signal });
      if (!response.ok) {
        if (grid && previousGridHTML !== null) grid.innerHTML = previousGridHTML;
        return;
      }
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');

      const newGrid = doc.getElementById('ProductGridContainer');
      if (newGrid) {
        sectionEl.innerHTML = newGrid.innerHTML;
        if (window.initReneUI) window.initReneUI(sectionEl);
      }

      const newChips = doc.getElementById('ActiveFiltersBar');
      const curChips = document.getElementById('ActiveFiltersBar');
      if (newChips && curChips) {
        curChips.innerHTML = newChips.innerHTML;
        curChips.classList.toggle('is-empty', newChips.classList.contains('is-empty'));
        curChips.style.removeProperty('display');
      }

      const newCount = doc.querySelector('.plp-toolbar__count');
      const curCount = document.querySelector('.plp-toolbar__count');
      if (newCount && curCount) {
        curCount.textContent = newCount.textContent;
      }

      const newGroups = doc.getElementById('FilterGroups');
      const curGroups = document.getElementById('FilterGroups');
      if (newGroups && curGroups) {
        const openIndexes = [];
        curGroups.querySelectorAll('details.facets__disclosure').forEach((d, idx) => {
          if (d.open) openIndexes.push(idx);
        });
        curGroups.innerHTML = newGroups.innerHTML;
        if (openIndexes.length) {
          const nextDisclosures = curGroups.querySelectorAll('details.facets__disclosure');
          openIndexes.forEach((idx) => {
            if (nextDisclosures[idx]) nextDisclosures[idx].open = true;
          });
        }
        if (window.initReneUI) window.initReneUI(curGroups);
      }

      const newFooter = doc.getElementById('FilterDrawerFooter');
      const curFooter = document.getElementById('FilterDrawerFooter');
      if (newFooter && curFooter) {
        curFooter.innerHTML = newFooter.innerHTML;
        if (window.initReneUI) window.initReneUI(curFooter);
      }

      if (pushState) window.history.pushState({}, '', url);
    } catch (err) {
      if (err.name !== 'AbortError' && grid && previousGridHTML !== null) {
        grid.innerHTML = previousGridHTML;
      }
    }
  }
}
if (!customElements.get('facet-filters-form')) {
  customElements.define('facet-filters-form', FacetFiltersForm);
  window.addEventListener('popstate', () => {
    const form = document.querySelector('facet-filters-form');
    if (form) form.renderUrl(`${window.location.pathname}${window.location.search}`, false);
  });
}

class PriceRange extends HTMLElement {
  constructor() {
    super();
    this.minRange = this.querySelector('[data-range-min]');
    this.maxRange = this.querySelector('[data-range-max]');
    this.minInput = this.querySelector('[data-price-min]');
    this.maxInput = this.querySelector('[data-price-max]');
    this.minTotal = Number(this.dataset.min) || 0;
    this.maxTotal = Number(this.dataset.max) || 100;

    this.minRange?.addEventListener('input', () => this.syncFromSlider('min'));
    this.maxRange?.addEventListener('input', () => this.syncFromSlider('max'));
    this.minInput?.addEventListener('input', () => this.syncFromInput());
    this.maxInput?.addEventListener('input', () => this.syncFromInput());
  }

  syncFromSlider(changed) {
    let minVal = Number(this.minRange.value);
    let maxVal = Number(this.maxRange.value);
    if (minVal > maxVal) {
      if (changed === 'min') {
        minVal = maxVal;
        this.minRange.value = minVal;
      } else {
        maxVal = minVal;
        this.maxRange.value = maxVal;
      }
    }
    this.minInput.value = minVal;
    this.maxInput.value = maxVal;
    this.updateFill(minVal, maxVal);
  }

  syncFromInput() {
    let minVal = Math.max(this.minTotal, Number(this.minInput.value) || this.minTotal);
    let maxVal = Math.min(this.maxTotal, Number(this.maxInput.value) || this.maxTotal);
    if (minVal > maxVal) {
      minVal = maxVal;
      this.minInput.value = minVal;
    }
    this.minRange.value = minVal;
    this.maxRange.value = maxVal;
    this.updateFill(minVal, maxVal);
  }

  updateFill(minVal, maxVal) {
    const span = Math.max(1, this.maxTotal - this.minTotal);
    const minPct = Math.max(0, Math.min(100, ((minVal - this.minTotal) / span) * 100));
    const maxPct = Math.max(minPct, Math.min(100, ((maxVal - this.minTotal) / span) * 100));
    this.style.setProperty('--range-min', `${minPct}%`);
    this.style.setProperty('--range-max', `${maxPct}%`);
  }
}
if (!customElements.get('price-range')) {
  customElements.define('price-range', PriceRange);
}
