import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import type { LiveSession } from './live-session.model.js'
import type { LiveActivityResponse } from './live-activity-response.model.js'

export type LiveActivityType = 'QUIZ' | 'POLL' | 'WORD_CLOUD' | 'OPEN_QUESTION'
export type LiveActivityStatus = 'OPEN' | 'CLOSED'
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

export class LiveActivity extends Model<InferAttributes<LiveActivity>, InferCreationAttributes<LiveActivity>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare title: string
  declare prompt: string
  declare activityType: LiveActivityType
  declare options: CreationOptional<unknown[] | null>
  declare correctAnswer: CreationOptional<JsonValue>
  declare status: CreationOptional<LiveActivityStatus>
  declare openedAt: CreationOptional<Date | null>
  declare closedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare liveSession?: NonAttribute<LiveSession>
  declare responses?: NonAttribute<LiveActivityResponse[]>

  static initModel(sequelize: Sequelize): typeof LiveActivity {
    LiveActivity.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      title: { type: DataTypes.STRING(190), allowNull: false },
      prompt: { type: DataTypes.TEXT, allowNull: false },
      activityType: { type: DataTypes.ENUM('QUIZ', 'POLL', 'WORD_CLOUD', 'OPEN_QUESTION'), allowNull: false, field: 'activity_type' },
      options: { type: DataTypes.JSON, allowNull: true },
      correctAnswer: { type: DataTypes.JSON, allowNull: true, field: 'correct_answer' },
      status: { type: DataTypes.ENUM('OPEN', 'CLOSED'), allowNull: false, defaultValue: 'OPEN' },
      openedAt: { type: DataTypes.DATE, allowNull: true, field: 'opened_at' },
      closedAt: { type: DataTypes.DATE, allowNull: true, field: 'closed_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_activities', modelName: 'LiveActivity', underscored: true })
    return LiveActivity
  }

  toSafeJSON(includeAnswer = false) {
    return {
      id: this.id, live_session_id: this.liveSessionId, title: this.title, prompt: this.prompt,
      activity_type: this.activityType, options: this.options, status: this.status,
      ...(includeAnswer ? { correct_answer: this.correctAnswer } : {}),
      opened_at: this.openedAt, closed_at: this.closedAt, created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
