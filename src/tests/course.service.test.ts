import { beforeEach, describe, expect, it } from 'vitest'
import { initializeModels } from '../database/models.js'
import type {
  CreateCourseRecord,
  CreateLessonRecord,
  CreateModuleRecord,
  ICourseRepository,
} from '../modules/courses/course.repository.js'
import { Course, type CourseStatus } from '../modules/courses/course.model.js'
import { CourseModule } from '../modules/courses/course-module.model.js'
import { CourseLesson } from '../modules/courses/course-lesson.model.js'
import { CourseService, assertCanManageCourse } from '../modules/courses/course.service.js'

initializeModels()

class InMemoryCourseRepository implements ICourseRepository {
  private courses: Course[] = []
  private modules: CourseModule[] = []
  private lessons: CourseLesson[] = []

  async findById(id: string): Promise<Course | null> {
    return this.courses.find((c) => c.id === id && !c.isDeleted) ?? null
  }

  async create(data: CreateCourseRecord): Promise<Course> {
    const course = Course.build({
      id: `course-${this.courses.length + 1}`,
      title: data.title,
      description: data.description ?? null,
      teacherId: data.teacherId,
      status: data.status ?? 'DRAFT',
      isDeleted: data.isDeleted ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    this.courses.push(course)
    return course
  }

  async update(
      id: string,
      data: Partial<{
      title: string
      description?: string | null
      status: CourseStatus
      isDeleted: boolean
    }>,
  ): Promise<Course | null> {
    const course = this.courses.find((c) => c.id === id)
    if (!course) return null
    if (data.title !== undefined) course.title = data.title
    if (data.description !== undefined) course.description = data.description
    if (data.status !== undefined) course.status = data.status
    if (data.isDeleted !== undefined) course.isDeleted = data.isDeleted
    return course
  }

  async list(page = 1, limit = 10): Promise<Course[]> {
    const notDeleted = this.courses.filter((c) => !c.isDeleted)
    const offset = (page - 1) * limit
    return notDeleted.slice(offset, offset + limit)
  }

  async createModule(data: CreateModuleRecord): Promise<CourseModule> {
    const mod = CourseModule.build({
      id: `module-${this.modules.length + 1}`,
      courseId: data.courseId,
      title: data.title,
      description: data.description ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    this.modules.push(mod)
    return mod
  }

  async findModuleByIdWithCourse(moduleId: string): Promise<CourseModule | null> {
    const mod = this.modules.find((m) => m.id === moduleId)
    if (!mod) return null
    const course = this.courses.find((c) => c.id === mod.courseId)
    mod.course = course
    return mod
  }

  async createLesson(data: CreateLessonRecord): Promise<CourseLesson> {
    const lesson = CourseLesson.build({
      id: `lesson-${this.lessons.length + 1}`,
      moduleId: data.moduleId,
      title: data.title,
      content: data.content ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    this.lessons.push(lesson)
    return lesson
  }
}

describe('CourseService', () => {
  let repository: InMemoryCourseRepository
  let service: CourseService

  beforeEach(() => {
    repository = new InMemoryCourseRepository()
    service = new CourseService(repository)
  })

  it('crée un cours avec status DRAFT par défaut et is_deleted à false', async () => {
    const result = await service.create('teacher-1', {
      title: 'Node.js & Express Avancé',
      description: 'Apprendre le backend sécurisé',
    })

    expect(result.id).toBeTruthy()
    expect(result.title).toBe('Node.js & Express Avancé')
    expect(result.teacher_id).toBe('teacher-1')
    expect(result.status).toBe('DRAFT')
    expect(result.is_deleted).toBe(false)
  })

  it('liste uniquement les cours non supprimés (isDeleted === false)', async () => {
    const c1 = await service.create('teacher-1', { title: 'Cours 1' })
    await service.create('teacher-1', { title: 'Cours 2' })

    await service.deleteDraft(c1.id, { userId: 'teacher-1', role: 'teacher' })

    const list = await service.list()
    expect(list).toHaveLength(1)
    expect(list[0]?.title).toBe('Cours 2')
  })

  it('pagine la liste des cours avec page et limit', async () => {
    await service.create('teacher-1', { title: 'Cours A' })
    await service.create('teacher-1', { title: 'Cours B' })
    await service.create('teacher-1', { title: 'Cours C' })

    const page1 = await service.list(1, 2)
    expect(page1).toHaveLength(2)
    expect(page1[0]?.title).toBe('Cours A')
    expect(page1[1]?.title).toBe('Cours B')

    const page2 = await service.list(2, 2)
    expect(page2).toHaveLength(1)
    expect(page2[0]?.title).toBe('Cours C')
  })

  it('supprime un brouillon via soft delete (isDeleted = true)', async () => {
    const course = await service.create('teacher-1', { title: 'Brouillon à supprimer' })
    const result = await service.deleteDraft(course.id, { userId: 'teacher-1', role: 'teacher' })

    expect(result.message).toBe('Brouillon supprimé avec succès.')
    await expect(service.show(course.id)).rejects.toMatchObject({ status: 404 })
  })

  it('refuse de supprimer un cours déjà publié (400 Bad Request)', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Publié' })
    await service.publish(course.id, { userId: 'teacher-1', role: 'teacher' })

    await expect(
      service.deleteDraft(course.id, { userId: 'teacher-1', role: 'teacher' }),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('publie un cours avec POST /courses/:id/publish (statut PUBLISHED)', async () => {
    const course = await service.create('teacher-1', { title: 'Brouillon à publier' })
    expect(course.status).toBe('DRAFT')

    const published = await service.publish(course.id, { userId: 'teacher-1', role: 'teacher' })
    expect(published.status).toBe('PUBLISHED')
  })

  it('refuse la publication par un autre enseignant (403 Forbidden)', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Protégé' })

    await expect(
      service.publish(course.id, { userId: 'teacher-2', role: 'teacher' }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('ajoute un module à un cours avec POST /courses/:id/modules', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Complet' })

    const mod = await service.addModule(
      course.id,
      { userId: 'teacher-1', role: 'teacher' },
      { title: 'Module 1 : Les bases', description: 'Introduction aux fondamentaux' },
    )

    expect(mod.id).toBeTruthy()
    expect(mod.title).toBe('Module 1 : Les bases')
    expect(mod.course_id).toBe(course.id)
  })

  it('refuse l’ajout de module par un autre enseignant (403 Forbidden)', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Enseignant 1' })

    await expect(
      service.addModule(
        course.id,
        { userId: 'teacher-2', role: 'teacher' },
        { title: 'Module Non Autorisé' },
      ),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('ajoute une leçon à un module avec POST /courses/modules/:moduleId/lessons', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Complet' })
    const mod = await service.addModule(
      course.id,
      { userId: 'teacher-1', role: 'teacher' },
      { title: 'Module 1' },
    )

    const lesson = await service.addLesson(
      mod.id,
      { userId: 'teacher-1', role: 'teacher' },
      {
        title: 'Leçon 1 : Première étape',
        content: 'Contenu détaillé de la leçon',
      },
    )

    expect(lesson.id).toBeTruthy()
    expect(lesson.title).toBe('Leçon 1 : Première étape')
    expect(lesson.module_id).toBe(mod.id)
    expect(lesson.content).toBe('Contenu détaillé de la leçon')
  })

  it('refuse l’ajout de leçon par un autre enseignant (403 Forbidden)', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Enseignant 1' })
    const mod = await service.addModule(
      course.id,
      { userId: 'teacher-1', role: 'teacher' },
      { title: 'Module 1' },
    )

    await expect(
      service.addLesson(
        mod.id,
        { userId: 'teacher-2', role: 'teacher' },
        { title: 'Leçon Non Autorisée' },
      ),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('affiche les détails d’un cours existant', async () => {
    const created = await service.create('teacher-1', {
      title: 'Détail Cours',
      description: 'Description du cours',
    })

    const found = await service.show(created.id)
    expect(found.id).toBe(created.id)
    expect(found.title).toBe('Détail Cours')
    expect(found.description).toBe('Description du cours')
  })

  it('refuse d’afficher un cours inexistant (404 Not Found)', async () => {
    await expect(service.show('unknown-course-id')).rejects.toMatchObject({
      status: 404,
    })
  })

  it('met à jour un cours par son enseignant propriétaire', async () => {
    const course = await service.create('teacher-1', {
      title: 'Titre Original',
      description: 'Desc Originale',
    })

    const updated = await service.update(
      course.id,
      { userId: 'teacher-1', role: 'teacher' },
      {
        title: 'Titre Modifié',
        description: 'Nouvelle description',
        status: 'ARCHIVED',
      },
    )

    expect(updated.title).toBe('Titre Modifié')
    expect(updated.description).toBe('Nouvelle description')
    expect(updated.status).toBe('ARCHIVED')
  })

  it('permet à un administrateur de modifier un cours', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Propriétaire' })

    const updated = await service.update(
      course.id,
      { userId: 'admin-1', role: 'admin' },
      { title: 'Titre Modifié par Admin' },
    )

    expect(updated.title).toBe('Titre Modifié par Admin')
  })

  it('refuse la modification d’un cours par un autre enseignant (403 Forbidden)', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Protégé' })

    await expect(
      service.update(
        course.id,
        { userId: 'teacher-2', role: 'teacher' },
        { title: 'Tentative de hack' },
      ),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuse la modification d’un cours inexistant (404 Not Found)', async () => {
    await expect(
      service.update(
        'unknown-id',
        { userId: 'teacher-1', role: 'teacher' },
        { title: 'Nouveau titre' },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('permet à un administrateur de supprimer un brouillon', async () => {
    const course = await service.create('teacher-1', { title: 'Brouillon Enseignant' })
    const result = await service.deleteDraft(course.id, { userId: 'admin-1', role: 'admin' })

    expect(result.message).toBe('Brouillon supprimé avec succès.')
  })

  it('permet à un administrateur de publier un cours', async () => {
    const course = await service.create('teacher-1', { title: 'Brouillon Enseignant' })
    const published = await service.publish(course.id, { userId: 'admin-1', role: 'admin' })

    expect(published.status).toBe('PUBLISHED')
  })

  it('permet à un administrateur d’ajouter un module et une leçon', async () => {
    const course = await service.create('teacher-1', { title: 'Cours Enseignant' })
    const mod = await service.addModule(
      course.id,
      { userId: 'admin-1', role: 'admin' },
      { title: 'Module Admin' },
    )
    expect(mod.title).toBe('Module Admin')

    const lesson = await service.addLesson(
      mod.id,
      { userId: 'admin-1', role: 'admin' },
      { title: 'Leçon Admin' },
    )
    expect(lesson.title).toBe('Leçon Admin')
  })

  it('refuse l’ajout de module à un cours inexistant (404 Not Found)', async () => {
    await expect(
      service.addModule(
        'non-existing-course',
        { userId: 'teacher-1', role: 'teacher' },
        { title: 'Module' },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('refuse l’ajout de leçon à un module inexistant (404 Not Found)', async () => {
    await expect(
      service.addLesson(
        'non-existing-module',
        { userId: 'teacher-1', role: 'teacher' },
        { title: 'Leçon' },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })
})

describe('assertCanManageCourse (fonction utilitaire)', () => {
  it('laisse passer si l’utilisateur est admin', () => {
    expect(() =>
      assertCanManageCourse(
        { teacherId: 'teacher-1' },
        { userId: 'admin-1', role: 'admin' },
      ),
    ).not.toThrow()
  })

  it('laisse passer si l’utilisateur est l’enseignant propriétaire', () => {
    expect(() =>
      assertCanManageCourse(
        { teacherId: 'teacher-1' },
        { userId: 'teacher-1', role: 'teacher' },
      ),
    ).not.toThrow()
  })

  it('lève une ForbiddenError (403) si l’utilisateur n’est ni admin ni le propriétaire', () => {
    expect(() =>
      assertCanManageCourse(
        { teacherId: 'teacher-1' },
        { userId: 'teacher-2', role: 'teacher' },
        'Erreur personnalisée',
      ),
    ).toThrowError(/Erreur personnalisée/)
  })
})
