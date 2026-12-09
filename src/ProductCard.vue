<script setup>
import { computed, ref } from 'vue'
import { useTheme } from 'vuetify'
import content from './data/site-content.json'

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

function formatPrice() {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: props.product.currency,
  }).format(props.product.price)
}
</script>

<template>
  <article
    class="flex h-full flex-col rounded-xl border p-3 shadow-sm"
    :class="isDark ? 'border-neutral-800 bg-neutral-950' : 'border-slate-200 bg-white'"
  >
    <div class="flex items-center justify-between gap-2">
      <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
        <v-icon :icon="product.icon || 'mdi-package-variant-closed'" size="18" />
      </span>
      <v-chip size="x-small" color="primary" variant="tonal">
        {{ product.platform }}
      </v-chip>
    </div>
    <p class="mt-2 truncate text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-neutral-300" :title="product.category">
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
    <p class="product-card-clamp mt-1 min-h-8 text-xs leading-4 text-slate-600 dark:text-neutral-300">
      {{ product.description }}
    </p>
    <div class="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-neutral-800">
      <span class="text-sm font-bold text-slate-900 dark:text-neutral-100">{{ formatPrice() }}</span>
      <v-btn
        color="primary"
        variant="flat"
        rounded="lg"
        size="x-small"
        :href="product.purchaseUrl || contactHref"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="`${content.site.ui.productCta}: ${product.name}`"
      >
        {{ content.site.ui.productCta }}
      </v-btn>
    </div>
  </article>
</template>
