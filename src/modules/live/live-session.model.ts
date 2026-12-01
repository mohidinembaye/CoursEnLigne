import { DataTypes, Model, type CreationOptional, type InferAttributes, type InferCreationAttributes, type NonAttribute, type Sequelize } from 'sequelize'
import type { User } from '../users/user.model.js'
import type { Course } from '../courses/course.model.js'
import type { LiveActivity } from './live-activity.model.js'
import type { LiveParticipant } from './live-participant.model.js'

export type LiveSessionStatus = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELLED'

export class LiveSession extends Model<InferAttributes<LiveSession>, InferCreationAttributes<LiveSession>> {
  declare id: CreationOptional<string>
  declare teacherId: string
  declare courseId: CreationOptional<string | null>
  declare title: string
  declare description: CreationOptional<string | null>
  declare slug: string
  declare scheduledAt: Date
  declare durationMinutes: number
  declare status: CreationOptional<LiveSessionStatus>
  declare isPublic: CreationOptional<boolean>
  declare requiresAuth: CreationOptional<boolean>
  declare roomName: CreationOptional<string | null>
  declare startedAt: CreationOptional<Date | null>
  declare endedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>
  declare teacher?: NonAttribute<User>
  declare course?: NonAttribute<Course | null>
  declare activities?: NonAttribute<LiveActivity[]>
  declare participants?: NonAttribute<LiveParticipant[]>

  static initModel(sequelize: Sequelize): typeof LiveSession {
    LiveSession.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      teacherId: { type: DataTypes.UUID, allowNull: false, field: 'teacher_id' },
      courseId: { type: DataTypes.UUID, allowNull: true, field: 'course_id' },
      title: { type: DataTypes.STRING(190), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
      scheduledAt: { type: DataTypes.DATE, allowNull: false, field: 'scheduled_at' },
      durationMinutes: { type: DataTypes.INTEGER, allowNull: false, field: 'duration_minutes' },
      status: { type: DataTypes.ENUM('SCHEDULED', 'LIVE', 'ENDED', 'CANCELLED'), allowNull: false, defaultValue: 'SCHEDULED' },
      isPublic: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_public' },
      requiresAuth: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'requires_auth' },
      roomName: { type: DataTypes.STRING(160), allowNull: true, field: 'room_name' },
      startedAt: { type: DataTypes.DATE, allowNull: true, field: 'started_at' },
      endedAt: { type: DataTypes.DATE, allowNull: true, field: 'ended_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_sessions', modelName: 'LiveSession', underscored: true })
    return LiveSession
  }

  toSafeJSON() {
    return {
      id: this.id, teacher_id: this.teacherId, course_id: this.courseId, title: this.title,
      description: this.description, slug: this.slug, scheduled_at: this.scheduledAt,
      duration_minutes: this.durationMinutes, status: this.status, is_public: this.isPublic,
      requires_auth: this.requiresAuth,
      room_name: this.roomName, started_at: this.startedAt, ended_at: this.endedAt,
      teacher: this.teacher ? { name: this.teacher.name } : undefined,
      course: this.course?.toSafeJSON(),
      created_at: this.createdAt, updated_at: this.updatedAt,
    }
  }
}
