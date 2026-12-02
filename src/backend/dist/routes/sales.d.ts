/**
import { authenticateToken } from "../routes/vehicles";
import { getTenantSchema } from "../config/database";
 * Rotas de Vendas com Isolation por Tenant
 *
 * Todas as operações de venda são automaticamente isoladas pelo schema
 * PostgreSQL definido no JWT payload via authenticateToken middleware.
 * Validação de disponibilidade de veículo ocorre dentro do schema do tenant.
 */
export declare function setupSaleRoutes(app: any, dbPool: any): void;
