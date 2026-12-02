// Gateway simulado: permite rodar e testar tudo sem credenciais.
// O pagamento "confirma" sozinho 15 segundos depois de criado.
const crypto = require('crypto');
const store = new Map();

module.exports = {
  name: 'mock',
  async createPayment(p) {
    const externalId = 'mock_' + crypto.randomUUID();
    store.set(externalId, Date.now());
    return {
      externalId,
      status: 'pending',
      pixCode: `00020126MOCK${externalId.slice(-8)}5303986540${(p.amountCents / 100).toFixed(2)}`,
      checkoutUrl: null,
    };
  },
  async getStatus(externalId) {
    const created = store.get(externalId);
    if (!created) return 'failed';
    return Date.now() - created > 15000 ? 'paid' : 'pending';
  },
  extractExternalId(body) {
    return body && body.external_id;
  },
};
