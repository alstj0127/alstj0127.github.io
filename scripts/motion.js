/* Shared Motion Engine (< 3KB gzipped): 1D Spring + Dock + List + Tick TOC + Code Copy + Island Loader */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

export function stepSpring(s, target, dt, k, c) {
  if (reduced) { s.v = 0; s.x = target; return true; }
  const h = Math.min(dt, 0.032);
  const a = (target - s.x) * k - s.v * c;
  s.v += a * h;
  s.x += s.v * h;
  if (Math.abs(target - s.x) < 0.002 && Math.abs(s.v) < 0.002) {
    s.x = target; s.v = 0; return true;
  }
  return false;
}

const cos2 = (d, r) => (d >= r ? 0 : Math.cos((d / r) * Math.PI * 0.5) ** 2);

/* 1. Floating Spring Dock */
function initDock() {
  const dock = document.querySelector('.dock');
  if (!dock || coarse) return;
  const items = [...dock.querySelectorAll('.dock-item')];
  const st = items.map(() => ({ sz: { x: 40, v: 0 }, y: { x: 0, v: 0 }, tSz: 40, tY: 0 }));
  let raf = 0, prev = 0;

  const tick = (now) => {
    const dt = prev ? (now - prev) / 1000 : 1 / 60;
    prev = now;
    let done = true;
    for (let i = 0; i < items.length; i++) {
      const a = stepSpring(st[i].sz, st[i].tSz, dt, 420, 26);
      const b = stepSpring(st[i].y, st[i].tY, dt, 420, 26);
      const el = items[i];
      el.style.width = el.style.height = `${st[i].sz.x.toFixed(2)}px`;
      el.style.transform = `translate3d(0,${st[i].y.x.toFixed(2)}px,0)`;
      if (!a || !b) done = false;
    }
    if (!done) raf = requestAnimationFrame(tick);
    else { raf = 0; prev = 0; }
  };

  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  dock.addEventListener('pointermove', (e) => {
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const w = cos2(Math.abs(e.clientX - (r.left + r.width / 2)), 110);
      st[i].tSz = 40 + 16 * w;
      st[i].tY = -8 * w;
    });
    kick();
  });

  dock.addEventListener('pointerleave', () => {
    st.forEach((s) => { s.tSz = 40; s.tY = 0; });
    kick();
  });
}

/* 2. Shared Spring Row Highlight */
function initLists() {
  document.querySelectorAll('.spring-list').forEach((list) => {
    const hl = list.querySelector('.spring-highlight');
    const rows = [...list.querySelectorAll('.spring-row')];
    if (!hl || !rows.length) return;
    const sy = { x: 0, v: 0 }, sh = { x: rows[0].offsetHeight, v: 0 };
    let ty = 0, th = sh.x, raf = 0, prev = 0, primed = false;

    const draw = () => {
      hl.style.transform = `translate3d(0,${sy.x.toFixed(2)}px,0)`;
      hl.style.height = `${sh.x.toFixed(2)}px`;
    };

    const tick = (now) => {
      const dt = prev ? (now - prev) / 1000 : 1 / 60;
      prev = now;
      const a = stepSpring(sy, ty, dt, 460, 34);
      const b = stepSpring(sh, th, dt, 460, 34);
      draw();
      if (!a || !b) raf = requestAnimationFrame(tick);
      else { raf = 0; prev = 0; }
    };

    const focusRow = (row) => {
      const lr = list.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      ty = rr.top - lr.top;
      th = rr.height;
      if (!primed || reduced) { sy.x = ty; sh.x = th; sy.v = sh.v = 0; primed = true; draw(); }
      else if (!raf) raf = requestAnimationFrame(tick);
      list.dataset.active = 'true';
    };

    rows.forEach((r) => {
      r.addEventListener('pointerenter', () => focusRow(r));
      r.addEventListener('focusin', () => focusRow(r));
    });
    list.addEventListener('pointerleave', () => { list.dataset.active = 'false'; });
    list.addEventListener('focusout', (e) => {
      if (!list.contains(e.relatedTarget)) list.dataset.active = 'false';
    });
  });
}

/* 3. Vertical Tick-mark TOC + Scroll Spy */
function initToc() {
  const nav = document.querySelector('.tick-toc');
  if (!nav) return;
  const sections = [...document.querySelectorAll('[data-toc]')];
  if (!sections.length) return;

  const bars = [];
  const items = [];
  sections.forEach((sec, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tick-item';
    btn.innerHTML = `<span class="tick-label">${sec.dataset.toc}</span><span class="tick-bar"></span>`;
    btn.addEventListener('click', () => sec.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
    nav.appendChild(btn);
    const bar = btn.querySelector('.tick-bar');
    items.push({ btn, sec });
    bars.push({ el: bar, base: 18, active: false, st: { x: 18, v: 0 }, target: 18 });
    if (idx < sections.length - 1) {
      for (let m = 0; m < 3; m++) {
        const mn = document.createElement('span');
        mn.className = 'tick-minor';
        nav.appendChild(mn);
        bars.push({ el: mn, base: 10, active: false, st: { x: 10, v: 0 }, target: 10 });
      }
    }
  });

  let raf = 0, prev = 0, py = null;
  const updateTargets = () => {
    bars.forEach((b) => {
      const rest = b.active ? 28 : b.base;
      let extra = 0;
      if (py !== null && !coarse) {
        const r = b.el.getBoundingClientRect();
        extra = 16 * cos2(Math.abs(py - (r.top + r.height / 2)), 64);
      }
      b.target = rest + extra;
    });
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const tick = (now) => {
    const dt = prev ? (now - prev) / 1000 : 1 / 60;
    prev = now;
    let done = true;
    for (const b of bars) {
      const ok = stepSpring(b.st, b.target, dt, 440, 28);
      b.el.style.width = `${b.st.x.toFixed(2)}px`;
      if (!ok) done = false;
    }
    if (!done) raf = requestAnimationFrame(tick);
    else { raf = 0; prev = 0; }
  };

  const setActive = (i) => {
    items.forEach((it, idx) => { it.btn.dataset.active = String(idx === i); });
    bars.forEach((b) => { b.active = false; });
    bars[i * 4].active = true;
    updateTargets();
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        const idx = sections.indexOf(en.target);
        if (idx >= 0) setActive(idx);
      }
    });
  }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
  sections.forEach((s) => io.observe(s));
  setActive(0);

  nav.addEventListener('pointermove', (e) => { py = e.clientY; updateTargets(); });
  nav.addEventListener('pointerleave', () => { py = null; updateTargets(); });
}

/* 4. One-click Code Copy */
function initCopy() {
  document.querySelectorAll('.code-copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const lines = [...btn.closest('.code-block').querySelectorAll('.code-src')];
      const text = lines.map((l) => l.textContent).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        const orig = btn.textContent;
        btn.textContent = '복사됨';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch {}
    });
  });
}

/* 5. Lightweight Island Lazy Loader (IntersectionObserver) */
function initIslands() {
  const nodes = document.querySelectorAll('[data-island]');
  if (!nodes.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      io.unobserve(el);
      import(el.dataset.island).then((m) => m.mount?.(el, { stepSpring, reduced }));
    });
  }, { rootMargin: '120px 0px' });
  nodes.forEach((n) => io.observe(n));
}

initDock();
initLists();
initToc();
initCopy();
initIslands();
