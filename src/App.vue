<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTheme } from 'vuetify'
import content from './data/site-content.json'
import products from './data/products.json'

const theme = useTheme()
const isDark = computed(() => theme.global.current.value.dark)
const menuOpen = ref(false)
const selectedType = ref('todos')
const selectedPlatform = ref('Todos')
const searchQuery = ref('')
const openProductId = ref(null)
const whatsappReminderActive = ref(false)
const whatsappSoundEnabled = ref(true)
const whatsappReminderInterval = 10 * 1000
let whatsappReminderTimer
let whatsappReminderResetTimer
let whatsappAudioContext

const activeProducts = computed(() =>
  products
    .filter((product) => product.active)
    .sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0)),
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

watch(visibleProducts, (products) => {
  if (openProductId.value && !products.some((product) => product.id === openProductId.value)) {
    openProductId.value = null
  }
})

function toggleProduct(productId) {
  openProductId.value = openProductId.value === productId ? null : productId
}

function toggleTheme() {
  theme.change(isDark.value ? 'light' : 'dark')
}

function formatPrice(product) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: product.currency,
  }).format(product.price)
}

function assetUrl(path) {
  return new URL(path, new URL(import.meta.env.BASE_URL, window.location.origin)).toString()
}

function removeWhatsappAudioUnlockListeners() {
  document.removeEventListener('pointerdown', unlockWhatsappAudio)
  document.removeEventListener('keydown', unlockWhatsappAudio)
}

function unlockWhatsappAudio() {
  if (!whatsappSoundEnabled.value) {
    return
  }

  if (!window.AudioContext) {
    whatsappSoundEnabled.value = false
    removeWhatsappAudioUnlockListeners()
    console.warn('Este navegador não oferece suporte ao aviso sonoro.')
    return
  }

  try {
    whatsappAudioContext ??= new window.AudioContext()
  } catch (error) {
    whatsappSoundEnabled.value = false
    removeWhatsappAudioUnlockListeners()
    console.warn('Não foi possível iniciar o aviso sonoro do WhatsApp.', error)
    return
  }

  if (whatsappAudioContext.state === 'running') {
    removeWhatsappAudioUnlockListeners()
    return
  }

  void whatsappAudioContext.resume().then(() => {
    if (whatsappAudioContext.state === 'running') {
      removeWhatsappAudioUnlockListeners()
    }
  }).catch((error) => {
    console.warn('Não foi possível habilitar o aviso sonoro do WhatsApp.', error)
  })
}

function playWhatsappChime() {
  if (
    !whatsappSoundEnabled.value ||
    !whatsappAudioContext ||
    whatsappAudioContext.state !== 'running'
  ) {
    return
  }

  const now = whatsappAudioContext.currentTime
  const partials = [
    { frequency: 880, volume: 0.07 },
    { frequency: 1320, volume: 0.035 },
    { frequency: 1760, volume: 0.022 },
    { frequency: 2240, volume: 0.014 },
    { frequency: 2860, volume: 0.008 },
  ]

  partials.forEach(({ frequency, volume: peakVolume }) => {
    const oscillator = whatsappAudioContext.createOscillator()
    const volume = whatsappAudioContext.createGain()

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, now)
    volume.gain.setValueAtTime(0.0001, now)
    volume.gain.exponentialRampToValueAtTime(peakVolume, now + 0.008)
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 2)
    oscillator.connect(volume)
    volume.connect(whatsappAudioContext.destination)
    oscillator.start(now)
    oscillator.stop(now + 2.01)
  })
}

function notifyWhatsapp() {
  if (document.visibilityState !== 'visible') {
    return
  }

  whatsappReminderActive.value = true
  window.clearTimeout(whatsappReminderResetTimer)
  whatsappReminderResetTimer = window.setTimeout(() => {
    whatsappReminderActive.value = false
  }, 700)
  playWhatsappChime()
}

function toggleWhatsappSound() {
  whatsappSoundEnabled.value = !whatsappSoundEnabled.value

  if (whatsappSoundEnabled.value) {
    unlockWhatsappAudio()
  }
}

