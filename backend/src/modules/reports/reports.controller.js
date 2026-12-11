import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as reportsService from './reports.service.js';

export const getOverview = asyncHandler(async (req, res) => {
  const overview = await reportsService.getDashboardOverview(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Dashboard overview fetched', data: overview });
});

export const getSales = asyncHandler(async (req, res) => {
  const sales = await reportsService.getSalesAnalytics(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Sales analytics fetched', data: sales });
});

export const getInventory = asyncHandler(async (_req, res) => {
  const inventory = await reportsService.getInventoryReports();
  return sendSuccess(res, { statusCode: 200, message: 'Inventory report fetched', data: inventory });
});

export const getCustomers = asyncHandler(async (req, res) => {
  const customers = await reportsService.getCustomerReports(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Customer report fetched', data: customers });
});

export const getOrders = asyncHandler(async (req, res) => {
  const orders = await reportsService.getOrderReports(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Order report fetched', data: orders });
});

export const getStaff = asyncHandler(async (_req, res) => {
  const staff = await reportsService.listStaffAccounts();
  return sendSuccess(res, { statusCode: 200, message: 'Staff accounts fetched', data: { staff } });
});

export const createStaff = asyncHandler(async (req, res) => {
  const staff = await reportsService.createStaffAccount(req.body, req.user);
  return sendSuccess(res, { statusCode: 201, message: 'Staff account created', data: { staff } });
});

export const updateStaff = asyncHandler(async (req, res) => {
  const staff = await reportsService.updateStaffAccount(req.params.id, req.body, req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Staff account updated', data: { staff } });
});

export const getRoles = asyncHandler(async (_req, res) => {
  const roles = await reportsService.listRolesAndPermissions();
  return sendSuccess(res, { statusCode: 200, message: 'Roles fetched', data: { roles } });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const result = await reportsService.listAuditLogs(req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Audit logs fetched', data: result });
});

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await reportsService.getAdminSettings();
  return sendSuccess(res, { statusCode: 200, message: 'Settings fetched', data: { settings } });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await reportsService.updateAdminSettings(req.body, req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Settings updated', data: { settings } });
});
