# Product Backlog - SaaS Lojas de Veículos

## 5.1 Epics (Épicos)

### EP-001: Instalador e Setup Automático
- Descrição: Gerador de instalador .exe que configura PostgreSQL, backend e Electron shell automaticamente
- Prioridade: Must
- Riscos: Conflito com PostgreSQL já instalado, permissões de sistema

### EP-002: Autenticação e Multi-Tenant
- Descrição: Sistema de login, JWT com tenant isolation, schemas isolados por cliente
- Prioridade: Must
- Riscos: Vazamento de dados entre tenants, dificuldade de schema migration

### EP-003: Módulos de Gestão
- Descrição: Módulos completos de veículos, clientes, vendas, financeiro
- Prioridade: Must
- Riscos: Complexidade de negócio, regra de validação de dados

### EP-004: Personalização de Estilo (Branding)
- Descrição: Painel admin para configurar cores, logo, fonte por cliente; aplicação CSS dinâmica
- Prioridade: Should
- Riscos: CSS quebra layout, limitações de estilização

### EP-005: Dashboard e Relatórios
- Descrição: Dashboard com KPIs, gráficos, filtros, exportação de dados
- Prioridade: Should
- Riscos: Performance com grandes volumes, escolha de biblioteca de gráficos

### EP-006: Interface Web Responsiva
- Descrição: Todas as telas acessíveis em desktop, tablet, mobile; navegadores Chrome/Edge/Firefox
- Prioridade: Must
- Riscos: Compatibilidade entre navegadores, layout em Electron shell

### EP-007: Área do Cliente
- Descrição: Login restrito, histórico, dados do cliente próprio
- Prioridade: Nice-to-have
- Riscos: Escopo crescendo, confundindo com módulo de vendedor

## 5.2 User Stories (User Stories format: "Como [tipo de usuário] quero [funcionalidade] para [benefício]")

### Sprint 1: Fundação e Instalador (Sprint 0 - Setup)

| ID | Histórias de Usuário | Critérios de Aceite | Estimação |
|----|---------------------|---------------------|-----------|
| US-001 | Como administrador quero executar o .exe installer para que o sistema seja instalado automaticamente | Instalador termina em < 5 min; PostgreSQL 16 instalado; Banco de dados criado com schema do tenant; Serviços Windows registrados; Log de instalação gerado | 8 story points |
| US-002 | Como administrador quero rodear o .exe com parâmetros silenciosos para deploy em múltiplas máquinas | `setup.exe /silent TENANT_ID="cliente1"` instala sem UI; Parâmetros TENANT_ID e API_BASE_URL aceitos; Pós-instalação continua automaticamente | 5 story points |
| US-003 | Como sistema quero verificar se há PostgreSQL já instalado e configurar porta personalizada para evitar conflitos | Se Pg já existe, usar porta +1; Se não existe, instalar versão embutida; Configuração escrita no registry para referência futura | 3 story points |

### Sprint 2: Autenticação e Tenant Isolation

| ID | Histórias de Usuário | Critérios de Aceite | Estimação |
|----|---------------------|---------------------|-----------|
| US-004 | Como usuário quero me logar com usuário/senha para acessar o sistema | Tela de login apresentada; Credenciais validadas no schema do tenant; JWT emitido contendo tenant_id; Acesso negado se tenant inválido | 5 story points |
| US-005 | Como sistema quero isolar dados por tenant usando schemas do PostgreSQL | Cada tenant tem schema `tenant_{id}`; Queries do tenant A não retornam dados de tenant B; Migração de schema segura via migration scripts | 8 story points |
| US-006 | Como administrador quero configurar credenciais de login por tenant na primeira instalação | Tela de setup na primeira execução; Solicitar nome da loja, usuário admin, senha; Estas configurações salvas no schema do tenant | 5 story points |

### Sprint 3: Módulos de Gestão Básica