onMounted(() => {
  if (window.localStorage.getItem('site-theme') === 'dark') {
    theme.change('dark')
  }

  document.addEventListener('pointerdown', unlockWhatsappAudio)
  document.addEventListener('keydown', unlockWhatsappAudio)
  whatsappReminderTimer = window.setInterval(notifyWhatsapp, whatsappReminderInterval)
})

onBeforeUnmount(() => {
  window.clearInterval(whatsappReminderTimer)
  window.clearTimeout(whatsappReminderResetTimer)
  removeWhatsappAudioUnlockListeners()

  if (whatsappAudioContext && whatsappAudioContext.state !== 'closed') {
    void whatsappAudioContext.close().catch((error) => {
      console.warn('Não foi possível encerrar o áudio do WhatsApp.', error)
    })
  }
})

watch(isDark, (dark) => {
  window.localStorage.setItem('site-theme', dark ? 'dark' : 'light')
})
</script>

<template>
  <v-app :class="{ dark: isDark }">
    <div class="min-h-screen bg-white text-slate-800 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a class="flex items-center gap-2 font-bold tracking-tight text-slate-900 dark:text-white" href="#inicio">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <v-icon icon="mdi-layers-triple" size="21" />
            </span>
            <span>{{ content.site.brand }}</span>
          </a>

          <nav class="hidden items-center gap-7 md:flex" aria-label="Navegação principal">
            <a
              v-for="item in content.site.navigation"
              :key="item.href"
              class="text-sm font-medium text-slate-600 transition hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
              :href="item.href"
            >
              {{ item.label }}
            </a>
          </nav>

          <div class="flex items-center gap-2">
            <v-btn
              icon
              variant="text"
              :aria-label="isDark ? 'Ativar modo claro' : 'Ativar modo escuro'"
              :aria-pressed="isDark"
              @click="toggleTheme"
            >
              <v-icon :icon="isDark ? 'mdi-white-balance-sunny' : 'mdi-moon-waning-crescent'" />
            </v-btn>
            <v-btn
              class="md:!hidden"
              icon
              variant="text"
              :aria-label="menuOpen ? 'Fechar menu' : 'Abrir menu'"
              :aria-expanded="menuOpen"
              @click="menuOpen = !menuOpen"
            >
              <v-icon :icon="menuOpen ? 'mdi-close' : 'mdi-menu'" />
            </v-btn>
            <v-btn
              class="!hidden sm:!inline-flex"
              color="primary"
              variant="flat"
              rounded="lg"
              href="#produtos"
            >
              {{ content.site.ui.catalogButton }}
            </v-btn>
          </div>
        </div>

        <nav
          v-if="menuOpen"
          class="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950 md:hidden"
          aria-label="Navegação móvel"
        >
          <a
            v-for="item in content.site.navigation"
            :key="item.href"
            class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-900"
            :href="item.href"
            @click="menuOpen = false"
          >
            {{ item.label }}
          </a>
          <a
            class="mt-2 block rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white"
            href="#produtos"
            @click="menuOpen = false"
          >
            {{ content.site.ui.catalogButton }}
          </a>
        </nav>
      </header>

      <main>
        <section id="inicio" class="relative scroll-mt-20 overflow-hidden">
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-cyan-50 dark:from-blue-950/50 dark:via-slate-950 dark:to-slate-950" />
          <div class="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl dark:bg-blue-500/10" />
          <div class="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-32">
            <div>
              <div class="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm dark:border-blue-900 dark:bg-slate-900/80 dark:text-blue-300">
                <v-icon icon="mdi-check-decagram" size="18" />
                {{ content.site.hero.eyebrow }}
              </div>
              <h1 class="max-w-3xl text-4xl font-black leading-tight tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">
                {{ content.site.hero.title }}
              </h1>
              <p class="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
                {{ content.site.hero.description }}
              </p>
              <div class="mt-8 flex flex-col gap-3 sm:flex-row">
                <v-btn
                  color="primary"
                  variant="flat"
                  size="large"
                  rounded="lg"
                  append-icon="mdi-arrow-right"
                  :href="content.site.hero.primaryCta.href"
                >
                  {{ content.site.hero.primaryCta.label }}
                </v-btn>
                <v-btn
                  variant="outlined"
                  size="large"
                  rounded="lg"
                  :href="content.site.hero.secondaryCta.href"
                >
                  {{ content.site.hero.secondaryCta.label }}
                </v-btn>
              </div>
              <div class="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600 dark:text-slate-300">
                <span v-for="point in content.site.hero.highlights" :key="point" class="inline-flex items-center gap-2">
                  <v-icon color="success" icon="mdi-check-circle" size="18" />
                  {{ point }}
                </span>
              </div>
            </div>

            <div class="relative mx-auto w-full max-w-xl">
              <div class="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-blue-300/40 to-cyan-200/40 blur-2xl dark:from-blue-700/20 dark:to-cyan-700/10" />
              <div class="relative overflow-hidden rounded-3xl border border-white/80 bg-white p-5 shadow-2xl shadow-blue-900/10 dark:border-slate-700 dark:bg-slate-900 sm:p-7">
                <div class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div class="flex items-center gap-3">
                    <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <v-icon icon="mdi-view-dashboard-outline" />
                    </span>
                    <div>
                      <p class="font-bold text-slate-900 dark:text-white">{{ content.site.hero.visual.title }}</p>
                      <p class="text-xs text-slate-500 dark:text-slate-400">{{ content.site.hero.visual.subtitle }}</p>
                    </div>
                  </div>
                  <v-icon class="text-slate-400" icon="mdi-dots-horizontal" />
                </div>
                <div class="grid grid-cols-2 gap-3 py-5">
                  <div
                    v-for="stat in content.site.hero.stats"
                    :key="stat.label"
                    class="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70"
                  >
                    <v-icon class="mb-3 text-blue-600 dark:text-blue-400" :icon="stat.icon" />
                    <p class="text-xl font-bold text-slate-900 dark:text-white">{{ stat.value }}</p>
                    <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ stat.label }}</p>
                  </div>
                </div>
                <div class="rounded-2xl bg-blue-600 p-5 text-white">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm text-blue-100">{{ content.site.hero.visual.highlightLabel }}</p>
                      <p class="mt-1 text-lg font-bold">
                        {{ activeProducts[0]?.name || content.site.hero.visual.emptyCatalogLabel }}
                      </p>
                    </div>
                    <v-icon class="text-blue-100" icon="mdi-arrow-top-right" size="28" />
                  </div>
                  <div class="mt-5 h-2 overflow-hidden rounded-full bg-blue-500">
                    <div class="h-full w-3/4 rounded-full bg-white" />
                  </div>
                  <div class="mt-2 flex justify-between text-xs text-blue-100">
                    <span>{{ content.site.hero.visual.footerLabel }}</span>
                    <span>{{ activeProducts.length }} {{ content.site.hero.visual.itemsLabel }}</span>
                  </div>
                </div>
              </div>
              <div class="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl dark:border-slate-700 dark:bg-slate-800 sm:flex">
                <span class="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <v-icon icon="mdi-lightning-bolt" />
                </span>
                <div>
                  <p class="text-sm font-bold text-slate-900 dark:text-white">{{ content.site.hero.visual.badgeTitle }}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">{{ content.site.hero.visual.badgeSubtitle }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="sobre" class="scroll-mt-20 py-20 sm:py-24">
          <v-container>
            <div class="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
              <div class="order-2 lg:order-1">
                <div class="grid grid-cols-2 gap-4">
                  <div
                    v-for="(feature, index) in content.site.about.features"
                    :key="feature.title"
                    class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    :class="{ 'mt-8': index % 2 === 1 }"
                  >
                    <span class="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <v-icon :icon="feature.icon" />
                    </span>
                    <h3 class="font-bold text-slate-900 dark:text-white">{{ feature.title }}</h3>
                    <p class="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{{ feature.description }}</p>
                  </div>
                </div>
              </div>
              <div class="order-1 lg:order-2">
                <p class="section-eyebrow">{{ content.site.about.eyebrow }}</p>
                <h2 class="section-title">{{ content.site.about.title }}</h2>
                <p
                  v-for="paragraph in content.site.about.paragraphs"
                  :key="paragraph"
                  class="mt-5 leading-7 text-slate-600 dark:text-slate-300"
                >
                  {{ paragraph }}
                </p>
                <a class="mt-7 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200" href="#como-funciona">
                  {{ content.site.ui.aboutLink }}
                  <v-icon icon="mdi-arrow-right" size="18" />
                </a>
              </div>
            </div>
          </v-container>
        </section>

        <section id="como-funciona" class="scroll-mt-20 bg-slate-50 py-20 dark:bg-slate-900/50 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-3xl text-center">
              <p class="section-eyebrow">{{ content.site.process.eyebrow }}</p>
              <h2 class="section-title">{{ content.site.process.title }}</h2>
              <p class="mt-4 leading-7 text-slate-600 dark:text-slate-300">{{ content.site.process.description }}</p>
            </div>
            <div class="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-3">
              <v-card
                v-for="(step, index) in content.site.process.steps"
                :key="step.title"
                class="!rounded-2xl !border !border-slate-200 !bg-white !p-6 dark:!border-slate-800 dark:!bg-slate-950"
                elevation="0"
              >
                <div class="flex items-center justify-between">
                  <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    <v-icon :icon="step.icon" />
                  </span>
                  <span class="text-4xl font-black text-slate-100 dark:text-slate-800">0{{ index + 1 }}</span>
                </div>
                <h3 class="mt-6 text-lg font-bold text-slate-900 dark:text-white">{{ step.title }}</h3>
                <p class="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{{ step.description }}</p>
              </v-card>
            </div>
            <div class="mx-auto mt-5 grid max-w-6xl gap-5 md:grid-cols-2">
              <v-card
                v-for="detail in content.site.process.details"
                :key="detail.title"
                class="!rounded-2xl !border !border-slate-200 !bg-white !p-5 dark:!border-slate-800 dark:!bg-slate-950"
                elevation="0"
              >
                <div class="flex items-start gap-4">
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    <v-icon :icon="detail.icon" />
                  </span>
                  <div>
                    <h3 class="font-bold text-slate-900 dark:text-white">{{ detail.title }}</h3>
                    <p class="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{{ detail.description }}</p>
                  </div>
                </div>
              </v-card>
            </div>
          </v-container>
        </section>

        <section id="requisitos" class="scroll-mt-20 py-20 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-3xl text-center">
              <p class="section-eyebrow">{{ content.site.requirements.eyebrow }}</p>
              <h2 class="section-title">{{ content.site.requirements.title }}</h2>
              <p class="mt-4 leading-7 text-slate-600 dark:text-slate-300">{{ content.site.requirements.description }}</p>
            </div>
            <div class="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-2">
              <v-card
                v-for="group in content.site.requirements.groups"
                :key="group.title"
                class="!rounded-2xl !border !border-slate-200 !bg-white !p-6 dark:!border-slate-800 dark:!bg-slate-900"
                elevation="0"
              >
                <div class="flex items-center gap-3">
                  <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    <v-icon :icon="group.icon" />
                  </span>
                  <h3 class="text-lg font-bold text-slate-900 dark:text-white">{{ group.title }}</h3>
                </div>
                <ul class="mt-6 space-y-4">
                  <li v-for="item in group.items" :key="item.label" class="flex justify-between gap-4 border-b border-slate-100 pb-3 text-sm last:border-0 dark:border-slate-800">
                    <span class="text-slate-500 dark:text-slate-400">{{ item.label }}</span>
                    <span class="text-right font-medium text-slate-800 dark:text-slate-200">{{ item.value }}</span>
                  </li>
                </ul>
              </v-card>
            </div>
          </v-container>
        </section>

        <section id="depoimentos" class="scroll-mt-20 bg-blue-50/70 py-20 dark:bg-blue-950/20 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-3xl text-center">
              <p class="section-eyebrow">{{ content.site.testimonials.eyebrow }}</p>
              <h2 class="section-title">{{ content.site.testimonials.title }}</h2>
              <p class="mt-4 leading-7 text-slate-600 dark:text-slate-300">{{ content.site.testimonials.description }}</p>
            </div>
            <div class="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-3">
              <v-card
                v-for="testimonial in content.site.testimonials.items"
                :key="testimonial.id"
                class="!rounded-2xl !border !border-blue-100 !bg-white !p-6 dark:!border-slate-800 dark:!bg-slate-900"
                elevation="0"
              >
                <div class="flex gap-1 text-amber-500" :aria-label="content.site.ui.ratingLabel">
                  <v-icon v-for="star in 5" :key="star" icon="mdi-star" size="18" />
                </div>
                <blockquote class="mt-4 leading-7 text-slate-700 dark:text-slate-300">
                  “{{ testimonial.quote }}”
                </blockquote>
                <div class="mt-6 flex items-center gap-3">
                  <span class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {{ testimonial.name.charAt(0) }}
                  </span>
                  <div>
                    <p class="text-sm font-bold text-slate-900 dark:text-white">{{ testimonial.name }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">{{ testimonial.detail }}</p>
                  </div>
                </div>
              </v-card>
            </div>
          </v-container>
        </section>

        <section id="produtos" class="scroll-mt-20 bg-slate-50 py-20 dark:bg-slate-900/50 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-6xl">
              <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div>
                  <p class="section-eyebrow">{{ content.site.catalog.eyebrow }}</p>
                  <h2 class="section-title">{{ content.site.catalog.title }}</h2>
                  <p class="mt-4 max-w-2xl leading-7 text-slate-600 dark:text-slate-300">{{ content.site.catalog.description }}</p>
                </div>
              </div>

              <div class="mt-8">
                <h3 class="font-bold text-slate-900 dark:text-white">Categorias</h3>
              </div>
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
                        ? (isDark ? 'border-blue-400 bg-blue-950/60 text-blue-200' : 'border-blue-600 bg-blue-50 text-blue-800')
                        : (isDark ? 'border-slate-800 bg-slate-950 text-slate-300 hover:border-blue-700' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300')"
                      :aria-label="`${type.label}: ${productTypeCounts[type.id] || 0} ${productTypeCounts[type.id] === 1 ? 'disponível' : 'disponíveis'}`"
                      :aria-pressed="selectedType === type.id"
                      @click="selectedType = type.id"
                    >
                      <v-icon :icon="type.icon" size="26" />
                      <span class="max-w-full truncate text-[10px] font-semibold tracking-tight sm:text-xs">{{ type.shortLabel }}</span>
                      <span class="text-[9px] leading-none opacity-70">{{ productTypeCounts[type.id] || 0 }} {{ productTypeCounts[type.id] === 1 ? 'disponível' : 'disponíveis' }}</span>
                    </button>
                  </template>
                </v-tooltip>
              </div>

              <div class="mt-6 flex flex-wrap items-center gap-2">
                <v-tooltip text="Mostrar todos os produtos" location="top">
                  <template #activator="{ props }">
                    <button
                      v-bind="props"
                      type="button"
                      class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors"
                      :class="selectedType === 'todos' && selectedPlatform === 'Todos'
                        ? (isDark ? 'bg-blue-950/60 text-blue-200' : 'bg-blue-50 text-blue-800')
                        : (isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-200')"
                      :aria-pressed="selectedType === 'todos' && selectedPlatform === 'Todos'"
                      @click="selectedType = 'todos'; selectedPlatform = 'Todos'"
                    >
                      <v-icon icon="mdi-view-grid-outline" size="18" />
                      <span>Todos</span>
                    </button>
                  </template>
                </v-tooltip>
                <v-text-field
                  v-model="searchQuery"
                  class="min-w-[200px] flex-1"
                  :aria-label="content.site.catalog.searchLabel"
                  :label="content.site.catalog.searchLabel"
                  prepend-inner-icon="mdi-magnify"
                  variant="outlined"
                  density="comfortable"
                  hide-details
                />
                <v-tooltip
                  v-for="platform in content.site.catalog.platformFilters"
                  :key="platform.value"
                  :text="platform.tooltip"
                  location="top"
                >
                  <template #activator="{ props }">
                    <button
                      v-bind="props"
                      type="button"
                      class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors"
                      :class="selectedPlatform === platform.value
                        ? (isDark ? 'border-blue-400 bg-blue-950/60 text-blue-200' : 'border-blue-600 bg-blue-50 text-blue-800')
                        : (isDark ? 'border-slate-800 text-slate-300 hover:border-blue-700' : 'border-slate-200 text-slate-700 hover:border-blue-300')"
                      :aria-label="platform.tooltip"
                      :aria-pressed="selectedPlatform === platform.value"
                      @click="selectedPlatform = platform.value"
                    >
                      <v-icon :icon="platform.icon" size="18" />
                      <span>{{ platform.label }}</span>
                    </button>
                  </template>
                </v-tooltip>
              </div>

              <p class="mt-6 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
                {{ content.site.catalog.results.replace('{count}', visibleProducts.length) }}
              </p>
              <div v-if="visibleProducts.length" class="mt-5 space-y-3">
                <article
                  v-for="product in visibleProducts"
                  :key="product.id"
                  class="overflow-hidden rounded-2xl border"
                  :class="isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'"
                >
                  <h3 :id="`product-heading-${product.id}`">
                    <button
                      type="button"
                      class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-6"
                      :aria-expanded="openProductId === product.id"
                      :aria-controls="`product-details-${product.id}`"
                      @click="toggleProduct(product.id)"
                    >
                      <span class="min-w-0">
                        <span class="flex flex-wrap items-center gap-2">
                          <span class="text-lg font-bold text-slate-900 dark:text-white">{{ product.name }}</span>
                          <v-chip size="small" color="primary" variant="tonal">{{ getProductTypeLabel(product.type) }}</v-chip>
                        </span>
                        <span class="mt-1 block text-sm text-slate-500 dark:text-slate-400">{{ product.platform }} · {{ product.category }}</span>
                      </span>
                      <v-icon
                        class="shrink-0 text-slate-500 dark:text-slate-400"
                        :icon="openProductId === product.id ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                        size="24"
                      />
                    </button>
                  </h3>
                  <div
                    v-show="openProductId === product.id"
                    :id="`product-details-${product.id}`"
                    class="border-t border-slate-100 dark:border-slate-800"
                    role="region"
                    :aria-labelledby="`product-heading-${product.id}`"
                  >
                    <div class="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,0.9fr)_1.1fr]">
                      <div
                        class="flex aspect-video items-center justify-center overflow-hidden rounded-xl"
                        :class="isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-100 text-slate-400'"
                      >
                        <iframe
                          v-if="product.videoUrl"
                          class="h-full w-full"
                          :src="product.videoUrl"
                          :title="`Vídeo: ${product.name}`"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowfullscreen
                        />
                        <img
                          v-else-if="product.image"
                          class="h-full w-full object-cover"
                          :src="assetUrl(product.image)"
                          :alt="product.name"
                          loading="lazy"
                        >
                        <div v-else class="flex flex-col items-center gap-2 text-center">
                          <v-icon icon="mdi-play-circle-outline" size="44" />
                          <span class="text-sm font-medium">Espaço para vídeo</span>
                        </div>
                      </div>
                      <div class="flex flex-col">
                        <p class="text-sm font-semibold text-blue-700 dark:text-blue-300">{{ product.category }} · {{ product.platform }}</p>
                        <p class="mt-3 leading-7 text-slate-600 dark:text-slate-300">{{ product.description }}</p>
                        <div class="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
                          <span class="text-lg font-bold text-slate-900 dark:text-white">{{ formatPrice(product) }}</span>
                          <v-btn
                            color="primary"
                            variant="flat"
                            rounded="lg"
                            append-icon="mdi-arrow-right"
                            :href="product.purchaseUrl || content.site.contact.href"
                          >
                            {{ content.site.ui.productCta }}
                          </v-btn>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
              <div v-else class="mt-5 rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
                <v-icon class="text-slate-400" icon="mdi-text-search" size="36" />
                <p class="mt-3 font-semibold text-slate-800 dark:text-slate-200">{{ content.site.catalog.emptyStateTitle }}</p>
                <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ content.site.catalog.emptyState }}</p>
              </div>
            </div>
          </v-container>
        </section>

        <section id="contato" class="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24">
          <div class="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-blue-700 px-6 py-12 text-white sm:px-12 sm:py-14">
            <div class="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p class="text-sm font-semibold uppercase tracking-widest text-blue-200">{{ content.site.contact.eyebrow }}</p>
                <h2 class="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{{ content.site.contact.title }}</h2>
                <p class="mt-4 max-w-2xl leading-7 text-blue-100">{{ content.site.contact.description }}</p>
              </div>
              <div class="flex flex-wrap gap-3 md:justify-end">
                <v-btn
                  class="!bg-white !text-blue-800"
                  variant="flat"
                  size="large"
                  rounded="lg"
                  prepend-icon="mdi-email-outline"
                  :href="content.site.contact.href"
                >
                  {{ content.site.contact.ctaLabel }}
                </v-btn>
                <v-btn
                  class="!bg-[#25D366] !text-white"
                  variant="flat"
                  size="large"
                  rounded="lg"
                  prepend-icon="mdi-whatsapp"
                  :href="content.site.contact.whatsapp.href"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {{ content.site.contact.whatsapp.label }}
                </v-btn>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer class="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-slate-950">
        <v-container>
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <a class="font-bold text-slate-900 dark:text-white" href="#inicio">{{ content.site.brand }}</a>
              <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ content.site.footer }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
              <a class="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700 dark:text-slate-300 dark:hover:text-blue-300" :href="content.site.contact.href">
                <v-icon icon="mdi-email-outline" size="18" />
                {{ content.site.contact.email }}
              </a>
              <a
                class="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-green-700 dark:text-slate-300 dark:hover:text-green-400"
                :href="content.site.contact.whatsapp.href"
                target="_blank"
                rel="noopener noreferrer"
              >
                <v-icon icon="mdi-whatsapp" size="18" />
                {{ content.site.contact.whatsapp.number }}
              </a>
            </div>
          </div>
        </v-container>
      </footer>

      <div class="fixed bottom-6 right-6 z-40 flex items-end gap-2">
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          :aria-label="whatsappSoundEnabled ? 'Desativar aviso sonoro do WhatsApp' : 'Ativar aviso sonoro do WhatsApp'"
          :aria-pressed="whatsappSoundEnabled"
          :title="whatsappSoundEnabled ? 'Desativar aviso sonoro' : 'Ativar aviso sonoro'"
          @click="toggleWhatsappSound"
        >
          <v-icon :icon="whatsappSoundEnabled ? 'mdi-volume-high' : 'mdi-volume-off'" size="16" />
        </button>
        <a
          class="whatsapp-float-button inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:bg-[#20bd5a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
          :class="{ 'whatsapp-float-button--reminding': whatsappReminderActive }"
          :href="content.site.contact.whatsapp.href"
          :aria-label="`Falar pelo WhatsApp: ${content.site.contact.whatsapp.number}`"
          title="Falar pelo WhatsApp"
          target="_blank"
          rel="noopener noreferrer"
        >
          <v-icon icon="mdi-whatsapp" size="32" />
        </a>
      </div>
    </div>
  </v-app>
</template>
