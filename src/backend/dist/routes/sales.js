"use strict";
/**
import { authenticateToken } from "../routes/vehicles";
import { getTenantSchema } from "../config/database";
 * Rotas de Vendas com Isolation por Tenant
 *
 * Todas as operações de venda são automaticamente isoladas pelo schema
 * PostgreSQL definido no JWT payload via authenticateToken middleware.
 * Validação de disponibilidade de veículo ocorre dentro do schema do tenant.
 */
import { authenticateToken } from '../routes/vehicles'; // Reutilizar middleware de auth
import moment from 'moment';
// ============================================================
// ROTA: Registrar Nova Venda (com validação de tenant e veículo)
// ============================================================
export function setupSaleRoutes(app, dbPool) {
    // POST /api/sales - Registrar venda de veículo (assinado pelo tenant logado)
    app.post('/api/sales', authenticateToken, async (req, res) => {
        try {
            const { vehicleId, clientId, valorTotal, formaPagamento, numeroParcelas } = req.body;
            if (!vehicleId || !clientId || !valorTotal) {
                return res.status(400).json({
                    error: 'Dados incompletos',
                    message: 'vehicleId, clientId e valorTotal são obrigatórios'
                });
            }
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // === VALIDAÇÃO DE VEÍCULO NO SCHEMA DO TENANT ===
            // Verificar se veículo existe e está disponível NO schema do tenant logado
            const vehicleCheck = `
        SELECT id, marca, modelo, status, preco FROM ${tenantSchema}.vehicles WHERE id = $1
      `;
            const vehicleResult = await dbPool.query(vehicleCheck, [parseInt(vehicleId)]);
            if (vehicleResult.rows.length === 0) {
                return res.status(404).json({
                    error: 'Veículo não encontrado',
                    message: `Veículo ID ${vehicleId} não encontrado no schema ${tenantSchema}`
                });
            }
            if (vehicleResult.rows[0].status !== 'disponível') {
                return res.status(409).json({
                    error: 'Veículo indisponível',
                    message: `Veículo ${vehicleResult.rows[0].marca} ${vehicleResult.rows[0].modelo} não está disponível para venda (status: ${vehicleResult.rows[0].status})`
                });
            }
            // === VALIDAÇÃO DE CLIENTE NO SCHEMA DO TENANT ===
            const clientCheck = `
        SELECT id, nome FROM ${tenantSchema}.clients WHERE id = $1
      `;
            const clientResult = await dbPool.query(clientCheck, [parseInt(clientId)]);
            if (clientResult.rows.length === 0) {
                return res.status(404).json({
                    error: 'Cliente não encontrado',
                    message: `Cliente ID ${clientId} não encontrado no schema ${tenantSchema}`
                });
            }
            // Determinar forma de pagamento padronizada
            let pagamentoFormatado = formaPagamento;
            const formasValidas = ['à vista', 'parcela', 'financiamento'];
            if (formaPagamento && formasValidas.includes(formaPagamento)) {
                pagamentoFormatado = formaPagamento;
            }
            else if (formaPagamento) {
                pagamentoFormatado = formaPagamento.toLowerCase().replace(/ /g, ' ');
            }
            else {
                pagamentoFormatado = 'à vista'; // Padrão
            }
            // Calcular data da venda
            const dataVenda = moment().format('YYYY-MM-DD HH:mm:ss');
            // Inserir venda no schema do tenant (com tenant_id automaticamente)
            const saleQuery = `
        INSERT INTO ${tenantSchema}.sales (vehicle_id, client_id, valor_total, forma_pagamento, numero_parcelas, data_venda, status, criado_em, atualizado_em)
        VALUES ($1, $2, $3, $4, $5, $6, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, vehicle_id, client_id, valor_total, forma_pagamento, numero_parcelas, data_venda, status
      `;
            const saleResult = await dbPool.query(saleQuery, [
                parseInt(vehicleId),
                parseInt(clientId),
                parseFloat(valorTotal),
                pagamentoFormatado,
                numeroParcelas || null,
                dataVenda,
                'pending'
            ]);
            const sale = saleResult.rows[0];
            // Atualizar status do veículo para "vendido" NO schema do tenant
            const updateVehicleQuery = `
        UPDATE ${tenantSchema}.vehicles
        SET status = 'vendido',
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = $1
      `;
            await dbPool.query(updateVehicleQuery, [parseInt(vehicleId)]);
            // Gerar número de nota fiscal simplificada
            const nfNumber = `NF-${tenantSchema.replace('tenant_', '')}-${sale.id}-${moment().format('YYMMMDD')}`;
            return res.status(201).json({
                success: true,
                data: sale,
                noteNumber: nfNumber,
                message: 'Venda registrada com sucesso - veículo marcado como vendido'
            });
        }
        catch (error) {
            console.error('❌ Erro ao registrar venda:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao registrar a venda'
            });
        }
    });
    // GET /api/sales - Listar vendas do tenant logado (isoladas pelo schema)
    app.get('/api/sales', authenticateToken, async (req, res) => {
        try {
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            // Filtros opcionais
            const statusFilter = req.query.status;
            const dataInicial = req.query.dataInicial;
            const dataFinal = req.query.dataFinal;
            let query = `SELECT id, vehicle_id, client_id, valor_total, forma_pagamento, data_venda, status FROM ${tenantSchema}.sales WHERE 1=1`;
            const params = [];
            // Filtro por status
            if (statusFilter) {
                query += ` AND status = $${params.length + 1}`;
                params.push(statusFilter);
            }
            // Filtro por data inicial
            if (dataInicial) {
                query += ` AND data_venda >= $${params.length + 1}`;
                params.push(dataInicial);
            }
            // Filtro por data final
            if (dataFinal) {
                query += ` AND data_venda <= $${params.length + 1}`;
                params.push(dataFinal);
            }
            // Ordenar por data decrescente
            query += ` ORDER BY data_venda DESC`;
            // Limitar resultados
            const limit = parseInt(req.query.limit) || 50;
            query += ` LIMIT $${params.length + 1}`;
            params.push(limit);
            const result = await dbPool.query(query, params);
            return res.json({
                success: true,
                data: result.rows,
                count: result.rows.length,
                tenantSchema
            });
        }
        catch (error) {
            console.error('❌ Erro ao listar vendas:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao listar as vendas'
            });
        }
    });
    // GET /api/sales/:id - Obter detalhes da venda (isolados pelo tenant)
    app.get('/api/sales/:id', authenticateToken, async (req, res) => {
        try {
            const { id } = req.params;
            const tenantSchema = req.tenantSchema || getTenantSchema(req);
            const query = `
        SELECT s.id, s.vehicle_id, s.client_id, s.valor_total, s.forma_pagamento,
               s.numero_parcelas, s.data_venda, s.status,
               v.marca, v.modelo, v.ano, v.preco,
               c.nome as cliente_nome, c.cpf_cnpj as cliente_cpf_cnpj
        FROM ${tenantSchema}.sales s
        LEFT JOIN ${tenantSchema}.vehicles v ON s.vehicle_id = v.id
        LEFT JOIN ${tenantSchema}.clients c ON s.client_id = c.id
        WHERE s.id = $1
      `;
            const result = await dbPool.query(query, [parseInt(id)]);
            if (result.rows.length === 0) {
                return res.status(404).json({
                    error: 'Venda não encontrada',
                    message: `Nenhuma venda encontrada com ID ${id}`
                });
            }
            return res.json({
                success: true,
                data: result.rows[0]
            });
        }
        catch (error) {
            console.error('❌ Erro ao obter detalhes da venda:', error);
            return res.status(500).json({
                error: 'Erro interno',
                message: 'Ocorreu um erro ao obter os detalhes da venda'
            });
        }
    });
}
//# sourceMappingURL=sales.js.map