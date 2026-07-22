# Sprint 04 — Estoque auditável

**Estado:** concluída

**Início:** 22/07/2026

**Conclusão:** 22/07/2026

**Objetivo:** controlar saldo sem perder a origem de nenhuma alteração.

## Concluído

- [x] Implementar entrada, saída manual, ajuste, perda e avaria.
- [x] Registrar produto, quantidade, tipo, usuário, data, motivo e origem.
- [x] Atualizar saldo e movimento na mesma transação `Serializable`.
- [x] Implementar histórico paginado e filtros.
- [x] Implementar alertas e consulta de estoque mínimo.
- [x] Implementar contagem de inventário e ajuste resultante.
- [x] Criar rotina de conciliação entre saldo projetado e movimentos.
- [x] Agregar produtos da contagem e atualizar saldo em ordem estável.
- [x] Testar concorrência e bloquear saldo negativo em todas as operações.
- [x] Garantir que movimentos históricos não sejam editados ou apagados.
- [x] Proteger API com JWT, empresa ativa, RBAC e módulo `INVENTORY`.
- [x] Integrar UI às permissões `stock:read`, `stock:receive` e `stock:adjust`.

## Pendente

Nenhum item pendente dentro do escopo da Sprint 04.

## Critérios de aceite

- [x] Toda mudança de saldo possui uma movimentação correspondente.
- [x] O saldo pode ser reconstruído e conciliado pelo histórico.
- [x] Operações concorrentes não consomem a mesma disponibilidade indevidamente.
- [x] Produto controlado nunca fica com saldo negativo.
- [x] Atualização condicional falha integralmente quando o saldo é insuficiente.
- [x] Ajustes exigem permissão e justificativa.

## Evidências

- Migração `20260722120000_sprint04_inventory` aplicada no PostgreSQL local.
- API: 14 suítes e 39 testes aprovados.
- PostgreSQL real: transação, rollback, isolamento multiempresa, contagem,
  conciliação e concorrência pelo último saldo aprovados.
- Web: 7 cenários Playwright aprovados, incluindo movimentação e bloqueio do módulo.
- API Nest e web Next compiladas com a rota `/estoque`.
- Correção de segurança no JWT: `sub` é validado e convertido no `id` interno.

## Gate para a Sprint 05

Critérios técnicos aprovados com PostgreSQL real. A Sprint 05 permanece não iniciada
até validação do responsável pelo produto. Sua finalização de venda deverá reutilizar
a movimentação imutável, o bloqueio de saldo negativo e a estratégia de concorrência.
