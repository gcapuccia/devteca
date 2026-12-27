// Prende el panel en segundo plano, sin consola, y lo abre en el navegador.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4777, URL_ = `http://localhost:${PORT}`;
const MIO = process.env.MI_ALBUM || path.join(os.homedir(), '.mi-album');
const LOG = path.join(MIO, 'registro.txt');

const responde = async () => { try { const r = await fetch(URL_ + '/api/hola', { signal: AbortSignal.timeout(1500) }); return (await r.json()).app === 'mi-album'; } catch { return false; } };
function mostrar(x) {
  if (process.argv.includes('--sin-navegador')) return console.log(x);
  const [exe, args] = process.platform === 'win32' ? ['rundll32.exe', ['url.dll,FileProtocolHandler', x]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [x]];
  const h = spawn(exe, args, { detached: true, stdio: 'ignore' }); h.on('error', () => console.log(x)); h.unref();
}

let ok = await responde();
if (!ok) {
  fs.mkdirSync(MIO, { recursive: true });
  const log = fs.openSync(LOG, 'w');
  spawn(process.execPath, [path.join(HERE, 'server.mjs')], { cwd: MIO, detached: true, windowsHide: true, stdio: ['ignore', log, log] }).unref();
  for (let i = 0; i < 40 && !ok; i++) { await new Promise(r => setTimeout(r, 250)); ok = await responde(); }
}
if (ok) mostrar(URL_);
else { fs.appendFileSync(LOG, `\nEl panel no pudo arrancar en ${URL_}. Si otro programa usa ese puerto, cerralo y probá de nuevo.\n`); mostrar(LOG); process.exitCode = 1; }
