import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as allure from 'allure-js-commons';

export type QuickPizzaProfile = 'smoke' | 'load';

export type K6ThresholdEntry = boolean | { readonly ok: boolean };

export interface K6MetricEntry {
  readonly [stat: string]:
    | number
    | Readonly<Record<string, K6ThresholdEntry>>
    | undefined;
  readonly thresholds?: Readonly<Record<string, K6ThresholdEntry>>;
}

export interface K6SummaryJson {
  readonly metrics: Readonly<Record<string, K6MetricEntry>>;
}

export interface K6ExecutionResult {
  readonly profile: QuickPizzaProfile;
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
  readonly summaryPath: string;
  readonly nativeDashboardPath: string;
  readonly summary: K6SummaryJson;
  readonly failedThresholds: readonly string[];
}

export function getK6MetricValue(
  summary: K6SummaryJson,
  metricName: string,
  stat: string,
): number {
  const entry = summary.metrics[metricName];
  if (!entry) {
    throw new Error(`k6 metric "${metricName}" not found in summary`);
  }
  const value = entry[stat];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(
      `k6 metric "${metricName}.${stat}" is not a finite number`,
    );
  }
  return value;
}

export function isK6ThresholdPassed(status: K6ThresholdEntry): boolean {
  // In k6 --summary-export JSON, boolean values represent "failed" (false => passed, true => violated)
  if (typeof status === 'boolean') {
    return !status;
  }
  return Boolean(status.ok);
}

export function resolveK6Binary(): string {
  const candidates = [
    process.env.K6_BIN,
    '/cache/k6/k6',
    '/usr/local/bin/k6',
    '/usr/bin/k6',
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return 'k6';
}

export async function runK6Scenario(
  profile: QuickPizzaProfile,
  baseUrl: string,
): Promise<K6ExecutionResult> {
  const cwd = process.cwd();
  const scriptPath = path.join(cwd, 'k6', 'quickpizza-flow.k6.js');
  const resultsDir = path.join(cwd, 'results');
  const dashboardDir = path.join(cwd, 'dashboard');
  fs.mkdirSync(resultsDir, { recursive: true });
  fs.mkdirSync(dashboardDir, { recursive: true });

  const summaryPath = path.join(resultsDir, `summary-${profile}.json`);
  const nativeDashboardPath = path.join(
    dashboardDir,
    `k6-native-${profile}.html`,
  );

  const k6Bin = resolveK6Binary();
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    BASE_URL: baseUrl,
    K6_PROFILE: profile,
    K6_WEB_DASHBOARD: 'true',
    K6_WEB_DASHBOARD_HOST: '127.0.0.1',
    K6_WEB_DASHBOARD_PORT: profile === 'smoke' ? '5665' : '5666',
    K6_WEB_DASHBOARD_PERIOD: '1s',
    K6_WEB_DASHBOARD_EXPORT: nativeDashboardPath,
  };

  const child = spawnSync(
    k6Bin,
    ['run', `--summary-export=${summaryPath}`, scriptPath],
    {
      cwd,
      env,
      encoding: 'utf-8',
      timeout: 110_000,
    },
  );

  if (child.error) {
    throw new Error(
      `Failed to spawn k6 binary (${k6Bin}): ${child.error.message}`,
    );
  }

  if (!fs.existsSync(summaryPath)) {
    throw new Error(
      `k6 did not produce summary JSON at ${summaryPath}. stderr:\n${child.stderr}`,
    );
  }

  const summary = JSON.parse(
    fs.readFileSync(summaryPath, 'utf-8'),
  ) as K6SummaryJson;

  const failedThresholds: string[] = [];
  for (const [metricName, metricEntry] of Object.entries(summary.metrics)) {
    if (!metricEntry.thresholds) {
      continue;
    }
    for (const [expr, status] of Object.entries(metricEntry.thresholds)) {
      if (!isK6ThresholdPassed(status)) {
        failedThresholds.push(`${metricName} [${expr}]`);
      }
    }
  }

  try {
    await allure.attachment(
      `k6 Summary JSON (${profile})`,
      JSON.stringify(summary, null, 2),
      'application/json',
    );
    await allure.attachment(
      `k6 Console Output (${profile})`,
      `${child.stdout}\n${child.stderr}`.trim(),
      'text/plain',
    );
  } catch {
    // Ignore Allure attachment errors outside Allure runtime
  }

  return {
    profile,
    exitCode: child.status ?? 1,
    stdout: child.stdout ?? '',
    stderr: child.stderr ?? '',
    summaryPath,
    nativeDashboardPath,
    summary,
    failedThresholds,
  };
}
