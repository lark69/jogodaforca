const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function elemento() {
  return { textContent: '', disabled: false, hidden: true, dataset: {}, children: [], listeners: {},
    classList: { toggle() {} }, setAttribute() {},
    append(...items) { this.children.push(...items); }, replaceChildren(...items) { this.children = items; },
    addEventListener(event, fn) { this.listeners[event] = fn; } };
}
async function partida(fetcher = async () => ({ ok: true, json: async () => ({ palavra: 'NODE' }) })) {
  const ids = Object.fromEntries(['palavra','erros','acertos','partidas-erradas','streak-atual','maior-streak','nivel','teclado','status','nova-partida','tentadas','desenho-titulo'].map(id => [id, elemento()]));
  const partes = Array.from({ length: 6 }, () => {
    const atributos = new Set(['hidden']);
    return {
      hasAttribute: nome => atributos.has(nome),
      toggleAttribute(nome, ativo) { if (ativo) atributos.add(nome); else atributos.delete(nome); }
    };
  });
  const document = { getElementById: id => ids[id], querySelectorAll: () => partes, createElement: elemento, listeners: {}, addEventListener(event, fn) { this.listeners[event] = fn; } };
  vm.runInNewContext(fs.readFileSync('public/app.js', 'utf8'), { document, fetch: fetcher });
  await new Promise(resolve => setImmediate(resolve));
  const tecla = key => document.listeners.keydown({ key, ctrlKey: false, altKey: false, metaKey: false, target: { tagName: 'BODY' } });
  return { ids, partes, tecla };
}
test('normaliza letras, ignora repetição, vence e bloqueia palpites', async () => {
  const { ids, tecla } = await partida();
  tecla('n'); tecla('n'); tecla('o'); tecla('d'); tecla('e'); tecla('x');
  assert.match(ids.status.textContent, /venceu/i);
  assert.equal(ids.erros.textContent, '0');
  assert.equal(ids.tentadas.textContent, 'N, O, D, E');
});
test('seis erros encerram, revelam palavra e reinício limpa tudo', async () => {
  const { ids, partes, tecla } = await partida();
  for (const key of 'ABCFGHZ') tecla(key);
  assert.equal(ids.erros.textContent, '6');
  assert.match(ids.status.textContent, /NODE/);
  assert(partes.every(p => !p.hasAttribute('hidden')));
  await ids['nova-partida'].listeners.click();
  assert.equal(ids.erros.textContent, '0');
  assert.equal(ids.tentadas.textContent, 'Nenhuma');
  assert(partes.every(p => p.hasAttribute('hidden')));
  assert(ids.teclado.children.every(b => !b.disabled));
});
test('falha da API permite tentar novamente e bloqueia palpites', async () => {
  const { ids, tecla } = await partida(async () => { throw new Error('offline'); });
  tecla('A');
  assert.match(ids.status.textContent, /Não foi possível/);
  assert.equal(ids['nova-partida'].disabled, false);
  assert(ids.teclado.children.every(b => b.disabled));
});
test('clique no teclado acerta letra e entradas inválidas são ignoradas', async () => {
  const { ids, tecla } = await partida();
  ids.teclado.children.find(b => b.textContent === 'N').listeners.click();
  tecla('1'); tecla('Enter'); tecla('á');
  assert.equal(ids.tentadas.textContent, 'N');
  assert.equal(ids.palavra.children[0].textContent, 'N');
  assert.equal(ids.palavra.children[1].textContent, '_');
});
test('resposta inválida da API mantém partida bloqueada', async () => {
  const { ids } = await partida(async () => ({ ok: true, json: async () => ({ palavra: '' }) }));
  assert.match(ids.status.textContent, /Não foi possível/);
  assert(ids.teclado.children.every(b => b.disabled));
});

test('cada erro revela uma parte na ordem e nova partida oculta todas', async () => {
  const { ids, partes, tecla } = await partida();
  assert(partes.every(parte => parte.hasAttribute('hidden')));
  for (const [indice, letra] of Array.from('ABCFGH').entries()) {
    tecla(letra);
    assert.equal(ids.erros.textContent, String(indice + 1));
    partes.forEach((parte, posicao) => {
      assert.equal(parte.hasAttribute('hidden'), posicao > indice);
    });
  }
  tecla('Z');
  assert.equal(ids.erros.textContent, '6');
  await ids['nova-partida'].listeners.click();
  assert(partes.every(parte => parte.hasAttribute('hidden')));
  assert.equal(ids.erros.textContent, '0');
  assert.equal(ids.tentadas.textContent, 'Nenhuma');
  assert(ids.teclado.children.every(botao => !botao.disabled));
});
test('SVG mantém as seis partes na ordem do desenho', () => {
  const html = fs.readFileSync('public/index.html', 'utf8');
  const nomes = [...html.matchAll(/data-parte="([^"]+)"/g)].map(item => item[1]);
  assert.deepEqual(nomes, ['cabeca', 'tronco', 'braco-esquerdo', 'braco-direito', 'perna-esquerda', 'perna-direita']);
});

