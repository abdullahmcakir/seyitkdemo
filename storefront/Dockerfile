# Seyit Keçeci storefront — üretim imajı (Dokploy: Build Type = Dockerfile, Build Path = /storefront)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* değişkenleri derleme anında koda gömülür; Dokploy'da "Build Args" olarak verin.
ARG NEXT_PUBLIC_SALEOR_API_URL=http://localhost:8000/graphql/
ARG NEXT_PUBLIC_SALEOR_CHANNEL=tr
# Önizleme ortamı varsayılan olarak arama motorlarına kapalı. Canlıda NOINDEX=0 verin.
ARG NOINDEX=1
ENV NEXT_PUBLIC_SALEOR_API_URL=$NEXT_PUBLIC_SALEOR_API_URL \
    NEXT_PUBLIC_SALEOR_CHANNEL=$NEXT_PUBLIC_SALEOR_CHANNEL \
    NOINDEX=$NOINDEX \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
