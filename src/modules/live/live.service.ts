import { randomUUID } from 'node:crypto'
import jwt, { type JwtPayload } from 'jsonwebtoken'
import { Op } from 'sequelize'
import { env } from '../../config/env.js'
import { AppError, BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../shared/errors.js'
import { User, type UserRole } from '../users/user.model.js'
import { Course } from '../courses/course.model.js'
import { CourseEnrollment } from '../enrollments/enrollment.model.js'
import { LiveSession } from './live-session.model.js'
import { LiveParticipant } from './live-participant.model.js'
import { LiveActivity, type JsonValue } from './live-activity.model.js'
import { LiveActivityResponse } from './live-activity-response.model.js'
import { LiveEngagementEvent } from './live-engagement-event.model.js'
import { LivePresentationRequest } from './live-presentation-request.model.js'
import type {
  activityResponseSchema, createLiveActivitySchema, createLiveSchema,
} from './live.schema.js'
import type { z } from 'zod'

type Actor = { userId: string; role: UserRole }
type CreateLiveInput = z.infer<typeof createLiveSchema>
type CreateActivityInput = z.infer<typeof createLiveActivitySchema>
type ActivityResponseInput = z.infer<typeof activityResponseSchema>
type ParticipantTicket = { participantId: string; liveSessionId: string }

function assertManager(session: LiveSession, actor: Actor): void {
  if (actor.role !== 'admin' && session.teacherId !== actor.userId) {
    throw new ForbiddenError('Seul le formateur du live ou un administrateur peut effectuer cette action.')
  }
}

function slugify(value: string): string {
  const base = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 160)
  return `${base || 'live'}-${randomUUID().slice(0, 8)}`
}

function ticketFor(participant: LiveParticipant): string {
  return jwt.sign(
    { type: 'live-participant', live_session_id: participant.liveSessionId },
    env.JWT_ACCESS_SECRET,
    { subject: participant.id, expiresIn: env.LIVE_PARTICIPANT_TOKEN_TTL_SECONDS },
  )
}

function verifyTicket(rawTicket: string): ParticipantTicket {
  try {
    const payload = jwt.verify(rawTicket, env.JWT_ACCESS_SECRET) as JwtPayload
    if (payload.type !== 'live-participant' || typeof payload.sub !== 'string' || typeof payload.live_session_id !== 'string') {
      throw new Error('Invalid participant ticket')
    }
    return { participantId: payload.sub, liveSessionId: payload.live_session_id }
  } catch {
    throw new UnauthorizedError('Le jeton participant est invalide ou expiré.', 'INVALID_PARTICIPANT_TOKEN')
  }
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, canonical(entry)]))
  }
  return value
}

function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(canonical(left)) === JSON.stringify(canonical(right))
}

function liveKitConfig() {
  if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) {
    throw new AppError(503, 'LIVEKIT_NOT_CONFIGURED', 'Le service LiveKit doit être configuré pour démarrer un live.')
  }
  return {
    url: env.LIVEKIT_URL,
    internalUrl: env.LIVEKIT_INTERNAL_URL || env.LIVEKIT_URL,
    apiKey: env.LIVEKIT_API_KEY,
    apiSecret: env.LIVEKIT_API_SECRET,
  }
}

function liveKitApiBase(url: string): string {
  const parsed = new URL(url)
  if (parsed.protocol === 'wss:') parsed.protocol = 'https:'
  else if (parsed.protocol === 'ws:') parsed.protocol = 'http:'
  parsed.pathname = ''
  parsed.search = ''
  parsed.hash = ''
  return parsed.toString().replace(/\/$/, '')
}

function createRoomToken(room: string, identity: string, name: string, role: 'teacher' | 'participant', canPresent = false) {
  const { apiKey, apiSecret } = liveKitConfig()
  const permissions = role === 'teacher'
    ? { roomJoin: true, room, canPublish: true, canPublishData: true, canSubscribe: true, roomAdmin: true }
    : { roomJoin: true, room, canPublish: true, canPublishData: true, canSubscribe: true, canPublishSources: canPresent
      ? ['microphone', 'camera', 'screen_share', 'screen_share_audio']
      : ['microphone', 'camera'] }
  return jwt.sign({ video: permissions, name, metadata: JSON.stringify({ role }) }, apiSecret, {
    issuer: apiKey,
    subject: identity,
    expiresIn: 60 * 60,
  })
}

