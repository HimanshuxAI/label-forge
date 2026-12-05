#!/bin/bash
# LabelForge - Share over internet with ngrok
# Usage: ./share.sh [docker|local]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

MODE="${1:-docker}"

# Check ngrok
if ! command -v ngrok &> /dev/null; then
    echo "❌ ngrok not found. Install it first:"
    echo "   brew install ngrok"
    echo "   ngrok config add-authtoken YOUR_TOKEN  # get free token at ngrok.com"
    exit 1
fi

echo "🚀 Starting LabelForge + ngrok tunnel..."
echo ""

# Start LabelForge in background
if [ "$MODE" = "docker" ]; then
    echo "📦 Starting Docker container..."
    docker compose up -d --build
    sleep 5
elif [ "$MODE" = "local" ]; then
    echo "📦 Starting locally..."
    ./run.sh local &
    SERVER_PID=$!
    sleep 5
fi

# Check server is running
if ! curl -s http://localhost:8080/api/health > /dev/null; then
    echo "⚠️  Server not responding yet, waiting..."
    sleep 5
fi

echo ""
echo "🌐 Starting ngrok tunnel..."
echo ""
ngrok http 8080 --log=stdout &
NGROK_PID=$!

sleep 3
echo ""
echo "✅ LabelForge is live!"
echo ""
echo "📋 Send this URL to your friend:"
echo ""
# Get the public URL from ngrok API
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o '"public_url":"https://[^"]*"' | head -1 | cut -d'"' -f4)
echo "   👉 $NGROK_URL"
echo ""
echo "   They open it in browser → Sign up → you invite them in Team tab"
echo ""
echo "Press Ctrl+C to stop everything"

# Wait
trap "kill $NGROK_PID $SERVER_PID 2>/dev/null; docker compose down 2>/dev/null; exit" INT
wait