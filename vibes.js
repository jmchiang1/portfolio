// Vibes page: live site previews scaled to fit their cards, and cards that
// open their case study (or the live site)
(function () {
    'use strict';

    // ---- Live previews -------------------------------------------------
    // Each iframe renders at a desktop viewport (1400 x 875) and is scaled
    // to its frame, so the preview looks like the real site on a desktop.
    var IFRAME_NATIVE_WIDTH = 1400;

    function scaleIframes() {
        document.querySelectorAll('.vibes-card-frame').forEach(function (frame) {
            var iframe = frame.querySelector('.vibes-card-iframe');
            if (!iframe) return;
            var width = frame.clientWidth;
            if (!width) return;
            iframe.style.transform = 'scale(' + (width / IFRAME_NATIVE_WIDTH) + ')';
        });
    }

    // Fade each preview in once it has loaded, so there's no white flash
    document.querySelectorAll('.vibes-card-iframe').forEach(function (iframe) {
        iframe.addEventListener('load', function () { iframe.classList.add('is-loaded'); });
        // If load never fires, reveal it anyway
        setTimeout(function () { iframe.classList.add('is-loaded'); }, 8000);
    });

    scaleIframes();

    if ('ResizeObserver' in window) {
        var ro = new ResizeObserver(scaleIframes);
        document.querySelectorAll('.vibes-card-frame').forEach(function (f) { ro.observe(f); });
    } else {
        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(scaleIframes, 80);
        });
    }

    // ---- Cards ---------------------------------------------------------
    // Clicking anywhere on a card opens its case study (data-case), or the
    // live site in a new tab (data-live). The preview iframe ignores the
    // pointer, so the click reaches the card. Real links inside handle
    // themselves.
    document.querySelectorAll('.vibes-card').forEach(function (card) {
        var caseUrl = card.getAttribute('data-case');
        var liveUrl = card.getAttribute('data-live');
        if (!caseUrl && !liveUrl) return;

        card.addEventListener('click', function (e) {
            if (e.target.closest('a, button')) return;
            if (caseUrl) window.location.href = caseUrl;
            else window.open(liveUrl, '_blank', 'noopener,noreferrer');
        });
    });
})();
