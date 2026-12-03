<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTheme } from 'vuetify'
import content from './data/site-content.json'
import products from './data/products.json'
import CatalogPage from './CatalogPage.vue'
import ProductCard from './ProductCard.vue'

const theme = useTheme()
const isDark = computed(() => theme.global.current.value.dark)
const logoSrc = `${import.meta.env.BASE_URL}ccrodrigues-logo-completo.png`
const menuOpen = ref(false)
const selectedType = ref('todos')
const selectedPlatform = ref('Todos')
const searchQuery = ref('')
const isCatalogPage = ref(window.location.hash === '#catalogo')
const whatsappReminderActive = ref(false)
const whatsappSoundEnabled = ref(true)
const whatsappReminderInterval = 60 * 1000
let whatsappReminderTimer
let whatsappReminderResetTimer
let whatsappAudioContext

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

function toggleTheme() {
  theme.change(isDark.value ? 'light' : 'dark')
}

function handleHashChange() {
  const nextIsCatalogPage = window.location.hash === '#catalogo'

  if (nextIsCatalogPage === isCatalogPage.value) {
    return
  }

  isCatalogPage.value = nextIsCatalogPage
  void nextTick(() => {
    if (nextIsCatalogPage) {
      window.scrollTo(0, 0)
      return
    }

    const targetId = window.location.hash.slice(1)
    document.getElementById(targetId)?.scrollIntoView()
  })
}

