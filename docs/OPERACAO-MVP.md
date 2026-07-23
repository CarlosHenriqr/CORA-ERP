# Operacao MVP

## Ambientes

- Local: `docker compose up -d`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`.
- Homologacao: banco PostgreSQL separado, Redis separado, variaveis reais sem dados de producao.
- Producao: banco PostgreSQL gerenciado, backup automatico, Redis gerenciado e secrets fora do repositorio.

## Variaveis obrigatorias

- `DATABASE_URL`
- `JWT_SECRET`
- `API_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## Deploy

1. Rodar `pnpm install`.
2. Rodar `pnpm db:generate`.
3. Rodar `pnpm lint`.
4. Rodar `pnpm test`.
5. Rodar `pnpm build`.
6. Aplicar `pnpm db:migrate` no banco alvo.
7. Subir API e web apontando para o mesmo ambiente.
8. Validar `GET /api/health` e `GET /health`.

## Backup

Backup minimo antes de qualquer deploy com migration:

```powershell
pg_dump $env:DATABASE_URL -Fc -f cora-backup.dump
```

Guardar o arquivo fora do servidor da aplicacao. Em producao, manter rotina diaria
automatizada e retencao minima de 7 dias.

## Restauracao

Restaurar em banco vazio:

```powershell
pg_restore --clean --if-exists --no-owner --dbname $env:DATABASE_URL cora-backup.dump
```

Depois validar:

```powershell
pnpm db:generate
pnpm test
```

## Migracoes

- Nunca editar migration ja aplicada em homologacao ou producao.
- Criar nova migration para cada mudanca de schema.
- Ensaiar restore em homologacao antes de aplicar migration destrutiva.
- Migration da Sprint 07 adiciona indices para relatorios; nao altera dados.

## Itens adiados

- Emissao fiscal eletronica.
- Gateway de pagamento.
- Relatorios analiticos pesados com fila.
- Pacote vertical de adegas.
- Pacote vertical de clinicas, incluindo agenda, pacientes e repasse por convenio.
