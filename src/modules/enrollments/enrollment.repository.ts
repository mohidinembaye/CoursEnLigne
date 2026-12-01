import { sequelize } from '../../database/sequelize.js'
import { User } from '../users/user.model.js'
import { Course } from '../courses/course.model.js'
import { CourseModule } from '../courses/course-module.model.js'
import { CourseLesson } from '../courses/course-lesson.model.js'
import { CourseEnrollment, type EnrollmentStatus } from './enrollment.model.js'
import { LessonProgress } from './lesson-progress.model.js'

export interface CreateEnrollmentRecord {
  userId: string
  courseId: string
  enrolledAt?: Date
  completedAt?: Date | null
  status?: EnrollmentStatus
}

export interface IEnrollmentRepository {
  findByUserAndCourse(userId: string, courseId: string): Promise<CourseEnrollment | null>
  findById(id: string): Promise<CourseEnrollment | null>
  create(data: CreateEnrollmentRecord): Promise<CourseEnrollment>
  listByCourse(courseId: string): Promise<CourseEnrollment[]>
  listByUser(userId: string): Promise<CourseEnrollment[]>
  update(
    id: string,
    data: Partial<{
      status: EnrollmentStatus
      completedAt: Date | null
    }>,
  ): Promise<CourseEnrollment | null>

  findLessonWithModule(lessonId: string): Promise<CourseLesson | null>
  findLessonProgress(enrollmentId: string, lessonId: string): Promise<LessonProgress | null>
  upsertLessonProgress(
    enrollmentId: string,
    lessonId: string,
    isCompleted: boolean,
  ): Promise<LessonProgress>
  findActiveEnrollmentsByUserIds(userIds: string[]): Promise<CourseEnrollment[]>
  bulkCreateEnrollments(records: CreateEnrollmentRecord[]): Promise<CourseEnrollment[]>
}

export class EnrollmentRepository implements IEnrollmentRepository {
  async findByUserAndCourse(userId: string, courseId: string): Promise<CourseEnrollment | null> {
    return CourseEnrollment.findOne({
      where: { userId, courseId },
      include: [
        { model: User, as: 'user' },
        { model: Course, as: 'course' },
      ],
    })
  }

  async findById(id: string): Promise<CourseEnrollment | null> {
    return CourseEnrollment.findByPk(id, {
      include: [
        { model: User, as: 'user' },
        { model: Course, as: 'course' },
        {
          model: LessonProgress,
          as: 'lessonProgress',
          include: [{ model: CourseLesson, as: 'lesson' }],
        },
      ],
    })
  }

  async create(data: CreateEnrollmentRecord): Promise<CourseEnrollment> {
    return CourseEnrollment.create({
      userId: data.userId,
      courseId: data.courseId,
      status: data.status ?? 'ACTIVE',
      enrolledAt: data.enrolledAt ?? new Date(),
    })
  }

  async listByCourse(courseId: string): Promise<CourseEnrollment[]> {
    return CourseEnrollment.findAll({
      where: { courseId },
      include: [
        { model: User, as: 'user' },
        { model: LessonProgress, as: 'lessonProgress' },
      ],
      order: [['enrolledAt', 'DESC']],
    })
  }

  async listByUser(userId: string): Promise<CourseEnrollment[]> {
    return CourseEnrollment.findAll({
      where: { userId },
      include: [
        {
          model: Course,
          as: 'course',
          include: [{ model: User, as: 'teacher' }],
        },
        { model: LessonProgress, as: 'lessonProgress' },
      ],
      order: [['enrolledAt', 'DESC']],
    })
  }

  async update(
    id: string,
    data: Partial<{
      status: EnrollmentStatus
      completedAt: Date | null
    }>,
  ): Promise<CourseEnrollment | null> {
    const enrollment = await CourseEnrollment.findByPk(id)
    if (!enrollment) return null
    return enrollment.update(data)
  }

  async findLessonWithModule(lessonId: string): Promise<CourseLesson | null> {
    return CourseLesson.findByPk(lessonId, {
      include: [{ model: CourseModule, as: 'module' }],
    })
  }

  async findLessonProgress(
    enrollmentId: string,
    lessonId: string,
  ): Promise<LessonProgress | null> {
    return LessonProgress.findOne({
      where: { enrollmentId, lessonId },
    })
  }

  async upsertLessonProgress(
    enrollmentId: string,
    lessonId: string,
    isCompleted: boolean,
  ): Promise<LessonProgress> {
    const existing = await this.findLessonProgress(enrollmentId, lessonId)
    const now = new Date()

    if (existing) {
      return existing.update({
        isCompleted,
        completedAt: isCompleted ? now : null,
      })
    }

    return LessonProgress.create({
      enrollmentId,
      lessonId,
      isCompleted,
      completedAt: isCompleted ? now : null,
    })
  }

  async findActiveEnrollmentsByUserIds(userIds: string[]): Promise<CourseEnrollment[]> {
    if (userIds.length === 0) return []
    return CourseEnrollment.findAll({
      where: {
        userId: userIds,
        status: 'ACTIVE',
      },
    })
  }

  async bulkCreateEnrollments(records: CreateEnrollmentRecord[]): Promise<CourseEnrollment[]> {
    if (records.length === 0) return []
    return sequelize.transaction(async (transaction) => {
      return CourseEnrollment.bulkCreate(
        records.map((r) => ({
          userId: r.userId,
          courseId: r.courseId,
          status: r.status ?? 'ACTIVE',
          enrolledAt: r.enrolledAt ?? new Date(),
        })),
        { transaction },
      )
    })
  }
}

