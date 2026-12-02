# Autoflow

SaaS de gestão para lojas de veículos - Sistema completo para controle de veículos, clientes, vendas, manutenção e fornecedores.

## Visão Geral

Sistema tipo SaaS para gestão completa de lojas de veículos (revendas, concessionárias, oficinas), com:
- ✅ Execução em Windows .exe com interface web em navegador local
- ✅ BD e instâncias instaladas automaticamente
- ✅ Multi-tenant com isolamento de dados por cliente
- ✅ Personalização de estilo (branding) por cliente
- ✆ Dashboard executável e módulos navegáveis

## Módulos Implementados

1. **Veículos** - CRUD completo, status, preço, ano
2. **Clientes** - Cadastro com CPF/CNPJ único, contato, e-mail
3. **Vendas** - Registro de venda veículo-cliente, formas de pagamento
3. **Relatórios** - Faturamento por período, vendas por tipo, top veículos
4. **Manutenção** - Registro de veículos em manutenção, status, tipo de serviço
5. **Fornecedores** - Cadastro de fornecedores de peças e serviços

## Tecnologias

- **Frontend**: Electron + HTML5/CSS3/JS + Module Federation
- **Backend**: Node.js/TypeScript + Express + PostgreSQL
- **Banco de Dados**: PostgreSQL 16 com schemas por tenant
- **Autenticação**: JWT com tenant_id no payload
- **Build**: TypeScript, tsc, tsx para desenvolvimento

## Desenvolvimento

Metodologia PLANMASTER com 6 fases completas:
- FASE 1-6: Visão, SRS, UML, Scrum, Plano de Entrega + Handoff
- FASE 0.1: Criação obrigatória de issues antes do desenvolvimento
- 25 issues no GitHub (7 Epics + 18 User Stories)
- Commits Conventional Commits em pt-BR

## Status

✅ Backend operacional (Node.js + Express + PostgreSQL)
✅ Frontend 6 módulos funcionais (Electron .exe)
✅ Autenticação JWT com isolation de tenant
✅ Dashboard com dados em tempo real
⚠️ Banco de dados precisa de configuração ambiente-specific

## Como Rodar

```bash
# Backend
cd autoflow/src/backend
npm install && npx tsx src/index.js

# Frontend (Electron)
cd autoflow/src/electron
npm install && npx electron .

# Ou executar o .exe gerado da distribuição
```
