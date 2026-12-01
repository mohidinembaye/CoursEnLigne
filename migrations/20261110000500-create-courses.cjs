'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('courses', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      title: { type: Sequelize.STRING(190), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      teacher_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      status: {
        type: Sequelize.ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      is_deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })

    await queryInterface.addIndex('courses', ['teacher_id'], { name: 'courses_teacher_id_idx' })
    await queryInterface.addIndex('courses', ['status'], { name: 'courses_status_idx' })
    await queryInterface.addIndex('courses', ['is_deleted'], { name: 'courses_is_deleted_idx' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('courses')
  },
}
