// Panel local: lee tus carpetas y muestra proyectos, skills y plugins. Sin dependencias.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as auto from './auto.mjs';
import * as foto from './foto.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4777;
const HOME = os.homedir();
const CLAUDE = path.join(HOME, '.claude');
// Lo de cada persona vive acá, separado del programa: al actualizar no se toca.
const MIO = process.env.DEVTECA || path.join(HOME, '.devteca');
const DATOS = path.join(MIO, 'datos.json');
const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const ESTADOS = ['', 'en-marcha', 'pausado', 'terminado', 'idea'];

const json = (f, def = {}) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch { return def; } };
const text = (f) => { try { return fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''); } catch { return ''; } };
const dirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory() || e.isSymbolicLink()).map(e => e.name); } catch { return []; } };
const exists = (p) => fs.existsSync(p);
const mtime = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return 0; } };
const key = (p) => path.resolve(p).toLowerCase();
const lanzar = (exe, args, env = process.env) => { const h = spawn(exe, args, { detached: true, stdio: 'ignore', env }); h.on('error', () => {}); h.unref(); };
const abrirAlgo = (x) => WIN ? lanzar('rundll32.exe', ['url.dll,FileProtocolHandler', x]) : lanzar(MAC ? 'open' : 'xdg-open', [x]);

function frontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const out = {}, lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^[|>][+-]?$/.test(v) || v === '') {
      const block = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1] === '')) block.push(lines[++i].trim());
      v = block.join(' ').trim();
    } else if (/^".*"$/.test(v)) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
    else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    out[kv[1]] = v;
  }
  return out;
}

const matches = (pat, name) => pat === '*' || (pat.endsWith('*') ? name.startsWith(pat.slice(0, -1)) : pat === name);
// El nombre exacto gana sobre los comodines.
function familyOf(cat, name) {
  return (cat.familias.find(f => f.skills.includes(name)) || cat.familias.find(f => f.skills.some(p => matches(p, name))))?.id;
}

function skillsIn(dir) {
  return dirs(dir).filter(n => exists(path.join(dir, n, 'SKILL.md'))).map(n => {
    const fm = frontmatter(text(path.join(dir, n, 'SKILL.md')));
    return { name: n, original: fm.description || '', ruta: path.join(dir, n), instalada: mtime(path.join(dir, n)) };
  });
}
function commandsIn(dir) {
  try {
    return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => ({
      name: f.slice(0, -3), original: frontmatter(text(path.join(dir, f))).description || '', ruta: dir, instalada: mtime(path.join(dir, f)), comando: true }));
  } catch { return []; }
}

function scanPlugins(cat) {
  const out = [], on = json(path.join(CLAUDE, 'settings.json')).enabledPlugins || {};
  const make = (id, dir, extra) => {
    const m = json(path.join(dir, '.claude-plugin', 'plugin.json')), nombre = id.split('@')[0], c = cat.plugins[nombre] || {};
    const seen = new Set();
    const skills = [...skillsIn(path.join(dir, 'skills')), ...commandsIn(path.join(dir, 'commands'))].filter(s => !seen.has(s.name) && seen.add(s.name));
    return { id: 'plugin:' + id, nombre, version: m.version || '', que: c.que || m.description || '', dibujo: c.dibujo || 'enchufe', ruta: dir, skills, ...extra };
  };
  for (const [id, installs] of Object.entries(json(path.join(CLAUDE, 'plugins', 'installed_plugins.json')).plugins || {})) {
    if (!installs.length) continue;
    const user = installs.some(i => i.scope === 'user');
    const enProyectos = installs.filter(i => i.projectPath).map(i => {
      const loc = { ...json(path.join(i.projectPath, '.claude', 'settings.json')).enabledPlugins, ...json(path.join(i.projectPath, '.claude', 'settings.local.json')).enabledPlugins };
      return { nombre: path.basename(i.projectPath), activo: loc[id] === true };
    });
    out.push(make(id, installs.at(-1).installPath, { global: user, activo: user && on[id] === true, origen: 'Instalado en esta compu', enProyectos }));
  }
  const synced = path.join(CLAUDE, 'plugins', 'synced');
  for (const b of dirs(synced)) for (const d of dirs(path.join(synced, b))) {
    if (!exists(path.join(synced, b, d, '.claude-plugin', 'plugin.json'))) continue;
    out.push(make(d.split('~')[0], path.join(synced, b, d), { global: true, activo: true, origen: 'De tu cuenta de Claude', enProyectos: [] }));
  }
  return out;
}

