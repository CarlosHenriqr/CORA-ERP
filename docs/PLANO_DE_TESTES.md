# Plano de testes - Cora Gestao

## Objetivo

Validar se a base do Cora Gestao funciona de forma progressiva: primeiro ambiente,
depois API, depois web, depois seguranca multiempresa, depois fluxos de negocio.

## Nivel 1 - Smoke tests

Validam se o projeto liga.

- `pnpm install` conclui sem erro.
- `pnpm db:generate` gera Prisma Client.
- `pnpm lint` passa.
- `pnpm test` passa.
- `pnpm build` passa.
- `apps/web` builda com `.env.local`.
- `apps/api` builda com Prisma gerado.
- `GET /health` da web retorna `{ "status": "ok" }`.
- `GET /api/health` da API retorna status e banco `ok`.

## Nivel 2 - Ambiente local

Validam infraestrutura local.

- `docker compose up -d` sobe PostgreSQL e Redis.
- PostgreSQL aceita conexao usando `DATABASE_URL`.
- Redis responde `PING`.
- `pnpm db:migrate` roda migracao inicial.
- `pnpm db:seed` cria permissoes, perfis e usuario admin.
- Swagger abre em `http://localhost:3333/docs`.

## Nivel 3 - Autenticacao

Validam acesso basico.

- Login com `admin@coragestao.local` e senha `Cora@12345` retorna `accessToken`.
- Login com senha errada retorna `401`.
- Login sem e-mail valido retorna `400`.
- Rota protegida sem token retorna `401`.
- Rota protegida com token invalido retorna `401`.
- Rota protegida com token valido retorna dados da empresa.

## Nivel 4 - Permissoes

Validam RBAC por acao.

- Usuario com `company:read` acessa `GET /api/companies/me`.
- Usuario sem `company:update` nao acessa `PATCH /api/companies/me`.
- Usuario com `users:invite` cria convite.
- Usuario sem `users:invite` nao cria convite.
- Guard de permissao exige todas as permissoes declaradas.
- Nenhum endpoint critico depende apenas de `admin: true`.

## Nivel 5 - Empresa ativa e isolamento

Validam multiempresa.

- Usuario da Empresa A nao acessa dados da Empresa B.
- API deriva `companyId` do token, nao do corpo da requisicao.
- Enviar `companyId` falso no body nao muda empresa ativa.
- Convite criado na Empresa A nao cria vinculo com Empresa B.
- Perfil da empresa atual altera somente a empresa do usuario autenticado.
- Consultas de entidades de negocio sempre filtram por `companyId`.

## Nivel 6 - Convites

Validam ciclo de funcionario.

- Admin cria convite com e-mail, nome e perfil.
- Convite envia o link por e-mail e nao retorna token na resposta da API.
- Convite retorna id, e-mail, status de envio e data de expiracao.
- Aceite de convite cria usuario quando e-mail ainda nao existe.
- Aceite de convite vincula usuario existente quando e-mail ja existe.
- Convite aceito muda status para `ACCEPTED`.
- Convite expirado nao pode ser aceito.
- Convite cancelado nao pode ser aceito.
- Aceite registra auditoria.

## Nivel 7 - Supabase no web

Validam integracao front-end.

