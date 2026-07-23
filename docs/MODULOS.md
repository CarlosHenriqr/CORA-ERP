# Mapa de módulos

Os módulos representam limites de negócio. A divisão evita concentrar regras em um
único serviço e orienta tanto a API quanto o backlog.

## Configuração modular por empresa

Cada empresa poderá ativar somente os módulos que fazem sentido para sua operação.
O cadastro inicial oferecerá presets por segmento, como comércio, adega e serviços,
mas o preset será apenas um ponto de partida: o administrador poderá personalizar a
seleção depois.

Regras obrigatórias:

- empresa, identidade, usuários, permissões e auditoria formam o núcleo obrigatório;
- módulos opcionais possuem dependências explícitas; vendas, por exemplo, não pode
  ser ativado sem catálogo;
- um módulo desativado não aparece na navegação e seus endpoints são bloqueados pela
  API, mesmo que o usuário possua uma permissão antiga relacionada a ele;
- ativar um módulo não concede permissões automaticamente aos usuários;
- desativar um módulo preserva seus dados; quando houver registros existentes, a UI
  mostra o impacto e a API exige confirmação explícita;
- presets não fixam a empresa a um segmento e não substituem configurações,
  permissões ou regras de negócio específicas.

O primeiro corte terá um catálogo fechado de módulos suportados. Um marketplace de
extensões ou módulos instaláveis de terceiros fica fora do MVP.

A configuracao avancada usa presets ricos por perfil de negocio. O preset ativa
modulos e preenche `CompanyModule.config`, mas continua sendo ponto de partida:
administradores podem ajustar modulos e opcoes depois.

## Dependências principais

```text
Empresa e identidade
  └── Usuários e permissões
       ├── Cadastros ── Clientes, fornecedores, categorias e produtos
       ├── Estoque
       ├── Vendas ───── Catálogo + pagamentos
       │                 ├── Produto físico exige estoque
       │                 └── Fiado exige clientes + financeiro
       └── Financeiro ─ Vendas + contas + caixa
                            └── Dashboard e relatórios
```

## 1. Empresa e assinatura

Responsável pelo cadastro e perfil da empresa, identidade visual, dados comerciais,
plano, situação da assinatura e contexto multiempresa.

**MVP:** cadastro, edição do perfil, logo, empresa ativa e estado básico do plano.

**Depois:** cobrança automática, troca de plano, limites por uso e múltiplas filiais.

## 2. Identidade, usuários e permissões

Responsável por login, recuperação de senha, convites, funcionários, funções e
permissões por ação.

**MVP:** quatro funções iniciais, matriz de permissões e proteção na API e na UI.

**Depois:** funções personalizadas, autenticação multifator e sessões administráveis.

## 3. Clientes

Responsável por dados pessoais/comerciais, endereço, limite de crédito, status,
preferências e visão consolidada do histórico.

O saldo em aberto deve ser calculado a partir de contas a receber, não mantido como
um número independente sem conciliação.

## 3.1. CRM e leads

Módulo opcional para registrar oportunidades antes do cadastro definitivo como
cliente. Inclui origem, etapa do funil, responsável, interesse, valor estimado,
próximo contato, atividades, motivo de perda e conversão.

Depende de Clientes. A conversão cria ou vincula um cliente e preserva todo histórico
do lead. Em clínicas, leads guardam somente informações comerciais; dados clínicos
continuam proibidos até existir relação assistencial e acesso autorizado.

O escopo detalhado está em [CRM e leads](CRM-LEADS.md).

## 4. Fornecedores

Responsável por cadastro, contato, documentos e vínculo com produtos e contas a
pagar. Compras completas ficam fora do primeiro corte do MVP, mas o cadastro já
prepara essa evolução.

## 5. Catálogo

Responsável por categorias, produtos, serviços, preços, custos, códigos, unidade de
medida, apresentações, lote/validade opcional e ativação.

A margem exibida é estimada a partir de custo e preço. O lucro histórico da venda
deve usar o custo registrado no item no momento da operação.

## 6. Estoque

