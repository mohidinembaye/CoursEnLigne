'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('live_sessions', 'requires_auth', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      after: 'is_public',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('live_sessions', 'requires_auth')
  },
}
