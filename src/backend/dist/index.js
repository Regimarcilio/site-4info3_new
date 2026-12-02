"use strict";
/**
 * Backend API Entry Point
 * SaaS - Sistema de Gestão de Lojas de Veículos
 *
 * Este módulo inicializa o servidor Express com todas as rotas necessárias
 * para a gestão de veículos, clientes, vendas e financeiro.
 *
 * Arquitetura: Multi-tenant via schemas do PostgreSQL
om/a import { setupAuthRoutes } from "./routes/auth";
 */
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { createPostgreSQLPool } from './config/database';
import { setupAuthRoutes } from './routes/auth';
import { setupVehicleRoutes } from './routes/vehicles';
import { setupClientRoutes } from './routes/clients';
import { setupSaleRoutes } from './routes/sales';
import { setupDashboardRoutes } from './routes/dashboard';
// Inicializar app Express
const app = express();
const PORT = process.env.PORT || 3000;
// Middlewares globais
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
// ============================================================
// CONFIGURAÇÃO DO BANCO DE DADOS
// ============================================================
let dbPool;
async function initializeDatabase() {
    try {
        dbPool = createPostgreSQLPool();
        await dbPool.connect();
        console.log('✅ Banco de dados conectado com sucesso');
        // Verificar/criar schemas dos tenants durante o initialization
        // Isso roda apenas uma vez ou quando novos tenants são adicionados
        console.log('🔧 Verificando schemas dos tenants durante init...');
    }
    catch (error) {
        console.error('❌ Falha ao conectar ao banco de dados:', error);
        process.exit(1);
    }
}
// ============================================================
// ROTAS DA API
// ============================================================
// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        tenant: req.tenantId || 'global'
    });
});
// Rotas de Autenticação
setupAuthRoutes(app, dbPool);
// Rotas de Tenant/Configuração
// Rotas de Veículos
setupVehicleRoutes(app, dbPool);
// Rotas de Clientes
setupClientRoutes(app, dbPool);
// Rotas de Vendas
setupSaleRoutes(app, dbPool);
// Rotas de Dashboard/Relatórios
setupDashboardRoutes(app, dbPool);
// ============================================================
// TRATAMENTO DE ERROS GLOBAL
// ============================================================
app.use((err, req, res, next) => {
    console.error('⚠️ Erro não tratado:', err.stack);
    res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'production' ? 'Erro interno' : err.message,
        timestamp: new Date().toISOString()
    });
});
// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
});
// ============================================================
// INICIALIZAÇÃO DO SERVIDOR
// ============================================================
let server;
async function startServer() {
    try {
        // Inicializar banco de dados primeiro
        await initializeDatabase();
        // Iniciar servidor HTTP
        server = app.listen(PORT, () => {
            console.log(`========================================`);
            console.log(`🚀 Backend API rodando em http://localhost:${PORT}`);
            console.log(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`);
            console.log(`========================================`);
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
                if (dbPool) {
                    await dbPool.end();
                    console.log('💾 Conexão de banco de dados encerrada');
                }
                process.exit(0);
            }
            catch (error) {
                console.error('❌ Erro durante shutdown:', error);
                process.exit(1);
            }
        };
        // Handle sinais de sistema
        process.on('SIGTERM', shutdown);
        process.on('SIGINT', shutdown);
    }
    catch (error) {
        console.error('❌ Falha crítica ao iniciar servidor:', error);
        process.exit(1);
    }
}
startServer();
export { app, dbPool, initializeDatabase };
//# sourceMappingURL=index.js.map