Responsável por entradas, saídas, ajustes, perdas, avarias, inventário, saldo e
histórico. Toda mudança nasce de uma movimentação.

**MVP:** local único por empresa, estoque mínimo e conciliação básica.

**Depois:** múltiplos locais, transferências, lotes, validade e estoque gelado.

## 7. Vendas e pedidos

Responsável pelo carrinho/PDV, cliente, itens, desconto, acréscimo, status,
pagamentos, cancelamento e comprovante.

**MVP:** dinheiro, PIX, débito, crédito, fiado e pagamento misto; venda à vista ou a
prazo; baixa transacional de estoque. Pagamento misto usa múltiplos registros com
métodos reais. PIX e cartão são confirmados manualmente, sem gateway.

Serviços podem ser vendidos sem o módulo de estoque. Produtos físicos exigem
`INVENTORY` ativo e saldo-base suficiente. Fiado exige cliente, `CUSTOMERS`,
`FINANCE`, limite disponível e parcelas válidas.

A Sprint 05 cria recebíveis e movimentos automáticos originados pela venda. O módulo
financeiro completa sua gestão, recebimentos, sessões de caixa e conciliação.

Entrega, comandas, lote automático e integrações fiscais não fazem parte do primeiro
corte. O comprovante do PDV é operacional e explicitamente não fiscal.

## 8. Contas a pagar

Responsável por obrigações, categorias, fornecedor, vencimento, pagamento,
recorrência, comprovante e status.

Recorrência deve gerar ocorrências independentes, preservando o histórico de cada
vencimento.

## 9. Contas a receber

Responsável por cobranças originadas de vendas ou lançamentos manuais, parcelas,
recebimentos parciais, vencimentos, inadimplência e formas de pagamento.

O fiado usa este módulo e respeita o limite de crédito do cliente conforme política
configurada para a empresa.

## 10. Caixa

Responsável por abertura, fechamento, saldo inicial, entradas, saídas, resumo diário
e divergência por operador. Movimentos automáticos guardam a origem; movimentos
manuais exigem categoria e justificativa.

## 11. Dashboard e relatórios

Responsável por indicadores e consultas consolidadas. Não deve duplicar regras dos
módulos de origem.

**MVP:** vendas do dia, faturamento mensal, ticket médio, contas, estoque baixo,
produtos mais vendidos, clientes em aberto e saldo de caixa.

## 12. Arquivos, notificações e auditoria

Módulos de apoio para anexos, comprovantes, recuperação de senha, convites, trilha de
auditoria e tarefas assíncronas.

Arquivos armazenam metadados e referência no banco; o conteúdo fica em storage de
objetos com acesso autorizado e prazo quando aplicável.

## 13. Pacote para adegas

Extensão do núcleo, ativada por configuração. Inclui PDV otimizado, apresentações e
conversões, fiado, entregas, comandas, casco retornável, perdas, validade e estoque
gelado.

O pacote não deve criar uma segunda implementação de vendas ou estoque: ele adiciona
configurações e capacidades aos módulos centrais.

## 14. Pacote para clínicas

Extensão vertical para consultórios e clínicas pequenas ou médias. Inclui pacientes,
responsáveis, profissionais, especialidades, agenda, salas, recursos, confirmação,
atendimentos, cobrança, repasses e indicadores operacionais.

No corte administrativo atual, o pacote já possui tela própria para profissionais,
convênios, salas, agenda e regras de repasse. O repasse é calculado somente quando o
atendimento muda para realizado, usando regra específica do profissional por convênio
ou regra padrão do profissional. Sem regra, o atendimento fica pendente de configuração
visível para o administrador; o sistema não assume valor arbitrário.

O registro clínico é um submódulo sensível e opcional, com autorização e auditoria
próprias. A recepção pode operar agenda e financeiro sem acessar prontuários. Presets
iniciais atendem consultório individual, clínica de psicologia e clínica
multiprofissional, sempre com personalização posterior.

O escopo detalhado está em [Pacote para clínicas](PACOTE-CLINICAS.md).
