/**
 * 第3世代 国道 NHL5形 3色LED道路情報表示装置
 * 根拠資料: docs/boards/gen3-nhl5.md
 * - 国土交通省「道路情報表示装置 NHL形表示機 機器仕様書」（令和4年3月）／主制御機仕様書（令和2年3月）
 * - 表示部 W6,720×H1,440mm（仕様書）。外形 W7,020×H1,740mm は縁の幅からの推定で、仕様書に数値はない
 * - 表示部 672×144ドット（10mmピッチ）、45×39ドット/字（丸ゴシック体・線幅3ドット）
 * - 左端144×144ドット相当シンボル（48×48離散ドット配列）＋門型トラス支持
 */

import { describeText } from "../core/describe.js";
import { ledTone } from "../core/led-luminance.js";
import { buildTruss, dotPath, el } from "../core/svg.js";
import { appendCachedLedImage, stampSpecGlyph } from "../core/led-matrix.js";

/** シナリオ別NHL5表示プリセット（国道19号木曽・国道3号熊本実機再現含む） */
export const NHL_PRESETS = {
  jiko:    { sym: "accident", lines: [[["国道１９号 塩尻方面", "amber"]], [["交通事故のため", "amber"]], [["通行止", "red"]]] },
  kasai:   { sym: null,       lines: [[["開田三岳福島線", "amber"]], [["上松御岳線", "amber"]], [["御岳山　噴火　", "amber"], ["通行止", "red"]]] }, // 国道19号実機写真再現
  shinnyu: { sym: "closed",   lines: [[["この先 落石の恐れ", "amber"]], [["異常気象のため", "amber"]], [["全面通行止", "red"]]] },
  alt:     { frames: [ // 2画面の交互表示
    { sym: "closed", lines: [[["国道１号 箱根新道", "amber"]], [["災害復旧作業", "amber"]], [["通行止", "red"]]] },
    { sym: null,     lines: [[["国道１号 箱根新道", "amber"]], [["う回路を", "green"]], [["ご利用下さい", "green"]]] },
  ] },
  sagyo:   { sym: "work",     lines: [[["この先 ５ｋｍ", "amber"]], [["道路維持作業中", "amber"]], [["片側交互通行", "amber"]]] },
  kata:    { sym: "work",     lines: [[["国道２０号 笹子峠", "amber"]], [["舗装補修工事", "amber"]], [["片側通行 注意", "amber"]]] },
  koji:    { sym: "work",     lines: [[["夜間舗装工事", "amber"]], [["２１時〜翌５時", "amber"]], [["車線規制 実施中", "amber"]]] },
  kosho:   { sym: "warn",     lines: [[["この先 ２ｋｍ", "amber"]], [["故障車 停車中", "amber"]], [["追突注意 減速", "red"]]] },
  toketsu: { sym: "snow",     lines: [[["大雪・路面凍結", "amber"]], [["タイヤチェーン", "green"]], [["携行・装着必要", "amber"]]] },
  teiden:  { sym: null,       lines: [[["南高江町", "amber"]], [["まで", "amber"]], [["約２０分", "green"]]] }, // 国道3号実機写真再現
  off:     { sym: null,       lines: [] },
};

/** 左端の絵の、読み上げでの名前 */
const SYMBOL_NAMES = { accident: "事故", closed: "通行止", work: "工事中", snow: "雪", warn: "注意" };

/** いまのシナリオで出す画面（交互表示でないものは1画面だけ） */
const screensOf = (modeId) => {
  const preset = NHL_PRESETS[modeId] || NHL_PRESETS.off;
  return preset.frames || [preset];
};

let symCanvas = null;
const symDotCache = new Map();

