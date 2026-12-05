/* Shared page effects. No dependencies or text changes outside counters. */
(function () {
  'use strict';
  function init() {
    var root = document.documentElement;
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var groups = [
      '.band .wrap > *', '.kicker', 'h2', '.lead',
      '.about .txt, .about figure', '.stat', '.cards2 .card',
      '.value', '.service', '.client', '.contact .card'
    ];
    var targets = Array.from(document.querySelectorAll(groups.join(', ')));
    var counters = Array.from(document.querySelectorAll('span[data-count]'));
    var seen = new WeakSet();
    var counted = new WeakSet();
    var frames = new Map();
    var observer = null;
    var scrollFrame = 0;
    var header = document.querySelector('header.top');
    var sections = Array.from(document.querySelectorAll('nav a[href^="#"]')).map(function (link) {
      return { link:link, section:document.getElementById(link.getAttribute('href').slice(1)) };
    }).filter(function (item) { return item.section; });
    var digits = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';

    function valueOf(counter) {
      var value = Number(counter.getAttribute('data-count'));
      return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
    }
    function writeCount(counter, value) {
      counter.textContent = String(value).replace(/[0-9]/g, function (digit) {
        return digits[Number(digit)];
      });
    }
    function animateCount(counter) {
      if (counted.has(counter)) return;
      counted.add(counter);
      var finalValue = valueOf(counter);
      var card = counter.closest('.fx-hidden');
      var delay = card ? parseFloat(card.style.getPropertyValue('--fx-d')) || 0 : 0;
      var start = null;
      writeCount(counter, 0);
      function tick(now) {
        if (start === null) start = now + delay;
        var progress = Math.max(0, Math.min(1, (now - start) / 1200));
        writeCount(counter, Math.round(finalValue * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) frames.set(counter, window.requestAnimationFrame(tick));
        else frames.delete(counter);
      }
      frames.set(counter, window.requestAnimationFrame(tick));
    }
    function reveal(target) {
      if (targets.indexOf(target) !== -1) {
        seen.add(target);
        target.classList.add('fx-in');
      }
      if (target.matches('span[data-count]')) animateCount(target);
    }
    function configureMotion() {
      if (observer) observer.disconnect();
      observer = null;
      frames.forEach(function (frame) { window.cancelAnimationFrame(frame); });
      frames.clear();
      root.classList.remove('fx-ready');
      if (motion.matches || !('IntersectionObserver' in window)) {
        targets.forEach(function (target) { target.classList.remove('fx-hidden'); });
        counters.forEach(function (counter) { writeCount(counter, valueOf(counter)); });
        if (!motion.matches) root.classList.add('fx-ready');
        return;
      }
      // Stagger each selector group independently within its own parent.
      var assigned = new WeakSet();
      groups.forEach(function (selector) {
        var parents = new Map();
        document.querySelectorAll(selector).forEach(function (target) {
          var index = parents.get(target.parentElement) || 0;
          parents.set(target.parentElement, index + 1);
          if (!assigned.has(target)) {
            target.style.setProperty('--fx-d', Math.min(index * 70, 280) + 'ms');
            assigned.add(target);
          }
        });
      });
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          reveal(entry.target);
          observer.unobserve(entry.target);
        });
      }, { threshold:0, rootMargin:'0px 0px -24px 0px' });
      targets.forEach(function (target) {
        if (seen.has(target)) return;
        target.classList.add('fx-hidden');
        observer.observe(target);
      });
      counters.forEach(function (counter) {
        if (counted.has(counter)) writeCount(counter, valueOf(counter));
        else {
          writeCount(counter, 0);
          observer.observe(counter);
        }
      });
      root.classList.add('fx-ready');
    }
    function updateScroll() {
      scrollFrame = 0;
      root.classList.toggle('fx-scrolled', window.scrollY > 10);
      var boundary = (header ? header.getBoundingClientRect().height : 0) +
        Math.min(window.innerHeight * .25, 180);
      var active = null;
      sections.forEach(function (item) {
        if (item.section.getBoundingClientRect().top <= boundary) active = item;
      });
      // A short final section may never reach the reading boundary.
      if (window.scrollY > 10 && window.scrollY + window.innerHeight >= root.scrollHeight - 2) {
        active = sections[sections.length - 1] || null;
      }
      sections.forEach(function (item) {
        var current = item === active;
        item.link.classList.toggle('active', current);
        if (current) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      });
    }
    function scheduleScroll() {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScroll);
    }
    window.addEventListener('scroll', scheduleScroll, { passive:true });
    window.addEventListener('resize', scheduleScroll, { passive:true });
    window.addEventListener('load', scheduleScroll, { once:true });
    window.addEventListener('pageshow', scheduleScroll);
    if (motion.addEventListener) motion.addEventListener('change', configureMotion);
    else if (motion.addListener) motion.addListener(configureMotion);
    configureMotion();
    updateScroll();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once:true });
  } else init();
}());
