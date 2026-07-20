# Conformidade brasileira para o pacote de clínicas

## Princípio

O pacote clínico não será divulgado como aderente ou conforme apenas por possuir
controle de acesso. A liberação para produção depende de evidências técnicas,
documentais e operacionais, revisadas para cada profissão atendida.

Este documento orienta o desenvolvimento, mas não substitui parecer jurídico,
responsável técnico nem validação dos conselhos profissionais aplicáveis.

## Camadas regulatórias

### Proteção de dados

- Lei nº 13.709/2018 — LGPD;
- regulamentos e orientações vigentes da ANPD;
- definição documentada dos papéis de controlador, operador e suboperadores;
- hipótese legal e finalidade definidas para cada tratamento;
- atenção reforçada a dados de saúde, biométricos, de crianças e adolescentes;
- processo para direitos dos titulares, incidentes e prestação de contas.

### Regras profissionais

Cada preset assistencial terá uma matriz própria. Psicologia, medicina, odontologia,
fisioterapia, nutrição, fonoaudiologia e outras profissões não serão tratadas como se
possuíssem regras idênticas.

Para psicologia, a referência inicial inclui a Resolução CFP nº 001/2009 sobre
registro documental, além do Código de Ética e das regras vigentes para documentos e
serviços mediados por tecnologia. Antes da implementação, as versões e alterações em
vigor devem ser novamente verificadas.

Para medicina e outras profissões, prontuário, assinatura, documentos, guarda,
teleatendimento e responsabilidade técnica só entram após levantamento específico do
respectivo conselho e das normas aplicáveis ao tipo de serviço.

### Operação da clínica

Também devem ser levantadas, conforme o produto oferecido:

- obrigações fiscais e emissão de documentos;
- vigilância sanitária e regras locais;
- contratos, convênios e padrões de troca de informações;
- assinatura eletrônica e validade dos documentos emitidos;
- regras para crianças, adolescentes, responsáveis e representantes;
- requisitos de acessibilidade e atendimento remoto.

## Matriz de conformidade por funcionalidade

Cada funcionalidade sensível deve registrar:

| Campo | Evidência esperada |
| --- | --- |
| Dados tratados | inventário de campos, arquivos, metadados e logs |
| Finalidade | motivo específico e uso permitido |
| Hipótese legal | análise registrada pela clínica/controlador |
| Titulares | paciente, responsável, profissional ou terceiro |
| Acesso | papéis, vínculos e exceções autorizadas |
| Compartilhamento | destinatários, integrações e suboperadores |
| Retenção | prazo, fundamento e evento de descarte |
| Direitos | acesso, correção, exportação e demais fluxos aplicáveis |
| Segurança | criptografia, auditoria, backup e resposta a incidentes |
| Norma profissional | conselho, resolução e validação do responsável técnico |
| Testes | casos automatizados e evidência de homologação |

## Requisitos técnicos mínimos

- isolamento multiempresa testado com banco real;
- menor privilégio e separação entre recepção e equipe assistencial;
- autenticação multifator para usuários com acesso clínico;
- sessão curta, renovação segura e revogação administrativa;
- auditoria de leitura, criação, alteração, exportação e impressão clínica;
- trilha imutável para assinatura, retificação e versionamento;
- criptografia em trânsito, arquivos privados e proteção de segredos;
- nenhuma informação clínica em URL, telemetria, e-mail ou log comum;
- backups cifrados, restauração ensaiada e acesso restrito;
- exportação segura e rastreável para atendimento aos direitos aplicáveis;
- descarte controlado sem exclusão indevida de registros sujeitos à guarda;
- fornecedores avaliados e contratos compatíveis com seu papel no tratamento.

## Resposta a incidentes

O produto deve oferecer suporte para:

- detectar, classificar, conter e investigar incidentes;
- identificar titulares, dados, empresas e suboperadores afetados;
- preservar evidências e linha do tempo;
- registrar decisões de comunicação;
- gerar informações necessárias para a clínica cumprir suas obrigações;
- manter o histórico dos incidentes pelo período regulatório aplicável.

A responsabilidade de comunicar cabe ao agente definido pela LGPD, mas o Cora deve
fornecer informação e ferramentas para que o cliente cumpra essa obrigação.

## Gate de liberação do pacote assistencial

O pacote assistencial só pode entrar em produção quando:

- [ ] matriz de dados, finalidades e acessos estiver aprovada;
- [ ] normas da profissão e do tipo de clínica estiverem mapeadas e datadas;
- [ ] responsável técnico do piloto tiver validado os fluxos;
- [ ] contratos e responsabilidades entre Cora e clínica estiverem definidos;
- [ ] aviso de privacidade e fluxos de titulares estiverem disponíveis;
- [ ] MFA, auditoria clínica e proteção de arquivos estiverem ativos;
- [ ] testes de isolamento, autorização e vazamento em logs tiverem passado;
- [ ] backup e restauração tiverem sido ensaiados;
- [ ] plano de incidentes tiver responsáveis, contatos e simulação registrada;
- [ ] retenção, exportação, retificação e descarte tiverem sido testados;
- [ ] pendências jurídicas ou profissionais impeditivas estiverem encerradas.

## Atualização contínua

A matriz regulatória terá data de revisão, fonte oficial, responsável e impacto no
produto. Mudanças relevantes abrem tarefa de avaliação e podem bloquear uma versão.
Uma revisão completa será obrigatória antes de ativar nova profissão ou novo tipo de
documento clínico.

## Referências oficiais iniciais

- [Lei nº 13.709/2018 — LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
- [Glossário da ANPD](https://www.gov.br/anpd/pt-br/documentos-e-publicacoes/glossario-anpd)
- [Regulamento de Comunicação de Incidente — ANPD](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-aprova-o-regulamento-de-comunicacao-de-incidente-de-seguranca)
- [Resolução CFP nº 001/2009](https://transparencia.cfp.org.br/wp-content/uploads/sites/15/2016/12/resolucao2009-01.pdf)
- [Orientação sobre registro documental — CRP 12](https://transparencia.cfp.org.br/crp12/pergunta-frequente/registro-documental/)
