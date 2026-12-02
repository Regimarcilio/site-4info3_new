# Software Requirements Specification (SRS) - SaaS Lojas de Veículos

## 1. Introdução

### 1.1 Propósito
Este documento especifica os requisitos do sistema SaaS para gestão de lojas de veículos, com execução em executável Windows (.exe), interface acessível por navegador local, instalação automática de banco de dados e personalização de estilo por cliente.

### 1.2 Escopo
Sistema tipo SaaS para gestão completa de lojas de veículos (revendas, concessionárias, oficinas), com deploy em Windows .exe que incorpora o Electron shell, backend Node.js/TypeScript, PostgreSQL embutido e interface web acessível em http://localhost:port ou navegador padrão.

### 1.3 Definições e Siglas
- **SaaS**: Software as a Service
- **Multi-tenant**: Arquitetura que isola dados por cliente em um mesmo sistema
- **Electron**: Framework para aplicações desktop com tecnologias web
- **PostgreSQL**: Sistema gerenciador de banco de dados relacional embutido
- **Inno Setup**: Gerador de instaladores para Windows
- **WiX**: Toolset para creation de pacotes MSI

### 1.4 Referências
- Material de apoio: https://integrador-cedup.glide.page/dl/a400f7
- Benchmarks referenciados: NodePilot Desktop, Dispatch Altive Labs, Brand Enforcer, NodePilot

---

## 2. Descrição Geral

### 2.1 Perspectiva
O sistema consiste em um único executável Windows (.exe) que ao ser executado:
1. Instala e inicializa PostgreSQL LocalDB/embedded automaticamente
2. Inicia o backend Node.js/TypeScript API
3. Inicia o shell Electron (interface de navegador embutido)
4. Apresenta a tela de login/acesso ao cliente

### 2.2 Usuários
- **Administrador do Sistema**: Instala o .exe, configura tenants, visualiza relatórios
- **Gerente da Loja**: Acesso completo ao módulos de estoque, vendas, financeiro
- **Vendedor**: Acesso a veículos, clientes, processos de venda
- **Cliente Final (opcional)**: Acesso restrito ao seu histórico/veículos de interesse

### 2.3 Restrições
- Plataforma: Windows 10/11 (64-bit)
- Arquitetura: Multi-tenant with isolated PostgreSQL data per tenant
- Deploy: Instalador .exe único que cuida de tudo (BD + app)
- Personalização: CSS/branding por cliente sem recompilar código
- Interface: Responsiva (desktop-first), acessível (WCAG 2.1 AA nível AA)

### 2.4 Premissas
- Usuário tem permissão de instalação de software no Windows
- Conexão internet necessária apenas para primeira ativação e atualizações
- Certificado Authenticode necessário para distribuição

---

## 3. Requisitos Funcionais (RF)

### 3.1 Gestão de Instalação e Setup

| ID | Título | Descrição | Ator | Prioridade | Critério de Aceite |
|----|--------|-----------|------|------------|-------------------|
| RF-001 | Instalador automático .exe | Gerador de instalador único que configura BD, backend e Electron shell | Admin | MoSCoW: Must | Instalação completa em < 5 min, BD criada automaticamente, sem intervenção do usuário |
| RF-002 | Silent installation | Instalação silenciosa com parâmetros (TENANT_ID, API_BASE_URL) | Admin | Must | `myapp.exe /silent TENANT_ID="cliente1"` funciona sem UI |
| RF-003 | Criação automática de BD | Inicialização do PostgreSQL e criação do banco de dados por tenant | Sistema | Must | Primeira execução cria BD com schema isolation por cliente |
| RF-004 | Registro de serviço Windows | Registrar serviços PostgreSQL e app como serviços Windows | Sistema | Should | Serviços iniciam automaticamente ao boot/ligação |

### 3.2 Autenticação e Multi-Tenant

