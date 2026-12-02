/**
import { getTenantSchema } from "../config/database.js";
 * Rotas de Clientes com Isolation por Tenant
 *
 * Todas as operações de cliente são automaticamente isoladas pelo schema
 * PostgreSQL definido no JWT payload via authenticateToken middleware.
 */
export declare function setupClientRoutes(app: any, dbPool: any): void;
