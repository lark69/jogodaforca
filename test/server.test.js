const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
test('API retorna palavra válida e servidor protege arquivos internos', async () => {
  const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '3199' } });
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', () => reject(new Error('Servidor encerrou'))); });
    const response = await fetch('http://localhost:3199/api/palavra');
    assert.equal(response.status, 200);
    assert.match((await response.json()).palavra, /^[A-Z]+$/);
    for (const [nivel, minimo, maximo] of [[1, 3, 4], [2, 5, 6], [3, 7, 10]]) {
      for (let tentativa = 0; tentativa < 10; tentativa++) {
        const dados = await (await fetch(`http://localhost:3199/api/palavra?nivel=${nivel}`)).json();
        assert(dados.palavra.length >= minimo && dados.palavra.length <= maximo);
      }
    }
    assert.equal((await fetch('http://localhost:3199/api/palavra?nivel=4')).status, 400);
    assert.equal((await fetch('http://localhost:3199/api/palavra?nivel=abc')).status, 400);
    assert.equal((await fetch('http://localhost:3199/server.js')).status, 404);
    for (const [route, type] of [['/', 'text/html'], ['/style.css', 'text/css'], ['/app.js', 'text/javascript']]) {
      const asset = await fetch(`http://localhost:3199${route}`);
      assert.equal(asset.status, 200);
      assert(asset.headers.get('content-type').startsWith(type));
      assert((await asset.text()).length > 0);
    }
    assert.equal((await fetch('http://localhost:3199/api/palavra', { method: 'POST' })).status, 405);
  } finally { child.kill(); }
});
