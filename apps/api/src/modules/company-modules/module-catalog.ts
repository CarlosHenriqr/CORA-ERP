import { ModuleCode } from "@cora/shared";

export type ModuleDefinition = {
  code: ModuleCode;
  name: string;
  description: string;
  mandatory: boolean;
  dependencies: ModuleCode[];
};

export const moduleCatalog: ModuleDefinition[] = [
  {
    code: "CORE",
    name: "Empresa e equipe",
    description: "Empresa, usuarios, permissoes e auditoria.",
    mandatory: true,
    dependencies: []
  },
  {
    code: "CUSTOMERS",
    name: "Clientes",
    description: "Cadastro e relacionamento com clientes.",
    mandatory: false,
    dependencies: []
  },
  {
    code: "CRM",
    name: "CRM e leads",
    description: "Funil, atividades, tarefas e conversao de oportunidades.",
    mandatory: false,
    dependencies: ["CUSTOMERS"]
  },
  {
    code: "SUPPLIERS",
    name: "Fornecedores",
    description: "Cadastro e relacionamento com fornecedores.",
    mandatory: false,
    dependencies: []
  },
  {
    code: "CATALOG",
    name: "Catalogo",
    description: "Produtos, servicos, categorias e precos.",
    mandatory: false,
    dependencies: []
  },
  {
    code: "INVENTORY",
    name: "Estoque",
    description: "Saldos e movimentacoes de estoque.",
    mandatory: false,
    dependencies: ["CATALOG"]
  },
  {
    code: "SALES",
    name: "Vendas",
    description: "PDV, pedidos, pagamentos e cancelamentos.",
    mandatory: false,
    dependencies: ["CATALOG"]
  },
  {
    code: "FINANCE",
    name: "Financeiro",
    description: "Contas a pagar, receber e caixa.",
    mandatory: false,
    dependencies: ["SALES"]
  },
  {
    code: "REPORTS",
    name: "Relatorios",
    description: "Indicadores e relatorios gerenciais.",
    mandatory: false,
    dependencies: ["SALES"]
  },
  {
    code: "ADEGA",
    name: "Pacote para adegas",
    description: "Capacidades especializadas para adegas.",
    mandatory: false,
    dependencies: ["CUSTOMERS", "CATALOG", "INVENTORY", "SALES", "FINANCE"]
  }
];
