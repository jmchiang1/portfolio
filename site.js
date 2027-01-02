// site.js: the light/dark switch, the sticky header and back-to-top, and the
// site's motion: smooth scroll, reveal on load/scroll, stat count-up, page
// transitions, the nav hover glide.
// The starting theme and the html.js flag are set before first paint by the
// inline script in each page's <head>.
(function () {
    'use strict';

    var root = document.documentElement;
    var KEY = 'jc-theme';

    // Pages open at the top, a reload included. The browser's own restore is
    // switched off for that (Chrome reads the setting from the visit before,
    // so it has to be off on every visit), and Back / Forward put you back
    // where you were from a position saved as you left. #section links still
    // land on their section.
    var navEntry = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var scrollKey = 'jc-scroll:' + location.pathname;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (navEntry && navEntry.type === 'back_forward') {
        var savedY = 0;
        try { savedY = +sessionStorage.getItem(scrollKey) || 0; } catch (err) {}
        var restoreY = function () {
            if (window.siteLenis) window.siteLenis.scrollTo(savedY, { immediate: true, force: true });
            else window.scrollTo(0, savedY);
        };
        if (document.readyState === 'complete') setTimeout(restoreY, 0);
        else window.addEventListener('load', restoreY);
    } else if (!location.hash) {
        window.scrollTo(0, 0);
    }
    window.addEventListener('pagehide', function () {
        try { sessionStorage.setItem(scrollKey, String(Math.round(window.scrollY))); } catch (err) {}
    });

    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Mobile menu -------------------------------------------------------------
    // Below 960px the header is one slim row: the logo, a case study's Summary
    // switch, and a menu button. The menu opens a full-screen sheet under the
    // header with the pages as big links, a case study's sections ("On this
    // page"), and at the bottom LinkedIn / GitHub / Resume in a row of three
    // plus an Appearance switch. It's built here, before the theme code below, so its theme
    // button is wired up with the others.
    (function () {
        var headerEl = document.querySelector('.site-header');
        if (!headerEl) return;
        var PAGES = [['Work', '/'], ['Motion', '/motion'], ['Vibes', '/vibes'], ['About', '/about'], ['Visitors', '/visitors']];
        var LINKS = [
            ['LinkedIn', 'https://www.linkedin.com/in/jmchiang5/', '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>'],
            ['GitHub', 'https://github.com/jmchiang1', '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .3"/></svg>'],
            ['Resume', 'assets/Jonathan-Chiang-Design-Resume-2026.pdf', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>']
        ];
        var sectionNav = headerEl.querySelector('.cs-nav-links');
        var mainNav = headerEl.querySelector('.site-nav:not(.cs-nav-links)');
        var themed = !document.documentElement.hasAttribute('data-theme-lock');

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'menu-btn';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'siteMenu');
        btn.setAttribute('aria-label', 'Open menu');
        btn.innerHTML = '<span></span><span></span>';
        headerEl.appendChild(btn);

        var sheet = document.createElement('div');
        sheet.className = 'menu-sheet';
        sheet.id = 'siteMenu';
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-modal', 'true');
        sheet.setAttribute('aria-label', 'Menu');
        sheet.hidden = true;
        var here = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
        var pages = PAGES.map(function (pg, i) {
            var on = pg[1] === here || (pg[1] !== '/' && here.indexOf(pg[1]) === 0);
            return '<a class="menu-page" style="--i:' + i + '" href="' + pg[1] + '"' + (on ? ' aria-current="page"' : '') + '>' + pg[0] + '</a>';
        }).join('');
        var links = LINKS.map(function (l, i) {
            return '<a class="menu-link" style="--i:' + (i + 6) + '" href="' + l[1] + '" target="_blank" rel="noopener noreferrer">' + l[2] + '<span>' + l[0] + '<i aria-hidden="true">↗</i></span><span class="sr-only"> (opens in a new tab)</span></a>';
        }).join('');
        var theme = themed ? '<div class="menu-theme-row" style="--i:9"><span>Appearance</span>' +
            '<button type="button" class="menu-switch" role="switch" aria-label="Dark mode" data-theme-toggle>' +
            '<svg class="sw-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
            '<svg class="sw-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' +
            '</button></div>' : '';
        sheet.innerHTML = '<div class="menu-sheet-inner">' +
            (sectionNav ? '<p class="menu-label">On this page</p><nav class="menu-sections" aria-label="Sections"></nav><p class="menu-label">Pages</p>' : '') +
            '<nav class="menu-pages" aria-label="Pages">' + pages + '</nav>' +
            '<div class="menu-foot"><div class="menu-links">' + links + '</div>' + theme + '</div></div>';
        document.body.appendChild(sheet);
        var sections = sheet.querySelector('.menu-sections');

        // A case study's sections, as they stand now (Summary hides some)
        function fillSections() {
            if (!sections) return;
            sections.innerHTML = '';
            Array.prototype.forEach.call(sectionNav.querySelectorAll('.nav-link'), function (a, i) {
                if (a.hidden) return;
                var c = document.createElement('a');
                c.className = 'menu-section';
                c.href = a.getAttribute('href');
                c.textContent = a.textContent;
                c.style.setProperty('--i', i);
                c.addEventListener('click', function (e) {
                    e.preventDefault();
                    close(false);
                    // after the sheet is gone and the page scrolls again
                    setTimeout(function () { a.click(); }, 260);
                });
                sections.appendChild(c);
            });
        }

        var openNow = false, timer = 0;
        function open() {
            if (openNow) return;
            openNow = true;
            clearTimeout(timer);
            fillSections();
            sheet.style.setProperty('--menu-top', Math.round(headerEl.getBoundingClientRect().bottom) + 'px');
            // line the menu up with the logo
            var logo = headerEl.querySelector('.site-logo');
            if (logo) sheet.style.setProperty('--menu-x', Math.round(logo.getBoundingClientRect().left) + 'px');
            sheet.hidden = false;
            sheet.classList.remove('is-closing');
            // items leave bottom-first on closing, so they need the count
            var last = 0;
            Array.prototype.forEach.call(sheet.querySelectorAll('[style*="--i"]'), function (el) { last = Math.max(last, +el.style.getPropertyValue('--i') || 0); });
            sheet.style.setProperty('--n', last);
            root.classList.add('menu-open');
            sheet.offsetWidth;
            sheet.classList.add('is-open');
            root.style.overflow = 'hidden';
            btn.setAttribute('aria-expanded', 'true');
            btn.setAttribute('aria-label', 'Close menu');
            var first = sheet.querySelector('a, button');
            if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
        }
        function close(refocus) {
            if (!openNow) return;
            openNow = false;
            sheet.classList.remove('is-open');
            sheet.classList.add('is-closing');
            btn.setAttribute('aria-expanded', 'false');
            btn.setAttribute('aria-label', 'Open menu');
            timer = setTimeout(function () {
                sheet.hidden = true;
                sheet.classList.remove('is-closing');
                root.style.overflow = '';
                root.classList.remove('menu-open');
            }, reduce ? 160 : 420);
            if (refocus) btn.focus({ preventScroll: true });
        }
        btn.addEventListener('click', function () { if (openNow) close(true); else open(); });
        // Picking Summary or Full story in the header with the menu open closes
        // the menu, so you see the case study change (cs-nav.js switches it)
        headerEl.addEventListener('click', function (e) {
            if (openNow && e.target.closest && e.target.closest('.cs-depth button')) close(false);
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openNow) close(true); });
        window.addEventListener('resize', function () { if (openNow && window.innerWidth > 960) close(false); });
        // keep Tab inside the open sheet (and the button that closes it)
        sheet.addEventListener('keydown', function (e) {
            if (e.key !== 'Tab') return;
            var items = [btn].concat(Array.prototype.slice.call(sheet.querySelectorAll('a, button')));
            var i = items.indexOf(document.activeElement);
            if (e.shiftKey && i <= 1) { e.preventDefault(); btn.focus(); }
            else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); btn.focus(); }
        });
    })();

    function current() {
        return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }

    function label(btn) {
        // the menu's switch keeps its name ("Dark mode") and reports on/off
        if (btn.getAttribute('role') === 'switch') { btn.setAttribute('aria-checked', String(current() === 'dark')); return; }
        btn.setAttribute('aria-label', current() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }

    function apply(theme) {
        root.setAttribute('data-theme', theme);
        try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode: just don't remember */ }
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0d0c' : '#f4f3ef');
        document.querySelectorAll('[data-theme-toggle]').forEach(label);
    }

    // Going to light, the new theme washes out in a circle from the button;
    // going to dark, the light theme shrinks back into it (where view
    // transitions exist). Otherwise it just switches.
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
        label(btn);
        btn.addEventListener('click', function () {
            var next = current() === 'dark' ? 'light' : 'dark';
            if (reduce || !document.startViewTransition) { apply(next); return; }
            var r = btn.getBoundingClientRect();
            var x = r.left + r.width / 2, y = r.top + r.height / 2;
            var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            root.style.setProperty('--tx', x + 'px');
            root.style.setProperty('--ty', y + 'px');
            root.style.setProperty('--tr', far + 'px');
            root.classList.add('theme-vt');
            root.classList.toggle('theme-vt-dark', next === 'dark');
            var vt = document.startViewTransition(function () { apply(next); });
            vt.finished.finally(function () { root.classList.remove('theme-vt', 'theme-vt-dark'); });
        });
    });

    // ---- Sticky header ---------------------------------------------------------
    // Always on screen. Once you scroll it settles into a floating bar.
    // Back-to-top shows after the first screen.
    var bar = document.querySelector('.site-header-bar');
    var header = bar || document.querySelector('.site-header');
    var toTop = document.querySelector('.back-to-top');
    var ticking = false;

    function updateHeader() {
        ticking = false;
        var y = Math.max(window.scrollY || 0, 0);
        if (header) {
            header.classList.toggle('is-condensed', y > 24);
            if (bar) bar.classList.toggle('is-scrolled', y > 8);
        }
        if (toTop) toTop.classList.toggle('is-visible', y > window.innerHeight * 0.8);
    }

    window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(updateHeader); }
    }, { passive: true });
    updateHeader();

    // Follow the system while the visitor hasn't picked a side
    // (Pages marked data-theme-lock, the case studies, keep their own palette.)
    var mq = window.matchMedia && matchMedia('(prefers-color-scheme: light)');
    if (mq && mq.addEventListener && !root.hasAttribute('data-theme-lock')) {
        mq.addEventListener('change', function (e) {
            var saved = null;
            try { saved = localStorage.getItem(KEY); } catch (err) {}
            if (!saved) {
                root.setAttribute('data-theme', e.matches ? 'light' : 'dark');
                document.querySelectorAll('[data-theme-toggle]').forEach(label);
            }
        });
    }

    // ---- Reveal on load and on scroll ---------------------------------------
    // Keep this list in step with the selectors in site.css (Motion section).
    var REVEAL = [
        '[data-reveal]',
        '.hero > :not([data-words])', '.page-head > *', '.vis-hero > *', '.typing-hero > *', '.about-hero > *',
        '.work-card', '.motion-card', '.vibes-card',
        '.equip-sheet', '.equip-side > *', '.select-panel',
        '.cs-next-heading', '.cs-next-card'
    ].join(',');

    root.classList.add('js');
    window.__siteReady = true;

    var CARDS = '.work-card, .motion-card, .vibes-card, .equip-sheet, .equip-side > *, .select-panel, .cs-next-card';
    var items = Array.prototype.slice.call(document.querySelectorAll(REVEAL));
    var STEP = 80;     // ms between items that arrive together
    var MAX = 400;     // cap so a long batch never drags
    var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

    // Runs as its own animation (Web Animations), so a card's hover
    // transition in its page CSS can't cancel it.
    function show(el, delay) {
        var card = el.matches(CARDS);
        el.classList.add('is-in');
        if (el.animate) {
            el.animate([
                { opacity: 0, translate: '0 ' + (card ? 40 : 16) + 'px' },
                { opacity: 1, translate: '0 0' }
            ], { duration: card ? 800 : 650, delay: delay, easing: EASE, fill: 'backwards' });
        }
        countUp(el);
    }

    if (reduce || !('IntersectionObserver' in window)) {
        items.forEach(function (el) { el.classList.add('is-in'); });
    } else {
        // Any part of an item past the 94% line counts (threshold 0): a tall
        // block that starts near the bottom edge (About's bag) mustn't wait
        // for a scroll.
        var io = new IntersectionObserver(function (entries) {
            var batch = entries.filter(function (e) { return e.isIntersecting; });
            batch.forEach(function (e, i) {
                show(e.target, Math.min(i * STEP, MAX));
                io.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
        items.forEach(function (el) { io.observe(el); });
    }

    // ---- Headline intro --------------------------------------------------------
    // A [data-words] headline (Home's tagline) comes in word by word: each word
    // rises a little and sharpens out of a soft blur, 70ms after the last.
    // Screen readers get the sentence whole from aria-label.
    Array.prototype.forEach.call(document.querySelectorAll('[data-words]'), function (h) {
        h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
        var words = [];
        (function split(node) {
            Array.prototype.slice.call(node.childNodes).forEach(function (n) {
                if (n.nodeType === 1) { split(n); return; }
                if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
                var frag = document.createDocumentFragment();
                n.nodeValue.split(/(\s+)/).forEach(function (part) {
                    if (!part) return;
                    if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
                    var w = document.createElement('span');
                    w.className = 'w';
                    w.setAttribute('aria-hidden', 'true');
                    w.textContent = part;
                    frag.appendChild(w);
                    words.push(w);
                });
                node.replaceChild(frag, n);
            });
        })(h);
        h.classList.add('is-split');
        if (reduce || !words[0].animate) return;
        words.forEach(function (w, i) {
            w.animate([
                { opacity: 0, translate: '0 0.28em', filter: 'blur(12px)' },
                { opacity: 1, translate: '0 0', filter: 'blur(0)' }
            ], { duration: 1000, delay: 150 + i * 70, easing: EASE, fill: 'backwards' });
        });
    });

    // ---- Code-review diff ----------------------------------------------------
    // Hovering a [data-ship] word (Home's "shipped") adds it like a line in a
    // pull request: a green highlight sweeps in behind it, a + appears in the
    // margin and "+1 line · approved" fades in below. Leaving runs it back out.
    // Touch screens toggle it with a tap.
    Array.prototype.forEach.call(document.querySelectorAll('[data-ship]'), function (el) {
        var hl = document.createElement('span');
        hl.className = 'ship-diff';
        hl.setAttribute('aria-hidden', 'true');
        var plus = document.createElement('span');
        plus.className = 'ship-plus';
        plus.setAttribute('aria-hidden', 'true');
        plus.textContent = '+';
        var note = document.createElement('span');
        note.className = 'ship-note';
        note.setAttribute('aria-hidden', 'true');
        note.innerHTML = '<b>+1</b> line · approved';
        el.insertBefore(hl, el.firstChild);
        el.insertBefore(plus, el.firstChild);
        el.appendChild(note);
        function on() { el.classList.add('is-shipping'); }
        function off() { el.classList.remove('is-shipping'); }
        el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
        el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') off(); });
        el.addEventListener('pointerup', function (e) {
            if (e.pointerType !== 'mouse') el.classList.toggle('is-shipping');
        });
    });

    // ---- Stats count up as their card arrives --------------------------------
    // "348", "~400", "5000+", "20+" count; words like "Epic" are left alone.
    var NUM = /^(~?)(\d[\d,]*)(\+?)$/;

    function countUp(scope) {
        if (reduce) return;
        var nums = scope.matches && scope.matches('[data-count]') ? [scope] : scope.querySelectorAll('.work-stats dd, [data-count]');
        Array.prototype.forEach.call(nums, function (el) {
            var m = NUM.exec(el.textContent.trim());
            if (!m || el.__counted) return;
            el.__counted = true;
            var final = el.textContent;
            var target = parseInt(m[2].replace(/,/g, ''), 10);
            var comma = m[2].indexOf(',') !== -1;
            var start = null;
            var DUR = 900;
            el.style.fontVariantNumeric = 'tabular-nums';
            function frame(t) {
                if (start === null) start = t;
                var p = Math.min((t - start) / DUR, 1);
                var eased = 1 - Math.pow(1 - p, 3);
                var n = Math.round(target * eased);
                el.textContent = m[1] + (comma ? n.toLocaleString('en-US') : n) + m[3];
                if (p < 1) requestAnimationFrame(frame);
                else el.textContent = final;
            }
            requestAnimationFrame(frame);
        });
    }

    // ---- Page transitions ----------------------------------------------------
    // Outgoing page: if the header has scrolled away, unname it so the new
    // header doesn't swoop down from above the screen. The snapshot can't hold
    // a playing video, so each one on screen is swapped for a still of the
    // frame it's showing (its poster until then); without it the mockup's bare
    // navy or black frame would flash.
    function holdFrame(v) {
        var b = v.getBoundingClientRect();
        if (!b.width || b.bottom < 0 || b.top > innerHeight) return;
        var cs = getComputedStyle(v), still;
        v.pause();
        if (v.readyState >= 2 && v.videoWidth) {
            var k = Math.min(1, v.offsetWidth * Math.min(devicePixelRatio || 1, 2) / v.videoWidth);
            still = document.createElement('canvas');
            still.width = Math.round(v.videoWidth * k);
            still.height = Math.round(v.videoHeight * k);
            still.getContext('2d').drawImage(v, 0, 0, still.width, still.height);
        } else if (v.poster) {
            still = new Image();
            still.src = v.poster;
        } else return;
        still.className = 'vt-still';
        still.setAttribute('aria-hidden', 'true');
        still.style.cssText = 'position:absolute;margin:0;max-width:none;pointer-events:none;left:' + v.offsetLeft + 'px;top:' + v.offsetTop +
            'px;width:' + v.offsetWidth + 'px;height:' + v.offsetHeight + 'px;object-fit:' + cs.objectFit +
            ';object-position:' + cs.objectPosition + ';border-radius:' + cs.borderRadius;
        v.parentNode.insertBefore(still, v.nextSibling);
    }
    window.addEventListener('pageswap', function (e) {
        if (!e.viewTransition) return;
        var header = document.querySelector('.site-header-bar') || document.querySelector('.site-header');
        if (header && header.getBoundingClientRect().bottom < 0) root.classList.add('vt-unnamed');
        Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) {
            try { holdFrame(v); } catch (err) { /* keep leaving */ }
        });
        root.classList.add('vt-leaving');
    });

    // Coming back (Back button, page restored from cache): undo the above
    window.addEventListener('pageshow', function (e) {
        root.classList.remove('vt-leaving', 'vt-unnamed');
        Array.prototype.forEach.call(document.querySelectorAll('.vt-still'), function (s) {
            var v = s.previousElementSibling;
            s.remove();
            if (e.persisted && v && v.autoplay) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        });
        if (e.persisted && window.VideoBudget) window.VideoBudget.refresh();
    });

    // Incoming page: hold looping videos still until the fade finishes (macOS
    // Chrome can paint a playing video on top of the transition snapshot).
    window.addEventListener('pagereveal', function (e) {
        if (!e.viewTransition) return;
        var vb = window.VideoBudget;
        if (vb) { vb.hold = true; vb.refresh(); }
        e.viewTransition.finished.finally(function () {
            var v = window.VideoBudget;
            if (v) { v.hold = false; v.refresh(); }
        });
    });

    // ---- Smooth scroll (Lenis) ----------------------------------------------
    // A slightly lagging, eased wheel scroll. Touch keeps the phone's own
    // native scrolling. Pauses whenever a page locks scrolling for a modal.
    var lenis = null;
    if (!reduce && window.Lenis) {
        var barH = bar ? bar.offsetHeight : 0;
        lenis = new window.Lenis({
            lerp: 0.085,
            wheelMultiplier: 1,
            smoothWheel: true,
            allowNestedScroll: true,
            autoRaf: true,
            anchors: { offset: -(barH + 16) }
        });
        window.siteLenis = lenis;

        var locked = function () {
            return getComputedStyle(document.body).overflowY === 'hidden';
        };
        var syncLock = function () {
            if (locked()) lenis.stop(); else lenis.start();
        };
        new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });

        // Scrollable panels (chat, leaderboard, modals) scroll on their own
        ['.mc-panel', '.mc-messages', '.leaderboard-panel', '.modal-overlay', '.edit-modal-panel', '.visitor-modal-card', '[role="dialog"]']
            .forEach(function (sel) {
                document.querySelectorAll(sel).forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });
            });
    }

    // ---- Nav hover glide -----------------------------------------------------
    document.querySelectorAll('.site-nav:not(.cs-nav-links)').forEach(function (nav) {
        if (reduce) return;
        var glide = document.createElement('span');
        glide.className = 'nav-glide';
        glide.setAttribute('aria-hidden', 'true');
        nav.insertBefore(glide, nav.firstChild);
        var moveTo = function (a) {
            glide.style.width = a.offsetWidth + 'px';
            glide.style.translate = a.offsetLeft + 'px 0';
            glide.classList.add('is-on');
        };
        nav.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('mouseenter', function () {
                if (a.getAttribute('aria-current') === 'page') { glide.classList.remove('is-on'); return; }
                // First hover appears in place rather than sliding in from the left
                if (!glide.classList.contains('is-on')) {
                    glide.style.transition = 'none';
                    moveTo(a);
                    glide.offsetWidth; // apply before re-enabling the slide
                    glide.style.removeProperty('transition');
                } else {
                    moveTo(a);
                }
            });
        });
        nav.addEventListener('mouseleave', function () { glide.classList.remove('is-on'); });
    });

    // ---- Home cards: the brand glow follows the cursor ----------------------
    // Sets --mx / --my (px inside the card) for the radial glow in home.css,
    // easing toward the pointer with a slight lag so it trails rather than
    // sticks. Mouse and trackpad only; with reduced motion it jumps straight
    // to the cursor.
    var finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (finePointer) {
        document.querySelectorAll('.work-card').forEach(function (card) {
            var gx = null, gy = null, tx = 0, ty = 0, raf = 0;
            var paint = function () {
                card.style.setProperty('--mx', gx.toFixed(1) + 'px');
                card.style.setProperty('--my', gy.toFixed(1) + 'px');
            };
            var glide = function () {
                if (gx === null) { raf = 0; return; }
                gx += (tx - gx) * 0.12;
                gy += (ty - gy) * 0.12;
                paint();
                raf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(glide) : 0;
            };
            card.addEventListener('pointermove', function (e) {
                var r = card.getBoundingClientRect();
                tx = e.clientX - r.left;
                ty = e.clientY - r.top;
                // Entering: start where the cursor came in, not from the old spot
                if (gx === null || reduce) { gx = tx; gy = ty; paint(); return; }
                if (!raf) raf = requestAnimationFrame(glide);
            });
            card.addEventListener('pointerleave', function () { gx = null; });
        });
    }

})();

