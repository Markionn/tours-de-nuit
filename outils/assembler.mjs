// node outils/assembler.mjs index.html kb.json temps.json sortie/
// Part de la page de l'artefact « Tours de nuit » (index.html) et de sa base (collections kb et temps, {id: document}),
// et écrit sortie/paquet.json (pour chiffrer.mjs) et sortie/Tours de nuit.html (fichier autonome, à envoyer par e-mail).
// Ces fichiers contiennent des données lisibles : ne jamais les ajouter au dépôt.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
const [page, kb, temps, sortie] = process.argv.slice(2), lire = async (f) => readFile(f, 'utf8');
const une = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('attendu une seule fois : ' + a.slice(0, 80)); return s.replace(a, () => b); };
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;'), json = (o) => attr(JSON.stringify(o).replace(/<\//g, '<\\/'));
const K = Object.entries(JSON.parse(await lire(kb))).map(([id, d]) => ({id, ...d}));
const H = Object.fromEntries(Object.entries(JSON.parse(await lire(temps))).sort(([a], [b]) => a < b ? -1 : 1).map(([d, v]) => [d, Object.fromEntries(v.l.map((x) => [x.nom, Object.fromEntries(['tot', 'km', 'cam', 'mag'].filter((a) => a in x).map((a) => [a, x[a]]))]))]));
let s = await lire(page);
s = une(s, 'const SD=[]', 'const SD=' + json(K)); // nuits et notes de l'Analyse
s = une(s, 'let H0={}', 'let H0=' + json(H)); // temps de route des chauffeurs
s = une(s, '<link rel="artifact-thumbnail" href="thumb.png"><meta property="og:image" content="thumb.png">', '');
s = s.replace('<script>', '<script>window.__seul=1;'); // pas de base Claude à attendre
await mkdir(sortie, {recursive: true}); await writeFile(sortie + '/Tours de nuit.html', s);
const appli = s.replaceAll('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.', 'pdf/pdf.');
await writeFile(sortie + '/paquet.json', JSON.stringify({page: appli, maj: new Date().toISOString()}));
console.log(K.length, 'fiches,', Object.keys(H).length, 'nuits de temps,', Math.round(s.length / 1e4) / 100, 'Mo');
