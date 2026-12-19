/* Concept styles: shared motion. Adds "in" to [data-in] elements as they enter the screen,
   ticks work rows one by one, counts prices up, splits [data-words] into words,
   sets --y on [data-par] for gentle parallax and --p on [data-grow] (0 to 1 while it
   crosses the screen), sweeps the before/after slider once and lets people drag it.
   Does nothing for visitors who ask for reduced motion. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.ba').forEach(ba => {
    const r = ba.querySelector('input');
    if (r) r.addEventListener('input', () => { ba.dataset.touched = 1; ba.style.setProperty('--wipe', 1 - r.value / 100); });
  });
  if (still) return;
  document.documentElement.classList.add('anim');
  document.querySelectorAll('[data-words]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
  });
  const count = el => {
    const end = +el.dataset.count, pre = el.dataset.pre || '', t0 = performance.now();
    const fmt = n => pre + Math.round(n).toLocaleString('en-GB');
    const step = t => { const k = Math.min(1, (t - t0) / 1100); el.firstChild.nodeValue = fmt(end * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const sweep = ba => {
    if (ba.dataset.touched) return;
    const t0 = performance.now();
    const step = t => { if (ba.dataset.touched) return; const k = Math.min(1, (t - t0) / 1800); const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; ba.style.setProperty('--wipe', .96 - e * .46); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); io.unobserve(el);
    if (el.dataset.seq !== undefined) [...el.querySelectorAll('.row')].forEach((r, i) => setTimeout(() => r.classList.add('on'), 450 + i * 420));
    el.querySelectorAll('[data-count]').forEach(count);
    if (el.classList.contains('ba')) sweep(el);
  }), { threshold: .18 });
  document.querySelectorAll('[data-in], [data-seq], .ba').forEach(el => io.observe(el));
  const par = [...document.querySelectorAll('[data-par]')], grow = [...document.querySelectorAll('[data-grow]')];
  let ticking = false;
  const frame = () => {
    ticking = false; const vh = innerHeight;
    par.forEach(el => { const r = el.getBoundingClientRect(); el.style.setProperty('--y', ((r.top + r.height / 2 - vh / 2) * (+el.dataset.par || .1)).toFixed(1) + 'px'); });
    grow.forEach(el => { const r = el.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * .5))); el.style.setProperty('--p', p.toFixed(3)); });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame); frame();
})();
