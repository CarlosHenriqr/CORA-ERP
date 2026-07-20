# Sprint 04 — Estoque auditável

**Estado:** não iniciada  
**Objetivo:** controlar saldo sem perder a origem de nenhuma alteração.

## Concluído

Nenhum item implementado.

## Pendente

- [ ] Implementar entrada, saída manual, ajuste, perda e avaria.
- [ ] Registrar produto, quantidade, tipo, usuário, data, motivo e origem.
- [ ] Atualizar saldo e movimento na mesma transação.
- [ ] Implementar histórico paginado e filtros.
- [ ] Implementar alertas e consulta de estoque mínimo.
- [ ] Implementar contagem de inventário e ajuste resultante.
- [ ] Criar rotina de conciliação entre saldo projetado e movimentos.
- [ ] Testar concorrência e impedir saldo negativo conforme política definida.
- [ ] Garantir que movimentos históricos não sejam editados ou apagados.

## Critérios de aceite

- [ ] Toda mudança de saldo possui uma movimentação correspondente.
- [ ] O saldo pode ser reconstruído e conciliado pelo histórico.
- [ ] Operações concorrentes não vendem a mesma disponibilidade indevidamente.
- [ ] Ajustes exigem permissão e justificativa.

