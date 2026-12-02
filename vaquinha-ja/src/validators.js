const { z } = require('zod');

const CAMPAIGNS = ['Abrigo de animais', 'Biblioteca comunitária', 'Horta escolar'];

function isValidCpf(raw) {
  const cpf = String(raw).replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  const calc = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

const createPaymentSchema = z.object({
  campaign: z.enum(CAMPAIGNS, { errorMap: () => ({ message: 'Escolha uma campanha' }) }),
  name: z.string().trim().min(3, 'Informe o nome completo').max(100),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(120),
  document: z.string().refine(isValidCpf, 'CPF inválido').transform((v) => v.replace(/\D/g, '')),
  // valor em reais (ex.: 25.5) convertido para centavos
  amount: z.coerce.number({ invalid_type_error: 'Valor inválido' })
    .min(5, 'Valor mínimo: R$ 5,00')
    .max(5000, 'Valor máximo: R$ 5.000,00')
    .transform((v) => Math.round(v * 100)),
});

module.exports = { createPaymentSchema, CAMPAIGNS, isValidCpf };
