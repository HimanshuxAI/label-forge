#!/bin/bash
# LabelForge - One-command launcher
# Usage: ./run.sh [docker|local]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

MODE="${1:-docker}"

if [ "$MODE" = "docker" ]; then
    echo "🚀 Starting LabelForge with Docker..."
    echo ""
    if ! command -v docker &> /dev/null; then
        echo "❌ Docker not found. Install Docker Desktop or use: ./run.sh local"
        exit 1
    fi
    docker compose up --build
elif [ "$MODE" = "local" ]; then
    echo "🚀 Starting LabelForge locally..."
    echo ""
    
    # Check Python
    if ! command -v python3 &> /dev/null; then
        echo "❌ Python 3 not found. Install Python 3.12+ first."
        exit 1
    fi
    
    # Check Node
    if ! command -v node &> /dev/null; then
        echo "❌ Node.js not found. Install Node.js 20+ first."
        exit 1
    fi
    
    # Check ffmpeg
    if ! command -v ffmpeg &> /dev/null; then
        echo "⚠️  ffmpeg not found. Install it for video frame extraction."
        echo "   macOS: brew install ffmpeg"
        echo "   Ubuntu: sudo apt-get install ffmpeg"
    fi
    
    # Backend setup
    cd backend
    if [ ! -d ".venv" ]; then
        echo "📦 Creating Python virtual environment..."
        python3 -m venv .venv
    fi
    source .venv/bin/activate
    
    echo "📦 Installing backend dependencies..."
    pip install -q -r requirements.txt
    
    cd ../frontend
    if [ ! -d "node_modules" ]; then
        echo "📦 Installing frontend dependencies..."
        npm install --silent
    fi
    
    echo "🔨 Building frontend..."
    npm run build
    
    cd ../backend
    echo ""
    echo "✅ LabelForge is starting at http://localhost:8080"
    echo "   Press Ctrl+C to stop"
    echo ""
    uvicorn app.main:app --host 0.0.0.0 --port 8080 --reload
else
    echo "Usage: ./run.sh [docker|local]"
    echo ""
    echo "  docker  - Run with Docker Compose (recommended)"
    echo "  local   - Run locally with Python + Node.js"
    exit 1
fi