// ---- Pill beside the cursor ------------------------------------------------
// Over a project card (Home's work cards, the case studies' "More case
// studies" cards) a small pill follows the pointer, just below and to the
// right of it; the cursor itself stays. It says what a click there does:
// "View case study" on the card, and over one of the card's own buttons (App
// Store, website, demo) that button's action, from its data-pill attribute or
// else its text, with an arrow out for links that open a new tab. It pops in
// on entering a card, swaps its words in place, and shrinks away on leaving.
// Mouse and trackpad only.
(function () {
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var cards = document.querySelectorAll('.work-card, .cs-next-card');
    if (!cards.length) return;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    var ARROW = '<svg class="cursor-pill-go" width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 7h8M7.5 3.5L11 7l-3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var OUT = '<svg class="cursor-pill-go" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M4 2.5h5.5V8M9.25 2.75L2.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var CASE = 'View case study';

    var pill = document.createElement('div');
    pill.className = 'cursor-pill';
    pill.setAttribute('aria-hidden', 'true');
    pill.innerHTML = '<span class="cursor-pill-in"></span>';
    var inner = pill.firstChild;
    document.body.appendChild(pill);

    var label = '';
    function setLabel(text, external) {
        var key = text + (external ? '|out' : '');
        if (key === label) return;
        var first = !label;
        label = key;
        inner.innerHTML = '<span class="cursor-pill-text">' + text.replace(/[<&]/g, '') + '</span>' + (external ? OUT : ARROW);
        if (!first && !still) {
            inner.classList.remove('is-swap');
            void inner.offsetWidth;          // restart the swap animation
            inner.classList.add('is-swap');
        }
    }

    var OFF_X = 16, OFF_Y = 20;
    var x = 0, y = 0, tx = 0, ty = 0, px = 0, py = 0, raf = 0, shown = false;

    function place() { pill.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }
    function frame() {
        x += (tx - x) * 0.28;
        y += (ty - y) * 0.28;
        place();
        raf = (Math.abs(tx - x) > 0.2 || Math.abs(ty - y) > 0.2) ? requestAnimationFrame(frame) : 0;
    }
    function show(v) {
        if (v === shown) return;
        shown = v;
        pill.classList.toggle('is-on', v);
    }
    function aim(cx, cy, jump) {
        px = cx; py = cy;
        tx = cx + OFF_X; ty = cy + OFF_Y;
        if (jump || still) { x = tx; y = ty; place(); return; }
        if (!raf) raf = requestAnimationFrame(frame);
    }
    // What a click at this spot does
    function describe(target) {
        var a = target.closest('a, button');
        var own = a && !a.classList.contains('work-link') && !a.classList.contains('work-card') && !a.classList.contains('cs-next-card');
        if (!own) { setLabel(CASE, false); return; }
        var text = a.getAttribute('data-pill') || (a.textContent || '').replace(/\s+/g, ' ').trim() || a.getAttribute('aria-label') || CASE;
        setLabel(text, a.target === '_blank');
    }

    Array.prototype.forEach.call(cards, function (card) {
        card.addEventListener('pointerenter', function (e) {
            describe(e.target);
            aim(e.clientX, e.clientY, true);
        });
        card.addEventListener('pointermove', function (e) {
            describe(e.target);
            aim(e.clientX, e.clientY, false);
            show(true);
        });
        card.addEventListener('pointerleave', function () { show(false); });
    });

    // A card can scroll out from under a still pointer: check what's there now
    window.addEventListener('scroll', function () {
        if (!shown) return;
        var under = document.elementFromPoint(px, py);
        if (!under || !under.closest('.work-card, .cs-next-card')) show(false);
        else describe(under);
    }, { passive: true });
})();

