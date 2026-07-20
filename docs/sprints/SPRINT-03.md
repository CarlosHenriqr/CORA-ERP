# Sprint 03 — Configuração modular, clientes, fornecedores e catálogo

**Estado:** em andamento
**Início:** 20/07/2026
**Objetivo:** permitir que cada empresa escolha suas capacidades e entregar os
cadastros necessários para operar estoque e vendas.

## Concluído

- [x] Criar catálogo de módulos e configuração de módulos ativos por empresa.
- [x] Definir o núcleo obrigatório e as dependências entre módulos opcionais.
- [x] Criar presets iniciais por segmento: comércio, adega e serviços.
- [x] Aplicar preset COMERCIO por padrão no onboarding, com personalização posterior.
- [x] Criar tela administrativa para ativar e desativar módulos.
- [x] Criar guard da API para bloquear módulos inativos nos endpoints de domínio.
- [x] Preservar dados ao desativar módulos e auditar alterações de configuração.

## Pendente

- [ ] Aplicar o guard de módulo aos endpoints de clientes, fornecedores e catálogo quando criados.
- [ ] Implementar CRM opcional com leads, funil e responsáveis.
- [ ] Implementar atividades, tarefas e próximo contato do lead.
- [ ] Implementar conversão auditada de lead para cliente.
- [ ] Criar filtros e indicadores básicos do funil comercial.
- [ ] Implementar clientes, endereço, limite de crédito e ativação.
- [ ] Implementar fornecedores e seus contatos.
- [ ] Implementar categorias, unidades de medida e catálogo.
- [ ] Diferenciar produtos controlados em estoque de serviços.
- [ ] Implementar custo, preço, margem estimada e estoque mínimo.
- [ ] Implementar código interno e código de barras por empresa.
- [ ] Modelar apresentações e fatores de conversão para unidade-base.
- [ ] Criar filtros, pesquisa, paginação e estados vazios na UI.
- [ ] Validar e normalizar documentos e contatos.
- [ ] Cobrir isolamento multiempresa e permissões com testes.

## Critérios de aceite

- [ ] Uma empresa nova pode partir de um preset ou de uma seleção personalizada.
- [x] O administrador pode alterar os módulos opcionais depois do onboarding.
- [x] Dependências inválidas são explicadas e rejeitadas pela API.
- [ ] Permissão de usuário não permite acessar um módulo desativado para a empresa.
- [ ] Desativar e reativar um módulo não apaga seus dados.
- [ ] Empresas diferentes podem manter conjuntos de módulos diferentes.
- [ ] Lead convertido cria ou vincula cliente e preserva histórico.
- [ ] Lead perdido exige motivo e tarefa vencida aparece ao responsável.
- [ ] CRM desativado bloqueia leads na API e remove sua navegação da UI.
- [ ] Cadastros podem ser criados, consultados, editados e inativados.
- [ ] Códigos respeitam as regras de unicidade da empresa.
- [ ] Serviço não exige estoque.
- [ ] Uma apresentação converte corretamente para sua unidade-base.

## Observações

Primeiro corte validado em 20/07/2026 com migração
`20260720221206_company_modules`, seed real, build da API e web, 10 testes da API,
`pnpm lint`, `pnpm test` e teste HTTP contra PostgreSQL. A UI aplicou o preset
SERVICOS, ocultou Estoque e restaurou COMERCIO. Endpoints de domínio usarão
`CompanyModuleGuard` junto com permissões quando forem implementados.
