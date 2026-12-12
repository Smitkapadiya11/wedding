// Shared, non-React state read every frame by the 3D world.
export const S = { t: 0, ts: 0, px: 0, py: 0, started: false };

export function updateT() {
  const secs = [...document.querySelectorAll("[data-k]")];
  const y = window.scrollY;
  let t = 0;
  for (let i = 0; i < secs.length; i++) {
    const a = secs[i].offsetTop, k = +secs[i].dataset.k, nx = secs[i + 1];
    const b = nx ? nx.offsetTop : a + 1, k2 = nx ? +nx.dataset.k : k;
    if (y >= a) t = k + Math.min(1, (y - a) / Math.max(1, b - a)) * (k2 - k);
  }
  S.t = t;
}
