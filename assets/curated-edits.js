(function () {
  function initCuratedEdits(root) {
    var scope = root || document;
    var sections = scope.querySelectorAll('[data-curated-edits]');

    sections.forEach(function (section) {
      if (section.dataset.ceBound === 'true') return;
      section.dataset.ceBound = 'true';

      var track = section.querySelector('[data-ce-track]');
      var dotsWrap = section.querySelector('[data-ce-dots]');
      if (!track || !dotsWrap) return;

      var cards = Array.prototype.slice.call(track.children);
      if (!cards.length) return;

      function getPerView() {
        if (window.innerWidth >= 990) return 4;
        if (window.innerWidth >= 640) return 2;
        return 1;
      }

      function buildDots() {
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
            btn.className = 'curated-edits__dot' + (pageIndex === 0 ? ' is-active' : '');
            btn.setAttribute('aria-label', 'Go to slide ' + (pageIndex + 1));
            btn.addEventListener('click', function () {
              var targetCard = cards[pageIndex * perView];
              if (targetCard) {
                track.scrollTo({
                  left: targetCard.offsetLeft - track.offsetLeft,
                  behavior: 'smooth'
                });
              }
            });
            dotsWrap.appendChild(btn);
          })(i);
        }
      }

      function syncActiveDot() {
        var dots = dotsWrap.querySelectorAll('.curated-edits__dot');
        if (!dots.length) return;
        var maxScroll = track.scrollWidth - track.clientWidth;
        if (maxScroll <= 0) return;

        var ratio = track.scrollLeft / maxScroll;
        var activeIndex = Math.round(ratio * (dots.length - 1));
        dots.forEach(function (dot, idx) {
          dot.classList.toggle('is-active', idx === activeIndex);
        });
      }

      buildDots();
      track.addEventListener('scroll', syncActiveDot, { passive: true });
      window.addEventListener('resize', function () {
        buildDots();
        syncActiveDot();
      });
    });
  }

  initCuratedEdits(document);
  document.addEventListener('shopify:section:load', function (event) {
    initCuratedEdits(event.target);
  });
})();
