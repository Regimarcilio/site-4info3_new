// ============================================================
// APP.JS - Aplicação Frontend Principal
// ============================================================
// Sistema de Gestão de Lojas de Veículos - Electron .exe
// 
// Funcionalidades:
// - Tela de login com autenticação por tenant
// - Dashboard responsivo com KPIs
// - Gerenciamento de veículos, clientes, vendas
// - Personalização de estilo por tenant (branding)
// - Navegação entre módulos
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

// Estado da aplicação
let appState = {
  tenantId: null,
  userProfile: null,
  tenantStyle: {}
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
    
    // Aplicar estilo do tenant se disponível
    if (status.tenantStyle) {
      applyTenantStyle(status.tenantStyle);
    }
    
    // Fazer login automaticamente se houver apenas um tenant/usuário
    // Ou mostrar tela de login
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
  
  // Pré-preencher TENANT_ID se vier do parâmetro de linha de comando
  const urlParams = new URLSearchParams(window.location.search);
  const savedTenant = localStorage.getItem('lastTenantId');
  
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
  
  // Event handler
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
      arquivosAfectados: ['src/electron/dist/index.html'],
      proximosPassos: 'Sistema será reiniciado com configurações de tenant'
    });
    
    // Aplicar configurações e carregar aplicação
    applyTenantStyle({
      primaryColor: '#2D5A27',
      secondaryColor: '#3D8B40',
      logoUrl: null,
      faviconUrl: null,
      fontFamily: 'Roboto, sans-serif'
    });
    
    // Salvar tenant ID para future sessões
    localStorage.setItem('lastTenantId', tenantName);
    
    // Mudar para tela de login
    showLoginScreen();
  });
}

