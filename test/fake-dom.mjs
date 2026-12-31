/**
 * 板の描画コードを Node だけで動かすための、最小限の DOM
 */
class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = {};
    this.childNodes = [];
    this.style = {};
    this.dataset = new Proxy(this.attrs, {
      get: (attrs, key) => attrs[`data-${key}`],
      set: (attrs, key, value) => { attrs[`data-${key}`] = String(value); return true; },
      deleteProperty: (attrs, key) => delete attrs[`data-${key}`],
    });
    this.parentNode = null;
    this.textContent = "";
  }
  get id() { return this.attrs.id; }
  set id(v) { this.attrs.id = v; }
  get children() { return this.childNodes; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  append(...nodes) { nodes.forEach((n) => this.appendChild(n)); }
  appendChild(node) {
    if (node.tagName === "#fragment") {
      node.childNodes.splice(0).forEach((n) => this.appendChild(n));
      return node;
    }
    node.remove?.();
    node.parentNode = this;
    this.childNodes.push(node);
    return node;
  }
  get firstChild() { return this.childNodes[0] ?? null; }
  insertBefore(node, ref) {
    this.appendChild(node);
    if (ref) {
      this.childNodes.pop();
      this.childNodes.splice(this.childNodes.indexOf(ref), 0, node);
    }
    return node;
  }
  remove() {
    const list = this.parentNode?.childNodes;
    if (list) list.splice(list.indexOf(this), 1);
    this.parentNode = null;
  }
  replaceChildren(...nodes) {
    this.childNodes.forEach((n) => { n.parentNode = null; });
    this.childNodes = [];
    this.append(...nodes);
  }
  cloneNode(deep) {
    const copy = new FakeNode(this.tagName);
    Object.assign(copy.attrs, this.attrs);
    copy.textContent = this.textContent;
    if (deep) this.childNodes.forEach((n) => copy.appendChild(n.cloneNode(true)));
    return copy;
  }
  *walk() {
    yield this;
    for (const n of this.childNodes) yield* n.walk();
  }
  matches(selectors) { return selectors.split(",").some((s) => matches(this, s.trim())); }
  closest(selector) {
    for (let n = this; n; n = n.parentNode) if (n.tagName !== "#document" && matches(n, selector)) return n;
    return null;
  }
  contains(node) {
    for (let n = node; n; n = n.parentNode) if (n === this) return true;
    return false;
  }
  querySelectorAll(selectors) {
    return selectors.split(",").map((s) => s.trim()).filter(Boolean).flatMap((s) => {
      const parts = s.split(/\s+/);
      return [...this.walk()].filter((n) => n !== this && matches(n, parts.at(-1)) && ancestorsMatch(n, parts.slice(0, -1)));
    });
  }
  querySelector(selectors) { return this.querySelectorAll(selectors)[0] ?? null; }
}

function matches(node, simple) {
  if (simple === "*") return true;
  const m = simple.match(/^([\w-]+)?((?:[#.][\w-]+|\[[\w-]+\])*)$/);
  if (!m) throw new Error(`テスト用の DOM が知らないセレクターです: ${simple}`);
  if (m[1] && node.tagName !== m[1]) return false;
  return [...m[2].matchAll(/([#.[])([\w-]+)/g)].every(([, kind, name]) => {
    if (kind === "#") return node.attrs.id === name;
    if (kind === "[") return name in node.attrs;
    return (node.attrs.class ?? "").split(/\s+/).includes(name);
  });
}

function ancestorsMatch(node, parts) {
  let n = node.parentNode;
  for (const part of [...parts].reverse()) {
    while (n && !matches(n, part)) n = n.parentNode;
    if (!n) return false;
    n = n.parentNode;
  }
  return true;
}

/** 開始タグ・終了タグ・文字だけの、素直なSVGを読む */
export function parseSvg(markup) {
  const root = new FakeNode("svg");
  let current = root;
  const clean = markup.replace(/<!--[\s\S]*?-->/g, "");
  for (const [, close, tag, attrs, self, text] of clean.matchAll(/<(\/)?([\w-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/)?>|([^<]+)/g)) {
    if (text !== undefined) {
      if (text.trim()) current.textContent += text.trim();
      continue;
    }
    if (close) {
      if (current.tagName !== tag) throw new Error(`閉じタグが合いません: <${current.tagName}> と </${tag}>`);
      current = current.parentNode;
      continue;
    }
    const node = new FakeNode(tag);
    for (const [, k, v] of attrs.matchAll(/([\w:-]+)="([^"]*)"/g)) node.attrs[k] = v;
    current.appendChild(node);
    if (!self) current = node;
  }
  if (current !== root) throw new Error(`<${current.tagName}> が閉じられていません`);
  return root;
}

function fakeContext2d() {
  const noop = () => {};
  const target = { getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
  return new Proxy(target, {
    get: (own, key) => own[key] ?? (/^create/.test(String(key)) ? () => ({ addColorStop: noop }) : noop),
    set: (own, key, value) => { own[key] = value; return true; },
  });
}

/** document を用意し、描画先の一番上の要素を返す */
export function installFakeDom() {
  const root = new FakeNode("#document");
  const create = (tag) => {
    const node = new FakeNode(tag);
    if (tag === "canvas") {
      node.getContext = () => fakeContext2d();
      node.toDataURL = () => "data:image/png;base64,";
    }
    return node;
  };
  globalThis.document = {
    createElementNS: (_, tag) => create(tag),
    createElement: create,
    createDocumentFragment: () => create("#fragment"),
    getElementById: (id) => [...root.walk()].find((n) => n.attrs.id === id) ?? null,
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
  };
  return root;
}
