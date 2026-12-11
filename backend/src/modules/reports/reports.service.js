import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';
import { recordAuditLog } from '../../utils/auditLog.js';

const buildDateFilter = (column, startDate, endDate, params) => {
  const clauses = [];
  if (startDate) {
    params.push(startDate);
    clauses.push(`${column} >= $${params.length}::timestamptz`);
  }
  if (endDate) {
    params.push(endDate);
    clauses.push(`${column} <= ($${params.length}::date + INTERVAL '1 day' - INTERVAL '1 millisecond')`);
  }
  return clauses;
};

export const getDashboardOverview = async ({ startDate, endDate } = {}) => {
  const orderParams = [];
  const orderDateClauses = buildDateFilter('o.created_at', startDate, endDate, orderParams);
  const orderWhere = orderDateClauses.length > 0 ? `WHERE ${orderDateClauses.join(' AND ')}` : '';

  const [ordersAgg, usersAgg, bizAgg, prodAgg, invAgg, quoteAgg] = await Promise.all([
    query(
      `SELECT
         COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status <> 'cancelled'), 0)::numeric AS total_sales,
         COUNT(*)::int AS total_orders,
         COUNT(*) FILTER (WHERE o.order_status = 'pending')::int AS pending_orders
       FROM orders o
       ${orderWhere}`,
      orderParams
    ),
    query(
      `SELECT COUNT(*) FILTER (WHERE r.name IN ('customer', 'business'))::int AS total_customers
       FROM users u
       JOIN roles r ON r.id = u.role_id`
    ),
    query(
      `SELECT
         COUNT(*) FILTER (WHERE approval_status = 'approved')::int AS approved_businesses,
         COUNT(*) FILTER (WHERE approval_status = 'pending')::int AS pending_businesses
       FROM business_profiles`
    ),
    query('SELECT COUNT(*) FILTER (WHERE is_active = TRUE)::int AS total_products FROM products'),
    query(
      `SELECT
         COALESCE(SUM(i.physical_qty * COALESCE(pv.cost_price, pv.retail_price)), 0)::numeric AS inventory_value,
         COUNT(DISTINCT i.variant_id) FILTER (
           WHERE i.available_qty <= i.reorder_level
         )::int AS low_stock_products
       FROM inventory i
       JOIN warehouses w ON w.id = i.warehouse_id
       JOIN product_variants pv ON pv.id = i.variant_id
       WHERE w.is_active = TRUE AND pv.is_active = TRUE`
    ),
    query(
      "SELECT COUNT(*) FILTER (WHERE status IN ('requested', 'under_review'))::int AS pending_quotations FROM quotations"
    ),
  ]);

  return {
    totalSales: Number(ordersAgg.rows[0].total_sales),
    totalOrders: ordersAgg.rows[0].total_orders,
    pendingOrders: ordersAgg.rows[0].pending_orders,
    totalCustomers: usersAgg.rows[0].total_customers,
    approvedBusinesses: bizAgg.rows[0].approved_businesses,
    pendingBusinesses: bizAgg.rows[0].pending_businesses,
    totalProducts: prodAgg.rows[0].total_products,
    lowStockProducts: invAgg.rows[0].low_stock_products,
    inventoryValue: Number(invAgg.rows[0].inventory_value),
    pendingQuotations: quoteAgg.rows[0].pending_quotations,
  };
};

