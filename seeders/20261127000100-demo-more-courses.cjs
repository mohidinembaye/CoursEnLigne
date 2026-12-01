'use strict'

const { randomUUID } = require('node:crypto')

const courses = [
  ['Mathématiques pour la programmation', 'Renforcez votre logique avec les variables, les fonctions, les tableaux et les algorithmes.', 'Raisonner comme un programmeur', ['Variables et expressions', 'Décomposer un problème en étapes']],
  ['Concevoir des interfaces accessibles', 'Apprenez les principes d’accessibilité, le contraste, la navigation clavier et les bonnes pratiques HTML.', 'Rendre une interface accessible', ['Contraste et lisibilité', 'Navigation au clavier']],
  ['JavaScript : les fondamentaux', 'Découvrez les variables, les fonctions, les objets et les événements du navigateur.', 'Les bases du langage', ['Variables et types', 'Fonctions et événements']],
  ['Créer des API REST avec Express', 'Organisez des routes, contrôleurs et services pour construire une API claire et maintenable.', 'Construire une API REST', ['Routes et verbes HTTP', 'Contrôleurs et réponses JSON']],
  ['Découvrir l’UX et le prototypage', 'Passez des besoins utilisateurs aux parcours et prototypes interactifs.', 'Du besoin au prototype', ['Comprendre les utilisateurs', 'Créer un parcours et un prototype']],
  ['Déployer une application web', 'Préparez une application pour la production, configurez son environnement et surveillez son fonctionnement.', 'Préparer la mise en production', ['Variables et configuration', 'Déploiement et surveillance']],
  ['Tests automatisés avec Vitest', 'Écrivez des tests unitaires et composants pour sécuriser les évolutions de votre application.', 'Écrire des tests utiles', ['Tests unitaires', 'Tester les cas limites']],
  ['Git : maîtriser les branches et les commits', 'Adoptez un historique lisible et collaborez sereinement avec les branches et les revues de code.', 'Collaborer avec Git', ['Commits lisibles', 'Branches et revue de code']],
  ['Prendre en main SQL et MySQL', 'Interrogez une base de données avec SELECT, filtres, jointures et agrégations.', 'Interroger une base de données', ['Sélectionner et filtrer', 'Relier et regrouper des données']],
]

module.exports = {
  async up(queryInterface) {
    const teachers = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE role = 'teacher' LIMIT 1;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    if (!teachers[0]) {
      console.warn('Aucun formateur trouvé : les cours de démonstration supplémentaires sont ignorés.')
      return
    }

    const existing = await queryInterface.sequelize.query(
      `SELECT title FROM courses;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const existingTitles = new Set(existing.map((course) => course.title))
    const now = new Date()
    const missingCourses = courses
      .filter(([title]) => !existingTitles.has(title))
      .map(([title, description]) => ({
        id: randomUUID(),
        title,
        description,
        teacher_id: teachers[0].id,
        status: 'PUBLISHED',
        is_deleted: false,
        created_at: now,
        updated_at: now,
      }))

    if (!missingCourses.length) return
    await queryInterface.bulkInsert('courses', missingCourses)

    const modules = missingCourses.map((course, index) => ({
      id: randomUUID(),
      course_id: course.id,
      title: courses.filter(([title]) => !existingTitles.has(title))[index][2],
      description: 'Découvrez les notions essentielles avec des exemples et des activités guidées.',
      created_at: now,
      updated_at: now,
    }))
    await queryInterface.bulkInsert('course_modules', modules)

    const lessons = modules.flatMap((module, index) => {
      const lessonTitles = courses.filter(([title]) => !existingTitles.has(title))[index][3]
      return lessonTitles.map((title, lessonIndex) => ({
        id: randomUUID(),
        module_id: module.id,
        title,
        content: `Leçon ${lessonIndex + 1} : ${title}. Apprenez les bases, observez un exemple, puis mettez la notion en pratique.`,
        created_at: now,
        updated_at: now,
      }))
    })
    await queryInterface.bulkInsert('course_lessons', lessons)
  },

  async down(queryInterface) {
    const seededCourses = await queryInterface.sequelize.query(
      `SELECT id FROM courses WHERE title IN (:titles);`,
      { replacements: { titles: courses.map(([title]) => title) }, type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const courseIds = seededCourses.map((course) => course.id)
    if (!courseIds.length) return
    const seededModules = await queryInterface.sequelize.query(
      `SELECT id FROM course_modules WHERE course_id IN (:courseIds);`,
      { replacements: { courseIds }, type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const moduleIds = seededModules.map((module) => module.id)
    if (moduleIds.length) await queryInterface.bulkDelete('course_lessons', { module_id: moduleIds })
    await queryInterface.bulkDelete('course_modules', { course_id: courseIds })
    await queryInterface.bulkDelete('courses', { id: courseIds })
  },
}
