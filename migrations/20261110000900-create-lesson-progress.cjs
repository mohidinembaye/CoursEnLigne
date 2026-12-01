'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lesson_progress', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      enrollment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'course_enrollments', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      lesson_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'course_lessons', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      is_completed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })

    await queryInterface.addIndex('lesson_progress', ['enrollment_id', 'lesson_id'], {
      unique: true,
      name: 'lesson_progress_enrollment_lesson_unique',
    })
    await queryInterface.addIndex('lesson_progress', ['lesson_id'], {
      name: 'lesson_progress_lesson_id_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('lesson_progress')
  },
}
