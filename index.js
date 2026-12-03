// Throughput trace in the hero: draws once on load, then stays put.
(function () {
  const canvas = document.getElementById('trace');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const colors = {
    before: css.getPropertyValue('--amber').trim(),
    after: css.getPropertyValue('--blue').trim(),
    grid: css.getPropertyValue('--line').trim(),
    ink: css.getPropertyValue('--ink').trim(),
  };
  const MAX = 120;      // thousand messages per second at the top of the plot
  const SWITCH = 0.3;   // where along the x axis the new transport takes over
  const N = 240;

  // Fixed pseudo-random noise so the line is the same on every visit.
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const points = [];
  for (let i = 0; i < N; i++) {
    const x = i / (N - 1);
    let y;
    if (x < SWITCH) y = 2.5 + (rand() - 0.5) * 1;
    else {
      const ramp = Math.min(1, (x - SWITCH) / 0.12);
      y = 2.5 + (108 - 2.5) * (1 - Math.pow(1 - ramp, 3)) + (rand() - 0.5) * 16 * ramp;
    }
    points.push([x, Math.min(MAX, y)]);
  }

  function draw(progress) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    for (const frac of [0, 1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(0, frac * h + 0.5);
      ctx.lineTo(w, frac * h + 0.5);
      ctx.stroke();
    }

    const px = (p) => [p[0] * w, h - (p[1] / MAX) * h];
    const last = Math.max(1, Math.floor(progress * (N - 1)));
    const line = (from, to, color) => {
      if (to <= from) return;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      for (let i = from; i <= to; i++) {
        const [x, y] = px(points[i]);
        if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    const switchIndex = Math.floor(SWITCH * (N - 1));
    line(0, Math.min(last, switchIndex), colors.before);
    line(switchIndex, last, colors.after);

    if (progress >= SWITCH) {
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(SWITCH * w + 0.5, 0);
      ctx.lineTo(SWITCH * w + 0.5, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  let progress = 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    progress = 1;
    draw(1);
  } else {
    const start = performance.now();
    const DURATION = 2600;
    const step = (now) => {
      progress = Math.min(1, (now - start) / DURATION);
      draw(progress);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  window.addEventListener('resize', () => draw(progress));
})();

// Resume split button: the caret opens a menu of resume versions.
(function () {
  const menu = document.querySelector('.resume-menu');
  if (!menu) return;
  const trigger = menu.querySelector('.resume-menu__caret-btn');
  const list = menu.querySelector('.resume-menu__list');
  const setOpen = (open) => {
    menu.setAttribute('data-open', String(open));
    trigger.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  };
  setOpen(false);
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = trigger.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) list.querySelector('a').focus();
  });
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      trigger.focus();
    }
  });
})();
