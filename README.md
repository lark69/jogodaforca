# Jogo da Forca

Node.js, HTML, CSS e JavaScript puro, sem dependências externas. Descubra palavras de programação usando o teclado físico ou os botões. Seis erros encerram a partida; **Nova partida** busca outra palavra aleatória (ela pode se repetir).

## Executar localmente

Requer Node.js 22 ou superior e npm.

```sh
npm install
npm start
```

Abra http://localhost:3000. Para outra porta, use `PORT=8080 npm start`.

```sh
npm test
```

Os testes verificam API HTTP, arquivos estáticos e regras do jogo com DOM simulado. Precisam abrir a porta local 3199. Não substituem uma inspeção visual em navegador.

`GET /api/palavra` retorna, por exemplo, `{"palavra":"NODE"}`. O servidor entrega os arquivos de `public/`. A palavra é enviada ao navegador: este é um jogo casual, sem proteção contra consulta pelo DevTools.

## Integrar na principal

A branch de trabalho já existente foi preservada. Neste repositório a principal é `master`.

```sh
git switch master
git merge --ff-only feat/forca-ui-e-logica
npm test
git push origin master
```

Se a principal tiver avançado, faça a integração por pull request e resolva eventuais conflitos antes do merge. Configure um remoto `origin` caso ainda não exista.

## Deploy na Render

1. Envie o repositório ao GitHub/GitLab/Bitbucket.
2. Na Render, crie um **Web Service** e conecte o repositório.
3. Selecione a branch integrada (`master` neste projeto), runtime **Node** e a raiz do repositório.
4. Defina **Build Command** como `npm install` e **Start Command** como `npm start`.
5. Crie o serviço e aguarde a URL pública. Verifique a página e `/api/palavra`.

O servidor usa `process.env.PORT || 3000` e escuta em `0.0.0.0`, aceitando a porta fornecida pela Render. Não é necessário configurar uma porta fixa nem criar um Static Site separado.

Referência: [documentação oficial de deploy Node na Render](https://render.com/docs/deploy-node-express-app).
