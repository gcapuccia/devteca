// Muestra el final de los chats de Claude Code de cada proyecto para que una IA escriba los resúmenes. No manda nada a internet.
// Uso: node leer-chats.mjs [parte de la ruta] [--todos]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HOME = os.homedir(), RAIZ = path.join(HOME, '.claude', 'projects');
const MIO = process.env.MI_ALBUM || path.join(HOME, '.mi-album');
const todos = process.argv.includes('--todos'), filtro = (process.argv.slice(2).find(a => !a.startsWith('--')) || '').toLowerCase();
let res = {}; try { res = JSON.parse(fs.readFileSync(path.join(MIO, 'resumenes.json'), 'utf8')); } catch {}
const plano = c => (typeof c === 'string' ? c : (c || []).filter(x => x.type === 'text').map(x => x.text).join(' ')).replace(/\s+/g, ' ').trim();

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
    if (!cwd || !respuestas.length || !fs.existsSync(cwd)) continue;
    const k = path.resolve(cwd), l = proyectos.get(k) || []; l.push({ titulo, ultima, pedidos, final: respuestas.at(-1) }); proyectos.set(k, l);
  }
}
let n = 0;
for (const [ruta, chats] of proyectos) {
  const previo = res[ruta] || res[path.basename(ruta)], hasta = Math.max(...chats.map(c => c.ultima));
  if (ruta === path.resolve(HOME) || !ruta.toLowerCase().includes(filtro) || (!todos && previo && previo.hasta >= hasta)) continue;
  n++; console.log(`\n##### PROYECTO ${JSON.stringify(ruta)}\nhasta: ${hasta}`);
  if (previo) console.log('resumen anterior: ' + JSON.stringify(previo));
  for (const c of chats.sort((a, b) => b.ultima - a.ultima).slice(0, 4)) console.log(`\n--- Chat: ${c.titulo || 'sin título'} (${c.ultima ? new Date(c.ultima).toISOString().slice(0, 10) : 'sin fecha'})\nPedidos:\n${c.pedidos.slice(-12).map(x => '  - ' + x).join('\n')}\nCómo terminó: ${c.final.slice(0, 2000)}`);
}
console.log(n ? `\n${n} proyectos para resumir.` : 'Los resúmenes están al día.');
