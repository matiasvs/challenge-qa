import fs from 'node:fs';
import path from 'node:path';

const cwd = process.cwd();
const resultsDir = path.join(cwd, 'results');
const dashboardDir = path.join(cwd, 'dashboard');
const grafanaDir = path.join(cwd, 'grafana');

fs.mkdirSync(dashboardDir, { recursive: true });
fs.mkdirSync(grafanaDir, { recursive: true });

const profiles = [
  {
    key: 'smoke',
    label: 'Smoke Baseline (1 VU · 10s)',
    file: path.join(resultsDir, 'summary-smoke.json'),
    vus: '1 VU constante',
    duration: '10 s',
  },
  {
    key: 'load',
    label: 'Carga Moderada (0 → 3 → 5 → 0 VUs · 35s)',
    file: path.join(resultsDir, 'summary-load.json'),
    vus: 'Pico 5 VUs (ramping-vus)',
    duration: '35 s',
  },
];

function num(metric, field, fallback = 0) {
  const direct = metric?.[field];
  if (typeof direct === 'number' && Number.isFinite(direct)) {
    return direct;
  }
  const nested = metric?.values?.[field];
  return typeof nested === 'number' && Number.isFinite(nested)
    ? nested
    : fallback;
}

function thresholdPassed(status) {
  if (typeof status === 'boolean') {
    return !status;
  }
  return Boolean(status?.ok);
}

function fmtMs(val) {
  return `${val.toFixed(1)} ms`;
}

function fmtPct(rate) {
  return `${(rate * 100).toFixed(2)}%`;
}

const loaded = profiles
  .filter((p) => fs.existsSync(p.file))
  .map((p) => {
    const json = JSON.parse(fs.readFileSync(p.file, 'utf-8'));
    const m = json.metrics || {};
    const thresholds = [];
    for (const [metricName, entry] of Object.entries(m)) {
      if (entry.thresholds) {
        for (const [expr, st] of Object.entries(entry.thresholds)) {
          thresholds.push({
            metric: metricName,
            expr,
            ok: thresholdPassed(st),
          });
        }
      }
    }
    return {
      ...p,
      httpReqs: num(m.http_reqs, 'count'),
      rps: num(m.http_reqs, 'rate'),
      iterations: num(m.iterations, 'count'),
      pizzasGenerated: num(m.qp_pizzas_generated_total, 'count'),
      errorRate: num(m.http_req_failed, 'value'),
      checksRate: num(m.checks, 'value'),
      checksPass: num(m.checks, 'passes'),
      checksFail: num(m.checks, 'fails'),
      durAvg: num(m.http_req_duration, 'avg'),
      durMed: num(m.http_req_duration, 'med'),
      durP90: num(m.http_req_duration, 'p(90)'),
      durP95: num(m.http_req_duration, 'p(95)'),
      durP99: num(m.http_req_duration, 'p(99)'),
      durMax: num(m.http_req_duration, 'max'),
      landingP95: num(m.qp_landing_config_ms, 'p(95)'),
      quotesP95: num(m.qp_quotes_ms, 'p(95)'),
      pizzaP95: num(m.qp_pizza_recommend_ms, 'p(95)'),
      landingAvg: num(m.qp_landing_config_ms, 'avg'),
      quotesAvg: num(m.qp_quotes_ms, 'avg'),
      pizzaAvg: num(m.qp_pizza_recommend_ms, 'avg'),
      thresholds,
      allThresholdsOk: thresholds.every((t) => t.ok),
    };
  });

if (loaded.length === 0) {
  console.error('No k6 summary files found in results/');
  process.exit(1);
}

const maxLatencyScale = Math.max(
  1000,
  ...loaded.flatMap((d) => [d.durP99, d.durP95, d.pizzaP95]),
);

function barWidth(value) {
  return Math.min(100, Math.max(2, (value / maxLatencyScale) * 100)).toFixed(1);
}

const primary = loaded[loaded.length - 1];
const generatedAt = new Date().toISOString();