export const getSalesAnalytics = async ({ period = 'daily', startDate, endDate } = {}) => {
  const truncMap = {
    daily: 'day',
    weekly: 'week',
    monthly: 'month',
    yearly: 'year',
  };
  const truncUnit = truncMap[period] || 'day';

  const params = [];
  const clauses = ["o.order_status <> 'cancelled'"];
  clauses.push(...buildDateFilter('o.created_at', startDate, endDate, params));
  const whereSql = `WHERE ${clauses.join(' AND ')}`;

  const [trendsRes, channelRes, bestSellingRes, categoryRes] = await Promise.all([
    query(
      `SELECT DATE_TRUNC('${truncUnit}', o.created_at) AS period_start,
              COUNT(*)::int AS order_count,
              COALESCE(SUM(o.total_amount), 0)::numeric AS revenue
       FROM orders o
       ${whereSql}
       GROUP BY 1
       ORDER BY 1 ASC`,
      params
    ),
    query(
      `SELECT o.order_type,
              COUNT(*)::int AS order_count,
              COALESCE(SUM(o.total_amount), 0)::numeric AS revenue
       FROM orders o
       ${whereSql}
       GROUP BY o.order_type`,
      params
    ),
    query(
      `SELECT oi.product_id, oi.product_name,
              SUM(oi.quantity)::int AS units_sold,
              COALESCE(SUM(oi.line_total), 0)::numeric AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       ${whereSql}
       GROUP BY oi.product_id, oi.product_name
       ORDER BY units_sold DESC, revenue DESC
       LIMIT 10`,
      params
    ),
    query(
      `SELECT c.id AS category_id, c.name AS category_name,
              COALESCE(SUM(oi.quantity), 0)::int AS units_sold,
              COALESCE(SUM(oi.line_total), 0)::numeric AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN products p ON p.id = oi.product_id
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       GROUP BY c.id, c.name
       ORDER BY revenue DESC`,
      params
    ),
  ]);

  return {
    period,
    trends: trendsRes.rows.map((r) => ({
      periodStart: r.period_start,
      orderCount: r.order_count,
      revenue: Number(r.revenue),
    })),
    b2cVsB2b: channelRes.rows.map((r) => ({
      orderType: r.order_type,
      orderCount: r.order_count,
      revenue: Number(r.revenue),
    })),
    bestSellingProducts: bestSellingRes.rows.map((r) => ({
      productId: r.product_id,
      productName: r.product_name,
      unitsSold: r.units_sold,
      revenue: Number(r.revenue),
    })),
    salesByCategory: categoryRes.rows.map((r) => ({
      categoryId: r.category_id,
      categoryName: r.category_name,
      unitsSold: r.units_sold,
      revenue: Number(r.revenue),
    })),
  };
};

export const getInventoryReports = async () => {
  const [summaryRes, currentStockRes, outOfStockRes, warehouseStockRes] = await Promise.all([
    query(
      `SELECT
         COALESCE(SUM(i.physical_qty), 0)::int AS total_physical,
         COALESCE(SUM(i.reserved_qty), 0)::int AS total_reserved,
         COALESCE(SUM(i.available_qty), 0)::int AS total_available,
         COALESCE(SUM(i.physical_qty * COALESCE(pv.cost_price, pv.retail_price)), 0)::numeric AS cost_valuation,
         COALESCE(SUM(i.physical_qty * pv.retail_price), 0)::numeric AS retail_valuation
       FROM inventory i
       JOIN warehouses w ON w.id = i.warehouse_id
       JOIN product_variants pv ON pv.id = i.variant_id
       WHERE w.is_active = TRUE`
    ),
    query(
      `SELECT i.id, i.variant_id, i.warehouse_id, i.physical_qty, i.reserved_qty, i.available_qty, i.reorder_level,
              pv.sku, pv.variant_name, pv.retail_price, pv.cost_price,
              p.name AS product_name,
              w.name AS warehouse_name, w.code AS warehouse_code
       FROM inventory i
       JOIN product_variants pv ON pv.id = i.variant_id
       JOIN products p ON p.id = pv.product_id
       JOIN warehouses w ON w.id = i.warehouse_id
       WHERE w.is_active = TRUE
       ORDER BY i.available_qty ASC, p.name ASC`
    ),
    query(
      `SELECT pv.id AS variant_id, pv.sku, pv.variant_name, p.name AS product_name,
              COALESCE(SUM(i.available_qty), 0)::int AS total_available
       FROM product_variants pv
       JOIN products p ON p.id = pv.product_id
       LEFT JOIN inventory i ON i.variant_id = pv.id
       WHERE pv.is_active = TRUE AND p.is_active = TRUE
       GROUP BY pv.id, p.name
       HAVING COALESCE(SUM(i.available_qty), 0) <= 0
       ORDER BY p.name ASC`
    ),
    query(
      `SELECT w.id AS warehouse_id, w.name AS warehouse_name, w.code AS warehouse_code,
              COALESCE(SUM(i.physical_qty), 0)::int AS physical_qty,
              COALESCE(SUM(i.reserved_qty), 0)::int AS reserved_qty,
              COALESCE(SUM(i.available_qty), 0)::int AS available_qty,
              COALESCE(SUM(i.physical_qty * COALESCE(pv.cost_price, pv.retail_price)), 0)::numeric AS valuation
       FROM warehouses w
       LEFT JOIN inventory i ON i.warehouse_id = w.id
       LEFT JOIN product_variants pv ON pv.id = i.variant_id
       GROUP BY w.id
       ORDER BY w.name ASC`
    ),
  ]);

  const currentStock = currentStockRes.rows.map((r) => ({
    id: r.id,
    variantId: r.variant_id,
    sku: r.sku,
    productName: r.product_name,
    variantName: r.variant_name,
    warehouseName: r.warehouse_name,
    warehouseCode: r.warehouse_code,
    physicalQty: r.physical_qty,
    reservedQty: r.reserved_qty,
    availableQty: r.available_qty,
    reorderLevel: r.reorder_level,
    valuation: Number(
      (r.physical_qty * Number(r.cost_price ?? r.retail_price)).toFixed(2)
    ),
  }));

  return {
    summary: {
      totalPhysical: summaryRes.rows[0].total_physical,
      totalReserved: summaryRes.rows[0].total_reserved,
      totalAvailable: summaryRes.rows[0].total_available,
      costValuation: Number(summaryRes.rows[0].cost_valuation),
      retailValuation: Number(summaryRes.rows[0].retail_valuation),
    },
    currentStock,
    lowStock: currentStock.filter((r) => r.availableQty > 0 && r.availableQty <= r.reorderLevel),
    outOfStock: outOfStockRes.rows,
    warehouseStock: warehouseStockRes.rows.map((w) => ({
      warehouseId: w.warehouse_id,
      warehouseName: w.warehouse_name,
      warehouseCode: w.warehouse_code,
      physicalQty: w.physical_qty,
      reservedQty: w.reserved_qty,
      availableQty: w.available_qty,
      valuation: Number(w.valuation),
    })),
  };
};

