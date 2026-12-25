# Tours de nuit

Un outil personnel, installable sur téléphone et ordinateur, qui marche sans réseau.

Ce dépôt ne contient aucune donnée lisible : tout l'outil est dans `donnees.bin`, chiffré. Il s'ouvre avec une phrase que seul son propriétaire connaît.

## Comment c'est protégé

- La phrase protège une clé privée (PBKDF2, 600 000 tours, puis AES-GCM). Le résultat est dans `cle.json`.
- L'outil est chiffré avec la clé publique (ECDH P-256, HKDF, AES-GCM). On peut donc le mettre à jour sans connaître la phrase.
- Le déchiffrement se fait sur l'appareil. La page n'a le droit de parler à aucun autre site.
- Ce que l'on saisit (nuits, chauffeurs, règles) reste dans le navigateur de l'appareil. « Copier vers un autre appareil » en fait un fichier chiffré.

## Mettre à jour l'outil

`node outils/chiffrer.mjs paquet.json` écrit `donnees.bin`. Le paquet est un JSON : `page` (HTML de l'outil) et `maj` (date). Ne jamais ajouter le paquet au dépôt.

Bibliothèques : pdf.js (Apache 2.0), liste de mots BIP-39 (paquet bip39, ISC).
