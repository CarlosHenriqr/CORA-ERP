# Sprint 06 — Financeiro e caixa

**Estado:** não iniciada  
**Objetivo:** consolidar obrigações, recebimentos e operação diária do caixa.

**Base recebida da Sprint 05:** parcelas a receber e movimentos automáticos já
nascem vinculados às vendas. Esta sprint completa a operação financeira; não recria
esses efeitos.

## Concluído

Nenhum item implementado.

## Pendente

- [ ] Implementar categorias financeiras.
- [ ] Implementar contas a pagar e recorrências.
- [ ] Gerenciar contas a receber e parcelas automáticas originadas de vendas.
- [ ] Implementar pagamentos e recebimentos parciais.
- [ ] Calcular estados pendente, pago, vencido e cancelado.
- [ ] Implementar anexos de comprovantes com acesso autorizado.
- [ ] Implementar abertura e fechamento de caixa por usuário.
- [ ] Implementar entradas, saídas manuais, saldo e divergência.
- [ ] Vincular movimentos automáticos de vendas a sessões de caixa e conciliá-los.
- [ ] Exibir saldo em aberto e validar limite de crédito do cliente.
- [ ] Testar conciliação e cancelamentos financeiros.

## Critérios de aceite

- [ ] Venda a prazo gera as contas a receber corretas.
- [ ] Efeitos automáticos da venda não são duplicados pela camada financeira.
- [ ] Recebimentos parciais preservam saldo e histórico.
- [ ] Movimentos automáticos mantêm vínculo com sua origem.
- [ ] O fechamento apresenta saldo esperado, informado e divergência.
