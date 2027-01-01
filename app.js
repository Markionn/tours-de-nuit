import {creer, lire, ouvrir, chiffrer, dechiffrer, normaliser, empreinte, texte64, alea} from './coffre.js';
import MOTS from './mots.js';

const $ = (s) => document.querySelector(s), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const memo = (k, v) => { try { if (v === undefined) return localStorage.getItem('tours:' + k); if (v === null) localStorage.removeItem('tours:' + k); else localStorage.setItem('tours:' + k, v); } catch (e) { return null; } return v; };
const montrer = (vue, focus) => { document.querySelectorAll('[data-vue]').forEach((s) => { s.hidden = s.dataset.vue !== vue; }); if (focus) $(focus).focus(); };
const bulle = (t, bouton, faire) => {
  const b = $('#bulle'); b.textContent = t; b.hidden = false; clearTimeout(bulle.t);
  if (bouton) { const x = document.createElement('button'); x.type = 'button'; x.textContent = bouton; x.onclick = () => { b.hidden = true; faire(); }; b.append(x); }
  bulle.t = setTimeout(() => { b.hidden = true; }, bouton ? 20000 : 3200);
};
// avance réelle du téléchargement, de 0 à 1 : le bouton « Ouvrir » ou la ligne d'attente devient la barre
const avance = (x) => { document.documentElement.style.setProperty('--av', x.toFixed(3)); document.documentElement.classList.toggle('ac-av', x > 0 && x < 1); };
const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };

// clé gardée sur l'appareil, seulement si on l'a demandé (elle ne peut pas en être extraite)
const base = () => new Promise((ok, non) => { const r = indexedDB.open('tours', 1); r.onupgradeneeded = () => r.result.createObjectStore('cles'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const armoire = async (mode, f) => { try { const d = await base(); return await new Promise((ok, non) => { const t = d.transaction('cles', mode), r = f(t.objectStore('cles')); t.oncomplete = () => ok(r && r.result); t.onerror = () => non(t.error); }); } catch (e) { return null; } };

let cle = null, privee = null, dernier = null, version = '', garde = false;
const charger = async (f) => fetch(f, {cache: 'no-store'});

// ---------- créer le code
let mots = [], libre = false;
const tirer = () => { const n = new Uint16Array(alea(12).buffer); mots = [...n].map((x) => MOTS[x % 2048]); $('#mots').replaceChildren(...mots.map((m) => { const li = document.createElement('li'); li.textContent = m; return li; })); };
const versConfirmer = (l) => {
  libre = l; $('#phrase1').value = ''; $('#erreur1').textContent = '';
  $('#titre-confirmer').textContent = l ? 'Écris ta phrase' : 'Retape tes six mots';
  $('#aide-confirmer').textContent = l ? 'Au moins 5 mots, et rien de connu : pas de proverbe, pas de paroles, pas de nom de famille.' : 'Pour être sûr que tu les as bien gardés.';
  montrer('confirmer', '#phrase1');
};
$('#autre').onclick = tirer;
$('#copier-mots').onclick = async () => bulle(await copier(mots.join(' ')) ? "Copié. Colle-les dans Mots de passe, pas dans une conversation." : 'Copie impossible, note-les à la main.');
$('#notes').onclick = () => versConfirmer(false);
$('#mienne').onclick = () => versConfirmer(true);
$('#retour').onclick = () => montrer('choisir');
document.querySelectorAll('[data-voir]').forEach((b) => { b.onclick = () => { const i = $('#' + b.dataset.voir), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Cacher' : 'Voir'; b.setAttribute('aria-pressed', String(v)); }; });
const refuser = (champ, zone, texte) => { $(zone).textContent = texte; const c = $(champ).parentElement; c.classList.remove('non'); void c.offsetWidth; c.classList.add('non'); $(champ).focus(); };

$('#form-confirmer').onsubmit = async (e) => {
  e.preventDefault(); const p = $('#phrase1').value, n = normaliser(p), b = e.submitter || $('#form-confirmer .ac-fort');
  if (!libre && n !== normaliser(mots.join(' '))) return refuser('#phrase1', '#erreur1', "Ce ne sont pas les mêmes mots. Vérifie l'ordre.");
  if (libre && (new Set(n.split(' ')).size < 5 || n.length < 24)) return refuser('#phrase1', '#erreur1', 'Trop facile à deviner. Il faut au moins 5 mots différents.');
  b.classList.add('charge'); b.disabled = true;
  try { const t = await creer(p); memo('cle', t); mots = []; $('#mots').replaceChildren(); $('#phrase1').value = ''; voirCle(t); }
  catch (x) { refuser('#phrase1', '#erreur1', "Ça n'a pas marché sur ce navigateur. Essaie avec Safari ou Chrome à jour."); }
  b.classList.remove('charge'); b.disabled = false;
};

// ---------- envoyer la clé
const voirCle = (t) => { $('#cle').textContent = t; montrer('envoyer', '#copier-cle'); };
$('#copier-cle').onclick = async () => { const ok = await copier($('#cle').textContent), s = $('#copier-cle span'); s.textContent = ok ? 'Copiée' : 'Sélectionne le texte au-dessus'; setTimeout(() => { s.textContent = 'Copier la clé'; }, 2200); };
{ const b = $('#refaire'); let t; const refaire = () => { memo('cle', null); b.classList.remove('tenu'); tirer(); montrer('choisir'); };
  const debut = () => { b.classList.add('tenu'); t = setTimeout(refaire, 1200); }, fin = () => { clearTimeout(t); b.classList.remove('tenu'); };
  b.onpointerdown = debut; b.onpointerup = b.onpointerleave = b.onpointercancel = fin; b.oncontextmenu = (e) => e.preventDefault();
  b.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); debut(); } }; b.onkeyup = fin; }

// ---------- ouvrir
// l'outil tourne dans son propre cadre ; le menu ⋯ s'ajoute à son en-tête
const MENU = '<style>.ap-m{position:relative;flex:none}header .ap-b{min-width:44px;min-height:40px;padding:0;border:1px solid transparent;border-radius:999px;background:none;color:inherit;cursor:pointer;display:grid;place-items:center;transition:transform .28s cubic-bezier(.3,1.5,.5,1)}.ap-b:active{transform:scale(.94,.88)}.ap-b svg{width:24px;height:24px;fill:currentColor}.ap-b:focus-visible,.ap-l button:focus-visible{outline:2px solid currentColor;outline-offset:2px}.ap-l{position:absolute;z-index:50;right:0;top:calc(100% + 8px);display:grid;gap:2px;padding:6px;border-radius:14px;background:light-dark(#fff,#1a222d);color:light-dark(#16202c,#eef2f8);box-shadow:0 0 0 1px light-dark(#d9e0ea,#2d3947),0 18px 44px light-dark(#0a2c5a40,#0009);transform-origin:calc(100% - 22px) 0;transition:opacity .18s,transform .24s cubic-bezier(.2,.9,.3,1.1)}.ap-l[hidden]{display:none}@starting-style{.ap-l{opacity:0;transform:scale(.86)}}.ap-l button{min-height:46px;padding:0 16px;border:0;border-radius:10px;background:none;color:inherit;font:inherit;font-size:16px;font-weight:600;text-align:left;white-space:nowrap;cursor:pointer}.ap-v{margin:0;padding:8px 16px 6px;font-size:14px;line-height:1.3;color:light-dark(#465975,#a4b9d4);white-space:nowrap}.ap-v:empty{display:none}@media(hover:hover){.ap-l button:hover{background:light-dark(#eaf1fb,#243040)}}@media(max-width:480px){header{gap:4px!important;padding-left:10px!important;padding-right:4px!important}header .seg{flex:1 1 auto;min-width:0}header .seg button{font-size:14.5px!important;padding-left:8px!important;padding-right:8px!important}}</style><button type="button" class="ap-b" aria-label="Menu de l\'appli" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><div class="ap-l" role="menu" hidden><button type="button" role="menuitem" class="ap-md" data-ap="mode" hidden>Mode jour</button><button type="button" role="menuitem" data-ap="copie">Copier vers un autre appareil</button><button type="button" role="menuitem" data-ap="reprise">Reprendre une copie</button><button type="button" role="menuitem" data-ap="fermer">Verrouiller</button><p class="ap-v"></p></div>';
const poser = (paquet) => new Promise((ok, non) => {
  const racine = $('#racine'), f = document.createElement('iframe'); f.id = 'outil'; f.title = 'Tours de nuit'; f.allow = 'clipboard-read; clipboard-write'; f.srcdoc = paquet.page;
  const t = setTimeout(() => non(new Error('lent')), 30000);
  f.onload = () => {
    clearTimeout(t); const d = f.contentDocument, h = d && d.querySelector('header'); if (!h) return non(new Error('page'));
    const m = d.createElement('div'); m.className = 'ap-m'; m.innerHTML = MENU; h.append(m);
    if (paquet.maj) m.querySelector('.ap-v').textContent = 'Version du ' + new Date(paquet.maj).toLocaleString('fr-BE', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
    // la barre d'onglets de l'outil laisse la place au trait du bas de l'iPhone
    { const j = document.createElement('i'); j.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom)'; document.body.append(j); d.documentElement.style.setProperty('--bas', j.offsetHeight + 'px'); j.remove(); }
    const b = m.querySelector('.ap-b'), l = m.querySelector('.ap-l'), etat = (o) => { l.hidden = !o; b.setAttribute('aria-expanded', String(o)); if (o) l.querySelector('button').focus(); };
    // jour ou nuit : l'outil décide, l'appli prend la même teinte autour
    const w = f.contentWindow, md = m.querySelector('.ap-md'), teinte = () => { const c = d.documentElement.dataset.mode || ''; document.documentElement.dataset.mode = c; f.style.colorScheme = c; document.documentElement.style.setProperty('--fond', getComputedStyle(h).backgroundColor); document.querySelector('meta[name=theme-color]').content = w.__nuit && w.__nuit() ? '#07306b' : '#0050aa'; };
    new MutationObserver(teinte).observe(d.documentElement, {attributes: true, attributeFilter: ['data-mode']}); teinte();
    b.onclick = () => { if (w.__nuit) { md.hidden = false; md.textContent = w.__nuit() ? 'Mode jour' : 'Mode nuit'; } etat(l.hidden); }; d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !l.hidden) { etat(false); b.focus(); } });
    d.addEventListener('pointerdown', (e) => { if (!m.contains(e.target)) etat(false); }); f.contentWindow.addEventListener('blur', () => etat(false));
    l.onclick = (e) => { const q = e.target.dataset.ap; if (!q) return; etat(false); if (q === 'mode') w.__mets('autre'); else if (q === 'copie') copie(); else if (q === 'reprise') $('#reprise').click(); else verrouiller(); };
    ok();
  };
  racine.replaceChildren(f); racine.hidden = false;
});

// ---------- mémoire de l'appareil (nuits, chauffeurs, règles…) : copie chiffrée d'un appareil à l'autre
const A_MOI = /^(tmsNuit1|toursZones1|kbLocal1|kbSeed1|hist1|chf1|chfV|rmq1|gom1|resv1|att1|tx1|mch1|por1|quais1|quaisPlan1|quaisTiko1|rapNF|animFin|reel1|gemGem1|fusionTab|memMig_.*)$/;
const memoire = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (A_MOI.test(k)) o[k] = localStorage.getItem(k); } return o; };
async function copie() {
  try {
    const b = await chiffrer(cle.publique, new TextEncoder().encode(JSON.stringify({tours: 1, le: new Date().toISOString(), memoire: memoire()})));
    const j = new Date(), nom = `Tours de nuit ${j.getFullYear()}-${String(j.getMonth() + 1).padStart(2, '0')}-${String(j.getDate()).padStart(2, '0')}.tours`, fic = new File([b], nom, {type: 'application/octet-stream'});
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({files: [fic]})) { try { return await navigator.share({files: [fic]}); } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(fic), a = document.createElement('a'); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); bulle('Copie enregistrée');
  } catch (e) { console.error(e); bulle('La copie n\'a pas marché'); }
}
$('#reprise').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let o; try { o = JSON.parse(new TextDecoder().decode(await dechiffrer(privee, cle.publique, new Uint8Array(await f.arrayBuffer())))); if (o.tours !== 1) throw 0; } catch (x) { return bulle('Ce fichier n\'est pas une copie de cette appli'); }
  if (!confirm(`Remplacer ce qui est sur cet appareil par la copie du ${new Date(o.le).toLocaleString('fr-BE', {dateStyle: 'long', timeStyle: 'short'})} ?`)) return;
  const avant = memoire(); $('#racine').replaceChildren();
  try { Object.keys(avant).forEach((k) => localStorage.removeItem(k)); Object.entries(o.memoire).forEach(([k, v]) => { if (A_MOI.test(k)) localStorage.setItem(k, v); }); }
  catch (x) { Object.keys(memoire()).forEach((k) => localStorage.removeItem(k)); Object.entries(avant).forEach(([k, v]) => localStorage.setItem(k, v)); bulle('Pas assez de place, rien n\'a changé'); }
  await poser(dernier); bulle('Copie reprise');
};
// ---------- l'outil chiffré : gardé sur l'appareil, téléchargé seulement quand il a changé
// outil.json dit quelle version est en ligne (v : empreinte de outil.bin) ; outil.bin fait quelques Mo
const ETAGERE = 'outil-1', DELAI = 1500;
const fiche = async (ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch('outil.json?t=' + Date.now(), {cache: 'no-store', signal: c.signal}); if (!r.ok) throw new Error('fiche'); return await r.json(); } finally { clearTimeout(t); } };
const sortir = async (v) => { try { const r = v && await (await caches.open(ETAGERE)).match('outil-' + v); return r ? new Uint8Array(await r.arrayBuffer()) : null; } catch (e) { return null; } };
const ranger = async (v, b) => { try { const c = await caches.open(ETAGERE); await c.put('outil-' + v, new Response(b)); for (const k of await c.keys()) if (!k.url.endsWith('/outil-' + v)) await c.delete(k); memo('version', v); } catch (e) { /* sans étagère, on retéléchargera */ } };
const telecharger = async (f, voir) => {
  const c = new AbortController(); let t; const veille = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 15000); }; veille();
  try {
    const r = await fetch('outil.bin?v=' + f.v, {cache: 'no-store', signal: c.signal}); if (!r.ok) throw new Error('outil');
    const L = r.body.getReader(), morceaux = []; let n = 0;
    for (;;) { const {done, value} = await L.read(); if (done) break; morceaux.push(value); n += value.length; veille(); if (voir && f.taille) voir(Math.min(.99, n / f.taille)); }
    const b = new Uint8Array(n); let i = 0; for (const m of morceaux) { b.set(m, i); i += m.length; }
    if (texte64(await empreinte(b)) !== f.v) throw new Error('outil incomplet');
    await ranger(f.v, b); return b;
  } finally { clearTimeout(t); if (voir) voir(1); }
};
// avec une copie sur l'appareil, on n'attend jamais le réseau plus d'une seconde et demie
const trouver = async () => {
  const v = memo('version'), ici = await sortir(v); let f = null;
  try { f = await fiche(ici ? DELAI : 20000); } catch (e) { /* pas de réseau */ }
  if (ici && (!f || f.v === v)) return {b: ici, v, verifier: !f};
  if (!f) throw new Error('reseau');
  try { return {b: await telecharger(f, avance), v: f.v}; } catch (e) { if (ici) return {b: ici, v, verifier: true}; throw e; }
};
const paquetDe = async (b) => {
  let d = await dechiffrer(privee, cle.publique, b);
  if (d[0] === 0x1f && d[1] === 0x8b) d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return JSON.parse(new TextDecoder().decode(d));
};
// une version plus récente : on la prépare derrière, il choisit quand passer dessus (rien n'est perdu, tout est noté au fur et à mesure)
let encours = false;
const nouveaute = async () => {
  if (encours || !privee || !dernier) return; encours = true;
  try {
    const f = await fiche(8000);
    if (f.v !== version) { const p = await paquetDe(await telecharger(f)); version = f.v; bulle('Nouvelle version prête', 'Mettre à jour', async () => { dernier = p; await poser(p); bulle('À jour'); }); }
  } catch (e) { /* la version affichée reste bonne */ }
  encours = false;
};
const entrer = async (anime) => {
  const o = await trouver(), paquet = await paquetDe(o.b); version = o.v; memo('connu', '1'); memo('cle', null);
  const racine = document.documentElement, acc = $('#accueil'), poseTout = async () => { await poser(paquet); dernier = paquet; acc.hidden = true; };
  if (!anime || calme || !document.startViewTransition) { await poseTout(); }
  else { racine.classList.add('ac-vt'); const t = document.startViewTransition(poseTout); await t.ready.then(() => { const R = Math.hypot(innerWidth, innerHeight); racine.animate({clipPath: ['circle(0px at 50% 72%)', `circle(${R}px at 50% 72%)`]}, {duration: 700, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)'}); }).catch(() => {}); t.finished.finally(() => racine.classList.remove('ac-vt')); await t.updateCallbackDone; }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (o.verifier && navigator.onLine) setTimeout(nouveaute, 4000);
  if (!navigator.onLine && paquet.maj) bulle('Sans réseau, données du ' + new Date(paquet.maj).toLocaleDateString('fr-BE', {day: 'numeric', month: 'long'}));
};
$('#form-ouvrir').onsubmit = async (e) => {
  e.preventDefault(); const p = $('#phrase2').value, b = e.submitter || $('#form-ouvrir .ac-fort'); if (!p.trim()) return refuser('#phrase2', '#erreur2', 'Écris ta phrase.');
  $('#erreur2').textContent = ''; b.classList.add('charge'); b.disabled = true;
  try { privee = await ouvrir(cle, p); } catch (x) { privee = null; }
  if (!privee) { b.classList.remove('charge'); b.disabled = false; return refuser('#phrase2', '#erreur2', "Ce n'est pas la bonne phrase. Vérifie l'ordre des mots."); }
  try {
    garde = $('#rester').checked; $('#phrase2').value = '';
    if (garde) await armoire('readwrite', (s) => s.put({privee, cle: cle.texte}, 'cle')); else await armoire('readwrite', (s) => s.delete('cle'));
    await entrer(true);
  } catch (x) { console.error(x); refuser('#phrase2', '#erreur2', 'La phrase est bonne, mais les données ne se chargent pas. Réessaie dans un moment.'); }
  b.classList.remove('charge'); b.disabled = false;
};
async function verrouiller() { await armoire('readwrite', (s) => s.delete('cle')); history.replaceState(null, '', location.pathname); location.reload(); }

// nouvelles données au retour dans l'appli, verrouillage après 8 h d'absence (une nuit de travail)
let parti = 0, vu = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { parti = Date.now(); return; }
  if (!privee) { if (!$('[data-vue=envoyer]').hidden) debut(); return; }
  if (!garde && parti && Date.now() - parti > 288e5) return location.reload();
  if (Date.now() - vu < 3e5) return; vu = Date.now();
  nouveaute();
});

const panne = (t, x) => { $('#titre-panne').textContent = t; $('#texte-panne').textContent = x; montrer('panne'); };
$('#reessayer').onclick = () => location.reload();
async function debut() {
  if (!globalThis.crypto || !crypto.subtle || !globalThis.indexedDB) return panne('Navigateur trop ancien', 'Mets à jour ton téléphone ou ton navigateur, puis rouvre cette page.');
  let r; try { r = await charger('cle.json'); } catch (e) { return panne('Pas de réseau', 'Reconnecte-toi une fois pour charger ton outil. Après, il marchera aussi sans réseau.'); }
  if (r.status === 404 && !memo('connu')) { const t = memo('cle'); if (t) return voirCle(t); tirer(); return montrer('choisir'); }
  if (!r.ok) return panne('Petit souci', "Le site ne répond pas comme prévu. Réessaie dans quelques minutes.");
  cle = await lire((await r.json()).cle);
  const g = await armoire('readonly', (s) => s.get('cle'));
  if (g && g.cle === cle.texte) { privee = g.privee; garde = true; try { return await entrer(false); } catch (e) { console.error(e); privee = null; } }
  montrer('ouvrir', matchMedia('(hover:hover)').matches ? '#phrase2' : null);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// bouton principal légèrement attiré par la souris
if (matchMedia('(hover:hover)').matches && !calme) document.querySelectorAll('.ac-fort').forEach((b) => { b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.x) / r.width - .5) * 8 + 'px ' + ((e.clientY - r.y) / r.height - .5) * 6 + 'px'; }); b.addEventListener('pointerleave', () => { b.style.translate = ''; }); });
debut().catch((e) => { console.error(e); panne('Petit souci', "L'appli n'a pas pu s'ouvrir. Réessaie dans un moment."); });
