# Decisões técnicas

Este documento registra as decisões iniciais do Cora Gestão. Uma decisão pode ser
revisada, mas a alteração deve preservar aqui o motivo e o impacto da mudança.

## DT-001 — Monorepo TypeScript

**Status:** aceita

O projeto será organizado como monorepo, inicialmente com:

- `apps/web`: aplicação Next.js;
- `apps/api`: API NestJS;
- `packages/ui`: componentes compartilhados, quando necessário;
- `packages/config`: configurações TypeScript, lint e formatação;
- `packages/contracts`: contratos ou tipos compartilhados que não exponham o banco.

O gerenciador de pacotes e a ferramenta de orquestração serão confirmados durante o
bootstrap. Preferência inicial: pnpm workspaces com Turborepo.

## DT-002 — Front-end

**Status:** aceita

- Next.js com App Router e TypeScript estrito.
- Tailwind CSS e shadcn/ui para o sistema visual.
- React Hook Form e Zod para formulários e validação no cliente.
- TanStack Query para estado assíncrono da API.
- Recharts para dashboards e relatórios visuais.

O front-end não será a autoridade para permissões, preços, estoque ou totais. Essas
regras serão validadas novamente pela API.

## DT-003 — API e persistência

**Status:** aceita

- NestJS para modularização, injeção de dependências e documentação da API.
- Prisma como ORM e PostgreSQL como banco relacional.
- Swagger/OpenAPI para documentar os endpoints.
- Jest para testes unitários e de integração.
- Redis e BullMQ somente quando houver uma necessidade assíncrona concreta, como
  notificações, relatórios pesados ou importações. Não serão dependências do primeiro
  fluxo síncrono de vendas.

## DT-004 — Multiempresa

**Status:** aceita

O modelo inicial será multi-tenant por coluna: toda entidade pertencente ao negócio
terá `companyId`. A empresa ativa será obtida da identidade autenticada e nunca será
aceita cegamente do corpo ou dos parâmetros da requisição.

Regras obrigatórias:

- consultas sempre filtradas pela empresa ativa;
- chaves únicas compostas por `companyId` quando a unicidade for por empresa;
- relacionamentos devem impedir referências entre empresas;
- testes automatizados devem tentar acessar dados de outra empresa;
- logs de auditoria devem guardar empresa, usuário, ação e data.

Row Level Security do PostgreSQL poderá ser adicionada como segunda barreira após a
validação da primeira versão da arquitetura.

## DT-005 — Autenticação e autorização

**Status:** aceita com provedor a definir

A autenticação usará sessões seguras ou tokens de curta duração com renovação. O
provedor ou implementação final será escolhido no bootstrap.

A autorização usará RBAC com permissões granulares. Funções iniciais agrupam
permissões, mas a API verifica ações como:

- `sales:read`, `sales:create`, `sales:discount`, `sales:cancel`;
- `stock:read`, `stock:adjust`, `stock:receive`;
- `finance:read`, `finance:create`, `finance:update`;
- `users:read`, `users:update`, `users:invite`;
- `reports:read`.

As funções iniciais serão Administrador, Gerente, Vendedor e Estoquista. Não será
usado `admin: true` como único mecanismo de autorização.

## DT-006 — Dinheiro, datas e documentos

**Status:** aceita

- Valores monetários serão armazenados com `Decimal` no banco.
- Cálculos financeiros terão arredondamento explícito e serão feitos no servidor.
- Instantes serão persistidos em UTC e exibidos no fuso da empresa.
- CPF, CNPJ, telefone e CEP serão normalizados para armazenamento e formatados na UI.
- CPF/CNPJ não serão tratados como identificadores globais obrigatoriamente únicos,
  pois a regra de duplicidade deve respeitar a empresa e clientes sem documento.

## DT-007 — Estoque auditável

**Status:** aceita

Nenhum caso de uso poderá apenas sobrescrever o saldo. Toda alteração criará uma
movimentação imutável contendo produto, quantidade, tipo, responsável, data, motivo
e origem relacionada.

O saldo poderá ser mantido em uma projeção para leitura rápida, desde que seja
atualizado na mesma transação e possa ser conciliado com as movimentações.
Cancelamentos geram movimentações de estorno; registros históricos não são apagados.

No MVP, saldo negativo é sempre bloqueado. Operações agregam a necessidade por
produto e atualizam saldos em ordem estável por meio de operação condicional. Se
qualquer produto não possuir saldo-base suficiente, toda a transação falha.

