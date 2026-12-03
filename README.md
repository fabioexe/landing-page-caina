# Nexo Digital — landing page

Landing page construída com Vue 3 (Composition API), Vuetify, Tailwind CSS e Vite.
Os textos e depoimentos demonstrativos ficam em
`src/data/site-content.json`. O catálogo de produtos fica em
`src/data/products.json`.

## Desenvolvimento

```sh
npm install
npm run dev
```

## Conteúdo

Edite `src/data/site-content.json` para alterar os textos e informações das seções.
Edite `src/data/products.json` para adicionar, alterar ou remover produtos. Cada
produto tem um `id` único, plataforma, categoria, preço, descrição e um campo
`active`; defina `active` como `false` para ocultá-lo sem apagar os dados.
`sortOrder` controla a ordem de exibição.
As imagens podem ser colocadas em `public/` e referenciadas no campo `image` com
caminho relativo, por exemplo `images/produto.webp`.

O arquivo JSON é empacotado no build. Alterações no conteúdo publicado exigem
uma nova publicação do site.
A página com o catálogo completo pode ser acessada pelo botão “Ver catálogo”
ou pelo botão exibido na seção de catálogo da página inicial.

## Build e GitHub Pages

```sh
npm run build
npm run preview
```

O workflow `.github/workflows/deploy.yml` compila e publica a branch `main` no
GitHub Pages. Em **Settings → Pages**, selecione **GitHub Actions** como fonte
de publicação. O caminho-base do Vite é configurado para o nome deste repositório
durante o workflow.

Os depoimentos atuais são demonstrativos; substitua-os por relatos reais e
autorizados antes de usar em produção.
