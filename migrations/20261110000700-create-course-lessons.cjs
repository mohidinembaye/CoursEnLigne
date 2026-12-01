'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('course_lessons', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      module_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'course_modules', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      title: { type: Sequelize.STRING(190), allowNull: false },
      content: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })

    await queryInterface.addIndex('course_lessons', ['module_id'], {
      name: 'course_lessons_module_id_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('course_lessons')
  },
}
