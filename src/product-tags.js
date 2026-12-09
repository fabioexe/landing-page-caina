const productTagDetails = {
  new: {
    label: 'Novo',
    color: 'success',
    icon: 'mdi-star-outline',
    cardColors: {
      light: { border: '#15803d', accent: '#15803d', background: '#f0fdf4' },
      dark: { border: '#4ade80', accent: '#4ade80', background: '#052e16' },
    },
  },
  updated: {
    label: 'Atualizado',
    color: 'warning',
    icon: 'mdi-update',
    cardColors: {
      light: { border: '#b45309', accent: '#b45309', background: '#fffbeb' },
      dark: { border: '#fbbf24', accent: '#fbbf24', background: '#451a03' },
    },
  },
  popular: {
    label: 'Mais procurado',
    color: 'deep-orange-darken-3',
    icon: 'mdi-trending-up',
    cardColors: {
      light: { border: '#c2410c', accent: '#c2410c', background: '#fff7ed' },
      dark: { border: '#fb923c', accent: '#fb923c', background: '#431407' },
    },
  },
}

export function getProductTags(product) {
  return product.tags ?? (product.status ? [product.status] : [])
}

export function getProductTagDetails(tag) {
  return productTagDetails[tag] ?? {
    label: tag,
    color: 'primary',
    icon: 'mdi-tag-outline',
  }
}

export function getProductCardColors(product, isDark = false) {
  const tags = getProductTags(product)
  const mainTag = ['popular', 'updated', 'new'].find((tag) => tags.includes(tag))

  return mainTag
    ? productTagDetails[mainTag].cardColors[isDark ? 'dark' : 'light']
    : null
}
