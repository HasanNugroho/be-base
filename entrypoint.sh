#!/bin/sh
set -e

export DATABASE_URL="${DATABASE_URL:-$DB_URL}"

if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DB_URL / DATABASE_URL is not set. Aborting."
  exit 1
fi

echo "Running Prisma migrations..."
npx prisma migrate deploy

if [ "$RUN_SEED" = "true" ]; then
  echo "Seeding database..."
  node dist/prisma/seed.js
fi

echo "Starting app..."
exec "$@"