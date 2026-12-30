# Tours de nuit

Un outil personnel, installable sur téléphone et ordinateur, qui marche sans réseau.

Ce dépôt ne contient aucune donnée lisible : tout l'outil est dans `donnees.bin`, chiffré. Il s'ouvre avec une phrase que seul son propriétaire connaît.

## Comment c'est protégé

- La phrase protège une clé privée (PBKDF2, 600 000 tours, puis AES-GCM). Le résultat est dans `cle.json`.
- L'outil est chiffré avec la clé publique (ECDH P-256, HKDF, AES-GCM). On peut donc le mettre à jour sans connaître la phrase.
- Le déchiffrement se fait sur l'appareil. La page n'a le droit de parler à aucun autre site.
- Ce que l'on saisit (nuits, chauffeurs, règles) reste dans le navigateur de l'appareil. « Copier vers un autre appareil » en fait un fichier chiffré.

## Mettre à jour l'outil

La page de référence est celle de l'artefact « Tours de nuit ». L'appli et le fichier à envoyer par e-mail en sont tirés, sans rien réécrire :

1. `node outils/assembler.mjs index.html kb.json temps.json sortie/` écrit `paquet.json` et `Tours de nuit.html`. Le second n'a pas les numéros de téléphone. Ils sont lisibles : ne jamais les ajouter au dépôt.
2. `node outils/chiffrer.mjs sortie/paquet.json` compresse, chiffre et écrit `outil.bin` et `outil.json`. Les deux vont dans le même commit.

L'appli garde l'outil sur l'appareil et regarde `outil.json` pour savoir s'il a changé. Elle s'ouvre donc tout de suite, même avec un mauvais réseau, et propose « Mettre à jour » quand une nouvelle version est prête.

`donnees.bin` est l'ancien format. Il reste le temps que les appareils déjà installés passent à la nouvelle coque, puis il pourra être supprimé.

Bibliothèques : pdf.js (Apache 2.0), liste de mots BIP-39 (paquet bip39, ISC).