- `NEXT_PUBLIC_SUPABASE_URL` existe em `apps/web/.env.local`.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` existe em `apps/web/.env.local`.
- Server client cria instancia sem erro.
- Browser client cria instancia sem erro.
- Middleware chama `auth.getUser()` para refrescar sessao.
- Pagina inicial renderiza mesmo se tabela `todos` estiver vazia.
- Pagina inicial renderiza lista quando `todos` retorna dados.
- Falha de permissao no Supabase nao quebra a tela.

## Nivel 8 - API de dominio

Validam os proximos modulos quando forem implementados.

- Cliente pode ser criado com dados minimos.
- Cliente inativo nao aparece em buscas padrao.
- Produto do tipo `SERVICE` nao exige estoque.
- Produto do tipo `PRODUCT` exige unidade e saldo.
- Estoque nunca muda sem `InventoryMovement`.
- Ajuste de estoque registra usuario, motivo, data e quantidade.
- Produto com estoque abaixo do minimo aparece em alerta.

## Nivel 8.1 - Configuração modular

Validam módulos ativos e presets por empresa.

**Estado em 23/07/2026:** aprovado com presets ricos, configuracao por modulo,
modulo `CLINIC` administrativo, tela clinica, agenda, convenios, repasses e
testes Playwright do wizard modular e do fluxo clinico.

- Empresa nova pode aplicar um preset ou escolher módulos manualmente.
- Preset de adega e preset de serviços produzem conjuntos diferentes de módulos.
- Administrador pode personalizar os módulos depois de aplicar o preset.
- Módulo com dependência ausente não pode ser ativado.
- Módulo obrigatório não pode ser desativado.
- Módulo desativado some da navegação.
- Endpoint de módulo desativado é rejeitado mesmo com permissão de usuário.
- Usuário sem permissão continua bloqueado quando o módulo está ativo.
- Desativar e reativar um módulo preserva os dados existentes.
- Modulo com dados exibe aviso visual antes de desativar e exige confirmacao.
- Alterações de módulos são isoladas por empresa e registradas em auditoria.
- Preset de clinica ativa modulo administrativo sem liberar prontuario clinico.
- Opcoes por modulo sao salvas em `CompanyModule.config`.
- Pacote clinico permite cadastrar profissional, convenio, sala, regra de repasse
  e atendimento pela UI.
- Atendimento realizado calcula repasse por convenio/profissional; atendimento sem
  regra fica pendente; faltou/cancelado nao gera repasse.

## Nivel 8.2 - CRM e leads

Validam captação, acompanhamento e conversão comercial.

- Lead nasce na empresa ativa e não aceita `companyId` enviado pelo cliente.
- Origem, etapa, responsável, interesse e próximo contato podem ser filtrados.
- Mudança de etapa e interação criam histórico com autor e data.
- Lead perdido exige motivo.
- Tarefa vencida aparece para o responsável.
- Usuário sem `leads:read` não consulta o funil.
- Usuário sem `leads:convert` não converte oportunidade.
- Empresa com CRM desativado não acessa endpoints de leads.
- Conversão encontra possível cliente duplicado antes de criar outro.
- Conversão cria ou vincula cliente e mantém histórico do lead.
- Lead convertido não pode ser convertido novamente.
- Empresa A não acessa lead, atividade ou conversão da Empresa B.
- Exportação exige permissão específica e gera auditoria.
- Lead de clínica não aceita conteúdo assistencial ou prontuário.

## Nivel 9 - Venda transacional

Validam fluxo critico do ERP.

**Estado em 22/07/2026:** aprovado com 16 suítes/54 testes da API e Playwright do fluxo crítico do PDV.

- Rascunho persiste no banco sem reservar estoque ou congelar preco.
- Finalizacao recalcula precos e valores no servidor.
- Venda cria registro principal, itens e pagamentos em uma transacao.
- Apresentacao registra fator e baixa a quantidade-base correta.
- Item preserva descricao, preco, desconto e custo historicos.
- Servico pode ser vendido sem estoque.
- Produto fisico exige modulo `INVENTORY` ativo e saldo suficiente.
- Duas vendas concorrentes pelo ultimo saldo resultam em uma unica conclusao.
- Venda a vista cria movimento financeiro automatico aplicavel.
- Venda fiado exige cliente, limite e modulos necessarios e cria parcelas a receber.
- Pagamento misto cria registros separados por forma; `MIXED` nao e persistido.
- Dinheiro excedente gera troco sem aumentar a receita.
- Desconto sem `sales:discount` e rejeitado.
- Mesma chave idempotente e mesmo corpo retornam a venda existente.
- Mesma chave idempotente com corpo diferente retorna `409`.
- Numeros de venda concorrentes permanecem unicos e sequenciais por empresa.
- Falha em qualquer etapa desfaz toda a transacao.
- Empresa A nao acessa rascunho, venda ou comprovante da Empresa B.
- Cancelamento nao apaga venda.
- Cancelamento cria estornos de estoque e financeiro.
- Cancelamento repetido nao duplica estornos.
- Comprovante informa claramente que nao possui validade fiscal.

## Nivel 10 - Financeiro e caixa

Validam contas e fluxo de caixa.

- Financeiro reutiliza, sem duplicar, contas a receber originadas pela venda.
- Conta a pagar nasce como `PENDING`.
- Conta paga registra `paidAt`.
- Conta vencida aparece como `OVERDUE`.
- Conta cancelada nao entra no saldo aberto.
- Conta a receber aceita pagamento parcial.
- Recebimento alimenta caixa.
- Pagamento de conta reduz caixa.
- Fechamento de caixa calcula saldo esperado.
- Diferenca de caixa fica registrada.
- Recorrencia mensal gera exatamente a quantidade de contas solicitada.
- Dois comandos concorrentes nao abrem dois caixas para a mesma empresa.
- Conciliacao repetida nao religa nem duplica movimentos.
- Anexo aceita somente PDF, PNG ou JPEG de ate 5 MB.
- Empresa A nao baixa anexo nem liquida conta da Empresa B.
- UI cobre conta a pagar, liquidacao parcial, movimento, conciliacao e fechamento.

## Nivel 11 - Relatorios

Validam leitura operacional.

**Estado em 23/07/2026:** aprovado com endpoint de relatórios, dashboard real,
índices de consulta, 20 suítes/69 testes da API e 10 testes Playwright.
Ensaio real de restauração ficou pendente porque `pg_dump`/`pg_restore` não estão
no PATH e Docker está sem permissão local.

- Dashboard mostra vendas do dia.
- Dashboard mostra faturamento do mes.
- Dashboard mostra ticket medio.
- Dashboard mostra contas a pagar.
- Dashboard mostra contas a receber.
- Dashboard mostra produtos com estoque baixo.
- Relatorio de vendas filtra por periodo.
- Relatorio de vendas filtra por funcionario.
- Relatorio de vendas filtra por forma de pagamento.
- Lucro bruto estimado usa preco de custo salvo no item.

## Nivel 12 - Adega

Validam pacote especifico futuro.

- Produto pode ter unidade, pack, caixa e fardo.
- Venda de pack baixa fator equivalente em unidade-base.
- Venda de caixa baixa fator equivalente em unidade-base.
- Produto gelado e produto em estoque podem ter controle separado.
- Cliente com limite de credito excedido bloqueia fiado.
- Produto com casco retornavel registra deposito.
- Perda ou quebra gera movimentacao propria.
- Validade vencida gera alerta.
- Entrega calcula taxa por regiao.

## Nivel 13 - Clínicas

Validam o pacote vertical para clínicas quando ele for implementado.

- Agendamento impede conflito de profissional, sala e equipamento.
- Disponibilidade recorrente respeita bloqueios, férias e duração do serviço.
- Recepção confirma, faz check-in, cancela e reagenda sem acessar prontuário.
- Lista de espera pode ocupar um horário liberado sem criar duplicidade.
- Atendimento fica vinculado ao paciente, profissional, empresa e agendamento.
- Profissional sem vínculo não acessa registro clínico de outro atendimento.
- Registro clínico assinado não é sobrescrito; correção cria versão ou retificação.
- Leitura, alteração e exportação de conteúdo clínico geram auditoria.
- Notificações e logs não expõem diagnóstico, evolução ou conteúdo sensível.
- Cobrança, estorno, pacote de sessões e repasse conciliam com o atendimento.
- Clínicas diferentes não acessam pacientes, agendas, arquivos ou prontuários entre si.
- Desativar e reativar o módulo preserva os registros existentes.
- Backup e restauração recuperam dados clínicos mantendo isolamento e auditoria.

## Prioridade de automacao

Automatizar primeiro:

- guards de auth e permissao;
- cadastro de empresa;
- login;
- convite e aceite;
- isolamento por empresa;
- schema Prisma;
- venda transacional quando modulo existir.

Manter manual no inicio:

- navegacao visual;
- layout responsivo;
- fluxo de operador em PDV;
- conferencia de comprovante.

## Ordem sugerida de execucao

1. Rodar smoke tests.
2. Subir ambiente local.
3. Rodar migracao e seed.
4. Validar login e rotas protegidas.
5. Validar permissoes.
6. Validar isolamento multiempresa.
7. Validar convite.
8. Validar web com Supabase.
9. Implementar testes de dominio conforme cada modulo nascer.
10. Validar venda transacional antes de qualquer modulo financeiro avancado.

## Ferramentas sugeridas

- Jest para unitarios da API.
- Supertest para endpoints HTTP.
- Prisma test database para integracao.
- Playwright para fluxos web.
- Testcontainers ou Docker Compose para PostgreSQL real.
- Factories de dados por empresa para testes multiempresa.

## Dados minimos para testes

- Empresa A: `Adega Central`.
- Empresa B: `Mercado Norte`.
- Admin A com todas as permissoes.
- Vendedor A sem permissao financeira.
- Estoquista A sem permissao de venda.
- Admin B com dados isolados.
- Cliente fiado A.
- Produto com estoque controlado.
- Servico sem estoque.
- Produto com unidade-base e pack.

## Regras de parada

Nao avancar para venda transacional se:

- auth nao estiver validada;
- permissoes nao estiverem validadas;
- isolamento por empresa nao tiver teste;
- migracao e seed nao rodarem limpos;
- estoque ainda puder ser alterado sem movimentacao.
