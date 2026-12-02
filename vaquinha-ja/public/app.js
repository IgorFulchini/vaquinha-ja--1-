(() => {
  const $ = (s) => document.querySelector(s);
  const form = $('#donation-form');
  const labels = { pending: 'Aguardando pagamento', paid: 'Pagamento confirmado', failed: 'Pagamento não concluído' };
  const texts = {
    pending: 'Copie o código abaixo e pague no app do seu banco. Esta tela atualiza sozinha.',
    paid: 'Recebemos sua doação. Obrigado por ajudar!',
    failed: 'O pagamento falhou ou expirou. Você pode tentar novamente.',
  };
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let timer = null;

  async function api(path, options) {
    const res = await fetch('/api' + path, { headers: { 'Content-Type': 'application/json' }, ...options });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'Erro inesperado'), { fields: data.fields });
    return data;
  }

  function clearErrors() {
    document.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
    form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    $('#form-error').hidden = true;
  }

  function showErrors(err) {
    if (err.fields) {
      for (const [name, msg] of Object.entries(err.fields)) {
        const span = document.querySelector(`.err[data-for="${name}"]`);
        if (span) span.textContent = msg;
        form.elements[name]?.setAttribute('aria-invalid', 'true');
      }
    }
    const box = $('#form-error');
    box.textContent = err.fields ? 'Corrija os campos destacados.' : err.message;
    box.hidden = false;
  }

  function render(p) {
    $('#status-panel').hidden = false;
    const badge = $('#status-badge');
    badge.textContent = labels[p.status];
    badge.className = 'badge ' + p.status;
    $('#status-text').textContent = `${brl(p.amount)} para "${p.campaign}". ${texts[p.status]}`;
    $('#pix-box').hidden = !(p.status === 'pending' && p.pixCode);
    $('#pix-code').value = p.pixCode || '';
    const link = $('#checkout-link');
    link.hidden = !(p.status === 'pending' && p.checkoutUrl);
    if (p.checkoutUrl) link.href = p.checkoutUrl;
    $('#new-btn').hidden = p.status === 'pending';
  }

  function poll(id) {
    clearInterval(timer);
    timer = setInterval(async () => {
      try {
        const p = await api('/payments/' + id);
        render(p);
        if (p.status !== 'pending') { clearInterval(timer); loadHistory(); }
      } catch (_) { /* tenta de novo no próximo ciclo */ }
    }, 3000);
  }

  async function loadHistory() {
    const ul = $('#history');
    try {
      const items = await api('/payments');
      ul.replaceChildren();
      if (!items.length) { ul.innerHTML = '<li class="muted">Nenhuma doação ainda. Seja a primeira pessoa.</li>'; return; }
      for (const p of items) {
        const li = document.createElement('li');
        const left = document.createElement('span');
        left.textContent = `${p.donorName.split(' ')[0]} · ${p.campaign}`;
        const right = document.createElement('span');
        right.textContent = `${brl(p.amount)} (${labels[p.status].toLowerCase()})`;
        li.append(left, right);
        ul.append(li);
      }
    } catch (_) { ul.innerHTML = '<li class="muted">Não foi possível carregar o histórico.</li>'; }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    const btn = $('#submit-btn');
    btn.disabled = true; btn.textContent = 'Gerando Pix…';
    try {
      const body = Object.fromEntries(new FormData(form));
      const p = await api('/payments', { method: 'POST', body: JSON.stringify(body) });
      $('#form-panel').hidden = true;
      render(p);
      loadHistory();
      if (p.status === 'pending') poll(p.id);
    } catch (err) {
      showErrors(err);
    } finally {
      btn.disabled = false; btn.textContent = 'Gerar Pix';
    }
  });

  $('#copy-btn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#pix-code').value); $('#copy-btn').textContent = 'Código copiado'; }
    catch (_) { $('#pix-code').select(); }
  });

  $('#new-btn').addEventListener('click', () => {
    $('#status-panel').hidden = true;
    $('#form-panel').hidden = false;
  });

  (async () => {
    const select = form.elements.campaign;
    try {
      const list = await api('/campaigns');
      select.replaceChildren(...list.map((c) => new Option(c, c)));
    } catch (_) { showErrors(new Error('Não foi possível carregar as campanhas.')); }
    loadHistory();
  })();
})();
