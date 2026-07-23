import { ModuleCode } from "@cora/shared";

export type ModuleDefinition = {
  code: ModuleCode;
  name: string;
  description: string;
  mandatory: boolean;
  dependencies: ModuleCode[];
  configurable?: boolean;
  options?: Array<{ key: string; label: string; type: "boolean" | "text" | "select"; choices?: string[] }>;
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
    dependencies: ["CUSTOMERS"],
    configurable: true,
    options: [
      { key: "pipelineMode", label: "Modo do funil", type: "select", choices: ["SIMPLE", "COMPLETE"] }
    ]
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
    dependencies: ["CATALOG"],
    configurable: true,
    options: [
      { key: "blockNegativeStock", label: "Bloquear estoque negativo", type: "boolean" },
      { key: "lowStockAlerts", label: "Alertas de estoque baixo", type: "boolean" }
    ]
  },
  {
    code: "SALES",
    name: "Vendas",
    description: "PDV, pedidos, pagamentos e cancelamentos.",
    mandatory: false,
    dependencies: ["CATALOG"],
    configurable: true,
    options: [
      { key: "allowCreditSale", label: "Permitir fiado", type: "boolean" },
      { key: "requireCashRegister", label: "Exigir caixa aberto", type: "boolean" },
      { key: "receiptMode", label: "Tipo de comprovante", type: "select", choices: ["NON_FISCAL"] }
    ]
  },
  {
    code: "FINANCE",
    name: "Financeiro",
    description: "Contas a pagar, receber e caixa.",
    mandatory: false,
    dependencies: ["SALES"],
    configurable: true,
    options: [
      { key: "cashRegisterMode", label: "Uso de caixa", type: "select", choices: ["OPTIONAL", "REQUIRED"] }
    ]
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
    dependencies: ["CUSTOMERS", "CATALOG", "INVENTORY", "SALES", "FINANCE"],
    configurable: true,
    options: [
      { key: "deliveryMode", label: "Entrega", type: "select", choices: ["NONE", "BASIC"] },
      { key: "ageVerification", label: "Verificacao de maioridade", type: "boolean" }
    ]
  },
  {
    code: "CLINIC",
    name: "Pacote para clinicas",
    description: "Configuracoes administrativas para clinicas, sem prontuario no MVP.",
    mandatory: false,
    dependencies: ["CUSTOMERS", "CATALOG", "SALES", "FINANCE"],
    configurable: true,
    options: [
      { key: "scheduling", label: "Agenda", type: "boolean" },
      { key: "professionals", label: "Profissionais", type: "boolean" },
      { key: "insurance", label: "Convenios", type: "boolean" },
      { key: "payoutRules", label: "Repasses por convenio", type: "boolean" },
      { key: "clinicalRecords", label: "Prontuario clinico", type: "boolean" }
    ]
  }
];
