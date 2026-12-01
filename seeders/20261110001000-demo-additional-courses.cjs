'use strict'

const { randomUUID } = require('node:crypto')

const courseContent = [
  {
    title: 'Créer des sites web modernes avec HTML, CSS et JavaScript',
    description: 'Construisez des pages accessibles et responsives, puis ajoutez des interactions avec JavaScript.',
    modules: [
      {
        title: 'Structurer une page web accessible',
        description: 'Organiser le contenu avec HTML sémantique et intégrer les bases de l’accessibilité.',
        lessons: [
          ['Les éléments HTML et la structure sémantique', 'Composer une page avec des éléments adaptés à la fonction de chaque contenu.'],
          ['Formulaires et accessibilité au clavier', 'Créer des champs compréhensibles avec des libellés et une navigation clavier cohérente.'],
        ],
      },
      {
        title: 'Mettre en forme et dynamiser une interface',
        description: 'Créer une mise en page responsive avec CSS et des interactions utiles en JavaScript.',
        lessons: [
          ['Mise en page responsive avec Flexbox et Grid', 'Adapter une interface aux écrans mobiles, tablettes et ordinateurs.'],
          ['Interactions de base en JavaScript', 'Réagir aux événements du navigateur et mettre à jour le contenu de la page.'],
        ],
      },
    ],
  },
  {
    title: 'Développer une interface avec React et TypeScript',
    description: 'Apprenez à construire une interface réutilisable avec des composants, des props et des types fiables.',
    modules: [
      {
        title: 'Construire ses premiers composants React',
        description: 'Découper une interface en composants et transmettre les données avec les props.',
        lessons: [
          ['JSX, composants et props', 'Écrire des composants lisibles et réutiliser les mêmes éléments d’interface.'],
          ['État local et interactions', 'Gérer un état simple et mettre à jour l’affichage en réponse aux actions.'],
        ],
      },
      {
        title: 'Fiabiliser une application avec TypeScript',
        description: 'Décrire les données affichées et les propriétés attendues par les composants.',
        lessons: [
          ['Types des props et des événements', 'Ajouter des types aux composants, aux événements et aux retours de fonctions.'],
          ['Afficher des données provenant d’une API', 'Structurer les états de chargement, de réussite et d’erreur dans une vue.'],
        ],
      },
    ],
  },
  {
    title: 'Git et GitHub pour travailler en équipe',
    description: 'Suivez les changements de votre code, organisez vos branches et collaborez avec des pull requests.',
    modules: [
      {
        title: 'Suivre les changements avec Git',
        description: 'Créer un historique clair et retrouver les versions importantes de son projet.',
        lessons: [
          ['Dépôt, commit et historique', 'Initialiser un dépôt, préparer des modifications et créer des commits lisibles.'],
          ['Branches et résolution de conflits', 'Travailler sur une branche séparée et résoudre les conflits courants.'],
        ],
      },
      {
        title: 'Collaborer sur GitHub',
        description: 'Partager un dépôt et faire relire des changements avant leur intégration.',
        lessons: [
          ['Dépôts distants et synchronisation', 'Relier un dépôt local à GitHub et synchroniser les modifications.'],
          ['Pull requests et revue de code', 'Proposer des changements, commenter une revue et intégrer une pull request.'],
        ],
      },
    ],
  },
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

    const existingCourses = await queryInterface.sequelize.query(
      `SELECT id, title FROM courses;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const existingTitles = new Set(existingCourses.map((course) => course.title))
    const missingContent = courseContent.filter((course) => !existingTitles.has(course.title))
    if (missingContent.length === 0) return

    const now = new Date()
    const courseRows = missingContent.map((course) => ({
      id: randomUUID(),
      title: course.title,
      description: course.description,
      teacher_id: teachers[0].id,
      status: 'PUBLISHED',
      is_deleted: false,
      created_at: now,
      updated_at: now,
    }))
    await queryInterface.bulkInsert('courses', courseRows)

    const moduleRows = []
    const lessonRows = []
    missingContent.forEach((course, courseIndex) => {
      course.modules.forEach((module) => {
        const moduleId = randomUUID()
        moduleRows.push({
          id: moduleId,
          course_id: courseRows[courseIndex].id,
          title: module.title,
          description: module.description,
          created_at: now,
          updated_at: now,
        })
        module.lessons.forEach(([title, content]) => {
          lessonRows.push({
            id: randomUUID(),
            module_id: moduleId,
            title,
            content,
            created_at: now,
            updated_at: now,
          })
        })
      })
    })

    await queryInterface.bulkInsert('course_modules', moduleRows)
    await queryInterface.bulkInsert('course_lessons', lessonRows)
  },

  async down(queryInterface) {
    const titles = courseContent.map((course) => course.title)
    const allCourses = await queryInterface.sequelize.query(
      `SELECT id, title FROM courses;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const courseIds = allCourses.filter((course) => titles.includes(course.title)).map((course) => course.id)
    if (courseIds.length === 0) return

    const allModules = await queryInterface.sequelize.query(
      `SELECT id, course_id FROM course_modules;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const moduleIds = allModules.filter((module) => courseIds.includes(module.course_id)).map((module) => module.id)
    if (moduleIds.length > 0) {
      await queryInterface.bulkDelete('course_lessons', { module_id: moduleIds })
      await queryInterface.bulkDelete('course_modules', { id: moduleIds })
    }
    await queryInterface.bulkDelete('courses', { id: courseIds })
  },
}
