# Sprint 03 — Configuração modular, CRM, clientes, fornecedores e catálogo

**Estado:** concluída
**Início:** 20/07/2026
**Conclusão:** 21/07/2026
**Objetivo:** permitir que cada empresa escolha suas capacidades e entregar os cadastros necessários para operar CRM, estoque e vendas.

## Entregas

- [x] Catálogo de módulos, núcleo obrigatório, dependências e configuração por empresa.
- [x] Presets comércio, adega e serviços, além de seleção personalizada no onboarding.
- [x] Tela administrativa para ativar e desativar módulos sem excluir dados.
- [x] Guard da API combinado com autenticação e permissões.
- [x] CRM opcional com leads, funil, responsável, origem, campanha, interesse e valor estimado.
- [x] Atividades, tarefas, próximo contato, tarefas vencidas e motivo de perda.
- [x] Conversão auditada de lead em cliente, com vínculo a cliente existente e preservação do histórico.
- [x] Indicadores básicos do funil: quantidade por etapa, valor estimado e tarefas vencidas.
- [x] Clientes com documento, contatos, endereço, limite de crédito e ativação.
- [x] Fornecedores com contatos vinculados.
- [x] Categorias, unidades de medida, produtos, serviços e apresentações.
- [x] Custo, preço, margem estimada, estoque mínimo e controle de lote.
- [x] Código interno e código de barras únicos por empresa.
- [x] Fator de conversão de apresentação para unidade-base.
- [x] Pesquisa, filtros, paginação e estados vazios na API e UI.
- [x] Normalização e validação de CPF, CNPJ, e-mail, telefone e códigos.
- [x] Navegação da UI condicionada a permissão e módulo ativo.
- [x] Migração real e seed com unidades padrão.
- [x] Testes unitários por domínio e testes de integração com PostgreSQL real.

## Critérios de aceite

- [x] Uma empresa nova pode partir de um preset ou de uma seleção personalizada.
- [x] O administrador pode alterar módulos opcionais depois do onboarding.
- [x] Dependências inválidas são explicadas e rejeitadas pela API.
- [x] Permissão de usuário não permite acessar módulo desativado para a empresa.
- [x] Desativar e reativar um módulo não apaga seus dados.
- [x] Empresas diferentes podem manter conjuntos de módulos diferentes.
- [x] Lead convertido cria ou vincula cliente e preserva histórico.
- [x] Lead perdido exige motivo e tarefa vencida aparece ao responsável.
- [x] CRM desativado bloqueia leads na API e remove sua navegação da UI.
- [x] Cadastros podem ser criados, consultados, editados e inativados.
- [x] Códigos respeitam as regras de unicidade da empresa.
- [x] Serviço não exige estoque.
- [x] Uma apresentação converte corretamente para sua unidade-base.

## Evidências de validação

- Migração `20260721120000_sprint03_domains` aplicada no PostgreSQL local; quatro migrações em dia.
- Seed real executado com permissões, perfis, administrador, módulos e unidades `UN`, `KG`, `L` e `H`.
- `pnpm lint`: 2/2 tarefas aprovadas.
- `pnpm test`: 11 suítes e 27 testes aprovados.
- Integração PostgreSQL: isolamento multiempresa, preservação de dados, módulos independentes, conversão de lead e unicidade por empresa.
- `pnpm build`: API Nest e web Next aprovadas; rotas `/clientes`, `/fornecedores`, `/produtos` e `/leads` geradas.

## Estabilização pós-Sprint 03

Esta etapa não inicia uma nova sprint. Ela fecha pendências de qualidade da Sprint 03 e aguarda validação do responsável pelo produto antes de qualquer avanço.

### Prioridade P0 — bloqueadores

- [x] Corrigir a URL-base da API quando `API_URL` não contém o prefixo `/api`.
- [x] Corrigir login real e persistência dos cookies no ambiente local de produção.
- [x] Tornar o seed do administrador de demonstração determinístico.
- [x] Validar módulo CRM desativado tanto na navegação quanto na API.

### Prioridade P1 — critérios essenciais

- [x] Automatizar login real e navegação autorizada no navegador.
- [x] Automatizar criação, edição, inativação e reativação de cliente.
- [x] Automatizar criação de lead, agendamento e conclusão de tarefa.
- [x] Adicionar detalhe do lead, histórico, responsável, estágio e motivo de perda.
- [x] Adicionar edição, feedback de sucesso/erro e confirmação em ações destrutivas.
- [x] Garantir que a listagem de responsáveis respeite empresa e usuário ativo.

### Prioridade P2 — manutenção

- [x] Criar executor E2E que inicia e encerra API e web automaticamente.
- [x] Ignorar relatórios e resultados gerados pelo Playwright.
- [x] Disponibilizar execução Playwright normal e em modo visual.

### Evidências finais — 21/07/2026

- `pnpm lint`: 2/2 tarefas aprovadas.
- API/Jest: 11 suítes e 28 testes aprovados.
- Web/Playwright: 5 cenários E2E aprovados em Chromium.
- `pnpm test`: 2/2 tarefas aprovadas no monorepo.
- `pnpm build`: API Nest e web Next aprovadas.
- `git diff --check`: nenhuma inconsistência de whitespace.

### Ponto de parada

- [ ] Validação do responsável pelo produto.
- [ ] Somente após essa validação, autorizar o início da próxima sprint.
