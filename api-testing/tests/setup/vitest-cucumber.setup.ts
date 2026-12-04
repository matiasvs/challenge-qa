import { setVitestCucumberConfiguration } from '@amiceli/vitest-cucumber';

function parseEnvTags(rawValue: string | undefined): string[] {
  if (!rawValue) {
    return [];
  }
  return rawValue
    .split(/[\s,]+/)
    .map((tag) => tag.trim().replace(/^@/, ''))
    .filter(Boolean);
}

const includeTags = parseEnvTags(process.env.VITEST_INCLUDE_TAGS);
const excludeTags = ['ignore', ...parseEnvTags(process.env.VITEST_EXCLUDE_TAGS)];

setVitestCucumberConfiguration({
  language: 'es',
  includeTags,
  excludeTags,
  predefinedSteps: [],
  mappedExamples: {},
});

