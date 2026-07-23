# Sprints e progresso

Cada sprint possui um arquivo próprio e deve ser atualizado durante o trabalho. Uma
tarefa só entra em **Concluído** quando estiver implementada e verificada. Trabalho
parcial permanece em **Pendente**, com observação quando necessário.

## Convenção de atualização

- Registrar a data real de início e término.
- Marcar os critérios de aceite individualmente.
- Incluir decisões relevantes em `docs/DECISOES_TECNICAS.md`.
- Incluir testes, documentação e migrações no mesmo item da funcionalidade.
- Não contar planejamento como funcionalidade entregue.

## Roadmap inicial

| Sprint             | Tema                                                    | Estado       |
| ------------------ | ------------------------------------------------------- | ------------ |
| [00](SPRINT-00.md) | Descoberta e decisões técnicas                          | Concluída    |
| [01](SPRINT-01.md) | Fundação do monorepo e ambiente local                   | Concluída    |
| [02](SPRINT-02.md) | Empresa, autenticação e permissões                      | Concluída    |
| [03](SPRINT-03.md) | Configuração modular, clientes, fornecedores e catálogo | Concluída    |
| [04](SPRINT-04.md) | Estoque auditável                                       | Concluída    |
| [05](SPRINT-05.md) | PDV e venda transacional                                | Concluída    |
| [06](SPRINT-06.md) | Financeiro e caixa                                      | Concluída    |
| [07](SPRINT-07.md) | Dashboard, relatórios e preparação do MVP               | Concluída    |
| [08](SPRINT-08.md) | Configuração modular avançada                           | Concluída    |

As sprints representam incrementos, não estimativas fechadas de duração. O escopo
deve ser reavaliado ao final de cada uma.

## Evolução pós-MVP

Depois de validar os primeiros clientes, ampliar os presets por segmento com base em
uso real. Possíveis presets incluem adega, varejo, serviços profissionais e clínica.

Clínicas terão uma trilha vertical própria, começando por pacientes, profissionais,
agenda, recursos, cobrança e repasses. Prontuário e demais dados assistenciais entram
em uma etapa separada, com autorização e auditoria reforçadas. Ver
[Pacote para clínicas](../PACOTE-CLINICAS.md).

A liberação assistencial segue o
[gate de conformidade brasileira](../CONFORMIDADE-CLINICAS-BR.md). Depois do MVP e
dos pilotos de clínicas, novos segmentos seguem a
[estratégia de expansão por verticais](../ESTRATEGIA-VERTICAIS.md).
