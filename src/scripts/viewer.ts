// Full-screen "standing in front of the canvas" viewer.
// Zoom: pinch, double-tap, mouse wheel, + / − keys. Pan: drag.
// Move between paintings: swipe, ← / → keys or the arrow buttons. Close: Esc.
interface Item { src: string; alt: string; title: string; href?: string; placeholder?: string }

const dlg = document.querySelector<HTMLDialogElement>('.viewer');
if (dlg) setup(dlg);

function setup(dlg: HTMLDialogElement) {
  const root = document.documentElement;
  const stage = dlg.querySelector<HTMLElement>('.viewer__stage')!;
  const img = dlg.querySelector<HTMLImageElement>('.viewer__img')!;
  const title = dlg.querySelector<HTMLElement>('.viewer__title')!;
  const btn = (a: string) => dlg.querySelector<HTMLButtonElement>(`[data-act="${a}"]`)!;
  const prevBtn = btn('prev'), nextBtn = btn('next');

  let items: Item[] = [];
  let index = 0, startIndex = 0;
  let opener: HTMLElement | null = null;
  let s = 1, tx = 0, ty = 0, maxS = 3;
  let idleTimer = 0;

  const fromEl = (el: HTMLElement): Item => ({
    src: el.dataset.viewSrc!,
    alt: el.dataset.viewAlt || '',
    title: el.dataset.viewTitle || '',
    placeholder: el.querySelector('img')?.currentSrc,
  });

  function collect(trigger: HTMLElement): Item[] {
    const group = trigger.dataset.viewGroup;
    if (group === 'room') {
      const data = document.getElementById('room-sequence')?.textContent;
      if (data) {
        const list = JSON.parse(data) as Item[];
        const i = Number(trigger.dataset.viewIndex || 0);
        list[i] = { ...list[i], placeholder: trigger.querySelector('img')?.currentSrc };
        return list;
      }
    }
    if (group) return [...document.querySelectorAll<HTMLElement>(`[data-view-group="${group}"]`)].map(fromEl);
    return [fromEl(trigger)];
  }

  document.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-view-src]');
    if (!t) return;
    e.preventDefault();
    opener = t;
    items = collect(t);
    index = startIndex = Math.min(Number(t.dataset.viewIndex || 0), items.length - 1);
    show(index);
    dlg.showModal();
    root.classList.add('viewer-open');
    wake();
  });

  function show(i: number) {
    index = (i + items.length) % items.length;
    const item = items[index];
    s = 1; tx = 0; ty = 0; apply(false);
    title.textContent = item.title;
    img.alt = item.alt;
    img.src = item.placeholder || item.src;
    if (item.placeholder && item.placeholder !== item.src) {
      const big = new Image();
      big.src = item.src;
      big.decode().then(() => { if (items[index] === item) img.src = item.src; }, () => { if (items[index] === item) img.src = item.src; });
    }
    const many = items.length > 1;
    prevBtn.hidden = nextBtn.hidden = !many;
    // Preload neighbours so walking along the wall feels instant.
    if (many) for (const d of [1, -1]) new Image().src = items[(index + d + items.length) % items.length].src;
  }

  img.addEventListener('load', () => {
    const shown = img.getBoundingClientRect().width / s || 1;
    maxS = Math.min(8, Math.max(2.5, (img.naturalWidth / shown) * 1.6));
  });

  function clampPan() {
    if (s <= 1.001) { s = 1; tx = 0; ty = 0; return; }
    const w = img.offsetWidth * s, h = img.offsetHeight * s;
    const mx = Math.max(0, (w - innerWidth) / 2 + 48);
    const my = Math.max(0, (h - innerHeight) / 2 + 48);
    tx = Math.min(mx, Math.max(-mx, tx));
    ty = Math.min(my, Math.max(-my, ty));
  }
  function apply(animate = false) {
    clampPan();
    img.classList.toggle('is-animating', animate);
    img.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
    dlg.classList.toggle('is-zoomed', s > 1.01);
  }
  function zoomTo(ns: number, cx = 0, cy = 0, animate = false) {
    ns = Math.min(maxS, Math.max(1, ns));
    const k = ns / s;
    tx = cx - (cx - tx) * k;
    ty = cy - (cy - ty) * k;
    s = ns;
    apply(animate);
  }
  const rel = (x: number, y: number) => [x - innerWidth / 2, y - innerHeight / 2] as const;

  function wake() {
    dlg.classList.remove('is-idle');
    clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => dlg.classList.add('is-idle'), 2800);
  }

  // Buttons
  prevBtn.addEventListener('click', () => show(index - 1));
  nextBtn.addEventListener('click', () => show(index + 1));
  btn('zoom-in').addEventListener('click', () => zoomTo(s * 1.6, 0, 0, true));
  btn('zoom-out').addEventListener('click', () => zoomTo(s / 1.6, 0, 0, true));
  btn('close').addEventListener('click', () => dlg.close());

  // Keyboard
  dlg.addEventListener('keydown', (e) => {
    wake();
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    else if (e.key === '+' || e.key === '=') zoomTo(s * 1.6, 0, 0, true);
    else if (e.key === '-' || e.key === '_') zoomTo(s / 1.6, 0, 0, true);
    else if (e.key === '0') zoomTo(1, 0, 0, true);
  });

  // Wheel / trackpad zoom
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const [cx, cy] = rel(e.clientX, e.clientY);
    zoomTo(s * Math.exp(-e.deltaY * 0.0022), cx, cy);
    wake();
  }, { passive: false });

  // Pointer: drag to pan, pinch to zoom, swipe to move, double-tap to zoom
  const pts = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; tx: number; ty: number; t: number } | null = null;
  let pinch: { d: number; s: number } | null = null;
  let lastTap = { t: 0, x: 0, y: 0 };
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const mid = () => { const [a, b] = [...pts.values()]; return rel((a.x + b.x) / 2, (a.y + b.y) / 2); };

  stage.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button')) return;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, tx, ty, t: performance.now() };
    if (pts.size === 2) { pinch = { d: dist(), s }; drag = null; }
    stage.classList.add('is-dragging');
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') wake();
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [cx, cy] = mid();
      zoomTo(pinch.s * (dist() / pinch.d), cx, cy);
    } else if (drag && s > 1) {
      tx = drag.tx + (e.clientX - drag.x);
      ty = drag.ty + (e.clientY - drag.y);
      apply();
    }
  });
  const end = (e: PointerEvent) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    stage.classList.remove('is-dragging');
    if (pts.size < 2) pinch = null;
    if (!drag || pts.size) { if (!pts.size) drag = null; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = performance.now() - drag.t;
    drag = null;
    if (s <= 1.01 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && items.length > 1) {
      show(index + (dx < 0 ? 1 : -1));
      return;
    }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && dt < 320) {
      const now = performance.now();
      if (now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        const [cx, cy] = rel(e.clientX, e.clientY);
        zoomTo(s > 1.05 ? 1 : Math.min(maxS, 2.6), cx, cy, true);
        lastTap.t = 0;
      } else {
        lastTap = { t: now, x: e.clientX, y: e.clientY };
        if (dlg.classList.contains('is-idle')) wake(); else if (e.pointerType !== 'mouse') dlg.classList.add('is-idle');
      }
    }
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  dlg.addEventListener('close', () => {
    root.classList.remove('viewer-open');
    clearTimeout(idleTimer);
    const item = items[index];
    if (index !== startIndex && item?.href && item.href !== location.pathname) {
      location.assign(item.href);
    } else {
      opener?.focus({ preventScroll: true });
    }
  });
}