| ID | Título | Descrição | Ator | Prioridade | Critério de Aceite |
|----|--------|-----------|------|------------|-------------------|
| RF-005 | Login por tenant | Usuário login com credenciais associadas ao seu cliente/tenant | Usuário | Must | Acesso negado se tentar acessar BD de outro tenant |
| RF-006 | Isolamento de dados | Cada cliente tem schema/BD isolado, dados não vazam entre clientes | Sistema | Must | Query que busca dados de cliente A não retorna dados de cliente B |
| RF-007 | Personalização de estilo | CSS/theme por cliente aplicado na página de login e dashboard | Admin | Must | Cliente A vê cores/Logo X, cliente B vê cores/Logo Y sem mudança de código |

### 3.3 Módulos do Sistema

| ID | Título | Descrição | Ator | Prioridade | Critério de Aceite |
|----|--------|-----------|------|------------|-------------------|
| RF-008 | Cadastro de Veículos | CRUD completo de veículos (marca, modelo, ano, preço, status) | Vendedor | Must | Inserir veículo, editar, alterar status, excluir (soft delete) |
| RF-009 | Módulo de Clientes | Cadastro e histórico de clientes | Gerente | Must | Buscar cliente, histórico de compras, contato |
| RF-010 | Módulo de Vendas | Processo de venda do veículo ao cliente | Vendedor | Must | Registrar venda, forma de pagamento, notas fiscais |
| RF-011 | Módulo Financeiro | Contas a receber/pagar, relatórios financeiros | Contador | Must | Registrar recebimentos, gerar relatórios mensais |
| RF-012 | Dashboard | Visão geral com KPIs (veículos vendidos, faturamento, estoque) | Gerente | Must | Gráficos em tempo real, filtros por período |
| RF-013 | Área do Cliente | Login restrito, histórico do cliente, seus veículos | Cliente | Should | Cliente vê apenas seus dados, pode atualizar cadastro |
| RF-014 | Configurações de Estilo | Painel admin para configurar cores, logo, fonte por cliente | Admin | Should | Exportar/importar configuração de estilo, preview ao vivo |

### 3.4 Integrações e Interface

| ID | Título | Descrição | Ator | Prioridade | Critério de Aceite |
|----|--------|-----------|------|------------|-------------------|
| RF-015 | Interface Web Responsiva | Todas as telas acessíveis por navegador padrão (Chrome, Edge, Firefox) | Usuário | Must | Funciona em 1920x1080, 1366x768, mobile |
| RF-016 | API RESTful | Backend expõe API para todas as operações da frontend | Sistema | Must | Documentação OpenAPI/Swagger disponível |
| RF-017 | Loop de atualização | Verificação de atualizações automáticas do .exe | Sistema | Nice | Notifica novo versão, download e instalação silenciosa |

### 3.5 Regras de Negócio (RN)

| ID | Título | Descrição |
|----|--------|-----------|
| RN-001 | Veículo só pode ser vendido se status = "Disponível" | Impede venda de veículo já vendido/reservado |
| RN-002 | Cada venda deve estar associada a um cliente cadastrado | FK constraint: venda -> cliente |
| RN-003 | Estoque mínimo de alerta: quando veículos < 3, sistema alerta | Visual alerta no dashboard |
| RN-004 | Formas de pagamento: à vista, parcela, financiamento | Enum no módulo financeiro |
| RN-005 | Histórico de mantém por 5 anos mínimos registros financeiros | Retention policy |
| RN-006 | Senha de usuário deve ter mínimo 8 caracteres, contendo letra, número e símbolo | Validação de senha |
| RN-007 | Cada cliente/tenant tem no máximo 5 usuários ativos por plano | Limite por plano |

### 3.6 Matriz de Rastreabilidade

| RF | RN | Testes |
|----|----|--------|
| RF-001 | RN-003, RN-004 | Teste de instalação silenciosa, verificação de BD |
| RF-005 | RN-001, RN-002 | Teste de isolamento de tenant, login por tenant |
| RF-007 | RN-006 | Teste de validação de CSS/branding por cliente |
| RF-015 | -- | Teste de responsividade, compatibilidade navegadores |

