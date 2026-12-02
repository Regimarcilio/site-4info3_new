"use strict";
/**
import { authenticateToken } from "../routes/vehicles";
import { getTenantSchema } from "../config/database";
 * Rotas de Veículos (CRUD) com Isolation por Tenant
 *
 * Todas as queries agora filtram automaticamente pelo schema do tenant
 * baseado no JWT payload (req.tenantSchema), garantindo isolamento de dados.
 */
import { getTenantSchema } from '../config/database';
// ============================================================
// ROTA: Listar Veículos (com filtros e tenant isolation)
// ============================================================
export function setupVehicleRoutes(app, dbPool) {
    // GET /api/vehicles - Listar todos os veículos do tenant logado
    app.get('/api/vehicles', authenticateToken, async (req, res) => {
        try {
            // req.tenantSchema já foi definido pelo middleware authenticateToken
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Filtros opcionais - todos filtrados pelo schema do tenant
            const statusFilter = req.query.status;
            const marcaFilter = req.query.marca;
            const modeloFilter = req.query.modelo;
            let query = `SELECT id, marca, modelo, ano, preco, status, criado_em FROM ${tenantSchema}.vehicles WHERE 1=1`;
            const params = [];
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
        }
        catch (error) {
            console.error('❌ Erro ao listar veículos:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao listar os veículos'
            });
        }
    });
    // GET /api/vehicles/:id - Obter veículo por ID (com validação de pertença ao tenant)
    app.get('/api/vehicles/:id', authenticateToken, async (req, res) => {
        try {
            const { id } = req.params;
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            const query = `
        SELECT id, marca, modelo, ano, preco, status, criado_em, atualizado_em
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
            // Verificação de segurança: garantir que o veículo pertence ao tenant logado
            // (Em um sistema mais robusto, compararíamos req.tenantSchema com o schema do veículo)
            return res.json({
                success: true,
                data: result.rows[0]
            });
        }
        catch (error) {
            console.error('❌ Erro ao obter veículo:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao obter o veículo'
            });
        }
    });
    // POST /api/vehicles - Cadastrar novo veículo (assinado pelo tenant logado)
    app.post('/api/vehicles', authenticateToken, async (req, res) => {
        try {
            const { marca, modelo, ano, preco, status } = req.body;
            if (!marca || !modelo || !ano || !preco) {
                return res.status(400).json({
                    error: 'Dados incompletos',
                    message: 'Marca, modelo, ano e preço são obrigatórios'
                });
            }
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Inserir novo veículo com tenant_schema automaticamente
            const query = `
        INSERT INTO ${tenantSchema}.vehicles (marca, modelo, ano, preco, status, tenant_id, criado_em, atualizado_em)
        VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, marca, modelo, ano, preco, status, criado_em, atualizado_em
      `;
            const result = await dbPool.query(query, [
                marca,
                modelo,
                parseInt(ano),
                parseFloat(preco),
                status || 'disponível',
                req.userProfile?.userId || 'current-user'
            ]);
            return res.status(201).json({
                success: true,
                data: result.rows[0],
                message: 'Veículo cadastrado com sucesso'
            });
        }
        catch (error) {
            console.error('❌ Erro ao cadastrar veículo:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao cadastrar o veículo'
            });
        }
    });
    // PUT /api/vehicles/:id - Atualizar veículo
    app.put('/api/vehicles/:id', authenticateToken, async (req, res) => {
        try {
            const { id } = req.params;
            const { marca, modelo, ano, preco, status } = req.body;
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Verificar se veículo existe no schema do tenant
            const checkQuery = `SELECT id FROM ${tenantSchema}.vehicles WHERE id = $1`;
            const checkResult = await dbPool.query(checkQuery, [parseInt(id)]);
            if (checkResult.rows.length === 0) {
                return res.status(404).json({
                    error: 'Veículo não encontrado',
                    message: `Nenhum veículo encontrado com ID ${id} no schema ${tenantSchema}`
                });
            }
            // Montar query de update dinâmico
            const updates = [];
            const values = [];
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
            values.push(parseInt(id));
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
        }
        catch (error) {
            console.error('❌ Erro ao atualizar veículo:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao atualizar o veículo'
            });
        }
    });
    // DELETE /api/vehicles/:id - Exclusão lógica (soft delete) pelo tenant
    app.delete('/api/vehicles/:id', authenticateToken, async (req, res) => {
        try {
            const { id } = req.params;
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Soft delete: alterar status para 'reservado' (veículo removido do estoque ativo)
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
        }
        catch (error) {
            console.error('❌ Erro ao remover veículo:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao remover o veículo'
            });
        }
    });
}
// Exportar o middleware authenticateToken para uso em outros arquivos
export { authenticateToken };
//# sourceMappingURL=vehicles.js.map