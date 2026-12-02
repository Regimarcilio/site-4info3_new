# Visão e Escopo do Projeto: SaaS para Lojas de Veículos

## 1.1 Problema
Lojas de veículos (revendas, concessionárias, oficinas) necessitam de um sistema integrado para gestão de estoque, vendas, clientes, financeiro e relatórios, mas frequentemente utilizam soluções fragmentadas, planilhas desconectadas ou sistemas on-premise caros de manter.

## 1.2 Público-Alvo
- Proprietários e gerentes de lojas de veículos (revendas, concessionárias, oficinas)
- Vendedores e equipe de atendimento
- Contadores e departamento financeiro

## 1.3 Objetivos
- Fornecer um sistema tipo SaaS totalmente web accessível por navegador
- Gerar executáveis .exe Windows para acesso local/offline quando necessário
- Automatizar instalação de banco de dados e instâncias
- Permitir personalização de estilo por cliente (branding)
- Unificar gestão: estoque, vendas, clientes, financeiro, relatórios

## 1.4 Escopo

### INCLUSO (RF)
- Módulo de Cadastro de Veículos (estoque)
- Módulo de Clientes e Vendas
- Módulo de Financeiro (contas a receber/pagar)
- Módulo de Relatórios e Dashboard
- Área do Cliente (login, histórico, status)
- Painel de Administração (configurações, usuários)
- Sistema de login e autenticação
- Instalação automática de BD (SQL Server Express LocalDB / PostgreSQL)
- Gerador de .exe personalizado por cliente

### EXCLUÍDO (Fora do escopo inicial)
- Integração com sistemas externos de financiamento (pipeline futuro)
- Aplicativo móvel nativo (PWA será avaliada pós-lançamento)
- Integração com APIs de terceiro para calendários (agenda futura)

## 1.5 Restrições
- Plataforma: Windows .exe com interface web (Electron ou similar)
- Banco de dados: LocalDB/PostgreSQL instalado automaticamente
- Arquitetura: Multi-tenant (isolamento de dados por cliente)
- Personalização: CSS/branding por cliente sem alterar código fonte
- Deploy: Auto-installer com silent installation de BD

## 1.6 Critéri de Sucesso
- Sistema instalável em minutos sem intervenção técnica
- Cada cliente tem visual distinto na página de login/acesso
- BD criada automaticamente na primeira execução
- Interface responsiva (desktop + tablet + mobile)
- Tempo de instalação < 5 minutos do zero

## 1.7 Stakeholders
- Proprietários de lojas de veículos (decision makers)
- Gerentes operacionais (usuário final)
- Equipe de TI/Desenvolvimento (implementação)

## 1.8 Referências
- Material de apoio: https://integrador-cedup.glide.page/dl/a400f7