export const getCustomerReports = async ({ startDate, endDate } = {}) => {
  const regParams = [];
  const regClauses = ["r.name IN ('customer', 'business')"];
  regClauses.push(...buildDateFilter('u.created_at', startDate, endDate, regParams));

  const [summaryRes, topBizRes, customerOrdersRes] = await Promise.all([
    query(
      `SELECT
         COUNT(*)::int AS total_registrations,
         COUNT(*) FILTER (WHERE u.is_active = TRUE)::int AS active_customers,
         COUNT(*) FILTER (WHERE r.name = 'business')::int AS business_customers
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE ${regClauses.join(' AND ')}`,
      regParams
    ),
    query(
      `SELECT bp.id AS business_id, bp.business_name, bp.pan_number,
              COUNT(o.id) FILTER (WHERE o.order_status <> 'cancelled')::int AS order_count,
              COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status <> 'cancelled'), 0)::numeric AS total_spent
       FROM business_profiles bp
       LEFT JOIN orders o ON o.user_id = bp.user_id
       WHERE bp.approval_status = 'approved'
       GROUP BY bp.id
       ORDER BY total_spent DESC
       LIMIT 10`
    ),
    query(
      `SELECT u.id AS user_id, u.full_name, u.email, u.phone, r.name AS role,
              COUNT(o.id) FILTER (WHERE o.order_status <> 'cancelled')::int AS order_count,
              COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status <> 'cancelled'), 0)::numeric AS total_spent,
              MAX(o.created_at) AS last_order_at
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE r.name IN ('customer', 'business')
       GROUP BY u.id, r.name
       ORDER BY total_spent DESC, u.created_at DESC
       LIMIT 50`
    ),
  ]);

  return {
    summary: {
      totalRegistrations: summaryRes.rows[0].total_registrations,
      activeCustomers: summaryRes.rows[0].active_customers,
      businessCustomers: summaryRes.rows[0].business_customers,
    },
    topBusinessCustomers: topBizRes.rows.map((r) => ({
      businessId: r.business_id,
      businessName: r.business_name,
      panNumber: r.pan_number,
      orderCount: r.order_count,
      totalSpent: Number(r.total_spent),
    })),
    customerOrderHistory: customerOrdersRes.rows.map((r) => ({
      userId: r.user_id,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      role: r.role,
      orderCount: r.order_count,
      totalSpent: Number(r.total_spent),
      lastOrderAt: r.last_order_at,
    })),
  };
};

