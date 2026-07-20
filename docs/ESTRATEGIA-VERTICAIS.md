# Estratégia de expansão por segmentos

## Direção

O Cora Gestão terá um núcleo horizontal reutilizável e pacotes verticais ativados por
empresa. Depois do MVP e da validação do pacote para clínicas, novos segmentos serão
adicionados sem criar produtos isolados ou duplicar vendas, financeiro, usuários e
auditoria.

## Camadas do produto

```text
Plataforma comum
  ├── Empresa, assinatura, usuários, permissões e auditoria
  ├── Cadastros, arquivos, notificações e integrações
  ├── Catálogo, estoque, vendas, financeiro e relatórios
  └── Configuração modular e presets
       ├── Pacote Adegas
       ├── Pacote Clínicas
       └── Próximos pacotes validados pelo mercado
```

Um pacote vertical pode adicionar configurações, telas, fluxos, permissões e entidades
próprias. Ele deve reutilizar o núcleo e declarar dependências, eventos e limites de
dados explicitamente.

## Ordem de expansão

1. concluir e estabilizar o MVP horizontal;
2. validar o pacote administrativo para clínicas;
3. liberar o pacote assistencial somente após o gate de conformidade;
4. medir uso, suporte, retenção e disposição de pagamento dos pilotos;
5. escolher o próximo segmento por evidência, não apenas por quantidade de ideias;
6. executar descoberta e piloto antes de incorporar cada novo pacote ao produto.

## Critérios para escolher um segmento

- problema recorrente e claramente identificado;
- clientes piloto disponíveis para descoberta e homologação;
- alto reaproveitamento do núcleo existente;
- diferencial possível frente às soluções atuais;
- complexidade regulatória e operacional conhecida;
- integrações obrigatórias identificadas;
- custo de suporte e implantação sustentável;
- potencial comercial e retenção compatíveis com o esforço.

## Candidatos futuros

Sem compromisso de ordem, o núcleo pode ser avaliado para:

- salões, barbearias e estética;
- oficinas e centros automotivos;
- pet shops e clínicas veterinárias;
- academias e estúdios;
- escolas livres e cursos;
- restaurantes, lanchonetes e delivery;
- pequenos mercados e varejo especializado;
- escritórios e serviços profissionais.

Cada candidato começa como descoberta. Segmentos regulados recebem matriz de
conformidade própria antes de qualquer implementação assistencial ou técnica.

## Template para um novo pacote

Todo pacote deve definir:

- público, problemas e limites do segmento;
- preset inicial e personalização permitida;
- módulos do núcleo reutilizados;
- entidades e fluxos exclusivos;
- dependências e integrações;
- permissões e dados sensíveis;
- normas e gate de conformidade;
- métricas, critérios de aceite e plano de testes;
- migração, ativação, desativação e preservação dos dados;
- piloto, suporte e estratégia comercial.

## Regra de arquitetura

Nenhum pacote pode enfraquecer isolamento multiempresa, autorização, auditoria ou
consistência transacional do núcleo. Uma regra vertical só entra no núcleo quando for
útil para mais de um segmento e mantiver significado comum.
