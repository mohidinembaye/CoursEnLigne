import { AuthAuditEvent } from '../modules/auth/auth-audit-event.model.js'
import { OneTimeToken } from '../modules/auth/one-time-token.model.js'
import { RefreshToken } from '../modules/auth/refresh-token.model.js'
import { Course } from '../modules/courses/course.model.js'
import { CourseModule } from '../modules/courses/course-module.model.js'
import { CourseLesson } from '../modules/courses/course-lesson.model.js'
import { CourseEnrollment } from '../modules/enrollments/enrollment.model.js'
import { LessonProgress } from '../modules/enrollments/lesson-progress.model.js'
import { User } from '../modules/users/user.model.js'
import { LiveSession } from '../modules/live/live-session.model.js'
import { LiveParticipant } from '../modules/live/live-participant.model.js'
import { LiveActivity } from '../modules/live/live-activity.model.js'
import { LiveActivityResponse } from '../modules/live/live-activity-response.model.js'
import { LiveEngagementEvent } from '../modules/live/live-engagement-event.model.js'
import { LivePresentationRequest } from '../modules/live/live-presentation-request.model.js'
import { sequelize } from './sequelize.js'

let initialized = false

export function initializeModels(): void {
  if (initialized) return

  User.initModel(sequelize)
  RefreshToken.initModel(sequelize)
  OneTimeToken.initModel(sequelize)
  AuthAuditEvent.initModel(sequelize)
  Course.initModel(sequelize)
  CourseModule.initModel(sequelize)
  CourseLesson.initModel(sequelize)
  CourseEnrollment.initModel(sequelize)
  LessonProgress.initModel(sequelize)
  LiveSession.initModel(sequelize)
  LiveParticipant.initModel(sequelize)
  LiveActivity.initModel(sequelize)
  LiveActivityResponse.initModel(sequelize)
  LiveEngagementEvent.initModel(sequelize)
  LivePresentationRequest.initModel(sequelize)

  User.hasMany(RefreshToken, {
    foreignKey: 'userId',
    as: 'refreshTokens',
    onDelete: 'CASCADE',
  })
  RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  RefreshToken.belongsTo(RefreshToken, {
    foreignKey: 'replacedById',
    as: 'replacement',
  })

  User.hasMany(OneTimeToken, {
    foreignKey: 'userId',
    as: 'oneTimeTokens',
    onDelete: 'CASCADE',
  })
  OneTimeToken.belongsTo(User, { foreignKey: 'userId', as: 'user' })

  User.hasMany(AuthAuditEvent, {
    foreignKey: 'userId',
    as: 'authAuditEvents',
    onDelete: 'SET NULL',
  })
  AuthAuditEvent.belongsTo(User, { foreignKey: 'userId', as: 'user' })

  User.hasMany(Course, {
    foreignKey: 'teacherId',
    as: 'courses',
    onDelete: 'CASCADE',
  })
  Course.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' })

  Course.hasMany(CourseModule, {
    foreignKey: 'courseId',
    as: 'modules',
    onDelete: 'CASCADE',
  })
  CourseModule.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })

  CourseModule.hasMany(CourseLesson, {
    foreignKey: 'moduleId',
    as: 'lessons',
    onDelete: 'CASCADE',
  })
  CourseLesson.belongsTo(CourseModule, { foreignKey: 'moduleId', as: 'module' })

  User.hasMany(CourseEnrollment, {
    foreignKey: 'userId',
    as: 'enrollments',
    onDelete: 'CASCADE',
  })
  CourseEnrollment.belongsTo(User, { foreignKey: 'userId', as: 'user' })

  Course.hasMany(CourseEnrollment, {
    foreignKey: 'courseId',
    as: 'enrollments',
    onDelete: 'CASCADE',
  })
  CourseEnrollment.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })

  CourseEnrollment.hasMany(LessonProgress, {
    foreignKey: 'enrollmentId',
    as: 'lessonProgress',
    onDelete: 'CASCADE',
  })
  LessonProgress.belongsTo(CourseEnrollment, {
    foreignKey: 'enrollmentId',
    as: 'enrollment',
  })

  CourseLesson.hasMany(LessonProgress, {
    foreignKey: 'lessonId',
    as: 'progress',
    onDelete: 'CASCADE',
  })
  LessonProgress.belongsTo(CourseLesson, { foreignKey: 'lessonId', as: 'lesson' })

  User.hasMany(LiveSession, { foreignKey: 'teacherId', as: 'liveSessions', onDelete: 'CASCADE' })
  LiveSession.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' })
  Course.hasMany(LiveSession, { foreignKey: 'courseId', as: 'liveSessions', onDelete: 'SET NULL' })
  LiveSession.belongsTo(Course, { foreignKey: 'courseId', as: 'course' })
  LiveSession.hasMany(LiveParticipant, { foreignKey: 'liveSessionId', as: 'participants', onDelete: 'CASCADE' })
  LiveParticipant.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' })
  User.hasMany(LiveParticipant, { foreignKey: 'userId', as: 'liveParticipations', onDelete: 'SET NULL' })
  LiveParticipant.belongsTo(User, { foreignKey: 'userId', as: 'user' })
  LiveSession.hasMany(LiveActivity, { foreignKey: 'liveSessionId', as: 'activities', onDelete: 'CASCADE' })
  LiveActivity.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' })
  LiveActivity.hasMany(LiveActivityResponse, { foreignKey: 'activityId', as: 'responses', onDelete: 'CASCADE' })
  LiveActivityResponse.belongsTo(LiveActivity, { foreignKey: 'activityId', as: 'activity' })
  LiveParticipant.hasMany(LiveActivityResponse, { foreignKey: 'participantId', as: 'activityResponses', onDelete: 'CASCADE' })
  LiveActivityResponse.belongsTo(LiveParticipant, { foreignKey: 'participantId', as: 'participant' })
  LiveSession.hasMany(LiveEngagementEvent, { foreignKey: 'liveSessionId', as: 'engagementEvents', onDelete: 'CASCADE' })
  LiveEngagementEvent.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' })
  LiveParticipant.hasMany(LiveEngagementEvent, { foreignKey: 'participantId', as: 'engagementEvents', onDelete: 'SET NULL' })
  LiveEngagementEvent.belongsTo(LiveParticipant, { foreignKey: 'participantId', as: 'participant' })
  LiveSession.hasMany(LivePresentationRequest, { foreignKey: 'liveSessionId', as: 'presentationRequests', onDelete: 'CASCADE' })
  LivePresentationRequest.belongsTo(LiveSession, { foreignKey: 'liveSessionId', as: 'liveSession' })
  LiveParticipant.hasMany(LivePresentationRequest, { foreignKey: 'participantId', as: 'presentationRequests', onDelete: 'CASCADE' })
  LivePresentationRequest.belongsTo(LiveParticipant, { foreignKey: 'participantId', as: 'participant' })
  User.hasMany(LivePresentationRequest, { foreignKey: 'reviewedBy', as: 'reviewedPresentationRequests', onDelete: 'SET NULL' })
  LivePresentationRequest.belongsTo(User, { foreignKey: 'reviewedBy', as: 'reviewer' })

  initialized = true
}

export const Models = {
  User,
  RefreshToken,
  OneTimeToken,
  AuthAuditEvent,
  Course,
  CourseModule,
  CourseLesson,
  CourseEnrollment,
  LessonProgress,
  LiveSession,
  LiveParticipant,
  LiveActivity,
  LiveActivityResponse,
  LiveEngagementEvent,
  LivePresentationRequest,
}
