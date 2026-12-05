#!/bin/bash
# LabelForge - Share over internet with ngrok
# Usage: ./share.sh [docker|local]

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

MODE="${1:-local}"
SERVER_PID=""
NGROK_PID=""

cleanup() {
    echo ""
    echo "🛑 Shutting down..."
    [ -n "$NGROK_PID" ] && kill $NGROK_PID 2>/dev/null
    [ -n "$SERVER_PID" ] && kill $SERVER_PID 2>/dev/null
    [ "$MODE" = "docker" ] && docker compose down 2>/dev/null
    exit 0
}
trap cleanup INT TERM

# Check ngrok installed
if ! command -v ngrok &> /dev/null; then
    echo "❌ ngrok not found. Install: brew install ngrok"
    exit 1
fi

# Check ngrok token is real (not placeholder)
NGROK_CONFIG="$HOME/Library/Application Support/ngrok/ngrok.yml"
if [ ! -f "$NGROK_CONFIG" ] || grep -q "YOUR_TOKEN_HERE" "$NGROK_CONFIG" 2>/dev/null; then
    echo "❌ ngrok token not set! Get your free token at:"
    echo "   https://dashboard.ngrok.com/get-started/your-authtoken"
    echo "   Then run: ngrok config add-authtoken <real-token>"
    exit 1
fi

echo "🚀 Starting LabelForge + ngrok tunnel..."
echo ""

PORT=8080

# Start server
if [ "$MODE" = "docker" ]; then
    echo "📦 Starting Docker container..."
    docker compose up -d --build 2>/dev/null || { echo "❌ Docker not running. Start Docker Desktop or use: ./share.sh local"; exit 1; }
    sleep 5
else
    echo "📦 Starting locally (Python + built frontend)..."
    ./run.sh local > /tmp/labelforge-server.log 2>&1 &
    SERVER_PID=$!
    echo "   Server PID: $SERVER_PID (logs: /tmp/labelforge-server.log)"
    
    # Wait for server to be ready (up to 30s)
    echo "   Waiting for server on port $PORT..."
    for i in $(seq 1 30); do
        if curl -s http://localhost:$PORT/api/health > /dev/null 2>&1; then
            echo "   ✅ Server is up!"
            break
        fi
        sleep 1
    done
fi

# Verify server
if ! curl -s http://localhost:$PORT/api/health > /dev/null 2>&1; then
    echo "❌ Server failed to start on port $PORT. Check logs:"
    echo "   tail -50 /tmp/labelforge-server.log"
    cleanup
fi

# Start ngrok
echo ""
echo "🌐 Starting ngrok tunnel on port $PORT..."
ngrok http $PORT > /tmp/ngrok.log 2>&1 &
NGROK_PID=$!

# Wait for ngrok to get URL (up to 15s)
echo "   Waiting for tunnel..."
NGROK_URL=""
for i in $(seq 1 15); do
    sleep 1
    NGROK_URL=$(curl -s http://localhost:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*"' | head -1 | cut -d'"' -f4)
    if [ -n "$NGROK_URL" ]; then
        break
    fi
done

echo ""
if [ -n "$NGROK_URL" ]; then
    echo "✅ LabelForge is LIVE on the internet!"
    echo ""
    echo "📋 Send this URL to your friend:"
    echo ""
    echo "   👉 $NGROK_URL"
    echo ""
    echo "   They open it → Sign up → you invite them in Team tab → they label!"
else
    echo "⚠️  Could not get ngrok URL. Check:"
    echo "   cat /tmp/ngrok.log"
    echo "   Or open: http://localhost:4040"
fi
echo ""
echo "Press Ctrl+C to stop everything"

wait