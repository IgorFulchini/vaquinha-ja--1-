const config = require('./config');
const { openDb } = require('./db');
const { loadGateway } = require('./gateways');
const { createApp } = require('./app');

const gateway = loadGateway();
const db = openDb(config.databasePath);
const app = createApp({ db, gateway, webhookSecret: config.webhookSecret });

app.listen(config.port, () => {
  console.log(`Vaquinha Já rodando em http://localhost:${config.port} (gateway: ${gateway.name})`);
});
