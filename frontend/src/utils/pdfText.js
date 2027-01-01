import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl; // served from this site, not a CDN

// Rebuilds lines from the positions of the text. A wide gap inside a line becomes a tab,
// so "Company ...... Jan 2024" stays two fields.
export const toLines = (items) => {
  const rows = [];
  for (const item of items) {
    if (!item.str?.trim()) continue;
    const [, , , , x, y] = item.transform;
    const size = item.height || 10;
    let row = rows.find((r) => Math.abs(r.y - y) < size * 0.5);
    if (!row) rows.push((row = { y, parts: [] }));
    row.parts.push({ x, end: x + item.width, size, str: item.str });
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map(({ parts }) =>
      parts
        .sort((a, b) => a.x - b.x)
        .reduce((line, part, i) => {
          if (!i) return part.str;
          const gap = part.x - parts[i - 1].end;
          const join = gap > part.size * 2 ? "\t" : gap > part.size * 0.15 ? " " : "";
          return line + join + part.str;
        }, ""),
    )
    .join("\n");
};

export default async function pdfText(file) {
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      pages.push(toLines((await (await pdf.getPage(n)).getTextContent()).items));
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}
