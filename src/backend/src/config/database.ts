/**
 * Configuração de Conexão ao PostgreSQL
 * 
 * Este módulo responsável por criar e exportar um pool de conexões
 * PostgreSQL com suporte a routing por tenant (schema).
 * 
 * Arquitetura Multi-tenant:
 - Cada tenant tem seu próprio schema no PostgreSQL (ex: tenant_001, tenant_002)
 - O schema é definido no payload do JWT e usado em todas as queries
 - Isolamento de dados garantido pelo PostgreSQL schema isolation
 */

import { Pool, PoolClient } from 'pg';

// ============================================================
// CONFIGURAÇÕES PADRÃIS
// ============================================================

const defaultConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'postgres',
  max: parseInt(process.env.DB_MAX_CONNECTIONS || '20'),
  idleTimeout: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
  connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '2000'),
};

// ============================================================
// CRIAR POOL DE CONEXÕES
// ============================================================

export function createPostgreSQLPool(customConfig?: object): Pool {
  const config = { ...defaultConfig, ...customConfig };

  const pool = new Pool(config);

  // Event listeners para monitoramento de conexões
  pool.on('connect', (client: PoolClient) => {
    console.log(`📡 Nova conexão estabelecida (total: ${pool.total})`);
  });

  pool.on('error', (err) => {
    console.error('❌ Erro no pool de conexões PostgreSQL:', err);
    process.exit(1);
  });

  pool.on('acquire', () => {
    console.log(`🔄 Conexão adquirida do pool`);
  });

  return pool;
}

// ============================================================
// EXTRAIR TENANT DO CONTEXTO DA REQUisição
// ============================================================

/**
 * Função para obter o schema do tenant baseado no request context
 * 
 * @param {object} req - Express request object
 * @returns {string} - Schema name no formato tenant_{id}
 * @description
 * - Extrai tenant_id do JWT payload (definido no middleware de auth)
 - Retorna `public` se nenhum tenant for identificado (fallback)
 - O schema é injetado em queries via replace ou prepared statements
 */
export function getTenantSchema(req: any): string {
  const tenantId = req.tenantId || req.query.tenantId || 'public';

  // Validar formato do schema
  if (!tenantId.match(/^tenant_\d+$/i) && tenantId !== 'public') {
    console.warn(`Schema inválido detectado: ${tenantId}, usando 'public' como fallback`);
    return 'public';
  }

  return `tenant_${tenantId.replace('tenant_', '')}`;
}

// ============================================================
// EXPORTES PADRÃOS
// ============================================================

export default createPostgreSQLPool;