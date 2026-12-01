import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
  type Sequelize,
} from 'sequelize'
import type { CourseModule } from './course-module.model.js'

export class CourseLesson extends Model<
  InferAttributes<CourseLesson>,
  InferCreationAttributes<CourseLesson>
> {
  declare id: CreationOptional<string>
  declare moduleId: string
  declare title: string
  declare content: CreationOptional<string | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare module?: NonAttribute<CourseModule>

  static initModel(sequelize: Sequelize): typeof CourseLesson {
    CourseLesson.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        moduleId: { type: DataTypes.UUID, allowNull: false, field: 'module_id' },
        title: { type: DataTypes.STRING(190), allowNull: false },
        content: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      { sequelize, tableName: 'course_lessons', modelName: 'CourseLesson', underscored: true },
    )
    return CourseLesson
  }

  toSafeJSON() {
    return {
      id: this.id,
      module_id: this.moduleId,
      title: this.title,
      content: this.content,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
