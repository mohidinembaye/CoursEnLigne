import { describe, expect, it } from 'vitest'
import {
  bulkEnrollBodySchema,
  bulkEnrollParamsSchema,
  courseIdParamsSchema,
  enrollmentIdParamsSchema,
  manualEnrollSchema,
  progressParamsSchema,
  updateProgressSchema,
} from '../modules/enrollments/enrollment.schema.js'

describe('validation Schemas Enrollments', () => {
  const validUuid1 = '123e4567-e89b-12d3-a456-426614174000'
  const validUuid2 = '223e4567-e89b-12d3-a456-426614174001'

  describe('params schemas (courseId, enrollmentId, progress)', () => {
    it('valide courseIdParamsSchema avec un UUID', () => {
      expect(courseIdParamsSchema.safeParse({ courseId: validUuid1 }).success).toBe(true)
      expect(courseIdParamsSchema.safeParse({ courseId: 'not-uuid' }).success).toBe(false)
    })

    it('valide enrollmentIdParamsSchema avec un UUID', () => {
      expect(enrollmentIdParamsSchema.safeParse({ enrollmentId: validUuid1 }).success).toBe(true)
      expect(enrollmentIdParamsSchema.safeParse({ enrollmentId: '1234' }).success).toBe(false)
    })

    it('valide progressParamsSchema avec enrollmentId et lessonId UUID', () => {
      expect(
        progressParamsSchema.safeParse({
          enrollmentId: validUuid1,
          lessonId: validUuid2,
        }).success,
      ).toBe(true)
    })

    it('refuse progressParamsSchema si l’un des identifiants est invalide', () => {
      expect(
        progressParamsSchema.safeParse({
          enrollmentId: validUuid1,
          lessonId: 'invalid-id',
        }).success,
      ).toBe(false)
      expect(
        progressParamsSchema.safeParse({
          enrollmentId: 'invalid-id',
          lessonId: validUuid2,
        }).success,
      ).toBe(false)
    })
  })

  describe('manualEnrollSchema', () => {
    it('valide une inscription manuelle avec un user_id UUID', () => {
      const parsed = manualEnrollSchema.parse({ user_id: validUuid1 })
      expect(parsed.user_id).toBe(validUuid1)
    })

    it('refuse un user_id invalide ou absent', () => {
      expect(manualEnrollSchema.safeParse({ user_id: 'bad-uuid' }).success).toBe(false)
      expect(manualEnrollSchema.safeParse({}).success).toBe(false)
    })
  })

  describe('updateProgressSchema', () => {
    it('accepte is_completed explicite à true ou false', () => {
      expect(updateProgressSchema.parse({ is_completed: true }).is_completed).toBe(true)
      expect(updateProgressSchema.parse({ is_completed: false }).is_completed).toBe(false)
    })

    it('utilise true par défaut si is_completed n’est pas fourni', () => {
      expect(updateProgressSchema.parse({}).is_completed).toBe(true)
    })

    it('refuse une valeur non booléenne', () => {
      expect(updateProgressSchema.safeParse({ is_completed: 'oui' }).success).toBe(false)
    })
  })

  describe('bulkEnroll schemas', () => {
    it('valide un idcours UUID valide dans params', () => {
      expect(bulkEnrollParamsSchema.safeParse({ idcours: validUuid1 }).success).toBe(true)
    })

    it('rejette un idcours non UUID dans params', () => {
      expect(bulkEnrollParamsSchema.safeParse({ idcours: 'invalid-id' }).success).toBe(false)
    })

    it('valide un body correct avec idcours et liste d’étudiants UUID', () => {
      expect(
        bulkEnrollBodySchema.safeParse({
          idcours: validUuid1,
          etudiants: [validUuid1, validUuid2],
        }).success,
      ).toBe(true)
    })

    it('rejette une liste d’étudiants vide', () => {
      expect(
        bulkEnrollBodySchema.safeParse({
          idcours: validUuid1,
          etudiants: [],
        }).success,
      ).toBe(false)
    })

    it('rejette si un des étudiants n’est pas un UUID valide', () => {
      expect(
        bulkEnrollBodySchema.safeParse({
          idcours: validUuid1,
          etudiants: [validUuid1, 'not-a-uuid'],
        }).success,
      ).toBe(false)
    })
  })
})