| ID | Histórias de Usuário | Critérios de Aceite | Estimação |
|----|---------------------|---------------------|-----------|
| US-007 | Como vendedor quero cadastrar veículos no estoque para registrar veículos disponíveis | Formulário de cadastro: marca, modelo, ano, cor, preço, status; Validações: ano entre 1900-2030, preço > 0; Veículo aparece no dashboard de estoque | 5 story points |
| US-008 | Como vendedor quero alterar status do veículo (disponível/vendido) para refletir venda | Botão alterar status no card do veículo; Status muda para "Vendido"; Estoque total decrementado; Histórico de alterações registrado | 3 story points |
| US-009 | Como gerente quero cadastrar clientes para registrar informações de compradores | Formulário: nome, CPF/CNPJ, telefone, e-mail, endereço; Validação CPF formatado; Cliente associável a vendas futuras | 5 story points |
| US-010 | Como vendedor registrar uma venda de veículo ao cliente | Tela de venda: selecionar veículo + cliente; Forma de pagamento (à vista/parcela/financiamento); Geração automática de nota fiscal simplificada; Status veículo alterado para "Vendido" | 8 story points |

### Sprint 4: Personalização e Dashboard

| ID | Histórias de Usuário | Critérios de Aceite | Estimação |
|----|---------------------|---------------------|-----------|
| US-011 | Como administrador quero configurar cores e logo da minha loja para personalizar a aparência do sistema | Painel de configurações: cor primária, cor secundária, upload logo, favicon; Preview ao vivo da mudança; Configurações salvas no schema do tenant; Aplicadas ao fazer novo login | 5 story points |
| US-012 | Como gerente quero ver um dashboard com KPIs da loja para tomar decisões | Dashboard exibido ao login; KPIs: total de veículos, total vendido este mês, faturamento, estoque atual; Gráficos: barras (vendas mensais), pizza (status estoque); Filtros: período, vendedor | 5 story points |
| US-013 | Como sistema quero exibir alertas quando estoque ficar baixo para acionar reabastecimento | Regra: se veículos disponíveis < 3, mostrar alerta no dashboard; Cor/ícone de alerta diferente; Aviso persiste até estoque > 5 | 3 story points |

### Sprint 5: Responsividade e Polishing

| ID | Histórias de Usuário | Critérios de Aceite | Estimação |
|----|---------------------|---------------------|-----------|
| US-014 | Como usuário acessar o sistema por navegador em dispositivos móveis para consultar informações | Interface responsiva: quebra de layout em < 768px; Menu lateral collapsível; Botões e campos touch-friendly (mínimo 44px height); Testado em Chrome Mobile, Edge Mobile | 5 story points |
| US-015 | Como usuário quero que o sistema funcione nos navegadores Chrome, Edge e Firefox versão mais recente | Testes de compatibilidade em 3 navegadores; Problemas críticos corrigidos; Fallbacks para features não suportadas | 5 story points |
| US-016 | Como sistema quero verificar atualizações e oferecer nova versão do .exe | Verificação de versão na inicialização; Se nova versão disponível, notificar usuário; Link para download da nova versão; Instalação silenciosa da atualização | 5 story points |

### Sprint 6: Área do Cliente e Fechamento

| ID | Histórias de Usuário | Critérios de Aceite | Estimação |
|----|---------------------|---------------------|-----------|
| US-017 | Como cliente querer acessar área restrita para ver histórico | Tela de login específica para cliente; Cliente vê apenas seus próprios dados (veículos consultados, vendas realizadas); Sem acesso a dados de outros clientes | 5 story points |
| US-018 | Como usuário exportar relatórios para CSV/Excel para análise externa | Botão exportar em dashboard e relatórios; Arquivo CSV gerado com colunas corretas; Formato compatível com Excel/Google Sheets; Dados filtráveis no export | 3 story points |

## 5.3 Sprint Planning - Velocidade e Planejamento

### Velocidade Inicial Estimada: 20 story points por sprint

### Sprint 1 (Setup Fundacional) - 13 points
- US-001: 8 points (Instalador automático)
- US-002: 5 points (Silent installation)

### Sprint 2 (Auth + Tenant) - 18 points
- US-004: 5 points (Login)
- US-005: 8 points (Schema isolation)
- US-006: 5 points (Setup first login)

### Sprint 3 (Gestão Básica) - 21 points
- US-007: 5 points (Cadastro veículos)
- US-008: 3 points (Alterar status)
- US-009: 5 points (Cadastro clientes)
- US-010: 8 points (Registrar venda)

### Sprint 4 (Personalização + Dashboard) - 13 points
- US-011: 5 points (Configurar estilo)
- US-012: 5 points (Dashboard KPIs)
- US-013: 3 points (Alertas estoque baixo)

