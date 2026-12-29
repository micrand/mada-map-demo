# Consolidation — Mada Map Demo

Cette consolidation s’appuie sur les fichiers fournis dans `mada-map-demo.zip` et sur le classeur XLSM original. Elle conserve le référentiel de 68 points, les 11 fiches ENS1 et les contenus descriptifs ENS2/ENS3.

## Fonctionnalités consolidées
- 11 boutons de groupes ENS1 alimentés par `city-details.json` (`GRP1` à `GRP9`, `GRPA1`, `GRPA2`).
- Correspondances de noms normalisées pour Tôlanaro/Tolagnaro et Mahajanga/Majunga.
- Filtre par catégorie et recherche de localité, combinables avec le groupe ENS1 actif.
- Re-clic sur un groupe ENS1 actif : retour à la vue de tous les points ENS1.
- Réinitialisation de la sélection, du groupe, de la recherche et de la catégorie.
- ENS2 et ENS3 conservent les panneaux descriptifs et images déjà présents dans les données.

## Limites explicites des données validées
- Les 11 fiches ENS1 sont connues, mais le GeoJSON ne fournit pas de relation entre chaque fiche et les autres centres. Un groupe ENS1 affiche donc uniquement le point géographique correspondant au nom de sa ville lorsqu’il existe.
- Grand Antananarivo dispose d’une fiche ENS1, mais pas d’un point GeoJSON portant ce nom. La fiche est affichée sans inventer de coordonnées.
- Les points géographiques ne contiennent pas d’affectation individuelle ENS2/ENS3. Les vues ENS2/ENS3 restent donc descriptives, sans filtrage spatial artificiel.
- Les photos sont conservées comme candidates lorsque leur association visuelle n’a pas été confirmée.

## Fichiers modifiés
- `public/paaep/js/map.js`
- `public/paaep/css/map.css`
- `resources/views/mada-map/map.blade.php`

Les fichiers JSON et les médias d’origine n’ont pas été modifiés.
