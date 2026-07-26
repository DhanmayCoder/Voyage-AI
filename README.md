# 🌍 VoyageAI — AI-Powered Travel & Tourism Platform

A modern, premium full-stack travel website built with Next.js 15, React 19, Node.js, Express, Prisma, and PostgreSQL.

![VoyageAI](https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200)

## ✨ Features

### Frontend (Next.js 15 + React 19 + Tailwind CSS v4)
- 🎨 Glassmorphism + Futuristic UI Design
- 🌙 Dark/Light Mode Toggle (Zustand Theme Store)
- ✨ Smooth Scroll Animations & Particles (Framer Motion)
- 🎯 Modern App Router Architecture
- 📱 Fully Responsive (Mobile, Tablet, Desktop)
- 🔍 Dynamic Search & Filtering for Destinations and Packages
- 🤖 AI Travel Recommendation Engine (OpenAI Integration)
- 📊 Animated Statistics Counters
- 🔔 Toast Notifications (React Hot Toast)
- 💫 Loading Screen & Page Transitions

### Backend (Node.js + Express + Prisma)
- 🔐 JWT Authentication & Google OAuth (Passport)
- 🏗️ RESTful API Architecture
- 📦 Full CRUD for Travel Packages and Itineraries
- 📅 Booking Management System with Razorpay Integration
- ❤️ Save/Unsave Destinations
- 📧 Contact Form & Newsletter Subscriptions
- ⭐ Testimonial/Review System
- 👑 Admin Dashboard & User Management
- 🛡️ Bcrypt Password Hashing & Express Rate Limiter
- ✅ Zod Input Validation & Error Handling
- ✈️ Flight Search (Amadeus API)
- 📍 Places & Weather (Google Places API & OpenWeather API)

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, Tailwind CSS v4, Framer Motion, Zustand |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT, Passport, Google OAuth20 |
| Payments | Razorpay |
| External APIs | OpenAI, Amadeus, Google Places, OpenWeather |

## 📁 Project Structure

```
travel-website/
├── frontend/
│   ├── src/
│   │   ├── app/           # Next.js App Router (Pages & Layouts)
│   │   ├── components/    # Reusable React components
│   │   ├── lib/           # API Client & Utility functions
│   │   └── stores/        # Zustand state management
│   ├── package.json
│   └── next.config.ts
├── backend/
│   ├── src/
│   │   ├── config/        # Environment & Passport config
│   │   ├── controllers/   # Request handlers
│   │   ├── middleware/    # Auth, Error handling, Rate limiting
│   │   ├── routes/        # API route definitions
│   │   ├── services/      # Business logic & External API integration
│   │   ├── utils/         # JWT & Response helpers
│   │   ├── validators/    # Zod schemas
│   │   ├── index.ts       # Express app entry
│   │   └── seed.ts        # Database seeder
│   └── package.json
├── prisma/
│   └── schema.prisma      # Database schema
├── docker-compose.yml     # PostgreSQL setup
└── README.md
```

## 🚀 Setup & Run

### Prerequisites
- **Node.js** v18+ installed
- **PostgreSQL** running locally (or via Docker)

### 1. Database Setup
You can use the provided docker-compose file to start a PostgreSQL instance:
```bash
docker-compose up -d
```

### 2. Configure Environment
Copy the example environment file:
```bash
cp .env.example .env
```
Update the `.env` file with your credentials (OpenAI, Razorpay, Google, Amadeus, etc.).

### 3. Backend Setup
```bash
cd backend
npm install
npm run db:push      # Push Prisma schema to database
npm run db:seed      # Seed the database with demo data
npm run dev          # Start the backend server on port 4000
```
This creates:
- **Admin account:** admin@voyageai.com / admin123
- **Demo account:** john@demo.com / demo123

### 4. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev          # Start the Next.js dev server on port 3000
```
Open **http://localhost:3000** in your browser.

## 🔌 API Endpoints (Partial List)

- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/packages` - Get travel packages
- `POST /api/bookings` - Create a booking
- `POST /api/itineraries/generate` - Generate AI itinerary
- `POST /api/flights/search` - Search flights (Amadeus)
- `GET /api/places/nearby` - Search nearby places (Google)
- `POST /api/payments/create-order` - Create Razorpay order
- `GET /api/admin/dashboard` - Admin stats overview

## 📄 License
MIT License — feel free to use this for any project.

---

**Built with ❤️ by VoyageAI**