function drawNhlSymbol(parent, type, x, y, size, isNight) {
  const N = 48;
  const pitch = size / N;
  const dotR = +(pitch * 0.39).toFixed(2);
  let dots = symDotCache.get(type);

  if (!dots) {
    symCanvas ??= document.createElement("canvas");
    const symCtx = symCanvas.getContext("2d", { willReadFrequently: true });
    symCanvas.width = N;
    symCanvas.height = N;
    symCtx.clearRect(0, 0, N, N);
    const cx = N / 2;
    const cy = N / 2;
    symCtx.lineCap = "round";
    symCtx.lineJoin = "round";
    const C_RED = "rgb(255,40,40)";
    const C_AMB = "rgb(255,165,20)";
    const C_GRN = "rgb(60,230,110)";

    if (type === "closed") {
      symCtx.strokeStyle = C_RED; symCtx.lineWidth = 4.2;
      symCtx.beginPath(); symCtx.arc(cx, cy, 18.5, 0, Math.PI * 2); symCtx.stroke();
      symCtx.beginPath(); symCtx.moveTo(cx - 12.5, cy - 12.5); symCtx.lineTo(cx + 12.5, cy + 12.5); symCtx.stroke();
    } else if (type === "accident") {
      symCtx.strokeStyle = C_RED; symCtx.lineWidth = 3.4;
      symCtx.beginPath(); symCtx.moveTo(cx, 4.5); symCtx.lineTo(43.5, 42); symCtx.lineTo(4.5, 42); symCtx.closePath(); symCtx.stroke();
      symCtx.fillStyle = C_AMB;
      symCtx.fillRect(cx - 10, cy + 3, 20, 7.5);
      symCtx.beginPath(); symCtx.moveTo(cx - 7, cy + 3.5); symCtx.lineTo(cx - 4, cy - 2); symCtx.lineTo(cx + 4, cy - 2); symCtx.lineTo(cx + 7, cy + 3.5); symCtx.fill();
      symCtx.fillRect(cx - 8, cy + 10, 4, 3); symCtx.fillRect(cx + 4, cy + 10, 4, 3);
      symCtx.strokeStyle = C_RED; symCtx.lineWidth = 2.2;
      symCtx.beginPath(); symCtx.moveTo(cx - 3.5, cy - 9); symCtx.lineTo(cx + 3.5, cy - 4); symCtx.moveTo(cx + 3.5, cy - 9); symCtx.lineTo(cx - 3.5, cy - 4); symCtx.stroke();
    } else if (type === "work") {
      symCtx.strokeStyle = C_AMB; symCtx.lineWidth = 3.3;
      symCtx.beginPath(); symCtx.moveTo(cx, 4.5); symCtx.lineTo(43.5, 42); symCtx.lineTo(4.5, 42); symCtx.closePath(); symCtx.stroke();
      symCtx.fillStyle = C_AMB;
      symCtx.beginPath(); symCtx.arc(cx - 3, cy - 3, 3.2, 0, Math.PI * 2); symCtx.fill();
      symCtx.strokeStyle = C_AMB; symCtx.lineWidth = 2.8;
      symCtx.beginPath(); symCtx.moveTo(cx - 6, cy + 12); symCtx.lineTo(cx - 2, cy + 2); symCtx.lineTo(cx + 4, cy + 6); symCtx.lineTo(cx + 8, cy + 12); symCtx.stroke();
      symCtx.fillStyle = C_GRN;
      symCtx.beginPath(); symCtx.moveTo(cx + 5, cy + 13); symCtx.lineTo(cx + 14, cy + 13); symCtx.lineTo(cx + 9.5, cy + 7); symCtx.closePath(); symCtx.fill();
    } else if (type === "snow") {
      symCtx.strokeStyle = C_GRN; symCtx.lineWidth = 2.6;
      for (let a = 0; a < 360; a += 60) {
        const rad = a * Math.PI / 180;
        const x2 = cx + Math.cos(rad) * 18.5;
        const y2 = cy + Math.sin(rad) * 18.5;
        symCtx.beginPath(); symCtx.moveTo(cx, cy); symCtx.lineTo(x2, y2); symCtx.stroke();
        const bx = cx + Math.cos(rad) * 11.5;
        const by = cy + Math.sin(rad) * 11.5;
        [-45, 45].forEach((off) => {
          const br = (a + off) * Math.PI / 180;
          symCtx.beginPath(); symCtx.moveTo(bx, by); symCtx.lineTo(bx + Math.cos(br) * 5.2, by + Math.sin(br) * 5.2); symCtx.stroke();
        });
      }
      symCtx.fillStyle = C_AMB;
      symCtx.beginPath(); symCtx.arc(cx, cy, 4.2, 0, Math.PI * 2); symCtx.fill();
    } else if (type === "warn") {
      symCtx.strokeStyle = C_AMB; symCtx.lineWidth = 3.4;
      symCtx.beginPath(); symCtx.moveTo(cx, 4.5); symCtx.lineTo(43.5, 42); symCtx.lineTo(4.5, 42); symCtx.closePath(); symCtx.stroke();
      symCtx.fillStyle = C_RED;
      symCtx.fillRect(cx - 2.2, cy - 8, 4.4, 12.5);
      symCtx.beginPath(); symCtx.arc(cx, cy + 9.5, 2.7, 0, Math.PI * 2); symCtx.fill();
    }

    const img = symCtx.getImageData(0, 0, N, N).data;
    dots = [];
    for (let py = 0; py < N; py++) {
      for (let px = 0; px < N; px++) {
        const i = (py * N + px) * 4;
        if (img[i + 3] >= 100) {
          const r = img[i];
          const g = img[i + 1];
          let cKey = "amber";
          if (r > 200 && g < 100) cKey = "red";
          else if (g > 190 && r < 140) cKey = "green";
          dots.push([px, py, cKey]);
        }
      }
    }
    symDotCache.set(type, dots);
  }

  const paths = { red: [], amber: [], green: [] };
  const cores = { red: [], amber: [], green: [] };
  for (let k = 0; k < dots.length; k++) {
    const [gx, gy, cKey] = dots[k];
    const cx = x + gx * pitch + pitch / 2;
    const cy = y + gy * pitch + pitch / 2;
    paths[cKey].push(dotPath(cx, cy, dotR));
    cores[cKey].push(dotPath(cx, cy, +(dotR * 0.45).toFixed(2)));
  }

  ["amber", "red", "green"].forEach((cKey) => {
    if (!paths[cKey].length) return;
    const tone = ledTone(cKey, isNight);
    parent.appendChild(el("path", { d: paths[cKey].join(""), fill: tone.main }));
    parent.appendChild(el("path", { d: cores[cKey].join(""), fill: tone.core, opacity: "0.72" }));
  });
}

