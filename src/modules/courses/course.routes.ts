import { Router } from 'express'
import {
  authenticate,
  authorize,
  requireVerifiedEmail,
} from '../../middlewares/authenticate.js'
import { validateBody, validateParams, validateQuery } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { CourseController } from './course.controller.js'
import {
  courseIdParamsSchema,
  courseLearnersParamsSchema,
  courseLearnersQuerySchema,
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  moduleIdParamsSchema,
  updateCourseSchema,
} from './course.schema.js'
import { EnrollmentController } from '../enrollments/enrollment.controller.js'
import {
  courseIdParamsSchema as enrollmentCourseIdParamsSchema,
  manualEnrollSchema,
} from '../enrollments/enrollment.schema.js'

export const courseRouter = Router()

courseRouter.get('/catalogue', asyncHandler(CourseController.catalogue))
courseRouter.get('/', authenticate, asyncHandler(CourseController.index))
courseRouter.get(
  '/:courseId/learners',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseLearnersParamsSchema),
  validateQuery(courseLearnersQuerySchema),
  asyncHandler(CourseController.availableLearners),
)

courseRouter.post(
  '/',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateBody(createCourseSchema),
  asyncHandler(CourseController.create),
)

courseRouter.get(
  '/:id',
  authenticate,
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.show),
)

courseRouter.patch(
  '/:id',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(CourseController.update),
)

courseRouter.delete(
  '/:id',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.deleteDraft),
)

courseRouter.post(
  '/:id/publish',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.publish),
)

courseRouter.post(
  '/:id/modules',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  validateBody(createModuleSchema),
  asyncHandler(CourseController.addModule),
)

courseRouter.post(
  '/modules/:moduleId/lessons',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(moduleIdParamsSchema),
  validateBody(createLessonSchema),
  asyncHandler(CourseController.addLesson),
)

courseRouter.post(
  '/:courseId/enroll',
  authenticate,
  validateParams(enrollmentCourseIdParamsSchema),
  asyncHandler(EnrollmentController.selfEnroll),
)

courseRouter.get(
  '/:courseId/enrollments',
  authenticate,
  authorize('admin', 'teacher'),
  validateParams(enrollmentCourseIdParamsSchema),
  asyncHandler(EnrollmentController.listByCourse),
)

courseRouter.post(
  '/:courseId/enrollments',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(enrollmentCourseIdParamsSchema),
  validateBody(manualEnrollSchema),
  asyncHandler(EnrollmentController.manualEnroll),
)
