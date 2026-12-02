// Adaptador Pagsmile (sandbox).
// ATENÇÃO: confirme endpoints, nomes de campos e valores de status na documentação
// oficial (https://docs.pagsmile.com) antes de usar. Toda a lógica específica do
// gateway fica isolada aqui, então ajustes não afetam o resto do sistema.
const config = require('../config');

const STATUS_MAP = {
  SUCCESS: 'paid',
  PAID: 'paid',
  PENDING: 'pending',
  PROCESSING: 'pending',
  FAILED: 'failed',
  CLOSED: 'failed',
  EXPIRED: 'failed',
};

const mapStatus = (s) => STATUS_MAP[String(s).toUpperCase()] || 'pending';

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Basic ${config.pagsmile.authToken}`,
  };
}

const timestamp = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

async function request(path, options) {
  const res = await fetch(config.pagsmile.baseUrl + path, {
    ...options,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Gateway respondeu ${res.status}`);
    err.details = data;
    throw err;
  }
  return data;
}

module.exports = {
  name: 'pagsmile',
  async createPayment(p) {
    const body = {
      app_id: config.pagsmile.appId,
      out_trade_no: p.id,
      method: 'Pix',
      order_currency: 'BRL',
      order_amount: (p.amountCents / 100).toFixed(2),
      subject: `Doação - ${p.campaign}`,
      content: `Doação - ${p.campaign}`,
      trade_type: 'API',
      timestamp: timestamp(),
      notify_url: `${config.publicUrl}/api/webhooks/${config.webhookSecret}`,
      buyer_id: p.donorEmail,
      customer: {
        name: p.donorName,
        email: p.donorEmail,
        identify: { type: 'CPF', number: p.donorDocument },
      },
    };
    const data = await request('/trade/pay', { method: 'POST', headers: headers(), body: JSON.stringify(body) });
    return {
      externalId: data.trade_no || p.id,
      status: mapStatus(data.trade_status),
      pixCode: data.pix_code || data.qr_code || null,
      checkoutUrl: data.web_url || null,
    };
  },
  async getStatus(externalId, payment) {
    const q = new URLSearchParams({ app_id: config.pagsmile.appId, out_trade_no: payment.id });
    const data = await request(`/trade/query?${q}`, { method: 'GET', headers: headers() });
    return mapStatus(data.trade_status);
  },
  extractExternalId(body) {
    return body && (body.trade_no || body.out_trade_no);
  },
};
