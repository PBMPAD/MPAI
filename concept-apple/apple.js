// Concept: scroll-led motion for the gallery-style pages. Not live.
// Each .pin section gets a --p value from 0 to 1 as you scroll through it; the CSS does the rest.
// Runs only when the head script added the class "anim" (no reduced-motion request).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('anim')) return;

  // Split each word-scrub paragraph into words, keeping the sentence intact for screen readers.
  document.querySelectorAll('.scrub').forEach(function (el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(/\s+/).forEach(function (word, i) {
      var s = document.createElement('span');
      s.className = 'w'; s.setAttribute('aria-hidden', 'true');
      s.textContent = (i ? ' ' : '') + word;
      el.appendChild(s);
    });
  });

  var pins = [].slice.call(document.querySelectorAll('.pin'));
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  function update() {
    var vh = window.innerHeight;
    pins.forEach(function (pin) {
      var r = pin.getBoundingClientRect();
      var run = r.height - vh;
      var p = clamp(run > 0 ? -r.top / run : 0);
      pin.style.setProperty('--p', p.toFixed(4));

      // Words light up over the middle 70% of the section
      var words = pin.querySelectorAll('.scrub .w');
      if (words.length) {
        var lit = Math.round(clamp((p - 0.1) / 0.7) * words.length);
        words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
      }
      // Brief rows: each has data-at, the point it arrives
      pin.querySelectorAll('[data-at]').forEach(function (row) {
        row.classList.toggle('on', p >= parseFloat(row.getAttribute('data-at')));
      });
      // Sideways track: move it by the extra width it has over the screen
      var track = pin.querySelector('.track');
      if (track) {
        var extra = track.scrollWidth - track.parentNode.clientWidth;
        var q = clamp((p - 0.08) / 0.84);
        track.style.transform = 'translate3d(' + (-extra * q).toFixed(1) + 'px,0,0)';
      }
      // Before and after wipe: hold, wipe, hold
      if (pin.classList.contains('ba-pin')) {
        pin.style.setProperty('--wipe', clamp((p - 0.15) / 0.65).toFixed(4));
      }
    });
  }

  var ticking = false;
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  // Fade up as things come on screen
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
  }
})();
