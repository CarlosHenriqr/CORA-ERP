# Sprint 05 — PDV e venda transacional

**Estado:** não iniciada  
**Objetivo:** concluir uma venda do carrinho ao comprovante com consistência integral.

**Pré-requisito:** Sprint 04 concluída e aceita com PostgreSQL real.

## Concluído

Nenhum item implementado.

## Pendente

### P0 — bloqueadores transacionais

- [ ] Finalizar venda, estoque, financeiro e auditoria em uma transação PostgreSQL.
- [ ] Permitir serviço sem estoque; exigir `INVENTORY` ativo para produto físico.
- [ ] Agregar baixa por produto e executar atualização condicional em ordem estável.
- [ ] Implementar `Idempotency-Key` com unicidade por empresa e hash da requisição.
- [ ] Gerar número da venda por contador atômico da empresa.
- [ ] Testar rollback, isolamento multiempresa, idempotência e concorrência real.

### P1 — operação do PDV

- [ ] Persistir carrinho como venda `DRAFT`, retomável pelo mesmo operador em outro dispositivo.
- [ ] Implementar busca e leitura por registro central de código de barras, único por empresa.
- [ ] Implementar seleção de cliente e venda sem cliente identificado.
- [ ] Recalcular no servidor preços, descontos, acréscimos e totais na finalização.
- [ ] Exigir `sales:discount` para qualquer desconto positivo e registrar o autor.
- [ ] Guardar no item apresentação, fator, quantidade-base, custo, preço e descrição históricos.
- [ ] Implementar dinheiro, PIX, débito, crédito e fiado como pagamentos separados.
- [ ] Implementar pagamento misto por múltiplos pagamentos, sem método `MIXED` persistido.
- [ ] Calcular troco somente para dinheiro e validar a soma aplicada ao total.
- [ ] Implementar venda à vista, parcelada e a prazo.
- [ ] Exigir cliente, `CUSTOMERS`, `FINANCE` e limite disponível para fiado.
- [ ] Criar recebíveis e movimentos financeiros automáticos aplicáveis.

### P2 — pós-venda e experiência

- [ ] Gerar comprovante HTML imprimível, explicitamente não fiscal.
- [ ] Implementar histórico, detalhes e cancelamento idempotente com estornos.
- [ ] Automatizar código de barras, cliente opcional, pagamento misto, impressão e cancelamento em E2E.

## Regras fechadas

- Rascunho não reserva estoque, não cria financeiro e não congela preço.
- Quantidades aceitam até três casas; valores monetários usam duas casas e `Decimal`.
- Arredondamento comercial ocorre por item; total é a soma dos itens arredondados.
- Desconto não supera subtotal; desconto, acréscimo e total nunca ficam negativos.
- Produto físico nunca pode concluir venda sem saldo-base suficiente.
- PIX e cartão têm confirmação manual e referência opcional; não há gateway no MVP.
- Fiado gera parcelas a receber e respeita o limite de crédito do cliente.
- Movimento automático pode ficar sem sessão de caixa até a Sprint 06, mas mantém o vínculo com a venda.
- Pagamento em dinheiro pode receber valor maior; a diferença é troco, não receita.
- Processos externos ocorrem somente após commit e devem ser idempotentes.
- Pedido, entrega, lote automático e integração fiscal ficam fora desta sprint.

## Interfaces previstas

- `POST /api/sales/drafts`: criar carrinho.
- `GET /api/sales/drafts/:id`: consultar carrinho.
- `PATCH /api/sales/drafts/:id`: alterar carrinho.
- `POST /api/sales/drafts/:id/complete`: finalizar com `Idempotency-Key`.
- `GET /api/sales`: listar histórico com paginação e filtros.
- `GET /api/sales/:id`: consultar detalhes e dados do comprovante.
- `POST /api/sales/:id/cancel`: cancelar e criar estornos.
- `GET /api/catalog/barcodes/:code`: resolver produto ou apresentação.

Permissões: `sales:create`, `sales:read`, `sales:cancel` e nova
`sales:discount`.

## Critérios de aceite

- [ ] Falha em qualquer etapa não deixa dados parcialmente gravados.
- [ ] Duas vendas concorrentes pelo último saldo resultam em uma única conclusão.
- [ ] Rascunho pode ser retomado, mas preço e estoque são revalidados ao concluir.
- [ ] Serviço pode ser vendido sem estoque; produto físico sem `INVENTORY` é bloqueado.
- [ ] Apresentações baixam a quantidade correta da unidade-base.
- [ ] Pagamento misto soma exatamente o total da venda.
- [ ] Dinheiro excedente gera troco correto e não aumenta receita.
- [ ] Desconto sem `sales:discount` é rejeitado.
- [ ] Repetir mesma chave e conteúdo retorna a venda existente sem duplicação.
- [ ] Reutilizar a chave com conteúdo diferente retorna conflito.
- [ ] Fiado sem cliente, limite ou módulos necessários é rejeitado.
- [ ] Cancelamento preserva o histórico e cria os estornos necessários.
- [ ] Repetir cancelamento não duplica estornos.
- [ ] Empresas diferentes não acessam rascunhos, vendas ou comprovantes entre si.
- [ ] Comprovante exibe “COMPROVANTE NÃO FISCAL — não substitui NFC-e, NF-e ou NFS-e”.

## Limite fiscal

O comprovante desta sprint é operacional e não possui validade fiscal. A NFC-e é o
documento fiscal eletrônico próprio para operações de varejo ao consumidor final;
a obrigação aplicável depende do enquadramento e da legislação competente. Fontes:
[SPED — NFC-e](https://sped.rfb.gov.br/item/show/1519) e
[Lei 8.846/1994](https://www.planalto.gov.br/ccivil_03/leis/l8846.htm).
