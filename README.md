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

## Níveis

O jogo começa no fácil (3–4 letras). Uma vitória libera o médio (5–6 letras); outra libera o difícil (7 ou mais). Ao perder, você continua no mesmo nível. O placar e o nível valem enquanto a página estiver aberta.

As palavras são sorteadas dentro de cada nível. JAVASCRIPT fica sem espaço para jogar letra por letra.
