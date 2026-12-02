# Plano de Entrega e Handoff

## 6.0 Pré-Development: Criação de Issues (Obrigatória)
**Esta é uma fase NÃO NEGOCIÁVEL. Nenhum desenvolvimento deve ser iniciado antes que todas as issues correspondentes aos épicos e user stories do backlog sejam criadas no repositório GitHub. Esta regra é válida para este projeto e para todos os projetos futuros gerenciados pelo PLANMASTER sem exceção.**

### Checklist de Issues Obrigatórias:
- [ ] Issue criada para cada Epic (EP-001 a EP-007) com título, descrição, prioridade, riscos e critérios de aceite
- [ ] Issue criada para cada User Story (US-001 a US-018) com template padronizado
- [ ] Milestones definidos correspondendo aos sprints planejados
- [ ] Labels atribuídos (feat, feature, docs, etc.)
- [ ] Links das issues documentados no dev-log

### Consequência da não-compliance:
- Desenvolvimento NÃO iniciará até que o checklist esteja 100% completo
- O agente PLANMASTER bloqueará o início da implementation phase
- Risco de retrabalho e perda de rastreabilidade é inaceitável

## 6.1 Estrutura de Pastas Proposta (Final)

```
/site-4info3_new/
├── docs/                    # Toda documentação do projeto
│   ├── 01-visao-e-escopo.md
│   ├── SRS.md
│   ├── 03-arquitetura-e-uml.md
│   ├── 04-ADRs/           # Arquivos ADR individuais (ADR-001.md, etc.)
│   ├── 05-backlog.md
│   ├── 06-plano-entrega.md
│   ├── dev-log.md         # Diário de bordo (append-only)
│   └── 07-templates/      # Templates para SRS, Scrum, ADRs
├── src/                     # Código fonte
│   ├── electron/           # Main process e Electron shell
│   │   ├── main.js         # Processo principal Electron
│   │   ├── preload.js      # Bridge entre renderer e main
│   │   └── index.html      # Ponto de entrada da UI
│   ├── backend/            # API Node.js/TypeScript
│   │   ├── src/
│   │   │   ├── index.ts    # Entry point do servidor
│   │   │   ├── routes/     # Rotas API (express/fastify)
│   │   │   ├── controllers/ # Lógica de controle
│   │   │   ├── models/     # Definições Sequelize/Knex
│   │   │   ├── middlewares/ # Auth, validação, erros
│   │   │   └── config/     # Banco, JWT, env vars
│   │   ├── scripts/        # PowerShell scripts Inno Setup
│   │   │   ├── install-pg.ps1  # Instala/initializa PostgreSQL
│   │   │   ├── create-schema.ps1 # Cria schema tenant
│   │   │   └── configure-style.ps1 # Configura estilo por tenant
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── styles/             # Estilos base e templates
│   │   ├── base.css        # Reset, variáveis CSS, layout base
│   │   ├── variables.css   # Variáveis de tema (--primary-color, etc.)
│   │   └── theme-template.css # Template para injecão dinâmica
│   └── shared/             # Tipos, utils, constants compartilhados
│       ├── types.ts        # TypeScript interfaces compartilhadas
│       └── constants.ts    # Constantes do sistema
├── pg/                      # PostgreSQL binaries bundled
│   ├── bin/                # executáveis pg_ctl, initdb, psql, etc.
│   ├── lib/                # Bibliotecas DLLs do PostgreSQL
│   └── data/               # Dados de instância (created at first run)
│       └── pgdata/         # Diretório de dados do PostgreSQL
├── scripts/                # Scripts de build e automação
│   ├── build-electron.ps1  # Build do Electron + pack
│   ├── setup-installer.ps1 # Cria o instalador Inno Setup .exe
│   └── ci-cd/              # Pipeline CI/CD (GitHub Actions)
│       └── windows.yml     # Build e test em Windows
├── installer/              # Output do Inno Setup (gerado na build)
│   └── setup-app.exe       # Instalador final Windows
├── tests/                  # Testes automatizados
│   ├── unit/               # Testes unitários (Jest/Vitest)
│   ├── integration/        # Testes de integração (Supertest + PostgreSQL test container)
│   └── e2e/               # Testes end-to-end (Cypress/Playwright)
│       ├── installation/   # Testes de instalação silenciosa
│       ├── auth/           # Testes de auth por tenant
│       └── style/          # Testes de personalização de estilo
└── .github/                # Configurações GitHub
    └── workflows/
        └── windows-build.yml # CI para build Windows
```

## 6.2 Convenções de Commit (Conventional Commits pt-BR)

Todos os commits seguem o padrão:
```
<type>(<escopo>): <descrição curta>
```

