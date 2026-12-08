# Arithmo

**Arithmo** is a free, open-source logic and arithmetic web game inspired by *Crossmath* (*math crosswords*), built around a core twist: **both numbers AND operators (`+`, `-`, `×`, `÷`) can be hidden and must be deduced**.

Designed with visual comfort and accessibility in mind (especially for seniors), the application works **100% offline with zero account or sign-up required** — both for **interactive online play** and for **generating custom printable vector PDF puzzle booklets** with all solutions grouped at the end of the document.

Live WebApp: <https://arithmo.ezyrium.com/>

---

## Key Features

### 1. Accessible Online Gameplay ("Visual Comfort")

- **Instant visual distinction between cell types**:
  - **Square cells** hold **positive whole numbers** only.
  - **Round cells** hold **arithmetic operators (`+`, `-`, `×`, `÷`)** only.
- **4 progressive difficulty tiers**:
  - **Gentle (`5×5`)**: 6 intersecting 2-term equations solvable step-by-step.
  - **Classic (`7×7`)**: 8 intersecting 3-term equations mixing hidden numbers and signs.
  - **Advanced (`9×9`)**: symmetric 12-equation staggered crossword mosaic.
  - **Grandmaster (`11×11`)**: large 18-equation intertwined puzzle grid.
- **Mathematically guaranteed unique solutions**: every generated grid is audited by a constraint-propagation solver ensuring **zero non-exact divisions**, **zero negative intermediates**, and **strictly one unique logical solution** without blind guessing.
- **Configurable calculation precedence**:
  - **Math precedence (default)**: `×` and `÷` are evaluated before `+` and `-`.
  - **Reading order (magazine style)**: sequential evaluation from left to right and top to bottom.
- **Player-friendly assistance & comfort**:
  - **Two-stage Smart Hint**: first highlights the easiest deducible row or column with a clear pedagogical explanation in the active language, then optionally reveals the target cell.
  - **Soft error check**, **Undo / Redo**, **one-click interactive Number Bank** (automatically crossing off placed numbers), **Daily Challenge**, **shareable puzzle links**, **automatic local session save**, **adjustable cell zoom** (*Normal*, *Large*, *Extra Large*), and Light (*Paper*) / Dark themes.

### 2. Printable Vector PDF Booklet Generator (`/imprimer`)

- Choose any **number of puzzle pages** (`1` to `30` pages).
- Choose **A4 page layout**:
  - `1 grid per page` (*Large Print* — maximum comfort for writing with a pen or pencil),
  - `2 grids per page` (*Classic Layout*),
  - `4 grids per page` (*Compact Layout*).
- Fixed difficulty or **progressive difficulty** scaling smoothly across the booklet.
- Explicit precedence rule reminder and shape legend (`square = number`, `circle = operator`) printed at the top of every page.
- **Complete answer keys automatically grouped on the final page(s)** of the PDF with solved blanks highlighted.
- **100% native vector rendering** (`jsPDF`) for razor-sharp printing at any DPI.

### 3. Full Internationalization (`FR`, `EN`, `ES`, `DE`)

- Instant language switcher in the top bar and mobile drawer (**Français**, **English**, **Español**, **Deutsch**), with automatic browser language detection and `localStorage` persistence.
- Built on **Vue I18n v11** (strict Composition API mode + compile-time TypeScript message schema) paired with the official **Vuetify 4** locale adapter (`createVueI18nAdapter`).
- Full localization across the entire UI, live pedagogical smart hints, **and generated vector PDF booklets** (titles, precedence rules, legends, number banks, and solution pages).

---

## Tech Stack & CI/CD

- **Frontend**: Vue 3 (`<script setup lang="ts">`), Vuetify 4, Pinia 4, Vue Router 5, Vue I18n 11
- **PDF Engine**: `jsPDF` (multilingual native A4 vector graphics)
- **Quality & Testing**: Strict TypeScript (`vue-tsc`), ESLint (`eslint-config-vuetify`), Vitest, Cypress 16 E2E, `pre-commit` + **MegaLinter v10**
- **Continuous Delivery**: GitHub Actions (MegaLinter + Vitest + Cypress E2E + automated deployment to **GitHub Pages** and weekly `pre-commit` & `npm` dependency updates)

---

## Quick Start

### Prerequisites

- Node.js `>= 22` and `npm`

### Local Installation & Development

```bash
npm install
pre-commit install
npm run dev
```

The application is then served at `http://localhost:3005`.

### Verification & Build Commands

| Command                | Purpose                                                                                   |
|:-----------------------|:------------------------------------------------------------------------------------------|
| `npm run dev`          | Starts the Vite development server on port `3005`                                         |
| `npm run build`        | Runs strict TypeScript type-checking and builds the production static bundle in `dist/`   |
| `npm run preview`      | Previews the production build locally on port `3005`                                      |
| `npm run type-check`   | Runs `vue-tsc --noEmit` in strict mode                                                    |
| `npm run lint`         | Checks code style with ESLint (`npm run lint:fix` to auto-fix)                            |
| `npm run test`         | Runs the Vitest unit test suite (math engine, uniqueness solver, i18n parity, PDF, store) |
| `npm run test:e2e:all` | Boots Vite automatically and runs the full headless Cypress E2E suite                     |

---

## License

This project is **Free & Libre Software** licensed under the **GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)**.
See [LICENSE](./LICENSE) for the full official text from the Free Software Foundation.
