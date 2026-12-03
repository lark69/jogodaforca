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
  const ids = Object.fromEntries(['palavra','erros','acertos','teclado','status','nova-partida','tentadas','desenho-titulo'].map(id => [id, elemento()]));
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

test('conta palpites corretos únicos, erros e zera os dois na nova partida', async () => {
  const { ids, partes, tecla } = await partida(async () => ({ ok: true, json: async () => ({ palavra: 'TERMINAL' }) }));
  assert.equal(ids.acertos.textContent, '0');
  assert.equal(ids.erros.textContent, '0');
  tecla('t'); tecla('T');
  assert.equal(ids.acertos.textContent, '1');
  assert.equal(ids.erros.textContent, '0');
  tecla('Z'); tecla('z');
  assert.equal(ids.acertos.textContent, '1');
  assert.equal(ids.erros.textContent, '1');
  assert.equal(partes[0].hasAttribute('hidden'), false);
  tecla('1'); tecla('Enter');
  assert.equal(ids.acertos.textContent, '1');
  assert.equal(ids.erros.textContent, '1');
  await ids['nova-partida'].listeners.click();
  assert.equal(ids.acertos.textContent, '0');
  assert.equal(ids.erros.textContent, '0');
  assert(partes.every(parte => parte.hasAttribute('hidden')));
});
test('letra presente várias vezes vale um acerto e fim bloqueia contagem', async () => {
  const { ids, tecla } = await partida(async () => ({ ok: true, json: async () => ({ palavra: 'ROTA' }) }));
  for (const letra of 'ROTA') tecla(letra);
  assert.equal(ids.acertos.textContent, '4');
  tecla('Z');
  assert.equal(ids.erros.textContent, '0');
  const repetida = await partida(async () => ({ ok: true, json: async () => ({ palavra: 'JAVASCRIPT' }) }));
  repetida.tecla('A');
  assert.equal(repetida.ids.acertos.textContent, '1');
  assert.equal(repetida.ids.palavra.children.filter(item => item.textContent === 'A').length, 2);
});
