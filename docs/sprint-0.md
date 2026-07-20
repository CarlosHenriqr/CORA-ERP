# Cora Gestao - Sprint 0

## Objetivo

Preparar a base tecnica e de produto para iniciar o MVP com seguranca, sem tentar construir todos os modulos ainda.

Sprint 0 nao entrega ERP pronto. Entrega fundacao: arquitetura, ambiente, modelo inicial de dominio, padroes de permissao, multiempresa e fluxo minimo validado.

## Resultado esperado

Ao final da Sprint 0, o projeto deve ter:

- monorepo configurado;
- front-end Next.js pronto para receber telas internas;
- API NestJS pronta com estrutura modular;
- banco PostgreSQL com Prisma;
- Docker Compose para desenvolvimento local;
- autenticacao desenhada e parcialmente preparada;
- modelo inicial multiempresa definido;
- permissoes por acao definidas;
- backlog do MVP quebrado em proximas sprints;
- convencoes de codigo, ambiente e deploy documentadas.

## Escopo

Sprint 0 cobre fundacao, nao funcionalidades completas de negocio.

Inclui:

- setup do repositorio;
- decisao final da stack;
- estrutura de pastas;
- schema inicial do banco;
- modelo de tenant por empresa;
- modelo de usuarios, papeis e permissoes;
- padrao de transacoes para venda/estoque/financeiro;
- Docker local com PostgreSQL e Redis;
- variaveis de ambiente;
- lint, formatacao e testes base;
- documentacao curta para rodar o projeto.

Nao inclui:

- PDV completo;
- dashboard final;
- relatorios;
- telas completas de clientes/produtos/vendas;
- integracao real de pagamento;
- emissao fiscal;
- deploy de producao;
- pacote especifico para adegas.

## Decisoes tecnicas

Stack principal:

- Front-end: Next.js, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, TanStack Query, Recharts.
- Back-end: NestJS, TypeScript, Prisma, PostgreSQL, Redis, BullMQ, Swagger, Jest.
- Infra local: Docker Compose.
- Deploy futuro: Vercel para front-end, Railway/Render/Fly.io para API, Neon/Supabase/Railway para PostgreSQL, Upstash para Redis, Cloudflare R2 ou Firebase Storage para arquivos.

Formato do repositorio:

```text
apps/
  web/
  api/
packages/
  shared/
  config/
docs/
```

## Principios obrigatorios

Multiempresa:

- Toda entidade de negocio deve ter `companyId`.
- A API deve derivar `companyId` do usuario autenticado.
- O front-end nao deve escolher `companyId` manualmente em operacoes comuns.
- Consultas devem sempre filtrar por empresa.

Permissoes:

- Nao usar apenas `admin: true`.
- Usar permissoes por acao, como `sales:create`, `sales:cancel`, `stock:adjust`, `finance:read`.
- Perfis iniciais agrupam permissoes, mas o sistema deve permitir ajustes no futuro.

Estoque:

- Nunca alterar estoque apenas sobrescrevendo quantidade.
- Toda alteracao deve gerar movimentacao.
- Venda deve baixar estoque dentro da mesma transacao que cria venda, itens e financeiro.

Financeiro:

- Vendas geram contas a receber ou entrada de caixa conforme forma de pagamento.
- Fiado e parcelado devem nascer como contas a receber.
- Pagamentos e recebimentos alimentam fluxo de caixa.

Valores monetarios:

- Usar `Decimal` no banco e na API.
- Evitar `float` para dinheiro.

Cancelamento:

- Preferir reversao registrada, nao exclusao.
- Venda cancelada deve gerar movimentacoes compensatorias no estoque e financeiro.

## Modelo inicial de permissoes

Permissoes base:

- `company:read`
- `company:update`
- `users:invite`
- `users:read`
- `users:update`
- `customers:read`
- `customers:create`
- `customers:update`
- `products:read`
- `products:create`
- `products:update`
- `stock:read`
- `stock:adjust`
- `stock:receive`
- `sales:read`
- `sales:create`
- `sales:cancel`
- `finance:read`
- `finance:create`
- `finance:update`
- `reports:read`

Perfis iniciais:

- Administrador: todas as permissoes.
- Gerente: vendas, estoque, clientes, produtos, financeiro e relatorios, sem alterar plano.
- Vendedor: clientes basico, produtos leitura, vendas criar e visualizar proprias vendas.
- Estoquista: produtos leitura, estoque leitura, entrada e ajuste.

## Schema inicial do dominio

Entidades prioritarias:

- Company
- User
- EmployeeProfile
- Role
- Permission
- Customer
- Supplier
- Product
- ProductCategory
- InventoryMovement
- Sale
- SaleItem
- Payment
- AccountPayable
- AccountReceivable
- CashRegister
- CashMovement

Entidades preparadas para futuro:

- ProductUnitConversion
- ProductBatch
- Delivery
- Tab ou Comanda
- ReturnableContainer

## Backlog da Sprint 0

1. Inicializar monorepo.
2. Criar `apps/web` com Next.js e TypeScript.
3. Criar `apps/api` com NestJS e TypeScript.
4. Configurar Tailwind CSS e shadcn/ui no front-end.
5. Configurar Prisma no back-end.
6. Criar Docker Compose com PostgreSQL e Redis.
7. Criar schema Prisma inicial.
8. Criar seeds basicas de permissoes e perfis.
9. Criar modulo `Auth` estrutural.
10. Criar modulo `Companies` estrutural.
11. Criar guard/interceptor para resolver empresa atual.
12. Criar guard de permissoes por acao.
13. Configurar Swagger.
14. Configurar Jest.
15. Criar README com comandos locais.
16. Criar `.env.example`.
17. Criar documento de proximas sprints.

## Criterios de aceite

Sprint 0 aceita quando:

- `docker compose up` sobe PostgreSQL e Redis.
- API inicia sem erro.
- Web inicia sem erro.
- Prisma consegue conectar no banco.
- Migracao inicial roda.
- Seeds criam permissoes e perfis iniciais.
- Swagger abre com endpoints base.
- Existe protecao conceitual para `companyId`.
- Existe guard de permissao por acao.
- README explica como rodar localmente.
- Proximas sprints estao mapeadas.

## Riscos

- Escopo crescer antes da base estar estavel.
- Misturar regra de estoque direto no front-end.
- Criar multiempresa tarde demais.
- Fazer financeiro simples demais e refatorar tudo depois.
- Tratar fiado como texto solto em venda.
- Usar numero decimal comum para dinheiro.
- Criar permissao baseada apenas em perfil fixo.

## Fora do MVP inicial

Manter fora ate o nucleo estar funcionando:

- nota fiscal;
- integracao com maquininha;
- conciliacao bancaria;
- app mobile;
- marketplace;
- BI avancado;
- assinatura automatizada;
- multi-filial completo;
- controle fiscal especifico por estado.

## Proximas sprints sugeridas

Sprint 1: autenticacao, empresa, usuarios e permissoes.

Sprint 2: clientes, fornecedores, produtos e categorias.

Sprint 3: estoque com movimentacoes.

Sprint 4: vendas com transacao completa.

Sprint 5: contas a receber, contas a pagar e caixa.

Sprint 6: dashboard e relatorios iniciais.

Sprint 7: pacote adega com PDV rapido, fiado, conversao de unidades e validade.
