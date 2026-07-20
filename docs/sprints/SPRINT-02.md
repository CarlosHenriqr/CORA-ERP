# Sprint 02 - Empresa, autenticacao e permissoes

**Estado:** concluida localmente  
**Objetivo:** permitir acesso seguro e isolado ao ambiente de cada empresa.

## Concluido

- [x] Implementar cadastro inicial de empresa com usuario administrador.
- [x] Implementar login com e-mail/senha e JWT curto.
- [x] Implementar aceite de convite com definicao de senha.
- [x] Implementar convite estrutural de funcionarios.
- [x] Implementar funcoes, permissoes e matriz inicial via seed.
- [x] Proteger rotas por Bearer token e permissao especifica.
- [x] Implementar contexto seguro da empresa ativa a partir do token.
- [x] Implementar perfil da empresa com leitura e atualizacao.
- [x] Registrar auditoria basica de acoes sensiveis.
- [x] Representar plano e situacao da assinatura sem cobranca automatica.
- [x] Implementar logout e renovacao de token.
- [x] Implementar recuperacao de acesso.
- [x] Enviar convite por e-mail local sem retornar o token na API.
- [x] Adaptar navegacao e acoes da UI as permissoes do usuario.
- [x] Integrar a UI ao login real da API para obter permissoes da sessao autenticada.
- [x] Testar tentativas de acesso entre empresas com banco real.
- [x] Rodar migracao real depois que Docker/PostgreSQL estiver disponivel.

## Pendente

- [ ] Trocar o provedor de e-mail local por SMTP ou servico transacional em producao.

## Criterios de aceite

- [x] A API rejeita acoes sem a permissao especifica.
- [x] Convite pode ser criado e aceito no nivel de API.
- [x] Usuarios so acessam empresas as quais pertencem, validado com teste de integracao.
- [x] Testes comprovam isolamento dos dados entre duas empresas.

## Observacoes

Validado localmente em 2026-07-20 com PostgreSQL via Docker, migracao
`20260720182941_auth_session_recovery`, build da API, build da web e teste de
integracao multiempresa usando banco real. A web autentica em `/api/auth/login`,
salva tokens em cookies `httpOnly` e renderiza navegacao a partir das permissoes
retornadas pela API.
