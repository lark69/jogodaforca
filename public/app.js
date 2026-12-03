'use strict';

const nivelEl = document.getElementById('nivel');
const nomesNiveis = ['Fácil', 'Médio', 'Difícil'];
let nivel = 1;
let proximoNivel = 1;

const palavraEl = document.getElementById('palavra');
const errosEl = document.getElementById('erros');
const acertosEl = document.getElementById('acertos');
const partidasErradasEl = document.getElementById('partidas-erradas');
const streakAtualEl = document.getElementById('streak-atual');
const maiorStreakEl = document.getElementById('maior-streak');
const tentadasEl = document.getElementById('tentadas');
const statusEl = document.getElementById('status');
const tecladoEl = document.getElementById('teclado');
const novaPartidaEl = document.getElementById('nova-partida');
const partes = document.querySelectorAll('[data-parte]');
const titulo = document.getElementById('desenho-titulo');
let palavra = '';
let tentadas = new Set();
let erros = 0;
let acertos = 0;
let partidasErradas = 0;
let streakAtual = 0;
let maiorStreak = 0;
let encerrada = true;
let carregando = false;

const botoes = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', letra => {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = letra;
  botao.addEventListener('click', () => palpitar(letra));
  tecladoEl.append(botao);
  return botao;
});

function renderizar() {
  palavraEl.replaceChildren();
  for (const letra of palavra) {
    const item = document.createElement('span');
    item.className = 'letra';
    item.textContent = encerrada || tentadas.has(letra) ? letra : '_';
    palavraEl.append(item);
  }
  nivelEl.textContent = `${nivel} — ${nomesNiveis[nivel - 1]}`;
  errosEl.textContent = String(erros);
  acertosEl.textContent = String(acertos);
  partidasErradasEl.textContent = String(partidasErradas);
  streakAtualEl.textContent = String(streakAtual);
  maiorStreakEl.textContent = String(maiorStreak);
  tentadasEl.textContent = [...tentadas].join(', ') || 'Nenhuma';
  partes.forEach((parte, indice) => { parte.toggleAttribute('hidden', indice >= erros); });
  titulo.textContent = `Forca: ${erros} de 6 erros`;
  for (const botao of botoes) {
    const usada = tentadas.has(botao.textContent);
    botao.disabled = encerrada || carregando || usada;
    botao.classList.toggle('certa', usada && palavra.includes(botao.textContent));
    botao.classList.toggle('errada', usada && !palavra.includes(botao.textContent));
  }
  novaPartidaEl.disabled = carregando;
}

function palpitar(valor) {
  const letra = valor.toUpperCase();
  if (encerrada || carregando || !/^[A-Z]$/.test(letra) || tentadas.has(letra)) return;
  tentadas.add(letra);
  if (!palavra.includes(letra)) erros++;
  const venceu = [...palavra].every(item => tentadas.has(item));
  encerrada = venceu || erros >= 6;
  if (venceu) {
    proximoNivel = Math.min(nivel + 1, 3);
    acertos++;
    streakAtual++;
    maiorStreak = Math.max(maiorStreak, streakAtual);
  } else if (encerrada) {
    partidasErradas++;
    streakAtual = 0;
  }
  statusEl.textContent = venceu ? 'Você venceu! Palavra descoberta.'
    : encerrada ? `Fim de jogo! A palavra era ${palavra}.`
    : 'Escolha a próxima letra.';
  renderizar();
}

async function novaPartida() {
  if (carregando) return;
  carregando = true;
  encerrada = true;
  nivel = proximoNivel;
  palavra = '';
  tentadas = new Set();
  erros = 0;
  statusEl.textContent = 'Buscando uma nova palavra…';
  renderizar();
  try {
    const resposta = await fetch(`/api/palavra?nivel=${nivel}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error('Falha na API');
    const dados = await resposta.json();
    if (typeof dados.palavra !== 'string' || !/^[A-Z]+$/.test(dados.palavra)) throw new Error('Palavra inválida');
    palavra = dados.palavra;
    encerrada = false;
    statusEl.textContent = 'Tudo pronto. Escolha uma letra!';
  } catch {
    statusEl.textContent = 'Não foi possível carregar a palavra. Clique em Nova partida para tentar novamente.';
  } finally {
    carregando = false;
    renderizar();
  }
}

novaPartidaEl.addEventListener('click', novaPartida);
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName) || event.target.isContentEditable) return;
  palpitar(event.key);
});
novaPartida();
