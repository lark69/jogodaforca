# Jogo da Forca

Um jogo simples com Node.js, HTML, CSS e JavaScript puro. Escolha as letras pelo teclado ou pelos botões. A cada erro aparece uma parte do boneco; no sexto, a partida termina. Para começar outra, clique em **Nova partida**.

## Rodar no computador

Instale o Node.js 22 ou superior. Na pasta do projeto, rode:

```sh
npm install
npm start
```

Abra http://localhost:3000. Se a porta estiver ocupada, use `PORT=8080 npm start` e abra http://localhost:8080.

Para rodar os testes:

```sh
npm test
```

Os testes usam a porta 3199 e cobrem a API, os arquivos da página, as regras do jogo e as seis partes do boneco, incluindo o reset.

## Publicar na Render

No painel da Render, crie um **Web Service** e conecte o repositório `https://github.com/lark69/jogodaforca.git`.

Use estas configurações:

| Campo | Valor |
| --- | --- |
| Branch | `main` |
| Runtime | Node |
| Root Directory | Deixe vazio |
| Build Command | `npm install` |
| Start Command | `npm start` |

Crie o serviço e aguarde o deploy. Abra a URL que a Render mostrar e teste uma partida. A rota `/api/palavra` deve retornar algo como `{"palavra":"NODE"}`.

O servidor usa a porta definida em `PORT`, com 3000 como padrão, e escuta em `0.0.0.0`.

Se o repositório não aparecer na lista, confira se o GitHub conectado à Render é o da conta certa. Nas configurações do GitHub, vá a **Applications → Installed GitHub Apps → Render → Configure** e permita acesso a `lark69/jogodaforca`. Salve e atualize a lista na Render. No serviço, confira se a branch selecionada é `main`.

Veja também a [configuração do GitHub na Render](https://render.com/docs/git-provider).
