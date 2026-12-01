import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import type { LiveSession } from './live-session.model.js'
import type { LiveParticipant } from './live-participant.model.js'

export class LiveEngagementEvent extends Model<InferAttributes<LiveEngagementEvent>, InferCreationAttributes<LiveEngagementEvent>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare participantId: CreationOptional<string | null>
  declare actorUserId: CreationOptional<string | null>
  declare eventType: string
  declare payload: CreationOptional<Record<string, unknown> | null>
  declare occurredAt: CreationOptional<Date>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare liveSession?: NonAttribute<LiveSession>
  declare participant?: NonAttribute<LiveParticipant | null>

  static initModel(sequelize: Sequelize): typeof LiveEngagementEvent {
    LiveEngagementEvent.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      participantId: { type: DataTypes.UUID, allowNull: true, field: 'participant_id' },
      actorUserId: { type: DataTypes.UUID, allowNull: true, field: 'actor_user_id' },
      eventType: { type: DataTypes.STRING(60), allowNull: false, field: 'event_type' },
      payload: { type: DataTypes.JSON, allowNull: true },
      occurredAt: { type: DataTypes.DATE, allowNull: false, field: 'occurred_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_engagement_events', modelName: 'LiveEngagementEvent', underscored: true })
    return LiveEngagementEvent
  }

  toSafeJSON() {
    return { id: this.id, live_session_id: this.liveSessionId, participant_id: this.participantId,
      actor_user_id: this.actorUserId, type: this.eventType, payload: this.payload,
      occurred_at: this.occurredAt, participant: this.participant?.toSafeJSON() }
  }
}
