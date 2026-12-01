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
import type { CourseModule } from './course-module.model.js'

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export class Course extends Model<InferAttributes<Course>, InferCreationAttributes<Course>> {
  declare id: CreationOptional<string>
  declare title: string
  declare description: CreationOptional<string | null>
  declare price: CreationOptional<number>
  declare teacherId: string
  declare status: CreationOptional<CourseStatus>
  declare isDeleted: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare teacher?: NonAttribute<User>
  declare modules?: NonAttribute<CourseModule[]>

  static initModel(sequelize: Sequelize): typeof Course {
    Course.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        title: { type: DataTypes.STRING(190), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: true },
        price: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        teacherId: { type: DataTypes.UUID, allowNull: false, field: 'teacher_id' },
        status: {
          type: DataTypes.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'),
          allowNull: false,
          defaultValue: 'DRAFT',
          field: 'status',
        },
        isDeleted: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
          field: 'is_deleted',
        },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      { sequelize, tableName: 'courses', modelName: 'Course', underscored: true },
    )
    return Course
  }

  toSafeJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      price: Number(this.price ?? 0),
      teacher_id: this.teacherId,
      status: this.status,
      is_deleted: this.isDeleted,
      teacher: this.teacher ? { name: this.teacher.name } : undefined,
      modules: this.modules ? this.modules.map((m) => m.toSafeJSON()) : undefined,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
