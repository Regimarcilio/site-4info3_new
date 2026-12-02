# Arquitetura e Diagrama(s) UML

## 4.1 Visão Geral da Arquitetura

```mermaid
flowchart TB
    %% Camadas
    subgraph LAYER_0 [Aplicação Cliente - .exe Windows]
        direction LR
        ELECTRON[Electron Shell<br/>- Chromium<br/>- Node.js runtime]
        UI[Interface Web<br/>HTML/CSS/JS]
        STYLE[CSS Dinâmico<br/>Theme por tenant]
    end

    subgraph LAYER_1 [Backend API - Node.js/TypeScript]
        direction LR
        API[API RESTful<br/>(Express/Fastify)]
        MITIGAÇÃO[Middleware: Auth, Rate Limit, CORS]
        VALIDAÇÃO[Validação de Dados<br/>(Zod/Yup)]
    end

    subgraph LAYER_2 [Banco de Dados - PostgreSQL 16]
        direction LR
        PG[PostgreSQL Server<br/>Embutido no instalador]
        SCHEMA[Schemas por Tenant<br/>tenant_1, tenant_2, ...]
        DATOS[Dados Isolados por Tenant]
    end

    %% Conexões
    ELECTON -->|HTTPS localhost| API
    API -->|SQL Queries| PG
    PG -->|Dados Isolados| SCHEMA
    STYLE -->|CSS Classes| UI

    %% Estilo
    classDef electron fill:#b3e5fc,stroke:#01579b,stroke-width:2px;
    classDef api fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px;
    classDef pg fill:#fff9c4,stroke:#f57f17,stroke-width:2px;
    classDef style fill:#e8f5e9,stroke:#33691e,stroke-width:2px;

    class ELECTRON,UI,STYLE electron;
    class API,VALIDAÇÃO,VALIDAÇÃO api;
    class PG,SCHEMA,DATOS pg;
    class STYLE style;
```

## 4.2 Diagrama de Classes (Conceitual)

```mermaid
classDiagram
    class Tenant {
        +int id
        +string nome
        +string razao_social
        +string cnpj
        +string primary_color
        +string secondary_color
        +string logo_url
        +string favicon_url
        +string font_family
        +datetime created_at
        +datetime updated_at
    }

    class User {
        +int id
        +string username
        +string password_hash
        +int tenant_id FK
        +string perfil [Admin, Vendedor, Viewer]
        +datetime last_login
    }

    class Vehicle {
        +int id
        +string marca
        +string modelo
        +int ano
        +decimal preco
        +string status [Disponível, Vendido, Reservado]
        +int tenant_id FK
        +datetime created_at
    }

    class Sale {
        +int id
        +datetime data_venda
        +decimal valor_total
        +string forma_pagamento [À vista, Parcela, Financiamento]
        +int vehicle_id FK
        +int client_id FK
        +int tenant_id FK
        +datetime created_at
    }

    class Client {
        +int id
        +string nome
        +string cpf_cnpj
        +string telefone
        +string email
        +int tenant_id FK
        +datetime created_at
    }

    class ConfigStyle {
        +int id
        +string primary_color
        +string secondary_color
        +string logo_url
        +string favicon_url
        +string font_family
        +int tenant_id FK
    }

    Tenant ||--o{ User : "possui"
    Tenant ||--o{ Vehicle : "gerencia"
    Tenant ||--o{ Sale : "realiza"
    Tenant ||--o{ Client : "atende"
    Tenant ||--o{ ConfigStyle : "tem"
    User ||--o{ Sale : "efetua"
    Vehicle ||--o{ Sale : "vendido"
    Client ||--o{ Sale : "compra"
```

## 4.3 Diagrama de Sequência - Fluxo de Login e Estilo

