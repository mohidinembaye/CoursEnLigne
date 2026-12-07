import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors.js'
import { Op } from 'sequelize'
import { caseInsensitiveLike, normalizeSearchTerm } from '../../shared/search.js'
import { User } from '../users/user.model.js'
import { CourseEnrollment } from '../enrollments/enrollment.model.js'
import { CourseRepository, type ICourseRepository } from './course.repository.js'
import type {
  CreateCourseInput,
  CreateLessonInput,
  CreateModuleInput,
  UpdateCourseInput,
} from './course.schema.js'

export type CourseActor = { userId: string; role: string }

export function assertCanManageCourse(
  course: { teacherId: string },
  actor: CourseActor,
  errorMessage = 'Vous n’avez pas l’autorisation d’effectuer cette action sur ce cours.',
): void {
  if (actor.role !== 'admin' && (actor.role !== 'teacher' || course.teacherId !== actor.userId)) {
    throw new ForbiddenError(errorMessage)
  }
}

export class CourseService {
  constructor(private readonly courses: ICourseRepository = new CourseRepository()) {}

  async list(page = 1, limit = 10, actor?: CourseActor & { role: string }) {
    if (actor?.role === 'learner') {
      const published = await this.listPublished(page, limit)
      return published.courses
    }
    const courses = actor?.role === 'teacher'
      ? this.courses.listByTeacher
        ? await this.courses.listByTeacher(actor.userId, page, limit)
        : []
      : await this.courses.list(page, limit)
    return courses.map((course) => course.toSafeJSON())
  }

  async listPublished(page = 1, limit = 10, search?: string, priceFilter?: 'free' | 'paid', maxPrice?: number) {
    const term = normalizeSearchTerm(search) || undefined
    const result = this.courses.listPublished
      ? await this.courses.listPublished(page, limit, term, priceFilter, maxPrice)
      : null
    const courses = result
      ? result.courses
      : (await this.courses.list(page, limit)).filter((course) => {
          if (course.status !== 'PUBLISHED') return false
          const price = Number(course.price ?? 0)
          if (priceFilter === 'free' && price !== 0) return false
          if (priceFilter === 'paid' && price <= 0) return false
          if (maxPrice !== undefined && price > maxPrice) return false
          if (!term) return true
          return (
            normalizeSearchTerm(course.title).includes(term) ||
            normalizeSearchTerm(course.description).includes(term)
          )
        })
    return {
      courses: courses.map((course) => course.toSafeJSON()),
      total: result ? result.total : courses.length,
    }
  }

  async show(id: string, actor?: CourseActor) {
    const course = await this.courses.findById(id)
    if (!course || course.isDeleted) throw new NotFoundError('Cours introuvable.')
    if (actor?.role === 'learner' && course.status !== 'PUBLISHED') {
      throw new NotFoundError('Cours introuvable.')
    }
    if (actor?.role === 'teacher' && course.teacherId !== actor.userId) {
      throw new NotFoundError('Cours introuvable.')
    }
    return course.toSafeJSON()
  }

  async listAvailableLearners(courseId: string, actor: CourseActor, search: string) {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) throw new NotFoundError('Cours introuvable.')
    assertCanManageCourse(course, actor, 'Vous ne pouvez pas inscrire des apprenants à ce cours.')

    const enrolled = await CourseEnrollment.findAll({
      where: { courseId },
      attributes: ['userId'],
    })
    const enrolledIds = new Set(enrolled.map((enrollment) => enrollment.userId))
    const candidates = await User.findAll({
      where: { role: 'learner', isActive: true, [Op.and]: [caseInsensitiveLike('name', search)] },
      attributes: ['id', 'name'],
      order: [['name', 'ASC']],
      limit: 250,
    })
    return candidates
      .filter((candidate) => !enrolledIds.has(candidate.id))
      .slice(0, 50)
      .map((candidate) => ({ id: candidate.id, name: candidate.name }))
  }

  async create(teacherId: string, input: CreateCourseInput) {
    const course = await this.courses.create({
      title: input.title,
      description: input.description ?? null,
      price: input.price ?? 0,
      teacherId,
      status: 'DRAFT',
      isDeleted: false,
    })
    return course.toSafeJSON()
  }

  async update(
    courseId: string,
    actor: CourseActor,
    input: UpdateCourseInput,
  ) {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) throw new NotFoundError('Cours introuvable.')

    assertCanManageCourse(course, actor, 'Vous n’avez pas l’autorisation de modifier ce cours. ')

    const updated = await this.courses.update(courseId, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    })

    return updated!.toSafeJSON()
  }

  async deleteDraft(courseId: string, actor: CourseActor) {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) throw new NotFoundError('Cours introuvable.')

    assertCanManageCourse(course, actor, 'Vous n’avez pas l’autorisation de supprimer ce cours.')

    if (course.status !== 'DRAFT') {
      throw new BadRequestError('Impossible de supprimer un cours déjà publié. Seuls les brouillons peuvent être supprimés.')
    }

    await this.courses.update(courseId, { isDeleted: true })
    return { message: 'Brouillon supprimé avec succès.' }
  }

  async publish(courseId: string, actor: CourseActor) {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) throw new NotFoundError('Cours introuvable.')

    assertCanManageCourse(course, actor, 'Vous n’avez pas l’autorisation de publier ce cours.')

    const updated = await this.courses.update(courseId, { status: 'PUBLISHED' })
    return updated!.toSafeJSON()
  }

  async addModule(
    courseId: string,
    actor: CourseActor,
    input: CreateModuleInput,
  ) {
    const course = await this.courses.findById(courseId)
    if (!course || course.isDeleted) throw new NotFoundError('Cours introuvable.')

    assertCanManageCourse(course, actor, 'Vous n’avez pas l’autorisation d’ajouter un module à ce cours.')

    const module = await this.courses.createModule({
      courseId,
      title: input.title,
      description: input.description ?? null,
    })

    return module.toSafeJSON()
  }

  async addLesson(
    moduleId: string,
    actor: CourseActor,
    input: CreateLessonInput,
  ) {
    const module = await this.courses.findModuleByIdWithCourse(moduleId)
    if (!module || !module.course || module.course.isDeleted) {
      throw new NotFoundError('Module introuvable.')
    }

    assertCanManageCourse(
      module.course,
      actor,
      'Vous n’avez pas l’autorisation d’ajouter une leçon à ce module.',
    )

    const lesson = await this.courses.createLesson({
      moduleId,
      title: input.title,
      content: input.content ?? null,
    })

    return lesson.toSafeJSON()
  }
}
