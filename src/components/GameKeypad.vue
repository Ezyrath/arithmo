<script setup lang="ts">
  import type { GridCell, OperatorSymbol } from '@/engine/types'
  import { computed } from 'vue'
  import { useI18n } from 'vue-i18n'

  const props = defineProps<{
    selectedCell: GridCell | null
    showNumberBank: boolean
    numberBankItems: Array<{ index: number, value: number, used: boolean }>
    disabled?: boolean
  }>()

  const emit = defineEmits<{
    'digit': [digit: string]
    'full-number': [num: number]
    'operator': [op: OperatorSymbol]
    'backspace': []
    'clear': []
  }>()

  const { t } = useI18n()

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const

  const operators = computed<Array<{ symbol: OperatorSymbol, label: string }>>(() => [
    { symbol: '+', label: t('keypad.opPlus') },
    { symbol: '-', label: t('keypad.opMinus') },
    { symbol: '×', label: t('keypad.opMul') },
    { symbol: '÷', label: t('keypad.opDiv') },
  ])

  const isOperatorSelected = computed(() => props.selectedCell?.kind === 'operator')
  const isNumberSelected = computed(() => props.selectedCell?.kind === 'number')
</script>

<template>
  <v-card border class="pa-4" elevation="1" rounded="xl">
    <div class="d-flex align-center justify-space-between mb-3">
      <div class="text-subtitle-1 font-weight-bold">
        {{ t('keypad.title') }}
      </div>

      <v-chip
        v-if="selectedCell"
        :color="isOperatorSelected ? 'warning' : 'primary'"
        size="small"
        variant="tonal"
      >
        {{ isOperatorSelected ? t('keypad.selectedOperatorChip') : t('keypad.selectedNumberChip') }}
      </v-chip>
    </div>

    <!-- Section Opérateurs -->
    <div
      class="pa-3 rounded-lg mb-3 transition-fast"
      :class="isOperatorSelected ? 'keypad-focus-box' : 'keypad-subtle-box'"
    >
      <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
        {{ t('keypad.operatorsSection') }}
      </div>

      <div class="keypad-ops-grid">
        <v-btn
          v-for="op in operators"
          :key="op.symbol"
          class="text-h5 font-weight-bold"
          :color="isOperatorSelected ? 'warning' : 'primary'"
          :data-testid="`keypad-op-${op.symbol}`"
          :disabled="disabled"
          height="54"
          rounded="pill"
          :variant="isOperatorSelected ? 'flat' : 'tonal'"
          @click="emit('operator', op.symbol)"
        >
          <div class="d-flex flex-column align-center leading-tight">
            <span>{{ op.symbol }}</span>

            <span class="text-caption font-weight-medium" style="font-size: 10px !important; line-height: 1;">
              {{ op.label }}
            </span>
          </div>
        </v-btn>
      </div>
    </div>

    <!-- Section Pavé Numérique -->
    <div
      class="pa-3 rounded-lg mb-3 transition-fast"
      :class="isNumberSelected ? 'keypad-focus-box' : 'keypad-subtle-box'"
    >
      <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
        {{ t('keypad.digitsSection') }}
      </div>

      <div class="keypad-digits-grid">
        <v-btn
          v-for="d in digits"
          :key="d"
          class="text-h6 font-weight-bold"
          color="primary"
          :data-testid="`keypad-digit-${d}`"
          :disabled="disabled"
          height="48"
          rounded="lg"
          :variant="isNumberSelected ? 'flat' : 'tonal'"
          @click="emit('digit', d)"
        >
          {{ d }}
        </v-btn>

        <v-btn
          :aria-label="t('keypad.backspaceAria')"
          color="secondary"
          data-testid="keypad-backspace"
          :disabled="disabled"
          height="48"
          rounded="lg"
          variant="tonal"
          @click="emit('backspace')"
        >
          <v-icon icon="mdi-backspace-outline" />
        </v-btn>

        <v-btn
          :aria-label="t('keypad.clearAria')"
          color="error"
          data-testid="keypad-clear"
          :disabled="disabled"
          height="48"
          rounded="lg"
          variant="tonal"
          @click="emit('clear')"
        >
          <v-icon icon="mdi-eraser" start />
          {{ t('keypad.clearBtn') }}
        </v-btn>
      </div>
    </div>

    <!-- Réserve interactive des nombres à placer -->
    <div v-if="showNumberBank && numberBankItems.length > 0" class="pt-1">
      <div class="d-flex align-center justify-space-between mb-2">
        <span class="text-caption font-weight-bold text-medium-emphasis">
          {{ t('keypad.bankSection') }}
        </span>

        <span class="text-caption text-medium-emphasis">
          {{ t('keypad.bankRemaining', { count: numberBankItems.filter(i => !i.used).length }) }}
        </span>
      </div>

      <div class="d-flex flex-wrap ga-2" data-testid="number-bank">
        <v-btn
          v-for="item in numberBankItems"
          :key="item.index"
          class="font-weight-bold"
          :class="{ 'text-decoration-line-through opacity-50': item.used }"
          :color="item.used ? 'secondary' : 'info'"
          :data-testid="`bank-item-${item.index}`"
          :disabled="disabled || item.used"
          min-width="48"
          rounded="lg"
          size="small"
          :variant="item.used ? 'outlined' : 'tonal'"
          @click="emit('full-number', item.value)"
        >
          <v-icon v-if="item.used" icon="mdi-check" size="14" start />
          {{ item.value }}
        </v-btn>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.keypad-ops-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.keypad-digits-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.keypad-focus-box {
  background-color: rgba(var(--v-theme-primary), 0.08);
  border: 1.5px solid rgba(var(--v-theme-primary), 0.35);
}

.keypad-subtle-box {
  background-color: rgba(var(--v-theme-on-surface), 0.03);
  border: 1.5px solid transparent;
}
</style>