// ---- Gliding tabs ----------------------------------------------------------
// A [data-glide-tabs] group of buttons behaves like the main nav: a soft
// highlight glides between tabs under the pointer, and the selected tab's pill
// slides over when another is picked (the group's own script marks the
// selected tab with .active or aria-pressed/aria-selected; this follows it).
(function () {
    var groups = document.querySelectorAll('[data-glide-tabs]');
    if (!groups.length) return;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    Array.prototype.forEach.call(groups, function (group) {
        var thumb = document.createElement('span');
        thumb.className = 'tabs-thumb';
        var glide = document.createElement('span');
        glide.className = 'tabs-glide';
        [thumb, glide].forEach(function (n) { n.setAttribute('aria-hidden', 'true'); group.insertBefore(n, group.firstChild); });
        var tabs = Array.prototype.slice.call(group.querySelectorAll('button, a'));

        function put(node, tab) {
            node.style.width = tab.offsetWidth + 'px';
            node.style.height = tab.offsetHeight + 'px';
            node.style.translate = tab.offsetLeft + 'px ' + tab.offsetTop + 'px';
        }
        function selected() {
            return group.querySelector('.active, [aria-pressed="true"], [aria-selected="true"]');
        }
        // Without a transition: for the first paint, and when the group was
        // hidden (a closed panel) and has only now been laid out
        function jump(node, tab) {
            node.classList.add('no-slide');
            put(node, tab);
            node.offsetWidth;
            node.classList.remove('no-slide');
        }
        function sync(instant) {
            var tab = selected();
            if (!tab || !tab.offsetWidth) {
                if (thumb.classList.contains('is-on')) thumb.classList.remove('is-on');
                return;
            }
            if (instant || !thumb.classList.contains('is-on')) jump(thumb, tab); else put(thumb, tab);
            thumb.classList.add('is-on');
        }

        // Watch the tabs only: the pill and highlight change their own classes,
        // and watching those too would loop forever
        var watch = new MutationObserver(function () { sync(false); });
        tabs.forEach(function (tab) {
            watch.observe(tab, { attributes: true, attributeFilter: ['class', 'aria-pressed', 'aria-selected'] });
        });
        if ('ResizeObserver' in window) new ResizeObserver(function () { sync(true); }).observe(group);
        sync(true);

        if (still) return;
        tabs.forEach(function (tab) {
            tab.addEventListener('mouseenter', function () {
                if (tab === selected()) { glide.classList.remove('is-on'); return; }
                if (!glide.classList.contains('is-on')) jump(glide, tab); else put(glide, tab);
                glide.classList.add('is-on');
            });
        });
        group.addEventListener('mouseleave', function () { glide.classList.remove('is-on'); });
    });
})();


