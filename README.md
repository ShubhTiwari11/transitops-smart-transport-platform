# 🚛 TransitOps Pro – Smart Fleet Management Platform

A modern fleet management system built to streamline transportation operations through real-time vehicle tracking, trip management, maintenance scheduling, expense monitoring, and role-based access control.

## ✨ Features

### 🔐 Authentication
- Secure Email & Password Login
- JWT-based Session Management
- Role-Based Access Control
- Protected Routes
- Change Password
- Logout Functionality

### 🚚 Fleet Management
- Vehicle Management
- Driver Management
- Trip Management
- Maintenance Records
- Fuel Log Tracking
- Expense Tracking

### 📊 Dashboard & Analytics
- Fleet Overview
- Vehicle Status
- Fuel Consumption
- Expense Analytics
- Monthly Reports
- KPI Dashboard

### 👥 User Roles
- Fleet Manager
- Driver
- Safety Officer
- Financial Analyst

---

# 🛠 Tech Stack

## Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Shadcn UI
- Radix UI
- Wouter
- TanStack Query (React Query)

## Backend
- Node.js
- Express.js
- tRPC
- TypeScript

## Database
- MySQL
- Drizzle ORM

## Authentication
- JWT
- HTTP-only Cookies
- Role-Based Authorization

---

# 📂 Project Structure

```
client/
    components/
    pages/
    lib/

server/
    _core/
    auth.ts
    db.ts
    routers.ts

drizzle/
shared/
```

---

# ⚙ Installation

Clone the repository

```bash
git clone <repository-url>
```

Move into project

```bash
cd transitops-pro
```

Install dependencies

```bash
pnpm install
```

Create a `.env`

```env
DATABASE_URL=mysql://username:password@localhost:3306/transitops

JWT_SECRET=your-secret-key

VITE_APP_ID=transitops
```

Run the project

```bash
pnpm dev
```

---

# 📌 Demo Credentials

```
Email:
manager@transitops.com

Password:
password123
```

---

# 📸 Modules

- Dashboard
- Vehicles
- Drivers
- Trips
- Maintenance
- Fuel Logs
- Expenses
- Reports
- User Profile

---

# 🔒 Security

- Password Hashing
- JWT Authentication
- HTTP-only Cookies
- Protected API Routes
- Role-based Authorization

---

# 🚀 Future Improvements

- Live GPS Tracking
- Route Optimization
- AI-based Fuel Prediction
- Predictive Maintenance
- Driver Performance Analytics
- Notifications
- Mobile Application
- Export Reports (PDF/Excel)

---

# 👨‍💻 Team

Developed for the **Odoo Hackathon**.