export class LiveService {
  async create(actor: Actor, input: CreateLiveInput) {
    const courseId = input.course_id ?? null
    if (!input.is_public && !courseId) {
      throw new BadRequestError('Un live privé doit être associé à un cours.')
    }
    if (courseId) {
      const course = await Course.findByPk(courseId)
      if (!course || course.isDeleted) throw new NotFoundError('Cours associé introuvable.')
      if (actor.role !== 'admin' && course.teacherId !== actor.userId) throw new ForbiddenError('Vous ne pouvez associer ce live qu’à un de vos cours.')
    }
    const session = await LiveSession.create({
      teacherId: actor.userId,
      courseId,
      title: input.title,
      description: input.description ?? null,
      slug: slugify(input.title),
      scheduledAt: new Date(input.scheduled_at),
      durationMinutes: input.duration_minutes,
      isPublic: input.is_public,
      requiresAuth: !input.is_public ? true : input.requires_auth,
    })
    return session.toSafeJSON()
  }

  async list(actor: Actor) {
    const where = actor.role === 'admin' ? {} : { teacherId: actor.userId }
    const sessions = await LiveSession.findAll({ where, include: [{ association: 'teacher' }, { association: 'course' }], order: [['scheduledAt', 'DESC']] })
    return sessions.map((session) => session.toSafeJSON())
  }

  async listPublic() {
    const sessions = await LiveSession.findAll({
      where: { isPublic: true, requiresAuth: false, status: ['SCHEDULED', 'LIVE'] },
      include: [{ association: 'teacher' }, { association: 'course' }],
      order: [['scheduledAt', 'ASC']],
    })
    return sessions.map((session) => session.toSafeJSON())
  }

  async showPublicBySlug(slug: string) {
    const session = await LiveSession.findOne({
      where: { slug, isPublic: true },
      include: [{ association: 'teacher' }, { association: 'course' }],
    })
    if (!session) throw new NotFoundError('Live introuvable.')
    return session.toSafeJSON()
  }

  async listPublicActivities(slug: string) {
    const session = await LiveSession.findOne({ where: { slug } })
    if (!session || !session.isPublic || session.requiresAuth) throw new NotFoundError('Live public introuvable.')
    const activities = await LiveActivity.findAll({ where: { liveSessionId: session.id, status: 'OPEN' }, order: [['createdAt', 'ASC']] })
    return activities.map((activity) => activity.toSafeJSON(false))
  }

  async listForLearner(actor: Actor) {
    const enrollments = await CourseEnrollment.findAll({
      where: { userId: actor.userId },
      attributes: ['courseId'],
    })
    const enrolledCourseIds = enrollments.map((e) => e.courseId)

    const visibilityClause = actor.role === 'admin'
      ? {}
      : {
          [Op.or]: [
            { isPublic: true },
            { teacherId: actor.userId },
            ...(enrolledCourseIds.length ? [{ isPublic: false, courseId: { [Op.in]: enrolledCourseIds } }] : []),
          ],
        }

    const sessions = await LiveSession.findAll({
      where: {
        status: ['SCHEDULED', 'LIVE'],
        ...visibilityClause,
      },
      include: [{ association: 'teacher' }, { association: 'course' }],
      order: [['scheduledAt', 'ASC']],
    })
    return sessions.map((session) => session.toSafeJSON())
  }

  async joinAuthenticated(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId, true)
    if (session.status === 'ENDED' || session.status === 'CANCELLED') {
      throw new ConflictError('Ce live n’accepte plus de participants.')
    }

    const isManager = actor.role === 'admin' || session.teacherId === actor.userId
    if (!session.isPublic && !isManager) {
      if (!session.courseId) {
        throw new ForbiddenError('Ce live privé n’est pas accessible.')
      }
      const enrolled = await CourseEnrollment.findOne({
        where: { userId: actor.userId, courseId: session.courseId },
      })
      if (!enrolled) {
        throw new ForbiddenError('Ce live est privé et réservé aux apprenants inscrits à ce cours.')
      }
    }

    const user = await User.findByPk(actor.userId)
    if (!user) throw new NotFoundError('Utilisateur introuvable.')

    const existing = await LiveParticipant.findOne({
      where: { liveSessionId: session.id, userId: actor.userId },
      order: [['createdAt', 'DESC']],
    })
    if (existing?.status === 'DENIED' && !isManager) {
      throw new ForbiddenError('Votre demande d’accès à ce live a été refusée.')
    }

    // Managers are admitted directly on their own live, and authenticated-only public lives
    // admit signed-in users directly. Private lives (!isPublic) and open public lives require
    // teacher approval (WAITING -> ADMITTED) before entering the room.
    const targetStatus = isManager || (session.isPublic && session.requiresAuth) ? 'ADMITTED' : 'WAITING'
    const now = new Date()
    const participant = existing
      ? await existing.update({
          name: user.name,
          email: user.email.toLowerCase(),
          status: existing.status === 'ADMITTED' ? 'ADMITTED' : targetStatus,
          admittedAt: targetStatus === 'ADMITTED' ? (existing.admittedAt ?? now) : existing.admittedAt,
          lastSeenAt: now,
        })
      : await LiveParticipant.create({
          liveSessionId: session.id,
          userId: actor.userId,
          name: user.name,
          email: user.email.toLowerCase(),
          status: targetStatus,
          admittedAt: targetStatus === 'ADMITTED' ? now : null,
          lastSeenAt: now,
        })

