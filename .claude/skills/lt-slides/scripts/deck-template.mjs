// 使い方: node deck-template.mjs <出力先.pptx>（事前に同じフォルダで npm install --ignore-scripts pptxgenjs@3.12.0 jszip@3.10.2）
import { writeFile } from "node:fs/promises";
import JSZip from "jszip";
import pptxgen from "pptxgenjs";

const FONT = "Noto Sans JP";
const INK = "111827";
const SUB = "6B7280";
const LINE = "E5E7EB";
const BG = "F9FAFB";
const ACCENT = "B5401B";
const ACCENT_BG = "FBF1EC";

const out = process.argv[2];
if (!out) {
  console.error("出力先の .pptx を指定してください");
  process.exit(1);
}

const pptx = new pptxgen();
pptx.layout = "LAYOUT_16x9"; // 10 x 5.625 in

// "**x**" を太字にする。色を付けるのは takeaway と closing だけ
function runs(text, base = {}, strongColor = INK) {
  return text.split(/(\*\*.+?\*\*)/).filter((s, _, all) => s || all.length === 1).map((s) =>
    /^\*\*.+\*\*$/.test(s)
      ? { text: s.slice(2, -2), options: { ...base, bold: true, color: strongColor } }
      : { text: s, options: { ...base } }
  );
}

// breakLine を途中の run に付けると太字の直後で改行されるため、最後の run にだけ付ける
function line(r) {
  r[r.length - 1].options.breakLine = true;
  return r;
}

// bullet オプションは太字を混ぜた行で崩れるため、記号を文字で書く
function bullets(items, fontSize) {
  const rows = items.flatMap((item) => (Array.isArray(item) ? item.map((text) => [text, true]) : [[item, false]]));
  return rows.flatMap(([text, sub]) =>
    line(
      runs((sub ? "　– " : "• ") + text, {
        fontSize: sub ? fontSize - 3 : fontSize,
        color: sub ? SUB : INK,
        paraSpaceAfter: sub ? 4 : 10,
      })
    )
  );
}

function bar(s, x, y, w, h, color = ACCENT) {
  s.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color }, line: { color } });
}

let page = 0;
function slide(title, notes) {
  const s = pptx.addSlide();
  s.background = { color: BG };
  page++;
  if (title) {
    s.addText(title, { x: 0.6, y: 0.4, w: 8.8, h: 0.7, fontFace: FONT, fontSize: title.length > 22 ? 22 : 28, bold: true, color: INK });
    bar(s, 0.6, 1.12, 0.6, 0.06);
    s.addText(String(page), { x: 9.0, y: 5.22, w: 0.6, h: 0.3, fontFace: FONT, fontSize: 11, color: SUB, align: "right" });
  }
  if (notes) s.addNotes(notes);
  return s;
}

function cover(title, subtitle, info, notes) {
  const s = slide(null, notes);
  bar(s, 0.6, 1.55, 0.6, 0.06);
  s.addText(title, { x: 0.6, y: 1.7, w: 8.8, h: 1.0, fontFace: FONT, fontSize: 40, bold: true, color: INK });
  s.addText(subtitle, { x: 0.6, y: 2.7, w: 8.8, h: 0.6, fontFace: FONT, fontSize: 22, color: INK });
  if (info) note(s, info, 3.7);
}

// items の要素を ["文", "文"] と配列にすると、1 段下げた補足になる。折り返しを含めて 5 行までにする（超えると takeaway に重なる）
function body(s, items, { fontSize = 19, y = 1.4, h = 2.85 } = {}) {
  s.addText(bullets(items, fontSize), { x: 0.6, y, w: 8.8, h, fontFace: FONT, valign: "top" });
}

// 1 枚に 1 つだけ置く
function takeaway(s, text, { y = 4.35, h = 0.72, fontSize = 19 } = {}) {
  bar(s, 0.6, y, 8.8, h, ACCENT_BG);
  bar(s, 0.6, y, 0.08, h);
  s.addText(runs(text, { fontSize, color: INK }, ACCENT), { x: 0.85, y, w: 8.45, h, fontFace: FONT, valign: "middle" });
}

// rows の 1 行目が見出しで、見出しを含めて 5 行まで。colW の合計は 8.8 にする
function table(s, rows, colW, { y = 1.45, fontSize = 18 } = {}) {
  const data = rows.map((row, i) =>
    row.map((c) => ({
      text: runs(String(c)),
      options: i === 0 ? { bold: true, fill: { color: "F3F4F6" }, color: SUB } : { fill: { color: "FFFFFF" } },
    }))
  );
  s.addTable(data, { x: 0.6, y, colW, fontFace: FONT, fontSize, color: INK, border: { type: "solid", color: LINE, pt: 1 }, margin: 0.1, valign: "middle" });
}

function note(s, text, y) {
  s.addText(text, { x: 0.6, y, w: 8.8, h: 0.4, fontFace: FONT, fontSize: 14, color: SUB });
}

// subs は 2 行まで
function closing(main, subs, notes, info) {
  const s = slide(null, notes);
  bar(s, 0.6, 1.6, 0.08, 1.6);
  const rows = [
    runs(`**${main.replaceAll("**", "")}**`, { fontSize: 28 }, ACCENT),
    ...subs.map((t) => runs(t, { fontSize: 22, color: INK })),
  ];
  s.addText(rows.flatMap((r, i) => (i < rows.length - 1 ? line(r) : r)), { x: 0.9, y: 1.6, w: 8.5, h: 1.6, fontFace: FONT, valign: "middle" });
  if (info) note(s, info, 3.9);
}

// ここから下を書き換える

cover("発表のタイトル", "何をして、何が分かったか", "社内 LT（5分）／ 発表者");

{
  const s = slide("聴衆の困りごとを見出しにする", "発表者ノート: 話せば済むことはここに書く");
  body(s, ["困っている場面を **具体的に** 書く", "今のやり方で足りないこと", ["補足は 1 段下げる"]]);
  takeaway(s, "この 1 枚で伝えることは **1 つだけ**");
}

{
  const s = slide("比べるときは表にする");
  table(s, [["案", "内容", "結果"], ["A", "今のやり方", "足りない"], ["B", "試したやり方", "**足りた**"]], [0.8, 6.0, 2.0]);
  takeaway(s, "表から読み取ってほしいことを **言葉でも書く**");
}

closing("覚えていてほしいこと 1 つ", ["なぜそう言えるか", "次に試せること"], "発表者ノート");

// ここから下は変えない

// pptxgenjs は太字を混ぜた段落で a:pPr を run ごとに書き、PPTX の規格から外れるため、段落の先頭の 1 つだけ残す
const zip = await JSZip.loadAsync(await pptx.write({ outputType: "nodebuffer" }));
for (const file of zip.file(/^ppt\/slides\/slide\d+\.xml$/)) {
  const xml = (await file.async("string")).replace(/<a:p>.*?<\/a:p>/gs, (p) => {
    let first = true;
    return p.replace(/<a:pPr\b[^>]*?(?:\/>|>.*?<\/a:pPr>)/gs, (m) => (first ? ((first = false), m) : ""));
  });
  zip.file(file.name, xml);
}
await writeFile(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
console.log(`${page} 枚を書き出しました: ${out}`);
