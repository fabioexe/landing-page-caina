# Nexo Digital — landing page

Landing page construída com Vue 3 (Composition API), Vuetify, Tailwind CSS e Vite.
Os textos, requisitos, depoimentos demonstrativos e produtos ficam em
`src/data/site-content.json`.

## Desenvolvimento

```sh
npm install
npm run dev
```

## Conteúdo

Edite `src/data/site-content.json` para adicionar, alterar ou remover informações.
Cada produto tem um `id` único, plataforma, categoria, preço, descrição e um campo
`active`; defina `active` como `false` para ocultá-lo sem apagar os dados.
`sortOrder` controla a ordem de exibição. Os textos das seções ficam agrupados
em `site` no mesmo JSON.
As imagens podem ser colocadas em `public/` e referenciadas no campo `image` com
caminho relativo, por exemplo `images/produto.webp`.

O arquivo JSON é empacotado no build. Alterações no conteúdo publicado exigem
uma nova publicação do site.

## Build e GitHub Pages

```sh
npm run build
npm run preview
```

O workflow `.github/workflows/deploy.yml` compila e publica a branch `main` no
GitHub Pages. Em **Settings → Pages**, selecione **GitHub Actions** como fonte
de publicação. O caminho-base do Vite é configurado para o nome deste repositório
durante o workflow.

Os depoimentos e dados de catálogo atuais são apenas exemplos; substitua-os por
informações reais e autorizadas antes de usar em produção.
