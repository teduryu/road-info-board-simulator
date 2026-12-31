/**
 * 警報の一連の動き（通報 → 表示・点滅灯・警報音 → 警報音の自動停止 → 消滅）
 *
 * 国土交通省「道路トンネル非常用設備 機器仕様書」（令和3年3月）5-1〜5-3 の動作に合わせる。
 * - 坑内の押ボタンが押されると、坑内の赤色表示灯がすべて点滅して応答する
 * - 制御装置が信号を確かめ、表示板に「事故発生」を出し、赤の点滅灯と警報音を同時に動かす
 * - 警報音は断続比1:1。5分以内の設定時間で自動停止する
 * - 表示と点滅灯は「消滅」の操作まで保持する
 *
 * 仕様書に値がない、または待つには長いため、見せるために決めた値:
 * REPORT_SEC（通報から表示まで）、SIREN_SEC（警報音の長さ。実際より短い）、断続の周期と音の高さ
 */

const REPORT_SEC = 3.0;
const SIREN_SEC = 20.0;
const TUNNEL_LAMP_HALF_SEC = 0.5;

const SIREN_HALF_SEC = 1.0;
const SIREN_LOW_HZ = 620;
const SIREN_HIGH_HZ = 920;

/** 警報の段階を伝える言葉。警報の流れの外では null */
export function describeAlarmPhase(phase, mode) {
  const short = mode.status.replace("警報表示：トンネル内 ", "");
  if (phase === "reported") return "通報：坑内の赤色表示灯が点滅";
  if (phase === "alarming") return `警報：${short}（警報音 鳴動中）`;
  if (phase === "held") return `警報：${short}（消滅まで保持）`;
  return null;
}

/** 電子サイレン（拡声器らしい帯域に絞った、1:1の断続音） */
function createSiren() {
  let ctx = null;
  let master = null;
  let voice = null;

  function ensureContext() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    return true;
  }

  function stop() {
    if (!voice) return;
    const { osc, gate } = voice;
    voice = null;
    const t = ctx.currentTime;
    gate.gain.cancelScheduledValues(t);
    gate.gain.setTargetAtTime(0, t, 0.015);
    osc.stop(t + 0.12);
  }

  function start(seconds) {
    if (!ensureContext()) return;
    if (ctx.state === "suspended") ctx.resume();
    stop();
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1100;
    band.Q.value = 0.8;
    const gate = ctx.createGain();
    gate.gain.value = 0;
    osc.connect(band).connect(gate).connect(master);

    const t0 = ctx.currentTime + 0.03;
    for (let t = 0; t < seconds; t += SIREN_HALF_SEC * 2) {
      const on = t0 + t;
      const off = on + SIREN_HALF_SEC;
      osc.frequency.setValueAtTime(SIREN_LOW_HZ, on);
      osc.frequency.linearRampToValueAtTime(SIREN_HIGH_HZ, off);
      gate.gain.setValueAtTime(0, on);
      gate.gain.linearRampToValueAtTime(1, on + 0.03);
      gate.gain.setValueAtTime(1, off - 0.04);
      gate.gain.linearRampToValueAtTime(0, off);
    }
    osc.start(t0);
    osc.stop(t0 + seconds + 0.1);
    voice = { osc, gate };
  }

  return {
    start,
    stop,
    /** スピーカーからの距離に応じた音量（離れるほど距離に反比例して小さくなる） */
    setDistance(meters) {
      if (master) master.gain.setTargetAtTime(0.22 * Math.min(1, 8 / Math.max(1, meters)), ctx.currentTime, 0.05);
    },
    setSuspended(hidden) {
      if (!ctx) return;
      if (hidden) ctx.suspend();
      else ctx.resume();
    },
  };
}

/**
 * @param {object} hooks
 * @param {(modeId: string) => void} hooks.showMode 表示板の表示を切り替える
 * @param {(on: boolean) => void} hooks.setTunnelLamps 坑内の赤色表示灯の明滅
 * @param {(phase: string) => void} hooks.onPhase 段階が変わったとき
 */
export function createAlarmController({ showMode, setTunnelLamps, onPhase }) {
  const siren = createSiren();
  let phase = "idle"; // idle | reported | alarming | held
  let elapsed = 0;
  let soundOn = false;
  let fromTunnel = false;
  let lampsOn = true;

  const applyLamps = (on) => {
    if (on === lampsOn) return false;
    lampsOn = on;
    setTunnelLamps(on);
    return true;
  };

  function enter(next) {
    phase = next;
    elapsed = 0;
    if (next === "alarming" && soundOn) siren.start(SIREN_SEC);
    if (next !== "alarming") siren.stop();
    if (next === "idle") {
      fromTunnel = false;
      applyLamps(true);
    }
    onPhase(next);
  }

  return {
    getPhase: () => phase,
    /** 坑内の押ボタンが押された */
    report() {
      fromTunnel = true;
      enter("reported");
    },
    /** 操作盤や遠方からの直接操作で、警報表示へ切り替えた */
    raise() {
      fromTunnel = false;
      applyLamps(true);
      enter("alarming");
    },
    /** 警報以外の表示に切り替えた、または「消滅」を押した */
    clear() {
      if (phase !== "idle") enter("idle");
    },
    setSound(on) {
      soundOn = on;
      if (!on) siren.stop();
      else if (phase === "alarming" && elapsed < SIREN_SEC) siren.start(SIREN_SEC - elapsed);
    },
    setSuspended: siren.setSuspended,
    /** @returns {boolean} 描き直しが要るか */
    update(dt, speakerDistance) {
      if (phase === "idle") return false;
      elapsed += dt;
      siren.setDistance(speakerDistance);
      if (phase === "reported" && elapsed >= REPORT_SEC) {
        showMode("jiko");
        enter("alarming");
      } else if (phase === "alarming" && elapsed >= SIREN_SEC) {
        enter("held");
      }
      if (!fromTunnel) return false;
      const half = Math.floor(performance.now() / 1000 / TUNNEL_LAMP_HALF_SEC);
      return applyLamps(half % 2 === 0);
    },
  };
}
