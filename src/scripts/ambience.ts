// Lights each painting as you arrive at it, lets the whole room take on its
// colours, and reveals its title only once you pause in front of it.
const root = document.documentElement;

function setRoom(ground?: string, glow?: string, split?: string, effect?: string) {
  // Some paintings bring their own light into the room (e.g. sunrise rays).
  root.dataset.effect = effect ?? '';
  if (ground) root.style.setProperty('--ground', ground);
  if (glow) root.style.setProperty('--glow', glow);
  // Some paintings ask for a two-colour room (left, right).
  const [left, right] = (split ?? '').split(',');
  if (left && right) {
    root.style.setProperty('--split-l', left);
    root.style.setProperty('--split-r', right);
    root.classList.add('has-split');
  } else {
    root.classList.remove('has-split');
  }
}

const zones = [...document.querySelectorAll<HTMLElement>('[data-ground]')];
const visible = new Map<HTMLElement, number>();
const captionTimers = new WeakMap<HTMLElement, number>();
let active: HTMLElement | null = null;

function light(el: HTMLElement) {
  if (el.classList.contains('is-lit')) return;
  el.classList.add('is-lit');
  if (!el.classList.contains('is-captioned')) {
    captionTimers.set(el, window.setTimeout(() => el.classList.add('is-captioned'), 750));
  }
}
function dim(el: HTMLElement) {
  el.classList.remove('is-lit');
  const t = captionTimers.get(el);
  if (t) clearTimeout(t);
}

if (zones.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        const span = Math.min(window.innerHeight, e.boundingClientRect.height) || 1;
        const v = e.isIntersecting ? e.intersectionRect.height / span : 0;
        visible.set(el, v);
        if (el.classList.contains('lit')) {
          if (v > 0.5) light(el);
          else if (v < 0.12) dim(el);
        }
      }
      let best: HTMLElement | null = null;
      let score = 0.3;
      for (const [el, v] of visible) if (v > score) { best = el; score = v; }
      if (best && best !== active) {
        active = best;
        setRoom(best.dataset.ground, best.dataset.glow, best.dataset.split, best.dataset.effect);
      }
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );
  zones.forEach((z) => io.observe(z));
}

// The ending: a lamp comes on over the closing line once you've arrived at it.
const ending = document.querySelector<HTMLElement>('.ending');
if (ending) {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ending.classList.add('is-lit');
  } else {
    const lampObserver = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          ending.classList.add('is-lit');
          lampObserver.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    lampObserver.observe(ending.querySelector('blockquote') ?? ending);
  }
}

// A painting page: the lamp comes on once the painting has loaded.
const work = document.querySelector<HTMLElement>('.work');
if (work) {
  const img = work.querySelector<HTMLImageElement>('.work__frame img');
  const on = () => requestAnimationFrame(() => setTimeout(() => {
    work.classList.add('is-lit');
    if (work.dataset.split || work.dataset.effect) setRoom(undefined, undefined, work.dataset.split, work.dataset.effect);
  }, 120));
  if (!img || img.complete) on();
  else { img.addEventListener('load', on, { once: true }); img.addEventListener('error', on, { once: true }); }
}

// On a painting page, ← and → walk to the previous / next painting.
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (document.querySelector('dialog[open]')) return;
  const t = e.target as HTMLElement;
  if (t.closest('input, textarea, select, video, [contenteditable]')) return;
  const rel = e.key === 'ArrowLeft' ? 'prev' : e.key === 'ArrowRight' ? 'next' : '';
  const link = rel && document.querySelector<HTMLAnchorElement>(`.work-nav a[rel="${rel}"]`);
  if (link) location.assign(link.href);
});

// Gentle image protection: no right-click saving or dragging of paintings.
for (const type of ['contextmenu', 'dragstart'] as const) {
  document.addEventListener(type, (e) => {
    if ((e.target as Element | null)?.closest?.('.protect')) e.preventDefault();
  });
}
