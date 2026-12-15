// ============================================
// Case-study section nav — scroll-spy + sliding pill
// The active link tracks the section in view; a single pill indicator
// glides between links as you cross each section threshold, and follows
// the cursor on hover (snapping back to the active link on leave).
// The pill is inserted as the nav's first child: per-link CSS must count
// links with :nth-of-type, not :nth-child.
// ============================================
(function () {
    var nav = document.querySelector('.cs-nav-links');
    if (!nav) return;

    var links = Array.prototype.slice.call(nav.querySelectorAll('.nav-link[href^="#"]'));
    var items = links
        .map(function (link) {
            return { link: link, section: document.getElementById(link.getAttribute('href').slice(1)) };
        })
        .filter(function (it) { return it.section; });

    // Nothing to slide between on single-section pages.
    if (items.length < 2) return;

    var indicator = document.createElement('span');
    indicator.className = 'cs-nav-indicator';
    nav.insertBefore(indicator, nav.firstChild);

    var activeIndex = 0;
    var hoverIndex = -1;

    function place(index) {
        var link = items[index].link;
        indicator.style.width = link.offsetWidth + 'px';
        indicator.style.height = link.offsetHeight + 'px';
        indicator.style.top = link.offsetTop + 'px';
        indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    }

    function setActiveClasses() {
        for (var i = 0; i < items.length; i++) {
            items[i].link.classList.toggle('active', i === activeIndex);
        }
    }

    function render() {
        place(hoverIndex >= 0 ? hoverIndex : activeIndex);
        setActiveClasses();
    }

    // The active section is the last whose top has crossed a line ~38% down
    // the viewport — that crossing is the threshold that hands the pill to
    // the next / previous section.
    function spy() {
        var line = window.innerHeight * 0.38;
        var next = 0;
        for (var i = 0; i < items.length; i++) {
            if (items[i].link.hidden) continue;   // its section is hidden (Summary)
            if (items[i].section.getBoundingClientRect().top <= line) next = i;
        }
        // Snap to the last section once the page is scrolled to the bottom.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
            for (var k = items.length - 1; k >= 0; k--) { if (!items[k].link.hidden) { next = k; break; } }
        }
        if (next === activeIndex) return;
        activeIndex = next;
        setActiveClasses();
        // Only move the pill if the cursor isn't currently steering it.
        if (hoverIndex < 0) place(activeIndex);
        reveal(activeIndex);
    }

    // On phones the section nav scrolls sideways under the logo; keep the
    // active link in view as the reader moves down the page.
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function reveal(index) {
        if (nav.scrollWidth <= nav.clientWidth + 1) return;
        var link = items[index].link;
        var left = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
        if (nav.scrollTo) {
            nav.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
        } else {
            nav.scrollLeft = Math.max(0, left);
        }
    }

    items.forEach(function (it, i) {
        it.link.addEventListener('mouseenter', function () { hoverIndex = i; place(i); });
        it.link.addEventListener('mouseleave', function () { hoverIndex = -1; place(activeIndex); });
    });

    // ---- Jump to a section ---------------------------------------------------
    // Every case study lands the same way: the section's first line of text
    // (its label or heading, whatever padding sits above it) settles GAP px
    // under the sticky bar, eased by the site's smooth scroll. Measured from
    // layout (offsetTop), so a section still waiting to fade in, and shifted
    // down for it, isn't aimed at the wrong spot.
    var GAP = 88;
    var bar = document.querySelector('.site-header-bar');

    function layoutTop(el) {
        var y = 0;
        while (el) { y += el.offsetTop; el = el.offsetParent; }
        return y;
    }

    function firstLine(section) {
        var walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            var el = walker.currentNode.parentElement;
            if (!walker.currentNode.textContent.trim() || !el || el.offsetHeight < 4) continue;
            if (el.closest('script, style, [hidden], [aria-hidden="true"], .sr-only')) continue;
            return el;
        }
        return section;
    }

    items.forEach(function (it) {
        it.link.addEventListener('click', function (e) {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            e.stopPropagation(); // the smooth-scroll library would also handle it
            var target = function () {
                var barH = bar ? bar.offsetHeight : 0;
                return Math.max(0, layoutTop(firstLine(it.section)) - barH - GAP);
            };
            // Images loading on the way can push the section down; if it
            // moved by the time we arrive, finish the last few pixels.
            if (window.siteLenis) {
                window.siteLenis.scrollTo(target(), {
                    onComplete: function () {
                        var y = target();
                        if (Math.abs(window.scrollY - y) > 2) window.siteLenis.scrollTo(y, { duration: 0.5 });
                    }
                });
            } else {
                window.scrollTo({ top: target(), behavior: reduceMotion ? 'auto' : 'smooth' });
            }
            if (history.replaceState) history.replaceState(null, '', it.link.getAttribute('href'));
        });
    });

    function reposition() { place(hoverIndex >= 0 ? hoverIndex : activeIndex); }

    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', reposition, { passive: true });

    // Position once before enabling the transition so it doesn't slide in
    // from the left on first paint.
    requestAnimationFrame(function () {
        spy();
        render();
        reveal(activeIndex);
        requestAnimationFrame(function () { indicator.classList.add('ready'); });
    });

    // Web fonts can change link widths after first paint — re-measure.
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(reposition);
    }
})();

