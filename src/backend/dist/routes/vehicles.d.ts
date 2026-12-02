/**
import { authenticateToken } from "../routes/vehicles";
import { getTenantSchema } from "../config/database";
 * Rotas de Veículos (CRUD) com Isolation por Tenant
 *
 * Todas as queries agora filtram automaticamente pelo schema do tenant
 * baseado no JWT payload (req.tenantSchema), garantindo isolamento de dados.
 */
export declare function setupVehicleRoutes(app: any, dbPool: any): void;
export { authenticateToken };