test('duas vitórias acumulam placar e recorde sem duplicar após o fim', async () => {
  const { ids, tecla } = await partida();
  assert.equal(ids.acertos.textContent, '0');
  assert.equal(ids['partidas-erradas'].textContent, '0');
  assert.equal(ids['streak-atual'].textContent, '0');
  assert.equal(ids['maior-streak'].textContent, '0');
  for (let rodada = 1; rodada <= 2; rodada++) {
    tecla('n'); tecla('N');
    assert.equal(ids.acertos.textContent, String(rodada - 1));
    for (const letra of 'ODE') tecla(letra);
    tecla('Z'); tecla('E');
    assert.equal(ids.acertos.textContent, String(rodada));
    assert.equal(ids['streak-atual'].textContent, String(rodada));
    assert.equal(ids['maior-streak'].textContent, String(rodada));
    assert.equal(ids['partidas-erradas'].textContent, '0');
    await ids['nova-partida'].listeners.click();
    assert.equal(ids.acertos.textContent, String(rodada));
    assert.equal(ids['streak-atual'].textContent, String(rodada));
    assert.equal(ids['maior-streak'].textContent, String(rodada));
    assert.equal(ids.erros.textContent, '0');
  }
});
test('derrota conta uma vez, zera sequência e preserva recorde na nova partida', async () => {
  const { ids, partes, tecla } = await partida();
  for (let rodada = 0; rodada < 2; rodada++) {
    for (const letra of 'NODE') tecla(letra);
    await ids['nova-partida'].listeners.click();
  }
  for (const letra of 'ABCFGH') tecla(letra);
  tecla('Z'); tecla('N');
  assert.equal(ids.erros.textContent, '6');
  assert.equal(ids.acertos.textContent, '2');
  assert.equal(ids['partidas-erradas'].textContent, '1');
  assert.equal(ids['streak-atual'].textContent, '0');
  assert.equal(ids['maior-streak'].textContent, '2');
  await ids['nova-partida'].listeners.click();
  assert.equal(ids.erros.textContent, '0');
  assert(partes.every(parte => parte.hasAttribute('hidden')));
  assert.equal(ids.acertos.textContent, '2');
  assert.equal(ids['partidas-erradas'].textContent, '1');
  assert.equal(ids['streak-atual'].textContent, '0');
  assert.equal(ids['maior-streak'].textContent, '2');
  for (const letra of 'NODE') tecla(letra);
  assert.equal(ids['streak-atual'].textContent, '1');
  assert.equal(ids['maior-streak'].textContent, '2');
});
test('reiniciar rodada incompleta e falhar na API não altera placar', async () => {
  let falhar = false;
  const { ids, tecla } = await partida(async () => {
    if (falhar) throw new Error('offline');
    return { ok: true, json: async () => ({ palavra: 'NODE' }) };
  });
  for (const letra of 'NODE') tecla(letra);
  await ids['nova-partida'].listeners.click();
  tecla('A'); tecla('N');
  await ids['nova-partida'].listeners.click();
  falhar = true;
  await ids['nova-partida'].listeners.click();
  assert.equal(ids.acertos.textContent, '1');
  assert.equal(ids['partidas-erradas'].textContent, '0');
  assert.equal(ids['streak-atual'].textContent, '1');
  assert.equal(ids['maior-streak'].textContent, '1');
});
test('recorde usa o texto solicitado na interface', () => {
  assert.match(fs.readFileSync('public/index.html', 'utf8'), /Maior streak; <strong id="maior-streak">0<\/strong>/);
});

test('vitórias avançam a dificuldade e derrota mantém o nível', async () => {
  const pedidos = [];
  const { ids, tecla } = await partida(async url => {
    pedidos.push(url);
    return { ok: true, json: async () => ({ palavra: 'NODE' }) };
  });
  assert.equal(pedidos.at(-1), '/api/palavra?nivel=1');
  assert.equal(ids.nivel.textContent, '1 — Fácil');
  for (const letra of 'NODE') tecla(letra);
  await ids['nova-partida'].listeners.click();
  assert.equal(pedidos.at(-1), '/api/palavra?nivel=2');
  assert.equal(ids.nivel.textContent, '2 — Médio');
  for (const letra of 'ABCFGH') tecla(letra);
  await ids['nova-partida'].listeners.click();
  assert.equal(pedidos.at(-1), '/api/palavra?nivel=2');
  for (const letra of 'NODE') tecla(letra);
  await ids['nova-partida'].listeners.click();
  assert.equal(pedidos.at(-1), '/api/palavra?nivel=3');
  assert.equal(ids.nivel.textContent, '3 — Difícil');
  for (const letra of 'NODE') tecla(letra);
  await ids['nova-partida'].listeners.click();
  assert.equal(pedidos.at(-1), '/api/palavra?nivel=3');
});
