# =========================
# Stage 1: Build Frontend
# =========================
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend

# Copy frontend package files
COPY Edjobster_career_site/package*.json ./

RUN npm install

# Copy full frontend source
COPY Edjobster_career_site/ .

# Build frontend
RUN npm run build


# =========================
# Stage 2: Backend
# =========================
FROM node:20-alpine

WORKDIR /app

# -------------------------
# Install backend deps
# -------------------------
COPY Edjobster_Node_Server/package*.json ./backend/
WORKDIR /app/backend
RUN npm install --production

# -------------------------
# Copy backend source
# -------------------------
COPY Edjobster_Node_Server/ .

# -------------------------
# Copy built frontend
# -------------------------
COPY --from=frontend-build /app/frontend/dist ./dist

# Create logs directory
RUN mkdir -p logs

ENV NODE_ENV=production
ENV PORT=3007

EXPOSE 3007

CMD ["node", "server.js"]