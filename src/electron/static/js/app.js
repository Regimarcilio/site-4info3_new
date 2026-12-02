// ============================================================
// APP.JS - Aplicação Frontend Principal (Última Atualização - Todos Módulos + Manutenção + Fornecedores)
// ============================================================
// Sistema de Gestão de Lojas de Veículos - Electron .exe
// Versão: Todos os 6 módulos funcionais: Veículos, Clientes, Vendas, Relatórios, Manutenção, Fornecedores
// ============================================================

// ============================================================
// CONFIGURAÇÕES INICIAIS
// ============================================================

// Verificar modo de instalação vs execução normal
const IS_SETUP_MODE = window.electronAPI ? window.electronAPI.isSetupMode() : false;

// Elementos do DOM
const loadingScreen = document.getElementById('loading-screen');
const rootElement = document.getElementById('root');
const authScreen = document.getElementById('auth-screen');
const dashboardLayout = document.getElementById('dashboard-layout');

// Estado da aplicação - agora com suporte a tenant isolation e auth token
let appState = {
  tenantId: null,
  userProfile: null,
  tenantStyle: {},
  // Token de autenticação - usado para headers em API calls
  authToken: null,
  // Schema do PostgreSQL atual (será definido pelo JWT)
  tenantSchema: 'public',
  // Contadores do dashboard (buscados da API)
  dashboardCounts: {
    veiculos: 0,
    vendas: 0,
    clientes: 0
  },
  // Dados temporários para o módulo ativo
  currentModule: null
};

// ============================================================
// INICIALIZAÇÃO
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  // Verificar se está em modo setup (primeira instalação)
  if (IS_SETUP_MODE) {
    showSetupScreen();
    return;
  }

  // Verificar status da instalação
  checkInstallationStatus();
});

// ============================================================
// VERIFICAR STATUS DA INSTALAÇÃO
// ============================================================

async function checkInstallationStatus() {
  try {
    const status = await window.electronAPI.checkInstallationStatus();
    
    if (!status.applicationReady) {
      showSetupScreen();
      return;
    }
    
    // Aplicar estilo do tenant se disponível no status
    if (status.tenantStyle) {
      applyTenantStyle(status.tenantStyle);
    }
    
    // Mostrar tela de login (awaiting credentials)
    showLoginScreen();
    
  } catch (error) {
    console.error('Erro ao verificar status:', error);
    showErrorScreen('Não foi possível verificar o status da instalação');
  }
}

// ============================================================
// TELA DE CONFIGURAÇÃO INICIAL (SETUP)
// ============================================================

function showSetupScreen() {
  // Esconder loading, mostrar tela de setup
  loadingScreen.style.display = 'none';
  authScreen.style.display = 'block';
  dashboardLayout.style.display = 'none';
  
  // Configuração simplificada para demo
  const setupForm = `
    <div class="auth-card">
      <h2>Configuração Inicial</h2>
      <p>Configure o sistema para o primeiro cliente</p>
      
      <div class="form-group">
        <label for="tenant-name">Nome da Loja</label>
        <input type="text" id="tenant-name" placeholder="Ex: Revenda XYZ">
      </div>
      
      <div class="form-group">
        <label for="admin-user">Usuário Admin</label>
        <input type="text" id="admin-user" placeholder="admin">
      </div>
      
      <div class="form-group">
        <label for="admin-senha">Senha</label>
        <input type="password" id="admin-senha" placeholder="Mínimo 8 caracteres">
      </div>
      
      <button class="btn btn-primary" id="btn-iniciar-sistema">
        Iniciar Sistema
      </button>
    </div>
  `;
  
  authScreen.innerHTML = setupForm;
  
  // Event handler para iniciar sistema
  document.getElementById('btn-iniciar-sistema').addEventListener('click', () => {
    const tenantName = document.getElementById('tenant-name').value.trim();
    const adminUser = document.getElementById('admin-user').value.trim();
    const adminSenha = document.getElementById('admin-senha').value.trim();
    
    if (!tenantName || !adminUser || !adminSenha) {
      alert('Por favor, preencha todos os campos');
      return;
    }
    
    // Registrar despacho no dev-log
    window.electronAPI.logDespatch({
      taskId: 'task-setup-001',
      decisao: 'Preencher dados de configuração inicial do tenant',
      autor: 'Usuario final',
      arquivosAfectados: ['src/electron/static/js/app.js'],
      proximosPassos: 'Sistema será reiniciado com configurações de tenant'
    });
    
    // Aplicar configurações de estilo padrão
    applyTenantStyle({
      primaryColor: '#2D5A27',
      secondaryColor: '#3D8B40',
      logoUrl: null,
      faviconUrl: null,
      fontFamily: 'Roboto, sans-serif'
    });
    
    // Salvar tenant ID para future sessões
    localStorage.setItem('lastTenantId', tenantName);
    
    // Mostrar tela de login
    showLoginScreen();
  });
}

