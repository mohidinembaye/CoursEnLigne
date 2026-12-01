import type { Request, Response } from 'express'
import { sendSuccess } from '../../shared/api-response.js'
import { LiveService } from './live.service.js'
import type {
  activityResponseSchema, createLiveActivitySchema, createLiveSchema,
  guestJoinSchema, hostChatSchema, liveReactionSchema, participantChatSchema, presenceConfirmSchema, presentationRequestSchema,
} from './live.schema.js'
import type { z } from 'zod'

const service = new LiveService()
const actor = (request: Request) => ({ userId: request.auth!.userId, role: request.auth!.role })

export const LiveController = {
  async create(request: Request, response: Response) {
    const data = await service.create(actor(request), request.validated?.body as z.infer<typeof createLiveSchema>)
    return sendSuccess(response, data, 201)
  },
  async index(request: Request, response: Response) {
    return sendSuccess(response, await service.list(actor(request)))
  },
  async publicIndex(_request: Request, response: Response) {
    return sendSuccess(response, await service.listPublic())
  },
  async publicShow(request: Request, response: Response) {
    const { slug } = request.validated?.params as { slug: string }
    return sendSuccess(response, await service.showPublicBySlug(slug))
  },
  async publicActivities(request: Request, response: Response) {
    const { slug } = request.validated?.params as { slug: string }
    return sendSuccess(response, await service.listPublicActivities(slug))
  },
  async learnerIndex(request: Request, response: Response) {
    return sendSuccess(response, await service.listForLearner(actor(request)))
  },
  async joinAuthenticated(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.joinAuthenticated(actor(request), liveSessionId), 201)
  },
  async participantActivities(request: Request, response: Response) {
    const { participant_token } = request.validated?.body as { participant_token: string }
    return sendSuccess(response, await service.listParticipantActivities(participant_token))
  },
  async show(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.show(actor(request), liveSessionId))
  },
  async start(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.start(actor(request), liveSessionId))
  },
  async hostToken(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.hostToken(actor(request), liveSessionId))
  },
  async end(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.end(actor(request), liveSessionId))
  },
  async cancel(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.cancel(actor(request), liveSessionId))
  },
  async joinGuest(request: Request, response: Response) {
    const { slug } = request.validated?.params as { slug: string }
    const { name, email } = request.validated?.body as z.infer<typeof guestJoinSchema>
    return sendSuccess(response, await service.joinGuest(slug, name, email), 201)
  },
  async admit(request: Request, response: Response) {
    const { liveSessionId, participantId } = request.validated?.params as { liveSessionId: string; participantId: string }
    return sendSuccess(response, await service.admit(actor(request), liveSessionId, participantId))
  },
  async deny(request: Request, response: Response) {
    const { liveSessionId, participantId } = request.validated?.params as { liveSessionId: string; participantId: string }
    return sendSuccess(response, await service.deny(actor(request), liveSessionId, participantId))
  },
  async muteParticipant(request: Request, response: Response) {
    const { liveSessionId, participantId } = request.validated?.params as { liveSessionId: string; participantId: string }
    return sendSuccess(response, await service.muteParticipant(actor(request), liveSessionId, participantId))
  },
  async kickParticipant(request: Request, response: Response) {
    const { liveSessionId, participantId } = request.validated?.params as { liveSessionId: string; participantId: string }
    return sendSuccess(response, await service.kickParticipant(actor(request), liveSessionId, participantId))
  },
  async presenceCheck(request: Request, response: Response) {
    const { liveSessionId, participantId } = request.validated?.params as { liveSessionId: string; participantId: string }
    return sendSuccess(response, await service.requestPresenceCheck(actor(request), liveSessionId, participantId), 201)
  },
  async presenceConfirm(request: Request, response: Response) {
    const { participant_token, check_id } = request.validated?.body as z.infer<typeof presenceConfirmSchema>
    return sendSuccess(response, await service.confirmPresence(participant_token, check_id))
  },
  async participantToken(request: Request, response: Response) {
    const { participant_token } = request.validated?.body as { participant_token: string }
    return sendSuccess(response, await service.participantToken(participant_token))
  },
  async presentationRequest(request: Request, response: Response) {
    const { participant_token, note } = request.validated?.body as z.infer<typeof presentationRequestSchema>
    return sendSuccess(response, await service.presentationRequest(participant_token, note), 201)
  },
  async reaction(request: Request, response: Response) {
    const { participant_token, reaction } = request.validated?.body as z.infer<typeof liveReactionSchema>
    return sendSuccess(response, await service.reaction(participant_token, reaction), 201)
  },
  async participantChatSend(request: Request, response: Response) {
    const { participant_token, message } = request.validated?.body as z.infer<typeof participantChatSchema>
    return sendSuccess(response, await service.sendParticipantChat(participant_token, message), 201)
  },
  async participantChatList(request: Request, response: Response) {
    const { participant_token } = request.validated?.body as { participant_token: string }
    return sendSuccess(response, await service.listParticipantChat(participant_token))
  },
  async hostChatSend(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    const { message } = request.validated?.body as z.infer<typeof hostChatSchema>
    return sendSuccess(response, await service.sendHostChat(actor(request), liveSessionId, message), 201)
  },
  async hostChatList(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.listHostChat(actor(request), liveSessionId))
  },
  async createActivity(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    const input = request.validated?.body as z.infer<typeof createLiveActivitySchema>
    return sendSuccess(response, await service.createActivity(actor(request), liveSessionId, input), 201)
  },
  async listActivities(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.listActivities(actor(request), liveSessionId))
  },
  async respond(request: Request, response: Response) {
    const { activityId } = request.validated?.params as { activityId: string }
    const input = request.validated?.body as z.infer<typeof activityResponseSchema>
    return sendSuccess(response, await service.respond(activityId, input), 201)
  },
  async analytics(request: Request, response: Response) {
    const { activityId } = request.validated?.params as { activityId: string }
    return sendSuccess(response, await service.activityAnalytics(actor(request), activityId))
  },
  async closeActivity(request: Request, response: Response) {
    const { activityId } = request.validated?.params as { activityId: string }
    return sendSuccess(response, await service.closeActivity(actor(request), activityId))
  },
  async engagement(request: Request, response: Response) {
    const { liveSessionId } = request.validated?.params as { liveSessionId: string }
    return sendSuccess(response, await service.engagement(actor(request), liveSessionId))
  },
  async reviewPresentation(request: Request, response: Response) {
    const { liveSessionId, participantId, requestId } = request.validated?.params as { liveSessionId: string; participantId: string; requestId: string }
    const { status } = request.validated?.body as { status: 'APPROVED' | 'DENIED' }
    return sendSuccess(response, await service.reviewPresentation(actor(request), liveSessionId, participantId, requestId, status))
  },
}
