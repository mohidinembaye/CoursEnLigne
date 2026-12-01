'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_sessions', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      teacher_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      course_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'courses', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      title: { type: Sequelize.STRING(190), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      slug: { type: Sequelize.STRING(220), allowNull: false, unique: true },
      scheduled_at: { type: Sequelize.DATE, allowNull: false },
      duration_minutes: { type: Sequelize.INTEGER, allowNull: false },
      status: { type: Sequelize.ENUM('SCHEDULED', 'LIVE', 'ENDED', 'CANCELLED'), allowNull: false, defaultValue: 'SCHEDULED' },
      is_public: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      room_name: { type: Sequelize.STRING(160), allowNull: true, unique: true },
      started_at: { type: Sequelize.DATE, allowNull: true },
      ended_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_sessions', ['teacher_id', 'scheduled_at'], { name: 'live_sessions_teacher_schedule_idx' })
    await queryInterface.addIndex('live_sessions', ['status', 'scheduled_at'], { name: 'live_sessions_status_schedule_idx' })

    await queryInterface.createTable('live_participants', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      user_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      name: { type: Sequelize.STRING(120), allowNull: false },
      email: { type: Sequelize.STRING(190), allowNull: false },
      status: { type: Sequelize.ENUM('WAITING', 'ADMITTED', 'DENIED', 'LEFT'), allowNull: false, defaultValue: 'WAITING' },
      admitted_at: { type: Sequelize.DATE, allowNull: true },
      last_seen_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_participants', ['live_session_id', 'status'], { name: 'live_participants_session_status_idx' })
    await queryInterface.addIndex('live_participants', ['live_session_id', 'email'], { name: 'live_participants_session_email_idx' })

    await queryInterface.createTable('live_activities', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      title: { type: Sequelize.STRING(190), allowNull: false },
      prompt: { type: Sequelize.TEXT, allowNull: false },
      activity_type: { type: Sequelize.ENUM('QUIZ', 'POLL', 'WORD_CLOUD', 'OPEN_QUESTION'), allowNull: false },
      options: { type: Sequelize.JSON, allowNull: true },
      correct_answer: { type: Sequelize.JSON, allowNull: true },
      status: { type: Sequelize.ENUM('OPEN', 'CLOSED'), allowNull: false, defaultValue: 'OPEN' },
      opened_at: { type: Sequelize.DATE, allowNull: true },
      closed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_activities', ['live_session_id', 'created_at'], { name: 'live_activities_session_created_idx' })

    await queryInterface.createTable('live_activity_responses', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      activity_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_activities', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      participant_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_participants', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      answer: { type: Sequelize.JSON, allowNull: false },
      is_correct: { type: Sequelize.BOOLEAN, allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_activity_responses', ['activity_id', 'participant_id'], { unique: true, name: 'live_activity_responses_activity_participant_unique' })
    await queryInterface.addIndex('live_activity_responses', ['activity_id', 'submitted_at'], { name: 'live_activity_responses_activity_submitted_idx' })

    await queryInterface.createTable('live_engagement_events', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      participant_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'live_participants', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      actor_user_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      event_type: { type: Sequelize.STRING(60), allowNull: false },
      payload: { type: Sequelize.JSON, allowNull: true },
      occurred_at: { type: Sequelize.DATE, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_engagement_events', ['live_session_id', 'occurred_at'], { name: 'live_engagement_session_timeline_idx' })
    await queryInterface.addIndex('live_engagement_events', ['event_type', 'occurred_at'], { name: 'live_engagement_type_timeline_idx' })

    await queryInterface.createTable('live_presentation_requests', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      live_session_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_sessions', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      participant_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'live_participants', key: 'id' }, onDelete: 'CASCADE', onUpdate: 'CASCADE' },
      note: { type: Sequelize.STRING(500), allowNull: true },
      status: { type: Sequelize.ENUM('PENDING', 'APPROVED', 'DENIED'), allowNull: false, defaultValue: 'PENDING' },
      reviewed_by: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'CASCADE' },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('live_presentation_requests', ['live_session_id', 'status'], { name: 'live_presentation_session_status_idx' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_presentation_requests')
    await queryInterface.dropTable('live_engagement_events')
    await queryInterface.dropTable('live_activity_responses')
    await queryInterface.dropTable('live_activities')
    await queryInterface.dropTable('live_participants')
    await queryInterface.dropTable('live_sessions')
  },
}
