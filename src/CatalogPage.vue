<script setup>
import { computed, ref } from 'vue'
import { useTheme } from 'vuetify'
import content from './data/site-content.json'
import products from './data/products.json'
import ProductCard from './ProductCard.vue'

const theme = useTheme()
const isDark = computed(() => theme.global.current.value.dark)
const selectedType = ref('todos')
const selectedPlatform = ref('Todos')
const searchQuery = ref('')

const activeProducts = computed(() =>
  products
    .filter((product) => product.active)
    .sort((left, right) =>
      left.name.localeCompare(right.name, 'pt-BR', {
        numeric: true,
        sensitivity: 'base',
      }),
    ),
)

const productTypeCounts = computed(() =>
  activeProducts.value.reduce((counts, product) => {
    counts[product.type] = (counts[product.type] || 0) + 1
    return counts
  }, {}),
)

function getProductTypeLabel(typeId) {
  return content.site.catalog.types.find((type) => type.id === typeId)?.label ?? typeId
}

const visibleProducts = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase('pt-BR')

  return activeProducts.value.filter((product) => {
    const matchesType =
      selectedType.value === 'todos' || product.type === selectedType.value
    const matchesPlatform =
      selectedPlatform.value === 'Todos' ||
      product.platform === selectedPlatform.value
    const searchableText = [
      product.name,
      product.category,
      product.description,
      product.platform,
      getProductTypeLabel(product.type),
    ]
      .join(' ')
      .toLocaleLowerCase('pt-BR')

    return matchesType && matchesPlatform && searchableText.includes(query)
  })
})

</script>

<template>
  <section id="catalogo" class="min-h-[70vh] bg-slate-50 py-12 dark:bg-neutral-900/50 sm:py-16">
    <v-container>
      <div class="mx-auto max-w-7xl">
        <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p class="section-eyebrow">{{ content.site.catalog.eyebrow }}</p>
            <h1 class="section-title">{{ content.site.catalog.title }}</h1>
            <p class="mt-4 max-w-2xl leading-7 text-slate-600 dark:text-neutral-300">
              {{ content.site.catalog.description }}
            </p>
          </div>
          <a
            class="inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-800 dark:text-neutral-200 dark:hover:text-white"
            href="#inicio"
          >
            <v-icon icon="mdi-arrow-left" size="18" />
            Voltar ao início
          </a>
        </div>

        <div class="mt-8">
          <h2 class="font-bold text-slate-900 dark:text-neutral-100">Categorias</h2>
          <div class="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
            <v-tooltip
              v-for="type in content.site.catalog.types"
              :key="type.id"
              :text="type.label"
              location="top"
            >
              <template #activator="{ props }">
                <button
                  v-bind="props"
                  type="button"
                  class="flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-xl border p-1 text-center transition-colors lg:gap-1 lg:p-2"
                  :class="selectedType === type.id
                    ? (isDark ? 'border-neutral-500 bg-neutral-700 text-white' : 'border-blue-600 bg-blue-50 text-blue-800')
                    : (isDark ? 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-600' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300')"
                  :aria-label="`${type.label}: ${productTypeCounts[type.id] || 0} ${productTypeCounts[type.id] === 1 ? 'disponível' : 'disponíveis'}`"
                  :aria-pressed="selectedType === type.id"
                  @click="selectedType = type.id"
                >
                  <v-icon :icon="type.icon" size="26" />
                  <span class="max-w-full truncate text-[10px] font-semibold tracking-tight sm:text-xs">
                    {{ type.shortLabel }}
                  </span>
                  <span class="text-[9px] leading-none opacity-70">
                    {{ productTypeCounts[type.id] || 0 }} {{ productTypeCounts[type.id] === 1 ? 'disponível' : 'disponíveis' }}
                  </span>
                </button>
              </template>
            </v-tooltip>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors"
            :class="selectedType === 'todos' && selectedPlatform === 'Todos'
              ? (isDark ? 'bg-neutral-700 text-white' : 'bg-blue-50 text-blue-800')
              : (isDark ? 'text-neutral-300 hover:bg-neutral-800' : 'text-slate-600 hover:bg-slate-200')"
            :aria-pressed="selectedType === 'todos' && selectedPlatform === 'Todos'"
            @click="selectedType = 'todos'; selectedPlatform = 'Todos'"
          >
            <v-icon icon="mdi-view-grid-outline" size="18" />
            <span>Todos</span>
          </button>
          <v-text-field
            v-model="searchQuery"
            class="min-w-[220px] flex-1"
            :aria-label="content.site.catalog.searchLabel"
            :label="content.site.catalog.searchLabel"
            prepend-inner-icon="mdi-magnify"
            variant="outlined"
            density="comfortable"
            hide-details
          />
          <button
            v-for="platform in content.site.catalog.platformFilters"
            :key="platform.value"
            type="button"
            class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors"
            :class="selectedPlatform === platform.value
              ? (isDark ? 'border-neutral-500 bg-neutral-700 text-white' : 'border-blue-600 bg-blue-50 text-blue-800')
              : (isDark ? 'border-neutral-800 text-neutral-300 hover:border-neutral-600' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300')"
            :aria-label="platform.tooltip"
            :aria-pressed="selectedPlatform === platform.value"
            @click="selectedPlatform = selectedPlatform === platform.value ? 'Todos' : platform.value"
          >
            <v-icon :icon="platform.icon" size="18" />
            {{ platform.label }}
          </button>
        </div>

        <p class="mt-6 text-sm text-slate-500 dark:text-neutral-400" aria-live="polite">
          {{ content.site.catalog.results.replace('{count}', visibleProducts.length) }}
        </p>
        <div v-if="visibleProducts.length" class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          <ProductCard
            v-for="product in visibleProducts"
            :key="product.id"
            :product="product"
            :contact-href="content.site.contact.whatsapp.href"
          />
        </div>
        <div v-else class="mt-5 rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-neutral-700">
          <v-icon class="text-slate-400" icon="mdi-text-search" size="36" />
          <p class="mt-3 font-semibold text-slate-800 dark:text-neutral-200">{{ content.site.catalog.emptyStateTitle }}</p>
          <p class="mt-1 text-sm text-slate-500 dark:text-neutral-400">{{ content.site.catalog.emptyState }}</p>
        </div>
      </div>
    </v-container>
  </section>
</template>