### Sprint 5 (Responsividade + Atualizações) - 15 points
- US-014: 5 points (Mobile/responsivo)
- US-015: 5 points (Compatibilidade navegadores)
- US-016: 5 points (Atualizações)

### Sprint 6 (Cliente + Fechamento) - 8 points
- US-017: 5 points (Área do cliente)
- US-018: 3 points (Exportar relatórios)

## 5.4 Definição de Pronto (DoD) por História

Cada user story deve estar "Done" quando:
- [ ] Código implementado seguindo padrões do projeto
- [ ] Testes unitários escritos e passando (mínimo 70% coverage)
- [ ] Testes de integração cobrando o fluxo completo
- [ ] Código revisado por outro desenvolvedor (peer review)
- [ ] Documentação atualizada (SRS, ADRs se aplicável)
- [ ] Demonstração no ambiente de staging funcional
- [ ] Logs de operação gerando corretamente
- [ ] Performance dentro dos requisitos não-funcionais (RNF-001, RNF-002)

## 5.5 Riscos de Sprint e Mitigações

| Risco | Sprint Provável | Mitigação |
|-------|-----------------|-----------|
| Conflito PostgreSQL já instalado | Sprint 1 | Script verificar versão existente, oferecer migração; Porta personalizada |
| Isolamento de tenant falho | Sprint 2 | Testes de schema cross-tentant; Queries sempre filtradas por tenant_id no WHERE |
| CSS quebra layout da aplicação | Sprint 4 | Testes de estilização em isolation; CSS namespace (scoped); Validação de cores hex validas |
| Performance com muitos veículos/clients | Sprint 3 e 5 | Indexação adequada no PostgreSQL; Pagination nas listagens; Limit default nas queries |
| Dificuldade de deploy .exe para clientes | Sprint 1 | Testes de instalação em máquinas limpas (VMs); Silent installation validada; Logs de erro detalhados |

## 5.6 Roadmap e Marcos

| Marco | Sprint/Data Estimada | Entregas |
|-------|---------------------|----------|
| M1: Instalador Base Funcional | Sprint 1 | .exe installer que instala BD e app |
| M2: Acesso Autenticado | Sprint 2 | Login funcional, tenant isolation |
| M3: Gestão de Estoque e Vendas | Sprint 3 | CRUD veículos, clientes, vendas |
| M4: Branding e Dashboard | Sprint 4 | Painel estilo, dashboard KPIs |
| M5: Acessibilidade Multiplataforma | Sprint 5 | Responsivo, compatibilidade navegadores |
| M6: Release Final | Sprint 6 | Área do cliente, exportação, polish final |

## 5.7 Pseudo-código / Padrões de Implementação

### Padrão de Conexão por Tenant (No backend):

```typescript
// database.ts - Connection pool com tenant routing
import { Pool } from 'pg';

const createTenantPool = (tenantId: string) => {
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    schema: `tenant_${tenantId}`, // Route para schema do tenant
    // ... other options
  });
};

// Queries always include tenant context
const getVehicles = async (tenantId: string) => {
  const pool = createTenantPool(tenantId);
  const result = await pool.query(
    'SELECT * FROM vehicles WHERE tenant_schema = $1',
    [tenantId] // Explicit tenant filter
  );
  return result.rows;
};
```

### Padrão de Injeção de Estilo (No index.html Electron):

```html
<!-- index.html - Estilo dinâmico injetado pelo main process -->
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Loja Veículos - <%= tenantName %></title>
  <!-- Estilo padrão -->
  <link rel="stylesheet" href="/static/base.css">
  <!-- Estilo do tenant será injetado via JS após login -->
</head>
<body>
  <div id="root"></div>
  <script>
    // Este script será substituído pelo main process após auth
    const TENANT_STYLE = <%= tenantStyleJson %>;
    if (TENANT_STYLE) {
      const styleEl = document.createElement('style');
      styleEl.textContent = `
        :root {
          --primary-color: <%= TENANT_STYLE.primaryColor %>;
          --secondary-color: <%= TENANT_STYLE.secondaryColor %>;
        }
        .logo { background-image: url('<%= TENANT_STYLE.logoUrl %>'); }
      `;
      document.head.appendChild(styleEl);
    }
  </script>
</body>
</html>
```