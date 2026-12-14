// The first-visit opening: a lamp switching on in a dark room (under 3 s).
// Any click, tap or key skips it. It never plays again on this device.
const root = document.documentElement;

if (root.classList.contains('show-threshold')) {
  const finish = () => {
    root.classList.add('threshold-done');
    root.classList.remove('show-threshold');
    window.removeEventListener('keydown', finish);
  };
  try { localStorage.setItem('gn-threshold', '1'); } catch { /* private mode */ }
  const el = document.querySelector('.threshold');
  el?.addEventListener('click', finish);
  el?.addEventListener('animationend', (e) => {
    if ((e as AnimationEvent).animationName === 'threshold-out') finish();
  });
  window.addEventListener('keydown', finish);
  window.setTimeout(finish, 3200); // safety net
}
