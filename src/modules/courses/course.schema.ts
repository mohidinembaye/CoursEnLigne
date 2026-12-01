import { z } from 'zod'

export const courseIdParamsSchema = z.object({
  id: z.string().uuid('Identifiant de cours invalide.'),
})

export const moduleIdParamsSchema = z.object({
  moduleId: z.string().uuid('Identifiant de module invalide.'),
})
export const courseLearnersParamsSchema = z.object({ courseId: z.string().uuid() })
export const courseLearnersQuerySchema = z.object({ search: z.string().trim().min(2).max(120) })

export const courseStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
export type CourseStatusInput = z.infer<typeof courseStatusSchema>

export const createCourseSchema = z.object({
  title: z.string().trim().min(2, 'Le titre doit comporter au moins 2 caractères.').max(190),
  description: z.string().trim().max(5000).optional(),
  price: z.coerce.number().int('Le prix doit être un nombre entier.').min(0, 'Le prix ne peut pas être négatif.').max(1000000).optional(),
})

export const updateCourseSchema = z
  .object({
    title: z.string().trim().min(2, 'Le titre doit comporter au moins 2 caractères.').max(190).optional(),
    description: z.string().trim().max(5000).optional(),
    price: z.coerce.number().int('Le prix doit être un nombre entier.').min(0, 'Le prix ne peut pas être négatif.').max(1000000).optional(),
    status: courseStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Au moins un champ doit être fourni pour la mise à jour.',
  })

export const createModuleSchema = z.object({
  title: z.string().trim().min(2, 'Le titre du module doit comporter au moins 2 caractères.').max(190),
  description: z.string().trim().max(5000).optional(),
})

export const createLessonSchema = z.object({
  title: z.string().trim().min(2, 'Le titre de la leçon doit comporter au moins 2 caractères.').max(190),
  content: z.string().trim().optional(),
})

export type CreateCourseInput = z.infer<typeof createCourseSchema>
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>
export type CreateModuleInput = z.infer<typeof createModuleSchema>
export type CreateLessonInput = z.infer<typeof createLessonSchema>