### 3.7 Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Conflito de versão do PostgreSQL já instalado | Média | Alta | Verificar versão existente, usar porta personalizada, migrar dados se necessário |
| Falha em instalação silenciosa | Alta | Alta | Logs detalhados, modo de recuperação manual, rollback automático |
| Isolamento de dados falho entre tenants | Baixa | Crítico | Testes de segurança rigorosos, schema-level isolation no PostgreSQL |
| Personalização de estilo quebra layout | Média | Média | Testes de CSS extensivos, validação de componentes críticos |

### 3.8 Glossário

- **TENANT/CLIENTE**: Instância isolada do sistema por loja de veículos
- **SCHEMA**: Schema do PostgreSQL isolado por tenant
- **ELECTRON**: Framework que executa Chromium + Node.js em um .exe
- **INNO SETUP**: Tool que cria o instalador .exe final
- **WIX**: Tool que cria o pacote MSI para enterprise distribution

---

## 4. Requisitos Não-Funcionais (RNF)

| ID | Título | Descrição | Aceite |
|----|--------|-----------|--------|
| RNF-001 | Performance | Tempo de resposta da API < 200ms (p95) sob carga nominal | Must |
| RNF-002 | Segurança | Dados em trânsito HTTPS, senhas hash bcrypt, proteção XSS/CSRF | Must |
| RNF-003 | Usabilidade | Tempo de instalação < 5 min, interface intuitiva, ajuda contextual | Must |
| RNF-004 | Disponibilidade | Sistema disponível 99.5% do tempo (instalação local, não depende de cloud) | Must |
| RNF-005 | Compatibilidade | Windows 10 e 11 (64-bit), navegadores: Chrome último, Edge último, Firefox último | Must |
| RNF-006 | Manutenibilidade | Código fonte Documentado, padrões de código definidos, CI/CD configurado | Should |
| RNF-007 | Custo | Licenças gratuitas/opensource preferenciais (Node.js, PostgreSQL, Electron) | Nice-to-have |

---

## 5. Requisitos de Interface e Integrações

### 5.1 Interface de Usuário
- Tela de login com campos: usuário, senha, opção "Lembrar-me"
- Dashboard principal com widgets configuráveis
- Navegação lateral com módulos: Estoque, Clientes, Vendas, Financeiro, Configurações
- Área do cliente simplificada

### 5.2 Integrações
- **Banco de Dados**: PostgreSQL 16 embutido (localhost:5432 ou porta personalizada)
- **Serviços Windows**: PostgreSQL service, aplicativo service
- **Instalador**: Inno Setup gerador do .exe final
- **Build Tools**: Node.js 22+, npm, electron-builder, WiX Toolset, Inno Setup

### 5.3 Configuração por Cliente
- Campos de estilo: primary color, secondary color, logo, favicon, fonte
- Estas configurações são salvas no banco de dados tenant e aplicadas via CSS dynamic injection na primeira carga da aplicação

---

## 6. Regras de Negócio Detalhadas (expansão de RN-*

### 6.1 Gestão de Veículos
- **RN-001**: Veículo com status "Disponível" pode ser incluído em venda
- **RN-002**: Quando veículo vendido, status muda automaticamente para "Vendido" e estoque decrementa
- **RN-003**: Veículos com mesmos atributos (mesma marca/ modelo/ano) podem coexistir se tiverem preços ou versões diferentes

### 6.2 Processo de Venda
- **RN-004**: Venda só pode ser finalizada se pagamento estiver registrado
- **RN-005**: Nota fiscal é gerada automaticamente com dados da venda e cliente
- **RN-006**: Formas de pagamento registradas e reconcile mensalmente

