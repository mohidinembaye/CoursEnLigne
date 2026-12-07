import { Op } from 'sequelize'
import { caseInsensitiveLike, normalizeSearchTerm } from '../../shared/search.js'
import { User } from '../users/user.model.js'
import { CourseLesson } from './course-lesson.model.js'
import { CourseModule } from './course-module.model.js'
import { Course, type CourseStatus } from './course.model.js'

export interface CreateCourseRecord {
  title: string
  description?: string | null
  price?: number
  teacherId: string
  status?: CourseStatus
  isDeleted?: boolean
}

export interface CreateModuleRecord {
  courseId: string
  title: string
  description?: string | null
}

export interface CreateLessonRecord {
  moduleId: string
  title: string
  content?: string | null
}

export interface ICourseRepository {
  findById(id: string): Promise<Course | null>
  create(data: CreateCourseRecord): Promise<Course>
  update(
    id: string,
    data: Partial<{
      title: string
      description?: string | null
      price: number
      status: CourseStatus
      isDeleted: boolean
    }>,
  ): Promise<Course | null>
  list(page?: number, limit?: number): Promise<Course[]>
  listByTeacher?(teacherId: string, page?: number, limit?: number): Promise<Course[]>
  listPublished?(
    page?: number,
    limit?: number,
    search?: string,
    priceFilter?: 'free' | 'paid',
    maxPrice?: number,
  ): Promise<{ courses: Course[]; total: number }>

  createModule(data: CreateModuleRecord): Promise<CourseModule>
  findModuleByIdWithCourse(moduleId: string): Promise<CourseModule | null>
  createLesson(data: CreateLessonRecord): Promise<CourseLesson>
}

export class CourseRepository implements ICourseRepository {
  async findById(id: string): Promise<Course | null> {
    return Course.findOne({
      where: { id, isDeleted: false },
      include: [
        { model: User, as: 'teacher' },
        {
          model: CourseModule,
          as: 'modules',
          include: [{ model: CourseLesson, as: 'lessons' }],
        },
      ],
    })
  }

  async create(data: CreateCourseRecord): Promise<Course> {
    return Course.create(data)
  }

  async update(
    id: string,
    data: Partial<{
      title: string
      description?: string | null
      price: number
      status: CourseStatus
      isDeleted: boolean
    }>,
  ): Promise<Course | null> {
    const course = await this.findById(id)
    if (!course) return null
    return course.update(data)
  }

  async list(page = 1, limit = 10): Promise<Course[]> {
    const offset = (page - 1) * limit
    return Course.findAll({
      where: { isDeleted: false },
      include: [{ model: User, as: 'teacher' }],
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    })
  }

  async listByTeacher(teacherId: string, page = 1, limit = 10): Promise<Course[]> {
    const offset = (page - 1) * limit
    return Course.findAll({
      where: { teacherId, isDeleted: false },
      include: [{ model: User, as: 'teacher' }],
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    })
  }

  async listPublished(
    page = 1,
    limit = 6,
    search?: string,
    priceFilter?: 'free' | 'paid',
    maxPrice?: number,
  ): Promise<{ courses: Course[]; total: number }> {
    const offset = (page - 1) * limit
    const term = normalizeSearchTerm(search)
    const priceConditions: Record<string, unknown> = {}
    if (priceFilter === 'free') {
      priceConditions.price = 0
    } else if (priceFilter === 'paid') {
      priceConditions.price = maxPrice !== undefined ? { [Op.gt]: 0, [Op.lte]: maxPrice } : { [Op.gt]: 0 }
    } else if (maxPrice !== undefined) {
      priceConditions.price = { [Op.lte]: maxPrice }
    }
    const where = {
      isDeleted: false,
      status: 'PUBLISHED' as const,
      ...priceConditions,
      ...(term
        ? {
            [Op.or]: [
              caseInsensitiveLike('Course.title', term),
              caseInsensitiveLike('Course.description', term),
            ],
          }
        : {}),
    }
    const result = await Course.findAndCountAll({
      where,
      distinct: true,
      include: [
        { model: User, as: 'teacher' },
        {
          model: CourseModule,
          as: 'modules',
          separate: true,
          include: [{ model: CourseLesson, as: 'lessons' }],
        },
      ],
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    })
    return { courses: result.rows, total: result.count }
  }

  async createModule(data: CreateModuleRecord): Promise<CourseModule> {
    return CourseModule.create(data)
  }

  async findModuleByIdWithCourse(moduleId: string): Promise<CourseModule | null> {
    return CourseModule.findByPk(moduleId, {
      include: [{ model: Course, as: 'course' }],
    })
  }

  async createLesson(data: CreateLessonRecord): Promise<CourseLesson> {
    return CourseLesson.create(data)
  }
}
