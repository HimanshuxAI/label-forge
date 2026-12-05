# LabelForge - Quick Start Guide

Welcome to LabelForge! This guide will help you get started with labeling your video/image data.

## Prerequisites

Choose **one** of the following:

- **Option A: Docker** (Recommended - easiest)
  - Docker Desktop installed and running
  - That's it!

- **Option B: Python + Node.js** (For development)
  - Python 3.12 or 3.13
  - Node.js 20+
  - ffmpeg installed

---

## Option A: Run with Docker (Recommended)

### 1. Clone or download this repository

```bash
git clone https://github.com/YOUR_USERNAME/label-forge.git
cd label-forge
```

### 2. Build and run

```bash
docker compose up --build
```

### 3. Open in browser

Go to: **http://localhost:8080**

### 4. Create an account

Click "Sign up" and create your first account. That's it!

---

## Option B: Run locally (Python + Node.js)

### 1. Install dependencies

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Build frontend

```bash
cd ../frontend
npm install
npm run build
```

### 3. Start the server

```bash
cd ../backend
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
uvicorn app.main:app --host 0.0.0.0 --port 8080
```

### 4. Open in browser

Go to: **http://localhost:8080**

---

## 👥 Collaborate with Friends

### Invite someone to your project:
1. Go to your project → **Team** tab (in the left sidebar)
2. Click **"Invite Member"**
3. Enter their email (they must have signed up first)
4. Choose their role:
   - **Labeler** — can annotate frames
   - **Reviewer** — can approve/reject annotations
   - **Admin** — full access

### For your friend to join:
1. They run LabelForge on their computer (`./run.sh docker` or `./run.sh local`)
2. They sign up with their email at http://localhost:8080
3. You invite them to the project using their email
4. They'll see the project in their dashboard and can start labeling!

> 💡 **Tip:** Each person runs their own LabelForge instance. To share the same project data, you can:
> - Export from one and import to another (coming soon)
> - Or run one shared instance on a server and both connect to it

---

## How to Label Data

### 1. Create a Project
- Click "New Project"
- Give it a name (e.g., "Ring Detection")
- Choose annotation type (detection, segmentation, etc.)

### 2. Upload Media
- Go to **Ingest** tab
- Drag & drop videos or images
- For videos: click "Extract Frames" to get still images for labeling

### 3. Define Classes
- Go to **Classes** tab
- Add classes with names and colors (e.g., "ring", "person", "car")
- Assign hotkeys for faster labeling

### 4. Start Labeling
- Go to **Labeling** tab
- Draw bounding boxes or polygons
- Use hotkeys for quick class switching

### 5. Export
- Go to **Export** tab
- Choose format (YOLO, COCO, Pascal VOC, CSV)
- Download your labeled dataset

---

## 🌍 Share Over Internet (Friend in Different City/Network)

### Super Easy: ngrok (2 minutes)

```bash
# 1. Install ngrok (one time)
brew install ngrok                    # macOS
# or download from ngrok.com

# 2. Get free authtoken from ngrok.com → sign up → copy token
ngrok config add-authtoken YOUR_TOKEN

# 3. Start LabelForge + tunnel with one command
cd label-forge
./share.sh docker
```

You'll see a URL like:
```
👉 https://abc123.ngrok-free.app
```

**Send this URL to your friend!** They open it, sign up, and you invite them in the **Team** tab.

> ⚠️ Free ngrok URLs change each restart. For a permanent URL, upgrade ngrok or use Cloudflare Tunnel.

### Alternative: Cloudflare Tunnel (free, permanent URL)

```bash
brew install cloudflared
cloudflared tunnel login
cloudflared tunnel create labelforge
cloudflared tunnel run labelforge --url http://localhost:8080
```

---

## 🌐 Run a Shared Server (Both Connect to Same Instance)

If you want you AND your friend to use the **same** LabelForge with shared data:

### On your computer (the "server"):
```bash
# Run on all network interfaces (not just localhost)
./run.sh docker
# Docker already exposes 0.0.0.0:8080
```

### Find your local IP:
```bash
# macOS/Linux
ipconfig getifaddr en0    # WiFi
# or
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig | findstr IPv4
```

### Your friend connects to:
```
http://YOUR_IP:8080
# e.g., http://192.168.1.100:8080
```

> ⚠️ **Security:** Only do this on a trusted network (home/office WiFi). For internet access, add authentication or use a VPN.

---

## Troubleshooting

### Port already in use?
Change the port in `docker-compose.yml` or run:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8081
```

### ffmpeg not found?
- **macOS:** `brew install ffmpeg`
- **Ubuntu:** `sudo apt-get install ffmpeg`
- **Windows:** Download from ffmpeg.org and add to PATH

### Database errors?
Delete the data directory and restart:
```bash
rm -rf data/
```

---

## Support

- Issues: https://github.com/YOUR_USERNAME/label-forge/issues
- Docs: See README.md for full documentation

Happy labeling! 🏷️