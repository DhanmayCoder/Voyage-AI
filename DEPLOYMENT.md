# VoyageAI Deployment Guide

This guide covers deploying the VoyageAI travel platform to **Render** and locally via Docker Compose.

---

## 🚀 Option 1: Deploy to Render (Recommended)

### Prerequisites
- A [Render](https://render.com) account (free tier available)
- This repository pushed to GitHub

### One-Click Deploy via Blueprint

1. Push your code to a GitHub repository
2. Go to [Render Dashboard → Blueprints](https://dashboard.render.com/blueprints)
3. Click **New Blueprint Instance**
4. Connect your GitHub repo containing the `render.yaml`
5. Render will auto-detect the Blueprint and create:
   - **voyageai-db** — PostgreSQL 16 database
   - **voyageai-api** — Backend Express API
   - **voyageai-web** — Frontend Next.js app
6. Click **Apply** and wait for the build to complete (~5–10 minutes)

### Post-Deploy Setup

#### Update Environment Variables
After the first deploy, update these URLs in the Render Dashboard → Environment:

| Service | Variable | Value |
|---------|----------|-------|
| `voyageai-api` | `FRONTEND_URL` | `https://voyageai-web.onrender.com` |
| `voyageai-api` | `GOOGLE_CALLBACK_URL` | `https://voyageai-api.onrender.com/api/auth/google/callback` |
| `voyageai-web` | `NEXT_PUBLIC_API_URL` | `https://voyageai-api.onrender.com/api` |

> **Note:** After changing `NEXT_PUBLIC_API_URL`, redeploy the frontend (it's baked in at build time).

#### Initialize the Database
Go to `voyageai-api` → **Shell** tab in Render Dashboard:

```bash
# Push the schema to create tables
npx prisma db push --schema=./prisma/schema.prisma

# Seed with demo data (admin + sample packages)
node -e "require('./dist/seed.js')"
```

#### Add API Keys (Optional)
Add these in the Render Dashboard → `voyageai-api` → Environment:

| Key | Service |
|-----|---------|
| `OPENAI_API_KEY` | AI Itinerary Generation |
| `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` | Google OAuth Login |
| `AMADEUS_CLIENT_ID` + `AMADEUS_CLIENT_SECRET` | Flight Search |
| `GOOGLE_PLACES_API_KEY` | Nearby Places |
| `OPENWEATHER_API_KEY` | Weather Data |
| `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` | Payments |

### Custom Domain (Optional)
1. Go to your service → **Settings** → **Custom Domains**
2. Add your domain (e.g., `voyageai.com`)
3. Follow DNS instructions to point your domain to Render

---

## 🐳 Option 2: Docker Compose (Local / VPS)

### Prerequisites
- Docker and Docker Compose installed
- A server running Linux (for VPS deployment)

### Quick Start
```bash
# Clone and enter the project
git clone <repository_url>
cd voyageai

# Copy environment file
cp .env.example .env
# Edit .env with your API keys

# Start the entire stack
docker-compose up -d --build

# Initialize the database
docker-compose exec backend npx prisma db push --schema=./prisma/schema.prisma
docker-compose exec backend npm run db:seed
```

### Services
| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| pgAdmin | http://localhost:5050 |
| PostgreSQL | localhost:5432 |

### Manage
```bash
docker-compose logs -f          # View logs
docker-compose down             # Stop all services
docker-compose up -d --build    # Rebuild and restart
```

### Reverse Proxy (Production VPS)
For production on a VPS, set up Nginx as a reverse proxy:

```nginx
server {
    listen 80;
    server_name voyageai.example.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api/ {
        proxy_pass http://localhost:5000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## 🔄 CI/CD Pipeline

The project includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) which:
1. **On Pull Requests:** Runs build checks for both frontend and backend
2. **On Push to `main`:** Builds Docker images and publishes to GitHub Container Registry (GHCR)

### Default Credentials (after seeding)
- **Admin:** admin@voyageai.com / admin123
- **Demo User:** john@demo.com / demo123
