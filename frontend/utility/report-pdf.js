import { money } from "./labor-cost.js";

const ink = "0.09 0.09 0.10";
const accent = "0.94 0.47 0.33";
const muted = "0.31 0.32 0.34";
const grey = "0.95 0.95 0.96";
const white = "1 1 1";
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const winAnsi = "€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ";
const encode = (value) => Array.from(String(value).normalize("NFC"), (character) => {
  const code = character.codePointAt(0);
  const special = winAnsi.indexOf(character);
  return (code >= 32 && code <= 126 || code >= 160 && code <= 255 ? code : special >= 0 && code > 255 ? special + 128 : 63)
    .toString(16).padStart(2, "0");
}).join("");

function format(value, type) {
  if (value == null || value === "") return "—";
  if (type === "money") return money(value);
  if (type === "percent") return percent.format(value);
  if (type === "date" || type === "datetime") {
    const [date, time] = value.split(" ");
    return [date.split("-").reverse().join("/"), time].filter(Boolean).join(" ");
  }
  return typeof value === "number" ? number.format(value) : String(value);
}

function layout(report, logo) {
  const landscape = report.sections.some(({ columns, profile }) => !profile && columns.length > 6);
  const W = landscape ? 841.89 : 595.28;
  const H = landscape ? 595.28 : 841.89;
  const margin = 36, bodyWidth = W - margin * 2, bottom = H - 54;
  const pages = [];
  const canvas = globalThis.document?.createElement("canvas");
  const measure = canvas?.getContext("2d");
  let page, y;

  const write = (value, x, top, size = 10, bold = false, color = ink) =>
    page.push(color + " rg BT /" + (bold ? "F2" : "F1") + " " + size + " Tf " + x + " " + (H - top - size) + " Td <" + encode(value) + "> Tj ET\n");
  const rect = (x, top, width, height, color) => page.push(color + " rg " + x + " " + (H - top - height) + " " + width + " " + height + " re f\n");

  function wrap(value, width, size, bold = false) {
    if (measure) measure.font = (bold ? "bold " : "") + size + "px Arial";
    const widthOf = (line) => measure ? measure.measureText(line).width : line.length * size * 0.65;
    return String(value).split(/\r?\n/).flatMap((line) => {
      const parts = [];
      let current = "";
      for (let word of line.split(/\s+/)) {
        if (current && widthOf(current + " " + word) > width) {
          parts.push(current);
          current = "";
        }
        while (word && widthOf(word) > width) {
          let limit = 1;
          while (limit < word.length && widthOf(word.slice(0, limit + 1)) <= width) limit++;
          parts.push(word.slice(0, limit));
          word = word.slice(limit);
        }
        if (word) current += (current ? " " : "") + word;
      }
      if (current || !parts.length) parts.push(current);
      return parts;
    });
  }

  function newPage() {
    page = [];
    pages.push(page);
    rect(margin, 30, bodyWidth, 3, accent);
    if (logo) {
      const scale = 29 / Math.max(logo.width, logo.height);
      page.push("q " + (logo.width * scale) + " 0 0 " + (logo.height * scale) + " " +
        margin + " " + (H - 69) + " cm /Logo Do Q\n");
    }
    const offset = logo ? 40 : 0;
    write("PlanIT", margin + offset, 43, 16, true);
    write(pages.length === 1 ? "Gestão de tarefas e cronogramas" : report.title, margin + offset + 63, 47, 9, false, muted);
    y = 81;
  }
  const ensure = (height) => { if (y + height > bottom) newPage(); };
  function paragraph(value, { size = 10, bold = false, color = ink, gap = 4 } = {}) {
    for (const line of wrap(value, bodyWidth - 4, size, bold)) {
      ensure(size + 4);
      write(line, margin, y, size, bold, color);
      y += size + 4;
    }
    y += gap;
  }
  function heading(value) {
    rect(margin, y + 3, 3, 12, accent);
    write(value, margin + 9, y, 13, true);
    y += 23;
  }

  function summary({ name, rows }) {
    ensure(80);
    heading(name);
    const columns = 3;
    const gap = 10, width = (bodyWidth - (columns - 1) * gap) / columns;
    for (let i = 0; i < rows.length; i += columns) {
      const group = rows.slice(i, i + columns);
      const labels = group.map((row) => wrap(row.label, width - 20, 9));
      const labelHeight = Math.max(...labels.map((lines) => lines.length)) * 11;
      const height = 32 + labelHeight;
      ensure(height);
      group.forEach((row, index) => {
        const x = margin + index * (width + gap);
        rect(x, y, width, height, grey);
        rect(x, y, width, 1.3, accent);
        labels[index].forEach((line, lineIndex) => write(line, x + 10, y + 8 + lineIndex * 11, 9, false, muted));
        write(format(row.value, row.valueTypes?.value), x + 10, y + 10 + labelHeight, 14, true);
      });
      y += height + 7;
    }
    y += 9;
  }

  function table(name, columns, rows) {
    const weight = columns.reduce((sum, col) => sum + col.width, 0);
    const widths = columns.map(({ width }) => width / weight * bodyWidth);
    const offsets = widths.map((_, i) => margin + widths.slice(0, i).reduce((a, b) => a + b, 0));
    const headerLines = columns.map((col, i) => wrap(col.title, widths[i] - 12, 8.5, true));
    const headHeight = Math.max(...headerLines.map((lines) => lines.length)) * 11 + 12;
    function tableHeader(continued = false) {
      heading(name + (continued ? " (continuação)" : ""));
      rect(margin, y, bodyWidth, headHeight, ink);
      headerLines.forEach((lines, i) => lines.forEach((line, j) => write(line, offsets[i] + 6, y + 5 + j * 11, 8.5, true, white)));
      y += headHeight;
    }

    ensure(23 + headHeight + 24);
    tableHeader();
    rows.forEach((row, rowIndex) => {
      const cells = columns.map(({ key, type }, i) => wrap(format(row[key], row.valueTypes?.[key] || type), widths[i] - 12, 8.5));
      const lines = Math.max(...cells.map((lines) => lines.length));
      for (let start = 0; start < lines;) {
        const entire = lines - start;
        if (y + entire * 11 + 10 > bottom &&
          (entire * 11 + 10 <= bottom - 81 - 23 - headHeight || bottom - y < 22)) {
          newPage();
          tableHeader(true);
        }
        const amount = Math.min(entire, Math.floor((bottom - y - 10) / 11));
        const height = amount * 11 + 10;
        rect(margin, y, bodyWidth, height, rowIndex % 2 === 0 ? grey : white);
        cells.forEach((cell, i) => cell.slice(start, start + amount).forEach((line, j) =>
          write(line, offsets[i] + 6, y + 4 + j * 11, 8.5)));
        start += amount;
        y += height;
      }
    });
    y += 16;
  }

  newPage();
  paragraph(report.title, { size: 24, bold: true, gap: 6 });
  if (report.subject) paragraph(report.subject, { size: 15, bold: true });
  for (const [label, value] of [["Empresa", report.company], ["Emitido por", report.issuer],
    ["Emissão", format(report.generatedAt, "datetime") + " · horário de Brasília"],
    ["Período", report.period], ["Finalidade", report.purpose], ["Filtros", report.filters.join("  |  ")]]) {
    if (value) paragraph(label + "  " + value, { color: muted });
  }
  y += 10;
  for (const block of report.sections) {
    if (block.summary) {
      summary(block);
    } else if (block.profile) {
      ensure(55);
      heading(block.name);
      const [row] = block.rows;
      for (const { key, title, type } of block.columns) {
        if (row[key] != null && row[key] !== "") paragraph(title + "  " + format(row[key], type));
      }
      y += 10;
    } else if (block.columns.length > 9) {
      const first = block.columns.find(({ key }) => key === "title") || block.columns[0];
      const rest = block.columns.filter((col) => col !== first);
      for (let i = 0; i < rest.length; i += 7) {
        table(block.name + " · " + (i / 7 + 1), [first, ...rest.slice(i, i + 7)], block.rows);
      }
    } else {
      table(block.name, block.columns, block.rows);
    }
  }
  for (const { title, type, entries } of report.charts) {
    const timeline = type === "timeline";
    const scale = timeline ? 1440 : entries.reduce((max, [, value]) => Math.max(max, value), 1);
    const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
    const left = bodyWidth * 0.42, barWidth = bodyWidth * 0.41;
    for (let i = 0; i < entries.length; i += 10) {
      const batch = entries.slice(i, i + 10);
      const lines = batch.map(([label]) => wrap(label, left - 10, 9));
      ensure(32 + lines.reduce((sum, row) => sum + 10 * row.length + 7, 0));
      heading(title + (i ? " (continuação)" : ""));
      batch.forEach(([, value, end], index) => {
        const start = timeline ? minutes(value) / scale : 0;
        const length = timeline ? (minutes(end) - minutes(value)) / scale : value / scale;
        ensure(10 * lines[index].length + 7);
        lines[index].forEach((line, j) => write(line, margin, y + j * 10, 9));
        rect(margin + left, y + 2, barWidth, 8, grey);
        rect(margin + left + start * barWidth, y + 2, length * barWidth, 8, accent);
        write(timeline ? value + "–" + end : number.format(value), margin + left + barWidth + 6, y, 9);
        y += lines[index].length * 10 + 7;
      });
      y += 13;
    }
  }
  if (report.notes.length) {
    ensure(52);
    heading("Notas de leitura");
    report.notes.forEach((note) => paragraph(note, { color: muted }));
  }
  pages.forEach((commands, index) => {
    page = commands;
    rect(margin, H - 43, bodyWidth, 0.6, accent);
    write("PlanIT · Gerado pelo sistema · " + format(report.generatedAt, "datetime"), margin, H - 34, 8, false, muted);
    write((index + 1) + " / " + pages.length, W - margin - 39, H - 34, 8, true);
  });
  return { pages, W, H };
}