// ---- Footer ------------------------------------------------------------------
// One footer for every page, built here so it's the same everywhere (the main
// pages' static one-line footer is the no-JS fallback; the case studies get
// it after "More case studies"). A call to work together, the site's pages and
// the case studies, a year of GitHub activity, then the links out and a
// copy-the-email button. On the
// main pages (<body data-foot-keyboard>: Home, About, Motion, Vibes) those are
// the function keys of a 3D keyboard across the bottom of the page
// (footer-keyboard.js, loaded as the footer comes near). Everywhere else (the
// case studies keep the keyboard theme off the work; Visitors and Typing are
// keyboards already), and without WebGL, they're a plain row.
(function () {
    var here = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
    var PAGES = [['Work', '/'], ['Motion', '/motion'], ['Vibes', '/vibes'], ['About', '/about'], ['Visitors', '/visitors']];
    var CASES = [['Nocta', '/nocta'], ['SkillCat', '/skillcat'], ['ScriptChain Health', '/scriptchain'], ['Robinhood Mirror', '/robinhood'], ['Reveal', '/reveal']];
    // The keyboard's link keys: [key id, name, address, opens in a new tab].
    // The email key copies the address instead of opening a mail app.
    var EMAIL = 'jonathanchiang01@gmail.com';
    var KEYS = [
        ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/jmchiang5/', true],
        ['github', 'GitHub', 'https://github.com/jmchiang1', true],
        ['instagram', 'Instagram', 'https://www.instagram.com/designwithjonamon/', true],
        ['tiktok', 'TikTok', 'https://www.tiktok.com/@designwithjon', true],
        ['email', 'Copy email address', null, false],
        ['resume', 'Resume', 'assets/Jonathan-Chiang-Design-Resume-2026.pdf', true]
    ];
    var script = document.currentScript;
    var GH_ICON = '<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

    function list(items) {
        return items.map(function (it) {
            var cur = it[1] === here ? ' aria-current="page"' : '';
            return '<li><a href="' + it[1] + '"' + cur + '>' + it[0] + '</a></li>';
        }).join('');
    }

    var keys = KEYS.map(function (k) {
        if (!k[2]) return '<button type="button" class="kl" data-l="' + k[0] + '"><span class="kl-name">' + k[1] + '</span></button>';
        var ext = k[3] ? ' target="_blank" rel="noopener noreferrer"' : '';
        return '<a class="kl" data-l="' + k[0] + '" href="' + k[2] + '"' + ext + '><span class="kl-name">' + k[1] + '</span>' +
            (k[3] ? '<span class="sr-only"> (opens in a new tab)</span>' : '') + '</a>';
    }).join('');

    var f = document.createElement('footer');
    f.className = 'site-footer';
    f.innerHTML =
        '<div class="wrap">' +
            '<div class="foot-grid">' +
                '<div class="foot-lead">' +
                    '<p class="foot-title">Let’s ship something people keep using.</p>' +
                '</div>' +
                '<nav class="foot-col" aria-label="Pages"><p class="foot-label">Pages</p><ul>' + list(PAGES) + '</ul></nav>' +
                '<nav class="foot-col" aria-label="Case studies"><p class="foot-label">Case studies</p><ul>' + list(CASES) + '</ul></nav>' +
            '</div>' +
            '<section class="foot-gh" aria-label="GitHub activity" hidden>' +
                '<div class="foot-gh-head">' +
                    '<a class="foot-gh-link" href="https://github.com/jmchiang1" target="_blank" rel="noopener noreferrer">' + GH_ICON +
                        '<span><span class="foot-gh-total"></span> contributions on GitHub in the last year</span>' +
                        '<span class="sr-only"> (opens in a new tab)</span></a>' +
                    '<div class="foot-gh-legend" aria-hidden="true"><span>Less</span><i data-l="0"></i><i data-l="1"></i><i data-l="2"></i><i data-l="3"></i><i data-l="4"></i><span>More</span></div>' +
                '</div>' +
                '<div class="foot-gh-months" aria-hidden="true"></div>' +
                '<div class="foot-gh-grid" aria-hidden="true"></div>' +
            '</section>' +
        '</div>' +
        '<div class="foot-keys">' +
            '<div class="dev-stage">' +
                '<canvas aria-hidden="true"></canvas>' +
                '<nav class="foot-out" aria-label="Elsewhere">' + keys + '</nav>' +
            '</div>' +
            '<p class="foot-toast" role="status" aria-live="polite"></p>' +
        '</div>';

    var old = document.querySelector('.site-footer');
    if (old) old.parentNode.removeChild(old);
    document.body.appendChild(f);

    // The email key copies the address, with a short note above the key to say so
    // (or the address itself, if the clipboard isn't available)
    var host = f.querySelector('.foot-keys');
    var toast = f.querySelector('.foot-toast'), toastTimer = 0;
    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
        return new Promise(function (resolve, reject) {
            var ta = document.createElement('textarea');
            ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            var ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            document.body.removeChild(ta);
            if (ok) resolve(); else reject();
        });
    }
    function say(btn, text) {
        var hr = host.getBoundingClientRect(), r = btn.getBoundingClientRect();
        toast.textContent = text;
        toast.style.left = (r.left - hr.left + r.width / 2) + 'px';
        toast.style.top = (r.top - hr.top) + 'px';
        toast.classList.add('is-on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 1800);
    }
    var emailKey = f.querySelector('.kl[data-l="email"]');
    emailKey.addEventListener('click', function () {
        copyText(EMAIL).then(function () { say(emailKey, 'Email copied'); }, function () { say(emailKey, EMAIL); });
    });

    // GitHub activity: the last year of contributions as a band of squares, one
    // a day, Sunday-first weeks in columns. The counts come from
    // assets/github-contributions.json, which a daily workflow keeps current
    // (tools/github-contributions.mjs); loaded as the footer comes near. Phones
    // show the last six months, tablets nine. If it can't load, it stays hidden.
    (function () {
        var gh = f.querySelector('.foot-gh');
        if (!script || !('IntersectionObserver' in window) || !window.fetch) return;
        var grid = gh.querySelector('.foot-gh-grid'), months = gh.querySelector('.foot-gh-months');
        var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        var phone = matchMedia('(max-width: 640px)'), tablet = matchMedia('(max-width: 900px)');
        var data = null;
        function level(c) { return c === 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 10 ? 3 : 4; }
        function day(i) { return new Date(Date.parse(data.start + 'T00:00:00Z') + i * 864e5); }
        function draw() {
            var n = data.counts.length, weeks = Math.ceil(n / 7);
            var show = Math.min(weeks, phone.matches ? 26 : tablet.matches ? 39 : 53), first = weeks - show;
            var cells = '', labels = [], prev = -1;
            for (var w = first; w < weeks; w++) {
                for (var d = 0; d < 7; d++) {
                    var i = w * 7 + d;
                    if (i >= n) { cells += '<span class="is-future"></span>'; continue; }
                    var c = data.counts[i], when = day(i);
                    cells += '<span data-l="' + level(c) + '" title="' + (c === 0 ? 'No' : c) + ' contribution' + (c === 1 ? '' : 's') + ' on ' +
                        MONTHS[when.getUTCMonth()] + ' ' + when.getUTCDate() + '"></span>';
                }
                var m = day(w * 7).getUTCMonth(), col = w - first + 1;
                if (m !== prev && w > first) {
                    if (labels.length && col - labels[labels.length - 1].col < 3) labels.pop();
                    if (col <= show - 2) labels.push({ col: col, name: MONTHS[m] });
                }
                prev = m;
            }
            gh.style.setProperty('--weeks', show);
            grid.innerHTML = cells;
            months.innerHTML = labels.map(function (l) { return '<span style="grid-column: ' + l.col + ' / span 3">' + l.name + '</span>'; }).join('');
        }
        new IntersectionObserver(function (entries, io) {
            if (!entries[0].isIntersecting) return;
            io.disconnect();
            fetch(new URL('assets/github-contributions.json', script.src).href).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                return r.json();
            }).then(function (d) {
                if (!d || !d.counts || !d.counts.length) return;
                data = d;
                gh.querySelector('.foot-gh-total').textContent = d.total.toLocaleString('en-US');
                draw();
                gh.hidden = false;
                [phone, tablet].forEach(function (q) { q.addEventListener('change', draw); });
            }).catch(function () { /* stays hidden */ });
        }, { rootMargin: '0px 0px 900px 0px' }).observe(f);
    })();

    // The keyboard: only on the pages that ask for it, with WebGL and when data
    // isn't being saved, loaded once the footer is near. Until then its space is
    // held; if anything fails, the links show as a row.
    function webgl() {
        try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
    }
    var saveData = navigator.connection && navigator.connection.saveData;
    if (!document.body.hasAttribute('data-foot-keyboard')) return;
    if (!('IntersectionObserver' in window) || saveData || !webgl() || !script) return;
    host.classList.add('is-loading');
    var started = false;
    function start() {
        if (started) return;
        started = true;
        var url = new URL('footer-keyboard.js', script.src).href;
        import(url).then(function (m) {
            return m.fontsReady().then(function () {
                var links = {};
                Array.prototype.forEach.call(host.querySelectorAll('.kl'), function (a) { links[a.getAttribute('data-l')] = a; });
                host.classList.add('is-3d');
                return new m.Device(host, { links: links }).ready;
            }).then(function () {
                host.classList.remove('is-loading');
                host.classList.add('is-ready');
            });
        }).catch(function (e) {
            if (window.console) console.warn('Footer keyboard unavailable', e);
            host.classList.remove('is-loading', 'is-3d', 'is-ready');
            host.style.height = '';
        });
    }
    new IntersectionObserver(function (entries, io) {
        if (entries[0].isIntersecting) { io.disconnect(); start(); }
    }, { rootMargin: '0px 0px 900px 0px' }).observe(host);
})();

