const fs = require('node:fs');
const path = require('node:path');

fs.mkdirSync(path.join(process.cwd(), 'reports'), { recursive: true });
fs.mkdirSync(path.join(process.cwd(), 'allure-results'), { recursive: true });

module.exports = {
  default: {
    paths: ['features/**/*.feature'],
    requireModule: ['ts-node/register'],
    require: ['features/support/**/*.ts', 'features/**/steps/**/*.steps.ts'],
    format: [
      'summary',
      'html:reports/cucumber-report.html',
      'allure-cucumberjs/reporter:allure-results/.allure-cucumber.out',
    ],
    formatOptions: {
      resultsDir: 'allure-results',
    },
    language: 'es',
    parallel: 1,
  },
};

