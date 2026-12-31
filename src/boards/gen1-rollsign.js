/**
 * 第1世代 道路情報表示装置 B型（字幕式・実機準拠）
 * 根拠資料: docs/boards/gen1-rollsign.md
 * - 実機リファレンス: 滋賀県大津土木事務所（大津信楽線）B型字幕式道路情報表示装置
 * - 規格根拠: 昭和47年9月27日 建設省道企発第52号「道路情報表示装置の規格について」図-1
 * - 上部庇（側板テーパー付き）・自立中央支柱・角型橙色フレネル注意灯・3段乳白字幕窓
 */

import { describeLamp, describeText } from "../core/describe.js";
import { dimUnlitLamp } from "../core/night.js";
import { drawOutlineChar, drawSignText } from "../core/sign-text.js";
import { el } from "../core/svg.js";
import { GEN1_CURTAIN_PATHS } from "../data/gen1-curtain-paths.js";
import { drawKodanMaruChar } from "../data/kodan-maru-paths.js";

/** シナリオ別3段字幕プリセット（上段:規制赤文字 / 中下段:事象・区間黒文字） */
export const GEN1_PRESETS = {
  jiko:    ["通行止",       "交通事故", "大津信楽線"],
  kasai:   ["車両通行止",   "災害発生", "○○トンネル"],
  shinnyu: ["車両通行止",   "がけ崩れ", "○○峠"],
  alt:     ["通行止",       "落石",     "３ｋｍ先"],
  sagyo:   ["通行注意",     "工事中",   "大津信楽線"],
  kata:    ["一方通行",     "工事中",   "三石第一トンネル"],
  koji:    ["片側交互通行", "工事中",   "大津信楽線"],
  kosho:   ["通行注意",     "事故",     "○○附近"],
  toketsu: ["スリップ注意", "凍結",     "○○橋"],
  teiden:  ["徐行",         "路面冠水", "○○方面"],
  off:     ["", "", ""],
};

const isKanaOrNum = (ch) => /[ぁ-んァ-ヶー０-９0-9ｋｍkm○]/.test(ch);

let currentIsOchre = false;

/** ボタンの言葉（板に出る内容）。同じ文面を使うC型と共用 */
export const GEN1_LABELS = {
  jiko: "交通事故 通行止",
  kasai: "災害発生 通行止",
  shinnyu: "がけ崩れ 通行止",
  alt: "落石 通行止",
  sagyo: "工事中 通行注意",
  kata: "工事中 一方通行",
  koji: "工事中 片側交互通行",
  kosho: "事故 通行注意",
  toketsu: "凍結 スリップ注意",
  teiden: "路面冠水 徐行",
};

function renderHeaderText(isNight, isOff) {
  const hdrG = document.getElementById("gen1HeaderText");
  if (!hdrG) return;
  hdrG.innerHTML = "";
  const hdrOp = isNight && isOff ? "0.52" : "0.96";
  // 実機ブラウン仕様: 鮮やかなコバルトブルー「道路情報」 / 昭和47年規格 5YR6/13仕様: 黒文字
  const hdrCol = currentIsOchre
    ? "#181a1c"
    : (isNight && !isOff ? "#2674e6" : "#1a5ec4");
  const hdrXs = [493, 557.7, 622.3, 687];
  ["道", "路", "情", "報"].forEach((ch, i) => {
    drawKodanMaruChar(hdrG, ch, hdrXs[i], 106.0, 74, hdrCol, hdrOp, 0.84);
  });
}