### 6.3 Financeiro
- **RN-007**: Contas a receber abertas por mais de 30 dias geram alerta de cobrança
- **RN-008**: Relatórios financeiros exportam para CSV/Excel
- **RN-009**: Caixa inicial deve ser informado na primeira configuração do tenant

### 6.4 Segurança e Acesso
- **RN-010**: Sessão expira após 30 minutos de inatividade
- **RN-011**: Tentativas de login falhas bloqueiam conta por 15 min após 3 falhas consecutivas
- **RN-012**: Cada usuário tem permissão de módulos baseada em seu perfil (Admin, Vendedor, Viewer)

---

## 7. Matriz de Rastreabilidade RF x RN x Testes

| RF | RN | Tipo de Teste | Ferramenta |
|----|----|--------------|------------|
| RF-001 | RN-003 | Teste de instalação | PowerShell scripts, logs |
| RF-002 | RN-001 | Teste de comando linha | `myapp.exe /silent` |
| RF-005 | RN-001, RN-002 | Teste de isolamento | Queries between schemas |
| RF-007 | RN-006 | Teste visual/ CSS | screenshot comparison |
| RF-015 | -- | Teste responsividade | Chrome DevTools, BrowserStack |
| RF-008 | RN-001 | Teste de CRUD | Cypress/Playwright Gherkin |
| RF-012 | RN-005 | Teste de dashboard | Cypress, dados mockados |

---

## 8. Decisões de Arquitetura (ADRs)

### ADR-001: Electron + Node.js para .exe Windows
- **Contexto**: Necessidade de .exe Windows que rode aplicação web
- **Decisão**: Utilizar Electron 28+ com Node.js 22 LTS
- **Conseqüências**: 
  - Pró: Único arquivo .exe, tecnologias web known, fácil personalização CSS
  - Contras: Tamanho de instalador maior (~100MB+), Electron runtime incluso

### ADR-002: PostgreSQL embutido vs SQLite
- **Contexto**: Necessidade de banco relacional robusto que rode localmente
- **Decisão**: PostgreSQL 16 compilado e embutido no instalador, não SQLite
- **Conseqüências**:
  - Pró: SQL completo, JSONB, melhor para multi-tenant com schemas
  - Contras: Mais complexo de instalar, requer mais dependências (VC++ redistribuível)

### ADR-003: Multi-tenant por schema PostgreSQL
- **Contexto**: Isolamento de dados por cliente em sistema SaaS
- **Decisão**: Cada tenant tem seu schema no PostgreSQL (ex: tenant_1, tenant_2)
- **Conseqüências**:
  - Pró: Isolamento forte, migrações independentes, queries performáticas
  - Contras: Mais complexidade de administração, backup por schema

### ADR-004: Inno Setup como gerador de instalador
- **Contexto**: Gerar .exe instalador completo (BD + app)
- **Decisão**: Utilizar Inno Setup 6 com scripts PowerShell pós-instalação
- **Conseqüências**:
  - Pró: Líder de mercado, simples script, gera instalador .exe nativo
  - Contras: Necessita script customizado para bundling de PostgreSQL

### ADR-005: Personalização via CSS dinâmico injection
- **Contexto**: Cada cliente tem visual distinto sem alterar código
- **Decisão**: Configurações de estilo salvas no banco tenant, injetadas via `<style>` tag no HTML entry point
- **Conseqüências**:
  - Pró: Zero code change para nova cor/logo, fácil via painel admin
  - Contras: Limitado a CSS, não pode alterar estrutura HTML/React components

---

## 9. Glossário Expandido

- **APPDATA**: %APPDATA% do Windows para configurações de usuário
- **PROGRAMDATA**: %PROGRAMDATA% para dados compartilhados entre usuários
- **SILENT INSTALL**: Instalação sem interface gráfica, usada por deploy automatizado
- **MULTI-TENANT**: Arquitetura SaaS onde um mesma instância serve múltiplos clientes com isolamento de dados
- **ELECTRON WRAPPER**: O .exe que embed Chromium + Node + seus recursos