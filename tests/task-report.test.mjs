import { strict as assert } from "node:assert";
import { test } from "node:test";
import { taskCsv, taskReport } from "../frontend/utility/task-export.js";
import { taskWorkbook } from "../frontend/utility/task-xlsx.js";
import { unzipSync, strFromU8 } from "../frontend/assets/vendor/fflate/fflate.js";

const model = {
  employee: (id) => id === "FUN-1" ? { name: "João" } : null,
  taskMaterials: (task) => task.id === "T1" ? [{ name: "Chapa", quantity: 3, unit: "un" }] : []
};
const statuses = {
  done: { label: "Concluída", className: "green" },
  pending: { label: "Pendente", className: "yellow" }
};
const tasks = [
  { id: "T1", title: 'Revisão; "A"\nSul', date: "2026-10-01", time: "08:01", endTime: "09:17", status: "done", priority: "high", employeeId: "FUN-1" },
  { id: "T2", title: "  =1+1", date: "2026-11-23", time: "12:17", endTime: "12:59", status: "pending", priority: "normal", employeeName: "Ísis" }
];
const now = new Date("2026-11-23T16:42:00Z");
const report = taskReport(tasks, model, statuses, now);

test("CSV exporta horários, acentos, responsáveis e quantidades com escape", () => {
  const csv = taskCsv(report);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.match(csv, /"Revisão; ""A""\nSul"/);
  assert.match(csv, /"23\/11\/2026";"12:17"/);
  assert.match(csv, /"'  =1\+1"/);
  assert.match(csv, /"Chapa · 3 un"/);
  assert.match(csv, /"Ísis"/);
  assert.match(csv, /"Concluída";"Alta"/);
});

test("XLSX contém duas abas, datas numéricas, filtros e quatro gráficos vinculados aos indicadores", () => {
  const parts = unzipSync(taskWorkbook(report));
  const read = (name) => strFromU8(parts[name]);
  assert.equal([...read("xl/workbook.xml").matchAll(/<sheet name=/g)].length, 2);
  assert.match(read("xl/workbook.xml"), /Indicadores e gráficos/);
  assert.match(read("xl/worksheets/sheet1.xml"), /state="frozen"/);
  assert.match(read("xl/worksheets/sheet1.xml"), /<autoFilter ref="A4:[A-Z]+6"/);
  const startColumn = String.fromCharCode(65 + report.columns.findIndex(({ key }) => key === "time"));
  assert.match(read("xl/worksheets/sheet1.xml"), new RegExp(`<c r="${startColumn}5" s="\\d+"><v>0\\.\\d+</v>`));
  assert.doesNotMatch(read("xl/worksheets/sheet1.xml"), /<f>/);
  assert.match(read("xl/worksheets/sheet2.xml"), /<c r="E5" s="\d+"><v>1<\/v>/);
  assert.match(read("xl/worksheets/sheet2.xml"), /<c r="F5" s="\d+"><v>0\.5<\/v>/);
  const charts = Object.keys(parts).filter((name) => name.startsWith("xl/charts/"));
  assert.equal(charts.length, 4);
  for (const name of charts) {
    assert.match(read(name), /Indicadores e gráficos/);
    assert.match(read(name), /<c:ptCount val="[1-9]\d*"/);
  }
  assert.equal([...read("xl/drawings/drawing1.xml").matchAll(/<xdr:twoCellAnchor>/g)].length, 4);
});

test("A evolução exige pelo menos dois meses e o relatório vazio não cria gráficos", () => {
  assert.ok(taskReport(tasks.slice(0, 1), model, statuses, now).charts.every((chart) => chart.type !== "line"));
  const empty = taskReport([], model, statuses, now);
  assert.equal(empty.charts.length, 0);
  assert.equal(Object.keys(unzipSync(taskWorkbook(empty))).some((name) => name.startsWith("xl/charts/")), false);
});