function getServiceWhatsappHref(serviceTitle) {
  const message = encodeURIComponent(`Olá! Tenho interesse em ${serviceTitle}.`)
  return `${content.site.contact.whatsapp.href}?text=${message}`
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
  window.addEventListener('hashchange', handleHashChange)

  if (window.localStorage.getItem('site-theme') === 'dark') {
    theme.change('dark')
  }

  if (isCatalogPage.value) {
    window.scrollTo(0, 0)
  }

  document.addEventListener('pointerdown', unlockWhatsappAudio)
  document.addEventListener('keydown', unlockWhatsappAudio)
  whatsappReminderTimer = window.setInterval(notifyWhatsapp, whatsappReminderInterval)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', handleHashChange)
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
    <div class="min-h-screen bg-white text-slate-800 transition-colors dark:!bg-black dark:!text-neutral-100">
      <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-neutral-800 dark:bg-black/90">
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a class="flex items-center" href="#inicio" :aria-label="content.site.brand">
            <img
              class="h-12 w-auto max-w-[180px] object-contain dark:brightness-0 dark:invert"
              :src="logoSrc"
              :alt="content.site.brand"
            />
          </a>

          <nav v-if="!isCatalogPage" class="hidden items-center gap-7 md:flex" aria-label="Navegação principal">
            <a
              v-for="item in content.site.navigation"
              :key="item.href"
              class="text-sm font-medium text-slate-600 transition hover:text-blue-600 dark:text-neutral-300 dark:hover:text-white"
              :href="item.href"
            >
              {{ item.label }}
            </a>
          </nav>
          <a
            v-else
            class="hidden items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-600 dark:text-neutral-300 dark:hover:text-white md:flex"
            href="#inicio"
          >
            <v-icon icon="mdi-arrow-left" size="18" />
            Voltar ao início
          </a>

          <div class="flex items-center gap-2">
            <v-btn
              class="dark:!text-neutral-100"
              icon
              variant="text"
              :aria-label="isDark ? 'Ativar modo claro' : 'Ativar modo escuro'"
              :aria-pressed="isDark"
              @click="toggleTheme"
            >
              <v-icon :icon="isDark ? 'mdi-white-balance-sunny' : 'mdi-moon-waning-crescent'" />
            </v-btn>
            <v-btn
              class="md:!hidden dark:!text-neutral-100"
              icon
              variant="text"
              :aria-label="menuOpen ? 'Fechar menu' : 'Abrir menu'"
              :aria-expanded="menuOpen"
              @click="menuOpen = !menuOpen"
            >
              <v-icon :icon="menuOpen ? 'mdi-close' : 'mdi-menu'" />
            </v-btn>
            <v-btn
              v-if="!isCatalogPage"
              class="!hidden sm:!inline-flex"
              color="primary"
              variant="flat"
              rounded="lg"
              href="#catalogo"
            >
              {{ content.site.ui.catalogButton }}
            </v-btn>
          </div>
        </div>

        <nav
          v-if="menuOpen"
          class="border-t border-slate-200 bg-white px-4 py-3 dark:border-neutral-800 dark:!bg-neutral-950 md:hidden"
          aria-label="Navegação móvel"
        >
          <template v-if="!isCatalogPage">
            <a
              v-for="item in content.site.navigation"
              :key="item.href"
              class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
              :href="item.href"
              @click="menuOpen = false"
            >
              {{ item.label }}
            </a>
          </template>
          <a
            v-else
            class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 dark:text-neutral-200 dark:hover:bg-neutral-800"
            href="#inicio"
            @click="menuOpen = false"
          >
            Voltar ao início
          </a>
          <a
            v-if="!isCatalogPage"
            class="mt-2 block rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white dark:bg-neutral-700 dark:hover:bg-neutral-600"
            href="#catalogo"
            @click="menuOpen = false"
          >
            {{ content.site.ui.catalogButton }}
          </a>
        </nav>
      </header>

      <main>
        <CatalogPage v-if="isCatalogPage" />
        <template v-else>
        <section id="inicio" class="relative scroll-mt-20 overflow-hidden">
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-cyan-50 dark:from-neutral-900 dark:via-black dark:to-black" />
          <div class="pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl dark:bg-neutral-500/10" />
          <div class="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-32">
            <div>
              <div class="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-200">
                <v-icon icon="mdi-check-decagram" size="18" />
                {{ content.site.hero.eyebrow }}
              </div>
              <h1 class="max-w-3xl text-4xl font-black leading-tight tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">
                {{ content.site.hero.title }}
              </h1>
              <p class="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-neutral-300">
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
                  class="dark:!text-neutral-100 dark:!border-neutral-500"
                  variant="outlined"
                  size="large"
                  rounded="lg"
                  :href="content.site.hero.secondaryCta.href"
                >
                  {{ content.site.hero.secondaryCta.label }}
                </v-btn>
              </div>
              <div class="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600 dark:text-neutral-300">
                <span v-for="point in content.site.hero.highlights" :key="point" class="inline-flex items-center gap-2">
                  <v-icon color="success" icon="mdi-check-circle" size="18" />
                  {{ point }}
                </span>
              </div>
            </div>

            <div class="relative mx-auto w-full max-w-xl">
              <div class="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-blue-300/40 to-cyan-200/40 blur-2xl dark:from-neutral-700/20 dark:to-neutral-700/10" />
              <div class="relative overflow-hidden rounded-3xl border border-white/80 bg-white p-5 shadow-2xl shadow-blue-900/10 dark:border-neutral-800 dark:!bg-neutral-900 sm:p-7">
                <div class="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-neutral-800">
                  <div class="flex items-center gap-3">
                    <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
                      <v-icon icon="mdi-view-dashboard-outline" />
                    </span>
                    <div>
                      <p class="font-bold text-slate-900 dark:text-neutral-100">{{ content.site.hero.visual.title }}</p>
                      <p class="text-xs text-slate-500 dark:text-neutral-400">{{ content.site.hero.visual.subtitle }}</p>
                    </div>
                  </div>
                  <v-icon class="text-slate-400" icon="mdi-dots-horizontal" />
                </div>
                <div class="grid grid-cols-2 gap-3 py-5">
                  <div
                    v-for="stat in content.site.hero.stats"
                    :key="stat.label"
                    class="rounded-2xl bg-slate-50 p-4 dark:bg-neutral-800"
                  >
                    <v-icon class="mb-3 text-blue-600 dark:text-neutral-300" :icon="stat.icon" />
                    <p class="text-xl font-bold text-slate-900 dark:text-neutral-100">{{ stat.value }}</p>
                    <p class="mt-1 text-xs text-slate-500 dark:text-neutral-400">{{ stat.label }}</p>
                  </div>
                </div>
                <div class="rounded-2xl bg-blue-600 p-5 text-white dark:bg-neutral-700">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm text-blue-100 dark:text-neutral-300">{{ content.site.hero.visual.highlightLabel }}</p>
                      <p class="mt-1 text-lg font-bold">
                        {{ activeProducts[0]?.name || content.site.hero.visual.emptyCatalogLabel }}
                      </p>
                    </div>
                    <v-icon class="text-blue-100 dark:text-neutral-300" icon="mdi-arrow-top-right" size="28" />
                  </div>
                  <div class="mt-5 h-2 overflow-hidden rounded-full bg-blue-500 dark:bg-neutral-600">
                    <div class="h-full w-3/4 rounded-full bg-white" />
                  </div>
                  <div class="mt-2 flex justify-between text-xs text-blue-100 dark:text-neutral-300">
                    <span>{{ content.site.hero.visual.footerLabel }}</span>
                    <span>{{ activeProducts.length }} {{ content.site.hero.visual.itemsLabel }}</span>
                  </div>
                </div>
              </div>
              <div class="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl dark:border-neutral-700 dark:!bg-neutral-800 sm:flex">
                <span class="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-neutral-700 dark:text-neutral-200">
                  <v-icon icon="mdi-lightning-bolt" />
                </span>
                <div>
                  <p class="text-sm font-bold text-slate-900 dark:text-neutral-100">{{ content.site.hero.visual.badgeTitle }}</p>
                  <p class="text-xs text-slate-500 dark:text-neutral-400">{{ content.site.hero.visual.badgeSubtitle }}</p>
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
                    class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:!bg-neutral-900"
                    :class="{ 'mt-8': index % 2 === 1 }"
                  >
                    <span class="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
                      <v-icon :icon="feature.icon" />
                    </span>
                    <h3 class="font-bold text-slate-900 dark:text-neutral-100">{{ feature.title }}</h3>
                    <p class="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-400">{{ feature.description }}</p>
                  </div>
                </div>
              </div>
              <div class="order-1 lg:order-2">
                <p class="section-eyebrow">{{ content.site.about.eyebrow }}</p>
                <h2 class="section-title">{{ content.site.about.title }}</h2>
                <p
                  v-for="paragraph in content.site.about.paragraphs"
                  :key="paragraph"
                  class="mt-5 leading-7 text-slate-600 dark:text-neutral-300"
                >
                  {{ paragraph }}
                </p>
                <a class="mt-7 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-800 dark:text-neutral-200 dark:hover:text-white" href="#como-funciona">
                  {{ content.site.ui.aboutLink }}
                  <v-icon icon="mdi-arrow-right" size="18" />
                </a>
              </div>
            </div>
          </v-container>
        </section>

        <section id="como-funciona" class="scroll-mt-20 bg-slate-50 py-20 dark:bg-neutral-900/50 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-3xl text-center">
              <p class="section-eyebrow">{{ content.site.process.eyebrow }}</p>
              <h2 class="section-title">{{ content.site.process.title }}</h2>
              <p class="mt-4 leading-7 text-slate-600 dark:text-neutral-300">{{ content.site.process.description }}</p>
            </div>
            <div class="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-3">
              <v-card
                v-for="(step, index) in content.site.process.steps"
                :key="step.title"
                class="!rounded-2xl !border !border-slate-200 !bg-white !p-6 dark:!border-neutral-800 dark:!bg-neutral-950"
                elevation="0"
              >
                <div class="flex items-center justify-between">
                  <span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
                    <v-icon :icon="step.icon" />
                  </span>
                  <span class="text-4xl font-black text-slate-100 dark:text-neutral-700">0{{ index + 1 }}</span>
                </div>
                <h3 class="mt-6 text-lg font-bold text-slate-900 dark:text-neutral-100">{{ step.title }}</h3>
                <p class="mt-3 text-sm leading-6 text-slate-600 dark:text-neutral-400">{{ step.description }}</p>
              </v-card>
            </div>
            <div class="mx-auto mt-5 grid max-w-6xl gap-5 md:grid-cols-2">
              <v-card
                v-for="detail in content.site.process.details"
                :key="detail.title"
                class="!rounded-2xl !border !border-slate-200 !bg-white !p-5 dark:!border-neutral-800 dark:!bg-neutral-950"
                elevation="0"
              >
                <div class="flex items-start gap-4">
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
                    <v-icon :icon="detail.icon" />
                  </span>
                  <div>
                    <h3 class="font-bold text-slate-900 dark:text-neutral-100">{{ detail.title }}</h3>
                    <p class="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-400">{{ detail.description }}</p>
                  </div>
                </div>
              </v-card>
            </div>
          </v-container>
        </section>

        <section id="servicos" class="scroll-mt-20 py-20 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-3xl text-center">
              <p class="section-eyebrow">{{ content.site.services.eyebrow }}</p>
              <h2 class="section-title">{{ content.site.services.title }}</h2>
              <p class="mt-4 leading-7 text-slate-600 dark:text-neutral-300">{{ content.site.services.description }}</p>
            </div>
            <div class="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-2">
              <article
                v-for="service in content.site.services.items"
                :key="service.title"
                class="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:!bg-neutral-900"
              >
                <span class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
                  <v-icon :icon="service.icon" />
                </span>
                <h3 class="mt-5 text-lg font-bold text-slate-900 dark:text-neutral-100">{{ service.title }}</h3>
                <p class="mt-3 flex-1 leading-7 text-slate-600 dark:text-neutral-300">{{ service.description }}</p>
                <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5 dark:border-neutral-800">
                  <span class="text-lg font-bold text-slate-900 dark:text-neutral-100">{{ service.price }}</span>
                  <v-btn
                    color="success"
                    variant="flat"
                    rounded="lg"
                    prepend-icon="mdi-whatsapp"
                    :href="getServiceWhatsappHref(service.title)"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ content.site.services.ctaLabel }}
                  </v-btn>
                </div>
              </article>
            </div>
            <div class="mx-auto mt-6 max-w-5xl rounded-2xl border border-blue-100 bg-blue-50 p-6 dark:border-neutral-700 dark:bg-neutral-900">
              <h3 class="font-bold text-slate-900 dark:text-neutral-100">{{ content.site.services.extraProgramsTitle }}</h3>
              <p class="mt-2 leading-7 text-slate-600 dark:text-neutral-300">{{ content.site.services.extraProgramsDescription }}</p>
              <p class="mt-4 text-sm leading-6 text-slate-600 dark:text-neutral-300">{{ content.site.services.licenseAndInstallation }}</p>
              <a
                class="mt-5 inline-flex items-center gap-2 font-semibold text-green-700 hover:text-green-800 dark:text-neutral-200 dark:hover:text-white"
                :href="getServiceWhatsappHref(content.site.services.extraProgramsTitle)"
                target="_blank"
                rel="noopener noreferrer"
              >
                <v-icon icon="mdi-whatsapp" />
                {{ content.site.services.ctaLabel }}
              </a>
            </div>
          </v-container>
        </section>

        <section id="depoimentos" class="scroll-mt-20 bg-blue-50/70 py-20 dark:bg-neutral-900/50 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-3xl text-center">
              <p class="section-eyebrow">{{ content.site.testimonials.eyebrow }}</p>
              <h2 class="section-title">{{ content.site.testimonials.title }}</h2>
              <p class="mt-4 leading-7 text-slate-600 dark:text-neutral-300">{{ content.site.testimonials.description }}</p>
            </div>
            <div class="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-3">
              <v-card
                v-for="testimonial in content.site.testimonials.items"
                :key="testimonial.id"
                class="!rounded-2xl !border !border-blue-100 !bg-white !p-6 dark:!border-neutral-800 dark:!bg-neutral-900"
                elevation="0"
              >
                <div class="flex gap-1 text-amber-500" :aria-label="content.site.ui.ratingLabel">
                  <v-icon v-for="star in 5" :key="star" icon="mdi-star" size="18" />
                </div>
                <blockquote class="mt-4 leading-7 text-slate-700 dark:text-neutral-300">
                  “{{ testimonial.quote }}”
                </blockquote>
                <div class="mt-6 flex items-center gap-3">
                  <span class="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-neutral-800 dark:text-neutral-200">
                    {{ testimonial.name.charAt(0) }}
                  </span>
                  <div>
                    <p class="text-sm font-bold text-slate-900 dark:text-neutral-100">{{ testimonial.name }}</p>
                    <p class="text-xs text-slate-500 dark:text-neutral-400">{{ testimonial.detail }}</p>
                  </div>
                </div>
              </v-card>
            </div>
          </v-container>
        </section>

        <section id="produtos" class="scroll-mt-20 bg-slate-50 py-20 dark:bg-neutral-900/50 sm:py-24">
          <v-container>
            <div class="mx-auto max-w-6xl">
              <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div>
                  <p class="section-eyebrow">{{ content.site.catalog.eyebrow }}</p>
                  <h2 class="section-title">{{ content.site.catalog.title }}</h2>
                  <p class="mt-4 max-w-2xl leading-7 text-slate-600 dark:text-neutral-300">{{ content.site.catalog.description }}</p>
                </div>
                <v-btn
                  color="primary"
                  variant="flat"
                  rounded="lg"
                  append-icon="mdi-arrow-right"
                  href="#catalogo"
                >
                  Ver catálogo completo
                </v-btn>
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
                        ? (isDark ? 'border-neutral-500 bg-neutral-700 text-white' : 'border-blue-600 bg-blue-50 text-blue-800')
                        : (isDark ? 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-600' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300')"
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
                        ? (isDark ? 'bg-neutral-700 text-white' : 'bg-blue-50 text-blue-800')
                        : (isDark ? 'text-neutral-300 hover:bg-neutral-800' : 'text-slate-600 hover:bg-slate-200')"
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
                        ? (isDark ? 'border-neutral-500 bg-neutral-700 text-white' : 'border-blue-600 bg-blue-50 text-blue-800')
                        : (isDark ? 'border-neutral-800 text-neutral-300 hover:border-neutral-600' : 'border-slate-200 text-slate-700 hover:border-blue-300')"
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

              <p class="mt-6 text-sm text-slate-500 dark:text-neutral-400" aria-live="polite">
                {{ content.site.catalog.results.replace('{count}', visibleProducts.length) }}
              </p>
              <div v-if="visibleProducts.length" class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                <ProductCard
                  v-for="product in visibleProducts"
                  :key="product.id"
                  :product="product"
                  :contact-href="content.site.contact.href"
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

        <section id="contato" class="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24">
          <div class="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-blue-700 px-6 py-12 text-white dark:bg-neutral-800 sm:px-12 sm:py-14">
            <div class="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p class="text-sm font-semibold uppercase tracking-widest text-blue-200 dark:text-neutral-300">{{ content.site.contact.eyebrow }}</p>
                <h2 class="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{{ content.site.contact.title }}</h2>
                <p class="mt-4 max-w-2xl leading-7 text-blue-100 dark:text-neutral-200">{{ content.site.contact.description }}</p>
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
        </template>
      </main>

      <footer class="border-t border-slate-200 bg-white py-8 dark:border-neutral-800 dark:!bg-black">
        <v-container>
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <a class="font-bold text-slate-900 dark:text-neutral-100" href="#inicio">{{ content.site.brand }}</a>
              <p class="mt-1 text-sm text-slate-500 dark:text-neutral-400">{{ content.site.footer }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
              <a class="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700 dark:text-neutral-300 dark:hover:text-white" :href="content.site.contact.href">
                <v-icon icon="mdi-email-outline" size="18" />
                {{ content.site.contact.email }}
              </a>
              <a
                class="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-green-700 dark:text-neutral-300 dark:hover:text-white"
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
          class="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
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
