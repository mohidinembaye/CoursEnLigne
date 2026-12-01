'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'price', {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      after: 'description',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('courses', 'price')
  },
}
