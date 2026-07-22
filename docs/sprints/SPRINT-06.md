# Sprint 06 — Financeiro e caixa

**Estado:** concluída

**Início:** 22/07/2026

**Término:** 22/07/2026
**Objetivo:** consolidar obrigações, recebimentos e operação diária do caixa.

**Base recebida da Sprint 05:** parcelas a receber e movimentos automáticos nascem
vinculados às vendas. A camada financeira administra esses efeitos sem recriá-los.

## Concluído

- [x] Categorias financeiras por empresa e tipo.
- [x] Contas a pagar simples e recorrência mensal de 2 a 60 lançamentos.
- [x] Gestão das contas a receber e parcelas automáticas das vendas.
- [x] Pagamentos e recebimentos parciais com saldo e histórico imutável.
- [x] Estados pendente, pago, vencido e cancelado.
- [x] Anexos PDF, PNG e JPEG de até 5 MB, fora da árvore pública e protegidos por autenticação, empresa, módulo e permissão.
- [x] Abertura e fechamento de um caixa por empresa, identificando os operadores.
- [x] Entradas, saídas manuais, saldo esperado, contado e divergência.
- [x] Vendas e liquidações vinculadas automaticamente ao caixa aberto.
- [x] Conciliação idempotente dos movimentos ainda sem sessão.
- [x] Saldo em aberto do cliente reduzido por recebimento; limite continua validado na venda.
- [x] UI financeira responsiva para contas, liquidações, anexos, caixa e fechamentos.
- [x] Migração PostgreSQL real aplicada.

## Critérios de aceite

- [x] Venda a prazo gera as contas a receber corretas.
- [x] Efeitos automáticos da venda não são duplicados pela camada financeira.
- [x] Recebimentos parciais preservam saldo e histórico.
- [x] Movimentos automáticos mantêm vínculo com origem e caixa aberto.
- [x] Fechamento apresenta saldo esperado, informado e divergência.
- [x] Empresa A não consulta, liquida ou baixa anexo da Empresa B.
- [x] Operações financeiras exigem `FINANCE` ativo e permissões `finance:*`.

## Evidências

- `prisma migrate deploy`: 8 migrações verificadas e Sprint 06 aplicada.
- API: 18 suítes, 64 testes aprovados, incluindo PostgreSQL real.
- E2E Sprint 06: conta, liquidação parcial, entrada, conciliação e fechamento aprovados no Chromium.
- `pnpm lint` e `pnpm build`: aprovados para API e web.

## Fora do escopo

- Integração bancária, adquirente, CNAB e conciliação externa.
- Estorno automatizado de pagamento em provedor externo.
- Armazenamento S3/R2 em produção; o adaptador atual usa diretório privado local.
