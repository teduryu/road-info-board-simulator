/**
 * 2つのHTMLに、読み込むファイルの一覧を、中身から決めた目印（?v=…）つきで書き込む
 *
 *   node scripts/stamp.mjs          書き込む（src/ か styles/ を変えたら、コミットの前に）
 *   node scripts/stamp.mjs --check  書き込み済みかだけを確かめる（自動テスト用）
 *
 * 目印が変わったファイルは必ず新しいものが届くので、更新直後に新旧のファイルが混ざらない。
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
/** 版の番号がフォルダ名に入っているので、目印は付けない */
const THREE_DIR = "vendor/three@0.170.0";

const PAGES = [
  { html: "index.html", css: "styles/main.css", entry: "src/main.js" },
  {
    html: "3d/index.html",
    css: "styles/3d.css",
    entry: "src/3d/main.js",
    vendor: { three: `${THREE_DIR}/build/three.module.min.js`, "three/addons/": `${THREE_DIR}/examples/jsm/` },
    onerror: "showFallback('3Dの部品を読み込めませんでした。通信の状態を確かめて、読み込み直してください。')",
  },
];

const read = (path) => readFileSync(join(ROOT, path), "utf8");
const stamped = (path) => `${path}?v=${createHash("sha256").update(read(path)).digest("hex").slice(0, 8)}`;

/** エントリから import でつながる src/ のファイルをすべて集める */
export function collectModules(entry) {
  const found = new Set();
  const visit = (path) => {
    if (found.has(path)) return;
    found.add(path);
    for (const [, spec] of read(path).matchAll(/(?:^|\n)\s*(?:import|export)\b[^;"']*["'](\.[^"']+)["']/g)) {
      visit(posix.normalize(posix.join(posix.dirname(path), spec)));
    }
  };
  visit(entry);
  return [...found].sort();
}

export function renderPage({ html, css, entry, vendor = {}, onerror }) {
  const up = "../".repeat(html.split("/").length - 1) || "./";
  const imports = Object.fromEntries([
    ...Object.entries(vendor).map(([name, path]) => [name, up + path]),
    ...collectModules(entry).map((path) => [up + path, up + stamped(path)]),
  ]);
  const head = [
    `<link rel="stylesheet" href="${up}${stamped(css)}">`,
    '<script type="importmap">',
    JSON.stringify({ imports }, null, 1),
    "</script>",
  ].join("\n");
  const script = `<script type="module" src="${up}${stamped(entry)}"${onerror ? ` onerror="${onerror}"` : ""}></script>`;
  return read(html)
    .replace(/(<!-- stamp:begin[^\n]*\n)[\s\S]*?(<!-- stamp:end -->)/, (_, open, close) => `${open}${head}\n${close}`)
    .replace(/(<!-- stamp:entry -->)(?:\n<script type="module"[^\n]*<\/script>)?/, (_, mark) => `${mark}\n${script}`);
}

/** @returns {string[]} 書き込みが古いHTML */
export function findStalePages() {
  return PAGES.filter((page) => renderPage(page) !== read(page.html)).map((page) => page.html);
}

/** どのページからも読み込まれない src/ のファイル */
export function findUnusedModules() {
  const used = new Set(PAGES.flatMap((page) => collectModules(page.entry)));
  return readdirSync(join(ROOT, "src"), { recursive: true })
    .map((path) => posix.join("src", path.replaceAll("\\", "/")))
    .filter((path) => path.endsWith(".js") && !used.has(path));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    const stale = findStalePages();
    if (stale.length) {
      console.error(`目印が古いページがあります: ${stale.join(", ")}\nnode scripts/stamp.mjs を実行してください。`);
      process.exit(1);
    }
  } else {
    PAGES.forEach((page) => writeFileSync(join(ROOT, page.html), renderPage(page)));
  }
}
