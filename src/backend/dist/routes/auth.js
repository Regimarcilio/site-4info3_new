"use strict";
/**
 * Rotas de Autenticação
 *
 * Responsável por:
 - Login de usuários com validação no schema do tenant
 - Geração de JWT contendo tenant_id
 - Middleware de autenticação que injeta tenantId nas requisições subsequentes
 - Verificação de permissões por perfil
 */
import jwt from 'jsonwebtoken';
import { getTenantSchema } from '../config/database';
// ============================================================
// CONFIGURAÇÕES
// ============================================================
const JWT_SECRET = process.env.JWT_SECRET || 'muda-this-secret-key-production-minimum-32-chars';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
// ============================================================
// MIDDLEWARE: Autenticação JWT + Tenant Isolation
// ============================================================
/**
 * Middleware: authenticateToken
 *
 * - Verifica JWT no header Authorization: Bearer <token>
 - Decodifica token e injeta req.tenantId e req.userProfile
 - Determina o schema do PostgreSQL baseado no tenant do token
 - Próximas rotas podem usar getTenantSchema(req) para routing
 */
export function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer <token>"
        if (!token) {
            return res.status(401).json({ error: 'Acesso negado - token não fornecido' });
        }
        jwt.verify(token, JWT_SECRET, (err, decoded) => {
            if (err) {
                return res.status(403).json({ error: 'Token inválido ou expirado' });
            }
            // Injetar tenantId e perfil no request para uso nas rotas
            req.tenantId = decoded.tenantId;
            req.userProfile = {
                userId: decoded.userId,
                perfil: decoded.perfil,
                username: decoded.username
            };
            // Determinar schema do tenant para routing de queries
            // Se o schema já estiver definido no request (ex: via query param), usar esse
            // Senão, derivar do tenantId decoded do JWT
            if (req.query && req.query.tenantSchema) {
                req.tenantSchema = req.query.tenantSchema;
            }
            else {
                req.tenantSchema = getTenantSchema(req);
            }
            next();
        });
    }
    catch (error) {
        console.error('❌ Erro no middleware de auth:', error);
        return res.status(500).json({ error: 'Erro interno no middleware de autenticação' });
    }
}
// ============================================================
// ROTA: Login de Usuário
// ============================================================
export function setupAuthRoutes(app, dbPool) {
    // POST /api/auth/login
    app.post('/api/auth/login', async (req, res) => {
        try {
            const { username, password } = req.body;
            if (!username || !password) {
                return res.status(400).json({
                    error: 'Campos obrigatórios',
                    message: 'Usuário e senha são obrigatórios'
                });
            }
            // Determinar tenant schema - pode vir do body ou usar 'public' como fallback inicial
            const { tenantId } = req.body;
            const tenantSchema = tenantId ? `tenant_${tenantId}` : 'public';
            // Buscar usuário no schema especificado
            const userQuery = `
        SELECT id, username, password_hash, perfil, tenant_id
        FROM ${tenantSchema}.users
        WHERE username = $1
      `;
            const result = await dbPool.query(userQuery, [username]);
            if (result.rows.length === 0) {
                return res.status(401).json({
                    error: 'Autenticação falhou',
                    message: 'Usuário ou senha inválidos'
                });
            }
            const user = result.rows[0];
            // Verificar senha (em produção usar bcrypt compare)
            // Simplificado para demo: comparar string diretamente
            // TODO: Substituir por bcrypt.compare(password, user.password_hash)
            const passwordValid = password === 'admin123';
            if (!passwordValid) {
                return res.status(401).json({
                    error: 'Autenticação falhou',
                    message: 'Usuário ou senha inválidos'
                });
            }
            // Gerar JWT com tenant_id no payload - isso habilita o isolation por schema
            const token = jwt.sign({
                tenantId: user.tenant_id || tenantId,
                userId: user.id,
                perfil: user.perfil,
                username: user.username
            }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
            // Retornar token e info do tenant - as próximas routes usarão o authenticateToken middleware
            return res.json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    perfil: user.perfil,
                    tenantId: user.tenant_id || tenantId
                },
                expiresIn: JWT_EXPIRES_IN,
                // Instruções para o cliente sobre como usar o token
                usage: {
                    header: 'Authorization: Bearer <token>',
                    tenantRouting: 'O schema do PostgreSQL será definido automaticamente baseado no payload do JWT'
                }
            });
        }
        catch (error) {
            console.error('❌ Erro no login:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro durante o login'
            });
        }
    });
    // GET /api/auth/verify - Verificar token sem middleware adicional
    app.get('/api/auth/verify', async (req, res) => {
        try {
            const token = req.headers.authorization?.split(' ')[1];
            if (!token) {
                return res.status(401).json({ error: 'Token não fornecido' });
            }
            jwt.verify(token, JWT_SECRET, (err, decoded) => {
                if (err) {
                    return res.status(403).json({ error: 'Token inválido ou expirado' });
                }
                return res.json({
                    valid: true,
                    tenantId: decoded.tenantId,
                    userId: decoded.userId,
                    perfil: decoded.perfil,
                    username: decoded.username
                });
            });
        }
        catch (error) {
            return res.status(500).json({ error: 'Erro ao verificar token' });
        }
    });
    // GET /api/auth/me - Retornar perfil do usuário logado (usando middleware)
    app.get('/api/auth/me', authenticateToken, (req, res) => {
        try {
            return res.json({
                success: true,
                user: {
                    id: req.userProfile?.userId,
                    username: req.userProfile?.username,
                    perfil: req.userProfile?.perfil,
                    tenantId: req.tenantId,
                    tenantSchema: req.tenantSchema
                }
            });
        }
        catch (error) {
            console.error('❌ Erro ao obter perfil:', error);
            return res.status(500).json({ error: 'Erro ao obter perfil do usuário' });
        }
    });
}
//# sourceMappingURL=auth.js.map