## DT-008 — Venda transacional

**Status:** aceita

A conclusão da venda será um único caso de uso transacional. Dentro da mesma
transação PostgreSQL, a API deve:

1. validar empresa, usuário, permissão, produtos e estoque;
2. calcular preços, descontos, acréscimos e totais no servidor;
3. criar venda, itens e pagamentos;
4. baixar o saldo e registrar movimentações de estoque;
5. criar contas a receber e movimentos de caixa aplicáveis;
6. registrar auditoria e dados necessários ao comprovante.

Processos externos, como envio de mensagens, serão disparados após o commit e devem
ser idempotentes.

O carrinho será persistido como `DRAFT`, sem reservar estoque ou congelar preço. A
finalização recalculará os valores e exigirá `Idempotency-Key`, único por empresa,
associado ao hash da requisição. Repetição com o mesmo conteúdo retornará a venda já
criada; reutilização com conteúdo diferente retornará conflito. O número da venda
será produzido por contador atômico por empresa.

Pagamento misto será representado por múltiplos pagamentos com métodos reais, nunca
por um método `MIXED`. Dinheiro poderá registrar valor entregue e troco; somente o
valor aplicado compõe a receita. PIX e cartão terão confirmação manual no MVP.

Venda de serviço não exige estoque. Venda de produto físico exige o módulo
`INVENTORY` ativo. Fiado exige cliente, módulos `CUSTOMERS` e `FINANCE`, limite de
crédito disponível e parcelas válidas.

## DT-009 — Produtos, serviços e apresentações

**Status:** aceita

Produtos controlam estoque; serviços não. Para produtos com apresentações, haverá
uma unidade-base e fatores inteiros de conversão. Exemplo: unidade = 1, pack com 6 =
6 e caixa com 12 = 12. A venda baixa a quantidade equivalente na unidade-base.

Preço, código de barras e disponibilidade podem variar por apresentação. O uso de
fatores fracionários só será incluído quando existir um caso real que o exija.

Produto e apresentação compartilharão um registro central de códigos de barras com
unicidade por empresa. O item vendido preservará descrição, apresentação, fator,
quantidade-base, preço, desconto e custo usados na operação.

## DT-010 — Exclusão, cancelamento e auditoria

**Status:** aceita

- Cadastros referenciados serão inativados, não apagados por padrão.
- Vendas e lançamentos financeiros terão cancelamento ou estorno explícito.
- Alterações sensíveis serão registradas em auditoria.
- Endpoints de criação crítica deverão aceitar uma chave de idempotência quando
  houver risco de repetição por falha de rede.
- Cancelamento de venda concluída exigirá permissão e motivo, será idempotente e
  criará estornos de estoque e financeiro na mesma transação.
- Comprovantes operacionais serão identificados como não fiscais e não substituirão
  NFC-e, NF-e ou NFS-e.

## DT-011 — Infraestrutura

**Status:** proposta, validar antes do deploy

- Desenvolvimento local com Docker Compose para PostgreSQL e, quando necessário,
  Redis.
- Web na Vercel.
- API em Railway, Render ou Fly.io.
- PostgreSQL em Neon, Supabase ou Railway.
- Redis no Upstash.
- Arquivos em Cloudflare R2 ou serviço compatível com S3.
- GitHub Actions para lint, testes, build e migrações controladas.

O provedor final será decidido por custo, região, observabilidade, backup e facilidade
de recuperação, não apenas pela camada gratuita.

## DT-012 — Checagem estática da fundação

**Status:** aceita

Na Sprint 01, o comando `lint` permanece como `tsc --noEmit` com TypeScript estrito
para web e API. A adoção de ESLint com flat config será avaliada em uma iteração
futura, quando as regras de estilo e qualidade puderem ser definidas sem ampliar o
escopo da fundação.

## DT-013 — Sessao, recuperacao e e-mail local

**Status:** aceita para desenvolvimento

A API usa `accessToken` curto e `refreshToken` opaco persistido com hash. Logout
revoga o refresh token informado e renovacao faz rotacao do token. Recuperacao de
acesso usa token opaco de uso unico com expiracao curta.

Convites e recuperacao passam por um `EmailService` local que registra o envio em
log. A resposta da API nao retorna tokens sensiveis. Para producao, este servico deve
ser substituido por SMTP ou provedor transacional mantendo o mesmo contrato interno.

## DT-014 — Módulos ativos e presets por empresa

