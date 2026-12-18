# CodeArena — Programming Quiz Competition Platform

**Think. Code. Compete.**

CodeArena is a full-stack programming and computer science quiz competition platform with separate **Player** and **Administrator** portals, private competition rooms, real-time synchronization, randomized question & option delivery, server-side grading, top-3 winner podiums, individual answer analysis, and permanent competition history.

## Project Structure

- `frontend/` — React.js + Vite + Tailwind CSS + React Router + Lucide React + Firebase Client SDK
- `backend/` — Node.js + Express.js + Firebase Admin SDK + JWT Authentication + SSE Real-time Events

## Quick Start

### 1. Backend
```bash
cd backend
npm install
npm start
```
The backend runs on `http://localhost:5000`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The frontend runs on `http://localhost:5173`.

## Firebase Firestore Setup (Optional for Local Dev)

By default, if no Firebase service account is configured, the backend automatically persists all collections (`admins`, `questions`, `rooms`, `participants`, `submissions`) to `backend/data/local_firestore.json` using a Firestore-compatible adapter and SSE real-time updates.

To connect to **Firebase Firestore**:
1. Place your Firebase Service Account JSON at `backend/serviceAccountKey.json` (or set `FIREBASE_SERVICE_ACCOUNT_PATH` / `FIREBASE_SERVICE_ACCOUNT_JSON` in `backend/.env`).
2. Add your Firebase Web App config (`VITE_FIREBASE_*`) to `frontend/.env`.

## Default Admin Credentials (Change in `backend/.env`)
- Email: `admin@codearena.dev`
- Password: `CodeArena@Admin2026`
