import { beforeEach, describe, expect, it } from 'vitest'
import { initializeModels } from '../database/models.js'
import { User } from '../modules/users/user.model.js'
import { Course } from '../modules/courses/course.model.js'
import { CourseModule } from '../modules/courses/course-module.model.js'
import { CourseLesson } from '../modules/courses/course-lesson.model.js'
import { CourseEnrollment, type EnrollmentStatus } from '../modules/enrollments/enrollment.model.js'
import { LessonProgress } from '../modules/enrollments/lesson-progress.model.js'
import type {
  CreateEnrollmentRecord,
  IEnrollmentRepository,
} from '../modules/enrollments/enrollment.repository.js'
import type {
  CreateCourseRecord,
  ICourseRepository,
} from '../modules/courses/course.repository.js'
import { InMemoryUserRepository } from './fakes/auth-fakes.js'
import { EnrollmentService } from '../modules/enrollments/enrollment.service.js'

initializeModels()

class InMemoryCourseRepository implements ICourseRepository {
  private courses: Course[] = []

  async findById(id: string): Promise<Course | null> {
    return this.courses.find((c) => c.id === id && !c.isDeleted) ?? null
  }
  async create(data: CreateCourseRecord): Promise<Course> {
    const course = Course.build({
      id: `course-${this.courses.length + 1}`,
      title: data.title,
      teacherId: data.teacherId,
      status: data.status ?? 'DRAFT',
      isDeleted: data.isDeleted ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    this.courses.push(course)
    return course
  }
  async update(id: string, data: Partial<Course>): Promise<Course | null> {
    const course = this.courses.find((c) => c.id === id)
    if (!course) return null
    Object.assign(course, data)
    return course
  }
  async list(page = 1, limit = 10): Promise<Course[]> {
    const notDeleted = this.courses.filter((c) => !c.isDeleted)
    const offset = (page - 1) * limit
    return notDeleted.slice(offset, offset + limit)
  }
  async createModule(): Promise<CourseModule> {
    throw new Error('Not implemented')
  }
  async findModuleByIdWithCourse(): Promise<CourseModule | null> {
    throw new Error('Not implemented')
  }
  async createLesson(): Promise<CourseLesson> {
    throw new Error('Not implemented')
  }
}

class InMemoryEnrollmentRepository implements IEnrollmentRepository {
  public enrollments: CourseEnrollment[] = []
  public lessons: CourseLesson[] = []
  public modules: CourseModule[] = []
  public progress: LessonProgress[] = []

  async findByUserAndCourse(userId: string, courseId: string): Promise<CourseEnrollment | null> {
    return this.enrollments.find((e) => e.userId === userId && e.courseId === courseId) ?? null
  }

  async findById(id: string): Promise<CourseEnrollment | null> {
    return this.enrollments.find((e) => e.id === id) ?? null
  }

  async create(data: CreateEnrollmentRecord): Promise<CourseEnrollment> {
    const enrollment = CourseEnrollment.build({
      id: `enrollment-${this.enrollments.length + 1}`,
      userId: data.userId,
      courseId: data.courseId,
      status: data.status ?? 'ACTIVE',
      enrolledAt: data.enrolledAt ?? new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    this.enrollments.push(enrollment)
    return enrollment
  }

  async listByCourse(courseId: string): Promise<CourseEnrollment[]> {
    return this.enrollments.filter((e) => e.courseId === courseId)
  }

  async listByUser(userId: string): Promise<CourseEnrollment[]> {
    return this.enrollments.filter((e) => e.userId === userId)
  }

  async update(
    id: string,
    data: Partial<{
      status: EnrollmentStatus
      completedAt: Date | null
    }>,
  ): Promise<CourseEnrollment | null> {
    const enrollment = await this.findById(id)
    if (!enrollment) return null
    if (data.status !== undefined) enrollment.status = data.status
    if (data.completedAt !== undefined) enrollment.completedAt = data.completedAt
    return enrollment
  }

  async findLessonWithModule(lessonId: string): Promise<CourseLesson | null> {
    const lesson = this.lessons.find((l) => l.id === lessonId)
    if (!lesson) return null
    const module = this.modules.find((m) => m.id === lesson.moduleId)
    lesson.module = module
    return lesson
  }

  async findLessonProgress(
    enrollmentId: string,
    lessonId: string,
  ): Promise<LessonProgress | null> {
    return (
      this.progress.find(
        (p) => p.enrollmentId === enrollmentId && p.lessonId === lessonId,
      ) ?? null
    )
  }

  async upsertLessonProgress(
    enrollmentId: string,
    lessonId: string,
    isCompleted: boolean,
  ): Promise<LessonProgress> {
    let p = await this.findLessonProgress(enrollmentId, lessonId)
    if (p) {
      p.isCompleted = isCompleted
      p.completedAt = isCompleted ? new Date() : null
      return p
    }
    p = LessonProgress.build({
      id: `prog-${this.progress.length + 1}`,
      enrollmentId,
      lessonId,
      isCompleted,
      completedAt: isCompleted ? new Date() : null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    this.progress.push(p)
    return p
  }

  async findActiveEnrollmentsByUserIds(userIds: string[]): Promise<CourseEnrollment[]> {
    return this.enrollments.filter((e) => userIds.includes(e.userId) && e.status === 'ACTIVE')
  }

  async bulkCreateEnrollments(records: CreateEnrollmentRecord[]): Promise<CourseEnrollment[]> {
    const created: CourseEnrollment[] = []
    for (const data of records) {
      const enrollment = CourseEnrollment.build({
        id: `enrollment-${this.enrollments.length + 1}`,
        userId: data.userId,
        courseId: data.courseId,
        status: data.status ?? 'ACTIVE',
        enrolledAt: data.enrolledAt ?? new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      this.enrollments.push(enrollment)
      created.push(enrollment)
    }
    return created
  }
}

describe('EnrollmentService', () => {
  let enrollmentRepo: InMemoryEnrollmentRepository
  let courseRepo: InMemoryCourseRepository
  let userRepo: InMemoryUserRepository
  let service: EnrollmentService

  beforeEach(() => {
    enrollmentRepo = new InMemoryEnrollmentRepository()
    courseRepo = new InMemoryCourseRepository()
    userRepo = new InMemoryUserRepository()
    service = new EnrollmentService(enrollmentRepo, courseRepo, userRepo)
  })

  it('permet à un apprenant de s’auto-inscrire à un cours publié', async () => {
    const course = await courseRepo.create({
      title: 'Docker & Kubernetes',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    const enrollment = await service.selfEnroll(course.id, {
      userId: 'student-1',
      role: 'learner',
    })

    expect(enrollment.id).toBeTruthy()
    expect(enrollment.course_id).toBe(course.id)
    expect(enrollment.user_id).toBe('student-1')
    expect(enrollment.status).toBe('ACTIVE')
  })

  it('refuse l’auto-inscription à un cours en brouillon (400 Bad Request)', async () => {
    const course = await courseRepo.create({
      title: 'Brouillon privé',
      teacherId: 'teacher-1',
      status: 'DRAFT',
    })

    await expect(
      service.selfEnroll(course.id, { userId: 'student-1', role: 'learner' }),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('refuse une double inscription au même cours (409 Conflict)', async () => {
    const course = await courseRepo.create({
      title: 'TypeScript Masterclass',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    await service.selfEnroll(course.id, { userId: 'student-1', role: 'learner' })

    await expect(
      service.selfEnroll(course.id, { userId: 'student-1', role: 'learner' }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('permet à l’enseignant propriétaire de lister les inscrits à son cours', async () => {
    const course = await courseRepo.create({
      title: 'Cours Express',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    await service.selfEnroll(course.id, { userId: 'student-1', role: 'learner' })

    const list = await service.listEnrollmentsByCourse(course.id, {
      userId: 'teacher-1',
      role: 'teacher',
    })

    expect(list).toHaveLength(1)
    expect(list[0]?.user_id).toBe('student-1')
  })

  it('refuse l’accès aux inscrits à un enseignant tiers (403 Forbidden)', async () => {
    const course = await courseRepo.create({
      title: 'Cours Sécurisé',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    await expect(
      service.listEnrollmentsByCourse(course.id, {
        userId: 'teacher-2',
        role: 'teacher',
      }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('permet à l’enseignant d’inscrire manuellement un apprenant', async () => {
    const course = await courseRepo.create({
      title: 'Cours Algo',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    const student = await userRepo.create({
      name: 'Alioune',
      email: 'alioune@test.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    const enrollment = await service.manualEnroll(
      course.id,
      { userId: 'teacher-1', role: 'teacher' },
      { user_id: student.id },
    )

    expect(enrollment.id).toBeTruthy()
    expect(enrollment.user_id).toBe(student.id)
  })

  it('mesure la progression par rapport à la leçon : COMPLETED si terminée, ACTIVE sinon', async () => {
    const course = await courseRepo.create({
      title: 'Cours Complet',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    const mod = CourseModule.build({
      id: 'mod-1',
      courseId: course.id,
      title: 'Module 1',
    })
    enrollmentRepo.modules.push(mod)

    const l1 = CourseLesson.build({ id: 'lesson-1', moduleId: mod.id, title: 'L1' })
    enrollmentRepo.lessons.push(l1)

    const enrollment = await service.selfEnroll(course.id, {
      userId: 'student-1',
      role: 'learner',
    })

    // L'apprenant marque la leçon comme finie -> COMPLETED
    const p1 = await service.updateProgress(enrollment.id, l1.id, {
      userId: 'student-1',
      role: 'learner',
    }, { is_completed: true })

    expect(p1.status).toBe('COMPLETED')
    expect(p1.enrollment_status).toBe('COMPLETED')

    // L'apprenant décoche la leçon -> ACTIVE
    const p2 = await service.updateProgress(enrollment.id, l1.id, {
      userId: 'student-1',
      role: 'learner',
    }, { is_completed: false })

    expect(p2.status).toBe('ACTIVE')
    expect(p2.enrollment_status).toBe('ACTIVE')
  })

  it('refuse la mise à jour de progression par un utilisateur tiers (403 Forbidden)', async () => {
    const course = await courseRepo.create({
      title: 'Cours Protégé',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    const enrollment = await service.selfEnroll(course.id, {
      userId: 'student-1',
      role: 'learner',
    })

    await expect(
      service.updateProgress(enrollment.id, 'any-lesson', {
        userId: 'student-2',
        role: 'learner',
      }, { is_completed: true }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('liste les inscriptions de l’apprenant connecté (myEnrollments)', async () => {
    const course1 = await courseRepo.create({
      title: 'Cours 1',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const course2 = await courseRepo.create({
      title: 'Cours 2',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    await service.selfEnroll(course1.id, { userId: 'student-1', role: 'learner' })
    const userEnrollments = await enrollmentRepo.listByUser('student-1')
    await enrollmentRepo.update(userEnrollments[0]!.id, {
      status: 'COMPLETED',
      completedAt: new Date(),
    })

    await service.selfEnroll(course2.id, { userId: 'student-1', role: 'learner' })

    const list = await service.myEnrollments({ userId: 'student-1', role: 'learner' })
    expect(list).toHaveLength(2)
  })

  it('refuse l’auto-inscription si le cours n’existe pas (404 Not Found)', async () => {
    await expect(
      service.selfEnroll('unknown-course-id', { userId: 'student-1', role: 'learner' }),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('permet à un administrateur de lister les inscrits à un cours', async () => {
    const course = await courseRepo.create({
      title: 'Cours Admin Test',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    await service.selfEnroll(course.id, { userId: 'student-1', role: 'learner' })

    const list = await service.listEnrollmentsByCourse(course.id, {
      userId: 'admin-1',
      role: 'admin',
    })
    expect(list).toHaveLength(1)
  })

  it('refuse de lister les inscrits d’un cours inexistant (404 Not Found)', async () => {
    await expect(
      service.listEnrollmentsByCourse('unknown-course-id', {
        userId: 'teacher-1',
        role: 'teacher',
      }),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('refuse l’inscription manuelle si le cours n’existe pas (404 Not Found)', async () => {
    const student = await userRepo.create({
      name: 'Bob',
      email: 'bob@test.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    await expect(
      service.manualEnroll(
        'unknown-course',
        { userId: 'teacher-1', role: 'teacher' },
        { user_id: student.id },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('refuse l’inscription manuelle par un enseignant non propriétaire (403 Forbidden)', async () => {
    const course = await courseRepo.create({
      title: 'Cours Privé Enseignant 1',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const student = await userRepo.create({
      name: 'Bob',
      email: 'bob@test.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    await expect(
      service.manualEnroll(
        course.id,
        { userId: 'teacher-2', role: 'teacher' },
        { user_id: student.id },
      ),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuse l’inscription manuelle si l’apprenant cible est introuvable (404 Not Found)', async () => {
    const course = await courseRepo.create({
      title: 'Cours Algo',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })

    await expect(
      service.manualEnroll(
        course.id,
        { userId: 'teacher-1', role: 'teacher' },
        { user_id: 'unknown-student-id' },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('refuse l’inscription manuelle si le cours est en brouillon (400 Bad Request)', async () => {
    const course = await courseRepo.create({
      title: 'Brouillon Inscription',
      teacherId: 'teacher-1',
      status: 'DRAFT',
    })
    const student = await userRepo.create({
      name: 'Bob',
      email: 'bob@test.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    await expect(
      service.manualEnroll(
        course.id,
        { userId: 'teacher-1', role: 'teacher' },
        { user_id: student.id },
      ),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('refuse l’inscription manuelle d’un apprenant déjà inscrit (409 Conflict)', async () => {
    const course = await courseRepo.create({
      title: 'Cours Double Inscription',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const student = await userRepo.create({
      name: 'Bob',
      email: 'bob@test.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    await service.manualEnroll(
      course.id,
      { userId: 'teacher-1', role: 'teacher' },
      { user_id: student.id },
    )

    await expect(
      service.manualEnroll(
        course.id,
        { userId: 'teacher-1', role: 'teacher' },
        { user_id: student.id },
      ),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('permet à un administrateur d’inscrire manuellement un apprenant', async () => {
    const course = await courseRepo.create({
      title: 'Cours Admin Enroll',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const student = await userRepo.create({
      name: 'Bob',
      email: 'bob@test.com',
      passwordHash: 'hash',
      role: 'learner',
    })

    const enrollment = await service.manualEnroll(
      course.id,
      { userId: 'admin-1', role: 'admin' },
      { user_id: student.id },
    )
    expect(enrollment.user_id).toBe(student.id)
  })

  it('refuse la mise à jour de progression si l’inscription est introuvable (404 Not Found)', async () => {
    await expect(
      service.updateProgress(
        'unknown-enrollment',
        'lesson-1',
        { userId: 'student-1', role: 'learner' },
        { is_completed: true },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('refuse la mise à jour de progression si la leçon n’appartient pas au cours (404 Not Found)', async () => {
    const course = await courseRepo.create({
      title: 'Cours Principal',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const enrollment = await service.selfEnroll(course.id, {
      userId: 'student-1',
      role: 'learner',
    })

    await expect(
      service.updateProgress(
        enrollment.id,
        'non-existing-lesson',
        { userId: 'student-1', role: 'learner' },
        { is_completed: true },
      ),
    ).rejects.toMatchObject({ status: 404 })
  })

  it('permet à un administrateur de mettre à jour la progression d’un apprenant', async () => {
    const course = await courseRepo.create({
      title: 'Cours Progress Admin',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const mod = CourseModule.build({ id: 'mod-admin', courseId: course.id, title: 'Mod' })
    enrollmentRepo.modules.push(mod)
    const l1 = CourseLesson.build({ id: 'lesson-admin', moduleId: mod.id, title: 'L1' })
    enrollmentRepo.lessons.push(l1)

    const enrollment = await service.selfEnroll(course.id, {
      userId: 'student-1',
      role: 'learner',
    })

    const res = await service.updateProgress(
      enrollment.id,
      l1.id,
      { userId: 'admin-1', role: 'admin' },
      { is_completed: true },
    )
    expect(res.enrollment_status).toBe('COMPLETED')
  })

  it('permet de marquer une leçon comme non complétée et repasse le cours à ACTIVE', async () => {
    const course = await courseRepo.create({
      title: 'Cours Dé-complétion',
      teacherId: 'teacher-1',
      status: 'PUBLISHED',
    })
    const mod = CourseModule.build({ id: 'mod-dec', courseId: course.id, title: 'Mod' })
    enrollmentRepo.modules.push(mod)
    const l1 = CourseLesson.build({ id: 'lesson-dec', moduleId: mod.id, title: 'L1' })
    enrollmentRepo.lessons.push(l1)

    const enrollment = await service.selfEnroll(course.id, {
      userId: 'student-1',
      role: 'learner',
    })

    await service.updateProgress(
      enrollment.id,
      l1.id,
      { userId: 'student-1', role: 'learner' },
      { is_completed: true },
    )

    const res = await service.updateProgress(
      enrollment.id,
      l1.id,
      { userId: 'student-1', role: 'learner' },
      { is_completed: false },
    )
    expect(res.is_completed).toBe(false)
    expect(res.enrollment_status).toBe('ACTIVE')
  })

  describe('bulkEnroll', () => {
    it('permet à un formateur d’inscrire en masse des étudiants à son propre cours', async () => {
      const course = await courseRepo.create({
        title: 'Masterclass TypeScript',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })

      const student1 = await userRepo.create({
        name: 'Étudiant Un',
        email: 'e1@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })
      const student2 = await userRepo.create({
        name: 'Étudiant Deux',
        email: 'e2@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      const result = await service.bulkEnroll(
        course.id,
        { userId: 'teacher-1', role: 'teacher' },
        { idcours: course.id, etudiants: [student1.id, student2.id] },
      )

      expect(result.message).toBe('2 ajoutes au cours Masterclass TypeScript')
      expect(result.count).toBe(2)
      expect(result.courseTitle).toBe('Masterclass TypeScript')
      expect(enrollmentRepo.enrollments).toHaveLength(2)
    })

    it('permet à un administrateur d’inscrire des étudiants à n’importe quel cours', async () => {
      const course = await courseRepo.create({
        title: 'Cours Node.js',
        teacherId: 'other-teacher',
        status: 'PUBLISHED',
      })

      const student = await userRepo.create({
        name: 'Étudiant Admin',
        email: 'eadmin@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      const result = await service.bulkEnroll(
        course.id,
        { userId: 'admin-1', role: 'admin' },
        { idcours: course.id, etudiants: [student.id] },
      )

      expect(result.message).toBe('1 ajoutes au cours Cours Node.js')
      expect(enrollmentRepo.enrollments).toHaveLength(1)
    })

    it('interdit (403) à un formateur d’inscrire à un cours qui ne lui appartient pas', async () => {
      const course = await courseRepo.create({
        title: 'Cours Sécurité',
        teacherId: 'other-teacher',
        status: 'PUBLISHED',
      })

      const student = await userRepo.create({
        name: 'Étudiant',
        email: 'student@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      await expect(
        service.bulkEnroll(
          course.id,
          { userId: 'teacher-1', role: 'teacher' },
          { idcours: course.id, etudiants: [student.id] },
        ),
      ).rejects.toMatchObject({
        status: 403,
      })
    })

    it('refuse (400) l’inscription si le cours n’est pas PUBLISHED (ex: DRAFT)', async () => {
      const course = await courseRepo.create({
        title: 'Cours en brouillon',
        teacherId: 'teacher-1',
        status: 'DRAFT',
      })

      const student = await userRepo.create({
        name: 'Étudiant',
        email: 'draft-student@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      await expect(
        service.bulkEnroll(
          course.id,
          { userId: 'teacher-1', role: 'teacher' },
          { idcours: course.id, etudiants: [student.id] },
        ),
      ).rejects.toMatchObject({
        status: 400,
        message: 'Impossible d’inscrire des étudiants à un cours non publié.',
      })
    })

    it('refuse (404) si le cours est inexistant ou supprimé', async () => {
      const student = await userRepo.create({
        name: 'Étudiant',
        email: 's@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      await expect(
        service.bulkEnroll(
          'fake-course-id',
          { userId: 'admin-1', role: 'admin' },
          { idcours: 'fake-course-id', etudiants: [student.id] },
        ),
      ).rejects.toMatchObject({
        status: 404,
        message: 'Cours introuvable.',
      })
    })

    it('refuse (404) si l’un des étudiants n’existe pas', async () => {
      const course = await courseRepo.create({
        title: 'Masterclass TypeScript',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })

      const student1 = await userRepo.create({
        name: 'Étudiant Un',
        email: 'e1@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      await expect(
        service.bulkEnroll(
          course.id,
          { userId: 'teacher-1', role: 'teacher' },
          { idcours: course.id, etudiants: [student1.id, 'non-existent-student'] },
        ),
      ).rejects.toMatchObject({
        status: 404,
      })

      expect(enrollmentRepo.enrollments).toHaveLength(0)
    })

    it('refuse (404) si un étudiant a un compte désactivé (isActive: false)', async () => {
      const course = await courseRepo.create({
        title: 'Masterclass TypeScript',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })

      const student = await userRepo.create({
        name: 'Étudiant Désactivé',
        email: 'disabled@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })
      student.isActive = false

      await expect(
        service.bulkEnroll(
          course.id,
          { userId: 'teacher-1', role: 'teacher' },
          { idcours: course.id, etudiants: [student.id] },
        ),
      ).rejects.toMatchObject({
        status: 404,
      })

      expect(enrollmentRepo.enrollments).toHaveLength(0)
    })

    it('permet d’inscrire un étudiant déjà actif dans un autre cours, mais refuse la double inscription dans le même cours (409 Conflict)', async () => {
      const course1 = await courseRepo.create({
        title: 'Cours A',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })
      const course2 = await courseRepo.create({
        title: 'Cours B',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })

      const student1 = await userRepo.create({
        name: 'Étudiant Actif Ailleurs',
        email: 'already@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })
      const student2 = await userRepo.create({
        name: 'Étudiant Libre',
        email: 'free@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      await enrollmentRepo.create({
        userId: student1.id,
        courseId: course1.id,
        status: 'ACTIVE',
      })

      const res = await service.bulkEnroll(
        course2.id,
        { userId: 'teacher-1', role: 'teacher' },
        { idcours: course2.id, etudiants: [student1.id, student2.id] },
      )

      expect(res.count).toBe(2)
      const course2Enrollments = await enrollmentRepo.listByCourse(course2.id)
      expect(course2Enrollments).toHaveLength(2)

      await expect(
        service.bulkEnroll(
          course2.id,
          { userId: 'teacher-1', role: 'teacher' },
          { idcours: course2.id, etudiants: [student1.id] },
        ),
      ).rejects.toMatchObject({
        status: 409,
      })

      await expect(
        service.selfEnroll(course2.id, { userId: student1.id, role: 'learner' }),
      ).rejects.toMatchObject({
        status: 409,
      })
    })

    it('permet d’inscrire un étudiant à un nouveau cours si son précédent cours est terminé (COMPLETED)', async () => {
      const course1 = await courseRepo.create({
        title: 'Cours Terminé',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })
      const course2 = await courseRepo.create({
        title: 'Nouveau Cours',
        teacherId: 'teacher-1',
        status: 'PUBLISHED',
      })

      const student = await userRepo.create({
        name: 'Étudiant Diplômé',
        email: 'graduate@test.sn',
        passwordHash: 'hash',
        role: 'learner',
      })

      // Inscription précédente terminée
      await enrollmentRepo.create({
        userId: student.id,
        courseId: course1.id,
        status: 'COMPLETED',
        completedAt: new Date(),
      })

      // Inscription au nouveau cours : doit être acceptée
      const res = await service.bulkEnroll(
        course2.id,
        { userId: 'teacher-1', role: 'teacher' },
        { idcours: course2.id, etudiants: [student.id] },
      )

      expect(res.count).toBe(1)
      expect(res.message).toBe('1 ajoutes au cours Nouveau Cours')
      const course2Enrollments = await enrollmentRepo.listByCourse(course2.id)
      expect(course2Enrollments).toHaveLength(1)
      expect(course2Enrollments[0]!.userId).toBe(student.id)
      expect(course2Enrollments[0]!.status).toBe('ACTIVE')
    })
  })
})
