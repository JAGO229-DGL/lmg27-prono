#!/usr/bin/env bash
set -euo pipefail

# Créer les répertoires de stockage (volume persistant si STORAGE_DIR est défini)
STORAGE_ROOT="${STORAGE_DIR:-./storage}"
mkdir -p "$STORAGE_ROOT/private-coupons" "$STORAGE_ROOT/previews" "$STORAGE_ROOT/vip-audio"

# Synchroniser le schéma SQLite & initialiser les tarifs/admin si base neuve
npx prisma db push --skip-generate
npm run db:seed

# Lancer Next.js sur le port fourni par Render / Railway
exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"
