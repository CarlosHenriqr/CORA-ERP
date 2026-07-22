# Sprint 05 — PDV e venda transacional

**Estado:** concluída

**Início:** 22/07/2026

**Conclusão:** 22/07/2026

**Objetivo:** concluir uma venda do carrinho ao comprovante com consistência integral.

## Concluído

- [x] Persistir carrinho `DRAFT`, retomável pelo mesmo operador.
- [x] Recalcular preço, apresentação, desconto, acréscimo e estoque na finalização.
- [x] Finalizar venda, pagamentos, estoque, financeiro e auditoria em transação `Serializable`.
- [x] Agregar baixa física por produto e atualizar saldo em ordem estável.
- [x] Bloquear estoque negativo e produto físico sem módulo `INVENTORY`.
- [x] Permitir serviço sem estoque e sem módulo `INVENTORY`.
- [x] Implementar `Idempotency-Key` por empresa com hash da requisição.
- [x] Gerar número sequencial por empresa com contador atômico.
- [x] Criar registro central de código de barras por empresa.
- [x] Guardar apresentação, fator, quantidade-base, custo, preço e descrição históricos.
- [x] Implementar dinheiro, PIX, débito, crédito e fiado em linhas separadas.
- [x] Implementar pagamento misto sem método `MIXED`.
- [x] Calcular troco somente sobre valor entregue em dinheiro.
- [x] Exigir `sales:discount` e registrar autor do desconto.
- [x] Exigir cliente, módulos e limite disponível para fiado.
- [x] Criar parcelas a receber e movimentos financeiros ligados à venda.
- [x] Implementar histórico, detalhe, comprovante e cancelamento idempotente.
- [x] Estornar estoque, recebíveis e movimentos, preservando histórico.
- [x] Marcar PIX/cartão cancelado como estorno externo manual pendente.
- [x] Integrar UI ao PDV, código de barras, carrinho, pagamento misto, impressão e cancelamento.

## Critérios de aceite

- [x] Falha intermediária não deixa dados parcialmente gravados.
- [x] Duas vendas pelo último saldo resultam em uma única conclusão.
- [x] Rascunho sobrevive à troca de página/dispositivo e é revalidado.
- [x] Serviço funciona sem estoque; produto físico sem `INVENTORY` é bloqueado.
- [x] Apresentação baixa quantidade-base correta.
- [x] Pagamento misto soma exatamente o total.
- [x] Dinheiro excedente gera troco sem aumentar receita.
- [x] Desconto sem `sales:discount` é rejeitado.
- [x] Mesma chave e conteúdo retorna venda existente sem duplicar efeitos.
- [x] Mesma chave com conteúdo diferente retorna conflito.
- [x] Fiado valida cliente, módulos, limite e parcelas.
- [x] Cancelamento preserva histórico e cria um único conjunto de estornos.
- [x] Empresas não acessam rascunhos, vendas ou comprovantes de outra empresa.
- [x] Comprovante exibe “COMPROVANTE NÃO FISCAL — não substitui NFC-e, NF-e ou NFS-e”.

## Interfaces entregues

- `POST /api/sales/drafts`
- `GET/PATCH /api/sales/drafts/:id`
- `POST /api/sales/drafts/:id/complete`
- `GET /api/sales`
- `GET /api/sales/:id`
- `POST /api/sales/:id/cancel`
- `GET /api/catalog/barcodes/:code`

Permissões: `sales:create`, `sales:read`, `sales:cancel` e `sales:discount`.

## Evidências

- Migrações `20260722190000_sprint05_sales` e `20260722193000_sprint05_counter_backfill` aplicadas no PostgreSQL local.
- API: 16 suítes e 54 testes aprovados.
- PostgreSQL real: rollback, concorrência, numeração, idempotência, multiempresa, módulos, fiado e cancelamento aprovados.
- Web: 8/8 testes Playwright aprovados; PDV cobre código de barras, rascunho persistido, pagamento misto, troco, comprovante, impressão e cancelamento.
- Builds Nest e Next aprovadas; rotas `/vendas` e `/vendas/:id` geradas.

## Limite fiscal

Comprovante é operacional, sem validade fiscal. NFC-e, NF-e, NFS-e, gateway, pedidos, entrega e lote automático continuam fora do MVP.
