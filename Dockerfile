# Multi-stage Docker build for LabelForge
# Stage 1: Build frontend
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build backend with PyInstaller
FROM python:3.12-slim AS backend-builder

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    musl-dev \
    libffi-dev \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install --no-cache-dir pyinstaller

COPY backend/ ./backend/
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

WORKDIR /app/backend
RUN pyinstaller --clean --onefile \
    --name labelforge \
    --add-data "../frontend/dist:frontend/dist" \
    --add-data "app:app" \
    --hidden-import=sqlalchemy \
    --hidden-import=fastapi \
    --hidden-import=uvicorn \
    --hidden-import=jwt \
    --hidden-import=passlib \
    --hidden-import=apscheduler \
    --hidden-import=ffmpeg \
    --hidden-import=onnxruntime \
    --hidden-import=email_validator \
    app/main.py

# Stage 3: Runtime image
FROM debian:bookworm-slim AS runtime

# Install runtime dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd -r labelforge && useradd -r -g labelforge -d /data -s /bin/bash labelforge

WORKDIR /app

# Copy binary from builder
COPY --from=backend-builder /app/backend/dist/labelforge /usr/local/bin/labelforge
RUN chmod +x /usr/local/bin/labelforge

# Create data directory
RUN mkdir -p /data/media /data/frames /data/exports /data/plugins /data/logs \
    && chown -R labelforge:labelforge /data

USER labelforge

ENV LF_DATA_DIR=/data \
    LF_PORT=8080 \
    LF_HOST=0.0.0.0

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:8080/api/health || exit 1

ENTRYPOINT ["labelforge"]