#!/usr/bin/env bash
# Start the complete Indian Bazaar local stack with one command.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

for command_name in node npm; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "Error: $command_name is required. Install Node.js 20+ and npm first." >&2
    exit 1
  fi
done


# Create local environment files on the first run.
if [ ! -f backend/.env ] && [ -f backend/.env.example ]; then
  cp backend/.env.example backend/.env
  echo "Created backend/.env"
fi

if [ ! -f frontend/.env.local ] && [ -f frontend/.env.example ]; then
  cp frontend/.env.example frontend/.env.local
  echo "Created frontend/.env.local"
fi


# Install dependencies only when they are missing. The backend check also
# covers checkouts updated with the embedded database dependency.
for service in backend frontend mock-internal; do
  needs_install=0
  if [ ! -d "$service/node_modules" ]; then
    needs_install=1
  fi
  if [ "$service" = "backend" ] && [ ! -d backend/node_modules/embedded-postgres ]; then
    needs_install=1
  fi
  if [ "$needs_install" -eq 1 ]; then
    echo "==> Installing dependencies in $service"
    if [ "$service" = "backend" ]; then
      (cd "$service" && npm ci --include=dev)
    else
      (cd "$service" && npm ci)
    fi
  fi
done

pids=()
db_started=0
cleanup() {
  trap - EXIT INT TERM
  # Stop the frontend and API before the database they use.
  for ((i=${#pids[@]}-1; i>=0; i--)); do
    kill "${pids[i]}" 2>/dev/null || true
  done
  for ((i=0; i<${#pids[@]}; i++)); do
    wait "${pids[i]}" 2>/dev/null || true
  done
  if [ "$db_started" -eq 1 ] && [ -n "${DB_READY_FILE:-}" ]; then
    rm -f "$DB_READY_FILE"
  fi
}
trap cleanup EXIT INT TERM

# An explicit environment URL or USE_EXTERNAL_DATABASE=1 keeps the existing
# database workflow. Otherwise, start a private, loopback-only database that
# belongs to this launcher and is stopped with it.
if [ "${USE_EXTERNAL_DATABASE:-0}" = "1" ] || [ -n "${DATABASE_URL:-}" ]; then
  echo "==> Using the configured database"
else
  export DB_DATA_DIR="${DB_DATA_DIR:-$ROOT_DIR/.local/northstar-postgres}"
  export DB_READY_FILE="${DB_READY_FILE:-$ROOT_DIR/.local/northstar-postgres.ready}"
  rm -f "$DB_READY_FILE"

  echo "==> Starting local PostgreSQL (loopback only)"
  db_started=1
  node backend/scripts/local-database.mjs &
  db_pid=$!
  pids+=("$db_pid")

  echo "==> Waiting for local PostgreSQL"
  ready=0
  for ((attempt=0; attempt<90; attempt++)); do
    if [ -s "$DB_READY_FILE" ]; then
      ready=1
      break
    fi
    if ! kill -0 "$db_pid" 2>/dev/null; then
      wait "$db_pid" 2>/dev/null || true
      echo "Local PostgreSQL stopped before becoming ready. See the error above." >&2
      exit 1
    fi
    sleep 1
  done
  if [ "$ready" -ne 1 ]; then
    echo "Timed out waiting for local PostgreSQL. See the error above." >&2
    exit 1
  fi

  DATABASE_URL="$(head -n 1 "$DB_READY_FILE")"
  export DATABASE_URL
  echo "==> Local PostgreSQL is ready"
fi

echo "==> Applying database migrations"
if ! (cd backend && npx prisma migrate deploy); then
  echo "Database migration failed. Check the database connection and PostgreSQL logs." >&2
  exit 1
fi

# The seed is intentionally repeatable for the fictional demo. Set SKIP_SEED=1
# when launching against a database you want to preserve.
if [ "${SKIP_SEED:-0}" != "1" ]; then
  echo "==> Loading fictional demo data"
  (cd backend && npm run db:seed)
fi

FRONTEND_HOST="${FRONTEND_HOST:-127.0.0.1}"
FRONTEND_PORT="${FRONTEND_PORT:-3000}"
BACKEND_PORT="${BACKEND_PORT:-4000}"
MOCK_PORT="${MOCK_PORT:-3001}"

echo "==> Starting the controlled local service"
(cd mock-internal && PORT="$MOCK_PORT" exec npm start) &
pids+=("$!")

echo "==> Starting the storefront API"
(
  cd backend
  export PORT="$BACKEND_PORT"
  export MOCK_INTERNAL_URL="${MOCK_INTERNAL_URL:-http://127.0.0.1:$MOCK_PORT}"
  exec npm run dev
) &
pids+=("$!")

echo "==> Starting the storefront"
(
  cd frontend
  export BACKEND_INTERNAL_URL="${BACKEND_INTERNAL_URL:-http://127.0.0.1:$BACKEND_PORT}"
  exec npx next dev --hostname "$FRONTEND_HOST" --port "$FRONTEND_PORT"
) &
pids+=("$!")

cat <<EOF

Indian Bazaar is starting.
Storefront: http://$FRONTEND_HOST:$FRONTEND_PORT
API:        http://127.0.0.1:$BACKEND_PORT/api/v1

Press Ctrl+C to stop all services, including the local database.
EOF

# If any service exits, stop the remaining services and the database rather
# than leaving a partially running stack.
wait -n "${pids[@]}"
