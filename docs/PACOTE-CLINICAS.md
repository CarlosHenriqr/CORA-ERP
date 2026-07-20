# Pacote para clínicas pequenas e médias

## Objetivo

Estender o núcleo do Cora Gestão para clínicas sem duplicar empresa, usuários,
permissões, financeiro, arquivos, notificações e relatórios. O pacote deve atender a
operação administrativa e, quando habilitado, o registro clínico protegido.

O pacote será configurável. Uma clínica de psicologia, uma clínica multiprofissional
e um consultório individual podem partir de presets diferentes e ajustar os módulos
depois.

## Presets iniciais

### Consultório individual

- pacientes;
- agenda e disponibilidade;
- atendimentos e lembretes;
- cobrança e recibos;
- registro clínico privado do profissional;
- documentos e relatórios básicos.

### Clínica de psicologia

- pacientes, responsáveis e dependentes;
- agenda de múltiplos psicólogos, salas e modalidades;
- recepção, confirmação, lista de espera e faltas;
- prontuário psicológico e evolução;
- documentos psicológicos com modelos controlados;
- pacotes de sessões, cobrança e inadimplência;
- repasse por profissional;
- permissões separadas para recepção, profissional e responsável técnico.

### Clínica multiprofissional

- todos os recursos administrativos da clínica de psicologia;
- especialidades, procedimentos e equipes;
- prontuário compartilhado com seções e acesso por profissão;
- encaminhamentos e plano de cuidado;
- convênios, autorizações e faturamento por lote como evolução;
- unidades, salas e equipamentos compartilhados.

O preset nunca determina sozinho quais dados clínicos podem ser vistos. Acesso deve
ser decidido por vínculo com o atendimento, papel profissional e permissão explícita.

## Módulos e capacidades

### 1. Pacientes e responsáveis

- cadastro, contatos, endereço, documentos e preferências de comunicação;
- responsável legal, dependentes e contatos de emergência;
- alertas administrativos e restrições de comunicação;
- histórico de consentimentos e avisos de privacidade;
- importação, exportação e tratamento de duplicidades.

### 2. Profissionais, especialidades e recursos

- cadastro profissional e especialidade;
- vínculo com unidades, serviços e horários;
- duração e preço por serviço ou profissional;
- salas, equipamentos e outros recursos reserváveis;
- bloqueios, férias, feriados e substituições.

### 3. Agenda clínica

- visões diária, semanal e por profissional, sala ou unidade;
- disponibilidade recorrente e encaixes;
- agendamentos únicos ou recorrentes;
- presencial, remoto ou domiciliar;
- confirmação, check-in, atendimento, falta, cancelamento e reagendamento;
- regras de antecedência, conflito, tolerância e cancelamento;
- lista de espera e preenchimento de horários vagos;
- lembretes por e-mail e, futuramente, WhatsApp/SMS;
- link de teleatendimento como integração, sem videoconferência própria no MVP.

### 4. Atendimento e prontuário

- episódio de atendimento vinculado ao agendamento e ao profissional;
- registro documental, evolução, demanda, objetivos e encaminhamentos;
- campos e modelos configuráveis por especialidade;
- anexos, termos e documentos emitidos;
- rascunho, assinatura, retificação e histórico imutável de versões;
- acesso do paciente ou representante aos documentos aplicáveis;
- prontuário compartilhado apenas quando o modelo assistencial permitir;
- notas restritas separadas do conteúdo compartilhável, quando houver fundamento
  profissional e normativo.

O prontuário não será tratado como uma observação comum do cadastro do paciente.
Terá autorização, auditoria, retenção, exportação e segurança próprias.

### 5. Documentos e consentimentos

- termos de atendimento e privacidade;
- consentimentos versionados e revogação quando aplicável;
- declarações, atestados, relatórios e encaminhamentos conforme profissão;
- modelos aprovados pela clínica e preenchimento controlado;
- assinatura eletrônica por integração futura;
- registro de emissão, acesso, correção e entrega.

### 6. Financeiro da clínica

- preço particular, pacote de sessões e descontos autorizados;
- contas a receber por atendimento ou pacote;
- pagamentos parciais, recorrentes e inadimplência;
- recibos e conciliação com caixa;
- repasses, comissões e demonstrativo por profissional;
- cancelamento e estorno conciliados com agenda e atendimento;
- convênios, guias, autorizações e padrões de troca como módulo posterior;
- emissão fiscal somente após definição dos requisitos aplicáveis.

