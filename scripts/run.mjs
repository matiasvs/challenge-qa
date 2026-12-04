import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nodeModulesDir = path.join(repoRoot, 'node_modules');
const rootBinDir = path.join(nodeModulesDir, '.bin');

const JS_BIN_MAP = {
  vitest: path.join(nodeModulesDir, 'vitest', 'vitest.mjs'),
  tsc: path.join(nodeModulesDir, 'typescript', 'bin', 'tsc'),
  'cucumber-js': path.join(nodeModulesDir, '@cucumber', 'cucumber', 'bin', 'cucumber-js'),
  allure: path.join(nodeModulesDir, 'allure-commandline', 'bin', 'allure'),
};

const argv = process.argv.slice(2);
let cwdRel = '.';
const extraEnv = {};

let i = 0;
while (i < argv.length) {
  if (argv[i] === '--cwd' && argv[i + 1]) {
    cwdRel = argv[i + 1];
    i += 2;
  } else if (argv[i] === '--env' && argv[i + 1]) {
    const pair = argv[i + 1];
    const eq = pair.indexOf('=');
    if (eq > 0) {
      extraEnv[pair.slice(0, eq)] = pair.slice(eq + 1);
    }
    i += 2;
  } else {
    break;
  }
}

const cmdName = argv[i];
const cmdArgs = argv.slice(i + 1);

if (!cmdName) {
  console.error('Uso: node scripts/run.mjs [--cwd <dir>] [--env KEY=VAL] <comando> [args...]');
  process.exit(1);
}

const targetCwd = path.resolve(repoRoot, cwdRel);
const isWin = process.platform === 'win32';

let resolvedCmd = cmdName;
let resolvedArgs = cmdArgs;
let useShell = false;

if (cmdName === 'node') {
  resolvedCmd = process.execPath;
} else if (JS_BIN_MAP[cmdName] && fs.existsSync(JS_BIN_MAP[cmdName])) {
  resolvedCmd = process.execPath;
  resolvedArgs = [JS_BIN_MAP[cmdName], ...cmdArgs];
} else {
  const localBin = path.join(rootBinDir, isWin ? `${cmdName}.cmd` : cmdName);
  if (fs.existsSync(localBin)) {
    resolvedCmd = localBin;
    useShell = isWin;
  } else {
    useShell = isWin;
  }
}

const env = {
  ...process.env,
  ...extraEnv,
  PATH: `${rootBinDir}${path.delimiter}${process.env.PATH ?? ''}`,
};

const result = spawnSync(resolvedCmd, resolvedArgs, {
  cwd: targetCwd,
  env,
  stdio: 'inherit',
  shell: useShell,
});

if (result.error) {
  console.error(`Error ejecutando "${cmdName}" en "${cwdRel}":`, result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
