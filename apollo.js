// ============================================
// Apollo Racket Club case study — scroll reveal, media embeds
// ============================================

// Scroll-triggered section reveal
(function () {
    var sections = document.querySelectorAll('.cs-section, .cs-header, .cs-divider');
    if (sections.length > 0) sections[0].classList.add('cs-visible');

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('cs-visible');
                observer.unobserve(entry.target);
            }
        });
    }, {
        // Same as SkillCat: trigger as soon as any part of the next section
        // is within 240px of the bottom of the screen, so sections finish
        // fading in before the reader reaches them (no blank gaps, and tall
        // sections on phones always appear).
        threshold: 0,
        rootMargin: '0px 0px 240px 0px'
    });

    sections.forEach(function (section, i) {
        if (i === 0) return;
        observer.observe(section);
    });
})();

// ============================================
// Video / embed source probing.
// Each .sk-video shows a labeled placeholder until its real source exists.
// We probe the source (metadata only) and reveal the media once it loads,
// so the author can drop files into /assets/apollo/ and they light up
// automatically — no markup changes needed.
// ============================================
(function () {
    var reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('.sk-video').forEach(function (fig) {
        var video = fig.querySelector('video.sk-video-el');
        var img = fig.querySelector('img.sk-embed-img');

        function reveal() { fig.classList.add('is-ready'); }

        // Static image embed (e.g. spec sample)
        if (img && !video) {
            var srcImg = img.getAttribute('src');
            if (!srcImg) return;
            var probeImg = new Image();
            probeImg.onload = reveal;
            probeImg.src = srcImg;
            return;
        }

        if (!video) return;

        var sourceEl = video.querySelector('source');
        var src = sourceEl ? sourceEl.getAttribute('src') : video.getAttribute('src');
        if (!src) return;

        var wantsAutoplay = video.hasAttribute('autoplay');
        var replay = fig.querySelector('.sk-replay');

        // Probe with a throwaway element so we don't fight the real <video>.
        var probe = document.createElement('video');
        probe.preload = 'metadata';
        probe.muted = true;

        probe.addEventListener('loadedmetadata', function () {
            reveal();
            video.preload = 'metadata';
            video.load();

            if (wantsAutoplay && !reduceMotion) {
                var p = video.play();
                if (p && p.catch) p.catch(function () { /* autoplay blocked — controls/replay remain */ });
            }
            if (replay) {
                replay.hidden = false;
                replay.addEventListener('click', function () {
                    video.currentTime = 0;
                    var pr = video.play();
                    if (pr && pr.catch) pr.catch(function () {});
                });
            }
        });

        // error → source not present yet; keep the placeholder.
        probe.addEventListener('error', function () { /* no-op */ });

        probe.src = src;
    });
})();

// ============================================
// V1 / V2 identity toggle.
// Tab / tabpanel pattern with arrow-key support. The outgoing panel plays its
// exit before the incoming one enters, so switching back mirrors switching
// forward instead of cutting.
// ============================================
(function () {
    var reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var OUT = 160;

    document.querySelectorAll('[data-versions]').forEach(function (root) {
        var tabs = Array.prototype.slice.call(root.querySelectorAll('.ap-ver-tab'));
        var panels = Array.prototype.slice.call(root.querySelectorAll('.ap-ver-panel'));
        if (tabs.length < 2) return;

        var busy = false;

        function panelFor(ver) {
            return panels.filter(function (p) { return p.getAttribute('data-ver') === ver; })[0];
        }

        function activate(ver, focus) {
            var next = panelFor(ver);
            var current = panels.filter(function (p) { return p.classList.contains('is-active'); })[0];
            if (!next || busy || current === next) return;

            tabs.forEach(function (t) {
                var on = t.getAttribute('data-ver') === ver;
                t.classList.toggle('is-active', on);
                t.setAttribute('aria-selected', on ? 'true' : 'false');
                t.tabIndex = on ? 0 : -1;
                if (on && focus) t.focus();
            });

            function show() {
                next.classList.add('is-active', 'is-entering');
                if (reduceMotion) {
                    next.classList.remove('is-entering');
                    busy = false;
                    return;
                }
                // Next frame, drop is-entering so the transition runs.
                requestAnimationFrame(function () {
                    requestAnimationFrame(function () {
                        next.classList.remove('is-entering');
                        busy = false;
                    });
                });
            }

            if (!current || reduceMotion) {
                if (current) current.classList.remove('is-active', 'is-leaving');
                show();
                return;
            }

            busy = true;
            current.classList.add('is-leaving');
            setTimeout(function () {
                current.classList.remove('is-active', 'is-leaving');
                show();
            }, OUT);
        }

        tabs.forEach(function (tab, i) {
            tab.addEventListener('click', function () {
                activate(tab.getAttribute('data-ver'));
            });
            tab.addEventListener('keydown', function (e) {
                var dir = 0;
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
                else return;
                e.preventDefault();
                var nextTab = tabs[(i + dir + tabs.length) % tabs.length];
                activate(nextTab.getAttribute('data-ver'), true);
            });
        });
    });
})();

// ============================================
// Image carousel. Scroll-snap does the moving, so the track still works by
// swipe, trackpad, or keyboard with JS off. The buttons drive the same scroll
// and the counter follows whatever slide is actually in view.
// ============================================
(function () {
    document.querySelectorAll('[data-carousel]').forEach(function (root) {
        var track = root.querySelector('.ap-carousel-track');
        var slides = Array.prototype.slice.call(root.querySelectorAll('.ap-slide'));
        var count = root.querySelector('.ap-carousel-count');
        var btns = Array.prototype.slice.call(root.querySelectorAll('.ap-carousel-btn'));
        if (!track || slides.length < 2) return;

        function step() {
            // Measured live: the panel may have been hidden at load time.
            var a = slides[0].getBoundingClientRect();
            var b = slides[1].getBoundingClientRect();
            return Math.round(b.left - a.left) || Math.round(a.width);
        }

        function index() {
            var s = step();
            if (!s) return 0;
            return Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / s)));
        }

        function sync() {
            var i = index();
            if (count) count.textContent = (i + 1) + ' / ' + slides.length;
            btns.forEach(function (b) {
                var dir = parseInt(b.getAttribute('data-dir'), 10);
                b.disabled = dir < 0 ? i === 0 : i === slides.length - 1;
            });
        }

        btns.forEach(function (b) {
            b.addEventListener('click', function () {
                var dir = parseInt(b.getAttribute('data-dir'), 10);
                var next = Math.min(slides.length - 1, Math.max(0, index() + dir));
                track.scrollTo({ left: next * step(), behavior: 'smooth' });
            });
        });

        track.addEventListener('keydown', function (e) {
            var dir = 0;
            if (e.key === 'ArrowRight') dir = 1;
            else if (e.key === 'ArrowLeft') dir = -1;
            else return;
            e.preventDefault();
            var next = Math.min(slides.length - 1, Math.max(0, index() + dir));
            track.scrollTo({ left: next * step(), behavior: 'smooth' });
        });

        var t;
        track.addEventListener('scroll', function () {
            clearTimeout(t);
            t = setTimeout(sync, 60);
        }, { passive: true });

        window.addEventListener('resize', function () {
            clearTimeout(t);
            t = setTimeout(sync, 120);
        }, { passive: true });

        sync();
    });
})();
