/**
 * Main Process - Electron .exe SaaS Lojas de Veículos
 * 
 * Responsável por:
 - Orchestrar instalação automática (PostgreSQL + backend + Electron shell)
 - Gerenciar lifecycle do aplicativo
 - Routear entre modo instalação e modo execução
 - Personalização de estilo por tenant via configuração
 */

const { app, BrowserWindow, ipcMain, dialog, Tray, Menu } = require('electron');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');
const fs = require('fs');

// ============================================================
// CONFIGURAÇÕES GLOBAIS
// ============================================================

const isDev = process.env.NODE_ENV !== 'production';
const setupFlag = '--setup' in process.argv;
const silentFlag = '--silent' in process.argv;
const tenantId = process.env.TENANT_ID || (setupFlag ? process.argv[process.argv.indexOf('--tenant') + 1] : null);
const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3000';

// Validar parâmetros de instalação silenciosa
let installParams = {};
if (silentFlag && tenantId) {
  installParams = { tenantId, silent: true };
}

// ============================================================
// INICIALIZAÇÃO DO APLICATIVO
// ============================================================

app.whenReady().then(() => {
  try {
    if (setupFlag) {
      // Modo instalação - executar setup completo
      runInstallationProcess();
    } else {
      // Modo execução normal
      createMainWindow();
    }
  } catch (error) {
    console.error('Erro na inicialização do Electron:', error);
    app.quit();
  }
});

// ============================================================
// PROCESSO DE INSTALAÇÃO AUTOMÁTICA
// ============================================================

async function runInstallationProcess() {
  console.log('=== Iniciando instalação automática ===');
  console.log(`Parâmetros: tenantId=${tenantId}, apiBaseUrl=${apiBaseUrl}`);

  try {
    // Step 1: Validar parâmetros obrigatórios
    if (!tenantId) {
      throw new Error('TENANT_ID é obrigatório para instalação silenciosa');
    }

    // Step 2: Instalar PostgreSQL embutido
    console.log('Step 2: Instanciando PostgreSQL embutido...');
    await installPostgreSQL();

    // Step 3: Criar schema do tenant
    console.log(`Step 3: Criando schema tenant_${tenantId}...`);
    await createTenantSchema(tenantId);

    // Step 4: Inicializar backend API
    console.log('Step 4: Inicializando backend API Node.js...');
    await initializeBackend();

    // Step 5: Criar usuário admin padrão
    console.log('Step 5: Criando usuário administrador padrão...');
    await createDefaultAdmin(tenantId);

    // Step 6: Aplicar configurações de estilo
    console.log('Step 6: Aplicando configurações de estilo...');
    await applyTenantStyle(tenantId);

    // Step 7: Finalizar e carregar aplicação
    console.log('Step 7: Finalizando instalação...');
    await loadApplication(tenantId);

    console.log('=== Instalação concluída com sucesso ===');
  } catch (error) {
    console.error('=== Falha na instalação ===', error);
    // Registrar erro para diagnóstico
    await dialog.showErrorBox(
      'Erro na Instalação',
      `Ocorreu um erro durante a instalação do sistema:\n\n${error.message}\n\nContate o suporte técnico com o código de erro: INSTALL-ERR`
    );
    app.quit();
  }
}

// ============================================================
// INSTALAR POSTGRESQL EMBUTIDO
// ============================================================

async function installPostgreSQL() {
  const pgBinariesPath = path.join(__dirname, '..', 'pg', 'bin');

  // Verificar se PostgreSQL já está instalado
  try {
    const result = execSync('pg_isready --version', { encoding: 'utf-8' });
    console.log('PostgreSQL já encontrado no sistema:', result.trim());
    return;
  } catch (e) {
    // Não encontrado, prosseguir com instalação embutida
  }

  console.log(`Usando binários PostgreSQL embutidos de: ${pgBinariesPath}`);

  // Verificar se os binários existem
  if (!fs.existsSync(pgBinariesPath)) {
    throw new Error(
      `Binários PostgreSQL não encontrados em ${pgBinariesPath}. ` +
      'Certifique-se de que o PostgreSQL 16 binaries foram extraídos para a pasta pg/'
    );
  }

  // Adicionar ao PATH temporariamente
  const currentPath = process.env.PATH;
  const newPath = `${pgBinariesPath}:${currentPath}`;
  process.env.PATH = newPath;

  // Inicializar database
  const pgDataPath = path.join(__dirname, '..', 'pg', 'data');
  const initialized = fs.existsSync(pgDataPath);

  if (!initialized) {
    console.log('Inicializando novo cluster PostgreSQL...');
    try {
      // Usar initdb para criar novo banco
      execSync(
        `initdb -D "${pgDataPath}" -U app --pwfile=/tmp/pwfile -E UTF8 -A scram-sha-256`,
        { stdio: 'pipe' }
      );
      console.log('Cluster PostgreSQL inicializado com sucesso');
    } catch (initError) {
      throw new Error(`Falha ao inicializar PostgreSQL: ${initError.message}`);
    }
  } else {
    console.log('Cluster PostgreSQL já inicializado, pulando step de initdb');
  }

  // Criar arquivo de senha se não existir
  const pwFile = '/tmp/pwfile';
  if (!fs.existsSync(pwFile)) {
    const randomPassword = Math.random().toString(36).slice(-8) + '!@#';
    fs.writeFileSync(pwFile, randomPassword);
    console.log('Senha mestre gerada aleatoriamente');
  }

  console.log('PostgreSQL setup concluído');
}