    if (!existing || existing.status !== targetStatus) {
      await this.recordEvent(
        session.id,
        targetStatus === 'ADMITTED' ? 'PARTICIPANT_ADMITTED' : 'PARTICIPANT_WAITING',
        participant.id,
        actor.userId,
      )
    }

    return {
      participant: participant.toSafeJSON(),
      participant_token: ticketFor(participant),
      participant_token_expires_in: env.LIVE_PARTICIPANT_TOKEN_TTL_SECONDS,
      session: session.toSafeJSON(),
    }
  }

  async listParticipantActivities(rawTicket: string) {
    const { session } = await this.requireAdmittedParticipant(rawTicket)
    const activities = await LiveActivity.findAll({
      where: { liveSessionId: session.id, status: 'OPEN' },
      order: [['createdAt', 'ASC']],
    })
    return activities.map((activity) => activity.toSafeJSON(false))
  }

  async show(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId, true)
    assertManager(session, actor)
    const participants = await LiveParticipant.findAll({ where: { liveSessionId: session.id }, order: [['createdAt', 'ASC']] })
    return { ...session.toSafeJSON(), participants: participants.map((participant) => participant.toSafeJSON()) }
  }

  async start(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (session.status !== 'SCHEDULED') throw new ConflictError('Seul un live planifié peut être démarré.')

    const config = liveKitConfig()
    const roomName = `live-${session.id.replaceAll('-', '')}`
    const roomServiceToken = jwt.sign({ video: { roomCreate: true } }, config.apiSecret, {
      issuer: config.apiKey,
      subject: actor.userId,
      expiresIn: 300,
    })
    let response: Response
    try {
      response = await fetch(`${liveKitApiBase(config.internalUrl)}/twirp/livekit.RoomService/CreateRoom`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${roomServiceToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: roomName, emptyTimeout: env.LIVEKIT_ROOM_EMPTY_TIMEOUT_SECONDS, maxParticipants: 500 }),
      })
    } catch {
      throw new AppError(502, 'LIVEKIT_UNAVAILABLE', 'Impossible de joindre le service LiveKit.')
    }
    if (!response.ok && response.status !== 409) {
      if (response.status === 401) {
        throw new AppError(502, 'LIVEKIT_AUTH_FAILED', 'Authentification LiveKit refusée (401). Vérifiez LIVEKIT_API_KEY et LIVEKIT_API_SECRET dans .env.')
      }
      throw new AppError(502, 'LIVEKIT_ROOM_CREATE_FAILED', 'LiveKit n’a pas pu créer la salle.')
    }
    const now = new Date()
    await session.update({ status: 'LIVE', roomName, startedAt: now })
    await this.recordEvent(session.id, 'LIVE_STARTED', null, actor.userId, { room_name: roomName })
    return {
      session: session.toSafeJSON(),
      livekit: { url: config.url, room_name: roomName, token: createRoomToken(roomName, actor.userId, 'Formateur', 'teacher'), token_expires_in: 3600, can_present: true },
    }
  }

  async hostToken(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId, true)
    assertManager(session, actor)
    if (session.status !== 'LIVE' || !session.roomName) throw new ConflictError('Ce live n’est pas en cours.')
    const config = liveKitConfig()
    const hostName = session.teacher?.name || 'Formateur'
    return {
      url: config.url,
      room_name: session.roomName,
      token: createRoomToken(session.roomName, actor.userId, hostName, 'teacher', true),
      token_expires_in: 3600,
      can_present: true,
    }
  }

  private async closeLiveKitRoom(roomName: string, subject: string) {
    const config = liveKitConfig()
    const roomServiceToken = jwt.sign({ video: { roomCreate: true, roomAdmin: true, room: roomName } }, config.apiSecret, {
      issuer: config.apiKey,
      subject,
      expiresIn: 300,
    })
    let response: Response
    try {
      response = await fetch(`${liveKitApiBase(config.internalUrl)}/twirp/livekit.RoomService/DeleteRoom`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${roomServiceToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomName }),
      })
    } catch {
      throw new AppError(502, 'LIVEKIT_UNAVAILABLE', 'Impossible de fermer la salle LiveKit.')
    }
    if (!response.ok && response.status !== 404) throw new AppError(502, 'LIVEKIT_ROOM_DELETE_FAILED', 'LiveKit n’a pas pu fermer la salle.')
  }

  async end(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (session.status !== 'LIVE') throw new ConflictError('Ce live n’est pas en cours.')
    if (session.roomName) {
      await this.closeLiveKitRoom(session.roomName, actor.userId)
    }
    await session.update({ status: 'ENDED', endedAt: new Date() })
    await this.recordEvent(session.id, 'LIVE_ENDED', null, actor.userId)
    return session.toSafeJSON()
  }

  async cancel(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (!['SCHEDULED', 'LIVE'].includes(session.status)) {
      throw new ConflictError('Seul un live planifié ou en cours peut être annulé.')
    }
    if (session.status === 'LIVE' && session.roomName) {
      await this.closeLiveKitRoom(session.roomName, actor.userId)
    }
    await session.update({ status: 'CANCELLED', endedAt: session.status === 'LIVE' ? new Date() : session.endedAt })
    await this.recordEvent(session.id, 'LIVE_CANCELLED', null, actor.userId)
    return session.toSafeJSON()
  }

  async joinGuest(slug: string, name: string, email: string) {
    const session = await LiveSession.findOne({ where: { slug } })
    if (!session || !session.isPublic) throw new NotFoundError('Live public introuvable.')
    if (session.requiresAuth) throw new UnauthorizedError('Vous devez être connecté pour rejoindre ce live.', 'AUTH_REQUIRED')
    if (session.status === 'ENDED' || session.status === 'CANCELLED') throw new ConflictError('Ce live n’accepte plus de participants.')
    const normalizedEmail = email.toLowerCase()
    const existing = await LiveParticipant.findOne({ where: { liveSessionId: session.id, email: normalizedEmail }, order: [['createdAt', 'DESC']] })
    if (existing && ['WAITING', 'ADMITTED'].includes(existing.status)) throw new ConflictError('Une demande avec cette adresse email existe déjà pour ce live.')
    const participant = existing
      ? await existing.update({ name, status: 'WAITING', admittedAt: null, lastSeenAt: new Date() })
      : await LiveParticipant.create({ liveSessionId: session.id, name, email: normalizedEmail, status: 'WAITING', lastSeenAt: new Date() })
    await this.recordEvent(session.id, 'PARTICIPANT_WAITING', participant.id, null)
    return { participant: participant.toSafeJSON(), participant_token: ticketFor(participant), participant_token_expires_in: env.LIVE_PARTICIPANT_TOKEN_TTL_SECONDS, session: session.toSafeJSON() }
  }

  async admit(actor: Actor, sessionId: string, participantId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (session.status !== 'LIVE') throw new ConflictError('Démarrez le live avant d’admettre des participants.')
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: session.id } })
    if (!participant) throw new NotFoundError('Participant introuvable pour ce live.')
    if (participant.status !== 'WAITING') throw new ConflictError('Ce participant n’est plus en attente.')
    await participant.update({ status: 'ADMITTED', admittedAt: new Date(), lastSeenAt: new Date() })
    await this.recordEvent(session.id, 'PARTICIPANT_ADMITTED', participant.id, actor.userId)
    return { participant: participant.toSafeJSON(), participant_token: ticketFor(participant), participant_token_expires_in: env.LIVE_PARTICIPANT_TOKEN_TTL_SECONDS }
  }

  async deny(actor: Actor, sessionId: string, participantId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: session.id } })
    if (!participant) throw new NotFoundError('Participant introuvable pour ce live.')
    if (participant.status !== 'WAITING') throw new ConflictError('Ce participant n’est plus en attente.')
    await participant.update({ status: 'DENIED', lastSeenAt: new Date() })
    await this.recordEvent(session.id, 'PARTICIPANT_DENIED', participant.id, actor.userId)
    return { participant: participant.toSafeJSON() }
  }

  private liveKitAdminHeaders(roomName: string, subject: string) {
    const config = liveKitConfig()
    const token = jwt.sign({ video: { roomCreate: true, roomAdmin: true, room: roomName } }, config.apiSecret, {
      issuer: config.apiKey,
      subject,
      expiresIn: 300,
    })
    return {
      baseUrl: liveKitApiBase(config.internalUrl),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    }
  }

  async muteParticipant(actor: Actor, sessionId: string, participantId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (session.status !== 'LIVE') throw new ConflictError('Ce live n’est pas en cours.')
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: session.id } })
    if (!participant) throw new NotFoundError('Participant introuvable pour ce live.')
    if (session.roomName) {
      try {
        const { baseUrl, headers } = this.liveKitAdminHeaders(session.roomName, actor.userId)
        const infoRes = await fetch(`${baseUrl}/twirp/livekit.RoomService/GetParticipant`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ room: session.roomName, identity: participant.id }),
        })
        if (infoRes.ok) {
          const info = (await infoRes.json()) as { tracks?: Array<{ sid?: string; type?: number | string }> }
          for (const track of info.tracks ?? []) {
            if (track.sid && (track.type === 0 || track.type === 'AUDIO')) {
              await fetch(`${baseUrl}/twirp/livekit.RoomService/MutePublishedTrack`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ room: session.roomName, identity: participant.id, track_sid: track.sid, muted: true }),
              })
            }
          }
        }
      } catch {
        // Fallback client-side force_mute via LiveKit data channel
      }
    }
    await this.recordEvent(session.id, 'PARTICIPANT_MUTED', participant.id, actor.userId)
    return { muted: true, participant_id: participant.id }
  }

  async kickParticipant(actor: Actor, sessionId: string, participantId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: session.id } })
    if (!participant) throw new NotFoundError('Participant introuvable pour ce live.')
    await participant.update({ status: 'DENIED', lastSeenAt: new Date() })
    if (session.status === 'LIVE' && session.roomName) {
      try {
        const { baseUrl, headers } = this.liveKitAdminHeaders(session.roomName, actor.userId)
        await fetch(`${baseUrl}/twirp/livekit.RoomService/RemoveParticipant`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ room: session.roomName, identity: participant.id }),
        })
      } catch {
        // Ignorer si déjà déconnecté de LiveKit
      }
    }
    await this.recordEvent(session.id, 'PARTICIPANT_KICKED', participant.id, actor.userId)
    return { participant: participant.toSafeJSON() }
  }

  async requestPresenceCheck(actor: Actor, sessionId: string, participantId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (session.status !== 'LIVE') throw new ConflictError('Ce live n’est pas en cours.')
    const participant = await LiveParticipant.findOne({ where: { id: participantId, liveSessionId: session.id } })
    if (!participant || participant.status !== 'ADMITTED') {
      throw new NotFoundError('Participant admis introuvable pour ce live.')
    }
    const checkId = randomUUID()
    const expiresAt = new Date(Date.now() + 60_000).toISOString()
    await this.recordEvent(session.id, 'PRESENCE_CHECK', participant.id, actor.userId, {
      check_id: checkId,
      expires_at: expiresAt,
    })
    return { check_id: checkId, participant_id: participant.id, expires_at: expiresAt }
  }

  async confirmPresence(rawTicket: string, checkId: string) {
    const { participant, session } = await this.requireAdmittedParticipant(rawTicket)
    const checks = await LiveEngagementEvent.findAll({
      where: { liveSessionId: session.id, participantId: participant.id, eventType: 'PRESENCE_CHECK' },
      order: [['occurredAt', 'DESC']],
      limit: 20,
    })
    const checkEvent = checks.find((ev) => ev.payload?.check_id === checkId)
    if (!checkEvent) throw new NotFoundError('Contrôle de présence introuvable.')
    const expiresAt = new Date(String(checkEvent.payload?.expires_at ?? 0)).getTime()
    if (Date.now() > expiresAt) {
      await this.recordEvent(session.id, 'PRESENCE_MISSED', participant.id, null, { check_id: checkId })
      throw new ConflictError('Délai d’1 minute expiré : vous êtes marqué comme pas présent.')
    }
    await participant.update({ lastSeenAt: new Date() })
    await this.recordEvent(session.id, 'PRESENCE_CONFIRMED', participant.id, null, { check_id: checkId })
    return { status: 'PRESENT', check_id: checkId }
  }

  async participantToken(rawTicket: string) {
    const ticket = verifyTicket(rawTicket)
    const participant = await LiveParticipant.findOne({ where: { id: ticket.participantId, liveSessionId: ticket.liveSessionId } })
    if (!participant) throw new UnauthorizedError('Participant introuvable.', 'PARTICIPANT_NOT_FOUND')
    if (participant.status === 'DENIED') {
      throw new ForbiddenError('Votre demande d’accès à ce live a été refusée.', 'PARTICIPANT_DENIED')
    }
    if (participant.status !== 'ADMITTED') {
      throw new ForbiddenError('Le formateur doit vous admettre dans le live avant la connexion.', 'PARTICIPANT_NOT_ADMITTED')
    }
    const session = await this.findSession(participant.liveSessionId)
    if (session.status !== 'LIVE' || !session.roomName) throw new ConflictError('La salle LiveKit n’est pas active.')
    await participant.update({ lastSeenAt: new Date() })
    const config = liveKitConfig()
    const approvedPresentation = await LivePresentationRequest.findOne({ where: { liveSessionId: session.id, participantId: participant.id, status: 'APPROVED' } })
    const canPresent = Boolean(approvedPresentation)
    return { url: config.url, room_name: session.roomName, token: createRoomToken(session.roomName, participant.id, participant.name, 'participant', canPresent), token_expires_in: 3600, can_present: canPresent }
  }

  async presentationRequest(rawTicket: string, note?: string) {
    const { participant, session } = await this.requireAdmittedParticipant(rawTicket)
    const request = await LivePresentationRequest.create({ liveSessionId: session.id, participantId: participant.id, note: note ?? null })
    await this.recordEvent(session.id, 'PRESENTATION_REQUESTED', participant.id, null, { request_id: request.id })
    return request.toSafeJSON()
  }

  async reaction(rawTicket: string, reaction: string) {
    const { participant, session } = await this.requireAdmittedParticipant(rawTicket)
    const event = await this.recordEvent(session.id, 'REACTION', participant.id, null, { reaction })
    return event.toSafeJSON()
  }

  async sendParticipantChat(rawTicket: string, message: string) {
    const { participant, session } = await this.requireAdmittedParticipant(rawTicket)
    if (session.status === 'ENDED' || session.status === 'CANCELLED') {
      throw new ConflictError('Le chat est fermé pour ce live.')
    }
    const event = await this.recordEvent(session.id, 'CHAT_MESSAGE', participant.id, participant.userId ?? null, {
      message,
      sender_name: participant.name,
      sender_role: 'participant',
    })
    return {
      id: event.id,
      sender_name: participant.name,
      sender_role: 'participant' as const,
      message,
      occurred_at: event.occurredAt,
    }
  }

  async listParticipantChat(rawTicket: string) {
    const { session } = await this.requireAdmittedParticipant(rawTicket)
    return this.getChatMessages(session.id)
  }

  async sendHostChat(actor: Actor, sessionId: string, message: string) {
    const session = await this.findSession(sessionId, true)
    assertManager(session, actor)
    if (session.status === 'ENDED' || session.status === 'CANCELLED') {
      throw new ConflictError('Le chat est fermé pour ce live.')
    }
    const sender = await User.findByPk(actor.userId)
    const senderName = sender?.name || session.teacher?.name || 'Formateur'
    const event = await this.recordEvent(session.id, 'CHAT_MESSAGE', null, actor.userId, {
      message,
      sender_name: senderName,
      sender_role: 'teacher',
    })
    return {
      id: event.id,
      sender_name: senderName,
      sender_role: 'teacher' as const,
      message,
      occurred_at: event.occurredAt,
    }
  }

  async listHostChat(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    return this.getChatMessages(session.id)
  }

  private async getChatMessages(liveSessionId: string) {
    const events = await LiveEngagementEvent.findAll({
      where: { liveSessionId, eventType: 'CHAT_MESSAGE' },
      order: [['occurredAt', 'DESC']],
      limit: 120,
    })
    return events.reverse().map((ev) => ({
      id: ev.id,
      sender_name: String(ev.payload?.sender_name ?? 'Participant'),
      sender_role: ev.payload?.sender_role === 'teacher' ? 'teacher' : 'participant',
      message: String(ev.payload?.message ?? ''),
      occurred_at: ev.occurredAt,
    }))
  }

  async createActivity(actor: Actor, sessionId: string, input: CreateActivityInput) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    if (session.status === 'ENDED' || session.status === 'CANCELLED') throw new ConflictError('Impossible d’ajouter une activité à un live terminé.')
    const now = new Date()
    const activity = await LiveActivity.create({
      liveSessionId: session.id, title: input.title, prompt: input.prompt,
      activityType: input.activity_type, options: input.options ?? null,
      correctAnswer: (input.correct_answer ?? null) as JsonValue, status: 'OPEN', openedAt: now,
    })
    await this.recordEvent(session.id, 'ACTIVITY_OPENED', null, actor.userId, { activity_id: activity.id, activity_type: activity.activityType })
    return activity.toSafeJSON(true)
  }

  async listActivities(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    const activities = await LiveActivity.findAll({ where: { liveSessionId: session.id }, order: [['createdAt', 'ASC']] })
    return activities.map((activity) => activity.toSafeJSON(true))
  }

  async closeActivity(actor: Actor, activityId: string) {
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity) throw new NotFoundError('Activité introuvable.')
    const session = await this.findSession(activity.liveSessionId)
    assertManager(session, actor)
    if (activity.status === 'CLOSED') throw new ConflictError('Cette activité est déjà fermée.')
    await activity.update({ status: 'CLOSED', closedAt: new Date() })
    await this.recordEvent(session.id, 'ACTIVITY_CLOSED', null, actor.userId, { activity_id: activity.id })
    return activity.toSafeJSON(true)
  }

  async respond(activityId: string, input: ActivityResponseInput) {
    const { participant, session } = await this.requireAdmittedParticipant(input.participant_token)
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity) throw new NotFoundError('Activité introuvable.')
    if (activity.liveSessionId !== session.id) throw new ForbiddenError('Cette activité n’appartient pas à votre live.')
    if (session.status !== 'LIVE' || activity.status !== 'OPEN') throw new ConflictError('Cette activité n’accepte plus de réponses.')
    const isCorrect = activity.activityType === 'QUIZ' && activity.correctAnswer !== null
      ? sameJson(input.answer, activity.correctAnswer)
      : null
    const now = new Date()
    const existing = await LiveActivityResponse.findOne({ where: { activityId, participantId: participant.id } })
    const response = existing
      ? await existing.update({ answer: input.answer as JsonValue, isCorrect, submittedAt: now })
      : await LiveActivityResponse.create({ activityId, participantId: participant.id, answer: input.answer as JsonValue, isCorrect, submittedAt: now })
    await participant.update({ lastSeenAt: now })
    // Record ACTIVITY_RESPONSE only on initial submission so engagement.activity_response_count
    // stays aligned with unique participant/activity responses in activityAnalytics.
    if (!existing) {
      await this.recordEvent(session.id, 'ACTIVITY_RESPONSE', participant.id, null, { activity_id: activity.id })
    }
    return response.toSafeJSON()
  }

  async activityAnalytics(actor: Actor, activityId: string) {
    const activity = await LiveActivity.findByPk(activityId)
    if (!activity) throw new NotFoundError('Activité introuvable.')
    const session = await this.findSession(activity.liveSessionId)
    assertManager(session, actor)
    const responses = await LiveActivityResponse.findAll({ where: { activityId }, include: [{ association: 'participant' }], order: [['submittedAt', 'ASC']] })
    const counts = new Map<string, { answer: unknown; count: number }>()
    const timeline = new Map<string, number>()
    for (const response of responses) {
      const key = JSON.stringify(canonical(response.answer))
      const entry = counts.get(key) ?? { answer: response.answer, count: 0 }
      entry.count += 1
      counts.set(key, entry)
      const minute = response.submittedAt.toISOString().slice(0, 16)
      timeline.set(minute, (timeline.get(minute) ?? 0) + 1)
    }
    const options = Array.isArray(activity.options) ? activity.options as Array<{ id: string; label: string }> : []
    const distribution = options.length
      ? options.map((option) => ({ answer: option.id, label: option.label, count: responses.filter((response) => sameJson(response.answer, option.id)).length }))
      : [...counts.values()].map((item) => ({ answer: item.answer, label: String(item.answer), count: item.count }))
    return {
      activity: activity.toSafeJSON(true),
      summary: { response_count: responses.length, correct_count: responses.filter((response) => response.isCorrect === true).length, incorrect_count: responses.filter((response) => response.isCorrect === false).length, participant_count: await LiveParticipant.count({ where: { liveSessionId: session.id, status: 'ADMITTED' } }) },
      distribution,
      curve: [...timeline.entries()].map(([minute, count]) => ({ minute: `${minute}:00Z`, count })),
      responses: responses.map((response) => response.toSafeJSON()),
    }
  }

  async engagement(actor: Actor, sessionId: string) {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    const [events, participants, pendingPresentations] = await Promise.all([
      LiveEngagementEvent.findAll({ where: { liveSessionId: session.id }, include: [{ association: 'participant' }], order: [['occurredAt', 'ASC']] }),
      LiveParticipant.findAll({ where: { liveSessionId: session.id }, order: [['createdAt', 'ASC']] }),
      LivePresentationRequest.findAll({ where: { liveSessionId: session.id, status: 'PENDING' }, include: [{ association: 'participant' }], order: [['createdAt', 'ASC']] }),
    ])
    const reactionCounts = new Map<string, number>()
    const latestPresence = new Map<string, { status: 'PRESENT' | 'PENDING' | 'ABSENT'; expiresAt: number }>()
    for (const event of events) {
      if (event.eventType === 'REACTION') {
        const reaction = String(event.payload?.reaction ?? '')
        reactionCounts.set(reaction, (reactionCounts.get(reaction) ?? 0) + 1)
      } else if (event.participantId && event.eventType === 'PRESENCE_CHECK') {
        latestPresence.set(event.participantId, {
          status: 'PENDING',
          expiresAt: new Date(String(event.payload?.expires_at ?? 0)).getTime(),
        })
      } else if (event.participantId && event.eventType === 'PRESENCE_CONFIRMED') {
        latestPresence.set(event.participantId, { status: 'PRESENT', expiresAt: 0 })
      } else if (event.participantId && event.eventType === 'PRESENCE_MISSED') {
        latestPresence.set(event.participantId, { status: 'ABSENT', expiresAt: 0 })
      }
    }
    const nowMs = Date.now()
    const resolvePresence = (participantId: string): 'PRESENT' | 'PENDING' | 'ABSENT' => {
      const entry = latestPresence.get(participantId)
      if (!entry) return 'PRESENT'
      if (entry.status === 'PENDING' && nowMs > entry.expiresAt) return 'ABSENT'
      return entry.status
    }
    const enrolledStudents = session.courseId
      ? await CourseEnrollment.findAll({
          where: { courseId: session.courseId },
          include: [{ model: User, as: 'user' }],
          order: [['enrolledAt', 'ASC']],
        })
      : []
    const participantByUserId = new Map(
      participants
        .filter((p) => Boolean(p.userId))
        .map((p) => [p.userId as string, p]),
    )
    const attendance = [
      ...participants
        .filter((p) => p.status === 'ADMITTED')
        .map((p) => ({
          participant_id: p.id,
          user_id: p.userId,
          name: p.name,
          email: p.email,
          presence_status: resolvePresence(p.id),
          last_seen_at: p.lastSeenAt,
        })),
      ...enrolledStudents
        .filter((enr) => {
          const existing = participantByUserId.get(enr.userId)
          return !existing || existing.status !== 'ADMITTED'
        })
        .map((enr) => {
          const existing = participantByUserId.get(enr.userId)
          return {
            participant_id: existing?.id ?? null,
            user_id: enr.userId,
            name: enr.user?.name ?? existing?.name ?? 'Apprenant inscrit',
            email: enr.user?.email ?? existing?.email ?? '',
            presence_status: existing?.status === 'DENIED' ? ('ABSENT' as const) : ('NOT_JOINED' as const),
            last_seen_at: existing?.lastSeenAt ?? null,
          }
        }),
    ]
    return {
      live_session_id: session.id,
      summary: {
        participant_count: participants.length,
        waiting_count: participants.filter((participant) => participant.status === 'WAITING').length,
        admitted_count: participants.filter((participant) => participant.status === 'ADMITTED').length,
        reaction_count: [...reactionCounts.values()].reduce((sum, count) => sum + count, 0),
        activity_response_count: events.filter((event) => event.eventType === 'ACTIVITY_RESPONSE').length,
      },
      reactions: [...reactionCounts.entries()].map(([reaction, count]) => ({ reaction, count })),
      pending_presentation_requests: pendingPresentations.map((request) => request.toSafeJSON()),
      timeline: events.map((event) => event.toSafeJSON()),
      participants: participants.map((participant) => ({
        ...participant.toSafeJSON(),
        presence_status: participant.status === 'ADMITTED' ? resolvePresence(participant.id) : undefined,
      })),
      attendance,
    }
  }

  async reviewPresentation(actor: Actor, sessionId: string, participantId: string, requestId: string, status: 'APPROVED' | 'DENIED') {
    const session = await this.findSession(sessionId)
    assertManager(session, actor)
    const request = await LivePresentationRequest.findOne({ where: { id: requestId, liveSessionId: session.id, participantId } })
    if (!request) throw new NotFoundError('Demande de présentation introuvable.')
    if (request.status !== 'PENDING') throw new ConflictError('Cette demande a déjà été traitée.')
    await request.update({ status, reviewedBy: actor.userId, reviewedAt: new Date() })
    await this.recordEvent(session.id, status === 'APPROVED' ? 'PRESENTATION_APPROVED' : 'PRESENTATION_DENIED', request.participantId, actor.userId, { request_id: request.id })
    return request.toSafeJSON()
  }

  private async findSession(sessionId: string, includeRelations = false) {
    const session = await LiveSession.findByPk(sessionId, includeRelations
      ? { include: [{ association: 'teacher' }, { association: 'course' }] }
      : undefined)
    if (!session) throw new NotFoundError('Live introuvable.')
    return session
  }

  private async requireAdmittedParticipant(rawTicket: string) {
    const ticket = verifyTicket(rawTicket)
    const participant = await LiveParticipant.findOne({ where: { id: ticket.participantId, liveSessionId: ticket.liveSessionId } })
    if (!participant) throw new UnauthorizedError('Participant introuvable.', 'PARTICIPANT_NOT_FOUND')
    if (participant.status !== 'ADMITTED') throw new ForbiddenError('Vous devez être admis dans le live pour effectuer cette action.')
    const session = await this.findSession(participant.liveSessionId)
    if (session.status !== 'LIVE') throw new ConflictError('Le live n’est pas en cours.')
    return { participant, session }
  }

  private async recordEvent(liveSessionId: string, eventType: string, participantId: string | null, actorUserId: string | null, payload: Record<string, unknown> | null = null) {
    return LiveEngagementEvent.create({ liveSessionId, eventType, participantId, actorUserId, payload, occurredAt: new Date() })
  }
}
