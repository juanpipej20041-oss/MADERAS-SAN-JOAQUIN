const periods = {
  "2024-1": { income: 680000, margin: 34.7, ebitda: 114500, ticket: 15450, efficiency: 16.4, months: [92, 104, 98, 119, 127, 140], categories: [280000, 206000, 132000, 62000] },
  "2024-2": { income: 742000, margin: 35.2, ebitda: 129300, ticket: 16130, efficiency: 15.8, months: [112, 121, 116, 129, 127, 137], categories: [298000, 221000, 148000, 75000] },
  "2025-1": { income: 831400, margin: 37.1, ebitda: 168200, ticket: 17890, efficiency: 14.1, months: [119, 127, 132, 141, 148, 164], categories: [331000, 252000, 169000, 79400] },
  "2025-2": { income: 918600, margin: 38.4, ebitda: 196700, ticket: 18640, efficiency: 13.5, months: [137, 145, 141, 158, 164, 174], categories: [356000, 281000, 188000, 93600] }
};

const categoryNames = ["Madera aserrada", "Tableros", "Servicios logísticos", "Muebles y otros"];
const monthSets = { 1: ["Ene", "Feb", "Mar", "Abr", "May", "Jun"], 2: ["Jul", "Ago", "Sep", "Oct", "Nov", "Dic"] };
const money = new Intl.NumberFormat("es-CL", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const baseSelect = document.querySelector("#base-period");
const targetSelect = document.querySelector("#target-period");
const toast = document.querySelector("#toast");

function percentDelta(base, target) {
  return base === 0 ? 0 : ((target - base) / Math.abs(base)) * 100;
}

function setDelta(selector, base, target, invert = false) {
  const element = document.querySelector(selector);
  const delta = percentDelta(base, target);
  element.textContent = `${delta >= 0 ? "↑" : "↓"} ${Math.abs(delta).toFixed(1)}%`;
  const positive = invert ? delta <= 0 : delta >= 0;
  element.classList.toggle("negative", !positive);
}

function renderChart(base, target, semester) {
  const svg = document.querySelector("#revenue-chart");
  const width = 760;
  const height = 300;
  const padding = { top: 25, right: 22, bottom: 38, left: 50 };
  const max = Math.max(...base.months, ...target.months) * 1.18;
  const x = index => padding.left + index * ((width - padding.left - padding.right) / 5);
  const y = value => height - padding.bottom - (value / max) * (height - padding.top - padding.bottom);
  const line = values => values.map((value, index) => `${index ? "L" : "M"}${x(index)},${y(value)}`).join(" ");
  const area = values => `${line(values)} L${x(5)},${height - padding.bottom} L${x(0)},${height - padding.bottom} Z`;
  const grid = [0, .25, .5, .75, 1].map(ratio => {
    const gridY = padding.top + ratio * (height - padding.top - padding.bottom);
    const label = Math.round(max * (1 - ratio));
    return `<line class="chart-grid" x1="${padding.left}" y1="${gridY}" x2="${width - padding.right}" y2="${gridY}"/><text class="chart-label" x="4" y="${gridY + 4}">$${label}k</text>`;
  }).join("");
  const months = monthSets[semester].map((month, index) => `<text class="chart-label" text-anchor="middle" x="${x(index)}" y="${height - 10}">${month}</text>`).join("");
  const dots = target.months.map((value, index) => `<circle class="chart-dot" cx="${x(index)}" cy="${y(value)}" r="4"><title>${monthSets[semester][index]}: ${money.format(value * 1000)}</title></circle>`).join("");

  svg.innerHTML = `<defs><linearGradient id="baseGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8192a8" stop-opacity=".28"/><stop offset="1" stop-color="#8192a8" stop-opacity="0"/></linearGradient><linearGradient id="targetGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#67a7ff" stop-opacity=".42"/><stop offset="1" stop-color="#2876e8" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area-base" d="${area(base.months)}"/><path class="chart-area-target" d="${area(target.months)}"/>${dots}${months}`;
}

function renderDiagnostics(base, target) {
  const incomeDelta = percentDelta(base.income, target.income);
  const ebitdaDelta = percentDelta(base.ebitda, target.ebitda);
  const efficiencyDelta = percentDelta(base.efficiency, target.efficiency);
  const diagnostics = [
    {
      title: incomeDelta >= 0 ? "Crecimiento comercial sostenido" : "Contracción de ingresos",
      text: `Los ingresos presentan una variación de ${incomeDelta.toFixed(1)}% frente al periodo base.`,
      action: incomeDelta >= 0 ? "Priorizar inventario en las líneas con mayor crecimiento y proteger el nivel de servicio." : "Revisar el embudo comercial y activar acciones de recuperación por segmento."
    },
    {
      title: ebitdaDelta >= 0 ? "Mejora de rentabilidad" : "Presión sobre el EBITDA",
      text: `El EBITDA cambia ${Math.abs(ebitdaDelta).toFixed(1)}% y la eficiencia operativa ${Math.abs(efficiencyDelta).toFixed(1)}%.`,
      action: efficiencyDelta <= 0 ? "Mantener disciplina de gasto y renegociar costos logísticos de mayor impacto." : "Auditar gastos operativos y corregir desviaciones antes del siguiente cierre."
    }
  ];
  document.querySelector("#diagnostic-content").innerHTML = diagnostics.map(item => `<div class="diagnostic-item"><h3>${item.title}</h3><p>${item.text}</p><span class="diagnostic-action">↗ ${item.action}</span></div>`).join("");
}

function renderTable(base, target) {
  document.querySelector("#business-table").innerHTML = categoryNames.map((name, index) => {
    const delta = percentDelta(base.categories[index], target.categories[index]);
    return `<tr><td>${name}</td><td>${money.format(base.categories[index])}</td><td>${money.format(target.categories[index])}</td><td><span class="table-delta ${delta < 0 ? "negative" : ""}">${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%</span></td></tr>`;
  }).join("");
}

function renderDashboard() {
  const base = periods[baseSelect.value];
  const target = periods[targetSelect.value];
  const semester = Number(targetSelect.value.split("-")[1]);
  document.querySelector("#kpi-income").textContent = money.format(target.income);
  document.querySelector("#kpi-margin").textContent = `${target.margin.toFixed(1)}%`;
  document.querySelector("#kpi-ebitda").textContent = money.format(target.ebitda);
  document.querySelector("#kpi-ticket").textContent = money.format(target.ticket);
  document.querySelector("#kpi-efficiency").textContent = `${target.efficiency.toFixed(1)}%`;
  setDelta("#delta-income", base.income, target.income);
  setDelta("#delta-margin", base.margin, target.margin);
  setDelta("#delta-ebitda", base.ebitda, target.ebitda);
  setDelta("#delta-ticket", base.ticket, target.ticket);
  setDelta("#delta-efficiency", base.efficiency, target.efficiency, true);
  renderChart(base, target, semester);
  renderDiagnostics(base, target);
  renderTable(base, target);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}

document.querySelector("#theme-toggle").addEventListener("click", event => {
  document.body.classList.toggle("light");
  event.currentTarget.textContent = document.body.classList.contains("light") ? "☾" : "☼";
});

document.querySelector("#download-report").addEventListener("click", () => {
  const rows = [["Indicador", "Valor"], ["Ingresos", document.querySelector("#kpi-income").textContent], ["Margen bruto", document.querySelector("#kpi-margin").textContent], ["EBITDA", document.querySelector("#kpi-ebitda").textContent], ["Ticket promedio", document.querySelector("#kpi-ticket").textContent], ["Eficiencia operativa", document.querySelector("#kpi-efficiency").textContent]];
  const csv = rows.map(row => row.map(value => `"${value}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = "flash-bi-reporte.csv";
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Reporte exportado correctamente");
});

baseSelect.addEventListener("change", renderDashboard);
targetSelect.addEventListener("change", renderDashboard);
renderDashboard();