**Status:** proposta para a Sprint 03

Cada empresa terá uma configuração persistida dos módulos ativos. O catálogo de
módulos será definido pela aplicação e cada módulo declarará suas dependências. O
núcleo de empresa, identidade, usuários, permissões e auditoria não poderá ser
desativado.

Presets por segmento serão conjuntos versionados de módulos e configurações iniciais,
aplicados no onboarding. Eles não serão um tipo permanente da empresa: depois da
criação, o administrador poderá personalizar os módulos disponíveis.

A autorização efetiva exigirá as duas condições: módulo ativo para a empresa e
permissão da ação para o usuário. A UI usará a mesma configuração para navegação e
ações, mas a API continuará sendo a autoridade. Desativação será reversível e não
apagará dados do domínio.

## DT-015 — Separação entre operação e registro clínico

**Status:** proposta para o pacote de clínicas

Agenda, recepção e cobrança pertencem à operação administrativa. Prontuário,
evolução, documentos assistenciais e anexos clínicos pertencem a um contexto sensível
separado e não serão armazenados como observações comuns do paciente.

O acesso clínico exigirá empresa ativa, módulo habilitado, permissão, papel
profissional e vínculo aplicável com o atendimento. Perfis administrativos não terão
acesso implícito. Leituras, exportações e alterações relevantes serão auditadas, e
retificações preservarão versões anteriores.

O pacote não prometerá conformidade automática. Regras de conteúdo, retenção,
compartilhamento e emissão de documentos serão validadas por profissão e com os
responsáveis técnicos antes da entrada em produção.

## DT-016 — Conformidade como gate de liberação

**Status:** proposta para segmentos regulados

Funcionalidades de segmentos regulados não serão liberadas com uma declaração
genérica de conformidade. Cada pacote terá matriz de dados e normas, fontes oficiais
datadas, responsável pela revisão, evidências de testes e aceite de profissionais ou
responsáveis técnicos dos pilotos.

O gate pode bloquear a produção mesmo quando o código estiver concluído. Mudanças
regulatórias relevantes geram avaliação de impacto, e a ativação de uma nova profissão
exige revisão específica.

## DT-017 — Venda transacional, idempotência e histórico

**Status:** adotada na Sprint 05

Finalização usa transação PostgreSQL `Serializable`. Baixas físicas são agregadas por
produto, ordenadas e condicionadas ao saldo disponível. Número da venda vem de
contador atômico da empresa. `Idempotency-Key` é única por empresa e vinculada ao
hash do conteúdo; repetição idêntica retorna venda existente, conteúdo diferente
gera conflito.

Rascunho não reserva estoque nem congela preço. Venda concluída, itens, pagamentos e
movimentos não são editados ou apagados. Cancelamento cria movimentos compensatórios.
Pagamento misto usa várias linhas; não existe método persistido `MIXED`. Comprovante
é operacional e declara explicitamente não substituir documento fiscal.

## DT-018 — Liquidações financeiras e caixa auditável

**Status:** adotada na Sprint 06

Pagamentos e recebimentos são registros imutáveis (`FinancialSettlement`) ligados a
uma conta e, quando aplicável, a um movimento de caixa. Liquidações parciais atualizam
o acumulado e preservam o histórico. Operações críticas usam transação PostgreSQL
`Serializable`; um índice parcial garante no máximo um caixa aberto por empresa.

Movimentos de venda e liquidações usam o caixa aberto. A conciliação associa apenas
movimentos ainda órfãos dentro da janela da sessão e pode ser repetida sem duplicação.
O fechamento persiste saldo esperado, saldo contado e diferença.

Anexos usam chave aleatória, armazenamento fora da árvore pública, limite de 5 MB e
lista de MIME permitidos. Metadados ficam no PostgreSQL e o download passa novamente
por autenticação, isolamento da empresa, módulo e permissão. Produção deverá substituir
o armazenamento local por adaptador privado S3/R2, mantendo o contrato de autorização.

## Questões em aberto

- Provedor final de autenticacao, caso JWT proprio deixe de atender o produto.
- Ferramenta definitiva do monorepo.
- Política de numeração fiscal; venda operacional usa contador atômico por empresa.
- Requisitos fiscais; emissão fiscal não faz parte do MVP até definição explícita.
- Política de retenção e anonimização de dados conforme LGPD.
- Provedor transacional de e-mail para convite e recuperacao de senha em producao.
- Provedores finais de hospedagem, arquivos e e-mail.
