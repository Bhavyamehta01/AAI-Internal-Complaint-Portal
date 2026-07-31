# AAI Internal Complaint Portal

A simple, beginner-friendly, and complete Internal Complaint Portal for the Airports Authority of India (AAI), built using a standard Node.js + Express.js backend and a Vanilla HTML5/CSS3/JavaScript frontend with a MySQL database.

## Technology Stack

- **Frontend**: HTML5, CSS3 (Vanilla), Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: MySQL (handled via `mysql2`)
- **Authentication**: JWT (`jsonwebtoken`) and `bcrypt` password hashing

---

## Folder Structure

```
/
├── backend/
│   ├── server.js              # Express app entrypoint
│   ├── config/
│   │   └── db.js              # MySQL connection pool configuration
│   ├── middleware/
│   │   └── auth.js            # JWT auth middlewares (authenticate, isAdmin)
│   ├── routes/
│   │   ├── auth.js            # Auth routes (/api/auth)
│   │   ├── complaints.js      # Complaints routes (/api/complaints)
│   │   └── dashboard.js       # Dashboard / stats routes (/api/dashboard)
│   ├── database/
│   │   └── seed.js            # Database seeding script
│   ├── .env.example           # Environment variables configuration template
│   └── package.json           # Node dependencies
├── frontend/
│   ├── index.html             # Login Page (AAI Theme)
│   ├── css/
│   │   └── style.css          # Government blue/white stylesheet (dark mode ready)
│   ├── js/
│   │   ├── api.js             # API request helpers, auth utils & theme switcher
│   │   ├── auth.js            # Login handling script
│   │   ├── employee-dashboard.js
│   │   ├── new-complaint.js
│   │   ├── my-complaints.js
│   │   ├── employee-complaint-detail.js
│   │   ├── admin-dashboard.js
│   │   ├── admin-complaints.js
│   │   └── admin-complaint-detail.js
│   └── pages/
│       ├── employee/
│       │   ├── dashboard.html
│       │   ├── new-complaint.html
│       │   ├── my-complaints.html
│       │   └── complaint-detail.html
│       └── admin/
│           ├── dashboard.html
│           ├── complaints.html
│           └── complaint-detail.html
├── database/
│   └── schema.sql             # SQL script for schema creation
└── start-portal.sh            # Shell script to start the server
```

---

## Local Setup & Run Instructions

### Step 1: Clone & Configure Database

1. Open your MySQL client (e.g. MySQL Workbench, phpMyAdmin, or terminal CLI).
2. Execute the queries inside `database/schema.sql` to create the `aai_complaints` database and its tables.

### Step 2: Configure Environment Variables

1. Go to the `backend/` directory.
2. Rename `.env.example` to `.env`.
3. Open `.env` and fill in your MySQL credentials:
   ```env
   PORT=3000
   DB_HOST=127.0.0.1
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=aai_complaints
   DB_PORT=3306
   JWT_SECRET=choose_a_strong_random_secret_key
   ```

### Step 3: Install Dependencies & Seed Database

Open your terminal in the `backend/` folder and run:
```bash
npm install
```

To insert the default test accounts (using bcrypt-hashed passwords), run:
```bash
npm run seed
```

> ⚠️ **Warning:** `npm run seed` deletes ALL existing complaints, remarks, and users before inserting fresh data. Only run this once during the initial setup. Running it again will permanently erase any real complaints submitted by employees.

### Step 4: Run the Application

**Option 1 — Using the shell script:**
```bash
chmod +x start-portal.sh
./start-portal.sh
```

**Option 2 — Manually:**
```bash
cd backend
npm start
```

The application will be running at **`http://localhost:3000`**. You can visit this address in your browser to access the portal. The Express backend serves all the static frontend pages automatically.

---

## Test Accounts

The following test users are created by the database seed script:

- **Admin User**:
  - Email: `Bhavyamehta@aai.aero`
  - Password: `bhavyamehta`
- **Employee User 1**:
  - Email: `krishmehta@aai.aero`
  - Password: `krishmehta`
