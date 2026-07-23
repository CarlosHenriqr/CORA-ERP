# Sprint 08 — Configuracao modular avancada

**Estado:** concluida em 23/07/2026  
**Objetivo:** permitir que o administrador configure o sistema por perfil de negocio, com presets ricos e opcoes por modulo.

## Concluido

- [x] Criar presets ricos por segmento com nome, descricao, modulos e configuracao inicial.
- [x] Adicionar preset de comercio geral, servicos, adega, clinica administrativa e clinica com agenda.
- [x] Adicionar modulo `CLINIC` como pacote vertical administrativo, sem prontuario clinico ativo.
- [x] Salvar configuracao por modulo em `CompanyModule.config`.
- [x] Exibir wizard "Monte seu CORA" na UI de configuracao de modulos.
- [x] Exibir impacto do preset antes de aplicar.
- [x] Exibir opcoes por modulo para vendas, estoque, financeiro, CRM, adega e clinica.
- [x] Preservar bloqueio de dependencias entre modulos.
- [x] Preservar bloqueio de endpoints quando modulo esta desativado.
- [x] Registrar auditoria com modulos e configuracoes aplicadas.
- [x] Bloquear `clinicalRecords` no backend nesta etapa.

## Pendente

- [x] Criar telas especificas do pacote clinico.
- [x] Implementar agenda, profissionais, convenios e repasses.
- [x] Implementar validacao visual de dados existentes antes de desativar modulo.

## Criterios de aceite

- [x] Administrador aplica preset e a empresa recebe modulos corretos.
- [x] Administrador salva opcoes por modulo.
- [x] Preset de clinica ativa `CLINIC`, mas nao ativa prontuario clinico.
- [x] Dependencias invalidas continuam rejeitadas pela API.
- [x] Navegacao continua respeitando modulo ativo e permissao do usuario.
- [x] Testes automatizados cobrem service e UI critica.
- [x] Atendimentos realizados calculam repasse por profissional e convenio.
- [x] Convenio sem regra deixa repasse pendente de configuracao, sem valor default silencioso.
- [x] Atendimentos faltou/cancelado nao geram repasse.
- [x] Agenda bloqueia conflito de profissional/sala.
- [x] Desativar modulo com dados exige aviso visual e confirmacao explicita.
