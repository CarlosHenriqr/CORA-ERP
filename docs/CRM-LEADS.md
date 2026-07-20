# CRM e leads

## Objetivo

Registrar oportunidades antes de virarem clientes. O módulo CRM será opcional por
empresa e dependerá do módulo Clientes. Conversão cria ou vincula cliente sem perder
histórico comercial.

## Informações do lead

- nome e nome da empresa;
- telefone, e-mail e documento opcional;
- origem: indicação, site, redes sociais, campanha, evento ou cadastro manual;
- campanha e canal de entrada;
- produto, serviço ou pacote de interesse;
- etapa do funil;
- responsável comercial;
- prioridade e temperatura;
- valor estimado e probabilidade opcional;
- próximo contato e tarefas pendentes;
- observações comerciais;
- consentimento e preferência de contato quando aplicável;
- motivo de perda;
- cliente gerado e data de conversão.

## Etapas iniciais

```text
Novo
  └── Contatado
       └── Qualificado
            └── Proposta
                 ├── Convertido
                 └── Perdido
```

Etapas personalizadas ficam para evolução. Primeiro corte usa fluxo fixo, com
reabertura auditada quando necessária.

## Histórico

Cada interação gera atividade própria:

- ligação;
- mensagem;
- e-mail;
- reunião;
- demonstração;
- proposta;
- anotação;
- tarefa e retorno agendado;
- mudança de etapa;
- conversão ou perda.

Histórico não será sobrescrito por uma observação única. Deve registrar autor, data,
tipo, conteúdo administrativo e resultado.

## Conversão

- localizar possível cliente existente por dados normalizados;
- pedir confirmação antes de criar duplicidade;
- criar ou vincular cliente na mesma empresa;
- preservar origem, responsável e histórico do lead;
- marcar lead como convertido uma única vez;
- registrar auditoria;
- permitir iniciar orçamento, venda ou agendamento conforme módulos ativos.

## Visões e indicadores

- funil por etapa;
- leads por origem, campanha e responsável;
- tarefas e contatos vencidos;
- taxa e tempo de conversão;
- valor estimado do funil;
- motivos de perda;
- conversões por período;
- retorno de campanhas quando houver custo informado.

## Permissões iniciais

- `leads:read`;
- `leads:create`;
- `leads:update`;
- `leads:assign`;
- `leads:convert`;
- `leads:export`.

Exportação deve ser separada das permissões comuns por ampliar risco de vazamento.

## Regras obrigatórias

- todo dado pertence à empresa ativa;
- usuário só vê leads permitidos pelo papel e pela política da empresa;
- módulo CRM desativado bloqueia UI e API;
- contatos e documentos são normalizados;
- conversão não apaga lead;
- perda exige motivo;
- tarefas vencidas ficam visíveis no painel;
- conteúdo clínico nunca entra em observação de lead;
- comunicação respeita preferência de canal e regras de privacidade aplicáveis.

## Uso em clínicas

Clínicas podem usar leads para pedidos de informação, origem de indicação e interesse
em serviços. Lead ainda não é paciente e não deve possuir prontuário, diagnóstico,
evolução ou dado assistencial. Após conversão, cadastro de paciente segue fluxo e
permissões próprios do pacote clínico.

## Critérios de aceite

- lead pode ser criado, consultado, editado, atribuído e inativado;
- filtros cobrem etapa, origem, responsável, período e próximo contato;
- histórico preserva interações e mudanças de etapa;
- tarefa vencida aparece para o responsável;
- lead perdido exige motivo;
- conversão cria ou vincula cliente sem duplicar histórico;
- conversão entre empresas é impossível;
- usuário sem permissão ou empresa sem CRM recebe bloqueio da API;
- relatórios respeitam empresa e permissões.
