/**
 * 第1世代 A型（字幕式・透光式）SVGリグ
 * 昭和47年通達の参考図-1・参考図-2 を 0.104 px/mm で描く。支えの門型は形を推定したもの
 */
import { gantrySvg } from "./gantry.js";

/** 1mmあたりのpx。箱3つと注意灯2つ（9,600mm）が門型の柱の間に収まる大きさ */
export const S = 0.104;
export const UNIT_W = 3000 * S;
export const UNIT_H = 900 * S;
export const TOP_Y = 224;
export const LAMP_BOX_W = 300 * S;
/** 表示機3つの左端 */
export const UNITS_X = 590 - (UNIT_W * 3) / 2;

const f = (n) => n.toFixed(2);

function saddles() {
  return [210, 578, 946].map((x) => `<rect x="${x}" y="316" width="24" height="26" fill="#3a4240" stroke="#1c2020" stroke-width="1.2"/>`).join("");
}

function units({ face, edge, hood, windowH }) {
  return [0, 1, 2].map((i) => {
    const x = UNITS_X + i * UNIT_W;
    const wx = x + 250 * S;
    const wy = TOP_Y + ((900 - windowH) / 2) * S;
    return `
          <rect x="${f(x)}" y="${TOP_Y}" width="${f(UNIT_W)}" height="${f(UNIT_H)}" fill="${face}" stroke="${edge}" stroke-width="1.4"/>
          <polygon points="${f(x)},${TOP_Y - hood} ${f(x + UNIT_W)},${TOP_Y - hood} ${f(x + UNIT_W - 2)},${TOP_Y} ${f(x + 2)},${TOP_Y}" fill="${edge}"/>
          <rect x="${f(wx - 2)}" y="${f(wy - 2)}" width="${f(2500 * S + 4)}" height="${f(windowH * S + 4)}" fill="#0d0e10" stroke="#08090a" stroke-width="1"/>`;
  }).join("");
}

function lampBox(side) {
  const x = side === "L" ? UNITS_X - LAMP_BOX_W : UNITS_X + UNIT_W * 3;
  const gx = x + 50 * S;
  // 参考図-1 では、200×75mm の灯器が上下に並ぶ。上下の位置は図からの読み取り
  const lamp = (part, mm) => {
    const y = TOP_Y + mm * S;
    return `
            <g id="gen1aLamp${side}${part}">
              <rect x="${f(gx)}" y="${f(y)}" width="${f(200 * S)}" height="${f(75 * S)}" rx="0.8" fill="#5a430f" stroke="#101010" stroke-width="1"/>
              <rect class="glow" x="${f(gx)}" y="${f(y)}" width="${f(200 * S)}" height="${f(75 * S)}" rx="0.8" fill="url(#gen1aLampLit)" opacity="0"/>
            </g>`;
  };
  return `
          <rect x="${f(x)}" y="${TOP_Y}" width="${f(LAMP_BOX_W)}" height="${f(UNIT_H)}" fill="#3b3f44" stroke="#17191b" stroke-width="1.4"/>
          <g id="gen1aLamps${side}">${lamp("Top", 172)}${lamp("Bottom", 652)}
          </g>`;
}

export const ROLL_RIG_SVG = `
<g id="rig-gen1a" style="display:none">${gantrySvg("gen1a")}
        <g filter="url(#dropShadow)">${saddles()}${units({ face: "#3b3f44", edge: "#17191b", hood: 9, windowH: 700 })}
          <g id="gen1aWindows"></g>${lampBox("L")}${lampBox("R")}
        </g>
</g>
`;

export const LENS_RIG_SVG = `
<g id="rig-gen1t" style="display:none">${gantrySvg("gen1t")}
        <g filter="url(#dropShadow)">${saddles()}${units({ face: "#191a1c", edge: "#0b0c0d", hood: 24, windowH: 600 })}
          <g id="gen1tWindows"></g>
        </g>
</g>
`;
