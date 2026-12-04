import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const platform = (process.argv[2] || '').toLowerCase();

if (platform !== 'android' && platform !== 'ios') {
  console.error('Uso: node scripts/install-app.mjs <android|ios>');
  process.exit(1);
}

if (platform === 'android') {
  const androidDir = path.join(repoRoot, 'apps', 'android');
  const apks = fs.existsSync(androidDir)
    ? fs
        .readdirSync(androidDir)
        .filter((f) => f.toLowerCase().endsWith('.apk'))
        .sort((a, b) => (a.startsWith('config.') ? 1 : 0) - (b.startsWith('config.') ? 1 : 0) || a.localeCompare(b))
        .map((f) => path.join(androidDir, f))
    : [];

  if (apks.length === 0) {
    console.error(
      [
        'No se encontraron archivos .apk en apps/android/.',
        'Pegá allí el APK universal (1 archivo .apk) o los Split APKs de SportClub (com.muvinai.carnet2.apk + config.*.apk),',
        'o instalá SportClub directamente desde Google Play en tu emulador/dispositivo.',
      ].join('\n'),
    );
    process.exit(1);
  }

  const args = apks.length === 1 ? ['install', '-r', apks[0]] : ['install-multiple', '-r', ...apks];
  console.log(`Instalando ${apks.length} archivo(s) APK en Android vía: adb ${args[0]} ...`);
  const res = spawnSync('adb', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.error) {
    console.error('Error ejecutando adb:', res.error.message);
    process.exit(1);
  }
  process.exit(res.status ?? 1);
}

if (platform === 'ios') {
  if (process.platform !== 'darwin') {
    console.error(
      [
        'La instalación y ejecución de binarios iOS requiere macOS con Xcode / CoreSimulator (xcrun simctl).',
        'En macOS, pegá el build de simulador (.app) en apps/ios/ y volvé a ejecutar: npm run mobile:install:ios',
        'Para dispositivo físico iOS, instalá SportClub desde App Store (id1583613615 — bundleId: com.muvinai.carnet).',
      ].join('\n'),
    );
    process.exit(1);
  }

  const iosDir = path.join(repoRoot, 'apps', 'ios');
  const entries = fs.existsSync(iosDir) ? fs.readdirSync(iosDir) : [];
  const appBundle = entries.find((f) => f.toLowerCase().endsWith('.app'));
  const ipaFile = entries.find((f) => f.toLowerCase().endsWith('.ipa'));

  if (appBundle) {
    const targetPath = path.join(iosDir, appBundle);
    console.log(`Instalando ${appBundle} en iOS Simulator activo vía xcrun simctl...`);
    const res = spawnSync('xcrun', ['simctl', 'install', 'booted', targetPath], { stdio: 'inherit' });
    if (res.error) {
      console.error('Error ejecutando xcrun simctl:', res.error.message);
      process.exit(1);
    }
    process.exit(res.status ?? 1);
  }

  if (ipaFile) {
    console.error(
      [
        `Se detectó "${ipaFile}" en apps/ios/.`,
        'Los archivos .ipa están compilados para dispositivo físico (ARM64) y no se instalan en iOS Simulator.',
        'Instalá el .ipa en tu iPhone (vía Xcode Devices / Apple Configurator / devicectl) o colocá un build de simulador (.app) en apps/ios/.',
      ].join('\n'),
    );
    process.exit(1);
  }

  console.error(
    [
      'No se encontró un bundle .app en apps/ios/.',
      'Pegá allí el build de Xcode Simulator (.app) para com.muvinai.carnet, o instalá SportClub desde App Store (id1583613615).',
    ].join('\n'),
  );
  process.exit(1);
}

