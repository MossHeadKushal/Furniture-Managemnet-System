# Swastik Interior — Deployment Guide

## 1. Server Prerequisites
- Ubuntu 22.04+ / Linux host
- Node.js 20+ (LTS)
- PostgreSQL 14+
- Nginx + Certbot (Let's Encrypt TLS)

## 2. Build Frontends
```bash
# Customer Frontend
cd customer-frontend
cp .env.example .env # Set VITE_API_BASE_URL=https://api.swastikinterior.com/api/v1
npm ci && npm run build

# Admin Frontend
cd ../admin-frontend
cp .env.example .env # Set VITE_API_BASE_URL=https://api.swastikinterior.com/api/v1
npm ci && npm run build
```

## 3. Configure & Migrate Backend
```bash
cd ../backend
cp .env.example .env # Set strong production secrets and DB credentials
npm ci --omit=dev
NODE_ENV=production npm run migrate
NODE_ENV=production npm run seed:admin
```

## 4. Run Backend with Systemd
```bash
sudo cp deploy/systemd/swastik-interior-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now swastik-interior-api
sudo systemctl status swastik-interior-api
```

## 5. Configure Nginx & HTTPS
```bash
sudo cp deploy/nginx/swastik-interior.conf /etc/nginx/sites-available/swastik-interior
sudo ln -s /etc/nginx/sites-available/swastik-interior /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d swastikinterior.com -d www.swastikinterior.com -d admin.swastikinterior.com -d api.swastikinterior.com
```
