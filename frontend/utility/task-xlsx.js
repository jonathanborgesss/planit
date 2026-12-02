import { zipSync, strToU8 } from "../assets/vendor/fflate/fflate.js";

// SpreadsheetML and DrawingML parts for the two-sheet task report.
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const drawing = "http://schemas.openxmlformats.org/drawingml/2006";
const spreadsheetType = "application/vnd.openxmlformats-officedocument.spreadsheetml";
const secondSheet = "Indicadores e gráficos";
const colors = { ink: "18181B", dark: "202024", muted: "4E5157", light: "FFFFFF", stripe: "F5F5F6", line: "E4E4E7", accent: "F07953" };
const escape = (value) => String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
  .replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
const excelText = (value) => escape(String(value).replace(/_x[0-9a-f]{4}_/gi, (match) => "_x005F_" + match.slice(1)));
const relationships = (entries) => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([type, target], index) =>
  `<Relationship Id="rId${index + 1}" Type="${office}/${type}" Target="${target}"/>`).join("")}</Relationships>`;
const column = (index) => index < 26 ? String.fromCharCode(65 + index) : column(Math.floor(index / 26) - 1) + column(index % 26);
const rowXml = (number, cells, height) => `<row r="${number}"${height ? ` ht="${height}" customHeight="1"` : ""}>${cells.join("")}</row>`;
const cell = (address, value, style) => {
  if (value == null || value === "") return `<c r="${address}" s="${style}"/>`;
  if (typeof value === "number") return `<c r="${address}" s="${style}"><v>${value}</v></c>`;
  return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${excelText(value)}</t></is></c>`;
};
const worksheet = (parts) => `<worksheet xmlns="${main}" xmlns:r="${office}">${parts.join("")}</worksheet>`;
const colXml = (width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;

function styles() {
  const fonts = ['<font><sz val="11"/><color rgb="FF25282D"/><name val="Calibri"/></font>'];
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  const formats = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  const add = ({ size = 11, ink = colors.ink, background, bold = false, border = false, number = 0, align = "left" } = {}) => {
    const fontId = fonts.length;
    fonts.push(`<font><sz val="${size}"/><color rgb="FF${ink}"/><name val="Calibri"/>${bold ? "<b/>" : ""}</font>`);
    const fillId = background ? fills.length : 0;
    if (background) fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="FF${background}"/><bgColor indexed="64"/></patternFill></fill>`);
    formats.push(`<xf numFmtId="${number}" fontId="${fontId}" fillId="${fillId}" borderId="${Number(border)}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center" wrapText="1"/></xf>`);
    return formats.length - 1;
  };
  const title = add({ size: 22, ink: colors.light, background: colors.dark, bold: true });
  const subtitle = add({ ink: colors.muted });
  const header = add({ ink: colors.light, background: colors.dark, bold: true, border: true });
  const label = add({ ink: colors.muted, background: colors.stripe, bold: true, align: "center" });
  const metric = add({ size: 24, background: colors.stripe, bold: true, align: "center" });
  const percent = add({ size: 24, background: colors.stripe, bold: true, align: "center", number: 9 });
  const alternating = [colors.light, colors.stripe].map((background) => ({
    plain: add({ background, border: true }),
    date: add({ background, border: true, number: 164, align: "center" }),
    time: add({ background, border: true, number: 165, align: "center" }),
    datetime: add({ background, border: true, number: 166, align: "center" }),
    money: add({ background, border: true, number: 167, align: "right" }),
    hours: add({ background, border: true, number: 168, align: "right" }),
    percent: add({ background, border: true, number: 10, align: "right" })
  }));
  const semantics = new Map();
  const status = (style, fallback) => {
    if (!style) return fallback;
    if (!semantics.has(style.background)) semantics.set(style.background, add({ background: style.background, ink: style.foreground, bold: true, border: true }));
    return semantics.get(style.background);
  };
  const part = () => `<styleSheet xmlns="${main}">
    <numFmts count="5"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="hh:mm"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy hh:mm"/><numFmt numFmtId="167" formatCode="[$R$-pt-BR] #,##0.00"/><numFmt numFmtId="168" formatCode="0.00"/></numFmts>
    <fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills>
    <borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF${colors.line}"/></bottom><diagonal/></border></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="${formats.length}">${formats.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
    <dxfs count="1"><dxf><font><color rgb="FF873B34"/></font><fill><patternFill><bgColor rgb="FFFBE9E6"/></patternFill></fill></dxf></dxfs>
  </styleSheet>`;
  return { title, subtitle, header, label, metric, percent, alternating, status, part };
}

function excelValue(value, type) {
  if (typeof value !== "string" || !value || !type) return value;
  const timeFraction = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return (hours * 60 + minutes) / 1440;
  };
  if (type === "time") return timeFraction(value);
  const [date, time] = value.split(" ");
  const day = Date.parse(date + "T00:00:00Z") / 86400000 + 25569;
  return Number.isFinite(day) ? day + (time ? timeFraction(time) : 0) : "";
}

function reportSheet(report, style) {
  const last = column(report.columns.length - 1);
  const rows = [
    rowXml(1, [cell("A1", "Relatório de tarefas", style.title)], 38),
    rowXml(2, [cell("A2", "Gerado em", style.subtitle), cell("B2", excelValue(report.generatedAt, "datetime"), style.alternating[0].datetime)], 22),
    rowXml(4, report.columns.map(({ title }, index) => cell(`${column(index)}4`, title, style.header)), 30)
  ];
  report.rows.forEach((row, index) => {
    const number = index + 5;
    const alternating = style.alternating[index % 2];
    let lines = 1;
    const cells = report.columns.map(({ key, type, width }, group) => {
      const value = row[key];
      if (!type && value) lines = Math.max(lines, String(value).split(/\r?\n/).reduce((count, line) => count + Math.max(1, Math.ceil(line.length / (width - 4))), 0));
      const format = key === "status" ? style.status(row.statusStyle, alternating.plain) : (alternating[type] || alternating.plain);
      return cell(column(group) + number, excelValue(value, type), format);
    });
    rows.push(rowXml(number, cells, Math.min(150, 12 + 15 * lines)));
  });
  return worksheet([
    '<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A5" sqref="A5"/></sheetView></sheetViews>',
    `<cols>${report.columns.map(({ width }, index) => colXml(width, index)).join("")}</cols>`,
    `<sheetData>${rows.join("")}</sheetData><autoFilter ref="A4:${last}${report.rows.length + 4}"/>`,
    `<mergeCells count="2"><mergeCell ref="A1:${last}1"/><mergeCell ref="B2:C2"/></mergeCells>`
  ]);
}

function chartXml({ title, entries, type, dataRow, sheet = secondSheet }) {
  const chartReference = "'" + sheet.replaceAll("'", "''") + "'!";
  const integerValues = entries.every(([, value]) => Number.isInteger(value));
  const chartNumber = integerValues ? "0" : "0.00";
  const reference = (col) => `${chartReference}$${col}$${dataRow}:$${col}$${dataRow + entries.length - 1}`;
  const cache = (index) => entries.map((entry, point) => `<c:pt idx="${point}"><c:v>${escape(entry[index])}</c:v></c:pt>`).join("");
  const series = `<c:ser><c:idx val="0"/><c:order val="0"/>
    <c:spPr>${type === "line" ? `<a:ln w="28575"><a:solidFill><a:srgbClr val="${colors.accent}"/></a:solidFill></a:ln>` : `<a:solidFill><a:srgbClr val="${colors.accent}"/></a:solidFill>`}</c:spPr>
    ${type === "line" ? '<c:marker><c:symbol val="circle"/><c:size val="5"/></c:marker>' : ""}
    <c:cat><c:strRef><c:f>${escape(reference("A"))}</c:f><c:strCache><c:ptCount val="${entries.length}"/>${cache(0)}</c:strCache></c:strRef></c:cat>
    <c:val><c:numRef><c:f>${escape(reference("B"))}</c:f><c:numCache><c:formatCode>${chartNumber}</c:formatCode><c:ptCount val="${entries.length}"/>${cache(1)}</c:numCache></c:numRef></c:val>
  </c:ser>`;
  const axes = '<c:axId val="100"/><c:axId val="200"/>';
  const axisText = `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000"><a:solidFill><a:srgbClr val="${colors.muted}"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="pt-BR"/></a:p></c:txPr>`;
  const axisLine = `<c:spPr><a:ln><a:solidFill><a:srgbClr val="${colors.line}"/></a:solidFill></a:ln></c:spPr>`;
  const plot = type === "line" ? `<c:lineChart><c:grouping val="standard"/>${series}${axes}</c:lineChart>` :
    `<c:barChart><c:barDir val="${type === "bar" ? "bar" : "col"}"/><c:grouping val="clustered"/>${series}<c:gapWidth val="60"/>${axes}</c:barChart>`;
  return `<c:chartSpace xmlns:c="${drawing}/chart" xmlns:a="${drawing}/main">
    <c:lang val="pt-BR"/><c:chart>
      <c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="pt-BR" sz="1400" b="1"/><a:t>${escape(title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
      <c:plotArea><c:layout/>${plot}
        <c:catAx><c:axId val="100"/><c:scaling><c:orientation val="${type === "bar" ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${type === "bar" ? "l" : "b"}"/><c:tickLblPos val="nextTo"/>${axisLine}${axisText}<c:crossAx val="200"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx>
        <c:valAx><c:axId val="200"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="${type === "bar" ? "b" : "l"}"/><c:majorGridlines>${axisLine}</c:majorGridlines><c:numFmt formatCode="${chartNumber}" sourceLinked="0"/><c:tickLblPos val="nextTo"/>${axisLine}${axisText}<c:crossAx val="100"/><c:crosses val="${type === "bar" ? "max" : "autoZero"}"/><c:crossBetween val="between"/>${integerValues && entries.every(([, value]) => value < 5) ? '<c:majorUnit val="1"/>' : ""}</c:valAx>
      </c:plotArea><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/>
    </c:chart>
  </c:chartSpace>`;
}

function indicatorsSheet(report, style, parts, sheetNumber = 2, sheet = secondSheet) {
  const rows = [
    rowXml(1, [cell("A1", report.chartOnly ? "PlanIT  |  Gráficos" : secondSheet, style.title)], 38),
    rowXml(2, [cell("A2", report.chartOnly ? "Dados selecionados para este relatório." : "Indicadores das tarefas incluídas neste relatório", style.subtitle)], 22),
    ...(report.chartOnly ? [] : [
    rowXml(4, report.metrics.map(([label], index) => cell(column(index) + "4", label, style.label)), 25),
    rowXml(5, report.metrics.map(([, value, type], index) => cell(column(index) + "5", value, type === "percent" ? style.percent : style.metric)), 38),
    rowXml(7, [cell("A7", "Atrasadas: tarefas abertas após o término previsto ou com data anterior à geração do relatório.", style.subtitle)], 24)
    ])
  ];
  const chartHeight = 17;
  let nextRow = 11 + chartHeight * Math.ceil(report.charts.length / 2);
  const anchors = report.charts.map((source, index) => {
    const { title, type } = source;
    const entries = type === "bar" && source.entries.length > 12 ? [
      ...source.entries.slice(0, 11),
      ["Demais responsáveis", source.entries.slice(11).reduce((total, [, count]) => total + count, 0)]
    ] : source.entries;
    rows.push(rowXml(nextRow, [cell(`A${nextRow}`, title, style.header), cell(`B${nextRow}`, "Tarefas", style.header)], 23));
    const dataRow = ++nextRow;
    for (const [label, count] of entries) {
      rows.push(rowXml(nextRow, [cell(`A${nextRow}`, label, style.alternating[0].plain), cell(`B${nextRow}`, count, style.alternating[0].plain)], 21));
      nextRow++;
    }
    nextRow++;
    parts[`xl/charts/chart${index + 1}.xml`] = chartXml({ title, type, entries, dataRow, sheet });
    const start = 9 + Math.floor(index / 2) * chartHeight;
    const left = (index % 2) * 3;
    const end = start + chartHeight - 1;
    return `<xdr:twoCellAnchor>
      <xdr:from><xdr:col>${left}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${start}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
      <xdr:to><xdr:col>${left + 2}</xdr:col><xdr:colOff>1250000</xdr:colOff><xdr:row>${end}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
      <xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${index + 1}" name="${escape(title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
        <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
        <a:graphic><a:graphicData uri="${drawing}/chart"><c:chart xmlns:c="${drawing}/chart" r:id="rId${index + 1}"/></a:graphicData></a:graphic>
      </xdr:graphicFrame><xdr:clientData/>
    </xdr:twoCellAnchor>`;
  });
  if (anchors.length) {
    parts["xl/worksheets/_rels/sheet" + sheetNumber + ".xml.rels"] = relationships([["drawing", "../drawings/drawing1.xml"]]);
    parts["xl/drawings/drawing1.xml"] = `<xdr:wsDr xmlns:xdr="${drawing}/spreadsheetDrawing" xmlns:a="${drawing}/main" xmlns:r="${office}">${anchors.join("")}</xdr:wsDr>`;
    parts["xl/drawings/_rels/drawing1.xml.rels"] = relationships(anchors.map((_, index) => ["chart", `../charts/chart${index + 1}.xml`]));
  }
  return worksheet([
    report.chartOnly ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : "",
    '<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>',
    `<cols>${[30, 21, 23, 25, 21, 23].map(colXml).join("")}</cols><sheetData>${rows.join("")}</sheetData>`,
    '<mergeCells count="3"><mergeCell ref="A1:F1"/><mergeCell ref="A2:F2"/><mergeCell ref="A7:F7"/></mergeCells>',
    report.chartOnly ? pageSettings(true) : "",
    anchors.length ? '<drawing r:id="rId1"/>' : ""
  ]);
}

export function taskWorkbook(report) {
  const style = styles();
  const parts = {
    "_rels/.rels": relationships([["officeDocument", "xl/workbook.xml"]]),
    "xl/workbook.xml": `<workbook xmlns="${main}" xmlns:r="${office}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Relatório de tarefas" sheetId="1" r:id="rId1"/><sheet name="${secondSheet}" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": relationships([["worksheet", "worksheets/sheet1.xml"], ["worksheet", "worksheets/sheet2.xml"], ["styles", "styles.xml"]])
  };
  parts["xl/worksheets/sheet1.xml"] = reportSheet(report, style);
  parts["xl/worksheets/sheet2.xml"] = indicatorsSheet(report, style, parts);
  parts["xl/styles.xml"] = style.part();
  return packageWorkbook(parts);
}
function packageWorkbook(parts) {
  const contentType = (name) => {
    if (name.includes("/charts/")) return "application/vnd.openxmlformats-officedocument.drawingml.chart+xml";
    if (name.includes("/drawings/")) return "application/vnd.openxmlformats-officedocument.drawing+xml";
    if (name.includes("/worksheets/")) return spreadsheetType + ".worksheet+xml";
    if (name.endsWith("styles.xml")) return spreadsheetType + ".styles+xml";
    return spreadsheetType + ".sheet.main+xml";
  };
  const overrides = Object.keys(parts).filter((name) => name.endsWith(".xml"))
    .map((name) => `<Override PartName="/${name}" ContentType="${contentType(name)}"/>`);
  parts["[Content_Types].xml"] = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>${overrides.join("")}</Types>`;
  return zipSync(Object.fromEntries(Object.entries(parts).map(([name, body]) => [name, typeof body === "string" ? strToU8(xml + body) : body])));
}
const pageSettings = (wide) => '<pageMargins left="0.35" right="0.35" top="0.55" bottom="0.55" header="0.25" footer="0.25"/>' +
  '<pageSetup paperSize="9" orientation="' + (wide ? "landscape" : "portrait") + '" fitToWidth="1" fitToHeight="0"/>' +
  '<headerFooter><oddFooter>&amp;LPlanIT · Gerado pelo sistema&amp;RPágina &amp;P de &amp;N</oddFooter></headerFooter>';

function formattedSheet(report, block, style, first, logo) {
  const header = first ? 10 : 4;
  const widths = block.columns.map((col) => col.width);
  const last = column(widths.length - 1);
  const wide = widths.reduce((a, b) => a + b, 0) > 110;
  const label = (row, text) => rowXml(row, [cell("A" + row, text, style.subtitle)], 24);
  const merge = (row) => "<mergeCell ref=\"A" + row + ":" + last + row + "\"/>";
  const merged = widths.length > 1 ? [merge(1), merge(2)] : [];
  const rows = [
    rowXml(1, [cell("A1", first ? "PlanIT  |  " + report.title : block.name, style.title)], 37),
    label(2, first ? report.subject || report.purpose : "PlanIT · " + report.title)
  ];
  if (first) {
    const fields = [
      ["Empresa", report.company], ["Emitido por", report.issuer], ["Emissão (Brasília)", report.generatedAt, "datetime"],
      ["Período", report.period], ["Filtros", report.filters.join("  |  ") || "Recorte da tela"],
      ["Finalidade", report.subject ? report.purpose : ""]
    ];
    fields.forEach(([name, value, type], index) => {
      if (!value) return;
      const r = index + 3;
      rows.push(rowXml(r, [cell("A" + r, name, style.subtitle),
        cell("B" + r, excelValue(value, type), style.alternating[0][type || "plain"])], index === 4 ? 43 : 22));
      if (widths.length > 2) merged.push("<mergeCell ref=\"B" + r + ":" + last + r + "\"/>");
    });
  }
  rows.push(rowXml(header, block.columns.map(({ title }, i) => cell(column(i) + header, title, style.header)), 30));
  block.rows.forEach((row, index) => {
    const r = header + 1 + index;
    const styles = style.alternating[index % 2];
    let lines = 1;
    const cells = block.columns.map(({ key, type, width }, i) => {
      const value = row[key];
      const actual = row.valueTypes?.[key] || type;
      if (typeof value === "string" && !actual) {
        lines = Math.max(lines, value.split(/\r?\n/).reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / (width - 3))), 0));
      }
      const format = (key === "status" || key === "availability") ? style.status(row.statusStyle, styles.plain) : (styles[actual] || styles.plain);
      return cell(column(i) + r, excelValue(value, actual), format);
    });
    rows.push(rowXml(r, cells, Math.min(409, 10 + lines * 15)));
  });
  if (first && report.notes.length) {
    report.notes.forEach((note, index) => {
      const r = header + block.rows.length + index + 2;
      rows.push(rowXml(r, [cell("A" + r, note, style.subtitle)], widths.reduce((a, b) => a + b, 0) > 90 ? 34 : 58));
      if (widths.length > 1) merged.push(merge(r));
    });
  }
  const difference = block.columns.findIndex(({ key }) => key === "difference");
  const range = column(Math.max(0, difference));
  const lastRow = header + block.rows.length;
  return worksheet([
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>',
    '<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="' + header +
      '" topLeftCell="A' + (header + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',
    '<cols>' + widths.map(colXml).join("") + (first && logo ? colXml(11, widths.length) : "") + '</cols>',
    '<sheetData>' + rows.join("") + '</sheetData>',
    block.summary ? "" : '<autoFilter ref="A' + header + ':' + last + lastRow + '"/>',
    merged.length ? '<mergeCells count="' + merged.length + '">' + merged.join("") + '</mergeCells>' : "",
    difference >= 0 ? '<conditionalFormatting sqref="' + range + (header + 1) + ':' + range + lastRow +
      '"><cfRule type="cellIs" dxfId="0" priority="1" operator="greaterThan"><formula>0</formula></cfRule></conditionalFormatting>' : "",
    pageSettings(wide), first && logo ? '<drawing r:id="rId1"/>' : ""
  ]);
}

function workbookLogo(parts, position, logo) {
  const scale = 58 / Math.max(logo.width, logo.height);
  const cx = Math.round(logo.width * scale * 9525), cy = Math.round(logo.height * scale * 9525);
  parts["xl/media/planit.jpeg"] = logo.bytes;
  parts["xl/worksheets/_rels/sheet1.xml.rels"] = relationships([["drawing", "../drawings/drawing2.xml"]]);
  parts["xl/drawings/_rels/drawing2.xml.rels"] = relationships([["image", "../media/planit.jpeg"]]);
  parts["xl/drawings/drawing2.xml"] = '<xdr:wsDr xmlns:xdr="' + drawing + '/spreadsheetDrawing" xmlns:a="' +
    drawing + '/main" xmlns:r="' + office + '"><xdr:oneCellAnchor><xdr:from><xdr:col>' + position +
    '</xdr:col><xdr:colOff>50000</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>35000</xdr:rowOff></xdr:from>' +
    '<xdr:ext cx="' + cx + '" cy="' + cy + '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="PlanIT"/>' +
    '<xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/>' +
    '</a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' +
    '</xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>';
}

export function reportWorkbook(report, logo) {
  const style = styles();
  const parts = { "_rels/.rels": relationships([["officeDocument", "xl/workbook.xml"]]) };
  const sheets = report.sections.map(({ name }) => name);
  report.sections.forEach((block, index) => {
    parts["xl/worksheets/sheet" + (index + 1) + ".xml"] = formattedSheet(report, block, style, index === 0, logo);
  });
  if (logo) workbookLogo(parts, report.sections[0].columns.length, logo);
  const charts = report.charts.filter((chart) => chart.type !== "timeline");
  if (charts.length) {
    sheets.push("Gráficos");
    parts["xl/worksheets/sheet" + sheets.length + ".xml"] = indicatorsSheet({
      metrics: [], charts, chartOnly: true
    }, style, parts, sheets.length, "Gráficos");
  }
  const timeline = report.charts.find((chart) => chart.type === "timeline");
  if (timeline) {
    sheets.push("Linha do tempo");
    parts["xl/worksheets/sheet" + sheets.length + ".xml"] = formattedSheet(report, {
      name: "Linha do tempo prevista", columns: [
        { key: "title", title: "Data e tarefa", width: 52 },
        { key: "start", title: "Início", width: 18, type: "time" },
        { key: "end", title: "Término", width: 18, type: "time" }
      ], rows: timeline.entries.map(([title, start, end]) => ({ title, start, end }))
    }, style, false);
  }
  const names = sheets.map((name, i) => '<sheet name="' + escape(name.slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>');
  const repeats = report.sections.flatMap((block, index) => block.summary ? [] : [
    '<definedName name="_xlnm.Print_Titles" localSheetId="' + index + '">' +
    escape("'" + block.name.slice(0, 31).replaceAll("'", "''") + "'!") +
    '$' + (index ? 4 : 10) + ':$' + (index ? 4 : 10) + '</definedName>'
  ]);
  parts["xl/workbook.xml"] = '<workbook xmlns="' + main + '" xmlns:r="' + office +
    '"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + names.join("") + '</sheets>' +
    (repeats.length ? '<definedNames>' + repeats.join("") + '</definedNames>' : "") + '</workbook>';
  parts["xl/_rels/workbook.xml.rels"] = relationships([...sheets.map((_, i) => ["worksheet", "worksheets/sheet" + (i + 1) + ".xml"]), ["styles", "styles.xml"]]);
  parts["xl/styles.xml"] = style.part();
  return packageWorkbook(parts);
}
