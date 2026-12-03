const http = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const palavras = [
  'ADS', 'CSS', 'WEB',
  'EDER', 'HTML', 'JSON', 'NODE', 'ROTA',
  'FORCA',
  'BRANCH', 'COMMIT', 'DEPLOY', 'RENDER',
  'AUGUSTO', 'GABRIEL',
  'SERVIDOR', 'TERMINAL',
  'JAVASCRIPT'
];
const arquivos = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/app.js': 'app.js' };
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  const url = new URL(req.url, 'http://localhost');
  const rota = url.pathname;
  if (rota === '/api/palavra') {
    const nivel = url.searchParams.get('nivel') || '1';
    if (!['1', '2', '3'].includes(nivel)) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ erro: 'Nivel deve ser 1, 2 ou 3' }));
    }
    const opcoes = palavras.filter(palavra => nivel === '1' ? palavra.length <= 4
      : nivel === '2' ? palavra.length >= 5 && palavra.length <= 6 : palavra.length >= 7);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ palavra: opcoes[Math.floor(Math.random() * opcoes.length)] }));
  }
  const arquivo = arquivos[rota];
  if (!arquivo) { res.writeHead(404); return res.end('Nao encontrado'); }
  try {
    const conteudo = await readFile(path.join(__dirname, 'public', arquivo));
    res.writeHead(200, { 'Content-Type': tipos[path.extname(arquivo)] });
    res.end(req.method === 'HEAD' ? undefined : conteudo);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500);
    res.end('Arquivo indisponivel');
  }
}).listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Jogo da forca iniciado'));
