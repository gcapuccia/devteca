// Busca una foto por proyecto, una sola vez: web publicada, imagen del repo o index.html. No usa tokens.
// El servidor lo corre aparte y le pasa los proyectos por la entrada estándar: [{ id, ruta, web, actividad }]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MIO } from './leer-chats.mjs';

const LISTA = path.join(MIO, 'fotos.json');
export const CARPETA = path.join(MIO, 'fotos');
const DIA = 864e5, MAX = 8e6;
export const leerFotos = () => { try { return JSON.parse(fs.readFileSync(LISTA, 'utf8')); } catch { return {}; } };
export function anotar(id, cambio) {
  fs.mkdirSync(CARPETA, { recursive: true });
  const l = leerFotos(), viejo = l[id]?.archivo; l[id] = { ...l[id], ...cambio };
  fs.writeFileSync(LISTA + '.tmp', JSON.stringify(l, null, 2)); fs.renameSync(LISTA + '.tmp', LISTA);
  if (viejo && viejo !== l[id].archivo) fs.rmSync(path.join(CARPETA, path.basename(viejo)), { force: true });
  return l[id];
}
const nuevoArchivo = (id, ext) => crypto.createHash('sha1').update(id).digest('hex').slice(0, 12) + '-' + Date.now() + ext;
export function subir(id, datos) {
  const b = Buffer.from(String(datos).replace(/^data:image\/jpeg;base64,/, ''), 'base64');
  if (b.length < 100 || b.length > MAX || b[0] !== 0xff || b[1] !== 0xd8) throw new Error('No pude leer esa imagen.');
  const archivo = nuevoArchivo(id, '.jpg'); fs.mkdirSync(CARPETA, { recursive: true }); fs.writeFileSync(path.join(CARPETA, archivo), b);
  return anotar(id, { archivo, de: 'La subiste vos', cuando: Date.now(), quitada: false, repetir: false, error: '' });
}
// Sin foto se vuelve a intentar solo si el proyecto cambió, y como mucho una vez por día.
export const falta = (f, actividad) => !f || f.repetir || (!f.archivo && !f.quitada && f.actividad !== actividad && Date.now() - (f.intento || 0) > DIA);

const correr = (exe, args, timeout = 1e4) => new Promise(r => execFile(exe, args, { timeout, windowsHide: true, maxBuffer: 1 << 22 }, (e, o) => r(e ? '' : o.trim())));
const json = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };

function navegador() {
  const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const l = process.platform === 'win32' ? ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe'].flatMap(x => pf.map(d => path.join(d, x)))
    : process.platform === 'darwin' ? ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].map(n => `/Applications/${n}.app/Contents/MacOS/${n}`)
    : (process.env.PATH || '').split(':').flatMap(d => ['google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge'].map(n => path.join(d, n)));
  return l.find(x => fs.existsSync(x));
}
async function capturar(id, url) {
  const exe = navegador(); if (!exe) throw new Error('Para sacar la foto hace falta Chrome, Edge o Brave.');
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'devteca-')), archivo = nuevoArchivo(id, '.png'), destino = path.join(CARPETA, archivo);
  fs.mkdirSync(CARPETA, { recursive: true });
  try {
    await correr(exe, ['--headless=new', '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars', '--window-size=1280,800', '--virtual-time-budget=9000', '--user-data-dir=' + perfil, '--screenshot=' + destino, url], 45e3);
    for (let i = 0; i < 8 && !fs.existsSync(destino); i++) await new Promise(r => setTimeout(r, 500));
    // Una página en blanco pesa muy poco: no sirve de foto.
    if (!fs.existsSync(destino) || fs.statSync(destino).size < 1e4) { fs.rmSync(destino, { force: true }); return null; }
    return archivo;
  } finally { try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {} }
}
async function responde(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(12e3), headers: { accept: 'text/html' } });
    // Una web protegida manda al login de Vercel: esa foto no sirve.
    return r.ok && /html/.test(r.headers.get('content-type') || '') && new URL(r.url).hostname !== 'vercel.com';
  } catch { return false; }
}
const limpia = u => { try { const x = new URL(/^https?:\/\//.test(u) ? u : (/^(localhost|127\.|192\.168\.|10\.)/.test(u) ? 'http://' : 'https://') + u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };

async function webs(p) {
  const out = [p.web, json(path.join(p.ruta, 'package.json')).homepage];
  if (fs.existsSync(path.join(p.ruta, '.git'))) {
    const m = (await correr('git', ['-C', p.ruta, 'remote', 'get-url', 'origin'])).match(/github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
    if (m) {
      // gh ve también los repos privados; sin gh, la API pública alcanza para los públicos.
      let h = await correr('gh', ['api', `repos/${m[1]}/${m[2]}`, '--jq', '.homepage // ""']);
      if (!h) try { const r = await fetch(`https://api.github.com/repos/${m[1]}/${m[2]}`, { signal: AbortSignal.timeout(8e3) }); if (r.ok) h = (await r.json()).homepage; } catch {}
      out.push(h);
    }
  }
  let readme = ''; try { readme = fs.readFileSync(path.join(p.ruta, 'README.md'), 'utf8'); } catch {}
  out.push(readme.match(/https?:\/\/[\w.-]+\.(?:vercel\.app|netlify\.app|github\.io|pages\.dev|web\.app)[\w/.-]*/)?.[0]);
  return [...new Set(out.filter(Boolean).map(limpia).filter(Boolean))];
}
function imagen(ruta) {
  for (const d of ['', 'docs', 'screenshots', '.github', 'assets', 'public', 'static', 'images', 'img']) {
    let l = []; try { l = fs.readdirSync(path.join(ruta, d)); } catch { continue; }
    const f = l.filter(x => /^(screenshot|captura|portada|preview|cover|og|opengraph)([-_ .\d].*|image.*)?\.(png|jpe?g|webp)$/i.test(x)).map(x => path.join(ruta, d, x)).find(x => { const s = fs.statSync(x); return s.isFile() && s.size > 1e4 && s.size < MAX; });
    if (f) return f;
  }
}
export async function buscar(p) {
  const base = { cuando: Date.now(), quitada: false, repetir: false, error: '' };
  for (const u of await webs(p)) if (await responde(u)) { const archivo = await capturar(p.id, u); if (archivo) return anotar(p.id, { ...base, archivo, de: 'Tomada de ' + new URL(u).host }); }
  const img = imagen(p.ruta);
  if (img) { const archivo = nuevoArchivo(p.id, path.extname(img).toLowerCase()); fs.mkdirSync(CARPETA, { recursive: true }); fs.copyFileSync(img, path.join(CARPETA, archivo)); return anotar(p.id, { ...base, archivo, de: 'Imagen del proyecto: ' + path.relative(p.ruta, img) }); }
  const html = path.join(p.ruta, 'index.html');
  if (fs.existsSync(html) && !fs.existsSync(path.join(p.ruta, 'package.json'))) { const archivo = await capturar(p.id, pathToFileURL(html).href); if (archivo) return anotar(p.id, { ...base, archivo, de: 'Tomada de index.html' }); }
  return anotar(p.id, { repetir: false, intento: Date.now(), actividad: p.actividad, error: p.web ? 'No pude abrir ' + p.web : '' });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  let raw = ''; for await (const c of process.stdin) raw += c;
  for (const p of JSON.parse(raw)) try { const f = await buscar(p); console.log(p.id, '→', f.archivo ? f.de : 'sin foto'); } catch (e) { anotar(p.id, { repetir: false, intento: Date.now(), actividad: p.actividad, error: e.message }); console.log(p.id, '→', e.message); }
}
