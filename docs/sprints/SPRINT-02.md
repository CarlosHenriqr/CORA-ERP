# Sprint 02 - Empresa, autenticacao e permissoes

**Estado:** em andamento  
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

## Pendente

- [ ] Implementar logout e renovacao de token.
- [ ] Implementar recuperacao de acesso.
- [ ] Enviar convite por e-mail; hoje a API retorna o token.
- [ ] Adaptar navegacao e acoes da UI as permissoes do usuario.
- [ ] Testar tentativas de acesso entre empresas com banco real.
- [ ] Rodar migracao real depois que Docker/PostgreSQL estiver disponivel.

## Criterios de aceite

- [x] A API rejeita acoes sem a permissao especifica.
- [x] Convite pode ser criado e aceito no nivel de API.
- [ ] Usuarios so acessam empresas as quais pertencem, validado com teste de integracao.
- [ ] Testes comprovam isolamento dos dados entre duas empresas.

## Observacoes

Esta sprint ja tem vertical inicial de auth/empresa/permissoes. Falta teste de
integracao multiempresa porque o ambiente atual nao tem Docker disponivel.
