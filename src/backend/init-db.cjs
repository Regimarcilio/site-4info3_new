// Database initialization script for PostgreSQL
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'postgres',
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('Erro conectando ao banco:', err.message);
    return;
  }
  
  console.log('Conexão estabelecida');
  
  // Create the database and schemas
  const createDatabase = async () => {
    try {
      // Create the main database if not exists (using default postgres)
      await client.query(`CREATE DATABASE site4info3`);
      console.log('Database site4info3 criado');
      
      // Connect to the new database
      const newPool = new Pool({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: 'site4info3',
      });
      
      // Create schemas for tenants
      await newPool.query(`CREATE SCHEMA IF NOT EXISTS public`);
      await newPool.query(`CREATE SCHEMA IF NOT EXISTS tenant_1`);
      await newPool.query(`CREATE SCHEMA IF NOT EXISTS tenant_2`);
      
      // Create tables in public schema (for fallback)
      await newPool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          username VARCHAR(100) UNIQUE,
          password_hash VARCHAR(255),
          perfil ENUM('admin', 'vendedor', 'viewer') DEFAULT 'vendedor',
          tenant_id VARCHAR(50) DEFAULT 'public',
          criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      await newPool.query(`
        CREATE TABLE IF NOT EXISTS vehicles (
          id SERIAL PRIMARY KEY,
          marca VARCHAR(100) NOT NULL,
          modelo VARCHAR(100) NOT NULL,
          ano INTEGER CHECK (ano >= 1900 AND ano <= 2030),
          preco DECIMAL(12, 2) CHECK (preco > 0),
          status ENUM('disponível', 'vendido', 'em manutenção') DEFAULT 'disponível',
          criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      await newPool.query(`
        CREATE TABLE IF NOT EXISTS clients (
          id SERIAL PRIMARY KEY,
          nome VARCHAR(200) NOT NULL,
          cpf_cnpj VARCHAR(20) UNIQUE,
          telefone VARCHAR(30),
          email VARCHAR(150),
          criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      await newPool.query(`
        CREATE TABLE IF NOT EXISTS sales (
          id SERIAL PRIMARY KEY,
          vehicle_id INTEGER REFERENCES vehicles(id),
          client_id INTEGER REFERENCES clients(id),
          valor_total DECIMAL(12, 2) NOT NULL,
          forma_pagamento ENUM('à vista', 'parcela', 'financiamento') NOT NULL,
          data_venda TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          status ENUM('pending', 'completed') DEFAULT 'pending'
        )
      `);
      
      await newPool.query(`
        CREATE TABLE IF NOT EXISTS maintenance (
          id SERIAL PRIMARY KEY,
          veiculo_id INTEGER REFERENCES vehicles(id),
          descricao TEXT,
          tipo_servico ENUM('revisão', 'peca', 'colisão', 'elétrica', 'suspensão', 'outro') DEFAULT 'revisão',
          data_entrada DATE DEFAULT CURRENT_DATE,
          status ENUM('em andamento', 'concluído') DEFAULT 'em andamento',
          criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      await newPool.query(`
        CREATE TABLE IF NOT EXISTS suppliers (
          id SERIAL PRIMARY KEY,
          nome VARCHAR(200) NOT NULL,
          cnpj VARCHAR(20) UNIQUE,
          categoria ENUM('pecas', 'servico', 'geral') DEFAULT 'geral',
          criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      console.log('Tabelas e schemas inicializados com sucesso');
      release();
      // Exit process after init
      process.exit(0);
    } catch (err) {
      console.error('Erro ao inicializar banco:', err);
      release();
    }
  };
});

pool.on('error', (err) => {
  console.error('Erro no pool do PostgreSQL:', err);
  process.exit(1);
});
