# Sprint 05 — PDV e venda transacional

**Estado:** não iniciada  
**Objetivo:** concluir uma venda do carrinho ao comprovante com consistência integral.

## Concluído

Nenhum item implementado.

## Pendente

- [ ] Implementar carrinho, busca e leitura de código de barras.
- [ ] Implementar seleção de cliente e venda sem cliente identificado.
- [ ] Calcular no servidor preços, descontos, acréscimos e totais.
- [ ] Implementar dinheiro, PIX, débito, crédito, fiado e pagamento misto.
- [ ] Implementar venda à vista, parcelada e a prazo.
- [ ] Finalizar venda em uma única transação PostgreSQL.
- [ ] Registrar itens, pagamentos, movimentos de estoque e financeiro.
- [ ] Implementar chave de idempotência na finalização.
- [ ] Gerar comprovante não fiscal.
- [ ] Implementar histórico, detalhes e cancelamento com estornos.
- [ ] Testar falhas intermediárias e concorrência de estoque.

## Critérios de aceite

- [ ] Falha em qualquer etapa não deixa dados parcialmente gravados.
- [ ] Apresentações baixam a quantidade correta da unidade-base.
- [ ] Pagamento misto soma exatamente o total da venda.
- [ ] Repetir a requisição com a mesma chave não duplica a venda.
- [ ] Cancelamento preserva o histórico e cria os estornos necessários.

