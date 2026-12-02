const config = require('../config');

// Para usar o "Juntos Se Faz": crie src/gateways/juntosefaz.js com o mesmo contrato
// (name, createPayment, getStatus, extractExternalId) e adicione o case abaixo.
function loadGateway(name = config.gateway) {
  switch (name) {
    case 'mock': return require('./mock');
    case 'pagsmile': return require('./pagsmile');
    default: throw new Error(`Gateway desconhecido: ${name}`);
  }
}

module.exports = { loadGateway };
