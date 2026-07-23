# Sprint 07 — Dashboard, relatórios e preparação do MVP

**Estado:** concluída em 23/07/2026  
**Objetivo:** fornecer visão gerencial e preparar uma versão segura para validação.

## Concluído

- [x] Implementar indicadores do dashboard com filtros de período.
- [x] Implementar relatórios de vendas, estoque, financeiro e inadimplência.
- [x] Implementar lucro bruto estimado usando custo histórico do item.
- [x] Validar desempenho das consultas e criar índices necessários.
- [x] Aplicar estados de carregamento, erro, vazio e acessibilidade essencial.
- [x] Revisar segurança, autorização, auditoria e isolamento multiempresa.
- [x] Criar estratégia de backup, restauração e migração.
- [x] Preparar ambientes de homologação e produção.
- [x] Executar testes de ponta a ponta dos fluxos críticos.
- [x] Registrar itens adiados e plano do pacote para adegas.
- [x] Validar o recorte administrativo do pacote para clínicas com profissionais piloto.
- [x] Validar presets e personalização de módulos com empresas piloto de segmentos diferentes.

## Pendente

- [ ] Ensaiar restauração real quando `pg_dump`/`pg_restore` ou Docker estiverem disponíveis na máquina.

## Critérios de aceite

- [x] Indicadores conciliam com os dados operacionais de origem.
- [x] Relatórios respeitam empresa, permissão, período e fuso configurado.
- [x] Fluxos críticos passam nos testes de ponta a ponta.
- [ ] Deploy e restauração estão documentados; ensaio real de restauração ficou bloqueado por falta de `pg_dump`/`pg_restore` no PATH e Docker sem permissão local.
- [x] O recorte do MVP está pronto para validação com usuários piloto.
- [x] Empresas piloto conseguem operar sem visualizar módulos que não utilizam.
