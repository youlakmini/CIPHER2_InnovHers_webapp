# Campus Space & Venue Management Engine

A smart, automated priority-based scheduling dashboard designed to manage campus spaces, resolve allocation conflicts dynamically, and handle waitlisted bookings through automated promotion rules.

---

## Architecture Overview

The system consists of a modern, responsive React dashboard communicating with a transactional Express.js API connected to a MySQL database.

```
       [ React Dashboard ] (Port 3000)
              │
      HTTP API Calls (CORS)
              │
              ▼
    [ Express API Server ] (Port 5000)
              │
     Row Locks & Transactions
              │
              ▼
       [ MySQL DB ] (campus_event_management)
```

### Key Technologies:
*   **Frontend**: React (Create React App), Custom Dark Glassmorphism CSS, Outfit Typography
*   **Backend**: Node.js, Express.js, MySQL2 (with connection pools and transaction support)
*   **Database**: MySQL (Self-initializing schemas)

---

## Features

1.  **Zero-Setup Auto-Initialization**: The backend automatically checks if the database and schemas exist on startup. If not, it creates them and seeds default venues (Main Auditorium, Seminar Room A, Computing Lab 3).
2.  **Concurrency Protection**: Booking checks and insertions are wrapped in database transactions using row-level locks (`SELECT ... FOR UPDATE`) to prevent race conditions or double-bookings.
3.  **Atomic Multi-Displacement**: Overlapping slots are resolved by priority: `High` > `Medium` > `Low`. High-priority requests automatically bump **all** lower-priority conflicts to a `Displaced` status.
4.  **Real-Time Waitlist Promotion**: Cancelling a booking instantly checks the waitlist for that venue. Waitlisted slots are checked in priority-FIFO order and promoted to `Approved` if the slot has become vacant.
5.  **Interactive Cockpit Grid**: A viewport-locked dashboard (`100vh`) with fixed sticky headers, query search, status filters, real-time KPI stats cards, and floating toast notifications.

---

## Getting Started

### Prerequisites
*   Node.js (v16+)
*   MySQL Server running locally

### 1. Database Setup
Ensure your local MySQL instance is running. By default, the backend expects:
*   **Host**: `localhost`
*   **User**: `root`
*   **Password**: `SQL password`

*Note: If your credentials differ, open the backend environment file [backend/my-node-app/.env](file:///c:/Users/youla/OneDrive/Desktop/campus-venue-manager/backend/my-node-app/.env) and update the credentials before starting.*

---

### 2. Start the Backend Server
Navigate to the backend app directory, install dependencies, and start the dev server:

```bash
cd backend/my-node-app
npm install
npm run dev
```

The terminal will output logs confirming:
*   `✅ Database "campus_event_management" verified/created successfully.`
*   `🌱 Seeded default venues successfully.` (on first boot)
*   `🚀 Server spinning on port 5000`

---

### 3. Start the Frontend Dashboard
Navigate to the frontend directory, install dependencies, and start the development dashboard:

```bash
cd frontend/frontend
npm install
npm start
```

Your browser will automatically open to [http://localhost:3000](http://localhost:3000).

---

## Verification Scenarios

### Scenario A: Priority Displacement
1.  Submit an event request for **Seminar Room A** at `09:00 AM - 10:00 AM` with `Medium` priority. (Status: **Approved**)
2.  Submit another request for **Seminar Room A** at `10:00 AM - 11:00 AM` with `Medium` priority. (Status: **Approved**)
3.  Submit a new request for **Seminar Room A** at `08:30 AM - 11:30 AM` with `High` priority.
    *   **Result**: The High-priority event is **Approved**. **Both** conflicting Medium events are instantly marked as **Displaced** in the table, and a displacement system notification slides in.

### Scenario B: Waitlist & Auto-Promotion
1.  Reserve the **Main Auditorium** at `01:00 PM - 02:00 PM` with `High` priority. (Status: **Approved**)
2.  Attempt to reserve the **Main Auditorium** at `01:15 PM - 01:45 PM` with `Medium` priority.
    *   **Result**: The system blocks the booking, marks it **Waitlisted**, and suggests booking **Seminar Room A** (which is vacant at that time) in the toast alerts.
3.  Click **Cancel** on the High-priority booking in the table.
    *   **Result**: The High-priority booking is deleted, and the waitlist engine automatically promotes the Medium-priority booking to **Approved**.
