import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

fs.mkdirSync(path.join(process.cwd(), 'results'), { recursive: true });
fs.mkdirSync(path.join(process.cwd(), 'dashboard'), { recursive: true });
fs.mkdirSync(path.join(process.cwd(), 'reports'), { recursive: true });
fs.mkdirSync(path.join(process.cwd(), 'allure-results'), { recursive: true });

export default defineConfig({
  test: {
    include: ['tests/**/*.feature.test.ts'],
    environment: 'node',
    testTimeout: 120_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    setupFiles: ['allure-vitest/setup', 'tests/setup/vitest-cucumber.setup.ts'],
    reporters: [
      'verbose',
      ['json', { outputFile: 'reports/vitest-perf-report.json' }],
      [
        'allure-vitest/reporter',
        {
          resultsDir: 'allure-results',
        },
      ],
    ],
  },
});