// ---- Project shots ------------------------------------------------------------
// One picture per project, used on its Home card and in the nav menu: the
// project's screens (1-2) on its gradient, with its logo top left. The case
// study heroes use the same parts (see .shot in site.css) with 2-3 screens.
// A Home card asks for one with <div data-shot="nocta">.
(function () {
    'use strict';

    // t: phone or screen; v: video, p: poster/still; h: phone height in % of
    // the picture's height; w: screen width in % of its width; ar: screen shape
    function phone(v, p, h, a) { return { t: 'phone', v: v, p: p, h: h, a: a }; }
    function screen(v, p, w, ar, a) { return { t: 'screen', v: v, p: p, w: w, ar: ar, a: a }; }

    var SHOTS = {
        nocta: { logo: 'assets/nocta/brand/pillow-mark.svg', d: [
            phone('assets/nocta/v6/flow-sky.mp4', 'assets/nocta/v6/poster-sky.jpg', 84, 'Nocta app cycling through nights, its sky changing with each one')
        ] },
        skillcat: { logo: 'assets/skillcat/skillcat-logo.png', combo: true, d: [
            screen('assets/skillcat/B2B/hero.mp4', 'assets/skillcat/B2B/poster-hero.jpg', 66, '1920 / 1308', 'SkillCat admin dashboard, touring home, people, notifications and library'),
            phone('assets/skillcat/Complete-Task.mp4', 'assets/skillcat/poster-complete-task.jpg', 68, 'SkillCat learner app, completing a lesson')
        ] },
        scriptchain: { logo: 'assets/scriptchain/v2/logo.svg', combo: true, d: [
            screen('assets/scriptchain/v2/marketing-dots.mp4', 'assets/scriptchain/v2/poster-marketing-dots.jpg', 66, '1920 / 1308', 'ScriptChain Health marketing site, 218 dots regrouping by who needs care'),
            phone('assets/scriptchain/v2/patient-lunch.mp4', 'assets/scriptchain/v2/poster-patient-lunch.jpg', 68, 'ScriptChain patient app, logging lunch')
        ] },
        robinhood: { logo: 'assets/robinhood/mirror-icon.png', d: [
            phone(null, 'assets/robinhood/screen-discover3.jpg', 84, 'An investor’s public profile with their asset allocation'),
            phone(null, 'assets/robinhood/screen-mirror3.jpg', 84, 'Home, with the traders you mirror and how they’re doing')
        ] },
        reveal: { logo: 'assets/reveal/reveal-icon.png', d: [
            screen('assets/reveal/map-card.mp4', 'assets/reveal/poster-map.jpg', 80, '16 / 9', 'Reveal in a train station, with its redesign panels open')
        ] }
    };

    var budget = !!document.querySelector('script[src*="video-budget"]');

    // mode: 'live' plays as soon as it's on screen (Home), 'lazy' waits for
    // the nav menu to load it, 'still' is posters only
    function media(d, mode) {
        // Pages with video-budget.js let it play clips only while they're
        // on screen; elsewhere they simply autoplay
        if (d.v && mode === 'live') return '<video ' + (budget ? 'data-autoplay' : 'autoplay') + ' loop muted playsinline preload="metadata" poster="' + d.p + '" aria-label="' + d.a + '"><source src="' + d.v + '" type="video/mp4"></video>';
        if (d.v && mode === 'lazy') return '<video muted loop playsinline preload="none" poster="' + d.p + '" data-src="' + d.v + '"></video>';
        return '<img src="' + d.p + '" alt="' + (mode === 'live' ? d.a : '') + '" decoding="async">';
    }

    function device(d, mode) {
        return d.t === 'phone'
            ? '<div class="shot-phone" style="--h:' + d.h + '">' + media(d, mode) + '</div>'
            : '<div class="shot-screen" style="--w:' + d.w + ';--ar:' + d.ar + '">' + media(d, mode) + '</div>';
    }

    function html(key, mode) {
        var s = SHOTS[key];
        if (!s) return '';
        var inner = s.d.map(function (d) { return device(d, mode); }).join('');
        return '<img class="shot-logo" src="' + s.logo + '" alt="">' +
            '<div class="shot-stage">' + (s.combo ? '<div class="shot-combo">' + inner + '</div>' : inner) + '</div>';
    }

    window.Shots = { html: html };

    Array.prototype.forEach.call(document.querySelectorAll('[data-shot]'), function (el) {
        var key = el.getAttribute('data-shot');
        var tag = el.getAttribute('data-tag'), year = el.getAttribute('data-year');
        el.classList.add('shot', 'shot--' + key);
        el.innerHTML = html(key, 'live') + (tag ? '<span class="shot-tag">' + tag +
            (year ? ' <span class="shot-year"><span aria-hidden="true">· </span>' + year + '</span>' : '') + '</span>' : '');
    });
})();