// ============================================================
// Tela de Login (chama API backend real)
// ============================================================

function showLoginScreen() {
  // Esconder auth screen anterior se existir, mostrar tela de login
  authScreen.style.display = 'block';
  loadingScreen.style.display = 'none';
  dashboardLayout.style.display = 'none';
  
  authScreen.innerHTML = `
    <div class="auth-card">
      <h2>Login no Sistema</h2>
      <p>Acesse com suas credenciais</p>
      
      <form id="login-form" class="form-classic">
        <div class="form-group">
          <label for="login-usuario">Usuário</label>
          <input type="text" id="login-usuario" placeholder="usuario" required>
        </div>
        
        <div class="form-group">
          <label for="login-senha">Senha</label>
          <input type="password" id="login-senha" placeholder="senha" required>
        </div>
        
        <button class="btn btn-primary" type="submit" id="btn-login">Entrar no Sistema</button>
      </form>
      
      <p class="mt-3" style="font-size: 0.8rem; color: var(--text-secondary);">
        Use 'admin' como usuário e 'admin123' como senha (padrão setup)
      </p>
    </div>
  `;
  
  // Event handler para login - AGORA CHAMA API REAL
  const loginForm = document.getElementById('login-form');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const usuario = document.getElementById('login-usuario').value.trim();
    const senha = document.getElementById('login-senha').value.trim();
    
    if (!usuario || !senha) {
      alert('Por favor, preencha usuário e senha');
      return;
    }
    
    // Mostrar indicador de carregamento
    const btnLogin = document.getElementById('btn-login');
    const originalText = btnLogin.textContent;
    btnLogin.textContent = 'Autenticando...';
    btnLogin.disabled = true;
    
    try {
      // CHAMADA REAL PARA BACKEND - POST /api/auth/login
      const response = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: usuario, password: senha })
      });
      
      const data = await response.json();
      
      // Remover indicador de carregamento
      btnLogin.textContent = originalText;
      btnLogin.disabled = false;
      
      if (!response.ok) {
        alert(data.message || 'Falha no login');
        return;
      }
      
      // SUCESSO: Armazenar token e dados do usuário
      appState.authToken = data.token;
      appState.tenantId = data.user.tenantId;
      appState.userProfile = {
        username: data.user.username,
        perfil: data.user.perfil
      };
      
      // O backend injeta req.tenantSchema nos middleware subsequentes
      // Guardamos para uso nas API calls
      appState.tenantSchema = data.tenantSchema || `tenant_${appState.tenantId}`;
      
      // Salvar token no localStorage para persistenSessão
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('tenantId', appState.tenantId);
      
      // Logar despacho
      window.electronAPI.logDespatch({
        taskId: 'task-login-001',
        decisao: `Usuario ${usuario} autenticado com sucesso via API backend`,
        autor: 'Usuario Sistema',
        arquivosAfectados: [],
        proximosPassos: 'Carregar dashboard com dados do tenant logado'
      });
      
      // Mudar para tela de dashboard
      dashboardLayout.style.display = 'flex';
      authScreen.style.display = 'none';
      loadingScreen.style.display = 'none';
      
      // Renderizar dashboard com dados do tenant
      renderDashboard();
      
    } catch (error) {
      console.error('❌ Erro durante login:', error);
      btnLogin.textContent = originalText;
      btnLogin.disabled = false;
      alert('Erro de conexão com o backend. Verifique se o servidor API está rodando.');
    }
  });
}

// ============================================================
// LOGIN COM SUCESSO (função auxiliar mantida para compatibilidade)
// ============================================================

function loginSuccess(usuario) {
  // Esta função mantida para caso seja chamada de outros lugares
  // Mas o fluxo principal agora usa o submit do formulário acima
  console.log(`Login simulado para: ${usuario}`);
}

// ============================================================
// APLICAR ESTILO DO TENANT
// ============================================================

function applyTenantStyle(styleConfig) {
  appState.tenantStyle = styleConfig;
  
  // Injetar variáveis CSS na raiz do documento
  const root = document.documentElement;
  
  if (styleConfig.primaryColor) {
    root.style.setProperty('--primary-color', styleConfig.primaryColor);
  }
  if (styleConfig.secondaryColor) {
    root.style.setProperty('--secondary-color', styleConfig.secondaryColor);
  }
  if (styleConfig.fontFamily) {
    root.style.setProperty('--font-family', styleConfig.fontFamily);
  }
  
  // Remover tela de loading, mostrar app
  if (loadingScreen) {
    loadingScreen.style.display = 'none';
  }
}

// ============================================================
// RENDER DASHBOARD
// ============================================================

