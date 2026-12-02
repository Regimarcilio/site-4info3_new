"use strict";
import { Pool } from 'pg';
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
export function createPostgreSQLPool(customConfig) {
    const config = { ...defaultConfig, ...customConfig };
    const pool = new Pool(config);
    pool.on('connect', (client) => {
        console.log(`📡 Nova conexão estabelecida`);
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
export function getTenantSchema(req) {
    const tenantId = req.tenantId || req.query.tenantId || 'public';
    if (!tenantId.match(/^tenant_\d+$/i) && tenantId !== 'public') {
        console.warn(`Schema inválido detectado: ${tenantId}, usando 'public' como fallback`);
        return 'public';
    }
    return `tenant_${tenantId.replace('tenant_', '')}`;
}
export default createPostgreSQLPool;
//# sourceMappingURL=database.js.map