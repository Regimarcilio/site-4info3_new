"use strict";
/**
 * Rotas de Manutenção de Veículos
 *
 * Funcionalidades:
 - Registrar veículo entrando em manutenção
 - Listar veículos em manutenção
 - Atualizar status da manutenção (em andamento, concluído, etc.)
 - Calcular tempo de manutenção
 */
import { authenticateToken } from '../routes/vehicles'; // Reutilizar middleware de auth
import moment from 'moment';
// ============================================================
// ROTA: Registrar Veículo em Manutenção
// ============================================================
export function setupMaintenanceRoutes(app, dbPool) {
    // POST /api/maintenance - Registrar veículo entrando em manutenção
    app.post('/api/maintenance', authenticateToken, async (req, res) => {
        try {
            const { veiculoId, descricaoServico, tipoServiculo, dataEntrada, placa } = req.body;
            if (!veiculoId || !descricaoServico) {
                return res.status(400).json({
                    error: 'Dados incompletos',
                    message: 'veiculoId, descricaoServico e tipoServico são obrigatórios'
                });
            }
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Verificar se veículo existe e está disponível (não já em manutenção)
            const vehicleCheck = `
        SELECT id, marca, modelo, status FROM ${tenantSchema}.vehicles WHERE id = $1
      `;
            const vehicleResult = await dbPool.query(vehicleCheck, [parseInt(veiculoId)]);
            if (vehicleResult.rows.length === 0) {
                return res.status(404).json({
                    error: 'Veículo não encontrado',
                    message: `Veículo ID ${veiculoId} não encontrado no schema ${tenantSchema}`
                });
            }
            if (vehicleResult.rows[0].status !== 'disponível') {
                return res.status(409).json({
                    error: 'Veículo já em manutenção',
                    message: `Veículo ${vehicleResult.rows[0].marca} ${vehicleResult.rows[0].modelo} já está em manutenção`
                });
            }
            // Definir tipo de manutenção
            let tipoServico = tipoServiculo;
            const tiposValidos = ['peca', 'revisão', 'colisão', 'elétrica', 'suspensão', 'outro'];
            if (tipoServico && tiposValidos.includes(tipoServico)) {
                // ok
            }
            else if (tipoServico) {
                tipoServico = 'outro';
            }
            else {
                tipoServico = 'revisão'; // Padrão
            }
            // Definir data de entrada
            const dataEntradaFormatada = dataEntrada ? moment(dataEntrada).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD');
            // Atualizar status do veículo para "em manutenção"
            const updateVehicleQuery = `
        UPDATE ${tenantSchema}.vehicles
        SET status = 'em manutenção',
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = $1
      `;
            await dbPool.query(updateVehicleQuery, [parseInt(veiculoId)]);
            // Inserir registro de manutenção no schema do tenant
            // Note: Precisamos garantir que a tabela 'maintenance' existe no schema
            // Para simplificação, vamos inserir em uma tabela genérica ou criar a tabela
            // Vamos usar um abordagem: inserir na mesma lógica mas em uma tabela separada
            const maintenanceQuery = `
        INSERT INTO ${tenantSchema}.maintenance (veiculo_id, descricao, tipo_servico, data_entrada, placa, status, criado_em, atualizado_em)
        VALUES ($1, $2, $3, $4, $5, 'em andamento', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, veiculo_id, descricao, tipo_servico, data_entrada, placa, status, criado_em
      `;
            const maintenanceResult = await dbPool.query(maintenanceQuery, [
                parseInt(veiculoId),
                descricaoServico,
                tipoServico,
                dataEntradaFormatada,
                placa || null
            ]);
            return res.status(201).json({
                success: true,
                data: maintenanceResult.rows[0],
                message: 'Veículo registrado em manutenção com sucesso'
            });
        }
        catch (error) {
            console.error('❌ Erro ao registrar manutenção:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao registrar a manutenção'
            });
        }
    });
    // GET /api/maintenance - Listar manutenções do tenant
    app.get('/api/maintenance', authenticateToken, async (req, res) => {
        try {
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            const query = `
        SELECT m.id, v.marca, v.modelo, m.descricao, m.tipo_servico, m.data_entrada, m.status, m.criado_em
        FROM ${tenantSchema}.maintenance m
        JOIN ${tenantSchema}.vehicles v ON m.veiculo_id = v.id
        ORDER BY m.data_entrada DESC
      `;
            const result = await dbPool.query(query);
            return res.json({
                success: true,
                data: result.rows,
                count: result.rows.length
            });
        }
        catch (error) {
            console.error('❌ Erro ao listar manutenções:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao listar as manutenções'
            });
        }
    });
    // GET /api/maintenance/:id - Obter manutenção por ID
    app.get('/api/maintenance/:id', authenticateToken, async (req, res) => {
        try {
            const { id } = req.params;
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            const query = `
        SELECT m.id, v.marca, v.modelo, m.descricao, m.tipo_servico, m.data_entrada, m.status, m.criado_em
        FROM ${tenantSchema}.maintenance m
        JOIN ${tenantSchema}.vehicles v ON m.veiculo_id = v.id
        WHERE m.id = $1
      `;
            const result = await dbPool.query(query, [parseInt(id)]);
            if (result.rows.length === 0) {
                return res.status(404).json({
                    error: 'Manutenção não encontrada',
                    message: `Nenhuma manutenção encontrada com ID ${id}`
                });
            }
            return res.json({
                success: true,
                data: result.rows[0]
            });
        }
        catch (error) {
            console.error('❌ Erro ao obter manutenção:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao obter os dados da manutenção'
            });
        }
    });
    // PUT /api/maintenance/:id - Atualizar status da manutenção
    app.put('/api/maintenance/:id', authenticateToken, async (req, res) => {
        try {
            const { id } = req.params;
            const { status, descricaoFinal, custo } = req.body;
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Verificar se manutenção existe
            const checkQuery = `SELECT id FROM ${tenantSchema}.maintenance WHERE id = $1`;
            const checkResult = await dbPool.query(checkQuery, [parseInt(id)]);
            if (checkResult.rows.length === 0) {
                return res.status(404).json({
                    error: 'Manutenção não encontrada',
                    message: `Nenhuma manutenção encontrada com ID ${id}`
                });
            }
            // Atualizar manutenção
            const updates = [];
            const values = [];
            let paramCount = 1;
            if (status) {
                updates.push(`status = $${paramCount}`);
                values.push(status);
                paramCount++;
            }
            if (descricaoFinal !== undefined) {
                updates.push(`descricao_final = $${paramCount}`);
                values.push(descricaoFinal);
                paramCount++;
            }
            if (custo !== undefined) {
                updates.push(`custo = $${paramCount}`);
                values.push(custo);
                paramCount++;
            }
            updates.push(`atualizado_em = CURRENT_TIMESTAMP`);
            values.push(parseInt(id));
            if (updates.length === 1) {
                return res.status(400).json({
                    error: 'Nenhum dado para atualizar',
                    message: 'Nenhum campo foi fornecido para atualização'
                });
            }
            const query = `
        UPDATE ${tenantSchema}.maintenance
        SET ${updates.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, veiculo_id, descricao, descricao_final, tipo_servico, data_entrada, status, custo, atualizado_em
      `;
            const result = await dbPool.query(query, values);
            // Se manutenção foi concluída, atualizar status do veículo para 'disponível'
            if (status === 'concluído' || status === 'concluido') {
                await dbPool.query(`UPDATE ${tenantSchema}.vehicles SET status = 'disponível', atualizado_em = CURRENT_TIMESTAMP WHERE id = $1`, [result.rows[0].veiculo_id]);
            }
            return res.json({
                success: true,
                data: result.rows[0],
                message: 'Manutenção atualizada com sucesso'
            });
        }
        catch (error) {
            console.error('❌ Erro ao atualizar manutenção:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao atualizar a manutenção'
            });
        }
    });
}
// Função auxiliar para getTenantSchema (reutilizar do database.ts)
function getTenantSchema(req) {
    return req.tenantSchema || 'public';
}
//# sourceMappingURL=maintenance.js.map