// ============================================================
// Tela de Login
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
      
      <div class="form-group">
        <label for="login-usuario">Usuário</label>
        <input type="text" id="login-usuario" placeholder="usuario">
      </div>
      
      <div class="form-group">
        <label for="login-senha">Senha</label>
        <input type="password" id="login-senha" placeholder="senha">
      </div>
      
      <button class="btn btn-primary" id="btn-login">Entrar no Sistema</button>
      
      <p class="mt-3" style="font-size: 0.8rem; color: var(--text-secondary);">
        Use 'admin' como usuário e a senha configurada durante o setup
      </p>
    </div>
  `;
  
  // Event handler para login
  document.getElementById('btn-login').addEventListener('click', () => {
    const usuario = document.getElementById('login-usuario').value.trim();
    const senha = document.getElementById('login-senha').value.trim();
    
    if (!usuario || !senha) {
      alert('Por favor, preencha usuário e senha');
      return;
    }
    
    // Simular login bem-sucedido para demonstração
    // Em produção, fazer chamando API de auth
    loginSuccess(usuario);
  });
}

// ============================================================
// LOGIN COM SUCESSO
// ============================================================

function loginSuccess(usuario) {
  // Esconder tela de login, mostrar dashboard
  authScreen.style.display = 'none';
  loadingScreen.style.display = 'none';
  dashboardLayout.style.display = 'flex';
  
  // Definir estado da aplicação
  appState.tenantId = 'tenant_001'; // Será vindo do JWT em produção
  appState.userProfile = { username: usuario, perfil: 'admin' };
  
  // Armazenar tenant ID global
  window.tenantIdAtual = appState.tenantId;
  
  // Carregar dashboard
  renderDashboard();
  
  // Registrar despacho
  window.electronAPI.logDespatch({
    taskId: 'task-login-001',
    decisao: `Usuario ${usuario} logado com sucesso`,
    autor: 'Usuario Sistema',
    arquivosAfectados: [],
    proximosPassos: 'Acessar módulos: estoque, clientes, vendas'
  });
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
            <a href="#" onclick="toggleSection('clientes')" onclick="toggleSection('clientes')">
              <ion-icon name="people-outline"></ion-icon>
              <span>Clientes</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('vendas')" onclick="toggleSection('vendas')">
              <ion-icon name="cart-outline"></ion-icon>
              <span>Vendas</span>
            </a>
          </li>
          <li>
            <a href="#" onclick="toggleSection('relatorios')" onclick="toggleSection('relatorios')">
              <ion-icon name="analytics-outline"></ion-icon>
              <span>Relatórios</span>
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
              <span>${appState.userProfile.perfil}</span>
            </div>
          </div>
        </header>
        
        <main class="app-content-main">
          <div class="dashboard-grid" id="dashboard-grid">
            <!-- Cards do dashboard serão carregados aqui -->
          </div>
          
          <div class="container" style="margin-top: 3rem;">
            <h2>Navegação Rápida</h2>
            <div class="row">
              <div class="col-md-6">
                <div class="dashboard-widget">
                  <h3>Veículos em Estoque</h3>
                  <div class="widget-value" id="widget-veiculos">Carregando...</div>
                  <div class="widget-label">Total de veículos disponíveis</div>
                </div>
              </div>
              <div class="col-md-6">
                <div class="dashboard-widget">
                  <h3>Total Vendas</h3>
                  <div class="widget-value" id="widget-vendas">Carregando...</div>
                  <div class="widget-label">Total de vendas (mês)</div>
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
}

// ============================================================
// CARREGAR DADOS DO DASHBOARD
// ============================================================

async function loadDashboardData() {
  try {
    // Simular chamadas API - em produção seriam fetch reais
    // Aqui apenas demonstramos o carregamento de dados
    
    // Mock de dados para demonstração
    const veiculosData = 12; // total de veículos
    const vendasData = 47; // total de vendas do mês
    
    // Atualizar UI
    const widgetVeiculos = document.getElementById('widget-veiculos');
    const widgetVendas = document.getElementById('widget-vendas');
    
    if (widgetVeiculos) widgetVeiculos.textContent = veiculosData;
    if (widgetVendas) widgetVendas.textContent = vendasData;
    
    // Carver os links da sidebar para funcionalidade
    initSidebarLinks();
    
  } catch (error) {
    console.error('Erro ao carregar dados do dashboard:', error);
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
      
      // Lógica simples de navegação baseada no href ou data-section
      const section = link.getAttribute('data-section') || link.getAttribute('onclick')?.match(/'([^']+)'/);
      
      if (section && section[1]) {
        // Em produção, carregar o módulo correspondente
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
  
  // Limpar conteúdo anterior
  mainContent.innerHTML = `
    <div class="container">
      <div class="page-header">
        <h2>Módulo: ${moduleName}</h2>
        <p>Funcionalidade em desenvolvimento</p>
      </div>
      <p class="text-center mt-5">
        <ion-icon name="information-circle" style="font-size: 3rem; color: var(--secondary-color);"></ion-icon>
      </p>
    </div>
  `;
  
  // Registrar despacho
  window.electronAPI.logDespatch({
    taskId: `task-module-${moduleName}-001`,
    decisao: `Acesso ao módulo ${moduleName} solicitado`,
    autor: 'Usuario Sistema',
    arquivosAfectados: [],
    proximosPassos: `Implementar tela de ${moduleName}`
  });
}

// ============================================================
// FAZER LOGOUT
// ============================================================

function performLogout() {
  // Confirmar logout
  if (confirm(' Tem certeza que deseja sair do sistema?')) {
    // Resetar estado do aplicativo
    appState = {
      tenantId: null,
      userProfile: null,
      tenantStyle: {}
    };
    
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
// EXPORT PARA TESTES UNITÁRIOS (se necessário)
// ============================================================

// Expor funções globalmente para facilitar testes no console
window.appState = appState;
window.checkInstallationStatus = checkInstallationStatus;
window.applyTenantStyle = applyTenantStyle;
window.loginSuccess = loginSuccess;
window.performLogout = performLogout;
window.loadDashboardData = loadDashboardData;

// ============================================================
// FIM DO APP.JS
// ============================================================
console.log('Aplicação frontend carregada com sucesso');
console.log('Para suporte técnico, consulte a documentação em docs/SRS.md');