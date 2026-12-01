import { Router } from 'express'
import { authenticate, authorize, requireVerifiedEmail } from '../../middlewares/authenticate.js'
import { validateBody, validateParams } from '../../middlewares/validate.js'
import { asyncHandler } from '../../shared/async-handler.js'
import { LiveController } from './live.controller.js'
import {
  activityIdParamsSchema, activityResponseSchema, createLiveActivitySchema, createLiveSchema,
  guestJoinSchema, hostChatSchema, liveAndParticipantParamsSchema, liveIdParamsSchema, liveReactionSchema,
  participantChatSchema, participantTokenSchema, presenceConfirmSchema, presentationRequestSchema, presentationReviewSchema, publicSlugParamsSchema,
} from './live.schema.js'

export const liveRouter = Router()

const liveManagers = [authenticate, requireVerifiedEmail, authorize('admin', 'teacher')]

liveRouter.get('/lives/public', asyncHandler(LiveController.publicIndex))
liveRouter.get('/lives/public/:slug', validateParams(publicSlugParamsSchema), asyncHandler(LiveController.publicShow))
liveRouter.get('/lives/public/:slug/activities', validateParams(publicSlugParamsSchema), asyncHandler(LiveController.publicActivities))
liveRouter.post('/lives/public/:slug/join', validateParams(publicSlugParamsSchema), validateBody(guestJoinSchema), asyncHandler(LiveController.joinGuest))
liveRouter.get('/lives/learner', authenticate, asyncHandler(LiveController.learnerIndex))
liveRouter.post('/lives/:liveSessionId/join', authenticate, requireVerifiedEmail, validateParams(liveIdParamsSchema), asyncHandler(LiveController.joinAuthenticated))
liveRouter.post('/lives/participant/activities', validateBody(participantTokenSchema), asyncHandler(LiveController.participantActivities))
liveRouter.post('/lives/participant/token', validateBody(participantTokenSchema), asyncHandler(LiveController.participantToken))
liveRouter.post('/lives/participant/presentation-requests', validateBody(presentationRequestSchema), asyncHandler(LiveController.presentationRequest))
liveRouter.post('/lives/participant/reactions', validateBody(liveReactionSchema), asyncHandler(LiveController.reaction))
liveRouter.post('/lives/participant/chat', validateBody(participantChatSchema), asyncHandler(LiveController.participantChatSend))
liveRouter.post('/lives/participant/chat/list', validateBody(participantTokenSchema), asyncHandler(LiveController.participantChatList))
liveRouter.post('/lives/participant/presence-confirm', validateBody(presenceConfirmSchema), asyncHandler(LiveController.presenceConfirm))

liveRouter.get('/lives', ...liveManagers, asyncHandler(LiveController.index))
liveRouter.post('/lives', ...liveManagers, validateBody(createLiveSchema), asyncHandler(LiveController.create))
liveRouter.get('/lives/:liveSessionId', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.show))
liveRouter.get('/lives/:liveSessionId/chat', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.hostChatList))
liveRouter.post('/lives/:liveSessionId/chat', ...liveManagers, validateParams(liveIdParamsSchema), validateBody(hostChatSchema), asyncHandler(LiveController.hostChatSend))
liveRouter.post('/lives/:liveSessionId/start', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.start))
liveRouter.post('/lives/:liveSessionId/host-token', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.hostToken))
liveRouter.post('/lives/:liveSessionId/end', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.end))
liveRouter.post('/lives/:liveSessionId/cancel', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.cancel))
liveRouter.post('/lives/:liveSessionId/participants/:participantId/admit', ...liveManagers, validateParams(liveAndParticipantParamsSchema), asyncHandler(LiveController.admit))
liveRouter.post('/lives/:liveSessionId/participants/:participantId/deny', ...liveManagers, validateParams(liveAndParticipantParamsSchema), asyncHandler(LiveController.deny))
liveRouter.post('/lives/:liveSessionId/participants/:participantId/mute', ...liveManagers, validateParams(liveAndParticipantParamsSchema), asyncHandler(LiveController.muteParticipant))
liveRouter.post('/lives/:liveSessionId/participants/:participantId/kick', ...liveManagers, validateParams(liveAndParticipantParamsSchema), asyncHandler(LiveController.kickParticipant))
liveRouter.post('/lives/:liveSessionId/participants/:participantId/presence-check', ...liveManagers, validateParams(liveAndParticipantParamsSchema), asyncHandler(LiveController.presenceCheck))
liveRouter.post('/lives/:liveSessionId/participants/:participantId/presentation-requests/:requestId', ...liveManagers, validateParams(liveAndParticipantParamsSchema.extend({ requestId: liveIdParamsSchema.shape.liveSessionId })), validateBody(presentationReviewSchema), asyncHandler(LiveController.reviewPresentation))

liveRouter.get('/live-sessions/:liveSessionId/activities', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.listActivities))
liveRouter.post('/live-sessions/:liveSessionId/activities', ...liveManagers, validateParams(liveIdParamsSchema), validateBody(createLiveActivitySchema), asyncHandler(LiveController.createActivity))
liveRouter.get('/live-sessions/:liveSessionId/engagement', ...liveManagers, validateParams(liveIdParamsSchema), asyncHandler(LiveController.engagement))
liveRouter.post('/activities/:activityId/responses', validateParams(activityIdParamsSchema), validateBody(activityResponseSchema), asyncHandler(LiveController.respond))
liveRouter.post('/activities/:activityId/close', ...liveManagers, validateParams(activityIdParamsSchema), asyncHandler(LiveController.closeActivity))
liveRouter.get('/activities/:activityId/analytics', ...liveManagers, validateParams(activityIdParamsSchema), asyncHandler(LiveController.analytics))