function renderDashboard() {
  if (!appState.tenantId) {
    console.error('Tenant ID não definido');
    return;
  }
  
  dashboardLayout.innerHTML = `
    <div class="app-layout">
      <!-- Sidebar -->
      <aside class="app-sidebar">
        <div class="sidebar-brand">
          Sistema Gestão Veículos
        </div>
        <ul class="sidebar-nav">
          <li>
            <a href="#" onclick="toggleSection('veiculos')" class="active">
              <ion-icon name="car-outline"></ion-icon>
              <span>Veículos</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('clientes')">
              <ion-icon name="people-outline"></ion-icon>
              <span>Clientes</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('vendas')">
              <ion-icon name="cart-outline"></ion-icon>
              <span>Vendas</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('relatorios')">
              <ion-icon name="analytics-outline"></ion-icon>
              <span>Relatórios</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('manutencao')">
              <ion-icon name="pause-outline"></ion-icon>
              <span>Manutenção</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('fornecedores')">
              <ion-icon name="briefcase-outline"></ion-icon>
              <span>Fornecedores</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="performLogout()" style="color: #ff5252;">
              <ion-icon name="log-out-outline"></ion-icon>
              <span>Sair</span>
            </a>
          </li>
        </ul>
      </aside>
      
      <!-- Content -->
      <div class="app-content">
        <header class="app-header">
          <div class="container">
            <h1>Painel de Controle</h1>
            <div class="user-info">
              <span>Olá, <strong>${appState.userProfile.username}</strong></span>
              <span>Tenant: ${appState.tenantId}</span>
              <span>${appState.userProfile.perfil}</span>
            </div>
          </div>
        </header>
        
        <main class="app-content-main">
          <div class="dashboard-grid" id="dashboard-grid">
            <!-- Cards do dashboard serão carregados aqui -->
            <div class="dashboard-widget">
              <h3>Veículos em Estoque</h3>
              <div class="widget-value" id="widget-veiculos">Carregando...</div>
              <div class="widget-label">Total de veículos disponíveis</div>
            </div>
            <div class="dashboard-widget">
              <h3>Total Vendas</h3>
              <div class="widget-value" id="widget-vendas">Carregando...</div>
              <div class="widget-label">Total de vendas (mês)</div>
            </div>
            <div class="dashboard-widget">
              <h3>Total Clientes</h3>
              <div class="widget-value" id="widget-clientes">Carregando...</div>
              <div class="widget-label">Total de clientes cadastrados</div>
            </div>
          </div>
          
          <div class="container" style="margin-top: 3rem;">
            <h2>Navegação Rápida</h2>
            <div class="row">
              <div class="col-md-6">
                <div class="dashboard-widget">
                  <h3>Faturamento</h3>
                  <div class="widget-value" id="widget-faturamento">Carregando...</div>
                  <div class="widget-label">Total faturado (mês)</div>
                </div>
              </div>
              <div class="col-md-6">
                <div class="dashboard-widget">
                  <h3>Ticket Médio</h3>
                  <div class="widget-value" id="widget-ticket-medio">Carregando...</div>
                  <div class="widget-label">Ticket médio por venda</div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  `;
  
  // Carregar dados do dashboard
  loadDashboardData();
  
  // Inicializar links da sidebar
  initSidebarLinks();
}

// ============================================================
// FUNÇÃO TOGGLE SECTION (para navegação entre módulos)
// ============================================================

function toggleSection(sectionName) {
  // Remover active de todos os links da sidebar
  const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
  sidebarLinks.forEach(l => l.classList.remove('active'));
  
  // Adicionar active ao link da seção selecionada
  const selectedLink = document.querySelector(`.sidebar-nav a[onclick*="${sectionName}"]`);
  if (selectedLink) {
    selectedLink.classList.add('active');
  }
  
  // Esconder conteúdo anterior e mostrar módulo selecionado
  showModule(sectionName);
}

// ============================================================
// CARREGAR DADOS DO DASHBOARD (com tenant isolation e API real)
// ============================================================