export const gen3Nhl5Board = {
  id: "gen3-nhl",
  meta: {
    shortName: "第3世代・国道NHL5形",
    tabTag: "第3世代",
    tabTitle: "国道 NHL5形",
    tabSub: "絵も出る、国道の3色LED",
    summary: "国道の上にかかる大きなLEDの板です。左に絵、右に3行の文字を出し、赤、橙、緑の3色を使います。",
    alarmLabel: "通行止・規制の表示",
    auxLabel: "工事・天気・所要時間の表示",
    blinkTitle: "点滅灯（NHL形には付かない）",
    hasBlinkLamp: false,
    needsLedFonts: true,
    altFramePeriodMs: 3000, // 3行を読み切れる長さ。仕様書は交互表示ができることだけを定め、秒数はない
    specs: [
      ["表示部", "幅6,720×高さ1,440mm。672×144粒、間隔10mm"],
      ["文字", "1文字45×39粒。丸ゴシック"],
      ["色", "赤、橙、緑のLED。箱はマンセル 10R3/2"],
      ["推定した所", "箱の外形（幅7,020×高さ1,740mm）、画面を切り替える間隔（3秒）"],
    ],
    sources: [
      { label: "国土交通省「NHL形表示機 機器仕様書」（令和4年3月）", url: "https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_02NHLjouhoubanR0403.pdf" },
      { label: "国道19号と国道3号の実機の写真（文面の手本）" },
    ],
    modeLabels: {
      jiko: "事故 通行止",
      kasai: "噴火 通行止",
      shinnyu: "落石のおそれ 通行止",
      alt: "通行止⇔う回 交互",
      sagyo: "維持作業 片側交互通行",
      kata: "舗装補修 片側通行",
      koji: "夜間工事 車線規制",
      kosho: "故障車 追突注意",
      toketsu: "大雪 チェーン必要",
      teiden: "所要時間 約20分",
    },
    paintTitle: "箱の色",
    paintBrown: "標準の茶",
    paintGray: "灰色",
    defaultPaint: "brown",
    size: { w: 7020, h: 1740, color: "#55443f", note: "外形は推定" },
    docPath: "docs/boards/gen3-nhl5.md",
  },

  init() {
    buildTruss("nhlTrussContainer", "nhlChordTop", "nhlChordBot", 86, 1094, 336, 404, 14);
  },

  updatePaint(isGray) {
    document.getElementById("nhlFace").setAttribute("fill", isGray ? "url(#nhlBodyGray)" : "url(#nhlBodyBrown)");
    document.getElementById("nhlShell").setAttribute("fill", isGray ? "#3d4147" : "#2b211e");
  },

  describe: (mode) => {
    const screens = screensOf(mode.id).map((screen) => {
      const symbol = SYMBOL_NAMES[screen.sym];
      return (symbol ? `左に${symbol}の絵。` : "") + describeText(screen.lines.map((segs) => segs.map(([t]) => t).join("")));
    });
    return screens.length > 1 ? `${screens.length}つの画面が替わります。${screens.map((t, i) => `${i + 1}つめ、${t}`).join("")}` : screens[0];
  },

  frameCount: (mode) => screensOf(mode.id).length,

  renderFrame(mode, state) {
    this.render(mode, state);
  },

  render(mode, state) {
    const isNight = state.timeMode === "night";
    const layer = document.getElementById("nhlLedLayer");
    layer.innerHTML = "";
    const screens = screensOf(mode.id);
    const frame = state.frameIdx % screens.length;
    const preset = screens[frame];
    if (!preset.lines.length) return;
    const hasSym = !!preset.sym;

    // 国交省R4.3仕様: 表示部 W6,720×H1,440mm = 672×144ドット（10mmピッチ）
    const cacheKey = `nhl5_${mode.id}_${frame}_${state.timeMode}`;
    appendCachedLedImage(layer, cacheKey, 170, 111, 840, 180, 672, 144, 2, (ctx, px) => {
      const areaX = hasSym ? 144 : 0;
      const areaW = 672 - areaX;
      preset.lines.forEach((segments, rowIdx) => {
        const rowY = 1 + rowIdx * 48; // 45ドット文字＋3ドット行間
        const items = [];
        segments.forEach(([str, col]) => {
          for (const ch of Array.from(str)) items.push([ch, col]);
        });
        const charW = 39;
        const spaceW = 24;
        const calcWidth = (gap) => items.reduce((acc, [ch], idx) => {
          const w = (ch === " " || ch === "　") ? spaceW : charW;
          return acc + w + (idx > 0 ? gap : 0);
        }, 0);
        let gap = 9; // 標準字間9ドット（48ドット/字）
        let totalW = calcWidth(gap);
        if (totalW > areaW - 8) {
          gap = 3; // 16文字詰め時 字間3ドット
          totalW = calcWidth(gap);
        }
        if (totalW > areaW - 4) {
          gap = 1;
          totalW = calcWidth(gap);
        }
        let curX = areaX + Math.round((areaW - totalW) / 2);
        items.forEach(([ch, col]) => {
          if (ch === " " || ch === "　") {
            curX += spaceW + gap;
          } else {
            stampSpecGlyph(ctx, "nhl5", ch, curX, rowY, px, col, isNight);
            curX += charW + gap;
          }
        });
      });
    });

    if (hasSym) {
      drawNhlSymbol(layer, preset.sym, 178, 119, 164, isNight);
    }
  },
};
