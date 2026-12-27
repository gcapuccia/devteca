// Muestra el final de los chats de Claude Code de cada proyecto para que una IA escriba los resúmenes. No manda nada a internet.
// Uso: node leer-chats.mjs [parte de la ruta] [--todos]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HOME = os.homedir(), RAIZ = path.join(HOME, '.claude', 'projects');
export const MIO = process.env.DEVTECA || path.join(HOME, '.devteca');
export const RESUMENES = path.join(MIO, 'resumenes.json');
const plano = c => (typeof c === 'string' ? c : (c || []).filter(x => x.type === 'text').map(x => x.text).join(' ')).replace(/\s+/g, ' ').trim();
// Las claves viejas pueden ser el nombre de la carpeta; las nuevas son la ruta completa.
export const esClaveDe = (k, ruta) => [ruta.toLowerCase(), path.basename(ruta).toLowerCase()].includes(k.toLowerCase());

// Proyectos con chats más nuevos que su resumen, del más reciente al más viejo.
export function pendientes({ todos = false, filtro = '' } = {}) {
  let res = {}; if (fs.existsSync(RESUMENES)) res = JSON.parse(fs.readFileSync(RESUMENES, 'utf8').replace(/^\uFEFF/, ''));
  let mudados = {}; try { mudados = JSON.parse(fs.readFileSync(path.join(MIO, 'config.json'), 'utf8').replace(/^\uFEFF/, '')).mudados || {}; } catch {}
  mudados = new Map(Object.entries(mudados).map(([v, n]) => [path.resolve(v).toLowerCase(), path.resolve(n)]));
  const proyectos = new Map();
  for (const d of fs.existsSync(RAIZ) ? fs.readdirSync(RAIZ) : []) {
    const dir = path.join(RAIZ, d); if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.jsonl'))) {
      let cwd = '', titulo = '', ultima = 0; const pedidos = [], respuestas = [];
      for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
        let j; try { j = JSON.parse(l); } catch { continue; }
        cwd ||= j.cwd || ''; titulo = j.customTitle || j.aiTitle || titulo; ultima = Math.max(ultima, Date.parse(j.timestamp) || 0);
        if (j.isSidechain || j.isMeta) continue;
        const t = plano(j.message?.content); if (!t) continue;
        if (j.type === 'assistant') respuestas.push(t);
        else if (j.type === 'user' && !t.startsWith('<') && !t.startsWith('This session is being continued')) pedidos.push(t.slice(0, 200));
      }
      if (!cwd || !respuestas.length) continue;
      const ruta = mudados.get(path.resolve(cwd).toLowerCase()) || path.resolve(cwd), k = ruta.toLowerCase();
      if (k === path.resolve(HOME).toLowerCase() || /[\\/](appdata|library|worktrees)[\\/]/.test(k) || !fs.existsSync(ruta)) continue;
      const p = proyectos.get(k) || { ruta, chats: [] }; p.chats.push({ titulo, ultima, pedidos: pedidos.slice(-12), final: respuestas.at(-1).slice(0, 2000) }); proyectos.set(k, p);
    }
  }
  return [...proyectos.values()].map(p => {
    p.chats.sort((a, b) => b.ultima - a.ultima); p.hasta = p.chats[0].ultima;
    const clave = Object.keys(res).find(k => k.toLowerCase() === p.ruta.toLowerCase()) || Object.keys(res).find(k => esClaveDe(k, p.ruta));
    p.previo = clave ? res[clave] : null; return p;
  }).filter(p => p.ruta.toLowerCase().includes(filtro.toLowerCase()) && (todos || !p.previo || !(p.previo.hasta >= p.hasta))).sort((a, b) => b.hasta - a.hasta);
}
export const contar = (p, max = 4) => p.chats.slice(0, max).map(c => `--- Chat: ${c.titulo || 'sin título'} (${c.ultima ? new Date(c.ultima).toISOString().slice(0, 10) : 'sin fecha'})\nPedidos:\n${c.pedidos.map(x => '  - ' + x).join('\n')}\nCómo terminó: ${c.final}`).join('\n\n');

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const l = pendientes({ todos: process.argv.includes('--todos'), filtro: process.argv.slice(2).find(a => !a.startsWith('--')) });
  for (const p of l) console.log(`\n##### PROYECTO ${JSON.stringify(p.ruta)}\nhasta: ${p.hasta}\n${p.previo ? 'resumen anterior: ' + JSON.stringify(p.previo) + '\n' : ''}\n${contar(p)}`);
  console.log(l.length ? `\n${l.length} proyectos para resumir.` : 'Los resúmenes están al día.');
}