```mermaid
sequenceDiagram
    participant U as Usuário
    participant E as Electron Shell
    participant A as API Backend
    participant PG as PostgreSQL
    participant S as Style Config

    U->>E: Abre .exe pela primeira vez
    E->>A: Requisição GET /auth/login
    A->>PG: SELECT schema_name FROM information_schema.schemata WHERE schema = 'tenant_X'
    PG--|Schema existe| A
    A--|Redireciona para tela de login| E
    U->>E: Inserir usuário e senha
    E->>A: POST /auth/verify com tenant_id
    A->>PG: Verificar credenciais no schema do tenant
    PG--|Credenciais válidas| A
    A--|Token JWT + info tenant| E
    E->>S: Buscar configuração de estilo do tenant
    S--|CSS| E
    E->>UI: Carregar HTML com CSS inline de estilo
    Note over U: Sistema pronto com branding do cliente
```

## 4.4 Decisões de Arquitetura (ADRs) - Detalhadas

### ADR-001: Electron + Node.js para .exe Windows
- **Data**: 2026-12-02
- **Problema**: Necessidade de aplicativo Windows .exe que rode interface web responsiva
- **Decisão**: Utilizar Electron 28+ (Chromium + Node.js) como shell, com interface React/TypeScript ou Vanilla JS/HMTL5
- **Justificativa**: 
  - Único executável para distribuição
  - Tecnologias web conhecidas (fácil contratação/manutenção)
  - Acesso a APIs nativas do Windows via Node.js
  - Integração fácil com Inno Setup para instalador
- **Alternativas consideradas**:
  - NW.js (descartado - comunidade menor)
  - Electron-forge (eletro) (aceitável, mas electron-builder mais popular)
  - Tauri (rust) (ótimo performance, mas curva de aprendizado Rust alta)
- **Consequências**:
  - Positivo: Deploy simplificado, atualizações via Inno Setup/Squirrel
  - Negativo: Tamanho de instalador maior (~80-120MB com runtime incluso)

### ADR-002: PostgreSQL embutido com schemas por tenant
- **Data**: 2026-12-02
- **Problema**: Banco de dados relacional necessário com isolamento forte por cliente
- **Decisão**: Bundling PostgreSQL 16 binaries no instalador Inno Setup, criar schema `tenant_{id}` na primeira conexão
- **Justificativa**:
  - Isolamento de dados por schema (POSTGRES schema isolation)
  - Pós-greSQL maduro, amplamente suportado
  - Cada tenant tem seu próprio schema, queries são simples e performáticas
  - Backup e migração por schema são diretas
- **Alternativas**:
  - SQLite (descartado - não suporta multi-tenant robusto out-of-the-box)
  - MySQL/MariaDB (aceitável, mas histórico de licenças/ownership)
  - SQL Server Express (pesado para deployment local, requisitos de VC++ redeist)
- **Consequências**:
  - Positivo: Isolation forte, SQL full features, JSONB para flexibilidade
  - Negativo: Mais arquivos no instalador, necessidade de initdb no primeiro run

### ADR-003: Inno Setup como gerador de instalador .exe
- **Data**: 2026-12-02
- **Problema**: Gerar instalador Windows .exe que cuide de tudo (BD + app)
- **Decisão**: Utilizar Inno Setup 6 com scripts PowerShell para post-instalação
- **Justificativa**:
  - Padrão da indústria para instaladores Windows
  - Livre/open source, script simples e legível
  - Suporta instalação silenciosa (`/silent`)
  - Pode executar PowerShell pós-cópia de arquivos (configurar BD, registrar serviços)
  - Integração nativa com electron-builder output
- **Alternativas**:
  - WiX Toolset (mais poderoso, porém complexo, learning curve alta)
  - NSIS (boa alternativa, mas Inno Setup mais comum para Electron apps)
  - Squirrel.Windows (apenas para atualizações Squirrel, não instalação full)
- **Consequências**:
  - Positivo: Instalador .exe único, silent installation support, logs detalhados
  - Negativo: Necessita customização de script PowerShell para setup de BD

