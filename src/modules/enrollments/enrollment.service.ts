import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'
import { CourseRepository, type ICourseRepository } from '../courses/course.repository.js'
import { assertCanManageCourse } from '../courses/course.service.js'
import { UserRepository, type IUserRepository } from '../users/user.repository.js'
import {
  EnrollmentRepository,
  type CreateEnrollmentRecord,
  type IEnrollmentRepository,
} from './enrollment.repository.js'
import type {
  BulkEnrollBodyInput,
  ManualEnrollInput,
  UpdateProgressInput,
} from './enrollment.schema.js'

export type EnrollmentActor = { userId: string; role: string }

export class EnrollmentService {
  constructor(
    private readonly enrollments: IEnrollmentRepository = new EnrollmentRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly users: IUserRepository = new UserRepository(),
  ) {}

  async selfEnroll(courseId: string, actor: EnrollmentActor) {
    const [course, existing] = await Promise.all([
      this.courses.findById(courseId),
      this.enrollments.findByUserAndCourse(actor.userId, courseId),
    ])
    if (!course || course.isDeleted) {
      throw new NotFoundError('Cours introuvable.')
    }

    if (course.status !== 'PUBLISHED') {
      throw new BadRequestError('Impossible de s’inscrire à un cours non publié.')
    }

    if (Number(course.price ?? 0) > 0) {
      throw new ForbiddenError('Ce cours est payant. Contactez le formateur ou l’administration pour finaliser votre inscription.')
    }

    if (existing) {
      throw new ConflictError('Vous êtes déjà inscrit à ce cours.')
    }

    const enrollment = await this.enrollments.create({
      userId: actor.userId,
      courseId,
    })

    return enrollment.toSafeJSON()
  }

  async listEnrollmentsByCourse(courseId: string, actor: EnrollmentActor) {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) {
      throw new NotFoundError('Cours introuvable.')
    }

    assertCanManageCourse(
      course,
      actor,
      'Vous n’avez pas l’autorisation de consulter les inscrits de ce cours.',
    )

    const list = await this.enrollments.listByCourse(courseId)
    return list.map((enrollment) => ({
      user_id: enrollment.userId,
      status: enrollment.status,
      enrolled_at: enrollment.enrolledAt,
      completed_at: enrollment.completedAt,
      user: enrollment.user ? { name: enrollment.user.name } : undefined,
    }))
  }

  async manualEnroll(
    courseId: string,
    actor: EnrollmentActor,
    input: ManualEnrollInput,
  ) {
    const [course, targetUser, existing] = await Promise.all([
      this.courses.findById(courseId),
      this.users.findById(input.user_id),
      this.enrollments.findByUserAndCourse(input.user_id, courseId),
    ])
    if (!course || course.isDeleted) {
      throw new NotFoundError('Cours introuvable.')
    }

    assertCanManageCourse(
      course,
      actor,
      'Vous n’avez pas l’autorisation d’inscrire des apprenants à ce cours.',
    )

    if (!targetUser || !targetUser.isActive || targetUser.role !== 'learner') {
      throw new NotFoundError('Apprenant introuvable ou compte désactivé.')
    }

    if (course.status !== 'PUBLISHED') {
      throw new BadRequestError('Impossible d’inscrire un apprenant à un cours non publié.')
    }

    if (existing) {
      throw new ConflictError('Cet apprenant est déjà inscrit à ce cours.')
    }

    const enrollment = await this.enrollments.create({
      userId: input.user_id,
      courseId,
    })

    return enrollment.toSafeJSON()
  }

  async myEnrollments(actor: EnrollmentActor) {
    const list = await this.enrollments.listByUser(actor.userId)
    return list.map((e) => e.toSafeJSON())
  }

  async updateProgress(
    enrollmentId: string,
    lessonId: string,
    actor: EnrollmentActor,
    input: UpdateProgressInput,
  ) {
    const enrollment = await this.enrollments.findById(enrollmentId)
    if (!enrollment) {
      throw new NotFoundError('Inscription introuvable.')
    }

    if (actor.role !== 'admin' && enrollment.userId !== actor.userId) {
      throw new ForbiddenError('Vous n’avez pas l’autorisation de modifier cette progression.')
    }

    const lesson = await this.enrollments.findLessonWithModule(lessonId)
    if (!lesson || !lesson.module || lesson.module.courseId !== enrollment.courseId) {
      throw new NotFoundError('Leçon introuvable dans ce cours.')
    }

    const isCompleted = input.is_completed ?? true
    const progress = await this.enrollments.upsertLessonProgress(
      enrollmentId,
      lessonId,
      isCompleted,
    )

    const status = isCompleted ? 'COMPLETED' : 'ACTIVE'

    await this.enrollments.update(enrollmentId, {
      status,
      completedAt: isCompleted ? new Date() : null,
    })

    return {
      ...progress.toSafeJSON(),
      status,
      enrollment_status: status,
    }
  }

  async bulkEnroll(
    courseId: string,
    actor: EnrollmentActor,
    input: BulkEnrollBodyInput,
  ): Promise<{ message: string; count: number; courseTitle: string }> {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) {
      throw new NotFoundError('Cours introuvable.')
    }

    assertCanManageCourse(
      course,
      actor,
      'Vous n’avez pas l’autorisation d’inscrire des étudiants à ce cours.',
    )

    if (course.status !== 'PUBLISHED') {
      throw new BadRequestError('Impossible d’inscrire des étudiants à un cours non publié.')
    }

    const uniqueStudentIds = [...new Set(input.etudiants)]

    for (const studentId of uniqueStudentIds) {
      const student = await this.users.findById(studentId)
      if (!student || !student.isActive) {
        throw new NotFoundError('Un apprenant sélectionné est introuvable ou son compte est désactivé.')
      }
      if (student.role !== 'learner') throw new BadRequestError('Seuls les comptes apprenants peuvent être inscrits à un cours.')

      const existingInCourse = await this.enrollments.findByUserAndCourse(studentId, courseId)
      if (existingInCourse) {
        throw new ConflictError(`${student.name} est déjà inscrit à ce cours.`)
      }
    }

    const records: CreateEnrollmentRecord[] = uniqueStudentIds.map((userId) => ({
      userId,
      courseId,
      status: 'ACTIVE',
      enrolledAt: new Date(),
    }))

    await this.enrollments.bulkCreateEnrollments(records)

    return {
      message: `${uniqueStudentIds.length} ajoutes au cours ${course.title}`,
      count: uniqueStudentIds.length,
      courseTitle: course.title,
    }
  }
}
