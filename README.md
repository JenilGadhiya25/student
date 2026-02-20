# University of Excellence – College Website

A full-featured college website built with **React** and **Node.js**, with a student portal and admin panel. Students log in with ID and password to access their dashboard; all student data and activities are visible in the Admin Panel. The site includes a professional landing page with campus imagery and video.

## Features

- **College landing page** – Hero section with video, about section, campus highlights, photo gallery, and clear calls-to-action
- **Student portal** – Login with Student ID and password; optional registration for new students
- **Student dashboard** – Overview, profile (editable name/bio), grades view, and courses; all actions are logged as activities
- **Admin panel** – Separate login (single admin). View all students, add students, and see **all student activities** in one place
- **Activity tracking** – Every student action (e.g. “Viewed dashboard”, “Updated profile”, “Viewed grades”) is stored and visible to the admin

## Tech Stack

- **Frontend:** React 19, Vite, React Router
- **Backend:** Node.js, Express
- **Storage:** JSON file (`backend/data.json`) – no database required for development

## Quick Start

### 1. Install dependencies

```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### 2. Run the app

**Terminal 1 – Backend (required for login and data):**

```bash
cd backend && npm run dev
```

Server runs at **http://localhost:3001**.

**Terminal 2 – Frontend:**

```bash
cd frontend && npm run dev
```

Frontend runs at **http://localhost:5173**. Open this URL in your browser.

### 3. Default credentials

- **Admin:** `username: admin` / `password: Admin@123`  
  Use these at **Admin Panel Login** (link in header or `/admin-login`).

- **Students:**  
  - Either **register** as a new student from the home page (“New Student? Register”), then sign in with your Student ID and password.  
  - Or have the admin **add a student** from the Admin Panel (Students tab → Add New Student), then the student can log in with that ID and password.

## Project Structure

```
student/
├── backend/
│   ├── server.js       # Express API: auth, students, activities
│   ├── data.json       # Persisted data (students, activities, admin)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api.js                    # API client
│   │   ├── context/
│   │   │   ├── AuthContext.jsx       # Student auth state
│   │   │   └── AdminAuthContext.jsx  # Admin auth state
│   │   ├── pages/
│   │   │   ├── Home.jsx              # Landing (videos, photos, gallery)
│   │   │   ├── StudentLogin.jsx
│   │   │   ├── StudentRegister.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── AdminLogin.jsx
│   │   │   └── AdminPanel.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
└── README.md
```

## Customization

- **College name / branding:** Update “University of Excellence” and any taglines in `frontend/src/pages/Home.jsx` and the dashboard header in `frontend/src/pages/StudentDashboard.jsx`.
- **Hero video:** The landing page uses an external campus video. If it doesn’t load, replace the `source` in `Home.jsx` with your own MP4 URL or a local file in `public/`.
- **Images:** Gallery and campus images use Unsplash URLs. Replace with your college’s photos by updating the `src` values in `Home.jsx`.
- **Admin password:** Change the default in `backend/data.json` (field `admin.password`) or add a proper auth layer for production.

## Production Notes

- For production, use a real database (e.g. PostgreSQL, MongoDB) instead of `data.json`, and store passwords hashed (e.g. bcrypt).
- Use HTTPS and secure cookies or JWT for sessions.
- Ensure CORS in `backend/server.js` is set to your frontend origin only.

## License

MIT.
