/**
 * Backend API Entry Point
 * SaaS - Sistema de Gestão de Lojas de Veículos
 * 
 * Este módulo inicializa o servidor Express com todas as rotas necessárias
 * para a gestão de veículos, clientes, vendas e financeiro.
 * 
 * Arquitetura: Multi-tenant via schemas do PostgreSQL
 * Autenticação: JWT com tenant_id no payload
 */

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { createPostgreSQLPool } from './config/database.js';
import { setupAuthRoutes } from './routes/auth.js';
import { setupVehicleRoutes } from './routes/vehicles.js';
import { setupClientRoutes } from './routes/clients.js';
import { setupSaleRoutes } from './routes/sales.js';
import { setupDashboardRoutes } from './routes/dashboard.js';

// Inicializar app Express
const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globais
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Rotas de Autenticação
setupAuthRoutes(app, pool);

// Rotas de Veículos
setupVehicleRoutes(app, pool);

// Rotas de Clientes
setupClientRoutes(app, pool);

// Rotas de Vendas
setupSaleRoutes(app, pool);

// Rotas de Dashboard/Relatórios
setupDashboardRoutes(app, pool);

// Tratamento de erros global
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('⚠️ Erro não tratado:', err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Erro interno' : err.message,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req: express.Request, res: express.Response) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Inicialização do servidor
let server: any;

async function startServer() {
  try {
    server = app.listen(PORT, () => {
      console.log('========================================');
      console.log('🚀 Backend API rodando em http://localhost:' + PORT);
      console.log('📊 Ambiente: ' + (process.env.NODE_ENV || 'development'));
      console.log('========================================');
    });

    // Graceful shutdown
    const shutdown = async () => {
      console.log('🛑 Recebido sinal de shutdown...');
      try {
        if (server) {
          server.close(() => {
            console.log('📡 Servidor HTTP fechado');
          });
        }
        if (pool) {
          await pool.end();
          console.log('💾 Conexão de banco de dados encerrada');
        }
        process.exit(0);
      } catch (error) {
        console.error('❌ Erro durante shutdown:', error);
        process.exit(1);
      }
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    console.error('❌ Falha crítica ao iniciar servidor:', error);
    process.exit(1);
  }
}

startServer();