### Tipos Disponíveis:
- `feat`: Nova funcionalidade
- `fix`: Correção de bug
- `docs`: Atualização de documentação
- `style`: Formatação, missing semicolons, etc. (não afeta lógica)
- `refactor`: Refatoração de código, não muda API nem bug
- `test**: Adição ou correção de testes
- `chore`: Atualizações de tarefa, build helper, etc.

### Exemplos de Commits:
- `feat(backend): adiciona rotas de veículos com Zod validação`
- `fix(electron): corrige memória vaze na inicialização do PG`
- `docs(plan): atualiza SRS v1.0 com requisitos de estilo`
- `refactor(backend): migra conexão tenant para schema isolation`
- `test(backend): adiciona testes de isolamento de tenant`
- `chore(ci): adiciona workflow GitHub Actions para Windows build`

### Branch Strategy:
- `develop`: Branch principal de desenvolvimento (sempre estável)
- `feature/*`: Branches para novas funcionalidades (ex: `feature/us-001-installer`)
- `release/*`: Branches para releases (ex: `release/v1.0.0`)
- `hotfix/*`: Branches para correções urgentes em produção
- `main`: Apenas tags de release (nunca commit direto)

### Fluxo de Trabalho Git:
1. Criar branch a partir de `develop`: `git checkout -b feature/us-001-installer develop`
2. Implementar e testar
3. Fazer commit com mensagem convencional
4. Abrir PR para `develop`
5. Após aprovação, merge em `develop`
6. Tag release: `git tag v1.0.0 && git push origin v1.0.0`

## 6.3 Checklist Anti-Retrabalho (Prevention Checklist)

### Antes de iniciar desenvolvimento:
- [ ] SRS v0.1 aprovado (docs/SRS.md)
- [ ] Backlog Sprint 1 definido (docs/05-backlog.md)
- [ ] Arquitetura/UML validada (docs/03-arquitetura-e-uml.md)
- [ ] ADRs registrados (docs/04-ADRs/)
- [ ] Benchmarks pesquisados e documentados (docs/02-benchmarks.md ainda não criado - pendente)

### Durante o desenvolvimento:
- [ ] Código segue convenções (Conventional Commits)
- [ ] Testes unitários passing (coverage ≥ 70%)
- [ ] Isolamento de tenant validado após cada mudança de BD
- [ ] CSS de estilo não quebra layout base (testar em isolation)
- [ ] Logs de operação gerando (erros, instalação, eventos de usuário)

### Antes de merge em develop:
- [ ] PR revisado por pelo menos 1 desenvolvedor
- [ ] Todos os testes passando (unit + integration)
- [ ] Sast (kalimaster-sast) limpo sem findings críticos
- [ ] Documentação atualizada (qualquer nova RF/RN requer update em docs/)
- [ ] Demo em staging environment funcional
- [ ] Checklist anti-retrabalho completado

### Na entrega para o cliente:
- [ ] Instalador .exe testado em máquina limpa (VM nova)
- [ ] Instalação silenciosa funcionando: `setup.exe /silent TENANT_ID="X" API_BASE_URL="https://..."`
- [ ] Primeira execução cria usuário admin e schema do tenant automaticamente
- [ ] Painel de estilo funcional (cores, logo aplicam-se corretamente)
- [ ] Dashboard carregando com dados do tenant logado
- [ ] Documentação de handoff entregue (todos os docs/ atualizados)
- [ ] Runbook de operação e troubleshooting básico

## 6.4 Diário de Bordo (dev-log.md)

**Instruções**: Este arquivo é append-only (apenas adição). Cada despacho/decisição deve ser registrado como um novo item no final do arquivo, nunca editar itens passados. Formato:

```
## [YYYY-MM-DD] Despacho #N

**Task ID**: task-<número-sequencial>
**Decisão**: <descrição da decisão>
**Autor**: <nome ou handle>
**Arquivos afetados**: <caminhos relativos>
**Testes realizados**: <resultados>
**Próximos passos**: <o que vem a seguir>
```

### Exemplos de entradas no dev-log.md:

```
## [2026-12-02] Despacho #1

**Task ID**: task-001
**Decisão**: Inicialização do repositório PLANMASTER para projeto SaaS lojas de veículos
**Autor**: PLANMASTER
**Arquivos afetados**: docs/01-visao-e-escopo.md, docs/SRS.md, docs/03-arquitetura-e-uml.md
**Testes realizados**: Validação de estrutura de pastas, consistência de requisitos
**Próximos passos**: Iniciar implementation Sprint 1 - US-001 instalador automático

## [2026-12-03] Despacho #2

**Task ID**: task-002
**Decisão**: Escolha do Electron 28+ + Node.js 22 LTS para shell .exe Windows
**Autor**: PLANMASTER / backdev agent
**Arquivos afetados**: docs/04-ADRs/ADR-001.md (a ser criado)
**Testes realizados**: Pesquisa de compatibilidade, verificação de versões disponíveis
**Próximos passos**: Criar estrutura src/electron/ com main.js, preload.js, index.html
```

## 6.5 Estrutura de Pastas do Diário

O arquivo `docs/dev-log.md` deve ser criado imediatamente após o init do repositório e seguir o padrão acima. Recomenda-se:

1. Criar o arquivo vazio ao iniciar o projeto
2. Todo agente que tomar decisão ou criar arquivo deve adicionar uma entrada
3. Nunca remover ou editar entradas passadas (apenas adicionar no final)
4. Consultar o dev-log antes de tomar decisões similares a ones já tomadas

## 6.6 Checklist de Setup Inicial (Run Once)

Executar estes comandos após clonar/criar o projeto:

```powershell
# 1. Instalar dependências do Node.js
npm install

# 2. Instalar dependências de desenvolvimento
npm install --save-dev typescript @types/node @types/express ...

# 3. Instalar Electron e build tools
npm install electron@28 electron-builder@24 inno-setup

# 4. Instalar PostgreSQL binaries (baixar e extrair para pg/ folder)
# - Download: https://www.postgresql.org/download/windows/
# - Extrair para pg/bin/
# -ou usar bundle do NodePilot/NodePilotDb approach

# 5. Configurar variáveis de ambiente
# Copiar .env.example para .env e preencher:
# - DATABASE_URL (apontará para pg/ folder)
# - JWT_SECRET
# - API_BASE_URL (padrão: http://localhost:3000)
# - TENANT_DEFAULT_NAME

# 6. Gerar o instalador
# npm run build-electron
# ou manual: ISCC.exe setup.iss

# 7. Testar instalação silenciosa
# .\dist\setup-app.exe /silent TENANT_ID="teste1" API_BASE_URL="http://localhost:3000"
```

## 6.7 Runbook de Operação Básica

### Primeira Execução (Setup Inicial):
1. Double-clique em `setup-app.exe`
2. Aguardar barra de progresso (sem UI se `/silent`)
3. Primeira execução do app (.exe abre Electron shell)
4. Tela de setup aparece: nome da loja, usuário admin, senha
5. Sistema cria:
   - Schema `tenant_1` no PostgreSQL
   - Usuário admin no schema
   - Configurações padrões
6. Sistema reinicia ou redireciona para login

### Login Rotineiro:
1. Executar `setup-app.exe` (se já instalado, abre direto)
2. Tela de login aparece
3. Inserir usuário e senha criado no setup
4. Sistema valida no schema do tenant
5. Dashboard carregado com dados do tenant

### Troubleshooting Comum:
| Sintoma | Causa Provável | Correção |
|---------|----------------|----------|
| Instalador abre e fecha rapidamente | Permissões de administrador negadas | Executar como Admin; Verificar UAC |
| "PostgreSQL already running" na primeira execução | Pg já instalado em porta diferente | Verificar registry, usar porta customizada, migrar dados |
| Login não funciona | Senha errada ou tenant não encontrado | Resetar senha via modo admin; Verificar schema existence |
| Estilo (cores/logos) não aplicam | Configuração de estilo não salva no BD | Verificar schema tenant, chamar API de configuração de estilo |
| Aplicação lenta (>2s page load) | Queries sem índice, muitos registros | Adicionar indexes no PostgreSQL; Implementar pagination |

## 6.8 Handoff Checklist - Entrega Final ao Usuário

### Artefatos Entregues:
- [ ] Repositório Git com toda estrutura de branches
- [ ] docs/ completa (SRS, UML, ADRs, Backlog, Plano de Entrega)
- [ ] src/ completo com código fonte (backend, electron, styles, shared)
- [ ] pg/ com binários do PostgreSQL 16 embutidos
- [ ] installer/ com setup-app.exe gerado
- [ ] tests/ com testes unitários, integration e e2e
- [ ] .github/workflows/ com CI para Windows
- [ ] docs/dev-log.md com histórico de decisões
- [ ] docs/06-plano-entrega.md com todas as seções preenchidas
- [ ] Convenções de commit documentadas e em uso
- [ ] Checklist anti-retrabalho completado e assinado (por quem? pelo PLANMASTER)

### Instruções Finais para o Usuário:
1. Executar `setup-app.exe` para instalar o sistema em qualquer máquina Windows 10/11 64-bit
2. Primeira execução seguirá tela de setup inicial (nome loja, usuário, senha)
3. Acessar o sistema pelo navegador em `http://localhost:3000` (ou a porta configurada)
4. Login com credenciais criadas no setup
5. Configurar estilo via painel admin (cores, logo) - aplica-se imediatamente
6. Cada cliente/tenant tem isolamento de dados automático
7. Para criar nova instalação para outro cliente: executar installer com parâmetros diferentes `TENANT_ID="cliente2"`

### Próximos Passos ( após entrega ):
- Monitorar uso e feedback dos primeiros clientes
- Planejar melhorias para v2 (móvel/PWA, integrações externas)
- Agendar revisão de SRS a cada 6 meses
- Considerar migrar para MSIX/Intune deployment para empresas com política MDM