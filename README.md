# Swastik Interior

Full-stack e-commerce and B2B wholesale platform for **Swastik Interior**, featuring solid timber furniture, custom-made pieces, and trade solutions priced in **NPR**.

---

## Technology Stack

- **Customer Frontend**: React + Vite, Tailwind CSS, React Router, Axios, TanStack React Query, Lucide React
- **Admin Frontend**: Separate React + Vite application with the same core frontend stack
- **Backend**: Node.js (ES Modules), Express.js, Zod, Helmet, CORS, Express Rate Limit, Cookie Parser
- **Database**: PostgreSQL accessed via manual parameterized SQL using `pg` (no ORM)
- **Authentication Architecture**: JWT (to be implemented in Phase 2)
- **Testing**: Jest + Supertest
- **Currency**: NPR (Nepalese Rupee)

---

## Folder Structure

```text
swastik-interior/
├── customer-frontend/       # Customer storefront (React + Vite, port 5173)
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── services/
│   └── .env.example
├── admin-frontend/          # Admin management portal (React + Vite, port 5174)
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── services/
│   └── .env.example
├── backend/                 # Express.js REST API (port 4000)
│   ├── src/
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── .env.example
├── database/
│   ├── migrations/          # SQL migration files
│   └── seeds/               # Seed data scripts (Phase 2+)
├── docs/                    # Architecture and technical documentation
├── .gitignore
└── README.md
```

---

## Installation

Install dependencies for each application:

```bash
# 1. Backend
cd backend && npm install

# 2. Customer Frontend
cd ../customer-frontend && npm install

# 3. Admin Frontend
cd ../admin-frontend && npm install
```

---

## Environment Configuration

Copy each `.env.example` to `.env` and update values as needed (never commit `.env` files):

```bash
cp backend/.env.example backend/.env
cp customer-frontend/.env.example customer-frontend/.env
cp admin-frontend/.env.example admin-frontend/.env
```

Default ports:
- **Backend API**: `4000`
- **Customer Frontend**: `5173`
- **Admin Frontend**: `5174`
- **PostgreSQL**: `5432`

---

## Database Setup

1. Ensure PostgreSQL is running on port `5432`.
2. Create the `swastik_interior` database:

```bash
sudo -u postgres psql -c "CREATE DATABASE swastik_interior;"
```

3. Configure `DB_USER`, `DB_PASSWORD`, and `DB_NAME=swastik_interior` in `backend/.env`.
4. Run the initial migration runner:

```bash
cd backend && npm run migrate
```

---

## Running the Applications

Open three terminals from the project root:

```bash
# Terminal 1: Backend API (http://localhost:4000)
cd backend && npm run dev

# Terminal 2: Customer Frontend (http://localhost:5173)
cd customer-frontend && npm run dev

# Terminal 3: Admin Frontend (http://localhost:5174)
cd admin-frontend && npm run dev
```

### Health Check

```bash
curl http://localhost:4000/api/v1/health
```

### Backend Tests (Isolated Test DB)

```bash
cd backend && npm run migrate:test && npm run seed:admin:test && npm test
```

---

## Documentation

- [API Documentation](docs/api-documentation.md)
- [Database Documentation](docs/database-documentation.md)
- [Deployment Guide](docs/deployment-guide.md)
- [Environment Variables](docs/environment-variables.md)
- [Backup and Recovery](docs/backup-and-recovery.md)
- [Testing Guide](docs/testing-guide.md)
