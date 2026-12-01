import { describe, expect, it } from 'vitest'
import {
  courseIdParamsSchema,
  courseStatusSchema,
  createCourseSchema,
  createLessonSchema,
  createModuleSchema,
  moduleIdParamsSchema,
  updateCourseSchema,
} from '../modules/courses/course.schema.js'

describe('validation Schemas Cours', () => {
  describe('courseIdParamsSchema & moduleIdParamsSchema', () => {
    it('valide un UUID valide dans les paramètres d’URL', () => {
      const validUuid = '123e4567-e89b-12d3-a456-426614174000'
      expect(courseIdParamsSchema.safeParse({ id: validUuid }).success).toBe(true)
      expect(moduleIdParamsSchema.safeParse({ moduleId: validUuid }).success).toBe(true)
    })

    it('refuse un UUID mal formé', () => {
      expect(courseIdParamsSchema.safeParse({ id: 'invalid-id' }).success).toBe(false)
      expect(moduleIdParamsSchema.safeParse({ moduleId: 'invalid-id' }).success).toBe(false)
    })
  })

  describe('courseStatusSchema', () => {
    it('accepte les 3 statuts valides: DRAFT, PUBLISHED, ARCHIVED', () => {
      expect(courseStatusSchema.safeParse('DRAFT').success).toBe(true)
      expect(courseStatusSchema.safeParse('PUBLISHED').success).toBe(true)
      expect(courseStatusSchema.safeParse('ARCHIVED').success).toBe(true)
    })

    it('refuse tout autre statut non défini', () => {
      expect(courseStatusSchema.safeParse('PENDING').success).toBe(false)
      expect(courseStatusSchema.safeParse('DELETED').success).toBe(false)
      expect(courseStatusSchema.safeParse('').success).toBe(false)
    })
  })

  describe('createCourseSchema', () => {
    it('valide un cours avec titre et description', () => {
      const parsed = createCourseSchema.parse({
        title: '  Node.js Backend  ',
        description: '  Description détaillée  ',
      })
      expect(parsed.title).toBe('Node.js Backend')
      expect(parsed.description).toBe('Description détaillée')
    })

    it('refuse un titre vide ou de moins de 2 caractères', () => {
      expect(createCourseSchema.safeParse({ title: '   ' }).success).toBe(false)
      expect(createCourseSchema.safeParse({ title: 'A' }).success).toBe(false)
    })

    it('refuse un titre dépassant 190 caractères', () => {
      const longTitle = 'a'.repeat(191)
      expect(createCourseSchema.safeParse({ title: longTitle }).success).toBe(false)
    })
  })

  describe('updateCourseSchema', () => {
    it('valide une mise à jour avec au moins un champ présent', () => {
      expect(updateCourseSchema.safeParse({ title: 'Nouveau titre' }).success).toBe(true)
      expect(updateCourseSchema.safeParse({ description: 'Nouvelle desc' }).success).toBe(true)
      expect(updateCourseSchema.safeParse({ status: 'ARCHIVED' }).success).toBe(true)
    })

    it('refuse un objet vide sans aucun champ à mettre à jour', () => {
      const result = updateCourseSchema.safeParse({})
      expect(result.success).toBe(false)
    })

    it('refuse un statut invalide lors de la mise à jour', () => {
      expect(updateCourseSchema.safeParse({ status: 'UNKNOWN' }).success).toBe(false)
    })
  })

  describe('createModuleSchema', () => {
    it('valide la création d’un module', () => {
      const parsed = createModuleSchema.parse({
        title: '  Module 1: Bases  ',
        description: 'Introduction',
      })
      expect(parsed.title).toBe('Module 1: Bases')
      expect(parsed.description).toBe('Introduction')
    })

    it('refuse un titre de module trop court', () => {
      expect(createModuleSchema.safeParse({ title: ' ' }).success).toBe(false)
    })
  })

  describe('createLessonSchema', () => {
    it('valide la création d’une leçon avec contenu', () => {
      const parsed = createLessonSchema.parse({
        title: '  Leçon 1  ',
        content: '  Contenu markdown ou texte  ',
      })
      expect(parsed.title).toBe('Leçon 1')
      expect(parsed.content).toBe('Contenu markdown ou texte')
    })

    it('valide la création d’une leçon sans contenu optionnel', () => {
      const parsed = createLessonSchema.parse({
        title: 'Leçon 2',
      })
      expect(parsed.title).toBe('Leçon 2')
      expect(parsed.content).toBeUndefined()
    })

    it('refuse un titre de leçon manquant ou inférieur à 2 caractères', () => {
      expect(createLessonSchema.safeParse({}).success).toBe(false)
      expect(createLessonSchema.safeParse({ title: 'A' }).success).toBe(false)
    })
  })
})
