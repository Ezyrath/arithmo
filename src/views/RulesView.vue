<script setup lang="ts">
</script>

<template>
  <v-container class="py-6" style="max-width: 960px;">
    <h1 class="text-h4 font-weight-bold mb-2">
      Comment jouer à ÉquaCroisées ?
    </h1>

    <p class="text-body-1 text-medium-emphasis mb-6">
      ÉquaCroisées revisite les mots croisés avec des opérations mathématiques : vous devez retrouver aussi bien les <strong>nombres</strong> manquants que les <strong>opérateurs (+, -, ×, ÷)</strong> !
    </p>

    <v-row>
      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="primary" icon="mdi-shape-outline" size="28" />

            <h2 class="text-h6 font-weight-bold">
              1. Deux formes de cases à remplir
            </h2>
          </div>

          <p class="text-body-1 mb-3">
            Pour que tout soit immédiatement lisible à l'écran comme sur papier imprimé, chaque type de case a sa propre forme :
          </p>

          <ul class="text-body-1 pl-5">
            <li class="mb-2">
              <strong>Les cases carrées</strong> accueillent uniquement des <strong>nombres entiers positifs</strong> (ex. <code>4</code>, <code>12</code>, <code>36</code>).
            </li>

            <li>
              <strong>Les cases rondes</strong> accueillent uniquement l'un des <strong>4 signes d'opération</strong> :
              <strong>+</strong>, <strong>-</strong>, <strong>×</strong> ou <strong>÷</strong>.
            </li>
          </ul>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="info" icon="mdi-calculator-variant" size="28" />

            <h2 class="text-h6 font-weight-bold">
              2. Règle de priorité au choix
            </h2>
          </div>

          <p class="text-body-1 mb-3">
            Dans les équations à 3 nombres comme <code>2 + 3 × 4</code>, vous pouvez choisir votre mode préféré :
          </p>

          <ul class="text-body-1 pl-5">
            <li class="mb-2">
              <strong>Priorité mathématique (par défaut)</strong> : <code>×</code> et <code>÷</code> sont calculés d'abord (<code>2 + (3 × 4) = 14</code>).
            </li>

            <li>
              <strong>Ordre de lecture (style magazine)</strong> : calcul de gauche à droite et de haut en bas (<code>(2 + 3) × 4 = 20</code>).
            </li>
          </ul>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="success" icon="mdi-check-decagram" size="28" />

            <h2 class="text-h6 font-weight-bold">
              3. Zéro hasard, solution unique
            </h2>
          </div>

          <p class="text-body-1">
            Chaque grille générée est vérifiée par un solveur logique : il n'y a <strong>jamais de division à virgule</strong>, <strong>jamais de nombre négatif</strong>, et <strong>une seule solution possible</strong>.
            Si vous hésitez, cliquez sur <strong>« Coup de pouce »</strong> : le jeu vous indique quelle ligne regarder sans vous gâcher le plaisir !
          </p>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card border class="pa-5 h-100" elevation="1" rounded="xl">
          <div class="d-flex align-center ga-2 mb-3">
            <v-icon color="warning" icon="mdi-keyboard-outline" size="28" />

            <h2 class="text-h6 font-weight-bold">
              4. Astuces &amp; Raccourcis pratiques
            </h2>
          </div>

          <ul class="text-body-1 pl-5">
            <li class="mb-2">
              Cliquez directement sur un nombre de la <strong>Réserve des nombres</strong> pour l'inscrire en un seul clic.
            </li>

            <li class="mb-2">
              Au clavier : flèches pour naviguer, chiffres <code>0-9</code>, et touches <code>+</code>, <code>-</code>, <code>*</code> (ou <code>x</code>) et <code>/</code> (ou <code>:</code>) pour les signes.
            </li>

            <li>
              Dans l'onglet <strong>Cahier PDF</strong>, choisissez <em>« 1 grille par page (Gros Caractères) »</em> pour un confort d'écriture optimal au crayon !
            </li>
          </ul>
        </v-card>
      </v-col>
    </v-row>

    <div class="d-flex flex-wrap justify-center ga-3 mt-6">
      <v-btn
        class="font-weight-bold"
        color="primary"
        prepend-icon="mdi-gamepad-variant-outline"
        rounded="pill"
        size="large"
        to="/"
        variant="flat"
      >
        Jouer maintenant
      </v-btn>

      <v-btn
        class="font-weight-bold"
        color="info"
        prepend-icon="mdi-printer-outline"
        rounded="pill"
        size="large"
        to="/imprimer"
        variant="tonal"
      >
        Générer un cahier PDF
      </v-btn>
    </div>
  </v-container>
</template>
