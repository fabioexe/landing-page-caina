<script setup>
import { computed, ref } from 'vue'
import { useTheme } from 'vuetify'
import content from './data/site-content.json'
import {
  getProductCardColors,
  getProductTagDetails,
  getProductTags,
} from './product-tags.js'

const theme = useTheme()
const isDark = computed(() => theme.global.current.value.dark)
const imageFailed = ref(false)

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
  contactHref: {
    type: String,
    required: true,
  },
})

const imageSrc = computed(() => {
  const imagePath = props.product.image || `images/${props.product.id}.png`
  return `${import.meta.env.BASE_URL}${imagePath.replace(/^\/+/, '')}`
})

const productContactHref = computed(() => {
  const message = encodeURIComponent(
    `Olá! Vim pelo site e gostaria de saber mais sobre o produto: ${props.product.name}.`,
  )
  const separator = props.contactHref.includes('?') ? '&' : '?'

  return `${props.contactHref}${separator}text=${message}`
})

const productTags = computed(() =>
  getProductTags(props.product).map((tag) => ({
    id: tag,
    ...getProductTagDetails(tag),
  })),
)
const cardColors = computed(() =>
  getProductCardColors(props.product, isDark.value),
)
const cardStyle = computed(() =>
  cardColors.value
    ? { '--product-card-border-color': cardColors.value.border }
    : undefined,
)
const accentStyle = computed(() =>
  cardColors.value
    ? {
        color: cardColors.value.accent,
        backgroundColor: cardColors.value.background,
      }
    : undefined,
)
const textAccentStyle = computed(() =>
  cardColors.value ? { color: cardColors.value.accent } : undefined,
)
const platformChip = computed(() => {
  if (props.product.platform === 'Windows') {
    return { color: 'indigo-darken-4', variant: 'flat' }
  }
  if (props.product.platform === 'macOS') {
    return { color: isDark.value ? 'white' : 'black', variant: 'flat' }
  }
  return { color: 'primary', variant: 'tonal' }
})

function formatPrice() {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: props.product.currency,
  }).format(props.product.price)
}
</script>

<template>
  <article
    class="product-card flex self-start flex-col rounded-xl border p-3 shadow-sm"
    :class="[
      isDark ? 'border-neutral-800 bg-neutral-950' : 'border-slate-200 bg-white',
      { 'product-card--highlighted': cardStyle },
    ]"
    :style="[cardStyle, { '--product-card-surface': isDark ? '#0a0a0a' : '#ffffff' }]"
  >
    <div class="flex items-center justify-between gap-2">
      <span
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200"
        :style="accentStyle"
      >
        <v-icon :icon="product.icon || 'mdi-package-variant-closed'" size="18" />
      </span>
      <div class="flex min-w-0 flex-wrap items-center justify-end gap-1">
        <v-chip
          v-for="tag in productTags"
          :key="tag.id"
          size="x-small"
          :color="tag.color"
          variant="flat"
          :prepend-icon="tag.icon"
        >
          {{ tag.label }}
        </v-chip>
        <v-chip size="x-small" :color="platformChip.color" :variant="platformChip.variant">
          {{ product.platform }}
        </v-chip>
      </div>
    </div>
    <p
      class="mt-2 truncate text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-neutral-300"
      :style="textAccentStyle"
      :title="product.category"
    >
      {{ product.category }}
    </p>
    <h3 class="product-card-clamp mt-1 min-h-10 text-sm font-bold leading-5 text-slate-900 dark:text-neutral-100" :title="product.name">
      {{ product.name }}
    </h3>
    <div class="mt-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-white">
      <img
        v-if="!imageFailed"
        class="h-full w-full object-contain transition-transform duration-300 ease-out hover:scale-105 motion-reduce:transition-none"
        :src="imageSrc"
        :alt="`Imagem de ${product.name}`"
        loading="lazy"
        @error="imageFailed = true"
      />
      <v-icon v-else icon="mdi-image-outline" class="text-slate-400 dark:text-neutral-500" size="32" />
    </div>
    <p class="product-card-description mt-1 text-xs leading-4 text-slate-600 dark:text-neutral-300">
      {{ product.description }}
    </p>
    <div class="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-neutral-800">
      <span class="text-sm font-bold text-slate-900 dark:text-neutral-100" :style="textAccentStyle">{{ formatPrice() }}</span>
      <v-btn
        color="primary"
        variant="flat"
        rounded="lg"
        size="x-small"
        :href="product.purchaseUrl || productContactHref"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="`${content.site.ui.productCta}: ${product.name}`"
      >
        {{ content.site.ui.productCta }}
      </v-btn>
    </div>
  </article>
</template>
