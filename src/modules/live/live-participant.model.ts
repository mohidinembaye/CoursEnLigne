import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import type { User } from '../users/user.model.js'
import type { LiveSession } from './live-session.model.js'

// Note: DB ENUM retains 'LEFT' for backwards schema compatibility without destructive migration,
// while application types only emit and handle WAITING | ADMITTED | DENIED.
export type LiveParticipantStatus = 'WAITING' | 'ADMITTED' | 'DENIED'

export class LiveParticipant extends Model<InferAttributes<LiveParticipant>, InferCreationAttributes<LiveParticipant>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare userId: CreationOptional<string | null>
  declare name: string
  declare email: string
  declare status: CreationOptional<LiveParticipantStatus>
  declare admittedAt: CreationOptional<Date | null>
  declare lastSeenAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare liveSession?: NonAttribute<LiveSession>
  declare user?: NonAttribute<User | null>

  static initModel(sequelize: Sequelize): typeof LiveParticipant {
    LiveParticipant.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
      name: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(190), allowNull: false },
      status: { type: DataTypes.ENUM('WAITING', 'ADMITTED', 'DENIED', 'LEFT'), allowNull: false, defaultValue: 'WAITING' },
      admittedAt: { type: DataTypes.DATE, allowNull: true, field: 'admitted_at' },
      lastSeenAt: { type: DataTypes.DATE, allowNull: true, field: 'last_seen_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_participants', modelName: 'LiveParticipant', underscored: true })
    return LiveParticipant
  }

  toSafeJSON() {
    return {
      id: this.id, live_session_id: this.liveSessionId, user_id: this.userId,
      name: this.name, status: this.status,
      admitted_at: this.admittedAt, last_seen_at: this.lastSeenAt,
      created_at: this.createdAt, updated_at: this.updatedAt,
    }
  }
}
