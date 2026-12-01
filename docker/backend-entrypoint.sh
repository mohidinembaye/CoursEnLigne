#!/bin/sh
set -eu

if [ "${DB_MIGRATE_ON_BOOT:-true}" = "true" ]; then
  echo "Exécution des migrations Sequelize..."
  npx sequelize-cli db:migrate
fi

if [ "${DB_SEED_ON_BOOT:-false}" = "true" ]; then
  echo "Exécution des seeders Sequelize..."
  npx sequelize-cli db:seed:all || true
fi

echo "Démarrage du serveur API..."
exec node dist/src/server.js
