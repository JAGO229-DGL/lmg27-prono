FROM node:20-slim

RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Générer Prisma Client et compiler Next.js
ENV NODE_ENV=production
ENV DATABASE_URL="file:/app/prisma/build.db"
RUN npx prisma generate && npm run build && rm -f /app/prisma/build.db

RUN chmod +x /app/scripts/start-prod.sh

EXPOSE 3000

CMD ["bash", "/app/scripts/start-prod.sh"]