export const getOrderReports = async ({
  startDate,
  endDate,
  status,
  page = 1,
  limit = 20,
} = {}) => {
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * limitNum;

  const baseParams = [];
  const baseClauses = buildDateFilter('o.created_at', startDate, endDate, baseParams);
  const baseWhere = baseClauses.length > 0 ? `WHERE ${baseClauses.join(' AND ')}` : '';

  const listParams = [...baseParams];
  const listClauses = [...baseClauses];
  if (status && status !== 'all') {
    listParams.push(status);
    listClauses.push(`o.order_status = $${listParams.length}`);
  }
  const listWhere = listClauses.length > 0 ? `WHERE ${listClauses.join(' AND ')}` : '';

  const [byStatusRes, byDateRes, outstandingRes, countRes, ordersRes] = await Promise.all([
    query(
      `SELECT o.order_status,
              COUNT(*)::int AS order_count,
              COALESCE(SUM(o.total_amount), 0)::numeric AS total_amount
       FROM orders o
       ${baseWhere}
       GROUP BY o.order_status
       ORDER BY o.order_status ASC`,
      baseParams
    ),
    query(
      `SELECT DATE(o.created_at) AS order_date,
              COUNT(*)::int AS order_count,
              COALESCE(SUM(o.total_amount) FILTER (WHERE o.order_status <> 'cancelled'), 0)::numeric AS revenue
       FROM orders o
       ${baseWhere}
       GROUP BY DATE(o.created_at)
       ORDER BY order_date DESC
       LIMIT 30`,
      baseParams
    ),
    query(
      `SELECT COALESCE(SUM(
                GREATEST(0, o.total_amount - COALESCE(pay.paid_sum, 0))
              ), 0)::numeric AS outstanding_amount
       FROM orders o
       LEFT JOIN (
         SELECT order_id, SUM(amount) AS paid_sum
         FROM payments
         WHERE status = 'successful'
         GROUP BY order_id
       ) pay ON pay.order_id = o.id
       ${baseWhere ? `${baseWhere} AND` : 'WHERE'} o.order_status <> 'cancelled'
         AND o.payment_status IN ('pending', 'unpaid', 'partial')`,
      baseParams
    ),
    query(`SELECT COUNT(*)::int AS total FROM orders o ${listWhere}`, listParams),
    query(
      `SELECT o.id, o.order_number, o.order_type, o.order_status, o.payment_status,
              o.total_amount, o.created_at, u.full_name AS customer_name
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ${listWhere}
       ORDER BY o.created_at DESC
       LIMIT $${listParams.length + 1} OFFSET $${listParams.length + 2}`,
      [...listParams, limitNum, offset]
    ),
  ]);

  const statusMap = new Map(byStatusRes.rows.map((r) => [r.order_status, r.order_count]));

  return {
    byStatus: byStatusRes.rows.map((r) => ({
      orderStatus: r.order_status,
      orderCount: r.order_count,
      totalAmount: Number(r.total_amount),
    })),
    byDate: byDateRes.rows.map((r) => ({
      orderDate: r.order_date,
      orderCount: r.order_count,
      revenue: Number(r.revenue),
    })),
    deliveredCount: statusMap.get('delivered') || 0,
    cancelledCount: statusMap.get('cancelled') || 0,
    outstandingPayments: Number(outstandingRes.rows[0].outstanding_amount),
    orders: ordersRes.rows.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      orderType: o.order_type,
      orderStatus: o.order_status,
      paymentStatus: o.payment_status,
      totalAmount: Number(o.total_amount),
      customerName: o.customer_name,
      createdAt: o.created_at,
    })),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: countRes.rows[0].total,
      totalPages: Math.max(1, Math.ceil(countRes.rows[0].total / limitNum)),
    },
  };
};

