import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import type { LiveActivity } from './live-activity.model.js'
import type { LiveParticipant } from './live-participant.model.js'
import type { JsonValue } from './live-activity.model.js'

export class LiveActivityResponse extends Model<InferAttributes<LiveActivityResponse>, InferCreationAttributes<LiveActivityResponse>> {
  declare id: CreationOptional<string>
  declare activityId: string
  declare participantId: string
  declare answer: JsonValue
  declare isCorrect: CreationOptional<boolean | null>
  declare submittedAt: CreationOptional<Date>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare activity?: NonAttribute<LiveActivity>
  declare participant?: NonAttribute<LiveParticipant>

  static initModel(sequelize: Sequelize): typeof LiveActivityResponse {
    LiveActivityResponse.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      activityId: { type: DataTypes.UUID, allowNull: false, field: 'activity_id' },
      participantId: { type: DataTypes.UUID, allowNull: false, field: 'participant_id' },
      answer: { type: DataTypes.JSON, allowNull: false },
      isCorrect: { type: DataTypes.BOOLEAN, allowNull: true, field: 'is_correct' },
      submittedAt: { type: DataTypes.DATE, allowNull: false, field: 'submitted_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_activity_responses', modelName: 'LiveActivityResponse', underscored: true })
    return LiveActivityResponse
  }

  toSafeJSON() {
    return { id: this.id, activity_id: this.activityId, participant_id: this.participantId,
      answer: this.answer, is_correct: this.isCorrect, submitted_at: this.submittedAt,
      participant: this.participant?.toSafeJSON(), created_at: this.createdAt }
  }
}
