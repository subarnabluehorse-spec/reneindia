(() => {
  'use strict';

  const escapeHtml = (str) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatIntlMoney = (cents) => {
    const amount = (Number(cents) || 0) / 100;
    const currency = (window.theme && window.theme.currency) || 'USD';
    const locale = (window.theme && window.theme.locale) || undefined;
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
    } catch (e) {
      return `${currency} ${amount.toFixed(2)}`;
    }
  };

  function initArticleShare(scope) {
    scope.querySelectorAll('[data-article-share]').forEach((shareWrap) => {
      if (shareWrap.dataset.reneBound) return;
      shareWrap.dataset.reneBound = 'true';

      const trigger = shareWrap.querySelector('[data-share-trigger]');
      const menu = shareWrap.querySelector('.rene-share-menu');
      const copyBtn = shareWrap.querySelector('[data-share-copy]');
      if (!trigger || !menu) return;

      const closeMenu = () => {
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      };

      trigger.addEventListener('click', async (e) => {
        e.stopPropagation();
        const url = trigger.getAttribute('data-share-url') || window.location.href;
        const title = trigger.getAttribute('data-share-title') || document.title;
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile && navigator.share) {
          try {
            await navigator.share({ title, url });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const nextOpen = menu.hidden;
        menu.hidden = !nextOpen;
        trigger.setAttribute('aria-expanded', String(nextOpen));
      });

      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const url = trigger.getAttribute('data-share-url') || window.location.href;
          try {
            await navigator.clipboard.writeText(url);
            const orig = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            setTimeout(() => {
              copyBtn.textContent = orig;
              closeMenu();
            }, 1200);
          } catch (err) {}
        });
      }

      document.addEventListener('click', (e) => {
        if (!shareWrap.contains(e.target)) closeMenu();
      });
    });
  }

  function initCapsuleBuilders(scope) {
    scope.querySelectorAll('[data-capsule-builder]').forEach((root) => {
      if (root.dataset.reneBound) return;
      root.dataset.reneBound = 'true';

      const slots = root.querySelectorAll('[data-capsule-slot]');
      const listEl = root.querySelector('[data-capsule-summary-list]');
      const countEl = root.querySelector('[data-capsule-count]');
      const totalEl = root.querySelector('[data-capsule-total]');
      const cmpTotalEl = root.querySelector('[data-capsule-compare-total]');
      const savingsEl = root.querySelector('[data-capsule-savings]');
      const addAllBtn = root.querySelector('[data-capsule-add-all]');
      if (!slots.length || !listEl) return;

      const sampleMoney = root.dataset.sampleMoney || '';
      const prefixMatch = String(sampleMoney).match(/^([^0-9.,-]*)/);
      const currencyPrefix = prefixMatch ? prefixMatch[1] : '';

      const formatMoney = (cents) => {
        if (!currencyPrefix) return formatIntlMoney(cents);
        const num = ((cents || 0) / 100).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        return `${currencyPrefix}${num}`;
      };

      const refreshSummary = () => {
        const selected = [];
        let totalCents = 0;
        let compareCents = 0;
        slots.forEach((slot) => {
          const active = slot.querySelector('[data-capsule-option].is-selected');
          const nameLbl = slot.querySelector('[data-slot-selected-name]');
          if (active) {
            const title = active.dataset.title || '';
            const price = Number(active.dataset.price || 0);
            const cmpPrice = Number(active.dataset.comparePrice || price);
            totalCents += price;
            compareCents += Math.max(price, cmpPrice);
            if (nameLbl) nameLbl.textContent = title;
            selected.push({
              id: Number(active.dataset.variantId),
              title,
              priceFormatted: active.dataset.priceFormatted || formatMoney(price),
              compareFormatted: active.dataset.compareFormatted || '',
              img: active.dataset.img || ''
            });
          }
        });

        listEl.innerHTML = selected
          .map(
            (item) =>
              `<div class="rene-capsule__sum-row">${
                item.img ? `<img src="${escapeHtml(item.img)}" alt="" width="40" height="52">` : ''
              }<div style="min-width:0; flex:1;"><div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:0.85rem;">${escapeHtml(item.title)}</div><div class="price" style="font-size:0.78rem;">${
                item.compareFormatted
                  ? `<span style="color:var(--color-sale);">${escapeHtml(item.priceFormatted)}</span> <s class="text-muted">${escapeHtml(item.compareFormatted)}</s>`
                  : `<span class="text-muted">${escapeHtml(item.priceFormatted)}</span>`
              }</div></div></div>`
          )
          .join('');

        if (countEl) countEl.textContent = String(selected.length);
        if (totalEl) totalEl.textContent = formatMoney(totalCents);
        const saved = compareCents - totalCents;
        if (cmpTotalEl && savingsEl) {
          if (saved > 0) {
            cmpTotalEl.textContent = formatMoney(compareCents);
            cmpTotalEl.hidden = false;
            savingsEl.textContent = `You save ${formatMoney(saved)}`;
            savingsEl.hidden = false;
          } else {
            cmpTotalEl.hidden = true;
            savingsEl.hidden = true;
          }
        }
        if (addAllBtn) addAllBtn.disabled = selected.length === 0;
      };

      slots.forEach((slot) => {
        slot.querySelectorAll('[data-capsule-option]').forEach((btn) => {
          btn.addEventListener('click', () => {
            slot.querySelectorAll('[data-capsule-option]').forEach((o) => {
              const isMatch = o === btn;
              o.classList.toggle('is-selected', isMatch);
              o.setAttribute('aria-pressed', String(isMatch));
            });
            refreshSummary();
          });
        });
      });

      if (addAllBtn) {
        addAllBtn.addEventListener('click', async () => {
          const items = [];
          root.querySelectorAll('[data-capsule-option].is-selected').forEach((btn) => {
            const vid = Number(btn.dataset.variantId);
            if (vid) items.push({ id: vid, quantity: 1 });
          });
          if (!items.length) return;
          const orig = addAllBtn.textContent;
          addAllBtn.disabled = true;
          addAllBtn.textContent = 'Adding Wardrobe...';
          try {
            const res = await fetch(`${window.theme.routes.cart_add_url}.js`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ items })
            });
            if (res.ok) {
              addAllBtn.textContent = 'Added to Bag';
              const drawer = document.querySelector('cart-drawer');
              if (drawer) {
                await drawer.refresh();
                drawer.open(false);
              }
            }
          } catch (e) {
          } finally {
            setTimeout(() => {
              addAllBtn.disabled = false;
              addAllBtn.textContent = orig;
            }, 1600);
          }
        });
      }

      refreshSummary();
    });
  }

  function initDropSpotlights(scope) {
    scope.querySelectorAll('[data-drop-spotlight]').forEach((root) => {
      if (root.dataset.reneBound) return;
      root.dataset.reneBound = 'true';

      const timer = root.querySelector('[data-drop-countdown]');
      if (!timer) return;
      const target = Date.parse(timer.dataset.dropCountdown);
      if (Number.isNaN(target)) return;
      const dEl = timer.querySelector('[data-cd-days]');
      const hEl = timer.querySelector('[data-cd-hours]');
      const mEl = timer.querySelector('[data-cd-mins]');
      const sEl = timer.querySelector('[data-cd-secs]');
      const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
      let timerId = null;
      const tick = () => {
        const diff = Math.max(0, target - Date.now());
        const days = Math.floor(diff / 86400000);
        const hrs = Math.floor((diff % 86400000) / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        if (dEl) dEl.textContent = pad(days);
        if (hEl) hEl.textContent = pad(hrs);
        if (mEl) mEl.textContent = pad(mins);
        if (sEl) sEl.textContent = pad(secs);
        if (diff === 0 && timerId) clearInterval(timerId);
      };
      tick();
      timerId = setInterval(tick, 1000);
    });
  }

  function initNewsletterPopups(scope) {
    // Section-based newsletter popup
    scope.querySelectorAll('[data-newsletter-popup]').forEach((popup) => {
      if (popup.dataset.reneBound) return;
      popup.dataset.reneBound = 'true';
      try {
        if (localStorage.getItem('rene_popup_dismissed')) return;
      } catch (e) {}
      setTimeout(() => {
        popup.hidden = false;
        requestAnimationFrame(() => popup.classList.add('is-open'));
      }, Number(popup.dataset.delay) || 5000);
      popup.querySelector('[data-close-popup]')?.addEventListener('click', () => {
        popup.classList.remove('is-open');
        setTimeout(() => {
          popup.hidden = true;
        }, 280);
        try {
          localStorage.setItem('rene_popup_dismissed', '1');
        } catch (e) {}
      });
    });

    // Global theme-settings newsletter popup snippet
    scope.querySelectorAll('[data-nl-popup]').forEach((popup) => {
      if (popup.dataset.reneBound) return;
      popup.dataset.reneBound = 'true';

      const storageKey = 'rene_newsletter_dismissed_at';
      const delayMs = Number(popup.dataset.delay || 4000);
      const freqDays = Number(popup.dataset.frequency || 7);
      const editorPreview = popup.dataset.editorPreview === 'true';
      const hasPostedState = Boolean(popup.querySelector('[data-nl-posted="true"]'));

      const openPopup = () => {
        popup.hidden = false;
        requestAnimationFrame(() => popup.classList.add('is-open'));
      };

      const closePopup = () => {
        popup.classList.remove('is-open');
        try {
          if (freqDays > 0) localStorage.setItem(storageKey, String(Date.now()));
        } catch (e) {}
        setTimeout(() => {
          popup.hidden = true;
        }, 260);
      };

      popup.querySelectorAll('[data-nl-close]').forEach((btn) => {
        btn.addEventListener('click', closePopup);
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !popup.hidden) closePopup();
      });

      if (editorPreview || hasPostedState) {
        openPopup();
        return;
      }

      if (freqDays > 0) {
        try {
          const lastDismissed = Number(localStorage.getItem(storageKey) || 0);
          if (lastDismissed && Date.now() - lastDismissed < freqDays * 86400000) {
            return;
          }
        } catch (e) {}
      }

      setTimeout(openPopup, delayMs);
    });
  }

  function initRecentlyViewed(scope) {
    scope.querySelectorAll('[data-recently-viewed]').forEach(async (sec) => {
      if (sec.dataset.reneBound) return;
      sec.dataset.reneBound = 'true';

      const sectionId = sec.dataset.recentlyViewed;
      const key = 'rene_recently_viewed';
      const current = sec.dataset.currentHandle;
      let items = [];
      try {
        items = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(items)) items = [];
      } catch (e) {
        items = [];
      }
      if (current) {
        items = [current, ...items.filter((h) => h !== current)].slice(0, 8);
        try {
          localStorage.setItem(key, JSON.stringify(items));
        } catch (e) {}
      }
      const others = items.filter((h) => h && h !== current).slice(0, 4);
      if (!others.length) return;
      const grid = document.getElementById(`RecentlyViewedGrid-${sectionId}`);
      if (!grid) return;

      const rootUrl = ((window.theme && window.theme.routes && window.theme.routes.root_url) || '/').replace(/\/?$/, '/');
      const cards = await Promise.all(
        others.map(async (handle) => {
          try {
            const res = await fetch(`${rootUrl}products/${encodeURIComponent(handle)}.js`);
            if (!res.ok) return '';
            const p = await res.json();
            const safeTitle = escapeHtml(p.title);
            const safeUrl = escapeHtml(p.url);
            const imgSrc = p.featured_image ? escapeHtml(p.featured_image) : '';
            const img = imgSrc ? `<img src="${imgSrc}" alt="${safeTitle}" loading="lazy">` : '';
            const priceHtml =
              p.compare_at_price && p.compare_at_price > p.price
                ? `<span class="price__sale">${formatIntlMoney(p.price)}</span> <s class="price__compare">${formatIntlMoney(p.compare_at_price)}</s>`
                : `<span>${formatIntlMoney(p.price)}</span>`;
            return `<article class="product-card"><a href="${safeUrl}" class="product-card__media">${img}</a><div class="product-card__info"><h3 class="product-card__title"><a href="${safeUrl}" class="link-underline">${safeTitle}</a></h3><div class="price">${priceHtml}</div></div></article>`;
          } catch (e) {
            return '';
          }
        })
      );
      grid.innerHTML = cards.join('');
      if (grid.children.length) sec.hidden = false;
    });
  }

  function initShopTheLook(scope) {
    scope.querySelectorAll('[data-shop-the-look]').forEach((root) => {
      if (root.dataset.reneBound) return;
      root.dataset.reneBound = 'true';

      const pins = root.querySelectorAll('[data-lookbook-pin]');
      const cards = root.querySelectorAll('[data-lookbook-card]');
      if (!pins.length || !cards.length) return;

      const activate = (idx) => {
        pins.forEach((p) => {
          const match = p.dataset.lookbookPin === String(idx);
          p.classList.toggle('is-active', match);
          p.setAttribute('aria-pressed', String(match));
        });
        cards.forEach((c) => {
          c.classList.toggle('is-active', c.dataset.lookbookCard === String(idx));
        });
      };

      pins.forEach((pin) => {
        pin.addEventListener('click', () => {
          activate(pin.dataset.lookbookPin);
          const target = root.querySelector(`[data-lookbook-card="${pin.dataset.lookbookPin}"]`);
          if (target && window.innerWidth < 990) {
            target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
        pin.addEventListener('mouseenter', () => activate(pin.dataset.lookbookPin));
      });

      cards.forEach((card) => {
        card.addEventListener('mouseenter', () => activate(card.dataset.lookbookCard));
      });

      const addAllBtn = root.querySelector('[data-add-complete-look]');
      if (addAllBtn) {
        addAllBtn.addEventListener('click', async () => {
          const items = [];
          root.querySelectorAll('.rene-lookbook__form').forEach((wrap) => {
            const select = wrap.querySelector('select[name="id"]');
            const hidden = wrap.querySelector('input[name="id"]');
            const val = select ? select.value : hidden ? hidden.value : '';
            const addBtn = wrap.querySelector('.rene-lookbook__add');
            if (val && (!addBtn || !addBtn.disabled)) {
              items.push({ id: Number(val), quantity: 1 });
            }
          });
          if (!items.length) return;
          const origText = addAllBtn.textContent;
          addAllBtn.disabled = true;
          addAllBtn.textContent = 'Adding Look...';
          try {
            const res = await fetch(`${window.theme.routes.cart_add_url}.js`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ items })
            });
            if (res.ok) {
              addAllBtn.textContent = 'Added to Bag';
              const drawer = document.querySelector('cart-drawer');
              if (drawer) {
                await drawer.refresh();
                drawer.open(false);
              }
            }
          } catch (e) {
          } finally {
            setTimeout(() => {
              addAllBtn.disabled = false;
              addAllBtn.textContent = origText;
            }, 1800);
          }
        });
      }
    });
  }

  function initShopTheMovement(scope) {
    scope.querySelectorAll('[data-shop-movement]').forEach((root) => {
      if (root.dataset.reneBound) return;
      root.dataset.reneBound = 'true';

      const pins = root.querySelectorAll('[data-mv-pin]');
      const cards = root.querySelectorAll('[data-mv-card]');
      const activate = (idx) => {
        pins.forEach((p) => p.classList.toggle('is-active', p.dataset.mvPin === String(idx)));
        cards.forEach((c) => c.classList.toggle('is-active', c.dataset.mvCard === String(idx)));
      };
      pins.forEach((p) => {
        p.addEventListener('click', () => activate(p.dataset.mvPin));
        p.addEventListener('mouseenter', () => activate(p.dataset.mvPin));
      });
      cards.forEach((c) => c.addEventListener('mouseenter', () => activate(c.dataset.mvCard)));
    });
  }

  function initStyleQuizzes(scope) {
    scope.querySelectorAll('[data-style-quiz]').forEach((root) => {
      if (root.dataset.reneBound) return;
      root.dataset.reneBound = 'true';

      const steps = root.querySelectorAll('[data-quiz-step]');
      const results = root.querySelectorAll('[data-quiz-result]');
      const bars = root.querySelectorAll('[data-quiz-bar]');
      const stepLabel = root.querySelector('[data-quiz-step-label]');
      const progressWrap = root.querySelector('[data-quiz-progress-wrap]');
      const scores = [0, 0, 0];

      const showStep = (idx) => {
        steps.forEach((s) => {
          s.hidden = s.dataset.quizStep !== String(idx);
        });
        results.forEach((r) => {
          r.hidden = true;
        });
        if (progressWrap) progressWrap.hidden = false;
        if (stepLabel) stepLabel.textContent = `Step ${idx + 1} of 3`;
        bars.forEach((b, i) => b.classList.toggle('is-active', i <= idx));
      };

      const showResult = () => {
        steps.forEach((s) => {
          s.hidden = true;
        });
        if (progressWrap) progressWrap.hidden = true;
        let bestIdx = 0;
        if (scores[1] > scores[bestIdx]) bestIdx = 1;
        if (scores[2] > scores[bestIdx]) bestIdx = 2;
        const clampedIdx = Math.min(bestIdx, Math.max(0, results.length - 1));
        results.forEach((r) => {
          r.hidden = r.dataset.quizResult !== String(clampedIdx);
        });
      };

      root.querySelectorAll('[data-quiz-answer]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const stepIdx = Number(btn.dataset.quizAnswer);
          const tagIdx = Number(btn.dataset.quizTag || 0);
          scores[tagIdx] = (scores[tagIdx] || 0) + 1;
          if (stepIdx < 2) {
            showStep(stepIdx + 1);
          } else {
            showResult();
          }
        });
      });

      root.querySelectorAll('[data-quiz-back]').forEach((btn) => {
        btn.addEventListener('click', () => showStep(Number(btn.dataset.quizBack || 0)));
      });

      root.querySelectorAll('[data-quiz-retake]').forEach((btn) => {
        btn.addEventListener('click', () => {
          scores[0] = 0;
          scores[1] = 0;
          scores[2] = 0;
          showStep(0);
        });
      });
    });
  }

  function initReneSections(scope) {
    const root = scope && scope.querySelectorAll ? scope : document;
    initArticleShare(root);
    initCapsuleBuilders(root);
    initDropSpotlights(root);
    initNewsletterPopups(root);
    initRecentlyViewed(root);
    initShopTheLook(root);
    initShopTheMovement(root);
    initStyleQuizzes(root);
  }

  // Global delegated click handlers (replacing inline onclick attributes)
  document.addEventListener('click', async (e) => {
    const dismissBtn = e.target.closest('[data-dismiss-announcement]');
    if (dismissBtn) {
      dismissBtn.closest('.announcement-bar')?.remove();
      return;
    }

    const scrollTopBtn = e.target.closest('[data-scroll-top]');
    if (scrollTopBtn) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const filterToggleBtn = e.target.closest('[data-toggle-filter-groups]');
    if (filterToggleBtn) {
      const g = document.getElementById('FilterGroups');
      if (g) {
        g.classList.toggle('is-mobile-open');
        filterToggleBtn.setAttribute('aria-expanded', String(g.classList.contains('is-mobile-open')));
      }
      return;
    }

    const copyBtn = e.target.closest('[data-copy-text]');
    if (copyBtn) {
      const text = copyBtn.getAttribute('data-copy-text') || '';
      if (navigator.clipboard && text) {
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = 'Copied!';
        } catch (err) {}
      }
      return;
    }

    const printBtn = e.target.closest('[data-print-page]');
    if (printBtn) {
      window.print();
      return;
    }

    const authToggle = e.target.closest('[data-toggle-auth-panel]');
    if (authToggle) {
      e.preventDefault();
      const target = authToggle.getAttribute('data-toggle-auth-panel');
      const login = document.getElementById('login');
      const recover = document.getElementById('recover');
      if (login && recover) {
        login.hidden = target !== 'login';
        recover.hidden = target !== 'recover';
      }
      return;
    }

    const discountBtn = e.target.closest('[data-apply-cart-discount]');
    if (discountBtn) {
      const inp = document.getElementById('CartPageDiscount');
      const v = inp ? inp.value.trim() : '';
      if (!v) return;
      const sectionId = discountBtn.getAttribute('data-section-id') || '';
      const orig = discountBtn.textContent;
      discountBtn.disabled = true;
      discountBtn.textContent = '...';
      const root = (window.theme && window.theme.routes && window.theme.routes.root_url) || '/';
      try {
        await fetch(`${root}discount/${encodeURIComponent(v)}`, { credentials: 'same-origin' });
        if (sectionId) {
          const res = await fetch(`${window.location.pathname}?section_id=${encodeURIComponent(sectionId)}`);
          if (res.ok) {
            const html = await res.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const next = doc.getElementById('CartSummary');
            const cur = document.getElementById('CartSummary');
            if (next && cur) {
              cur.innerHTML = next.innerHTML;
              return;
            }
          }
        }
        window.location = `${root}discount/${encodeURIComponent(v)}?redirect=/cart#CartSummary`;
      } catch (err) {
        window.location = `/discount/${encodeURIComponent(v)}?redirect=/cart#CartSummary`;
      } finally {
        discountBtn.disabled = false;
        discountBtn.textContent = orig;
      }
    }
  });

  // Global delegated input handler (replacing inline oninput attributes)
  document.addEventListener('input', (e) => {
    const compareInput = e.target.closest('[data-compare-range]');
    if (compareInput) {
      const container = compareInput.closest('.img-compare');
      if (container) container.style.setProperty('--compare-pos', `${compareInput.value}%`);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initReneSections(document));
  } else {
    initReneSections(document);
  }
  document.addEventListener('shopify:section:load', (evt) => initReneSections(evt.target));
})();
