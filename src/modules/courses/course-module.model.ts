import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import type { Course } from './course.model.js'
import type { CourseLesson } from './course-lesson.model.js'

export class CourseModule extends Model<
  InferAttributes<CourseModule>,
  InferCreationAttributes<CourseModule>
> {
  declare id: CreationOptional<string>
  declare courseId: string
  declare title: string
  declare description: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare course?: NonAttribute<Course>
  declare lessons?: NonAttribute<CourseLesson[]>

  static initModel(sequelize: Sequelize): typeof CourseModule {
    CourseModule.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        courseId: { type: DataTypes.UUID, allowNull: false, field: 'course_id' },
        title: { type: DataTypes.STRING(190), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      { sequelize, tableName: 'course_modules', modelName: 'CourseModule', underscored: true },
    )
    return CourseModule
  }

  toSafeJSON() {
    return {
      id: this.id,
      course_id: this.courseId,
      title: this.title,
      description: this.description,
      lessons: this.lessons ? this.lessons.map((l) => l.toSafeJSON()) : undefined,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