function scanSkills(cat, plugins) {
  const lock = json(path.join(HOME, '.agents', '.skill-lock.json')).skills || {};
  const list = [], add = (s, origen, tipo, llamada, plugin) => list.push({
    id: `skill:${tipo}:${plugin || ''}:${s.name}`, nombre: s.name, que: cat.skills[s.name] || '', original: s.original,
    familia: familyOf(cat, s.name), origen, tipo, llamada: '/' + llamada, ruta: s.ruta, instalada: s.instalada });
  for (const s of skillsIn(path.join(CLAUDE, 'skills'))) add(s, lock[s.name]?.source || 'Agregada a mano', 'propia', s.name);
  for (const s of commandsIn(path.join(CLAUDE, 'commands'))) add(s, 'Comando tuyo', 'comando', s.name);
  const synced = path.join(CLAUDE, 'skills', 'synced');
  for (const b of dirs(synced)) for (const s of skillsIn(path.join(synced, b))) add(s, 'Tu cuenta de Claude', 'cuenta', 'anthropic-skills:' + s.name);
  const ya = new Set(list.map(s => s.nombre));
  for (const [d, pre] of [['.agents', '/'], ['.codex', '$']]) for (const s of skillsIn(path.join(HOME, d, 'skills'))) {
    if (ya.has(s.name)) continue;
    ya.add(s.name); add(s, 'Otras IA (' + d + ')', 'otra', s.name); list.at(-1).llamada = pre + s.name;
  }
  for (const p of plugins) if (p.activo) for (const s of p.skills) add(s, 'Plugin ' + p.nombre, 'plugin', `${p.nombre}:${s.name}`, p.nombre);
  return list;
}

const IGNORE = new Set(['node_modules', '.next', '.git', 'vendor', 'dist', 'desktop.ini', '.codegraph', '.claude', '.agents']);
function tech(p) {
  const t = [], pk = json(path.join(p, 'package.json')), d = { ...pk.dependencies, ...pk.devDependencies }, has = f => exists(path.join(p, f));
  if (has('artisan')) t.push('Laravel'); 
  if (d.next) t.push('Next.js'); else if (d.react) t.push('React');
  if (d.three) t.push('Three.js');
  if (d['@supabase/supabase-js']) t.push('Supabase');
  if (d['@capacitor/core']) t.push('Capacitor');
  if (d.remotion) t.push('Remotion');
  if (d['n8n-mcp']) t.push('n8n');
  if (has('project.godot') || dirs(p).some(x => exists(path.join(p, x, 'project.godot')))) t.push('Godot');
  if (has('pyproject.toml') || has('requirements.txt')) t.push('Python');
  if (has('Cargo.toml')) t.push('Rust');
  if (has('go.mod')) t.push('Go');
  if (!t.length && has('index.php')) t.push('PHP');
  if (!t.length && has('index.html')) t.push('HTML');
  if (d.vite && !t.includes('Laravel')) t.push('Vite');
  return t;
}
// Grupo y dibujo para los proyectos que nadie clasificó a mano.
const PISTAS = [[/gasto|ahorro|finan|budget/, 'chancho'], [/factur|presup|invoice/, 'factura'], [/tienda|shop|store|ecommerce/, 'tienda'], [/calend|agenda|turno/, 'calendario'], [/blog|docs?\b|curso|notas/, 'libro'], [/foto|image|photo/, 'camara'], [/viaje|travel/, 'avion'], [/auto|car\b/, 'auto'], [/job|trabajo|cv\b/, 'maletin'], [/chat|social/, 'globo'], [/dash|panel|admin|stats/, 'grafico'], [/brand|marca|design|diseño/, 'paleta']];
function clasificar(nombre, t) {
  const n = nombre.toLowerCase(), pista = PISTAS.find(([r]) => r.test(n))?.[1];
  if (t.includes('Godot') || /juego|game/.test(n)) return ['Juegos', 'joystick'];
  if (t.includes('Remotion') || /video|reel|clip/.test(n)) return ['Contenido y video', 'claqueta'];
  if (t.includes('n8n') || /\bbot|automat/.test(n)) return ['Automatización', 'nodos'];
  if (t.includes('Capacitor') || /mobile|android|ios\b/.test(n)) return ['Apps', 'celular'];
  if (t.includes('Three.js')) return ['Webs y sistemas', pista || 'cubo'];
  if (t.some(x => ['Laravel', 'Next.js', 'React', 'PHP', 'HTML', 'Vite', 'Supabase'].includes(x))) return ['Webs y sistemas', pista || 'capas'];
  return ['Otros', pista || (t.length ? 'engranaje' : 'caja')];
}
const git = (p, args) => new Promise(r => execFile('git', ['-C', p, ...args],
  { timeout: 8000, windowsHide: true, maxBuffer: 1 << 24, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } }, (e, out) => r(e ? null : out.trim())));

