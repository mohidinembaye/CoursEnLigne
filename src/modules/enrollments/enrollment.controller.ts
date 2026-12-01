import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { BadRequestError } from '../../shared/errors.js'
import type {
  BulkEnrollBodyInput,
  BulkEnrollParamsInput,
  ManualEnrollInput,
  UpdateProgressInput,
} from './enrollment.schema.js'
import { EnrollmentService } from './enrollment.service.js'

const service = new EnrollmentService()

export const EnrollmentController = {
  async selfEnroll(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    const result = await service.selfEnroll(courseId, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    })
    response.setHeader('Location', `/api/enrollments/${result.id}`)
    return sendSuccess(response, result, 201)
  },

  async listByCourse(request: Request, response: Response) {
    const params = request.validated?.params as { courseId?: string; idcours?: string }
    const courseId = params?.courseId ?? params?.idcours
    const result = await service.listEnrollmentsByCourse(courseId!, {
      userId: request.auth!.userId,
      role: request.auth!.role,
    })
    return sendSuccess(response, result)
  },

  async manualEnroll(request: Request, response: Response) {
    const { courseId } = request.validated?.params as { courseId: string }
    const input = request.validated?.body as ManualEnrollInput
    const result = await service.manualEnroll(
      courseId,
      {
        userId: request.auth!.userId,
        role: request.auth!.role,
      },
      input,
    )
    response.setHeader('Location', `/api/enrollments/${result.id}`)
    return sendSuccess(response, result, 201)
  },

  async myEnrollments(request: Request, response: Response) {
    const result = await service.myEnrollments({
      userId: request.auth!.userId,
      role: request.auth!.role,
    })
    return sendSuccess(response, result)
  },

  async updateProgress(request: Request, response: Response) {
    const { enrollmentId, lessonId } = request.validated?.params as {
      enrollmentId: string
      lessonId: string
    }
    const input = (request.validated?.body as UpdateProgressInput) ?? { is_completed: true }
    const result = await service.updateProgress(
      enrollmentId,
      lessonId,
      {
        userId: request.auth!.userId,
        role: request.auth!.role,
      },
      input,
    )
    return sendSuccess(response, result)
  },

  async bulkEnroll(request: Request, response: Response) {
    const { idcours } = request.validated?.params as BulkEnrollParamsInput
    const input = request.validated?.body as BulkEnrollBodyInput

    if (idcours !== input.idcours) {
      throw new BadRequestError(
        'L’identifiant du cours dans l’URL ne correspond pas à celui fourni dans le corps.',
      )
    }

    const result = await service.bulkEnroll(
      idcours,
      {
        userId: request.auth!.userId,
        role: request.auth!.role,
      },
      input,
    )

    return response.status(200).json({
      success: true,
      message: result.message,
    })
  },
}