// Right after a page transition the browser can take a moment to draw a clip,
// leaving the mockup's bare navy or black frame showing. Put each clip's poster
// on the frame itself (inside a phone's bezel), so there's always a screen.
(function () {
    Array.prototype.forEach.call(document.querySelectorAll('.shot-phone > video[poster], .shot-screen > video[poster]'), function (v) {
        v.parentNode.style.background = 'url("' + v.poster + '") center / cover no-repeat content-box content-box, #0b0b0e';
    });
})();

// ---- Case-study hero, full bleed on phones -----------------------------------
// Below 820px the hero card rises under the see-through header to the very top
// of the page. How far it has to rise depends on the page's own padding, so
// measure it (cs-nav.css uses --hero-pull).
(function () {
    var hero = document.querySelector('.case-study .cs-hero-card');
    if (!hero) return;
    var narrow = matchMedia('(max-width: 820px)');
    function fit() {
        if (!narrow.matches) { hero.style.removeProperty('--hero-pull'); return; }
        // layout offsets, so an entrance animation's shift doesn't count
        var y = 0, el = hero;
        while (el) { y += el.offsetTop; el = el.offsetParent; }
        var natural = y - parseFloat(getComputedStyle(hero).marginTop);
        hero.style.setProperty('--hero-pull', Math.max(0, Math.round(natural)) + 'px');
    }
    fit();
    addEventListener('resize', fit);
    if (narrow.addEventListener) narrow.addEventListener('change', fit);
})();

