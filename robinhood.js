// Scroll-triggered section animations
(function () {
    var sections = document.querySelectorAll('.cs-section, .cs-header, .cs-divider, .cs-introducing');

    if (sections.length > 0) {
        sections[0].classList.add('cs-visible');
    }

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

