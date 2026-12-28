const { Plugin, Notice } = require("obsidian");

function prefix(line) {
  const lead = line.match(/^[ \t]*(?:>[ \t]*)*/)[0];
  const list = line.slice(lead.length).match(/^(?:[-*+]|\d+[.)])[ \t]+/)?.[0] || "";
  return { head: lead + list, indent: lead + list.replace(/[^\t]/g, " ") };
}

function display(src, from, end, body) {
  const left = src.slice(src.lastIndexOf("\n", from - 1) + 1, from);
  const { head, indent } = prefix(left);
  const lines = body.split("\n");
  const content = lines.map((line, i) => {
    if (i && line.startsWith(indent)) return line.slice(indent.length);
    if (i && indent.includes(">")) {
      const quote = line.match(/^[ \t]*(?:>[ \t]*)*/)[0];
      if (quote.replace(/\s/g, "") === indent.replace(/\s/g, "")) return line.slice(quote.length);
    }
    return line;
  });
  while (content.length && !content.at(-1).trim()) content.pop();
  const start = content.findIndex(line => line.trim());
  if (start < 0) return;
  const inner = content.slice(start);
  if (start === 0) inner[0] = inner[0].trimStart();
  inner[inner.length - 1] = inner.at(-1).trimEnd();
  const br = "\n" + indent;
  const before = left === head ? "" : br;
  const nextLine = src.indexOf("\n", end);
  const after = src.slice(end, nextLine < 0 ? src.length : nextLine).trim() ? br : "";
  return before + ["$$", ...inner, "$$"].join(br) + after;
}

// Scan context as well as the insertion, but only edit pairs wholly inside it.
function findChanges(src, lo = 0, hi = src.length) {
  const changes = [];
  const tokens = /^[ \t]*(?:>[ \t]*)*(?:(?:[-*+]|\d+[.)])[ \t]+)?(```+|~~~+)[^\n]*|`+|\\[\\$`()[\]]|\${1,2}|\n[ \t>]*\n/gm;
  let fence, math, pending, m;
  if (/^---[ \t]*\n/.test(src)) {
    const yaml = /^---[ \t]*\n[\s\S]*?^(?:---|\.\.\.)[ \t]*$/m.exec(src);
    if (!yaml) return changes;
    tokens.lastIndex = yaml[0].length;
  }
  while ((m = tokens.exec(src)) && m.index < hi) {
    const t = m[0], at = m.index, end = tokens.lastIndex;
    if (m[1]) {
      if (!fence) fence = m[1];
      else if (m[1].startsWith(fence) && !t.slice(t.indexOf(m[1]) + m[1].length).trim()) fence = null;
      pending = math = null;
      continue;
    }
    if (fence) continue;
    if (t.startsWith("\n")) {
      if (math === "$") math = null;
      if (pending?.token === "\\(") pending = null;
      tokens.lastIndex--;
      continue;
    }
    if (math) {
      if (math === t && (t === "$$" || !/\s/.test(src[at - 1]))) math = null;
      continue;
    }
    if (t[0] === "`") {
      const close = new RegExp("(?<!`)" + t + "(?!`)", "g");
      close.lastIndex = end;
      if (close.exec(src)) tokens.lastIndex = close.lastIndex;
      pending = null;
      continue;
    }
    if (t[0] === "$") {
      if (t === "$$" || (/\S/.test(src[end] || "") && /^[^\n]*\$/.test(src.slice(end)))) math = t;
      pending = null;
      continue;
    }
    if (t === "\\(" || t === "\\[") {
      pending = { token: t, from: at };
      continue;
    }
    if (!pending || (t !== "\\)" && t !== "\\]")) continue;
    const { token, from } = pending;
    pending = null;
    const block = token === "\\[";
    if (from < lo || end > hi || block !== (t === "\\]")) continue;
    const body = src.slice(from + 2, at);
    if (!body.trim()) continue;
    let text = block ? display(src, from, end, body) : "$" + body.trim() + "$";
    const prev = changes.at(-1);
    if (text && block && prev?.block && prev.to === from) text = text.slice(text.indexOf("$$"));
    if (text) changes.push({ from, to: end, text, block });
  }
  return changes;
}

module.exports = class TexFix extends Plugin {
  onload() {
    this.registerEvent(this.app.workspace.on("editor-paste", (evt, editor, info) => {
      if (evt.defaultPrevented || !evt.cancelable || info?.file?.extension !== "md") return;
      const data = evt.clipboardData;
      if (!data || data.files.length || editor.listSelections().length !== 1) return;
      const raw = data.getData("text/plain").replace(/\r\n?/g, "\n");
      if (!/\\[([]/.test(raw)) return;
      const src = editor.getValue();
      const a = editor.posToOffset(editor.getCursor("from"));
      const b = editor.posToOffset(editor.getCursor("to"));
      const draft = src.slice(0, a) + raw + src.slice(b);
      const changes = findChanges(draft, a, a + raw.length);
      if (!changes.length) return;
      let result = "", pos = a;
      for (const c of changes) {
        result += draft.slice(pos, c.from) + c.text;
        pos = c.to;
      }
      result += draft.slice(pos, a + raw.length);
      evt.preventDefault();
      editor.replaceSelection(result, "paste");
    }));
    this.addCommand({
      id: "convert", name: "转换当前笔记的公式定界符",
      editorCallback(editor, view) {
        if (view.file?.extension !== "md") return;
        const changes = findChanges(editor.getValue());
        if (changes.length) editor.transaction({ changes: changes.map(c => ({
          from: editor.offsetToPos(c.from), to: editor.offsetToPos(c.to), text: c.text
        })) });
        const blocks = changes.filter(c => c.block).length;
        new Notice("TeX Fix · 行内 " + (changes.length - blocks) + " 处，独立 " + blocks + " 处");
      }
    });
  }
};
