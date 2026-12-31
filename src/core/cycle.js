/**
 * 一定の周期で段を進める時計（点滅・交互表示用）
 *
 * 起点からの経過時間で段を数え、次の切り替わりの時刻に合わせて起きる。
 * 起きるのが遅れても次の回で取り戻すため、毎分の回数が仕様からずれない。
 *
 * @param {() => number} getPeriodMs 1段の長さ。0 なら止めておく
 * @param {(step: number) => void} onStep 段が変わったとき（起点が 0）
 */
export function createCycle(getPeriodMs, onStep) {
  let timer = null;
  let origin = 0;
  let step = 0;
  let period = 0;

  function schedule() {
    timer = setTimeout(tick, Math.max(0, origin + (step + 1) * period - performance.now()));
  }

  function tick() {
    const next = Math.floor((performance.now() - origin) / period);
    if (next > step) {
      step = next;
      onStep(step);
    }
    schedule();
  }

  return {
    /** いまを起点に数え直す。周期もここで読み直す */
    restart() {
      clearTimeout(timer);
      period = getPeriodMs();
      origin = performance.now();
      step = 0;
      if (period > 0) schedule();
    },
  };
}
