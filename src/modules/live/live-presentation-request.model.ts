import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import type { LiveParticipant } from './live-participant.model.js'
import type { LiveSession } from './live-session.model.js'

export type PresentationRequestStatus = 'PENDING' | 'APPROVED' | 'DENIED'

export class LivePresentationRequest extends Model<InferAttributes<LivePresentationRequest>, InferCreationAttributes<LivePresentationRequest>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare participantId: string
  declare note: CreationOptional<string | null>
  declare status: CreationOptional<PresentationRequestStatus>
  declare reviewedBy: CreationOptional<string | null>
  declare reviewedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare participant?: NonAttribute<LiveParticipant>
  declare liveSession?: NonAttribute<LiveSession>

  static initModel(sequelize: Sequelize): typeof LivePresentationRequest {
    LivePresentationRequest.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      participantId: { type: DataTypes.UUID, allowNull: false, field: 'participant_id' },
      note: { type: DataTypes.STRING(500), allowNull: true },
      status: { type: DataTypes.ENUM('PENDING', 'APPROVED', 'DENIED'), allowNull: false, defaultValue: 'PENDING' },
      reviewedBy: { type: DataTypes.UUID, allowNull: true, field: 'reviewed_by' },
      reviewedAt: { type: DataTypes.DATE, allowNull: true, field: 'reviewed_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_presentation_requests', modelName: 'LivePresentationRequest', underscored: true })
    return LivePresentationRequest
  }

  toSafeJSON() {
    return { id: this.id, live_session_id: this.liveSessionId, participant_id: this.participantId,
      note: this.note, status: this.status, reviewed_by: this.reviewedBy,
      reviewed_at: this.reviewedAt, created_at: this.createdAt, participant: this.participant?.toSafeJSON() }
  }
}