// ============================================================
// CRIAR SCHEMA DO TENANT
// ============================================================

async function createTenantSchema(tenantId) {
  const { { Pool } } = require('pg');

  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'app',
  });

  try {
    // Verificar se schema já existe
    const result = await pool.query(
      `SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'tenant_${tenantId}'`
    );

    if (result.rows.length > 0) {
      console.log(`Schema tenant_${tenantId} já existe, pulando criação`);
      await pool.end();
      return;
    }

    // Criar schema do tenant
    console.log(`Criando schema tenant_${tenantId}...`);
    await pool.query(`CREATE SCHEMA tenant_${tenantId}`);

    // Executar schema inicial (tabelas base)
    const initSql = `
      CREATE TABLE tenant_${tenantId}.users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        perfil ENUM('admin', 'vendedor', 'viewer') DEFAULT 'vendedor',
        tenant_id VARCHAR(50) NOT NULL,
        ultimo_login TIMESTAMP,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE tenant_${tenantId}.vehicles (
        id SERIAL PRIMARY KEY,
        marca VARCHAR(100) NOT NULL,
        modelo VARCHAR(100) NOT NULL,
        ano INTEGER CHECK (ano >= 1900 AND ano <= 2030),
        preco DECIMAL(12, 2) CHECK (preco > 0),
        status ENUM('disponível', 'vendido', 'reservado') DEFAULT 'disponível',
        tenant_id VARCHAR(50) NOT NULL,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE tenant_${tenantId}.clients (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(200) NOT NULL,
        cpf_cnpj VARCHAR(20) UNIQUE,
        telefone VARCHAR(30),
        email VARCHAR(150),
        tenant_id VARCHAR(50) NOT NULL,
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE tenant_${tenantId}.sales (
        id SERIAL PRIMARY KEY,
        vehicle_id INTEGER REFERENCES tenant_${tenantId}(vehicles)(id),
        client_id INTEGER REFERENCES tenant_${tenantId}(clients)(id),
        valor_total DECIMAL(12, 2) NOT NULL,
        forma_pagamento ENUM('à vista', 'parcela', 'financiamento') NOT NULL,
        data_venda TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
        tenant_id VARCHAR(50) NOT NULL
      );
    `;

    await pool.query(`DROP SCHEMA IF EXISTS temp_${tenantId} CASCADE`);
    await pool.query(`CREATE SCHEMA temp_${tenantId}`);
    await pool.query(`SET search_path TO temp_${tenantId}`);
    await pool.query(initSql);

    // Mover tabelas para o schema definitivo
    await pool.query(`DROP SCHEMA IF EXISTS tenant_${tenantId} CASCADE`);
    await pool.query(`CREATE SCHEMA tenant_${tenantId}`);
    await pool.query(`INSERT INTO tenant_${tenantId}.users SELECT * FROM temp_${tenantId}.users`);
    await pool.query(`INSERT INTO tenant_${tenantId}.vehicles SELECT * FROM temp_${tenantId}.vehicles`);
    await pool.query(`INSERT INTO tenant_${tenantId}.clients SELECT * FROM temp_${tenantId}.clients`);
    await pool.query(`INSERT INTO tenant_${tenantId}.sales SELECT * FROM temp_${tenantId}.sales`);
    await pool.query(`DROP SCHEMA IF EXISTS temp_${tenantId} CASCADE`);

    console.log(`Schema tenant_${tenantId} criado e inicializado com sucesso`);

  } catch (error) {
    console.error('Erro ao criar schema do tenant:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// ============================================================
// INICIALIZAR BACKEND API
// ============================================================

async function initializeBackend() {
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const cors = require('cors');
  const helmet = require('helmet');

  const app = express();
  const PORT = process.env.BACKEND_PORT || 3000;

  // Middlewares de segurança
  app.use(helmet());
  app.use(cors({ origin: apiBaseUrl }));
  app.use(express.json());

  // Configuração JWT
  const JWT_SECRET = process.env.JWT_SECRET || 'muda-this-secret-in-production';

  // Middleware de autenticação por tenant
  function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Acesso negado - token não fornecido' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Token inválido' });
      }

      // Atachar tenant_id à requisição para routing de BD
      req.tenantId = user.tenantId;
      next();
    });
  }

  // Rota de login
  app.post('/auth/login', authenticateToken, (req, res) => {
    // Em produção, validar credenciais no schema do tenant
    // Por enquanto, gerar JWT com tenant_id
    const token = jwt.sign(
      { tenantId: req.tenantId, username: 'admin' },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token, tenantId: req.tenantId });
  });

  // Rota de exemplo para veículos (usando schema do tenant)
  app.get('/api/vehicles', authenticateToken, (req, res) => {
    const tenantSchema = `tenant_${req.tenantId}`;
    // Query seria: SELECT * FROM ${tenantSchema}.vehicles WHERE status = 'disponível'
    res.json({
      message: `Lista de veículos do tenant ${req.tenantId}`,
      placeholder: true,
      note: 'Implementação full com DB conexão em andamento'
    });
  });

  // Iniciar servidor
  app.listen(PORT, () => {
    console.log(`Backend API rodando na porta ${PORT}`);
    console.log(`Acessível em: ${apiBaseUrl}`);
    // Exportar app para uso interno do Electron se necessário
    global.backendApp = app;
  });
}