export function reportPdf(report, logo) {
  const { pages, W, H } = layout(report, logo);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>", "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"
  ];
  const stream = (bytes, properties = "") => "<< /Length " + bytes.length + " " + properties + " >>\nstream\n" + bytes + "\nendstream";
  if (logo) {
    const hex = Array.from(logo.bytes, (byte) => byte.toString(16).padStart(2, "0")).join("") + ">";
    objects.push(stream(hex, "/Type /XObject /Subtype /Image /Width " + logo.width + " /Height " + logo.height +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode]"));
  }
  const kids = pages.map((commands) => {
    const ref = objects.length + 1;
    objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H +
      "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> " + (logo ? "/XObject << /Logo 5 0 R >>" : "") +
      " >> /Contents " + (ref + 1) + " 0 R >>", stream(commands.join("")));
    return ref + " 0 R";
  });
  objects[1] = "<< /Type /Pages /Count " + pages.length + " /Kids [" + kids.join(" ") + "] >>";
  const chunks = ["%PDF-1.4\n"];
  let size = chunks[0].length;
  const offsets = ["0000000000 65535 f \n"];
  objects.forEach((object, i) => {
    offsets.push(String(size).padStart(10, "0") + " 00000 n \n");
    const chunk = (i + 1) + " 0 obj\n" + object + "\nendobj\n";
    chunks.push(chunk);
    size += chunk.length;
  });
  return chunks.join("") + "xref\n0 " + offsets.length + "\n" + offsets.join("") +
    "trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\nstartxref\n" + size + "\n%%EOF\n";
}