### ADR-004: CSS dinâmico injection por tenant para personalização
- **Data**: 2026-12-02
- **Problema**: Cada cliente tem visual distinto (cores, logo) sem alterar código fonte
- **Decisão**: Configurações de estilo salvas no banco de dados tenant, injetadas via `<style>` tag no HTML entry point (index.html) após login
- **Justificativa**:
  - Zero code change para nova cor/logo
  - Fácil administração via painel admin
  - Performance aceitável (CSS injetado uma única vez por sessão)
  - Compatível com React, Vanilla JS, qualquer framework web
- **Alternativas**:
  - Temas múltiplos buildados no deploy (descartado - requer rebuild por cliente)
  - Variáveis CSS em arquivo JS separado (funciona, mas requer reload para trocar)
  - CSS-in-JS with ThemeProvider (React específico, não cobre caso de uso geral)
- **Consequências**:
  - Positivo: Zero deployment para mudança de estilo, admin controla visual
  - Negativo: Limitado a estilos CSS, não pode mudar layout/structure de componentes

### ADR-005: Autenticação por JWT com isolamento por tenant
- **Data**: 2026-12-02
- **Problema**: Necessidade de autenticação segura e isolamento de dados por tenant
- **Decisão**: JWT (JSON Web Token) contendo `tenant_id` payload, validated em cada requisição; rotas de API filtram por tenant
- **Justificativa**:
  - Stateless - não necessita session store
  - Payload contém tenant_id, API filtra automaticamente
  - Funciona bem com Electron + Node.js
  - Padrão da indústria para apps modernos
- **Alternativas**:
  - Sessões baseadas em cookie com store em Redis (mais complexa, necessidade de Redis running)
  - Session cookies simples (não isolamento forte por tenant, cross-site risks)
- **Consequências**:
  - Positivo: Scalável, stateless, fácil revogação por tenant
  - Negativo: Token must be sent em cada requisição, necessidade de validação de assinatura

---

## 4.5 Estrutura de Pastas Proposta

```text
site-4info3_new/
├── docs/                    # Documentação do SRS, UML, Scrum, etc.
│   ├── 01-visao-e-escopo.md
│   ├── SRS.md
│   ├── 03-arquitetura-e-uml.md
│   ├── 04-ADRs/           # Arquivos ADR individuais
│   ├── 05-backlog.md
│   └── 06-plano-entrega.md
├── src/                     # Código fonte
│   ├── electron/           # Main process + Preload scripts
│   │   ├── main.js
│   │   ├── preload.js
│   │   └── index.html
│   ├── backend/            # API Node.js/TypeScript
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── routes/
│   │   │   ├── controllers/
│   │   │   ├── models/ (Sequelize/Knex)
│   │   │   ├── middlewares/
│   │   │   └── config/
│   │   ├── scripts/        # PowerShell scripts para Inno Setup
│   │   └── package.json
│   ├── styles/             # Temas e estilos base
│   │   ├── base.css
│   │   └── variables.css
│   └── shared/             # Tipos compartilhados, utils
├── pg/                      # PostgreSQL binaries bundled
│   ├── bin/
│   ├── lib/
│   └── data/               # Dados por tenant (created at install)
├── installer/               # Output do Inno Setup
│   └── setup.exe (ou setup-multi.exe)
├── scripts/                # Scripts de build e setup
│   ├── build-electron.ps1
│   ├── setup-postgresql.ps1
│   └── configure-style.ps1
└── package.json
```

## 4.6 Convenções de Nomenclatura

- **Arquivos de estilo**: `theme-{tenant_id}.css` ou inline no HTML
- **Schemas BD**: `tenant_{id}` (ex: tenant_001, tenant_042)
- **Serviços Windows**: `MyAppService`, `MyAppDbService`
- **Tabelas**: `camelCase`, prefixo opcional por tenant
- **Variáveis de ambiente**: `TENANT_ID`, `API_BASE_URL`, `POSTGRES_PORT`