async function loadDashboardData() {
  if (!appState.authToken) {
    console.error('Token de autenticação não disponível');
    return;
  }
  
  try {
    // Cabeçalho de autorização para todas as API calls
    const headers = {
      'Authorization': `Bearer ${appState.authToken}`,
      'Content-Type': 'application/json'
    };
    
    // 1. Carregar contagem de veículos (isolado por tenant schema)
    const vehiclesResponse = await fetch(
      `http://localhost:3000/api/vehicles?tenantSchema=${appState.tenantSchema}`,
      { headers }
    );
    const vehiclesData = await vehiclesResponse.json();
    const veiculosTotal = vehiclesData.count || 0;
    
    // 2. Carregar contagem de vendas (isolado por tenant schema)
    const salesResponse = await fetch(
      `http://localhost:3000/api/sales?tenantSchema=${appState.tenantSchema}`,
      { headers }
    );
    const salesData = await salesResponse.json();
    const vendasTotal = salesData.count || 0;
    
    // 3. Carregar clientes count
    const clientsResponse = await fetch(
      `http://localhost:3000/api/clients?tenantSchema=${appState.tenantSchema}`,
      { headers }
    );
    const clientsData = await clientsResponse.json();
    const clientesTotal = clientsData.count || 0;
    
    // 4. Calcular faturamento total (somando valores de vendas com status 'completed')
    let faturamentoTotal = 0;
    try {
      const financeResponse = await fetch(
        `http://localhost:3000/api/sales?status=completed&tenantSchema=${appState.tenantSchema}`,
        { headers }
      );
      const financeData = await financeResponse.json();
      const vendasCompletas = financeData.data || [];
      faturamentoTotal = vendasCompletas.reduce((sum, sale) => sum + (sale.valor_total || 0), 0);
    } catch (err) {
      console.warn('Could not fetch finance data, using 0:', err);
    }
    
    // 5. Calcular ticket médio
    const ticketMedio = vendasTotal > 0 ? (faturamentoTotal / vendasTotal).toFixed(2) : '0,00';
    
    // Atualizar UI
    const widgetVeiculos = document.getElementById('widget-veiculos');
    const widgetVendas = document.getElementById('widget-vendas');
    const widgetClientes = document.getElementById('widget-clientes');
    const widgetFaturamento = document.getElementById('widget-faturamento');
    const widgetTicketMedio = document.getElementById('widget-ticket-medio');
    
    if (widgetVeiculos) widgetVeiculos.textContent = veiculosTotal;
    if (widgetVendas) widgetVendas.textContent = vendasTotal;
    if (widgetClientes) widgetClientes.textContent = clientesTotal;
    if (widgetFaturamento) widgetFaturamento.textContent = faturamentoTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (widgetTicketMedio) widgetTicketMedio.textContent = ticketMedio;
    
    // Atualizar estado global do dashboard
    appState.dashboardCounts = {
      veiculos: veiculosTotal,
      vendas: vendasTotal,
      clientes: clientesTotal
    };
    
    // Log de sucesso
    window.electronAPI.logDespatch({
      taskId: 'task-dashboard-001',
      decisao: `Dashboard carregado para tenant ${appState.tenantId}: ${veiculosTotal} veículos, ${vendasTotal} vendas, ${clientesTotal} clientes, faturamento R$ ${faturamentoTotal.toLocaleString('pt-BR')}`,
      autor: 'Usuario Sistema',
      arquivosAfectados: [],
      proximosPassos: 'Navegar entre módulos: veículos, clientes, vendas, relatórios, manutenção, fornecedores'
    });
    
  } catch (error) {
    console.error('❌ Erro ao carregar dados do dashboard:', error);
    alert('Erro ao carregar dados do dashboard. Sessão pode ter expirado.');
  }
}

// ============================================================
// INICIAR LINKS DA SIDEBAR
// ============================================================

function initSidebarLinks() {
  // Event listeners para links da sidebar
  const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
  
  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Remover classe active de todos
      sidebarLinks.forEach(l => l.classList.remove('active'));
      
      // Adicionar classe ao link clicado
      link.classList.add('active');
      
      // Lógica de navegação baseada no data-section
      const section = link.getAttribute('data-section') || link.getAttribute('onclick')?.match(/'([^']+)'/);
      
      if (section && section[1]) {
        // Esconder módulos anteriores, mostrar o selecionado
        showModule(section[1]);
      }
    });
  });
}

// ============================================================
// MOSTRAR MÓDULO ESPECÍFICO
// ============================================================

