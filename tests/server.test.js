const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

let server;
let base;

before(async () => {
  const listener = net.createServer();
  await new Promise((resolve, reject) => listener.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(port), ML_SERVICE_URL: 'http://127.0.0.1:1/predict' },
    stdio: 'ignore'
  });
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(base)).ok) return;
    } catch (_) { /* el servidor aún está arrancando */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('El servidor de prueba no arrancó');
});

after(() => { if (server) server.kill(); });

test('la página y los recursos de la demostración están disponibles', async () => {
  for (const resource of ['/', '/css/styles.css', '/js/agro-ai.js', '/img/360/cosecha-360.jpg']) {
    const response = await fetch(base + resource);
    assert.equal(response.status, 200, resource);
  }
});

test('la predicción funciona sin el microservicio Python', async () => {
  const response = await fetch(base + '/api/agro-prediction', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ epoch: { temperature: 20 }, plots: [{ id: 'demo' }] })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.source, 'node-fallback');
  assert.ok(Number.isFinite(data.predictions.demo.brocaPct));
});

test('las solicitudes JSON inválidas se rechazan sin detener el servidor', async () => {
  const response = await fetch(base + '/api/agro-prediction', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
  });
  assert.equal(response.status, 400);
  assert.equal((await fetch(base)).status, 200);
});