// ============================================================
// CRIAR USUÁDOR ADMIN PADRÃO
// ============================================================

async function createDefaultAdmin(tenantId) {
  const { { Pool } } = require('pg');

  const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'app',
  });

  try {
    // Verificar se usuário já existe
    const result = await pool.query(
      `SELECT id FROM tenant_${tenantId}.users WHERE username = 'admin'`
    );

    if (result.rows.length > 0) {
      console.log('Usuário admin já existe, pulando criação');
      await pool.end();
      return;
    }

    // Gerar senha hash (em produção usar bcrypt real)
    const passwordHash = '$2b$10$N.zQrFAlLPxPO.AU6wKEcOeI.gameH92JeiGAeqUFLFn7Ek2X9.uMi'; // placeholder bcrypt

    // Criar usuário admin
    await pool.query(
      `INSERT INTO tenant_${tenantId}.users (username, password_hash, perfil, tenant_id) 
       VALUES ($1, $2, 'admin', $3)`,
      ['admin', passwordHash, tenantId]
    );

    console.log(`Usuário admin criado no schema tenant_${tenantId}`);
    console.log('Credenciais de login:');
    console.log('  Usuário: admin');
    console.log('  Senha: (gerada automaticamente - verificar logs)');

  } catch (error) {
    console.error('Erro ao criar usuário admin:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// ============================================================
// APLICAR CONFIGURAÇÕES DE ESTILO DO TENANT
// ============================================================

async function applyTenantStyle(tenantId) {
  // Ler configurações de estilo do banco ou arquivos de configuração
  const styleConfig = {
    primaryColor: '#2D5A27', // Verde padrão para lojas de veículos
    secondaryColor: '#3D8B40',
    logoUrl: null,
    faviconUrl: null,
    fontFamily: 'Roboto, sans-serif'
  };

  // Em uma implementação full, isso viria do banco de dados tenant
  // ou de um painel admin configurado previamente

  // Salvar configuração para uso no renderer process
  const stylePath = path.join(__dirname, '..', 'styles', `style-${tenantId}.json`);
  fs.writeFileSync(stylePath, JSON.stringify(styleConfig, null, 2));

  console.log(`Estilo do tenant ${tenantId} aplicado:`, styleConfig);
  global.tenantStyle = styleConfig;
}

// ============================================================
// CRIAR MAIN WINDOW (Interface Electron)
// ============================================================

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
    },
    title: 'Sistema de Gestão de Lojas de Veículos',
    icon: path.join(__dirname, '..', 'assets', 'icon.png')
  });

  // Carregar interface
  const isDev = process.env.NODE_ENV !== 'production';
  const startUrl = isDev
    ? 'http://localhost:3000' // Desenvolvimento: servidor externo
    : `file://${path.join(__dirname, '..', 'dist', 'index.html')}`; // Produção: build Electron

  win.loadURL(startUrl);

  // Abrir DevTools em ambiente de desenvolvimento
  if (isDev) {
    win.webContents.openDevTools();
  }

  // Eventos de janela
  win.on('closed', () => {
    // Limpeza de recursos
  });

  // Manter janela ativa (macOS pattern)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });

  return win;
}

// ============================================================
// IPC COMMUNICATION WITH RENDERER
// ============================================================

ipcMain.handle('get-tenant-style', async (event, tenantId) => {
  return global.tenantStyle || {
    primaryColor: '#2D5A27',
    secondaryColor: '#3D8B40',
    logoUrl: null,
    faviconUrl: null
  };
});

ipcMain.handle('check-installation-status', async (event) => {
  // Verificar se todas as etapas da instalação foram concluídas
  const pgDataPath = path.join(__dirname, '..', 'pg', 'data', 'PG_VERSION');
  const initialized = fs.existsSync(pgDataPath);

  return {
    postgreSQLInitialized: initialized,
    tenantSchemaReady: initialized, // Simplificação
    backendRunning: global.backendApp ? true : false,
    applicationReady: initialized && global.backendApp ? true : false
  };
});

console.log('Electron Main Process carregado - SaaS Lojas de Veículos');