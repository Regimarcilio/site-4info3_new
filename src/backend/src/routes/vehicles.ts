/**
 * Rotas de Veículos (CRUD)
 * 
 * Funcionalidades:
 - Cadastro de veículos no estoque
 - Listagem de veículos com filtros
 - Atualização de status (disponível/vendido)
 - Exclusão lógica (soft delete)
 */

import { Request, Response } from 'express';
import { getTenantSchema } from '../config/database';

// ============================================================
// ROTA: Listar Veículos
// ============================================================

export function setupVehicleRoutes(app: any, dbPool: any) {
  // GET /api/vehicles - Listar todos os veículos do tenant
  app.get('/api/vehicles', async (req: Request, res: Response) => {
    try {
      const tenantSchema = getTenantSchema(req);

      // Query para listar veículos com filtros opcionais
      const statusFilter = req.query.status;
      const marcaFilter = req.query.marca;
      const modeloFilter = req.query.modelo;

      let query = `SELECT * FROM ${tenantSchema}.vehicles WHERE 1=1`;
      const params: any[] = [];

      // Aplicar filtro de status se fornecido
      if (statusFilter) {
        query += ` AND status = $${params.length + 1}`;
        params.push(statusFilter);
      }

      // Aplicar filtro de marca se fornecido
      if (marcaFilter) {
        query += ` AND marca ILIKE $${params.length + 1}`;
        params.push(`%${marcaFilter}%`);
      }

      // Aplicar filtro de modelo se fornecido
      if (modeloFilter) {
        query += ` AND modelo ILIKE $${params.length + 1}`;
        params.push(`%${modeloFilter}%`);
      }

      // Ordenar por ano decrescente
      query += ` ORDER BY ano DESC`;

      const result = await dbPool.query(query, params);

      return res.json({
        success: true,
        data: result.rows,
        count: result.rows.length,
        tenantSchema
      });

    } catch (error) {
      console.error('❌ Erro ao listar veículos:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao listar os veículos'
      });
    }
  });

  // GET /api/vehicles/:id - Obter veículo por ID
  app.get('/api/vehicles/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenantSchema = getTenantSchema(req);

      const query = `
        SELECT id, marca, modelo, ano, preco, status, criado_em
        FROM ${tenantSchema}.vehicles
        WHERE id = $1
      `;

      const result = await dbPool.query(query, [parseInt(id)]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: 'Veículo não encontrado',
          message: `Nenhum veículo encontrado com ID ${id} no schema ${tenantSchema}`
        });
      }

      return res.json({
        success: true,
        data: result.rows[0]
      });

    } catch (error) {
      console.error('❌ Erro ao obter veículo:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao obter o veículo'
      });
    }
  });

  // POST /api/vehicles - Cadastrar novo veículo
  app.post('/api/vehicles', async (req: Request, res: Response) => {
    try {
      const { marca, modelo, ano, preco, status } = req.body;

      if (!marca || !modelo || !ano || !preco) {
        return res.status(400).json({
          error: 'Dados incompletos',
          message: 'Marca, modelo, ano e preço são obrigatórios'
        });
      }

      const tenantSchema = getTenantSchema(req);

      // Inserir novo veículo
      const query = `
        INSERT INTO ${tenantSchema}.vehicles (marca, modelo, ano, preco, status, tenant_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, marca, modelo, ano, preco, status, criado_em
      `;

      const result = await dbPool.query(query, [
        marca,
        modelo,
        parseInt(ano),
        parseFloat(preco),
        status || 'disponível',
        req.tenantId || 'default'
      ]);

      return res.status(201).json({
        success: true,
        data: result.rows[0],
        message: 'Veículo cadastrado com sucesso'
      });

    } catch (error) {
      console.error('❌ Erro ao cadastrar veículo:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao cadastrar o veículo'
      });
    }
  });

  // PUT /api/vehicles/:id - Atualizar veículo
  app.put('/api/vehicles/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { marca, modelo, ano, preco, status } = req.body;
      const tenantSchema = getTenantSchema(req);

      // Verificar se veículo existe
      const checkQuery = `
        SELECT id FROM ${tenantSchema}.vehicles WHERE id = $1
      `;
      const checkResult = await dbPool.query(checkQuery, [parseInt(id)]);

      if (checkResult.rows.length === 0) {
        return res.status(404).json({
          error: 'Veículo não encontrado',
          message: `Nenhum veículo encontrado com ID ${id}`
        });
      }

      // Montar query de update dinâmico
      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (marca !== undefined) {
        updates.push(`marca = $${paramCount}`);
        values.push(marca);
        paramCount++;
      }
      if (modelo !== undefined) {
        updates.push(`modelo = $${paramCount}`);
        values.push(modelo);
        paramCount++;
      }
      if (ano !== undefined) {
        updates.push(`ano = $${paramCount}`);
        values.push(parseInt(ano));
        paramCount++;
      }
      if (preco !== undefined) {
        updates.push(`preco = $${paramCount}`);
        values.push(parseFloat(preco));
        paramCount++;
      }
      if (status !== undefined) {
        updates.push(`status = $${paramCount}`);
        values.push(status);
        paramCount++;
      }

      if (updates.length === 0) {
        return res.status(400).json({
          error: 'Nenhum dado para atualizar',
          message: 'Nenhum campo foi fornecido para atualização'
        });
      }

      updates.push(`atualizado_em = CURRENT_TIMESTAMP`);
      values.push(id);

      const query = `
        UPDATE ${tenantSchema}.vehicles
        SET ${updates.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, marca, modelo, ano, preco, status, criado_em, atualizado_em
      `;

      const result = await dbPool.query(query, values);

      return res.json({
        success: true,
        data: result.rows[0],
        message: 'Veículo atualizado com sucesso'
      });

    } catch (error) {
      console.error('❌ Erro ao atualizar veículo:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao atualizar o veículo'
      });
    }
  });

  // DELETE /api/vehicles/:id - Exclusão lógica (alterar status)
  app.delete('/api/vehicles/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenantSchema = getTenantSchema(req);

      // Soft delete: alterar status para 'reservado' ou 'archive'
      // Em vez de deletar fisicamente (que pode quebrar FKs)
      const query = `
        UPDATE ${tenantSchema}.vehicles
        SET status = 'reservado',
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING id, marca, modelo, status, atualizado_em
      `;

      const result = await dbPool.query(query, [parseInt(id)]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: 'Veículo não encontrado',
          message: `Nenhum veículo encontrado com ID ${id}`
        });
      }

      return res.json({
        success: true,
        data: result.rows[0],
        message: 'Veículo removido do estoque (status alterado para reservado)'
      });

    } catch (error) {
      console.error('❌ Erro ao remover veículo:', error);
      return res.status(500).json({
        error: 'Erro interno',
        message: 'Ocorreu um erro ao remover o veículo'
      });
    }
  });
}