import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import type {
  CreateCourseInput,
  CreateLessonInput,
  CreateModuleInput,
  UpdateCourseInput,
} from './course.schema.js'
import { CourseService } from './course.service.js'

const service = new CourseService()

export const CourseController = {
  async catalogue(request: Request, response: Response) {
    const page = Number(request.query.page) > 0 ? Number(request.query.page) : 1
    const limit = Number(request.query.limit) > 0 ? Math.min(Number(request.query.limit), 50) : 6
    const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 120) : ''
    const rawPriceFilter = typeof request.query.price_filter === 'string' ? request.query.price_filter : ''
    const priceFilter = rawPriceFilter === 'free' || rawPriceFilter === 'paid' ? rawPriceFilter : undefined
    const parsedMax = request.query.max_price !== undefined ? Number(request.query.max_price) : Number.NaN
    const maxPrice = Number.isFinite(parsedMax) && parsedMax >= 0 ? Math.floor(parsedMax) : undefined
    const result = await service.listPublished(page, limit, search || undefined, priceFilter, maxPrice)
    return sendSuccess(response, result.courses, 200, {
      page,
      per_page: limit,
      total: result.total,
      total_pages: Math.ceil(result.total / limit),
    })
  },

  async index(request: Request, response: Response) {
    const page = Number(request.query.page) > 0 ? Number(request.query.page) : 1
    const limit = Number(request.query.limit || request.query.per_page) > 0
      ? Number(request.query.limit || request.query.per_page)
      : 10
    const courses = await service.list(page, limit, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    })
    return sendSuccess(response, courses)
  },

  async show(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    return sendSuccess(response, await service.show(id, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    }))
  },

  async availableLearners(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    const { search } = request.validated?.query as { search: string }
    const result = await service.listAvailableLearners(courseId, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    }, search)
    return sendSuccess(response, result)
  },

  async create(request: Request, response: Response) {
    const input = request.validated?.body as CreateCourseInput
    const result = await service.create(request.auth!.userId, input)
    response.setHeader('Location', `/api/courses/${result.id}`)
    return sendSuccess(response, result, 201)
  },

  async update(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const input = request.validated?.body as UpdateCourseInput
    const result = await service.update(
      id,
      { userId: request.auth!.userId, role: request.auth!.role },
      input,
    )
    return sendSuccess(response, result)
  },

  async deleteDraft(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const result = await service.deleteDraft(id, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    })
    return sendSuccess(response, result)
  },

  async publish(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const result = await service.publish(id, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    })
    return sendSuccess(response, result)
  },

  async addModule(request: Request, response: Response) {
    const { id } = request.validated?.params as { id: string }
    const input = request.validated?.body as CreateModuleInput
    const result = await service.addModule(
      id,
      { userId: request.auth!.userId, role: request.auth!.role },
      input,
    )
    response.setHeader('Location', `/api/courses/${id}/modules/${result.id}`)
    return sendSuccess(response, result, 201)
  },

  async addLesson(request: Request, response: Response) {
    const { moduleId } = request.validated?.params as { moduleId: string }
    const input = request.validated?.body as CreateLessonInput
    const result = await service.addLesson(
      moduleId,
      { userId: request.auth!.userId, role: request.auth!.role },
      input,
    )
    response.setHeader('Location', `/api/courses/modules/${moduleId}/lessons/${result.id}`)
    return sendSuccess(response, result, 201)
  },
}
