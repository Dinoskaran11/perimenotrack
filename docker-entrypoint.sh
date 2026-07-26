#!/bin/sh
set -e

# Run Prisma schema push/migrations if requested via environment variable
if [ "$RUN_PRISMA_DB_PUSH" = "true" ]; then
  echo "==> Running Prisma DB Push..."
  npx prisma db push --accept-data-loss
fi

exec "$@"
