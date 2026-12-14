// site.js: the light/dark switch, the sticky header and back-to-top, and the
// site's motion: smooth scroll, reveal on load/scroll, stat count-up, page
// transitions, the nav hover glide, the footer clock.
// The starting theme and the html.js flag are set before first paint by the
// inline script in each page's <head>.
(function () {
    'use strict';

    var root = document.documentElement;
    var KEY = 'jc-theme';
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function current() {
        return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    }

    function label(btn) {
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
        '.cs-next-heading', '.cs-next-card', '.site-footer'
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
        var io = new IntersectionObserver(function (entries) {
            var batch = entries.filter(function (e) { return e.isIntersecting; });
            batch.forEach(function (e, i) {
                show(e.target, Math.min(i * STEP, MAX));
                io.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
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
    // header doesn't swoop down from above the screen. Hide videos too: the
    // snapshot can't hold a playing video and would flash a blank frame.
    window.addEventListener('pageswap', function (e) {
        if (!e.viewTransition) return;
        var header = document.querySelector('.site-header-bar') || document.querySelector('.site-header');
        if (header && header.getBoundingClientRect().bottom < 0) {
            header.style.viewTransitionName = 'none';
        }
        root.classList.add('vt-leaving');
    });

    // Coming back (Back button, page restored from cache): undo the above
    window.addEventListener('pageshow', function () {
        root.classList.remove('vt-leaving');
        var header = document.querySelector('.site-header-bar') || document.querySelector('.site-header');
        if (header) header.style.removeProperty('view-transition-name');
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

    // ---- Footer clock: what time it is in New York ----------------------------
    var foot = document.querySelector('.site-footer');
    if (foot && window.Intl) {
        var clock = document.createElement('span');
        clock.className = 'footer-clock';
        var fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
        var tick = function () { clock.textContent = 'NYC ' + fmt.format(new Date()); };
        tick();
        setInterval(tick, 15000);
        var nav = foot.querySelector('nav');
        foot.insertBefore(clock, nav || null);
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
