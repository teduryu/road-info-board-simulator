/** 毎回同じ並びになる乱数（0以上1未満）。模様や木の置き場所を、開くたびに変えないため */
export function makePrng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
