(function () {
  function initArchCarousels(root) {
    var scope = root || document;
    var carousels = scope.querySelectorAll('[data-arch-carousel]');

    carousels.forEach(function (wrap) {
      if (wrap.dataset.archBound === 'true') return;
      wrap.dataset.archBound = 'true';

      var track = wrap.querySelector('[data-arch-track]');
      var prevBtn = wrap.querySelector('[data-arch-prev]');
      var nextBtn = wrap.querySelector('[data-arch-next]');
      var dotsWrap = wrap.parentElement.querySelector('[data-arch-dots]');
      if (!track) return;

      var cards = Array.prototype.slice.call(track.children);

      function getPerView() {
        if (window.innerWidth >= 990) return Number(wrap.dataset.colsDesktop || 5);
        if (window.innerWidth >= 640) return 3;
        return 2;
      }

      function buildDots() {
        if (!dotsWrap) return;
        var perView = getPerView();
        var totalPages = Math.max(1, Math.ceil(cards.length / perView));
        dotsWrap.innerHTML = '';

        if (totalPages <= 1) {
          dotsWrap.hidden = true;
          return;
        }
        dotsWrap.hidden = false;

        for (var i = 0; i < totalPages; i++) {
          (function (pageIndex) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'arch-carousel__dot' + (pageIndex === 0 ? ' is-active' : '');
            btn.setAttribute('aria-label', 'Go to page ' + (pageIndex + 1));
            btn.addEventListener('click', function () {
              var target = cards[pageIndex * perView];
              if (target) {
                track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: 'smooth' });
              }
            });
            dotsWrap.appendChild(btn);
          })(i);
        }
      }

      function syncDots() {
        if (!dotsWrap) return;
        var dots = dotsWrap.querySelectorAll('.arch-carousel__dot');
        if (!dots.length) return;
        var maxScroll = track.scrollWidth - track.clientWidth;
        if (maxScroll <= 0) return;
        var active = Math.round((track.scrollLeft / maxScroll) * (dots.length - 1));
        dots.forEach(function (dot, idx) {
          dot.classList.toggle('is-active', idx === active);
        });
      }

      function updateButtons() {
        if (!prevBtn || !nextBtn) return;
        var maxScroll = track.scrollWidth - track.clientWidth - 2;
        prevBtn.disabled = track.scrollLeft <= 2;
        nextBtn.disabled = track.scrollLeft >= maxScroll;
      }

      function scrollStep(direction) {
        var firstCard = track.firstElementChild;
        var step = firstCard ? firstCard.getBoundingClientRect().width + 20 : track.clientWidth * 0.8;
        track.scrollBy({ left: direction * step, behavior: 'smooth' });
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          scrollStep(-1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          scrollStep(1);
        });
      }

      buildDots();
      updateButtons();
      track.addEventListener('scroll', function () {
        updateButtons();
        syncDots();
      }, { passive: true });
      window.addEventListener('resize', function () {
        buildDots();
        updateButtons();
        syncDots();
      });
    });
  }

  initArchCarousels(document);
  document.addEventListener('shopify:section:load', function (event) {
    initArchCarousels(event.target);
  });
})();