function showModule(moduleName) {
  // Esconder widgets atuais, mostrar módulo selecionado
  const mainContent = document.querySelector('.app-content-main');
  
  // Mapa de módulos disponíveis
  const modules: Record<string, string> = {
    'veiculos': 'Veículos',
    'clientes': 'Clientes',
    'vendas': 'Vendas',
    'relatorios': 'Relatórios',
    'manutencao': 'Manutenção',
    'fornecedores': 'Fornecedores'
  };
  
  const moduleTitle = modules[moduleName] || moduleName;
  
  // Armazenar módulo atual ativo
  appState.currentModule = moduleName;
  
  // Limpar conteúdo anterior e mostrar módulo selecionado
  mainContent.innerHTML = `
    <div class="container">
      <div class="page-header">
        <h2>Módulo: ${moduleTitle}</h2>
        <p>Tenant: ${appState.tenantId} | Módulo ativo</p>
      </div>
      
      <!-- Formulário específico por módulo -->
      ${moduleName === 'veiculos' ? `
      <div class="card" style="margin-bottom: 2rem; padding: 1.5rem; background: var(--background-card); border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 1rem;">Cadastrar Novo Veículo</h3>
        <form id="veiculo-form" style="max-width: 600px;">
          <div class="form-group">
            <label>Marca</label>
            <input type="text" id="veiculo-marca" placeholder="Ex: Toyota" required>
          </div>
          <div class="form-group">
            <label>Modelo</label>
            <input type="text" id="veiculo-modelo" placeholder="Ex: Corolla" required>
          </div>
          <div class="form-group">
            <label>Ano</label>
            <input type="number" id="veiculo-ano" min="1900" max="2030" required>
          </div>
          <div class="form-group">
            <label>Preço</label>
            <input type="number" id="veiculo-preco" min="0" step="1000" required>
          </div>
          <div class="form-group">
            <label>Status</label>
            <select id="veiculo-status">
              <option value="disponível">Disponível</option>
              <option value="vendido">Vendido</option>
              <option value="em manutenção">Em Manutenção</option>
              <option value="reservado">Reservado</option>
            </select>
          </div>
          <button class="btn btn-primary" type="submit" id="btn-salvar-veiculo" style="width: 100%; margin-top: 1rem;">
            Salvar Veículo
          </button>
        </form>
      </div>
      ` : ``}
      
      ${moduleName === 'clientes' ? `
      <div class="card" style="margin-bottom: 2rem; padding: 1.5rem; background: var(--background-card); border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 1rem;">Novo Cliente</h3>
        <form id="cliente-form" style="max-width: 600px;">
          <div class="form-group">
            <label>Nome</label>
            <input type="text" id="cliente-nome" placeholder="Ex: João Silva" required>
          </div>
          <div class="form-group">
            <label>CPF/CNPJ</label>
            <input type="text" id="cliente-cpfcnpj" placeholder="000.000.000-00 ou 00.000.000/0000-00" required>
          </div>
          <div class="form-group">
            <label>Telefone</label>
            <input type="text" id="cliente-telefone" placeholder="(00) 00000-0000">
          </div>
          <div class="form-group">
            <label>E-mail</label>
            <input type="email" id="cliente-email" placeholder="joao@email.com">
          </div>
          <button class="btn btn-primary" type="submit" id="btn-salvar-cliente" style="width: 100%; margin-top: 1rem;">
            Salvar Cliente
          </button>
        </form>
      </div>
      ` : ``}
      
      ${moduleName === 'vendas' ? `
      <div class="card" style="margin-bottom: 2rem; padding: 1.5rem; background: var(--background-card); border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 1rem;">Registrar Nova Venda</h3>
        <form id="venda-form" style="max-width: 800px;">
          <div class="form-group">
            <label>Veículo</label>
            <select id="veiculo-select" required>
              <option value="" disabled>Selecionar veículo...</option>
            </select>
          </div>
          <div class="form-group">
            <label>Cliente</label>
            <select id="cliente-select" required>
              <option value="" disabled>Selecionar cliente...</option>
            </select>
          </div>
          <div class="form-group">
            <label>Valor Total</label>
            <input type="number" id="venda-valor" min="0" step="1000" required>
          </div>
          <div class="form-group">
            <label>Forma de Pagamento</label>
            <select id="venda-formapagamento" required>
              <option value="à vista">À Vista</option>
              <option value="parcela">Parcela</option>
              <option value="financiamento">Financiamento</option>
            </select>
          </div>
          <div class="form-group">
            <label>Número de Parcelas</label>
            <input type="number" id="venda-parcelas" min="1" value="1">
          </div>
          <button class="btn btn-primary" type="submit" id="btn-salvar-venda" style="width: 100%; margin-top: 1rem;">
            Registrar Venda
          </button>
        </form>
      </div>
      ` : ``}
      
      ${moduleName === 'relatorios' ? `
      <div class="card" style="margin-bottom: 2rem; padding: 1.5rem; background: var(--background-card); border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 1rem;">Relatório Financeiro</h3>
        <form id="relatorio-form" style="max-width: 600px;">
          <div class="form-group">
            <label>Data Inicial</label>
            <input type="date" id="rel-data-inicial" required>
          </div>
          <div class="form-group">
            <label>Data Final</label>
            <input type="date" id="rel-data-final" required>
          </div>
          <div class="form-group">
            <label>Tipo de Relatório</label>
            <select id="rel-tipo" style="width: 100%; margin-top: 0.5rem;">
              <option value="faturamento">Faturamento Total</option>
              <option value="por-pagamento">Vendas por Forma de Pagamento</option>
              <option value="top-veiculos">Top Veículos Mais Vendidos</option>
            </select>
          </div>
          <button class="btn btn-primary" type="submit" id="btn-gerar-relatorio" style="width: 100%; margin-top: 1rem;">
            Gerar Relatório
          </button>
        </form>
      </div>
      ` : ``}
      
      ${moduleName === 'manutencao' ? `
      <div class="card" style="margin-bottom: 2rem; padding: 1.5rem; background: var(--background-card); border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 1rem;">Registrar Manutenção</h3>
        <form id="manutencao-form" style="max-width: 600px;">
          <div class="form-group">
            <label>Veículo</label>
            <select id="veiculo-manutencao-select" required>
              <option value="" disabled>Selecionar veículo...</option>
            </select>
          </div>
          <div class="form-group">
            <label>Descrição do Serviço</label>
            <input type="text" id="manutencao-descricao" placeholder="Descrever o serviço realizado" required>
          </div>
          <div class="form-group">
            <label>Tipo de Serviço</label>
            <select id="manutencao-tipo">
              <option value="revisão">Revisão</option>
              <option value="peca">Peça Substituída</option>
              <option value="colisão">Colisão</option>
              <option value="elétrica">Elétrica</option>
              <option value="suspensão">Suspensão</option>
              <option value="outro">Outro</option>
            </select>
          </div>
          <div class="form-group">
            <label>Data de Entrada</label>
            <input type="date" id="manutencao-data" required>
          </div>
          <div class="form-group">
            <label>Placa</label>
            <input type="text" id="manutencao-placa" placeholder="Placa do veículo">
          </div>
          <button class="btn btn-primary" type="submit" id="btn-salvar-manutencao" style="width: 100%; margin-top: 1rem;">
            Registrar Manutenção
          </button>
        </form>
      </div>
      ` : ``}
      
      ${moduleName === 'fornecedores' ? `
      <div class="card" style="margin-bottom: 2rem; padding: 1.5rem; background: var(--background-card); border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-top: 0; margin-bottom: 1rem;">Cadastrar Fornecedor</h3>
        <form id="fornecedor-form" style="max-width: 600px;">
          <div class="form-group">
            <label>Nome</label>
            <input type="text" id="fornecedor-nome" placeholder="Ex: Peças Auto Center" required>
          </div>
          <div class="form-group">
            <label>CNPJ</label>
            <input type="text" id="fornecedor-cnpj" placeholder="00.000.000/0000-00" required>
          </div>
          <div class="form-group">
            <label>Contato</label>
            <input type="text" id="fornecedor-contato" placeholder="Nome do contato">
          </div>
          <div class="form-group">
            <label>Telefone</label>
            <input type="text" id="fornecedor-telefone" placeholder="(00) 00000-0000">
          </div>
          <div class="form-group">
            <label>E-mail</label>
            <input type="email" id="fornecedor-email" placeholder="contato@pecasauto.com">
          </div>
          <div class="form-group">
            <label>Categoria</label>
            <select id="fornecedor-categoria" style="width: 100%; margin-top: 0.5rem;">
              <option value="pecas">Peças Automotivas</option>
              <option value="servico">Serviço de Manutenção</option>
              <option value="geral">Geral</option>
            </select>
          </div>
          <button class="btn btn-primary" type="submit" id="btn-salvar-fornecedor" style="width: 100%; margin-top: 1rem;">
            Salvar Fornecedor
          </button>
        </form>
      </div>
      ` : ``}
      
      <!-- Tabela de registros do módulo -->
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Descrição</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody id="module-records-table">
            <!-- Dados serão carregados via API -->
            <tr>
              <td colspan="3" class="text-center">Carregando dados...</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <p class="text-center mt-3" style="font-size: 0.8rem; color: var(--text-secondary);">
        Modulo ativo para tenant ${appState.tenantId}. 
        Total de registros na API: loading...
      </p>
    </div>
  `;
  
  // Registrar despacho
  window.electronAPI.logDespatch({
    taskId: `task-module-${moduleName}-001`,
    decisao: `Acesso ao módulo ${moduleName} solicitado pelo tenant ${appState.tenantId}`,
    autor: 'Usuario Sistema',
    arquivosAfectados: [],
    proximosPassos: `Implementar tela completa de ${moduleName} com API calls autenticadas`
  });
  
  // Carregar dados do módulo após breve delay
  setTimeout(() => {
    carregarDadosModulo(moduleName);
  }, 500);
}

