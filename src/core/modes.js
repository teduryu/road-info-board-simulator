/**
 * 全機種で共有する表示シナリオ（警報・補助・待機）定義
 * 文面、label、status はトンネル用の表示板（横型TIB・縦型SIB）のもの。ほかの機種は同じ mode.id をキーに
 * src/boards/*.js で文面を持ち、板に出る内容に合わせたボタンの言葉を meta.modeLabels に書く。
 * tunnelOnly のシナリオは、トンネル用の表示板だけに出す
 */

export const MODES = [
  { id: "jiko",    group: "alarm", label: "事故発生",       frames: ["事故発生"],             color: "red",   status: "警報表示：トンネル内 事故発生" },
  { id: "kasai",   group: "alarm", label: "火災発生",       frames: ["火災発生"],             color: "red",   status: "警報表示：トンネル内 火災発生" },
  { id: "shinnyu", group: "alarm", label: "進入禁止",       frames: ["進入禁止"],             color: "red",   status: "警報表示：トンネル内 進入禁止" },
  { id: "alt",     group: "alarm", label: "事故⇔進入 交互", frames: ["事故発生", "進入禁止"], color: "red",   status: "警報表示：事故発生 ⇔ 進入禁止（交互）" },
  { id: "sagyo",   group: "aux",   label: "作業中", frames: [" 作業中"],              color: "amber", status: "補助表示：トンネル内 作業中" },
  { id: "kata",    group: "aux",   label: "片側通行",       frames: ["片側通行"],             color: "amber", status: "補助表示：トンネル内 片側通行" },
  { id: "koji",    group: "aux",   label: "工事中",         frames: [" 工事中"],              color: "amber", status: "補助表示：トンネル内 工事中" },
  { id: "kosho",   group: "aux",   label: "故障車有",       frames: ["故障車有"],             color: "amber", status: "補助表示：トンネル内 故障車有" },
  { id: "toketsu", group: "aux",   label: "凍結注意",       frames: ["凍結注意"],             color: "amber", status: "補助表示：トンネル内 凍結注意" },
  { id: "teiden",  group: "aux",   label: "停電中",         frames: [" 停電中"],              color: "amber", status: "補助表示：トンネル内 停電中" },
  { id: "soko", group: "aux", label: "走行注意", frames: ["走行注意"], color: "amber", status: "補助表示：トンネル内 走行注意", tunnelOnly: true },
  { id: "shasen", group: "aux", label: "車線規制", frames: ["車線規制"], color: "amber", status: "補助表示：トンネル内 車線規制", tunnelOnly: true },
  { id: "kogo", group: "aux", label: "交互通行", frames: ["交互通行"], color: "amber", status: "補助表示：トンネル内 交互通行", tunnelOnly: true },
  { id: "rakka", group: "aux", label: "落下物有", frames: ["落下物有"], color: "amber", status: "補助表示：トンネル内 落下物有", tunnelOnly: true },
  { id: "off",     group: "off",   label: "消滅（待機）",   frames: ["    "],                 color: "off",   status: "待機状態：消滅" },
];
