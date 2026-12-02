const { test, before } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const gateway = require('../src/gateways/mock');
const { isValidCpf } = require('../src/validators');

const SECRET = 'segredo-de-teste';
let base;

before(async () => {
  const app = createApp({ db: openDb(':memory:'), gateway, webhookSecret: SECRET });
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
  server.unref();
});

const post = (path, body) => fetch(base + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

const valid = { campaign: 'Horta escolar', name: 'Maria Souza', email: 'maria@exemplo.com', document: '529.982.247-25', amount: 25 };

test('valida CPF', () => {
  assert.equal(isValidCpf('529.982.247-25'), true);
  assert.equal(isValidCpf('111.111.111-11'), false);
  assert.equal(isValidCpf('123'), false);
});

test('rejeita dados inválidos com 400 e mensagens por campo', async () => {
  const res = await post('/api/payments', { ...valid, email: 'x', amount: 1 });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.fields.email && data.fields.amount);
});

test('cria e consulta pagamento', async () => {
  const res = await post('/api/payments', valid);
  assert.equal(res.status, 201);
  const p = await res.json();
  assert.equal(p.status, 'pending');
  assert.equal(p.amount, 25);
  assert.ok(p.pixCode);
  const got = await (await fetch(`${base}/api/payments/${p.id}`)).json();
  assert.equal(got.id, p.id);
});

test('404 para pagamento inexistente', async () => {
  const res = await fetch(`${base}/api/payments/nao-existe`);
  assert.equal(res.status, 404);
});

test('webhook exige segredo correto', async () => {
  const res = await post('/api/webhooks/errado', {});
  assert.equal(res.status, 401);
  const ok = await post(`/api/webhooks/${SECRET}`, { external_id: 'qualquer' });
  assert.equal(ok.status, 200);
});
