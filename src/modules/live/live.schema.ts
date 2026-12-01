import { z } from 'zod'

export const liveIdParamsSchema = z.object({ liveSessionId: z.string().uuid() })
export const liveAndParticipantParamsSchema = z.object({
  liveSessionId: z.string().uuid(),
  participantId: z.string().uuid(),
})
export const activityIdParamsSchema = z.object({ activityId: z.string().uuid() })
export const publicSlugParamsSchema = z.object({ slug: z.string().min(3).max(220) })

export const createLiveSchema = z.object({
  title: z.string().trim().min(3).max(190),
  description: z.string().trim().max(5000).optional(),
  course_id: z.string().uuid().nullable().optional(),
  scheduled_at: z.iso.datetime({ offset: true }),
  duration_minutes: z.coerce.number().int().min(5).max(480).default(60),
  is_public: z.boolean().default(true),
  requires_auth: z.boolean().default(false),
})

export const guestJoinSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(190),
})

export const participantTokenSchema = z.object({ participant_token: z.string().min(32).max(4096) })
export const presentationRequestSchema = participantTokenSchema.extend({ note: z.string().trim().max(500).optional() })
export const liveReactionSchema = participantTokenSchema.extend({
  reaction: z.enum(['👏', '❤️', '🔥', '👍', '😂', '❓', '👋']),
})
export const participantChatSchema = participantTokenSchema.extend({
  message: z.string().trim().min(1).max(1000),
})
export const hostChatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
})

const activityOptionSchema = z.object({ id: z.string().trim().min(1).max(80), label: z.string().trim().min(1).max(500) })
export const createLiveActivitySchema = z.object({
  title: z.string().trim().min(2).max(190),
  prompt: z.string().trim().min(2).max(5000),
  activity_type: z.enum(['QUIZ', 'POLL', 'WORD_CLOUD', 'OPEN_QUESTION']),
  options: z.array(activityOptionSchema).max(30).optional(),
  correct_answer: z.unknown().optional(),
}).superRefine((value, context) => {
  if ((value.activity_type === 'QUIZ' || value.activity_type === 'POLL') && (value.options?.length ?? 0) < 2) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Un quiz ou sondage doit proposer au moins deux choix.' })
  }
  const optionIds = (value.options ?? []).map((option) => option.id)
  if (new Set(optionIds).size !== optionIds.length) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Les identifiants des choix doivent être uniques.' })
  }
  if (value.activity_type === 'QUIZ' && value.correct_answer === undefined) {
    context.addIssue({ code: 'custom', path: ['correct_answer'], message: 'La bonne réponse est requise pour un quiz.' })
  }
  if (value.activity_type === 'QUIZ' && typeof value.correct_answer === 'string' && !optionIds.includes(value.correct_answer)) {
    context.addIssue({ code: 'custom', path: ['correct_answer'], message: 'La bonne réponse doit correspondre à un choix proposé.' })
  }
})

export const activityResponseSchema = participantTokenSchema.extend({
  answer: z.union([z.string(), z.number(), z.boolean(), z.array(z.unknown()), z.record(z.string(), z.unknown())]),
})

export const presentationReviewSchema = z.object({ status: z.enum(['APPROVED', 'DENIED']) })
export const presenceConfirmSchema = participantTokenSchema.extend({ check_id: z.string().uuid() })
