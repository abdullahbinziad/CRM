#!/bin/sh
set -e

echo "Applying database migrations..."
npx prisma migrate deploy

# Creates the first admin user and default settings (safe to run on every start).
if [ -n "$ADMIN_PASSWORD" ]; then
  echo "Ensuring admin user exists..."
  npx tsx prisma/seed.ts
fi

exec "$@"
