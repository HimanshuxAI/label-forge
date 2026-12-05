#!/bin/bash
# Build a standalone LabelForge binary for distribution
# Usage: ./build-binary.sh [macos|linux|windows]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PLATFORM="${1:-$(uname -s | tr '[:upper:]' '[:lower:]')}"
echo "🔨 Building LabelForge binary for $PLATFORM..."

# Build frontend first
echo ""
echo "📦 Step 1/3: Building frontend..."
cd frontend
npm install --silent
npm run build
cd ..

# Setup backend venv
echo ""
echo "📦 Step 2/3: Setting up Python environment..."
cd backend
if [ ! -d ".venv" ]; then
    python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q -r requirements.txt
pip install -q pyinstaller

# Build binary
echo ""
echo "📦 Step 3/3: Building standalone binary with PyInstaller..."
rm -rf dist build

pyinstaller --clean --onefile \
    --name "labelforge-$PLATFORM" \
    --add-data "../frontend/dist:frontend/dist" \
    --add-data "app:app" \
    --hidden-import=sqlalchemy \
    --hidden-import=fastapi \
    --hidden-import=uvicorn \
    --hidden-import=jose \
    --hidden-import=passlib \
    --hidden-import=apscheduler \
    --hidden-import=email_validator \
    --hidden-import=aiosqlite \
    --hidden-import=PIL \
    --hidden-import=cv2 \
    app/main.py

echo ""
echo "✅ Binary built: backend/dist/labelforge-$PLATFORM"
echo ""
echo "To run: ./backend/dist/labelforge-$PLATFORM"
echo "Then open: http://localhost:8080"