export const gen1RollsignBoard = {
  id: "gen1",
  meta: {
    shortName: "第1世代・B型字幕式",
    tabTag: "第1世代",
    tabTitle: "B型 字幕式",
    tabSub: "道ばたに立つ、幕を手で巻く板",
    summary: "道ばたに立ち、文字を書いた幕を係の人が巻いて表示を替える板です。上の段から規制、原因、場所の順に読みます。",
    alarmLabel: "通行止の表示",
    auxLabel: "工事・天気などの表示",
    blinkTitle: "注意灯（橙色2灯・交互 45回/分）",
    paintTitle: "箱の色",
    paintBrown: "実機ブラウン",
    paintGray: "規格の淡かつ色",
    defaultPaint: "brown",
    blinkHalfPeriodMs: 667, // 45回/分 交互点滅。規格の値はA型字幕式のもので、B型には定めがないため、同じと推定
    modeLabels: GEN1_LABELS,
    size: { w: 1100, h: 1100, color: "#4b382e" },
    docPath: "docs/boards/gen1-rollsign.md",
    specs: [
      ["外形", "幅1,100×高さ1,100mm"],
      ["表示窓", "幅900×高さ200mmを3段。乳白色の幕を中から照らす"],
      ["文字", "漢字180mm、仮名と数字150mm。上段は赤、中段と下段は黒"],
      ["注意灯", "橙色、60×180mmを2個"],
      ["推定した所", "注意灯の点滅の速さ、支柱と台座の色"],
    ],
    sources: [
      { label: "建設省通達「道路情報表示装置の規格について」（昭和47年）図-1", url: "https://www.mlit.go.jp/road/sign/kijyun/pdf/19720927hyoujisouchi.pdf" },
      { label: "滋賀県の大津信楽線にあった実機の写真（形と色の手本）" },
    ],
  },

  init() {
    // 管理者の銘板。実在の事務所名と電話番号は載せない
    drawSignText(document.getElementById("gen1AdminPlateText"), "mplusBold", "道路管理者", { x: 590, y: 493.5, size: 11.5, fill: "#e9e7e2", anchor: "middle", baseline: "middle", letterSpacing: 0.07 });
    drawSignText(document.getElementById("gen1AdminPlateText"), "mplusBold", "TEL 0000-00-0000", { x: 590, y: 506.5, size: 9.5, fill: "#dddad4", anchor: "middle", baseline: "middle", letterSpacing: 0.06 });
  },

  describe: (mode, state) => describeText(GEN1_PRESETS[mode.id] || GEN1_PRESETS.off) + describeLamp("橙色の注意灯2つ", mode.color !== "off", state.blinkMode, "左右交互に点滅しています"),

  updatePaint(isOchre) {
    currentIsOchre = Boolean(isOchre);
    document.getElementById("gen1Face").setAttribute("fill", isOchre ? "url(#gen1BoxOchre)" : "url(#gen1BoxBrown)");
    document.getElementById("gen1Shell").setAttribute("fill", isOchre ? "#8a4200" : "#3b2c24");
    document.getElementById("gen1HoodLip").setAttribute("fill", isOchre ? "url(#gen1HoodTopOchre)" : "url(#gen1HoodTopBrown)");
    document.getElementById("gen1HoodLeft").setAttribute("fill", isOchre ? "url(#gen1HoodCheekOchre)" : "url(#gen1HoodCheekBrown)");
    document.getElementById("gen1HoodRight").setAttribute("fill", isOchre ? "url(#gen1HoodCheekOchre)" : "url(#gen1HoodCheekBrown)");
    document.getElementById("gen1MastRect").setAttribute("fill", isOchre ? "url(#gen1PostOchre)" : "url(#gen1PostDark)");
    document.getElementById("gen1RearPost").setAttribute("fill", isOchre ? "url(#gen1PostOchre)" : "url(#gen1PostDark)");
    document.getElementById("gen1Gusset").setAttribute("fill", isOchre ? "url(#gen1BracketOchre)" : "url(#gen1BracketDark)");
    document.getElementById("gen1Collar").setAttribute("fill", isOchre ? "#8a4200" : "#3a2f2a");
    document.getElementById("gen1AdminPlateBg").setAttribute("fill", isOchre ? "#5c3008" : "#3a2d26");

    // Re-sync header text color immediately on paint toggle
    const isNight = document.getElementById("stageCard")?.classList.contains("night") || false;
    renderHeaderText(isNight, false);
  },

  render(mode, state) {
    const isOff = mode.color === "off";
    const isNight = state.timeMode === "night";
    const filmFill = isNight
      ? (!isOff ? "url(#gen1FilmNightLit)" : "url(#gen1FilmNightOff)")
      : (!isOff ? "url(#gen1FilmDayLit)" : "url(#gen1FilmDayOff)");

    document.getElementById("gen1HeaderBg").setAttribute(
      "fill",
      isNight ? (!isOff ? "url(#gen1PlaqueNightLit)" : "url(#gen1PlaqueNightOff)") : "url(#gen1PlaqueDay)"
    );

    renderHeaderText(isNight, isOff);

    // 3段巻取・表示窓（実機プロポーション: W=380, H=84, 間隔=24, x=400..780）
    const winContainer = document.getElementById("gen1FilmWindows");
    winContainer.innerHTML = "";

    const wx = 400.0;
    const ww = 380.0;
    const wh = 84.0;
    const gap = 24.0;
    const y0 = 166.0;
    const rows = GEN1_PRESETS[mode.id] || GEN1_PRESETS.off;

    rows.forEach((txtStr, idx) => {
      const wy = y0 + idx * (wh + gap);
      const wg = el("g", { id: `gen1-win-${idx + 1}` });

      // Stamped steel window cutout & dark inner channel
      wg.appendChild(el("rect", {
        x: (wx - 3.0).toFixed(1), y: (wy - 3.0).toFixed(1),
        width: (ww + 6.0).toFixed(1), height: (wh + 6.0).toFixed(1), rx: 1.5,
        fill: "#1a1716", stroke: "#100e0d", "stroke-width": 1.3,
      }));
      // Subtle lower lip catch-light on steel bezel
      wg.appendChild(el("line", {
        x1: (wx - 2.5).toFixed(1), y1: (wy + wh + 3.2).toFixed(1),
        x2: (wx + ww + 2.5).toFixed(1), y2: (wy + wh + 3.2).toFixed(1),
        stroke: "#8f7a6c", "stroke-width": 0.9, opacity: 0.42,
      }));

      // Backlit off-white vinyl/acrylic panel
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: wh.toFixed(1),
        fill: filmFill, stroke: "#141517", "stroke-width": 1.0,
      }));

      // Subtle vertical vinyl/sheet sheen near left & right edges (matching real photo)
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: wh.toFixed(1),
        fill: "url(#gen1SheetSheen)", opacity: isNight ? 0.14 : 0.42,
      }));

      if (!isOff && txtStr) {
        if (isNight) {
          wg.appendChild(el("rect", {
            x: (wx + 12).toFixed(1), y: (wy + 20).toFixed(1),
            width: (ww - 24).toFixed(1), height: 44, rx: 10,
            fill: "#ffffff", opacity: 0.18,
          }));
        }
        const fillCol = idx === 0 ? "#c6392c" : "#222528";
        const chars = Array.from(txtStr);
        const len = chars.length;
        const baseKanji = len >= 8 ? 44 : len >= 6 ? 52 : len === 5 ? 62 : len === 4 ? 66 : 68;
        const pitch = Math.min(
          (ww - 26) / len,
          len <= 2 ? 132 : len === 3 ? 114 : len === 4 ? 86 : len === 5 ? 70 : 58
        );
        const startCx = wx + ww / 2 - ((len - 1) * pitch) / 2;
        chars.forEach((ch, ci) => {
          const fs = isKanaOrNum(ch) ? Math.round(baseKanji * 0.84) : baseKanji;
          drawOutlineChar(wg, GEN1_CURTAIN_PATHS, ch, startCx + ci * pitch, wy + wh * 0.51, fs, { fill: fillCol, opacity: 0.95, middle: 362 });
        });
      } else {
        wg.appendChild(el("line", {
          x1: wx + 8, y1: wy + wh * 0.5, x2: wx + ww - 8, y2: wy + wh * 0.5,
          stroke: isNight ? "#44484d" : "#b5b3a8", "stroke-width": 0.9, opacity: 0.35,
        }));
      }

      // Deep recessed top shadow + subtle side & bottom inner edge shadows
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: ww.toFixed(1), height: 11.5,
        fill: "url(#gen1WindowTopShadow)", opacity: isNight ? 0.55 : 0.78,
      }));
      wg.appendChild(el("rect", {
        x: wx.toFixed(1), y: wy.toFixed(1), width: 4.5, height: wh.toFixed(1),
        fill: "#000000", opacity: isNight ? 0.24 : 0.16,
      }));
      wg.appendChild(el("rect", {
        x: (wx + ww - 4.5).toFixed(1), y: wy.toFixed(1), width: 4.5, height: wh.toFixed(1),
        fill: "#000000", opacity: isNight ? 0.22 : 0.14,
      }));

      // Physical left & right steel retainer clamps/hinge tabs (visible in reference photo)
      const clampYs = [wy + 11, wy + wh - 23];
      clampYs.forEach((cy) => {
        // Left clamp tab
        wg.appendChild(el("rect", {
          x: (wx - 6.5).toFixed(1), y: cy.toFixed(1), width: 7.5, height: 12, rx: 1.2,
          fill: "#1e1a18", stroke: "#0f0d0c", "stroke-width": 0.9,
        }));
        // Right clamp tab
        wg.appendChild(el("rect", {
          x: (wx + ww - 1.0).toFixed(1), y: cy.toFixed(1), width: 7.5, height: 12, rx: 1.2,
          fill: "#1e1a18", stroke: "#0f0d0c", "stroke-width": 0.9,
        }));
      });

      // Center bottom latch tab under windows 1 & 2 (matching reference photo)
      if (idx < 2) {
        wg.appendChild(el("rect", {
          x: (wx + ww / 2 - 8.5).toFixed(1), y: (wy + wh + 2.5).toFixed(1),
          width: 17, height: 6.5, rx: 1.2,
          fill: "#1a1614", stroke: "#0e0c0b", "stroke-width": 0.8,
        }));
      }

      winContainer.appendChild(wg);
    });
  },

  updateLamps(mode, state) {
    const isOff = mode.color === "off";
    const isNight = state.timeMode === "night";
    const leftOn = !isOff && (state.blinkMode === "solid" ? true : state.lampPhase);
    const rightOn = !isOff && (state.blinkMode === "solid" ? true : !state.lampPhase);
    document.getElementById("gen1LampLeftGlass").setAttribute("fill", leftOn ? "url(#gen1RectLampLit)" : "url(#gen1RectLampOff)");
    document.getElementById("gen1LampLeftGlow").setAttribute("opacity", leftOn ? "1" : "0");
    document.getElementById("gen1LampRightGlass").setAttribute("fill", rightOn ? "url(#gen1RectLampLit)" : "url(#gen1RectLampOff)");
    document.getElementById("gen1LampRightGlow").setAttribute("opacity", rightOn ? "1" : "0");
    dimUnlitLamp("gen1-lamp-left", isNight, leftOn);
    dimUnlitLamp("gen1-lamp-right", isNight, rightOn);
  },
};
