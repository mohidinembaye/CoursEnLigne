import { Router } from 'express'
import {
  authenticate,
  authorize,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { EnrollmentController } from './enrollment.controller.js'
import {
  bulkEnrollBodySchema,
  bulkEnrollParamsSchema,
  progressParamsSchema,
  updateProgressSchema,
} from './enrollment.schema.js'

export const enrollmentRouter = Router()

enrollmentRouter.use(authenticate)

enrollmentRouter.get('/me', asyncHandler(EnrollmentController.myEnrollments))

enrollmentRouter.put(
  '/:enrollmentId/lessons/:lessonId/progress',
  validateParams(progressParamsSchema),
  validateBody(updateProgressSchema),
  asyncHandler(EnrollmentController.updateProgress),
)

enrollmentRouter.post(
  '/courses/:idcours/enrols',
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  validateBody(bulkEnrollBodySchema),
  asyncHandler(EnrollmentController.bulkEnroll),
)

enrollmentRouter.post(
  '/test/courses/:idcours/enrols',
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  validateBody(bulkEnrollBodySchema),
  asyncHandler(EnrollmentController.bulkEnroll),
)

enrollmentRouter.get(
  '/courses/:idcours/enrols',
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  asyncHandler(EnrollmentController.listByCourse),
)

enrollmentRouter.get(
  '/test/courses/:idcours/enrols',
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  asyncHandler(EnrollmentController.listByCourse),
)

enrollmentRouter.post(
  '/test/courses/:idcours/enrols',
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  validateBody(bulkEnrollBodySchema),
  asyncHandler(EnrollmentController.bulkEnroll),
)

enrollmentRouter.get(
  '/courses/:idcours/enrols',
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  asyncHandler(EnrollmentController.listByCourse),
)

enrollmentRouter.get(
  '/test/courses/:idcours/enrols',
  authorize('admin', 'teacher'),
  validateParams(bulkEnrollParamsSchema),
  asyncHandler(EnrollmentController.listByCourse),
)

