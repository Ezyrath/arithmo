# Arithmo

**Arithmo** est une application web libre de jeux mathématiques inspirée du *Crossmath* (*calculs croisés*), enrichie d'une mécanique centrale : **les nombres ET les opérateurs (`+`, `-`, `×`, `÷`) sont à déduire**.

Conçue spécialement pour offrir un confort de lecture optimal (notamment pour les seniors), l'application fonctionne **100 % hors-ligne sans compte requis**, aussi bien pour **jouer en direct** que pour **générer des cahiers PDF vectoriels à imprimer** avec les corrigés regroupés en fin de document.

---

## Fonctionnalités principales

### 1. Jeu en ligne ergonomique (« Grand Confort »)

- **Distinction visuelle immédiate des cases** :
  - **Cases carrées** pour les **nombres entiers positifs**.
  - **Cases rondes** pour les **opérateurs (`+`, `-`, `×`, `÷`)**.
- **4 niveaux de difficulté progressifs** :
  - **Doux (`5×5`)** : 6 équations croisées à 2 termes, résolution directe pas-à-pas.
  - **Classique (`7×7`)** : 8 équations croisées à 3 termes, nombres et signes entremêlés.
  - **Avancé (`9×9`)** : mosaïque symétrique en escalier de 12 équations croisées.
  - **Grand Maître (`11×11`)** : grande grille entrelacée de 18 équations.
- **Unicité mathématique garantie** : chaque grille générée est auditée par un solveur par propagation de contraintes garantissant **zéro division non exacte**, **zéro résultat négatif**, et **une solution unique** déductible logiquement.
- **Deux règles de calcul au choix** :
  - **Priorité mathématique (par défaut)** : `×` et `÷` sont évalués avant `+` et `-`.
  - **Ordre de lecture (style magazine)** : évaluation séquentielle de gauche à droite et de haut en bas.
- **Aides bienveillantes** :
  - **Coup de pouce pédagogique** en deux temps (met d'abord en lumière l'équation la plus simple à déduire avec une explication claire dans la langue active, puis propose de révéler la case).
  - **Vérification douce**, **Annuler / Rétablir**, **Réserve interactive des nombres** (clic direct), **Grille du Jour** et **partage de grille par lien**, **sauvegarde locale automatique** et **zoom des cases** (*Normale*, *Grande*, *Très grande*) + thème Clair (*Papier*) / Sombre.

### 2. Générateur de Cahiers PDF à Imprimer (`/imprimer`)

- Choix libre du **nombre de pages de puzzles** (`1` à `30` pages).
- Choix de la **mise en page A4** :
  - `1 grille par page` (*Gros Caractères* — confort maximal pour écrire au stylo/crayon),
  - `2 grilles par page` (*Format Classique*),
  - `4 grilles par page` (*Format Compact*).
- Difficulté fixe ou **progressive** du début à la fin du livret.
- Rappel explicite de la règle de priorité et de la légende (`carré = nombre`, `cercle = opérateur`) en haut de chaque page.
- **Corrigés complets automatiquement regroupés sur la ou les dernières pages** du PDF.
- Rendu **100 % vectoriel** (`jsPDF`) ultra-net à l'impression.

### 3. Internationalisation complète (`FR`, `EN`, `ES`, `DE`)

- Bascule de langue instantanée en haut de l'écran et dans le menu mobile (**Français**, **English**, **Español**, **Deutsch**), avec détection automatique de la langue du navigateur et persistance locale.
- Intégration native **Vue I18n v11** (mode Composition API strict + schéma TypeScript vérifié à la compilation) couplée à l'adaptateur officiel **Vuetify 4** (`createVueI18nAdapter`).
- Traduction intégrale de l'interface, des indices pédagogiques en direct **et des cahiers PDF vectoriels générés** (titres, règles de priorité, légendes et pages de solutions).

---

## Stack technique & CI/CD

- **Frontend** : Vue 3 (`<script setup lang="ts">`), Vuetify 4, Pinia 4, Vue Router 5, Vue I18n 11
- **Génération PDF** : `jsPDF` (dessin vectoriel A4 natif multilingue)
- **Qualité & Tests** : TypeScript strict (`vue-tsc`), ESLint (`eslint-config-vuetify`), Vitest, Cypress 16 E2E, `pre-commit` + **MegaLinter v10**
- **Déploiement continu** : GitHub Actions (MegaLinter + Vitest + Cypress E2E + déploiement automatique sur **GitHub Pages** et mise à jour hebdomadaire des hooks `pre-commit` et dépendances)

---

## Démarrage rapide

### Prérequis

- Node.js `>= 22` et `npm`

### Installation & lancement local

```bash
npm install
pre-commit install
npm run dev
```

L'application est alors disponible sur `http://localhost:3005`.

### Commandes de vérification et de build

| Commande               | Rôle                                                                                      |
|:-----------------------|:------------------------------------------------------------------------------------------|
| `npm run dev`          | Lance le serveur de développement Vite sur le port `3005`                                 |
| `npm run build`        | Vérifie le typage TypeScript puis compile le bundle statique de production dans `dist/`   |
| `npm run preview`      | Prévisualise le build de production sur le port `3005`                                    |
| `npm run type-check`   | Exécute `vue-tsc --noEmit` en mode strict                                                 |
| `npm run lint`         | Vérifie le code avec ESLint (`npm run lint:fix` pour corriger automatiquement)            |
| `npm run test`         | Lance la suite de tests unitaires Vitest (moteur mathématique, unicité, i18n, PDF, store) |
| `npm run test:e2e:all` | Démarre Vite automatiquement et exécute la suite E2E Cypress complète en mode headless    |

---

## Licence

Ce projet est un **Logiciel Libre** distribué sous licence **GNU Affero General Public License v3.0 ou ultérieure (`AGPL-3.0-or-later`)**.
Consultez le fichier [LICENSE](./LICENSE) pour le texte intégral officiel de la Free Software Foundation.
