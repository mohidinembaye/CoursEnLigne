import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import type { User } from '../users/user.model.js'
import type { Course } from '../courses/course.model.js'
import type { LessonProgress } from './lesson-progress.model.js'

export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED'

export class CourseEnrollment extends Model<
  InferAttributes<CourseEnrollment>,
  InferCreationAttributes<CourseEnrollment>
> {
  declare id: CreationOptional<string>
  declare userId: string
  declare courseId: string
  declare status: CreationOptional<EnrollmentStatus>
  declare enrolledAt: CreationOptional<Date>
  declare completedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare user?: NonAttribute<User>
  declare course?: NonAttribute<Course>
  declare lessonProgress?: NonAttribute<LessonProgress[]>

  static initModel(sequelize: Sequelize): typeof CourseEnrollment {
    CourseEnrollment.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
        courseId: { type: DataTypes.UUID, allowNull: false, field: 'course_id' },
        status: {
          type: DataTypes.ENUM('ACTIVE', 'COMPLETED'),
          allowNull: false,
          defaultValue: 'ACTIVE',
          field: 'status',
        },
        enrolledAt: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
          field: 'enrolled_at',
        },
        completedAt: {
          type: DataTypes.DATE,
          allowNull: true,
          field: 'completed_at',
        },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'course_enrollments',
        modelName: 'CourseEnrollment',
        underscored: true,
      },
    )
    return CourseEnrollment
  }

  toSafeJSON() {
    return {
      id: this.id,
      user_id: this.userId,
      course_id: this.courseId,
      status: this.status,
      enrolled_at: this.enrolledAt,
      completed_at: this.completedAt,
      user: this.user ? this.user.toSafeJSON() : undefined,
      course: this.course ? this.course.toSafeJSON() : undefined,
      lesson_progress: this.lessonProgress
        ? this.lessonProgress.map((lp) => lp.toSafeJSON())
        : undefined,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
