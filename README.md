# Real-Time Chat Application

A complete production-ready Real-Time Chat Application built with the MERN stack and Socket.io.

## Features
- **Authentication**: JWT-based stateless authentication with bcrypt password hashing.
- **Real-time Messaging**: Instant one-to-one messaging using Socket.io.
- **Online Status**: Real-time online/offline user status indicators.
- **Modern UI**: Built with React, Tailwind CSS, and daisyUI for a sleek, dark-mode native interface.
- **State Management**: Robust state handling with Zustand.

## Project Structure
- `backend/`: Node.js, Express, MongoDB schemas, and Socket.io server.
- `frontend/`: React Vite app with TailwindCSS.

## Step-by-Step Setup Instructions

### 1. Database Setup
1. Create a MongoDB Atlas account.
2. Create a new cluster and obtain your MongoDB connection string (`mongodb+srv://...`).

### 2. Backend Setup
1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` directory with the following structure:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_super_secret_jwt_key
   NODE_ENV=development
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Setup
1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

## Deployment Guide

### Deploying the Backend to Render
1. Push your code to a GitHub repository.
2. Go to [Render](https://render.com) and create a new **Web Service**.
3. Connect your GitHub repository and select the `backend` directory (or configure the Root Directory as `backend`).
4. Set the Build Command to `npm install` and Start Command to `node server.js`.
5. Add your `.env` variables in the Render Environment Variables settings.
6. Deploy! Make sure to update your frontend `lib/axios.js` or `.env` `VITE_API_URL` to point to the Render domain instead of localhost before deploying the frontend.

### Deploying the Frontend to Vercel
1. Go to [Vercel](https://vercel.com) and create a new project.
2. Connect your GitHub repository.
3. Set the Root Directory to `frontend`.
4. The Build config should automatically detect Vite (`npm run build`).
5. Click **Deploy**.