// ---- Nav previews (desktop) ---------------------------------------------------
// Hovering Work, Motion or Vibes grows the nav pill itself into a panel of that
// page's projects: names on the left, a picture or clip of the one under the
// pointer on the right. A surface starts at the pill's exact size and
// colour, takes over from it, and eases out to the panel while the links stay
// put on top. Moving across the nav slides the cards toward the link you moved
// to; leaving fades the cards, then shrinks the surface back into the pill.
// About and Visitors have no preview. Mouse and trackpad only: on touch and
// below 960px the menu sheet does this job.
(function () {
    var header = document.querySelector('.site-header');
    var nav = header && header.querySelector(':scope > .site-nav:not(.cs-nav-links)');
    if (!nav || !window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var wide = matchMedia('(min-width: 961px)');

    var V = 'assets/Motion/previews/';
    // [name, line under it, href, kind, src, poster]
    var DATA = {
        '/': { items: [
            ['Nocta', 'CPAP companion app · iOS and Android', '/nocta', 'shot', 'nocta'],
            ['SkillCat', 'Training app for the trades', '/skillcat', 'shot', 'skillcat'],
            ['ScriptChain Health', 'Agentic care platform', '/scriptchain', 'shot', 'scriptchain'],
            ['Robinhood Mirror', 'Feature concept · investing', '/robinhood', 'shot', 'robinhood'],
            ['Reveal', 'Augmented reality concept', '/reveal', 'shot', 'reveal']
        ] },
        '/motion': { items: [
            ['Nocta', 'App walkthrough', '/motion', 'video', V + 'nocta.mp4'],
            ['SkillCat', 'Product launch', '/motion', 'video', V + 'skillcat.mp4'],
            ['Robinhood', 'Feature concept', '/motion', 'video', V + 'robinhood.mp4'],
            ['Museum of the Moving Image', 'Title sequence', '/motion', 'video', V + 'momi.mp4'],
            ['Like I Do', 'Music video', '/motion', 'video', V + 'like-i-do.mp4']
        ] },
        '/vibes': { items: [
            ['Apollo Racket Club', 'Club website · 2026', '/apollo', 'img', 'assets/apollo/site-hero.jpg'],
            ['CourtFit', 'Facility underwriting tool · 2026', '/courtfit', 'img', 'assets/courtfit/poster-courtfit-landing.jpg'],
            ['Kotofit Sport Complex', 'Sports club website · 2026', 'https://jmchiang1.github.io/kotofit/', 'img', 'assets/kotofit/site-hero.jpg']
        ] }
    };
    var PAD = 20;   // the open panel's padding, on every side

    var all = Array.prototype.slice.call(nav.querySelectorAll('a'));
    var links = all.filter(function (a) { return DATA[a.getAttribute('href')]; });
    if (!links.length) return;

    var panel = document.createElement('div');
    panel.className = 'nav-preview';
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    panel.innerHTML = '<div class="np-stage"></div>';
    header.appendChild(panel);
    var stage = panel.firstChild;
    var views = {}, order = links.map(function (a) { return a.getAttribute('href'); });

    function media(it) {
        if (it[3] === 'shot') return '<div class="shot shot--' + it[4] + '">' + window.Shots.html(it[4], 'lazy') + '</div>';
        if (it[3] === 'img') return '<img src="' + it[4] + '" alt="" loading="lazy" decoding="async">';
        if (it[3] === 'phone') return '<span class="np-phone"><video muted loop playsinline preload="none" poster="' + it[5] + '" data-src="' + it[4] + '"></video></span>';
        return '<video muted loop playsinline preload="none" data-src="' + it[4] + '"></video>';
    }

    function build(key) {
        var d = DATA[key], v = document.createElement('div');
        v.className = 'np-view';
        v.innerHTML =
            '<div class="np-body">' +
                '<ul class="np-list">' + d.items.map(function (it, i) {
                    return '<li><a class="np-item' + (i ? '' : ' is-on') + '" href="' + it[2] + '"' + (/^https?:/.test(it[2]) ? ' target="_blank" rel="noopener noreferrer"' : '') + ' tabindex="-1" data-i="' + i + '"><b>' + it[0] + '</b><span>' + it[1] + '</span></a></li>';
                }).join('') + '</ul>' +
                '<div class="np-media">' + d.items.map(function (it, i) {
                    return '<div class="np-m' + (i ? '' : ' is-on') + (it[3] === 'phone' ? ' is-night' : '') + '">' + media(it) + '</div>';
                }).join('') + '</div>' +
            '</div>';
        stage.appendChild(v);
        Array.prototype.forEach.call(v.querySelectorAll('.np-item'), function (a) {
            a.addEventListener('mouseenter', function () { pick(v, +a.getAttribute('data-i')); });
        });
        views[key] = v;
        return v;
    }

    function pick(v, i) {
        v.querySelectorAll('.np-item').forEach(function (a, j) { a.classList.toggle('is-on', j === i); });
        v.querySelectorAll('.np-m').forEach(function (m, j) { m.classList.toggle('is-on', j === i); });
        playIn(v);
    }

    // Only the clip being shown plays, muted; the rest stop
    function playIn(v) {
        var on = v ? Array.prototype.slice.call(v.querySelectorAll('.np-m.is-on video')) : [];
        Array.prototype.forEach.call(panel.querySelectorAll('video'), function (vid) {
            if (on.indexOf(vid) < 0) { vid.pause(); return; }
            if (!vid.getAttribute('src')) vid.src = vid.getAttribute('data-src');
            var pr = vid.play();
            if (pr && pr.catch) pr.catch(function () {});
        });
    }

    function pauseAll() {
        Array.prototype.forEach.call(panel.querySelectorAll('video'), function (vid) { vid.pause(); });
    }

    // Where the pill is, and how wide the panel can grow without reaching the
    // logo or the buttons either side
    // Where the pill is, and the open panel's size and place. The picture is
    // as tall as the longest list, at 16:11, so every page's panel is the same
    // size. The panel stays clear of the logo and the screen's edge; it may
    // run over the buttons on the right. Short of room, the list narrows
    // first, then the picture.
    var LISTW = 300, LISTMIN = 210, GAPX = 20, RATIO = 16 / 11;
    var g = null, shift = 0, ICONGAP = 16;
    function measure() {
        var h = header.getBoundingClientRect(), n = nav.getBoundingClientRect();
        var c = n.left + n.width / 2;
        var logo = header.querySelector('.site-logo');
        var logoR = 0;
        if (logo) Array.prototype.forEach.call(logo.children, function (k) { logoR = Math.max(logoR, k.getBoundingClientRect().right); });
        var minL = logoR + 20, maxR = document.documentElement.clientWidth - 16;
        // The header icons make room by sliding right into the page margin
        // (never closer than 16px to the window edge). Their resting position
        // is read with any current slide taken off.
        var acts = header.querySelector('.site-actions');
        var slid = parseFloat(header.style.getPropertyValue('--acts-x')) || 0;
        var actsL = maxR, actsR = maxR;
        if (acts) {
            var al = Infinity, ar = 0;
            Array.prototype.forEach.call(acts.children, function (k) { var b = k.getBoundingClientRect(); if (b.width) { al = Math.min(al, b.left - slid); ar = Math.max(ar, b.right - slid); } });
            if (ar) { actsL = al; actsR = ar; }
        }
        var room = Math.max(0, maxR - actsR);
        var R = acts ? actsL + room - ICONGAP : maxR;
        var avail = R - minL;
        var np = parseFloat(getComputedStyle(nav).paddingTop) || 0;

        Object.keys(DATA).forEach(function (k) { if (!views[k]) build(k); });
        var listW = LISTW, H = 0, mediaW = 0, W = 0;
        function size() {
            panel.style.setProperty('--np-lw', listW + 'px');
            // the media sets the row's minimum height; drop it so the lists
            // are measured at their own height, not stretched to the last one
            panel.style.setProperty('--np-mh', '0px');
            H = 0;
            Object.keys(views).forEach(function (k) { H = Math.max(H, views[k].querySelector('.np-list').offsetHeight); });
            mediaW = Math.round(H * RATIO);
            W = PAD * 2 + listW + GAPX + mediaW;
        }
        function fit() {
            listW = LISTW; size();
            if (W > avail) { listW = Math.max(LISTMIN, listW - (W - avail)); size(); }
            if (W > avail) { mediaW = Math.max(160, avail - PAD * 2 - listW - GAPX); W = PAD * 2 + listW + GAPX + mediaW; }
        }
        // On narrower windows a full list is too tall for a 16:11 picture in
        // the room left, so the list drops its one-line descriptions first.
        panel.classList.remove('is-compact');
        fit();
        if (mediaW / H < 1.3) { panel.classList.add('is-compact'); fit(); }
        // Centred on the nav, nudged only if it would run into the logo or the
        // icons' furthest slide; the icons then slide just far enough to keep
        // ICONGAP between them and the open panel.
        var L = Math.max(minL, Math.min(c - W / 2, R - W));
        shift = acts ? Math.max(0, Math.min(room, Math.ceil(L + W + ICONGAP - actsL))) : 0;

        g = { up: Math.max(0, PAD - np), l: n.left - h.left, t: n.top - h.top, w: n.width, h: n.height,
              L: Math.round(L - h.left), W: W };
        panel.style.setProperty('--np-mw', mediaW + 'px');
        panel.style.setProperty('--np-mh', H + 'px');
        panel.style.setProperty('--np-sw', (W - PAD * 2) + 'px');
    }

    function box(l, t, w, h, r, st, sl) {
        panel.style.setProperty('--np-st', st + 'px');
        panel.style.setProperty('--np-sl', sl + 'px');
        panel.style.setProperty('--np-l', l + 'px');
        panel.style.setProperty('--np-t', t + 'px');
        panel.style.setProperty('--np-w', w + 'px');
        panel.style.setProperty('--np-h', h + 'px');
        panel.style.setProperty('--np-r', r + 'px');
    }
    // Shut: exactly the pill. Open: PAD round the links and the content alike,
    // so it also reaches g.up above the pill. The stage moves against the
    // surface's top and left edges, so the content holds still.
    function pill() { box(g.l, g.t, g.w, g.h, g.h / 2, g.h + g.up, g.L + PAD - g.l); }
    function grow(v) { box(g.L, g.t - g.up, g.W, g.up + g.h + g.up + v.offsetHeight + PAD, 14 + PAD, g.h + 2 * g.up, PAD); }

    var current = null, state = 'closed', tOpen = 0, tClose = 0, tShrink = 0, tHide = 0;

    function show(key) {
        var v = views[key] || build(key);
        if (current !== key) {
            var from = order.indexOf(current), to = order.indexOf(key);
            Array.prototype.forEach.call(stage.children, function (c) {
                c.classList.remove('is-on', 'from-left', 'from-right');
                if (c !== v) {
                    c.classList.toggle('to-left', from !== -1 && to > from);
                    c.classList.toggle('to-right', from !== -1 && to < from);
                }
            });
            v.classList.remove('to-left', 'to-right');
            if (from !== -1) {
                v.classList.add(to > from ? 'from-right' : 'from-left');
                v.offsetWidth;
                v.classList.remove('from-left', 'from-right');
            }
            v.classList.add('is-on');
            current = key;
        }
        links.forEach(function (a) { a.classList.toggle('is-previewing', a.getAttribute('href') === key); });
        playIn(v);
        grow(v);
    }

    function open(key) {
        clearTimeout(tClose); clearTimeout(tShrink); clearTimeout(tHide);
        if (!wide.matches) return;
        if (state === 'open') { show(key); return; }
        clearTimeout(tOpen);
        tOpen = setTimeout(function () {
            if (state === 'closed') {
                // Take over from the pill at its exact size and colour, then grow
                panel.classList.remove('is-anim');
                panel.style.setProperty('--np-bg', getComputedStyle(nav).backgroundColor);
                measure();
                pill();
                panel.classList.add('is-shown');
                header.classList.add('np-open');
                panel.offsetWidth;
            }
            state = 'open';
            header.style.setProperty('--acts-x', shift + 'px');
            header.classList.toggle('np-shift', shift > 0);
            panel.classList.add('is-anim', 'is-open');
            panel.inert = false;
            show(key);
        }, state === 'closed' ? 90 : 0);
    }

    function close(delay) {
        clearTimeout(tOpen); clearTimeout(tClose);
        tClose = setTimeout(function () {
            if (state !== 'open') return;
            state = 'closing';
            panel.inert = true;
            panel.classList.remove('is-open');
            links.forEach(function (a) { a.classList.remove('is-previewing'); });
            pauseAll();
            // the cards fade first, then the surface folds back into the pill
            tShrink = setTimeout(function () {
                pill();
                header.classList.remove('np-shift');
                tHide = setTimeout(function () {
                    state = 'closed';
                    panel.classList.remove('is-shown', 'is-anim');
                    header.classList.remove('np-open');
                    Array.prototype.forEach.call(stage.children, function (c) { c.classList.remove('is-on', 'to-left', 'to-right'); });
                    current = null;
                }, 360);
            }, 90);
        }, delay == null ? 160 : delay);
    }

    all.forEach(function (a) {
        if (DATA[a.getAttribute('href')]) {
            a.addEventListener('mouseenter', function () { open(a.getAttribute('href')); });
            a.addEventListener('click', function () { clearTimeout(tOpen); });
        } else {
            a.addEventListener('mouseenter', function () { close(60); });
        }
    });
    nav.addEventListener('mouseenter', function () { if (state === 'open') clearTimeout(tClose); });
    nav.addEventListener('mouseleave', function () { close(); });
    panel.addEventListener('mouseenter', function () { clearTimeout(tClose); });
    panel.addEventListener('mouseleave', function () { close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(0); });
    window.addEventListener('scroll', function () { if (state === 'open' && !panel.matches(':hover') && !nav.matches(':hover')) close(0); }, { passive: true });
    window.addEventListener('resize', function () { if (state !== 'closed') close(0); });
    if (wide.addEventListener) wide.addEventListener('change', function () { if (!wide.matches) close(0); });
})();