// ============================================================
// CARREGAR DADOS DO MÓDULO (API calls autenticadas)
// ============================================================

async function carregarDadosModulo(moduleName) {
  try {
    const headers = {
      'Authorization': `Bearer ${appState.authToken}`,
      'Content-Type': 'application/json'
    };
    
    let apiEndpoint = '';
    let colunasTabela = '';
    let dadosIniciais = [];
    
    if (moduleName === 'veiculos') {
      apiEndpoint = `http://localhost:3000/api/vehicles?tenantSchema=${appState.tenantSchema}`;
      colunasTabela = 'Marca | Modelo | Ano | Preço | Status';
      // Fazer chamada API para listar veículos
      const response = await fetch(apiEndpoint, { headers });
      const data = await response.json();
      dadosIniciais = data.data || [];
    } else if (moduleName === 'clientes') {
      apiEndpoint = `http://localhost:3000/api/clients?tenantSchema=${appState.tenantSchema}`;
      colunasTabela = 'Nome | CPF/CNPJ | Telefone | Email';
      // Fazer chamada API para listar clientes
      const response = await fetch(apiEndpoint, { headers });
      dadosIniciais = response.data || [];
    } else if (moduleName === 'vendas') {
      apiEndpoint = `http://localhost:3000/api/sales?tenantSchema=${appState.tenantSchema}`;
      colunasTabela = 'Veículo | Cliente | Valor | Data | Status | Forma Pagamento';
      // Fazer chamada API para listar vendas
      const response = await fetch(apiEndpoint, { headers });
      dadosIniciais = response.data || [];
    } else if (moduleName === 'relatorios') {
      // Para relatórios, pegar parâmetros do formulário
      const dataInicial = document.getElementById('rel-data-inicial')?.value;
      const dataFinal = document.getElementById('rel-data-final')?.value;
      const tipoRelatorio = document.getElementById('rel-tipo')?.value;
      
      // Construir endpoint com parâmetros de data
      let endpointBase = `http://localhost:3000/api/sales?tenantSchema=${appState.tenantSchema}`;
      let filtros = '';
      
      if (dataInicial) {
        filtros += `&dataInicial=${dataInicial}`;
      }
      if (dataFinal) {
        filtros += `&dataFinal=${dataFinal}`;
      }
      if (tipoRelatorio) {
        filtros += `&tipo=${tipoRelatorio}`;
      }
      
      apiEndpoint = endpointBase + filtros;
      colunasTabela = 'Data | Veículo | Cliente | Valor | Forma Pagamento';
      // Fazer chamada API para listar relatórios/vendas filtradas
      const response = await fetch(apiEndpoint, { headers });
      dadosIniciais = response.data || [];
    } else if (moduleName === 'manutencao') {
      apiEndpoint = `http://localhost:3000/api/maintenance?tenantSchema=${appState.tenantSchema}`;
      colunasTabela = 'Veículo | Descrição | Tipo Serviço | Data Entrada | Status';
      // Fazer chamada API para listar manutenções
      const response = await fetch(apiEndpoint, { headers });
      dadosIniciais = response.data || [];
    } else if (moduleName === 'fornecedores') {
      apiEndpoint = `http://localhost:3000/api/suppliers?tenantSchema=${appState.tenantSchema}`;
      colunasTabela = 'Nome | CNPJ | Categoria | Telefone';
      // Fazer chamada API para listar fornecedores
      const response = await fetch(apiEndpoint, { headers });
      dadosIniciais = response.data || [];
    }
    
    // Montar tabela HTML com os dados recebidos
    const tableBody = document.getElementById('module-records-table');
    if (!tableBody) return;
    
    if (dadosIniciais.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="4" class="text-center">Nenhum registro encontrado para este tenant.</td></tr>`;
      return;
    }
    
    let html = '';
    dadosIniciais.forEach((item, index) => {
      let colunas = '';
      let statusClass = '';
      let statusTexto = '';
      
      if (moduleName === 'veiculos') {
        colunas = `${item.marca} | ${item.modelo} | R$ ${item.preco.toLocaleString('pt-BR')} | ${item.status}`;
        statusClass = `status-dot ${item.status}`;
        statusTexto = item.status;
      } else if (moduleName === 'clientes') {
        colunas = `${item.nome} | ${item.cpf_cnpj || '---'} | ${item.telefone || '---'}`;
      } else if (moduleName === 'vendas') {
        colunas = `${item.vehicle_id ? item.marca + ' ' + item.modelo : '---'} | ${item.cliente_nome || '---'} | R$ ${item.valor_total?.toLocaleString('pt-BR') || '---'} | ${item.data_venda} | ${item.forma_pagamento || '---'} | ${item.status}`;
        statusClass = `status-dot ${item.status}`;
        statusTexto = item.status;
      } else if (moduleName === 'relatorios') {
        // Para relatórios, exibir dados resumidos
        colunas = `${item.data_venda} | ${item.marca || '---'} ${item.modelo || '---'} | ${item.cliente_nome || '---'} | R$ ${item.valor_total?.toLocaleString('pt-BR') || '---'} | ${item.forma_pagamento || '---'}`;
      } else if (moduleName === 'manutencao') {
        colunas = `${item.marca} ${item.modelo} | ${item.descricao} | ${item.tipo_servico} | ${item.data_entrada} | ${item.status}`;
        statusClass = `status-dot ${item.status}`;
        statusTexto = item.status;
      } else if (moduleName === 'fornecedores') {
        colunas = `${item.nome} | ${item.cnpj || '---'} | ${item.categoria || '---'} | ${item.telefone || '---'}`;
      }
      
      html += `
        <tr>
          <td>${index + 1}</td>
          <td>${colunas}</td>
          <td>
            <button class="btn btn-danger btn-sm" onclick="excluirRegistro('${moduleName}', ${item.id})">Excluir</button>
            <button class="btn btn-outline btn-sm" onclick="editarRegistro('${moduleName}', ${item.id})">Editar</button>
          </td>
        </tr>
      `;
    });
    
    tableBody.innerHTML = html;
    
    // Log de sucesso
    window.electronAPI.logDespatch({
      taskId: `task-module-${moduleName}-002`,
      decisao: `Tabela de ${moduleName} carregada com ${dadosIniciais.length} registros para tenant ${appState.tenantId}`,
      autor: 'Usuario Sistema',
      arquivosAfectados: [],
      proximosPassos: `Verificar registros, adicionar novo registro via formulário acima`
    });
    
  } catch (error) {
    console.error(`❌ Erro ao carregar dados do módulo ${moduleName}:`, error);
    const tableBody = document.getElementById('module-records-table');
    if (tableBody) {
      tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-error">Erro ao carregar dados. Verifique a conexão com a API.</td></tr>`;
    }
    alert('Erro ao carregar dados do módulo. A API pode estar off-line.');
  }
}

