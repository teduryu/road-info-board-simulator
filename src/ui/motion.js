/** 端末の「動きを減らす」設定（視差効果を減らす、アニメーションを減らす など） */
const query = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

export const prefersReducedMotion = () => Boolean(query?.matches);

export const scrollBehavior = () => (prefersReducedMotion() ? "auto" : "smooth");

/** 使っている途中で設定が変わったとき */
export function onReducedMotionChange(fn) {
  query?.addEventListener?.("change", () => fn(query.matches));
}
