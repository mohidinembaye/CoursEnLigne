import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  courseId: z.string().uuid('Identifiant de cours invalide.'),
})

export const enrollmentIdParamsSchema = z.object({
  enrollmentId: z.string().uuid('Identifiant d’inscription invalide.'),
})

export const progressParamsSchema = z.object({
  enrollmentId: z.string().uuid('Identifiant d’inscription invalide.'),
  lessonId: z.string().uuid('Identifiant de leçon invalide.'),
})

export const manualEnrollSchema = z.object({
  user_id: z.string().uuid('Identifiant d’apprenant invalide.'),
})

export const updateProgressSchema = z.object({
  is_completed: z.boolean().default(true),
})

export type ManualEnrollInput = z.infer<typeof manualEnrollSchema>
export type UpdateProgressInput = z.infer<typeof updateProgressSchema>

export const bulkEnrollParamsSchema = z.object({
  idcours: z.string().uuid('Identifiant de cours invalide dans l’URL.'),
})

export const bulkEnrollBodySchema = z.object({
  idcours: z.string().uuid('Identifiant de cours invalide dans le corps de la requête.'),
  etudiants: z
    .array(z.string().uuid('Identifiant d’étudiant invalide.'))
    .min(1, 'La liste des étudiants doit comporter au moins un identifiant.'),
})

export type BulkEnrollParamsInput = z.infer<typeof bulkEnrollParamsSchema>
export type BulkEnrollBodyInput = z.infer<typeof bulkEnrollBodySchema>
