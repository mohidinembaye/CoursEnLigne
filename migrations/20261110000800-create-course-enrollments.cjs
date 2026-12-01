'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('course_enrollments', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courses', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      status: {
        type: Sequelize.ENUM('ACTIVE', 'COMPLETED'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      enrolled_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })

    await queryInterface.addIndex('course_enrollments', ['user_id', 'course_id'], {
      unique: true,
      name: 'course_enrollments_user_course_unique',
    })
    await queryInterface.addIndex('course_enrollments', ['user_id'], {
      name: 'course_enrollments_user_id_idx',
    })
    await queryInterface.addIndex('course_enrollments', ['course_id'], {
      name: 'course_enrollments_course_id_idx',
    })
    await queryInterface.addIndex('course_enrollments', ['status'], {
      name: 'course_enrollments_status_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('course_enrollments')
  },
}
