const active = new Set();

export const easing = {
  smooth: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2),
  out: (t) => 1 - (1 - t) ** 3,
  back: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
};

export function tween(target, to, { duration = 500, delay = 0, ease = easing.smooth, onUpdate } = {}) {
  const from = Object.fromEntries(Object.keys(to).map((key) => [key, target[key]]));
  return new Promise((resolve) => {
    active.add({ target, from, to, duration, delay, ease, onUpdate, resolve, startedAt: performance.now() });
  });
}

export function updateTweens(now = performance.now()) {
  for (const item of active) {
    const elapsed = now - item.startedAt - item.delay;
    if (elapsed < 0) continue;
    const progress = Math.min(elapsed / item.duration, 1);
    const amount = item.ease(progress);
    for (const key of Object.keys(item.to)) {
      item.target[key] = item.from[key] + (item.to[key] - item.from[key]) * amount;
    }
    item.onUpdate?.(amount);
    if (progress === 1) {
      active.delete(item);
      item.resolve();
    }
  }
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

