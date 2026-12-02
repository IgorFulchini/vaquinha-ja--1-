const crypto = require('crypto');

const toDto = (r) => r && ({
  id: r.id,
  campaign: r.campaign,
  donorName: r.donor_name,
  amount: r.amount_cents / 100,
  status: r.status,
  pixCode: r.pix_code,
  checkoutUrl: r.checkout_url,
  createdAt: r.created_at,
});

function createPaymentService(db, gateway) {
  const insert = db.prepare(`INSERT INTO payments
    (id, gateway, campaign, donor_name, donor_email, donor_document, amount_cents)
    VALUES (@id, @gateway, @campaign, @name, @email, @document, @amount)`);
  const byId = db.prepare('SELECT * FROM payments WHERE id = ?');
  const byExternal = db.prepare('SELECT * FROM payments WHERE external_id = ? OR id = ?');
  const update = db.prepare(`UPDATE payments SET external_id = ?, status = ?, pix_code = ?,
    checkout_url = ?, updated_at = datetime('now') WHERE id = ?`);
  const setStatus = db.prepare(`UPDATE payments SET status = ?, updated_at = datetime('now') WHERE id = ?`);
  const list = db.prepare('SELECT * FROM payments ORDER BY created_at DESC, rowid DESC LIMIT 20');

  async function create(input) {
    const id = crypto.randomUUID();
    insert.run({ id, gateway: gateway.name, ...input });
    try {
      const res = await gateway.createPayment({
        id,
        amountCents: input.amount,
        campaign: input.campaign,
        donorName: input.name,
        donorEmail: input.email,
        donorDocument: input.document,
      });
      update.run(res.externalId, res.status, res.pixCode, res.checkoutUrl, id);
    } catch (err) {
      setStatus.run('failed', id);
      err.statusCode = 502;
      err.publicMessage = 'Não foi possível criar o pagamento no gateway. Tente novamente.';
      throw err;
    }
    return toDto(byId.get(id));
  }

  // Consulta o gateway enquanto estiver pendente (fonte da verdade = gateway).
  async function get(id) {
    let row = byId.get(id);
    if (!row) return null;
    if (row.status === 'pending' && row.external_id) {
      try {
        const status = await gateway.getStatus(row.external_id, row);
        if (status !== row.status) {
          setStatus.run(status, id);
          row = byId.get(id);
        }
      } catch (_) { /* mantém o status local se o gateway estiver indisponível */ }
    }
    return toDto(row);
  }

  // Webhook nunca é confiável: apenas indica QUAL pagamento reconsultar.
  async function syncFromWebhook(body) {
    const ext = gateway.extractExternalId(body);
    if (!ext) return false;
    const row = byExternal.get(ext, ext);
    if (!row) return false;
    await get(row.id);
    return true;
  }

  return { create, get, syncFromWebhook, history: () => list.all().map(toDto) };
}

module.exports = { createPaymentService };
