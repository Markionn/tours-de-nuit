// node outils/chiffrer.mjs paquet.json : compresse et chiffre le paquet pour la clé de cle.json.
// Écrit outil.bin et outil.json (version, date, taille) : les deux vont dans le même commit.
import {readFile, writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {lire, chiffrer, empreinte, texte64} from '../coffre.js';
const ici = new URL('../', import.meta.url), paquet = await readFile(process.argv[2]), {maj} = JSON.parse(paquet.toString('utf8'));
const {cle} = JSON.parse(await readFile(new URL('cle.json', ici), 'utf8')), {publique} = await lire(cle);
const b = await chiffrer(publique, gzipSync(paquet, {level: 9})), v = texte64(await empreinte(b));
await writeFile(new URL('outil.bin', ici), b); await writeFile(new URL('outil.json', ici), JSON.stringify({v, maj, taille: b.length}) + '\n');
console.log('outil.bin', b.length, 'octets (paquet', paquet.length + ')', 'version', v.slice(0, 8), '— à envoyer avec outil.json');
