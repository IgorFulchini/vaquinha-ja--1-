# Vaquinha Já

Aplicação Full Stack de vaquinhas online: a pessoa escolhe uma campanha, preenche os dados, gera um **Pix** 

# Objetivo

Desafio técnico para Desenvolvedor Full Stack Júnior. Foco em uma aplicação simples, funcional e bem estruturada, 

# Tecnologias

- **Back-end:** Node.js 22.13+, Express, SQLite (`node:sqlite`, embutido no Node), Zod (validação), Helmet e express-rate-limit (segurança)
- **Front-end:** HTML, CSS e JavaScript puro 
- **Testes:** `node:test` (nativo do Node)
- **Infra:** Docker e Docker Compose

## Executando localmente

```bash
git clone 
cd vaquinha-ja
cp .env.example .env
npm install
npm start          # http://localhost:3000
npm test           
```

Com Docker: `docker compose up --build`

Padrão `GATEWAY=mock`: gateway simulado que confirma o pagamento após 15s.

## Variáveis de ambiente

| Variável | Descrição |

| `PORT` | Porta do servidor (padrão 3000) |
| `DATABASE_PATH` | Caminho do arquivo SQLite |
| `PUBLIC_URL` | URL pública do app, usada no `notify_url` |
| `GATEWAY` | `mock` ou `pagsmile` |
| `PAGSMILE_BASE_URL` | URL base do sandbox |
| `PAGSMILE_APP_ID` / `PAGSMILE_AUTH_TOKEN` | sandbox do gateway |
| `WEBHOOK_SECRET` | path do webhook |

As credenciais ficam só no `.env` (ignorado pelo Git). Use `.env.example` como modelo.

## Gateway escolhido e integração

**Gateway:** Pagsmile, com Pix. *(Preencher/ajustar conforme o gateway que você realmente integrar.)*

A integração fica isolada em `src/gateways/`. Cada gateway implementa o mesmo contrato (`createPayment`, `getStatus`, `extractExternalId`), então trocar de gateway não altera rotas nem banco.

Fluxo:
1. `POST /api/payments` valida os dados, grava o pagamento como `pending` e cria a cobrança no gateway.
2. O front exibe o código Pix e consulta `GET /api/payments/:id` a cada 3s.
3. O gateway chama `POST /api/webhooks/:secret` quando o status muda.
4. O webhook **não é confiável por si só**: ele apenas indica qual pagamento reconsultar, e o status final vem de uma consulta direta ao gateway.


## API

| Método | Rota | Descrição |

| GET | `/api/campaigns` | Lista campanhas |
| POST | `/api/payments` | Cria pagamento |
| GET | `/api/payments` | Últimas 20 doações |
| GET | `/api/payments/:id` | Consulta status |
| POST | `/api/webhooks/:secret` | Notificações do gateway |
| GET | `/api/health` | Health check |

`POST /api/payments`:
```json
{ "campaign": "Abrigo de Animais", "name": "Igor Fulchini", "email": "igor@exemplo.com", "document": "529.982.247-25", "amount": 25 }
```

## Funcionalidades

- Formulário responsivo com validação (CPF, e-mail, faixa de valor) e erros por campo
- Geração de Pix e exibição de status (aguardando, confirmado, não concluído)
- Histórico de doações e persistência em SQLite
- Webhook protegido por segredo (comparação em tempo constante)
- Rate limiting, headers de segurança, limite de tamanho do body, mensagens de erro sem vazar detalhes internos
- Docker Compose e testes automatizados

## Segurança

Credenciais fora do repositório, validação no servidor com Zod, SQL parametrizado, CPF e e-mail não retornados pela API, status sempre confirmado no gateway.

## Uso de IA

- **Ferramenta:** Claude.
- **Etapas:** planejamento da arquitetura, geração inicial do código, testes e rascunho do README.
- **Trechos auxiliados por IA:** estrutura do back-end, adaptadores de gateway, front-end e testes.
- **Finalidade:** acelerar o esqueleto do projeto e revisar boas práticas.
- **Revisão e validação:** Revisado e testado manualmente com correções e ajustes.


