export type UserRole = 'admin' | 'teacher' | 'learner'

export interface User {
  id: string
  name: string
  email: string
  phone?: string | null
  role: UserRole
  is_active: boolean
  email_verified: boolean
  email_verified_at: string | null
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export interface LoginResponse {
  user: User
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  session_id: string
}

export interface CourseLesson {
  id: string
  module_id: string
  title: string
  content?: string | null
}

export interface CourseModule {
  id: string
  course_id: string
  title: string
  description?: string | null
  lessons?: CourseLesson[]
}

export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type CoursePriceFilter = 'all' | 'free' | 'paid'

export interface Course {
  id: string
  title: string
  description?: string | null
  price?: number
  teacher_id?: string
  status: CourseStatus
  is_deleted: boolean
  teacher?: Pick<User, 'name'>
  modules?: CourseModule[]
  created_at: string
  updated_at: string
}

export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED'

export interface Enrollment {
  id: string
  user_id: string
  course_id: string
  status: EnrollmentStatus
  enrolled_at: string
  completed_at: string | null
  course?: Course
  user?: User
  lesson_progress?: Array<{ id: string; lesson_id: string; is_completed: boolean; completed_at: string | null }>
}

export interface PaginationMeta {
  page: number
  per_page: number
  total: number
  total_pages: number
}

export type LiveSessionStatus = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELLED'
export type LiveParticipantStatus = 'WAITING' | 'ADMITTED' | 'DENIED'
export type LivePresenceStatus = 'PRESENT' | 'PENDING' | 'ABSENT' | 'NOT_JOINED'
export type LiveActivityType = 'QUIZ' | 'POLL' | 'WORD_CLOUD' | 'OPEN_QUESTION'
export type LiveActivityStatus = 'OPEN' | 'CLOSED'
export type LiveReactionEmoji = '👏' | '❤️' | '🔥' | '👍' | '😂' | '❓' | '👋'

export interface LiveSession {
  id: string
  teacher_id: string
  course_id: string | null
  title: string
  description: string | null
  slug: string
  scheduled_at: string
  duration_minutes: number
  status: LiveSessionStatus
  is_public: boolean
  requires_auth: boolean
  room_name: string | null
  started_at: string | null
  ended_at: string | null
  teacher?: { name: string }
  course?: Course
  participants?: LiveParticipant[]
  created_at: string
  updated_at: string
}

export interface LiveParticipant {
  id: string
  live_session_id: string
  user_id: string | null
  name: string
  status: LiveParticipantStatus
  presence_status?: 'PRESENT' | 'PENDING' | 'ABSENT'
  admitted_at: string | null
  last_seen_at: string | null
  created_at: string
  updated_at: string
}

export interface LiveActivityOption {
  id: string
  label: string
}

export interface LiveActivity {
  id: string
  live_session_id: string
  title: string
  prompt: string
  activity_type: LiveActivityType
  options: LiveActivityOption[] | null
  correct_answer?: unknown
  status: LiveActivityStatus
  opened_at: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

export interface LivePresentationRequest {
  id: string
  live_session_id: string
  participant_id: string
  note: string | null
  status: 'PENDING' | 'APPROVED' | 'DENIED'
  participant?: { id: string; name: string }
  created_at: string
}

export interface LiveEngagementEvent {
  id: string
  live_session_id: string
  participant_id: string | null
  event_type: string
  payload: Record<string, unknown> | null
  occurred_at: string
  participant?: { id: string; name: string }
}

export interface LiveEngagement {
  live_session_id: string
  summary: {
    participant_count: number
    waiting_count: number
    admitted_count: number
    reaction_count: number
    activity_response_count: number
  }
  reactions: Array<{ reaction: string; count: number }>
  pending_presentation_requests: LivePresentationRequest[]
  timeline: LiveEngagementEvent[]
  participants: LiveParticipant[]
  attendance?: Array<{
    participant_id: string | null
    user_id: string | null
    name: string
    email: string
    presence_status: LivePresenceStatus
    last_seen_at: string | null
  }>
}

export interface LiveActivityAnalytics {
  activity: LiveActivity
  summary: {
    response_count: number
    correct_count: number
    incorrect_count: number
    participant_count: number
  }
  distribution: Array<{ answer: unknown; label: string; count: number }>
  curve: Array<{ minute: string; count: number }>
  responses: Array<{
    id: string
    participant_id: string
    answer: unknown
    is_correct: boolean | null
    submitted_at: string
    participant?: { id: string; name: string; email?: string }
  }>
}

export interface LiveKitConnection {
  url: string
  room_name: string
  token: string
  token_expires_in: number
  can_present?: boolean
}

export interface LiveChatMessage {
  id: string
  sender_name: string
  sender_role: 'teacher' | 'participant'
  message: string
  occurred_at: string
}