// ============================================
// Summary / Full story
// A case study that marks blocks with [data-full] gets a two-way switch in
// its sticky bar. Summary (the default) hides those blocks, so a recruiter
// reads the story in a few minutes; Full story shows everything, for
// presenting. Each side shows a set reading time (5 and 20 min). The choice is remembered (localStorage jc-cs-depth); ?full or
// ?summary in the URL opens that version without saving it. The page's <head>
// sets html[data-depth] before first paint so nothing flashes.
// Switching keeps the reader at the same section, fades the page out and back
// in, hides section links whose section is gone and renumbers [data-num] labels.
// ============================================
(function () {
    var root = document.documentElement;
    var main = document.querySelector('main');
    if (!main || !main.querySelector('[data-full]')) return;

    var KEY = 'jc-cs-depth';
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var bar = document.querySelector('.site-header-bar');
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.cs-nav-links .nav-link[href^="#"]'));

    function current() { return root.getAttribute('data-depth') === 'full' ? 'full' : 'summary'; }
    if (!root.hasAttribute('data-depth')) root.setAttribute('data-depth', 'summary');


    // ---- The switch ---------------------------------------------------------
    var sw = document.createElement('div');
    sw.className = 'cs-depth';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', 'Case study length');
    sw.innerHTML =
        '<span class="cs-depth-thumb" aria-hidden="true"></span>' +
        '<button type="button" data-mode="summary">Summary <span class="cs-depth-min">5 min</span></button>' +
        '<button type="button" data-mode="full">Full story <span class="cs-depth-min">20 min</span></button>';
    var actions = document.querySelector('.site-header-bar .site-actions');
    if (!actions) return;
    var allWork = actions.querySelector('a[href="/"]');
    if (allWork) allWork.remove();   // the logo already goes home
    actions.insertBefore(sw, actions.firstChild);
    var thumb = sw.querySelector('.cs-depth-thumb');
    var buttons = Array.prototype.slice.call(sw.querySelectorAll('button'));

    function paint() {
        var mode = current();
        buttons.forEach(function (b) {
            var on = b.getAttribute('data-mode') === mode;
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            if (on) {
                thumb.style.width = b.offsetWidth + 'px';
                thumb.style.transform = 'translateX(' + b.offsetLeft + 'px)';
            }
        });
        // Section links whose section is hidden go too
        navLinks.forEach(function (a) {
            var target = document.getElementById(a.getAttribute('href').slice(1));
            a.hidden = !!(target && target.closest('[data-full]') && mode === 'summary');
        });
        // Renumber the visible section labels 01, 02, …
        var n = 0;
        Array.prototype.forEach.call(main.querySelectorAll('[data-num]'), function (el) {
            if (el.closest('[data-full]') && mode === 'summary') return;
            n++;
            el.textContent = (n < 10 ? '0' : '') + n;
        });
    }

    // The section at the top of the screen, and where its top sits
    function anchor() {
        var top = bar ? bar.offsetHeight : 0;
        var kids = Array.prototype.slice.call(main.children);
        for (var i = 0; i < kids.length; i++) {
            var r = kids[i].getBoundingClientRect();
            if (r.height && r.bottom > top + 8) return { list: kids, i: i, top: r.top };
        }
        return null;
    }

    function scrollToY(y) {
        y = Math.max(0, y);
        if (window.siteLenis) window.siteLenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
    }

    function apply(mode, save) {
        var a = anchor();
        root.setAttribute('data-depth', mode);
        if (save) { try { localStorage.setItem(KEY, mode); } catch (e) {} }
        paint();
        if (a) {
            // Stay on the same section; if it just went away, land on the next
            // one still showing, right under the bar
            var el = a.list[a.i], y;
            if (el.getBoundingClientRect().height) {
                y = window.scrollY + el.getBoundingClientRect().top - a.top;
            } else {
                for (var j = a.i + 1; j < a.list.length && !a.list[j].getBoundingClientRect().height; j++) {}
                el = a.list[j];
                y = el ? window.scrollY + el.getBoundingClientRect().top - (bar ? bar.offsetHeight : 0) - 24 : window.scrollY;
            }
            scrollToY(y);
        }
        window.dispatchEvent(new Event('resize'));   // the section pill re-measures
        window.dispatchEvent(new Event('scroll'));
    }

    var busy = false;
    buttons.forEach(function (b) {
        b.addEventListener('click', function () {
            var mode = b.getAttribute('data-mode');
            if (mode === current() || busy) return;
            if (reduce || !main.animate) { apply(mode, true); return; }
            // Fade out, swap, fade back in
            busy = true;
            var out = main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
            out.onfinish = function () {
                apply(mode, true);
                main.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
                    { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
                out.cancel();
                busy = false;
            };
        });
    });

    paint();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    window.addEventListener('resize', function () {
        var on = sw.querySelector('[aria-pressed="true"]');
        if (on) { thumb.style.width = on.offsetWidth + 'px'; thumb.style.transform = 'translateX(' + on.offsetLeft + 'px)'; }
    }, { passive: true });
    requestAnimationFrame(function () { requestAnimationFrame(function () { thumb.classList.add('ready'); }); });
})();

// ============================================
// Impact charts
// Each Impact card with a data-chart type gets a small SVG chart at its top
// that draws the card's real number, one mark per item:
//   dots      data-count dots (visitors, interviews)
//   screens   data-count screen thumbnails
//   squares   data-count / data-per squares, with a "1 square = per unit" key
//             (for totals too large to draw one by one, like 5,000 nights)
//   steps     a staircase with data-count steps (iterations)
//   ring      data-value of data-of, as a share (data-note labels it)
//   timeline  data-steps "A|B|C" as milestones along a line
// Marks fill in, in order, when the card scrolls into view; they reset when it
// leaves so the chart plays again on the way back. Each chart is drawn at its
// card's own width (so it spans the card on a phone as on a desktop) and is
// redrawn if that width changes.
// ============================================
(function () {
    var cards = document.querySelectorAll('.cs-impact-grid .cs-impact-card[data-chart]');
    if (!cards.length) return;
    var NS = 'http://www.w3.org/2000/svg';
    var W = 240, H = 64;   // W is set to each card's width before it's drawn
    var FILL = 1.1;   // seconds for a whole grid to fill in
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function el(tag, attrs) {
        var n = document.createElementNS(NS, tag);
        for (var k in attrs) n.setAttribute(k, attrs[k]);
        return n;
    }

    // Lay out n cells of the given width:height ratio to fill a w × h box
    function grid(n, w, h, ratio) {
        var best = null;
        for (var cols = 1; cols <= n; cols++) {
            var rows = Math.ceil(n / cols);
            var cell = Math.min(w / cols, h / (rows * ratio));
            if (!best || cell > best.cell) best = { cols: cols, rows: rows, cell: cell };
        }
        return best;
    }

    var MAX_CELL = 12;   // small counts keep small marks, so every chart reads at one scale

    function cells(svg, n, h, ratio, make) {
        var g = grid(n, W, h, ratio);
        g.cell = Math.min(g.cell, MAX_CELL);
        for (var i = 0; i < n; i++) {
            var col = i % g.cols, row = Math.floor(i / g.cols);
            var x = col * g.cell, y = row * g.cell * ratio;
            var node = make(x, y, g.cell, g.cell * ratio);
            node.setAttribute('class', 'viz-pop');
            node.setAttribute('style', '--d:' + (i / n * FILL).toFixed(3) + 's');
            svg.appendChild(node);
        }
    }

    var draw = {
        dots: function (svg, card) {
            var n = +card.getAttribute('data-count');
            cells(svg, n, H, 1, function (x, y, w) {
                return el('circle', { cx: x + w / 2, cy: y + w / 2, r: (w * 0.34).toFixed(2) });
            });
        },
        screens: function (svg, card) {
            var n = +card.getAttribute('data-count');
            cells(svg, n, H, 1.6, function (x, y, w, h) {
                return el('rect', { x: x + w * 0.14, y: y + h * 0.1, width: w * 0.72, height: h * 0.8, rx: Math.max(0.6, w * 0.14) });
            });
        },
        squares: function (svg, card) {
            var per = +card.getAttribute('data-per') || 1;
            var n = Math.round(+card.getAttribute('data-count') / per);
            cells(svg, n, H - 16, 1, function (x, y, w) {
                return el('rect', { x: x + w * 0.12, y: y + w * 0.12, width: w * 0.76, height: w * 0.76, rx: w * 0.15 });
            });
            var key = el('text', { x: 0, y: H - 2, style: '--d:' + FILL + 's' });
            key.textContent = '1 square = ' + per + ' ' + (card.getAttribute('data-unit') || '');
            svg.appendChild(key);
        },
        steps: function (svg, card) {
            var n = +card.getAttribute('data-count') || 10, d = 'M2 ' + (H - 2);
            for (var i = 0; i < n; i++) {
                var x = 2 + (i + 1) * (W - 4) / n;
                var y = H - 2 - (i + 1) * (H - 8) / n;
                d += ' H' + x.toFixed(1) + ' V' + y.toFixed(1);
            }
            svg.appendChild(el('path', { d: d, class: 'viz-draw', pathLength: 1 }));
            svg.appendChild(el('circle', { cx: W - 2, cy: 6, r: 3.5, class: 'viz-pop', style: '--d:1.2s' }));
        },
        ring: function (svg, card) {
            var v = +card.getAttribute('data-value'), of = +card.getAttribute('data-of') || 100;
            var frac = Math.max(0, Math.min(1, v / of));
            var c = 32, r = 24;
            svg.appendChild(el('circle', { cx: c, cy: c, r: r, class: 'viz-track', 'stroke-width': 6 }));
            svg.appendChild(el('circle', { cx: c, cy: c, r: r, class: 'viz-draw', pathLength: 1, 'stroke-width': 6,
                transform: 'rotate(-90 ' + c + ' ' + c + ')', style: '--to:' + (1 - frac).toFixed(3) + ';stroke-linecap:butt' }));
            var pct = el('text', { x: 70, y: 30, style: '--d:0.8s;font-size:15px' });
            pct.textContent = Math.round(frac * 100) + '%';
            var note = el('text', { x: 70, y: 46, style: '--d:1s' });
            note.textContent = card.getAttribute('data-note') || '';
            svg.appendChild(pct); svg.appendChild(note);
        },
        timeline: function (svg, card) {
            var steps = (card.getAttribute('data-steps') || '').split('|').filter(Boolean);
            var y = 22, x0 = 10, x1 = W - 10;
            svg.appendChild(el('line', { x1: x0, y1: y, x2: x1, y2: y, class: 'viz-track', 'stroke-width': 2 }));
            svg.appendChild(el('path', { d: 'M' + x0 + ' ' + y + ' L' + x1 + ' ' + y, class: 'viz-draw', pathLength: 1 }));
            steps.forEach(function (label, i) {
                var x = x0 + (x1 - x0) * (steps.length === 1 ? 1 : i / (steps.length - 1));
                var last = i === steps.length - 1;
                var d = (0.2 + i * 0.45).toFixed(2) + 's';
                svg.appendChild(el('circle', { cx: x, cy: y, r: last ? 6 : 4, class: 'viz-pop', style: '--d:' + d }));
                var t = el('text', { x: x, y: y + 24, 'text-anchor': i === 0 ? 'start' : last ? 'end' : 'middle', style: '--d:' + d });
                t.textContent = label;
                svg.appendChild(t);
            });
        }
    };

    function innerWidth(card) {
        var cs = getComputedStyle(card);
        return card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    }

    function build(card) {
        var type = card.getAttribute('data-chart');
        if (!draw[type]) return;
        W = Math.max(160, Math.round(innerWidth(card)));
        card._vizW = W;
        var svg = el('svg', { class: 'cs-impact-viz', viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', preserveAspectRatio: 'xMinYMid meet' });
        draw[type](svg, card);
        var old = card.querySelector(':scope > .cs-impact-viz');
        if (old) card.replaceChild(svg, old); else card.insertBefore(svg, card.firstChild);
    }

    Array.prototype.forEach.call(cards, build);

    // rotate a phone or resize the window: redraw at the new width
    if ('ResizeObserver' in window) {
        var ro = new ResizeObserver(function (entries) {
            entries.forEach(function (e) {
                var c = e.target;
                if (Math.abs(Math.round(innerWidth(c)) - (c._vizW || 0)) > 6) build(c);
            });
        });
        Array.prototype.forEach.call(cards, function (c) { ro.observe(c); });
    }

    if (reduce || !('IntersectionObserver' in window)) {
        Array.prototype.forEach.call(cards, function (c) { c.classList.add('is-drawn'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.target.classList.toggle('is-drawn', e.isIntersecting); });
    }, { threshold: 0.4 });
    Array.prototype.forEach.call(cards, function (c) { io.observe(c); });
})();

// Funnels: grow the bars when one scrolls into view, shrink them when it leaves
(function () {
    var funnels = document.querySelectorAll('.cs-funnel');
    if (!funnels.length) return;
    if (!('IntersectionObserver' in window)) {
        Array.prototype.forEach.call(funnels, function (f) { f.classList.add('is-drawn'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.target.classList.toggle('is-drawn', e.isIntersecting); });
    }, { threshold: 0.3 });
    Array.prototype.forEach.call(funnels, function (f) { io.observe(f); });
})();
