require('dotenv').config()

const databaseUrl = process.env.DATABASE_URL || ''
const dialect = databaseUrl.startsWith('postgres')
  ? 'postgres'
  : (process.env.DB_DIALECT || 'mysql')

const common = {
  dialect,
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || (dialect === 'postgres' ? 5432 : 3306)),
  username: process.env.DB_USER || 'mohidine',
  password: process.env.DB_PASSWORD || 'motdepasse',
  database: process.env.DB_NAME || 'cours_en_ligne_auth',
  logging: false,
  ...(dialect === 'mysql' ? { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' } : {}),
  define: { underscored: true, timestamps: true },
}

const sslOptions = process.env.DB_SSL === 'true'
  ? {
      dialectOptions: {
        ssl: dialect === 'postgres'
          ? { require: true, rejectUnauthorized: false }
          : { rejectUnauthorized: true },
      },
    }
  : {}

module.exports = {
  development: common,
  test: { ...common, database: process.env.DB_TEST_NAME || 'cours_alygne_auth_test' },
  production: databaseUrl
    ? {
        use_env_variable: 'DATABASE_URL',
        dialect,
        logging: false,
        define: { underscored: true, timestamps: true },
        ...sslOptions,
      }
    : {
        ...common,
        ...sslOptions,
      },
}
