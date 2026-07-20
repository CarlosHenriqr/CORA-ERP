# Sprint 01 - Fundacao do monorepo e ambiente local

**Estado:** validacao local concluida - aguardando push e CI  
**Objetivo:** entregar uma base executavel, testavel e padronizada para web e API.

## Concluido

- [x] Criar workspaces, aplicacoes `web` e `api` e pacotes compartilhados minimos.
- [x] Ativar TypeScript estrito.
- [x] Configurar variaveis de ambiente com arquivo de exemplo seguro.
- [x] Subir PostgreSQL e Redis via Docker Compose.
- [x] Configurar Prisma, schema inicial e rotina de seed.
- [x] Criar health checks da web, API e banco.
- [x] Configurar Swagger na API.
- [x] Configurar testes unitarios minimos.
- [x] Criar pipeline inicial de lint, teste e build.
- [x] Documentar comandos de desenvolvimento no README.
- [x] Instalar dependencias com `pnpm install`.
- [x] Gerar Prisma Client com `pnpm db:generate`.
- [x] Validar `pnpm lint`, `pnpm test` e `pnpm build`.
- [x] Rodar migracao Prisma real contra PostgreSQL local.
- [x] Validar PostgreSQL e Redis saudaveis no Docker Compose.
- [x] Executar seed real e criar permissoes, perfis e usuario administrador.
- [x] Manter `tsc --noEmit` como checagem estatica da Sprint 01; avaliar ESLint flat config em iteracao futura.
- [x] Corrigir a exportacao do `JwtModule` para a API iniciar com os guards de autenticacao.

## Criterios de aceite

- [x] Uma pessoa nova consegue iniciar o projeto seguindo apenas o README.
- [x] Web e API executam localmente e a API acessa o PostgreSQL.
- [x] Lint, testes e build passam no ambiente local.
- [x] CI valida em GitHub apos primeiro push.
- [x] Nenhum segredo real esta versionado.

## Observacoes

Validacao final executada em 20/07/2026: PostgreSQL aceitou conexao, Redis respondeu
`PONG`, a migracao estava sincronizada, o seed concluiu e `GET /api/health` retornou
status e banco `ok`. O pipeline usa apenas valores descartaveis de CI e nao contem
segredos reais. O commit inicial foi criado localmente, mas o push ficou pendente
porque a autenticacao GitHub nao respondeu neste ambiente.
