# Phase 1 — Foundation Architecture

- **Customer Frontend**: Standalone React + Vite app (`customer-frontend/`, port `5173`)
- **Admin Frontend**: Separate React + Vite app (`admin-frontend/`, port `5174`)
- **Backend API**: Modular Node.js (ES modules) + Express.js (`backend/`, port `4000`, prefix `/api/v1`)
- **Database**: PostgreSQL (`swastik_interior`, port `5432`) accessed via manual parameterized SQL using `pg` connection pooling and transaction helpers
- **Currency**: `NPR`
- **Design System**: Dark Walnut (`#4A3025`), Natural Oak (`#B58B60`), Warm Beige (`#E9DFD2`), Off-White (`#FAF9F6`), Cormorant Garamond + Lato + Spline Sans Mono