// Admin Management: Staff, Roles, Audit Logs, Settings
export const listStaffAccounts = async () => {
  const res = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE r.name IN ('admin', 'staff')
     ORDER BY r.name ASC, u.created_at DESC`
  );
  return res.rows.map((u) => ({
    id: u.id,
    fullName: u.full_name,
    email: u.email,
    phone: u.phone,
    isActive: u.is_active,
    role: u.role,
    createdAt: u.created_at,
  }));
};

export const createStaffAccount = async ({ fullName, email, phone, password, role }, actor) => {
  const normalizedEmail = email.trim().toLowerCase();
  const dup = await query('SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1', [normalizedEmail]);
  if (dup.rowCount > 0) {
    throw new AppError('An account with this email already exists', 409);
  }

  const roleRes = await query('SELECT id FROM roles WHERE name = $1 LIMIT 1', [role]);
  if (roleRes.rowCount === 0) throw new AppError('Role not found', 404);

  const passwordHash = await bcrypt.hash(password, 12);
  const created = await withTransaction(async (client) => {
    const res = await client.query(
      `INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, full_name, email, phone, is_active, created_at`,
      [roleRes.rows[0].id, fullName, normalizedEmail, phone || null, passwordHash]
    );
    return { ...res.rows[0], role };
  });

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'staff_created',
    entityType: 'user',
    entityId: created.id,
    details: { email: normalizedEmail, role },
  });

  return created;
};

export const updateStaffAccount = async (id, { role, isActive }, actor) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) throw new AppError('Invalid staff ID', 400);

  if (numericId === actor.id && isActive === false) {
    throw new AppError('You cannot deactivate your own admin account', 400);
  }

  let roleId = null;
  if (role) {
    const roleRes = await query('SELECT id FROM roles WHERE name = $1 LIMIT 1', [role]);
    if (roleRes.rowCount === 0) throw new AppError('Role not found', 404);
    roleId = roleRes.rows[0].id;
  }

  const res = await query(
    `UPDATE users
     SET role_id = COALESCE($1, role_id),
         is_active = COALESCE($2, is_active),
         updated_at = NOW()
     WHERE id = $3
     RETURNING id, full_name, email, is_active`,
    [roleId, isActive !== undefined ? isActive : null, numericId]
  );
  if (res.rowCount === 0) throw new AppError('Staff account not found', 404);

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'staff_updated',
    entityType: 'user',
    entityId: numericId,
    details: { role, isActive },
  });

  return res.rows[0];
};

export const listRolesAndPermissions = async () => {
  const res = await query('SELECT id, name, description FROM roles ORDER BY id ASC');
  const permissionsByRole = {
    admin: ['full_access', 'business_approval', 'credit_management', 'staff_management', 'settings', 'refunds'],
    staff: ['catalog_manage', 'inventory_manage', 'orders_manage', 'deliveries_manage', 'reports_view'],
    business: ['b2b_portal', 'wholesale_pricing', 'quotations', 'bulk_orders', 'b2c_shopping'],
    customer: ['b2c_shopping', 'wishlist', 'order_tracking', 'warranty_registration'],
  };
  return res.rows.map((r) => ({
    ...r,
    permissions: permissionsByRole[r.name] || [],
  }));
};

export const listAuditLogs = async ({ entityType, page = 1, limit = 25 } = {}) => {
  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 25));
  const offset = (pageNum - 1) * limitNum;

  const params = [];
  let whereSql = '';
  if (entityType && entityType !== 'all') {
    params.push(entityType);
    whereSql = 'WHERE al.entity_type = $1';
  }

  const countRes = await query(`SELECT COUNT(*)::int AS total FROM audit_logs al ${whereSql}`, params);

  const logsRes = await query(
    `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.actor_id
     ${whereSql}
     ORDER BY al.created_at DESC, al.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limitNum, offset]
  );

  return {
    logs: logsRes.rows,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: countRes.rows[0].total,
      totalPages: Math.max(1, Math.ceil(countRes.rows[0].total / limitNum)),
    },
  };
};

export const getAdminSettings = async () => {
  const res = await query('SELECT key, value, description, updated_at FROM admin_settings ORDER BY key ASC');
  return res.rows;
};

export const updateAdminSettings = async (settingsMap, actor) => {
  await withTransaction(async (client) => {
    for (const [key, value] of Object.entries(settingsMap)) {
      await client.query(
        `INSERT INTO admin_settings (key, value, updated_by, updated_at)
         VALUES ($1, $2::jsonb, $3, NOW())
         ON CONFLICT (key) DO UPDATE
         SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
        [key, JSON.stringify(value), actor.id]
      );
    }
  });

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'settings_updated',
    entityType: 'admin_settings',
    details: settingsMap,
  });

  return getAdminSettings();
};
