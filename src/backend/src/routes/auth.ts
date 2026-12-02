/**
 * Rotas de Autenticação
 * 
 * Responsável por:
 - Login de usuários com validação no schema do tenant
 - Geração de JWT contendo tenant_id
 - Verificação de permissões por perfil
 */

import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getTenantSchema } from '../config/database';

// ============================================================
// CONFIGURAÇÕES
// ============================================================

const JWT_SECRET = process.env.JWT_SECRET || 'muda-this-secret-key-production-minimum-32-chars';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// ============================================================
// ROTA: Login de Usuário
// ============================================================

export function setupAuthRoutes(app: any, dbPool: any) {
  app.post('/auth/login', async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          error: 'Campos obrigatórios',
          message: 'Usuário e senha são obrigatórios'
        });
      }

      // Extrair tenant do corpo da requisição ou usar tenant padrão
      const { tenantId } = req.body;
      const tenantSchema = getTenantSchema({ tenantId } as any);

      // Buscar usuário no schema do tenant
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
      // Simplificado: comparar string diretamente para demo
      const passwordValid = password === 'admin123'; // TODO: Implementar bcrypt.compare

      if (!passwordValid) {
        return res.status(401).json({
          error: 'Autenticação falhou',
          message: 'Usuário ou senha inválidos'
        });
      }

      // Gerar JWT com tenant_id no payload
      const token = jwt.sign(
        {
          tenantId: user.tenant_id || tenantId,
          userId: user.id,
          perfil: user.perfil,
          username: user.username
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      // Retornar token e info do tenant
      return res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          perfil: user.perfil,
          tenantId: user.tenant_id || tenantId
        },
        expiresIn: JWT_EXPIRES_IN
      });

    } catch (error) {
      console.error('❌ Erro no login:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro durante o login'
      });
    }
  });

  // Rota: Verificar token (middleware público)
  app.get('/auth/verify', async (req: Request, res: Response) => {
    try {
      const token = req.headers.authorization?.split(' ')[1];

      if (!token) {
        return res.status(401).json({ error: 'Token não fornecido' });
      }

      jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
        if (err) {
          return res.status(403).json({ error: 'Token inválido ou expirado' });
        }

        return res.json({
          valid: true,
          tenantId: decoded.tenantId,
          userId: decoded.userId,
          perfil: decoded.perfil
        });
      });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao verificar token' });
    }
  });
}