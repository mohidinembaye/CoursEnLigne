import { Sequelize, type Options } from 'sequelize'
import { env } from '../config/env.js'
import { logger } from '../config/logger.js'

const isPostgres = env.DB_DIALECT === 'postgres' || Boolean(env.DATABASE_URL?.startsWith('postgres'))
const dialect = isPostgres ? 'postgres' : 'mysql'

const sharedOptions: Options = {
  dialect,
  logging: env.DB_LOGGING ? (message) => logger.debug(message) : false,
  ...(env.DB_SSL
    ? {
        dialectOptions: {
          ssl: isPostgres ? { require: true, rejectUnauthorized: false } : { rejectUnauthorized: true },
        },
      }
    : {}),
  define: { underscored: true, timestamps: true },
  pool: {
    max: 10,
    min: env.NODE_ENV === 'test' ? 0 : 1,
    acquire: 30_000,
    idle: 60_000,
  },
}

export const sequelize = env.DATABASE_URL
  ? new Sequelize(env.DATABASE_URL, sharedOptions)
  : new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
      ...sharedOptions,
      host: env.DB_HOST,
      port: env.DB_PORT,
    })

export async function connectDatabase(): Promise<void> {
  await sequelize.authenticate()
  logger.info(isPostgres ? 'Connexion PostgreSQL établie.' : 'Connexion MySQL établie.')
}

export async function disconnectDatabase(): Promise<void> {
  await sequelize.close()
}
