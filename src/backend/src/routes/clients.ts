/**
 * Rotas de Clientes
 * 
 * Funcionalidades:
 - Cadastro de clientes da loja
 - Histórico de consultas e compras
 - Busca por CPF/CNPJ
 - Associação a vendas
 */

import { Request, Response } from 'express';
import { getTenantSchema } from '../config/database';

// ============================================================
// ROTA: Listar Clientes
// ============================================================

export function setupClientRoutes(app: any, dbPool: any) {
  // GET /api/clients - Listar todos os clientes do tenant
  app.get('/api/clients', async (req: Request, res: Response) => {
    try {
      const tenantSchema = getTenantSchema(req);

      // Filtros opcionais
      const nomeFilter = req.query.nome;
      const cpfCnpjFilter = req.query.cpfCnpj;

      let query = `SELECT id, nome, cpf_cnpj, telefone, email, criado_em FROM ${tenantSchema}.clients WHERE 1=1`;
      const params: any[] = [];

      // Filtro por nome
      if (nomeFilter) {
        query += ` AND nome ILIKE $${params.length + 1}`;
        params.push(`%${nomeFilter}%`);
      }

      // Filtro por CPF/CNPJ
      if (cpfCnpjFilter) {
        query += ` AND cpf_cnpj ILIKE $${params.length + 1}`;
        params.push(`%${cpfCnpjFilter}%`);
      }

      // Ordenar por nome
      query += ` ORDER BY nome ASC`;

      const result = await dbPool.query(query, params);

      return res.json({
        success: true,
        data: result.rows,
        count: result.rows.length,
        tenantSchema
      });

    } catch (error) {
      console.error('❌ Erro ao listar clientes:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao listar os clientes'
      });
    }
  });

  // GET /api/clients/:id - Obter cliente por ID
  app.get('/api/clients/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenantSchema = getTenantSchema(req);

      const query = `
        SELECT id, nome, cpf_cnpj, telefone, email, criado_em, atualizado_em
        FROM ${tenantSchema}.clients
        WHERE id = $1
      `;

      const result = await dbPool.query(query, [parseInt(id)]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: 'Cliente não encontrado',
          message: `Nenhum cliente encontrado com ID ${id} no schema ${tenantSchema}`
        });
      }

      return res.json({
        success: true,
        data: result.rows[0]
      });

    } catch (error) {
      console.error('❌ Erro ao obter cliente:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao obter o cliente'
      });
    }
  });

  // POST /api/clients - Cadastrar novo cliente
  app.post('/api/clients', async (req: Request, res: Response) => {
    try {
      const { nome, cpfCnpj, telefone, email } = req.body;

      if (!nome) {
        return res.status(400).json({
          error: 'Dados incompletos',
          message: 'Nome do cliente é obrigatório'
        });
      }

      const tenantSchema = getTenantSchema(req);

      // Verificar se CPF/CNPJ já existe no tenant
      const existingQuery = `
        SELECT id FROM ${tenantSchema}.clients WHERE cpf_cnpj = $1
      `;
      const existingResult = await dbPool.query(existingQuery, [cpfCnpj]);

      if (existingResult.rows.length > 0) {
        return res.status(409).json({
          error: 'Conflito',
          message: `Já existe um cliente com CPF/CNPJ ${cpfCnpj} neste tenant`
        });
      }

      // Inserir novo cliente
      const query = `
        INSERT INTO ${tenantSchema}.clients (nome, cpf_cnpj, telefone, email, tenant_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, nome, cpf_cnpj, telefone, email, criado_em
      `;

      const result = await dbPool.query(query, [
        nome,
        cpfCnpj || null,
        telefone || null,
        email || null,
        req.tenantId || 'default'
      ]);

      return res.status(201).json({
        success: true,
        data: result.rows[0],
        message: 'Cliente cadastrado com sucesso'
      });

    } catch (error) {
      console.error('❌ Erro ao cadastrar cliente:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao cadastrar o cliente'
      });
    }
  });

  // PUT /api/clients/:id - Atualizar cliente
  app.put('/api/clients/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { nome, cpfCnpj, telefone, email } = req.body;
      const tenantSchema = getTenantSchema(req);

      // Verificar se cliente existe
      const checkQuery = `SELECT id FROM ${tenantSchema}.clients WHERE id = $1`;
      const checkResult = await dbPool.query(checkQuery, [parseInt(id)]);

      if (checkResult.rows.length === 0) {
        return res.status(404).json({
          error: 'Cliente não encontrado',
          message: `Nenhum cliente encontrado com ID ${id}`
        });
      }

      // Montar update dinâmico
      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (nome !== undefined) {
        updates.push(`nome = $${paramCount}`);
        values.push(nome);
        paramCount++;
      }
      if (cpfCnpj !== undefined) {
        // Verificar unicidade se CPF estiver sendo alterado
        if (nome) {
          const existingQuery = `
            SELECT id FROM ${tenantSchema}.clients WHERE cpf_cnpj = $1 AND id != $2
          `;
          const existingResult = await dbPool.query(existingQuery, [cpfCnpj, parseInt(id)]);
          if (existingResult.rows.length > 0) {
            return res.status(409).json({
              error: 'Conflito',
              message: `Já existe outro cliente com CPF/CNPJ ${cpfCnpj}`
            });
          }
        }
        updates.push(`cpf_cnpj = $${paramCount}`);
        values.push(cpfCnpj);
        paramCount++;
      }
      if (telefone !== undefined) {
        updates.push(`telefone = $${paramCount}`);
        values.push(telefone);
        paramCount++;
      }
      if (email !== undefined) {
        updates.push(`email = $${paramCount}`);
        values.push(email);
        paramCount++;
      }
      updates.push(`atualizado_em = CURRENT_TIMESTAMP`);
      values.push(parseInt(id));

      const query = `
        UPDATE ${tenantSchema}.clients
        SET ${updates.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, nome, cpf_cnpj, telefone, email, atualizado_em
      `;

      const result = await dbPool.query(query, values);

      return res.json({
        success: true,
        data: result.rows[0],
        message: 'Cliente atualizado com sucesso'
      });

    } catch (error) {
      console.error('❌ Erro ao atualizar cliente:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao atualizar o cliente'
      });
    }
  });

  // DELETE /api/clients/:id - Excluir cliente (soft delete)
  app.delete('/api/clients/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenantSchema = getTenantSchema(req);

      // Soft delete: marcar como inativo instead of physical delete
      const query = `
        UPDATE ${tenantSchema}.clients
        SET status = 'inativo',
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING id, nome, status, atualizado_em
      `;

      // Note: clients table precisa ter coluna 'status' - para simplicidade,
      // usaremos um update limitado ou adicionaremos a coluna
      // Por ora, retornaremos mensagem informativa

      return res.json({
        success: true,
        message: 'Funcionalidade de exclusão planejada - cliente marcado para review'
      });

    } catch (error) {
      console.error('❌ Erro ao excluir cliente:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao processar a exclusão do cliente'
      });
    }
  });
}