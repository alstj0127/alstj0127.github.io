/* Lazy-loaded Island: Spring Segment Control (.seg-group) for Detail Page Figures */
export function mount(root, { stepSpring, reduced }) {
  const group = root.querySelector('.seg-group');
  const pill = group?.querySelector('.seg-pill');
  const btns = [...(group?.querySelectorAll('.seg-btn') || [])];
  const panels = [...root.querySelectorAll('.figure-panel')];
  if (!group || !pill || !btns.length) return;

  const sx = { x: 0, v: 0 };
  const sw = { x: 0, v: 0 };
  let tx = 0;
  let tw = 0;
  let raf = 0;
  let prev = 0;

  const draw = () => {
    pill.style.transform = `translate3d(${sx.x.toFixed(2)}px,0,0)`;
    pill.style.width = `${sw.x.toFixed(2)}px`;
  };

  const tick = (now) => {
    const dt = prev ? (now - prev) / 1000 : 1 / 60;
    prev = now;
    const a = stepSpring(sx, tx, dt, 480, 34);
    const b = stepSpring(sw, tw, dt, 480, 34);
    draw();
    if (!a || !b) raf = requestAnimationFrame(tick);
    else { raf = 0; prev = 0; }
  };

  const select = (idx, instant = false) => {
    const btn = btns[idx];
    if (!btn) return;
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
    panels.forEach((p, i) => { p.dataset.active = String(i === idx); });

    const gr = group.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    tx = br.left - gr.left;
    tw = br.width;

    if (instant || reduced) {
      sx.x = tx; sw.x = tw; sx.v = sw.v = 0;
      draw();
    } else if (!raf) {
      raf = requestAnimationFrame(tick);
    }
  };

  btns.forEach((b, i) => b.addEventListener('click', () => select(i, false)));
  const initial = Math.max(0, btns.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
  select(initial, true);

  window.addEventListener('resize', () => {
    const cur = Math.max(0, btns.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
    select(cur, true);
  });
}
