import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import * as allure from 'allure-js-commons';
import {
  K6ExecutionResult,
  getK6MetricValue,
  resolveK6Binary,
  runK6Scenario,
} from '../../src/k6-runner';

const feature = await loadFeature(
  path.resolve(
    process.cwd(),
    'features/performance/quickpizza-performance.feature',
  ),
);

describeFeature(feature, ({ Scenario, BeforeEachScenario }) => {
  let targetUrl = 'https://quickpizza.grafana.com';
  let execution: K6ExecutionResult | undefined;

  BeforeEachScenario(async () => {
    execution = undefined;
    await allure.epic('Challenge QA SportClub — Punto 4 Performance QuickPizza');
    await allure.feature('Grafana k6 — Carga Moderada y Corta Duración');
  });

  Scenario(
    'Prueba Smoke baseline con 1 VU durante 10 segundos sobre el flujo completo de QuickPizza',
    ({ Given, When, Then, And }) => {
      Given(
        'que dispongo del binario Grafana k6 y del target público "https://quickpizza.grafana.com"',
        async () => {
          await allure.tag('smoke');
          targetUrl = 'https://quickpizza.grafana.com';
          const k6Bin = resolveK6Binary();
          expect(fs.existsSync(k6Bin)).toBe(true);
        },
      );

      When(
        'ejecuto el perfil k6 "smoke" de 1 VU durante 10 segundos sobre "/", "/api/config", "/api/quotes" y "POST /api/pizza"',
        async () => {
          execution = await runK6Scenario('smoke', targetUrl);
        },
      );

      Then(
        'el proceso k6 debe finalizar con código 0 cumpliendo todos los thresholds configurados',
        () => {
          expect(execution).toBeDefined();
          expect(execution!.exitCode).toBe(0);
          expect(execution!.failedThresholds).toEqual([]);
          expect(fs.existsSync(execution!.summaryPath)).toBe(true);
        },
      );

      And(
        'la tasa de error HTTP debe ser menor al 1 porciento con 100 porciento de checks aprobados',
        () => {
          const summary = execution!.summary;
          expect(getK6MetricValue(summary, 'http_req_failed', 'value')).toBeLessThan(
            0.01,
          );
          expect(getK6MetricValue(summary, 'checks', 'value')).toBe(1);
          expect(getK6MetricValue(summary, 'http_reqs', 'count')).toBeGreaterThan(
            0,
          );
          expect(
            getK6MetricValue(summary, 'qp_pizzas_generated_total', 'count'),
          ).toBeGreaterThan(0);
        },
      );

      And(
        'la latencia p95 global y de POST "/api/pizza" debe mantenerse por debajo de 2000 ms',
        () => {
          const summary = execution!.summary;
          expect(
            getK6MetricValue(summary, 'http_req_duration', 'p(95)'),
          ).toBeLessThan(2000);
          expect(
            getK6MetricValue(summary, 'qp_pizza_recommend_ms', 'p(95)'),
          ).toBeLessThan(2000);
        },
      );
    },
  );

  Scenario(
    'Prueba de Carga Moderada controlada con rampa 0-3-5-0 VUs durante 35 segundos',
    ({ Given, When, Then, And }) => {
      Given(
        'que dispongo del binario Grafana k6 y del target público "https://quickpizza.grafana.com"',
        async () => {
          await allure.tag('load');
          targetUrl = 'https://quickpizza.grafana.com';
          const k6Bin = resolveK6Binary();
          expect(fs.existsSync(k6Bin)).toBe(true);
        },
      );

      When(
        'ejecuto el perfil k6 "load" con rampa moderada de hasta 5 VUs durante 35 segundos sobre "/", "/api/config", "/api/quotes" y "POST /api/pizza"',
        async () => {
          execution = await runK6Scenario('load', targetUrl);
        },
      );

      Then(
        'el proceso k6 debe finalizar con código 0 cumpliendo todos los thresholds de carga moderada',
        () => {
          expect(execution).toBeDefined();
          expect(execution!.exitCode).toBe(0);
          expect(execution!.failedThresholds).toEqual([]);
          expect(fs.existsSync(execution!.summaryPath)).toBe(true);
        },
      );

      And(
        'la tasa de error HTTP debe ser menor al 1 porciento con al menos 99 porciento de checks aprobados',
        () => {
          const summary = execution!.summary;
          expect(getK6MetricValue(summary, 'http_req_failed', 'value')).toBeLessThan(
            0.01,
          );
          expect(
            getK6MetricValue(summary, 'checks', 'value'),
          ).toBeGreaterThanOrEqual(0.99);
          expect(getK6MetricValue(summary, 'http_reqs', 'count')).toBeGreaterThan(
            20,
          );
          expect(
            getK6MetricValue(summary, 'qp_pizzas_generated_total', 'count'),
          ).toBeGreaterThan(5);
        },
      );

      And(
        'la latencia p95 global debe ser menor a 2500 ms y la p99 menor a 4000 ms',
        () => {
          const summary = execution!.summary;
          expect(
            getK6MetricValue(summary, 'http_req_duration', 'p(95)'),
          ).toBeLessThan(2500);
          expect(
            getK6MetricValue(summary, 'http_req_duration', 'p(99)'),
          ).toBeLessThan(4000);
        },
      );

      And(
        'se debe generar el Dashboard HTML comparativo estilo Grafana con las métricas de la ejecución',
        () => {
          const generator = spawnSync(
            process.execPath,
            [path.join(process.cwd(), 'k6', 'generate-dashboard.mjs')],
            { cwd: process.cwd(), encoding: 'utf-8' },
          );
          expect(generator.status).toBe(0);
          const htmlPath = path.join(
            process.cwd(),
            'dashboard',
            'grafana-k6-dashboard.html',
          );
          const grafanaJsonPath = path.join(
            process.cwd(),
            'grafana',
            'k6-grafana-dashboard.json',
          );
          expect(fs.existsSync(htmlPath)).toBe(true);
          expect(fs.existsSync(grafanaJsonPath)).toBe(true);
        },
      );
    },
  );
});
