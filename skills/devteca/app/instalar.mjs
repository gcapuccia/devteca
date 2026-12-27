#!/usr/bin/env node
// Copia el programa a ~/.devteca/app y crea el acceso directo. Con --quitar lo desinstala sin borrar tus datos.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), HOME = os.homedir();
const MIO = process.env.DEVTECA || path.join(HOME, '.devteca'), APP = path.join(MIO, 'app');
const PORT = Number(process.env.PORT) || 4777, NOMBRE = 'Devteca';
const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const NODE = process.execPath, ABRIR = path.join(APP, 'abrir.mjs');
if (Number(process.versions.node.split('.')[0]) < 18) { console.error('Hace falta Node.js 18 o más nuevo: https://nodejs.org'); process.exit(1); }

const ps = (script, env) => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;" + script], { env: { ...process.env, ...env }, encoding: 'utf8', windowsHide: true }).trim();
const escritorio = () => {
  if (process.env.DEVTECA_ESCRITORIO) return process.env.DEVTECA_ESCRITORIO;
  if (WIN) return ps("[Environment]::GetFolderPath('Desktop')");
  if (!MAC) try { return execFileSync('xdg-user-dir', ['DESKTOP'], { encoding: 'utf8' }).trim(); } catch {}
  return path.join(HOME, 'Desktop');
};
const acceso = () => path.join(escritorio(), NOMBRE + (WIN ? '.lnk' : MAC ? '.app' : '.desktop'));

function crearAcceso() {
  const f = acceso(); fs.mkdirSync(path.dirname(f), { recursive: true });
  if (WIN) {
    // conhost --headless evita que aparezca la ventana de la consola.
    ps(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:A_LNK);$s.TargetPath="$env:SystemRoot\\System32\\conhost.exe";$s.Arguments='--headless "'+$env:A_NODE+'" "'+$env:A_ABRIR+'"';$s.WorkingDirectory=$env:A_DIR;$s.IconLocation=$env:A_ICO;$s.Description='Panel de proyectos, skills y plugins';$s.Save()`,
      { A_LNK: f, A_NODE: NODE, A_ABRIR: ABRIR, A_DIR: MIO, A_ICO: path.join(APP, 'icono.ico') });
  } else if (MAC) {
    const c = path.join(f, 'Contents'); fs.mkdirSync(path.join(c, 'MacOS'), { recursive: true });
    fs.writeFileSync(path.join(c, 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>CFBundleName</key><string>${NOMBRE}</string><key>CFBundleIdentifier</key><string>local.devteca</string><key>CFBundleExecutable</key><string>abrir</string><key>CFBundlePackageType</key><string>APPL</string><key>LSUIElement</key><true/></dict></plist>\n`);
    fs.writeFileSync(path.join(c, 'MacOS', 'abrir'), `#!/bin/sh\nexec "${NODE}" "${ABRIR}"\n`, { mode: 0o755 });
  } else fs.writeFileSync(f, `[Desktop Entry]\nType=Application\nName=${NOMBRE}\nExec="${NODE}" "${ABRIR}"\nTerminal=false\n`, { mode: 0o755 });
  return f;
}
// Apaga la versión anterior para que arranque la nueva.
async function apagar() {
  const u = `http://localhost:${PORT}`;
  try {
    if ((await (await fetch(u + '/api/hola', { signal: AbortSignal.timeout(1500) })).json()).app !== 'devteca') return;
    await fetch(u + '/api/apagar', { method: 'POST', headers: { 'content-type': 'application/json', origin: u }, body: '{}' });
    await new Promise(r => setTimeout(r, 800));
  } catch {}
}

await apagar();
if (process.argv.includes('--quitar')) {
  fs.rmSync(acceso(), { recursive: true, force: true }); fs.rmSync(APP, { recursive: true, force: true });
  console.log(`Desinstalado. Tus notas y resúmenes siguen en ${MIO}; si no los querés, borrá esa carpeta.`);
} else {
  if (path.resolve(HERE) !== path.resolve(APP)) { fs.rmSync(APP, { recursive: true, force: true }); fs.cpSync(HERE, APP, { recursive: true }); }
  const f = crearAcceso();
  console.log(`Listo. Acceso directo: ${f}\nTus datos se guardan en: ${MIO}`);
  if (!fs.existsSync(path.join(MIO, 'auto.json'))) console.log(`\nFalta elegir: ¿querés que los resúmenes se actualicen solos una vez por día? Gasta tokens de tu plan, solo si hay chats nuevos.\n  Sí: node "${path.join(APP, 'auto.mjs')}" on\n  No: node "${path.join(APP, 'auto.mjs')}" off`);
  if (!process.argv.includes('--sin-abrir')) await import('./abrir.mjs');
}