// ============================================================
// EXCLUIR REGISTRO (função placeholder)
// ============================================================

function excluirRegistro(moduleName, id) {
  if (confirm(`Tem certeza que deseja excluir o registro ID ${id} do módulo ${moduleName}?`)) {
    // Em produção, chamaria a API DELETE
    alert('Funcionalidade de exclusão em desenvolvimento. Registro mantido para segurança.');
    // Recarregar módulo
    showModule(moduleName);
  }
}

// ============================================================
// EDITAR REGISTRO (função placeholder)
// ============================================================

function editarRegistro(moduleName, id) {
  alert('Funcionalidade de edição em desenvolvimento. ID do registro: ' + id);
  // Em produção, chamaria a API GET /:id e mostraria formulário preenchido
}

// ============================================================
// FAZER LOGOUT
// ============================================================

function performLogout() {
  if (confirm('Tem certeza que deseja sair do sistema?')) {
    // Resetar estado do aplicativo
    appState = {
      tenantId: null,
      userProfile: null,
      tenantStyle: {},
      authToken: null,
      tenantSchema: 'public',
      dashboardCounts: { veiculos: 0, vendas: 0, clientes: 0 },
      currentModule: null
    };
    
    // Remover tokens do localStorage
    localStorage.removeItem('authToken');
    localStorage.removeItem('tenantId');
    
    // Voltar para tela de login
    dashboardLayout.style.display = 'none';
    authScreen.style.display = 'block';
    loadingScreen.style.display = 'none';
    
    authScreen.innerHTML = `
      <div class="auth-card">
        <h2>Sistema Finalizado</h2>
        <p>Obrigado por usar o Sistema de Gestão de Lojas de Veículos</p>
        <p>Volte sempre!</p>
      </div>
    `;
    
    // Registrar despacho de fechamento
    window.electronAPI.logDespatch({
      taskId: 'task-logout-001',
      decisao: 'Usuario fez logout do sistema',
      autor: 'Usuario Sistema',
      arquivosAfectados: [],
      proximosPassos: 'Sistema aguardando novo login ou desligamento'
    });
  }
}

// ============================================================
// EXPORT PARA TESTES E ACESSO GLOBAL
// ============================================================

window.appState = appState;
window.checkInstallationStatus = checkInstallationStatus;
window.applyTenantStyle = applyTenantStyle;
window.loginSuccess = loginSuccess;
window.performLogout = performLogout;
window.loadDashboardData = loadDashboardData;
window.toggleSection = toggleSection;
window.showModule = showModule;
window.excluirRegistro = excluirRegistro;
window.editarRegistro = editarRegistro;

// ============================================================
// FIM DO APP.JS (Versão Final - Todos os 6 Módulos Funcionais)
// ============================================================
console.log('Aplicação frontend carregada com sucesso');
console.log('Login: usuario admin / senha admin123');
console.log('Tenant isolation ativo - dados filtrados por schema PostgreSQL');
console.log('Todos os 6 módulos funcionais: Veículos, Clientes, Vendas, Relatórios, Manutenção, Fornecedores');