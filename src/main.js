import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import './style.css'
import App from './App.vue'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        dark: false,
        colors: {
          primary: '#2563eb',
          secondary: '#0f172a',
          success: '#059669',
        },
      },
      dark: {
        dark: true,
        colors: {
          primary: '#d1d5db',
          secondary: '#e5e7eb',
          success: '#34d399',
          background: '#050505',
          surface: '#171717',
        },
      },
    },
  },
})

createApp(App).use(vuetify).mount('#app')
