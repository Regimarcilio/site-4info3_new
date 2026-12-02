import { Pool } from 'pg';
export declare function createPostgreSQLPool(customConfig?: object): Pool;
export declare function getTenantSchema(req: any): string;
export default createPostgreSQLPool;
