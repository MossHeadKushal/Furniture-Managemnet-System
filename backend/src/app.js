import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { corsOptions } from './config/cors.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { requestLogger } from './middleware/requestLogger.js';
import addressesRoutes from './modules/addresses/addresses.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import b2bRoutes from './modules/b2b/b2b.routes.js';
import businessRoutes from './modules/business/business.routes.js';
import cartRoutes from './modules/cart/cart.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import deliveriesRoutes from './modules/fulfillment/deliveries.routes.js';
import fulfillmentRoutes from './modules/fulfillment/fulfillment.routes.js';
import healthRoutes from './modules/health/health.routes.js';
import inquiriesRoutes from './modules/inquiries/inquiries.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import pricingRoutes from './modules/pricing/pricing.routes.js';
import productsRoutes from './modules/products/products.routes.js';
import variantsRoutes from './modules/products/variants.routes.js';
import purchaseOrdersRoutes from './modules/purchaseOrders/purchaseOrders.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import suppliersRoutes from './modules/suppliers/suppliers.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import warehousesRoutes from './modules/warehouses/warehouses.routes.js';
import wishlistRoutes from './modules/wishlist/wishlist.routes.js';

const app = express();

// Security & request parsing middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(requestLogger);

// Serve local development uploads
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Apply rate limiting to API routes
app.use('/api/v1', apiRateLimiter);

// API v1 routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/inquiries', inquiriesRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/business', businessRoutes);
app.use('/api/v1/b2b', b2bRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/categories', categoriesRoutes);
app.use('/api/v1/products', productsRoutes);
app.use('/api/v1/variants', variantsRoutes);
app.use('/api/v1/warehouses', warehousesRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/pricing', pricingRoutes);
app.use('/api/v1/addresses', addressesRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/orders', ordersRoutes);
app.use('/api/v1/suppliers', suppliersRoutes);
app.use('/api/v1/purchase-orders', purchaseOrdersRoutes);
app.use('/api/v1/payments', paymentsRoutes);
app.use('/api/v1/deliveries', deliveriesRoutes);
app.use('/api/v1/fulfillment', fulfillmentRoutes);
app.use('/api/v1/reports', reportsRoutes);

// 404 & central error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
