# Cora Gestao

Sistema web de gestao para micro e pequenas empresas, com foco inicial em vendas,
estoque, clientes, fornecedores e financeiro. O primeiro pacote de especializacao
sera voltado para adegas.

## Estado atual

Sprint 01 concluida localmente: monorepo, web, API, Prisma, Docker, RBAC granular
e modelo multiempresa inicial estao estruturados e validados. A publicacao e a
validacao da CI aguardam autenticacao do GitHub neste ambiente.

## Stack

- `apps/web`: Next.js, TypeScript, Tailwind CSS, shadcn/ui-ready.
- `apps/api`: NestJS, Prisma, PostgreSQL, Swagger, Jest.
- `packages/shared`: contratos e permissoes compartilhadas.
- `packages/config`: configuracoes TypeScript compartilhadas.

## Rodar local

1. Instale dependencias:

```bash
pnpm install
```

2. Suba banco e Redis:

```bash
docker compose up -d
```

3. Configure o ambiente da API:

```powershell
Copy-Item .env.example apps/api/.env
```

Em Linux ou macOS, use `cp .env.example apps/api/.env`. As variaveis publicas do
front-end ficam em `apps/web/.env.local`.

4. Gere Prisma, rode migracao e seed:

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

No Windows, execute `pnpm db:generate` com a API parada. O processo de
desenvolvimento mantem o binario do Prisma aberto e pode causar erro `EPERM`.

5. Rode web e API:

```bash
pnpm dev
```

URLs locais:

- Web: `http://localhost:3000`
- API: `http://localhost:3333/api`
- Health web: `http://localhost:3000/health`
- Health API: `http://localhost:3333/api/health`
- Swagger: `http://localhost:3333/docs`

O seed cria um usuário inicial local; as credenciais ficam fora do repositório — defina-as nas variáveis de ambiente antes de rodar o seed.


## Documentacao

- [Decisoes tecnicas](docs/DECISOES_TECNICAS.md)
- [Mapa de modulos](docs/MODULOS.md)
- [CRM e leads](docs/CRM-LEADS.md)
- [Pacote para clinicas](docs/PACOTE-CLINICAS.md)
- [Conformidade brasileira para clinicas](docs/CONFORMIDADE-CLINICAS-BR.md)
- [Estrategia de expansao por segmentos](docs/ESTRATEGIA-VERTICAIS.md)
- [Sprint 0](docs/sprint-0.md)
- [Sprints e progresso](docs/sprints/README.md)

## Principios do produto

- Configuracao e implantacao simples.
- Interface moderna, rapida e adequada para operacao diaria.
- Isolamento rigoroso dos dados de cada empresa.
- Permissoes por acao, sem depender apenas de um indicador de administrador.
- Estoque auditavel por movimentacoes.
- Operacoes criticas executadas em transacoes de banco de dados.
- Nucleo generico com extensoes especificas por segmento.