const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Grafana k6 Performance Dashboard — QuickPizza</title>
  <style>
    :root {
      --bg: #0b0f17;
      --panel: #141a26;
      --border: #253047;
      --text: #e6edf7;
      --muted: #93a4bd;
      --green: #22c55e;
      --blue: #38bdf8;
      --purple: #a78bfa;
      --amber: #f59e0b;
      --red: #ef4444;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: var(--bg);
      color: var(--text);
      font-family: Inter, system-ui, -apple-system, sans-serif;
      line-height: 1.45;
    }
    .container { max-width: 1280px; margin: 0 auto; }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }
    h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
    .subtitle { color: var(--muted); font-size: 13px; margin-top: 4px; }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
    }
    .badge.ok { background: rgba(34,197,94,0.16); color: var(--green); border: 1px solid rgba(34,197,94,0.4); }
    .badge.fail { background: rgba(239,68,68,0.16); color: var(--red); border: 1px solid rgba(239,68,68,0.4); }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 14px;
      margin-bottom: 24px;
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px;
    }
    .kpi-label { color: var(--muted); font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-value { font-size: 28px; font-weight: 800; margin-top: 6px; }
    .kpi-sub { color: var(--muted); font-size: 12px; margin-top: 4px; }
    .section-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
      gap: 18px;
      margin-bottom: 24px;
    }
    h2 { margin: 0 0 14px; font-size: 16px; color: #f8fafc; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid var(--border); text-align: left; }
    th { color: var(--muted); font-weight: 600; font-size: 12px; text-transform: uppercase; }
    .bar-row { margin-bottom: 12px; }
    .bar-header { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
    .bar-track { background: #1e293b; border-radius: 6px; height: 12px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    footer { color: var(--muted); font-size: 12px; text-align: right; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>Grafana k6 Performance Dashboard — QuickPizza</h1>
        <div class="subtitle">Target: https://quickpizza.grafana.com · Carga moderada y corta duración · Generado: ${generatedAt}</div>
      </div>
      <span class="badge ${loaded.every((d) => d.allThresholdsOk) ? 'ok' : 'fail'}">
        ${loaded.every((d) => d.allThresholdsOk) ? 'ALL THRESHOLDS PASSED' : 'THRESHOLD VIOLATION'}
      </span>
    </header>

    <div class="kpi-grid">
      <div class="card">
        <div class="kpi-label">Perfil Principal (${primary.key.toUpperCase()})</div>
        <div class="kpi-value" style="color: var(--blue)">${primary.httpReqs} reqs</div>
        <div class="kpi-sub">${primary.rps.toFixed(2)} req/s · ${primary.iterations} iteraciones (${primary.vus})</div>
      </div>
      <div class="card">
        <div class="kpi-label">Latencia p95 Global</div>
        <div class="kpi-value" style="color: var(--green)">${fmtMs(primary.durP95)}</div>
        <div class="kpi-sub">p50: ${fmtMs(primary.durMed)} · p99: ${fmtMs(primary.durP99)}</div>
      </div>
      <div class="card">
        <div class="kpi-label">Tasa de Error HTTP</div>
        <div class="kpi-value" style="color: ${primary.errorRate < 0.01 ? 'var(--green)' : 'var(--red)'}">${fmtPct(primary.errorRate)}</div>
        <div class="kpi-sub">Objetivo SLO: &lt; 1.00%</div>
      </div>
      <div class="card">
        <div class="kpi-label">Checks Aprobados</div>
        <div class="kpi-value" style="color: var(--purple)">${fmtPct(primary.checksRate)}</div>
        <div class="kpi-sub">${primary.checksPass} OK · ${primary.checksFail} FAIL · ${primary.pizzasGenerated} pizzas generadas</div>
      </div>
    </div>

    <div class="card" style="margin-bottom: 24px;">
      <h2>Comparativa de Escenarios Ejecutados (Smoke vs Carga Moderada)</h2>
      <table>
        <thead>
          <tr>
            <th>Escenario</th>
            <th>Modelo / Duración</th>
            <th>Requests</th>
            <th>Throughput</th>
            <th>p50</th>
            <th>p90</th>
            <th>p95</th>
            <th>p99</th>
            <th>Error %</th>
            <th>Checks</th>
            <th>Thresholds</th>
          </tr>
        </thead>
        <tbody>
          ${loaded
            .map(
              (d) => `<tr>
            <td><strong>${d.label}</strong></td>
            <td>${d.vus} · ${d.duration}</td>
            <td>${d.httpReqs}</td>
            <td>${d.rps.toFixed(2)} req/s</td>
            <td>${fmtMs(d.durMed)}</td>
            <td>${fmtMs(d.durP90)}</td>
            <td><strong>${fmtMs(d.durP95)}</strong></td>
            <td>${fmtMs(d.durP99)}</td>
            <td>${fmtPct(d.errorRate)}</td>
            <td>${fmtPct(d.checksRate)} (${d.checksPass}/${d.checksPass + d.checksFail})</td>
            <td><span class="badge ${d.allThresholdsOk ? 'ok' : 'fail'}">${d.allThresholdsOk ? 'PASS' : 'FAIL'}</span></td>
          </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="section-grid">
      ${loaded
        .map(
          (d) => `<div class="card">
        <h2>Distribución de Latencia — ${d.label}</h2>
        <div class="bar-row">
          <div class="bar-header"><span>Global p50 (Mediana)</span><span class="mono">${fmtMs(d.durMed)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${barWidth(d.durMed)}%;background:#38bdf8"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-header"><span>Global p95</span><span class="mono">${fmtMs(d.durP95)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${barWidth(d.durP95)}%;background:#22c55e"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-header"><span>Global p99</span><span class="mono">${fmtMs(d.durP99)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${barWidth(d.durP99)}%;background:#f59e0b"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-header"><span>Grupo 01: GET / + /api/config (p95)</span><span class="mono">${fmtMs(d.landingP95)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${barWidth(d.landingP95)}%;background:#818cf8"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-header"><span>Grupo 02: GET /api/quotes (p95)</span><span class="mono">${fmtMs(d.quotesP95)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${barWidth(d.quotesP95)}%;background:#c084fc"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-header"><span>Grupo 03: POST /api/pizza (p95)</span><span class="mono">${fmtMs(d.pizzaP95)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${barWidth(d.pizzaP95)}%;background:#34d399"></div></div>
        </div>
      </div>`,
        )
        .join('')}
    </div>

    <div class="card">
      <h2>Evaluación de Thresholds / SLOs</h2>
      <table>
        <thead>
          <tr>
            <th>Perfil</th>
            <th>Métrica</th>
            <th>Regla SLO</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          ${loaded
            .flatMap((d) =>
              d.thresholds.map(
                (t) => `<tr>
            <td>${d.key.toUpperCase()}</td>
            <td class="mono">${t.metric}</td>
            <td class="mono">${t.expr}</td>
            <td><span class="badge ${t.ok ? 'ok' : 'fail'}">${t.ok ? 'PASS' : 'FAIL'}</span></td>
          </tr>`,
              ),
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <footer>100% autocontenido offline (file://) · Challenge QA SportClub Tecnología · Grafana k6</footer>
  </div>
</body>
</html>`;

const outHtml = path.join(dashboardDir, 'grafana-k6-dashboard.html');
fs.writeFileSync(outHtml, html, 'utf-8');

const grafanaModel = {
  title: 'QuickPizza — k6 Controlled Performance Testing',
  tags: ['k6', 'quickpizza', 'performance', 'qa-challenge'],
  timezone: 'browser',
  schemaVersion: 39,
  panels: [
    { id: 1, title: 'HTTP Request Duration (p50 / p95 / p99)', type: 'timeseries' },
    { id: 2, title: 'Throughput (http_reqs/s)', type: 'stat' },
    { id: 3, title: 'HTTP Error Rate (http_req_failed)', type: 'gauge' },
    { id: 4, title: 'Endpoint Breakdown (Landing, Quotes, POST /api/pizza)', type: 'bargauge' },
  ],
  generatedAt,
  runs: loaded.map((d) => ({
    profile: d.key,
    httpReqs: d.httpReqs,
    rps: Number(d.rps.toFixed(2)),
    p50Ms: Number(d.durMed.toFixed(2)),
    p95Ms: Number(d.durP95.toFixed(2)),
    p99Ms: Number(d.durP99.toFixed(2)),
    errorRate: d.errorRate,
    checksRate: d.checksRate,
    allThresholdsOk: d.allThresholdsOk,
  })),
};

const outJson = path.join(grafanaDir, 'k6-grafana-dashboard.json');
fs.writeFileSync(outJson, JSON.stringify(grafanaModel, null, 2), 'utf-8');

console.log(`Dashboard generated: ${outHtml}`);
console.log(`Grafana JSON model generated: ${outJson}`);

