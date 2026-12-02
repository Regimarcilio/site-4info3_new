/**
 * Rotas de Autenticação
 *
 * Responsável por:
 - Login de usuários com validação no schema do tenant
 - Geração de JWT contendo tenant_id
 - Middleware de autenticação que injeta tenantId nas requisições subsequentes
 - Verificação de permissões por perfil
 */
import { Request, Response, NextFunction } from 'express';
/**
 * Middleware: authenticateToken
 *
 * - Verifica JWT no header Authorization: Bearer <token>
 - Decodifica token e injeta req.tenantId e req.userProfile
 - Determina o schema do PostgreSQL baseado no tenant do token
 - Próximas rotas podem usar getTenantSchema(req) para routing
 */
export declare function authenticateToken(req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
export declare function setupAuthRoutes(app: any, dbPool: any): void;