### 7. Comunicação e relacionamento

- confirmação e lembrete de consulta;
- instruções pré-atendimento;
- comunicação segmentada sem revelar informação clínica desnecessária;
- registro de preferências e opt-out por canal;
- pesquisas de satisfação sem conteúdo clínico no primeiro corte;
- portal do paciente como evolução.

### 8. Gestão e relatórios

- ocupação da agenda e horários ociosos;
- confirmações, faltas e cancelamentos;
- atendimentos por profissional, especialidade e unidade;
- faturamento, recebimentos, inadimplência e repasses;
- retorno e recorrência de pacientes;
- relatórios clínicos agregados somente quando necessários e com acesso restrito;
- anonimização ou pseudonimização para análises sempre que possível.

## Segurança e privacidade obrigatórias

- dados clínicos separados logicamente dos dados administrativos;
- menor privilégio: recepção não acessa automaticamente prontuário ou evolução;
- autorização considera empresa, módulo ativo, permissão, profissional e vínculo com
  o atendimento;
- auditoria de criação, alteração, exportação e leitura de informação clínica;
- autenticação multifator para acesso clínico antes da produção;
- criptografia em trânsito e proteção de campos/arquivos sensíveis;
- links e arquivos com acesso temporário e revogável;
- política de retenção, exportação, correção e descarte validada por categoria
  profissional;
- backup cifrado e restauração ensaiada;
- plano de resposta e comunicação de incidentes;
- nenhuma informação clínica sensível em logs, notificações ou URLs.

## Dependências no Cora Gestão

```text
Núcleo obrigatório
  ├── Empresa, usuários, permissões e auditoria
  ├── Pacientes e responsáveis
  ├── Profissionais, serviços, unidades e recursos
  └── Agenda clínica
       ├── Atendimento e prontuário (opcional sensível)
       ├── Comunicação e lembretes
       └── Financeiro, repasses e convênios
            └── Dashboard e relatórios
```

## Entrega incremental sugerida

### Clínica administrativa

Pacientes, profissionais, agenda, salas, confirmação, faltas, cobrança particular,
recibos, repasses simples e relatórios operacionais.

### Clínica assistencial

Prontuário, evolução, documentos, consentimentos, acesso contextual, auditoria de
leitura, exportação e regras específicas por profissão.

### Clínica conectada

Portal do paciente, assinatura eletrônica, teleatendimento, WhatsApp/SMS, convênios,
faturamento por lote e integrações externas.

## Critérios de aceite do primeiro pacote

- clínica configura profissionais, serviços, salas e horários;
- recepção agenda, confirma, faz check-in, cancela e reagenda;
- conflitos de profissional, sala e equipamento são impedidos;
- atendimento e cobrança permanecem conciliados com o status da agenda;
- profissional acessa apenas pacientes e registros permitidos pelo vínculo e papel;
- recepção opera agenda e financeiro sem ler conteúdo clínico;
- todo acesso ou alteração clínica sensível gera auditoria;
- dados permanecem isolados entre empresas;
- clínica pode começar sem prontuário eletrônico e ativá-lo posteriormente;
- desativar o pacote preserva agenda, financeiro e registros clínicos existentes.

## Fora do primeiro corte

- diagnóstico ou recomendação clínica automatizada;
- prescrição eletrônica própria;
- armazenamento de exames de imagem em formato especializado;
- faturamento completo de todos os convênios;
- videoconferência própria;
- garantia automática de conformidade para qualquer profissão ou especialidade.

Antes da implementação assistencial, os requisitos devem ser validados com
profissionais e responsáveis técnicos dos segmentos piloto.

O gate completo está em
[Conformidade brasileira para clínicas](CONFORMIDADE-CLINICAS-BR.md).

## Referências iniciais

- [Glossário da ANPD](https://www.gov.br/anpd/pt-br/documentos-e-publicacoes/glossario-anpd), que classifica dados de saúde como dados pessoais sensíveis.
- [Registro documental — CRP 12](https://transparencia.cfp.org.br/crp12/pergunta-frequente/registro-documental/), com orientação baseada na Resolução CFP nº 001/2009.
- [Resolução CFP nº 001/2009](https://transparencia.cfp.org.br/wp-content/uploads/sites/15/2016/12/resolucao2009-01.pdf), sobre registro documental na prestação de serviços psicológicos.