function readmeLine(p) {
  for (const f of ['README.md', 'readme.md']) {
    const l = text(path.join(p, f)).split(/\r?\n/).map(s => s.trim()).find(s => s.length > 30 && !/^[#<!\[`|>-]/.test(s));
    if (l) return l.replace(/[*_`]|\[([^\]]*)\]\([^)]*\)/g, '$1').slice(0, 220);
  }
  return '';
}

// La fecha del archivo de historial no sirve (se toca al limpiar o actualizar): uso la del último mensaje.
const cacheMsg = new Map();
function ultimoMensaje(f) {
  const st = fs.statSync(f), k = f + st.size;
  if (cacheMsg.has(k)) return cacheMsg.get(k);
  const n = Math.min(st.size, 1 << 18), buf = Buffer.alloc(n), fd = fs.openSync(f, 'r');
  try { fs.readSync(fd, buf, 0, n, st.size - n); } finally { fs.closeSync(fd); }
  const t = Date.parse([...buf.toString('utf8').matchAll(/"timestamp":"([^"]+)"/g)].at(-1)?.[1]) || 0;
  cacheMsg.set(k, t); return t;
}

// La app de Claude guarda una ficha por chat. Si cambia de lugar o de formato, el panel sigue andando sin chats.
function scanChats(mudados) {
  const out = new Map(), LOCAL = process.env.LOCALAPPDATA || '', ROAM = process.env.APPDATA || '';
  const bases = [...(LOCAL ? dirs(path.join(LOCAL, 'Claude-Data')).map(d => path.join(LOCAL, 'Claude-Data', d)) : []), ...(ROAM ? [path.join(ROAM, 'Claude')] : []), path.join(HOME, 'Library', 'Application Support', 'Claude'), path.join(HOME, '.config', 'Claude')].map(d => path.join(d, 'claude-code-sessions'));
  for (const b of bases) for (const c of dirs(b)) for (const o of dirs(path.join(b, c))) {
    const dir = path.join(b, c, o);
    let fs_ = []; try { fs_ = fs.readdirSync(dir); } catch {}
    for (const f of fs_.filter(f => /^local_[\w-]+\.json$/.test(f))) {
      const j = json(path.join(dir, f));
      if (!j.cwd || j.isArchived || !/^local_[\w-]+$/.test(j.sessionId || '')) continue;
      const k0 = key(j.originCwd || j.cwd), k = mudados.get(k0) || k0, l = out.get(k) || [];
      if (l.some(x => x.id === j.sessionId)) continue;
      l.push({ id: j.sessionId, titulo: j.title || 'Sin título', ultima: j.lastActivityAt || 0, nota: j.turnWrapUp?.description || '', espera: j.postTurnSummary?.needs_action || '' });
      out.set(k, l);
    }
  }
  for (const l of out.values()) l.sort((a, b) => b.ultima - a.ultima);
  return out;
}

// Sin carpetas elegidas, busco en los lugares habituales y me quedo con lo que parece un proyecto.
const HABITUALES = ['Projects', 'Proyectos', 'projects', 'proyectos', 'code', 'Code', 'dev', 'Developer', 'repos', 'source/repos', 'git', 'src', 'workspace', 'Documents/GitHub', 'Documents/Projects', 'Documents/Proyectos', 'Desktop/Proyectos'].map(d => path.join(HOME, d)).concat(WIN ? ['C:/laragon/www', 'C:/xampp/htdocs'] : []);
const pareceProyecto = p => ['.git', 'package.json', 'composer.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'project.godot', 'index.html', 'index.php', 'CLAUDE.md'].some(f => exists(path.join(p, f)));

async function scanProjects(cat, plugins) {
  // mudados: carpeta vieja → carpeta actual, para no perder los chats de un proyecto que cambió de lugar.
  const mudados = new Map(Object.entries(cat.mudados || {}).map(([v, n]) => [key(v), key(n)]));
  const slug = p => p.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
  const chats = scanChats(mudados), resumenes = new Map(Object.entries(json(path.join(MIO, 'resumenes.json'))).map(([k, v]) => [k.toLowerCase(), v]));
  const found = new Map(), ign = new Set([HOME, ...cat.ignorar].map(key));
  const add = p => { if (exists(p) && fs.statSync(p).isDirectory() && !ign.has(key(p)) && !/[\\/](appdata|library|worktrees)[\\/]/.test(key(p)) && !key(p).startsWith(key(os.tmpdir())) && !key(p).startsWith(key(MIO))) found.set(key(p), found.get(key(p)) || path.resolve(p)); };
  for (const r of cat.carpetas || HABITUALES) for (const d of dirs(r)) if (!d.startsWith('.') && (cat.carpetas || pareceProyecto(path.join(r, d)))) add(path.join(r, d));
  cat.sueltos.forEach(add);
  Object.keys(json(path.join(HOME, '.claude.json')).projects || {}).forEach(add);

  const sesiones = new Map();
  for (const d of dirs(path.join(CLAUDE, 'projects'))) {
    const dir = path.join(CLAUDE, 'projects', d);
    const ch = fs.readdirSync(dir).filter(f => f.endsWith('.jsonl'));
    if (ch.length) sesiones.set(d.toLowerCase(), { cantidad: ch.length, ultima: Math.max(...ch.map(f => ultimoMensaje(path.join(dir, f)))) });
  }

  return Promise.all([...found.values()].map(async p => {
    const carpeta = path.basename(p), c = cat.proyectos[p] || cat.proyectos[carpeta] || {}, t = tech(p), [grupo, dib] = clasificar(carpeta, t);
    let entries = []; try { entries = fs.readdirSync(p); } catch {}
    const isGit = exists(path.join(p, '.git'));
    const [log, st] = isGit ? await Promise.all([git(p, ['log', '-5', '--format=%ct%x09%s']), git(p, ['status', '--porcelain'])]) : [null, null];
    const commits = (log || '').split('\n').filter(Boolean).map(l => { const [t, ...m] = l.split('\t'); return { fecha: Number(t) * 1000, mensaje: m.join('\t') }; });
    const varias = [p, ...[...mudados].filter(([, n]) => n === key(p)).map(([v]) => v)].map(x => sesiones.get(slug(x))).filter(Boolean);
    const ses = varias.length ? { cantidad: varias.reduce((n, x) => n + x.cantidad, 0), ultima: Math.max(...varias.map(x => x.ultima)) } : null;
    const archivos = Math.max(0, ...entries.filter(e => !IGNORE.has(e)).map(e => mtime(path.join(p, e))));
    const commit = commits[0]?.fecha || 0, ch = chats.get(key(p)) || [];
    const sk = [...new Set([...skillsIn(path.join(p, '.claude', 'skills')), ...commandsIn(path.join(p, '.claude', 'commands'))].map(s => s.name))].sort();
    return {
      id: 'proyecto:' + key(p), carpeta, ruta: p, nombre: c.nombre || carpeta, grupo: c.grupo || grupo, dibujo: c.dibujo || dib,
      que: c.que || readmeLine(p), tech: t, vacia: !entries.length, git: isGit,
      commit: commits[0] || null, commits, chats: ch, resumen: resumenes.get(p.toLowerCase()) || resumenes.get(carpeta.toLowerCase()) || null, sinGuardar: st == null ? null : st.split('\n').filter(Boolean).length,
      claude: ses || null, actividad: Math.max(commit, archivos, ses?.ultima || 0, ch[0]?.ultima || 0) || mtime(p), skills: sk,
      plugins: plugins.filter(x => x.enProyectos.some(e => e.activo && e.nombre.toLowerCase() === carpeta.toLowerCase())).map(x => x.nombre),
    };
  }));
}

const chatsDe = new Map();
// Las fotos se buscan en otro proceso, de a un proyecto por vez.
let buscandoFotos = false;
function buscarFotos(lista) {
  if (buscandoFotos || !lista.length) return;
  buscandoFotos = true;
  const h = spawn(process.execPath, [path.join(HERE, 'foto.mjs')], { cwd: HOME, stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true }), fin = () => { buscandoFotos = false; };
  h.on('error', fin); h.on('close', fin); h.stdin.on('error', () => {}); h.stdin.end(JSON.stringify(lista));
}
const rutas = new Map(); // solo se puede abrir lo que apareció en el último relevamiento
async function scan() {
  const base = json(path.join(HERE, 'catalogo.json')), fc = path.join(MIO, 'config.json'), mio = exists(fc) ? json(fc, null) : {};
  if (!mio) throw new Error('config.json tiene un error de formato. Revisá comas y comillas en ' + fc);
  const grupos = new Map([...(mio.grupos || []), ...base.grupos.filter(g => !(mio.grupos || []).some(x => x[0] === g[0]))]);
  const cat = { sueltos: [], ignorar: [], proyectos: {}, conectores: { lista: [] }, ...base, ...mio, grupos: [...grupos],
    familias: base.familias, skills: { ...base.skills, ...mio.skills }, plugins: { ...base.plugins, ...mio.plugins } };
  const plugins = scanPlugins(cat), skills = scanSkills(cat, plugins), proyectos = await scanProjects(cat, plugins);
  rutas.clear(); chatsDe.clear();
  for (const p of proyectos) chatsDe.set(p.id, new Set(p.chats.map(c => c.id)));
  for (const x of [...plugins, ...skills, ...proyectos]) rutas.set(x.id, x.ruta);
  const fotos = foto.leerFotos(), datos = json(DATOS), web = p => datos[p.id]?.web || (cat.proyectos[p.ruta] || cat.proyectos[p.carpeta])?.web || '';
  buscarFotos(proyectos.filter(p => !p.vacia && foto.falta(fotos[p.id], p.actividad)).sort((a, b) => b.actividad - a.actividad).map(p => ({ id: p.id, ruta: p.ruta, web: web(p), actividad: p.actividad })));
  for (const p of proyectos) { const f = fotos[p.id]; p.web = web(p); p.foto = f?.archivo ? { v: f.cuando, de: f.de } : null; p.fotoError = f?.error || ''; }
  return {
    buscandoFotos, hecho: Date.now(), proyectos, skills, grupos: cat.grupos, appClaude: APP_CLAUDE(), auto: auto.leer(),
    plugins: plugins.map(p => ({ ...p, skills: p.skills.map(s => s.name) })),
    familias: cat.familias.map(({ skills: _, ...f }) => f), conectores: cat.conectores,
    mcp: Object.keys(json(path.join(HOME, '.claude.json')).mcpServers || {}), datos: json(DATOS),
  };
}

// Sin la app de escritorio no hay enlaces claude://, así que el panel ofrece el comando de la terminal.
const APP_CLAUDE = () => WIN ? exists(path.join(process.env.LOCALAPPDATA || '', 'Claude-Data')) || exists(path.join(process.env.APPDATA || '', 'Claude'))
  : exists(path.join(HOME, 'Library', 'Application Support', 'Claude')) || exists(path.join(HOME, '.config', 'Claude'));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN' }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

// Los resúmenes corren en otro proceso para no trabar el panel.
function revisar() {
  if (!auto.toca()) return;
  auto.guardar({ corriendo: Date.now() });
  spawn(process.execPath, [path.join(HERE, 'auto.mjs'), 'correr'], { cwd: MIO, stdio: 'ignore', windowsHide: true }).on('error', () => {});
}

http.createServer(async (req, res) => {
  try {
    // Evita que otra página web le hable a este panel.
    if (!HOSTS.has(req.headers.host)) return send(res, 403, { error: 'Host no permitido' });
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET') {
      if (url.pathname === '/api/hola') return send(res, 200, { app: 'devteca' });
      if (url.pathname === '/foto') {
        const a = foto.leerFotos()[url.searchParams.get('id')]?.archivo, tipo = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }[path.extname(a || '')];
        const f = a && path.join(foto.CARPETA, path.basename(a));
        if (!tipo || !exists(f)) return send(res, 404, { error: 'Sin foto' });
        res.writeHead(200, { 'content-type': tipo, 'cache-control': 'private, max-age=31536000', 'x-content-type-options': 'nosniff' }); return res.end(fs.readFileSync(f));
      }
      if (url.pathname === '/api/todo') return send(res, 200, await scan());
      const f = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (!/^[\w-]+\.(html|js|css)$/.test(f) || !exists(path.join(HERE, 'public', f))) return send(res, 404, { error: 'No existe' });
      return send(res, 200, fs.readFileSync(path.join(HERE, 'public', f)), TYPES[path.extname(f)]);
    }
    if (req.method !== 'POST' || !HOSTS.has((req.headers.origin || '').replace('http://', '')) || !(req.headers['content-type'] || '').startsWith('application/json')) return send(res, 403, { error: 'Pedido no permitido' });
    let raw = ''; for await (const c of req) { raw += c; if (raw.length > (url.pathname === '/api/foto' ? 12e6 : 20000)) return send(res, 413, { error: 'Demasiado largo' }); }
    if (url.pathname === '/api/apagar') { send(res, 200, { ok: true }); return setTimeout(() => process.exit(0), 200); }
    if (url.pathname === '/api/auto') {
      const e = auto.cambiar(JSON.parse(raw).activo === true); send(res, 200, e); return revisar();
    }
    const b = JSON.parse(raw), ruta = rutas.get(b.id);
    if (!ruta) return send(res, 404, { error: 'No lo encuentro. Tocá Actualizar.' });
    if (url.pathname === '/api/chat') {
      const suyos = chatsDe.get(b.id);
      if (!suyos || (b.chat && !suyos.has(b.chat))) return send(res, 404, { error: 'No encuentro ese chat. Tocá Actualizar.' });
      const link = b.chat ? 'claude://claude.ai/epitaxy/' + b.chat : 'claude://code/new?folder=' + encodeURIComponent(ruta);
      abrirAlgo(link);
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/abrir') {
      const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
      if (b.con !== 'vscode') { if (WIN) lanzar('explorer.exe', [ruta]); else abrirAlgo(ruta); return send(res, 200, { ok: true }); }
      const code = WIN ? [path.join(process.env.LOCALAPPDATA || '', 'Programs'), process.env.ProgramFiles || ''].map(d => path.join(d, 'Microsoft VS Code', 'Code.exe')).find(exists)
        : MAC ? ['/Applications', path.join(HOME, 'Applications')].map(d => path.join(d, 'Visual Studio Code.app')).find(exists) : (process.env.PATH || '').split(':').map(d => path.join(d, 'code')).find(exists);
      if (!code) return send(res, 404, { error: 'No encontré VS Code en esta compu.' });
      if (MAC) lanzar('open', ['-a', code, ruta]); else lanzar(code, [ruta], env);
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/foto') {
      if (!b.id.startsWith('proyecto:')) return send(res, 400, { error: 'Solo los proyectos tienen foto.' });
      if (b.quitar) foto.anotar(b.id, { archivo: '', quitada: true, repetir: false, error: '' });
      else if (b.imagen) try { foto.subir(b.id, b.imagen); } catch (e) { return send(res, 400, { error: e.message }); }
      else {
        const w = String(b.web || '').trim().slice(0, 500), all = json(DATOS, null) ?? (exists(DATOS) ? null : {});
        if (!all) return send(res, 500, { error: 'datos.json está dañado; no lo piso.' });
        if (w) { all[b.id] = { ...all[b.id], web: w }; fs.mkdirSync(MIO, { recursive: true }); fs.writeFileSync(DATOS + '.tmp', JSON.stringify(all, null, 2)); fs.renameSync(DATOS + '.tmp', DATOS); }
        foto.anotar(b.id, { repetir: true, quitada: false, error: '' });
      }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/datos') {
      const all = json(DATOS, null) ?? (exists(DATOS) ? null : {});
      if (!all) return send(res, 500, { error: 'datos.json está dañado; no lo piso.' });
      const cur = { ...all[b.id] };
      if ('favorito' in b) cur.favorito = b.favorito === true;
      if ('estado' in b && ESTADOS.includes(b.estado)) cur.estado = b.estado;
      if ('nota' in b) cur.nota = String(b.nota).slice(0, 4000);
      all[b.id] = cur; fs.mkdirSync(MIO, { recursive: true });
      fs.writeFileSync(DATOS + '.tmp', JSON.stringify(all, null, 2)); fs.renameSync(DATOS + '.tmp', DATOS);
      return send(res, 200, cur);
    }
    send(res, 404, { error: 'No existe' });
  } catch (e) { console.error(e); if (!res.headersSent) send(res, 500, { error: e.message }); }
}).on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`El puerto ${PORT} ya está en uso: seguramente el panel ya está abierto.`); process.exit(0); }
  throw e;
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Panel listo en http://localhost:${PORT}`);
  setTimeout(revisar, 5000); setInterval(revisar, 10 * 6e4);
});
