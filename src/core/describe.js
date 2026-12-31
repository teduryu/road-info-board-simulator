/**
 * 読み上げ用に、板に出ている内容を言葉にするための部品
 */

/** 表示文の行を1つの文にする */
export function describeText(lines) {
  const shown = lines.map((t) => t.replace(/[ 　]+/g, " ").trim()).filter(Boolean);
  return shown.length ? `表示文は「${shown.join("／")}」。` : "表示文は消えています。";
}

/** 灯の状態を1つの文にする */
export function describeLamp(name, isLit, blinkMode, blinking = "点滅しています") {
  if (!isLit) return `${name}は消えています。`;
  return `${name}が${blinkMode === "solid" ? "点いています" : blinking}。`;
}
