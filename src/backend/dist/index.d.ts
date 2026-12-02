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
import { createPostgreSQLPool } from './config/database';
declare const app: import("express-serve-static-core").Express;
declare let dbPool: ReturnType<typeof createPostgreSQLPool>;
declare function initializeDatabase(): Promise<void>;
export { app, dbPool, initializeDatabase };
