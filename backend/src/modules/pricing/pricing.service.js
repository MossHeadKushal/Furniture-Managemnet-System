import { query } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatRule = (row) => ({
  id: row.id,
  variantId: row.variant_id,
  ruleType: row.rule_type,
  businessProfileId: row.business_profile_id,
  businessName: row.business_name || null,
  minQty: row.min_qty,
  maxQty: row.max_qty,
  unitPrice: Number(row.unit_price),
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  isActive: row.is_active,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const getPricingForVariant = async (variantId, { user = null, qty = 1 } = {}) => {
  const numericVariantId = Number.parseInt(variantId, 10);
  if (Number.isNaN(numericVariantId)) {
    throw new AppError('Invalid variant ID', 400);
  }

  const requestedQty = Math.max(1, Number.parseInt(qty, 10) || 1);

  const variantRes = await query(
    'SELECT id, sku, variant_name, retail_price FROM product_variants WHERE id = $1 LIMIT 1',
    [numericVariantId]
  );
  if (variantRes.rowCount === 0) {
    throw new AppError('Product variant not found', 404);
  }

  const variant = variantRes.rows[0];
  const retailPrice = Number(variant.retail_price);

  const isAdminOrStaff = user && (user.role === 'admin' || user.role === 'staff');

  let approvedBusinessId = null;
  if (user) {
    const bpRes = await query(
      "SELECT id FROM business_profiles WHERE user_id = $1 AND approval_status = 'approved' LIMIT 1",
      [user.id]
    );
    if (bpRes.rowCount > 0) {
      approvedBusinessId = bpRes.rows[0].id;
    }
  }

  if (isAdminOrStaff) {
    const allRulesRes = await query(
      `SELECT pr.*, bp.business_name
       FROM pricing_rules pr
       LEFT JOIN business_profiles bp ON bp.id = pr.business_profile_id
       WHERE pr.variant_id = $1
       ORDER BY pr.rule_type ASC, pr.min_qty ASC, pr.unit_price ASC`,
      [numericVariantId]
    );
    const rules = allRulesRes.rows.map(formatRule);
    return {
      variantId: numericVariantId,
      sku: variant.sku,
      variantName: variant.variant_name,
      retailPrice,
      effectivePrice: retailPrice,
      priceSource: 'retail',
      isApprovedBusiness: false,
      minimumOrderQty: 1,
      wholesaleTiers: rules.filter((r) => r.ruleType === 'wholesale_tier'),
      businessSpecificRules: rules.filter((r) => r.ruleType === 'business_specific'),
    };
  }

  if (!approvedBusinessId) {
    return {
      variantId: numericVariantId,
      sku: variant.sku,
      variantName: variant.variant_name,
      retailPrice,
      effectivePrice: retailPrice,
      priceSource: 'retail',
      isApprovedBusiness: false,
      minimumOrderQty: 1,
      wholesaleTiers: [],
      businessSpecificRules: [],
    };
  }

  // Approved business: fetch currently active wholesale tiers & business-specific rules
  const rulesRes = await query(
    `SELECT pr.*, bp.business_name
     FROM pricing_rules pr
     LEFT JOIN business_profiles bp ON bp.id = pr.business_profile_id
     WHERE pr.variant_id = $1
       AND pr.is_active = TRUE
       AND (pr.starts_at IS NULL OR pr.starts_at <= NOW())
       AND (pr.ends_at IS NULL OR pr.ends_at >= NOW())
       AND (
         pr.rule_type = 'wholesale_tier'
         OR (pr.rule_type = 'business_specific' AND pr.business_profile_id = $2)
       )
     ORDER BY pr.min_qty ASC, pr.unit_price ASC`,
    [numericVariantId, approvedBusinessId]
  );

  const rules = rulesRes.rows.map(formatRule);
  const wholesaleTiers = rules.filter((r) => r.ruleType === 'wholesale_tier');
  const businessSpecificRules = rules.filter((r) => r.ruleType === 'business_specific');

  const matchesQty = (rule) =>
    requestedQty >= rule.minQty && (rule.maxQty === null || requestedQty <= rule.maxQty);

  const matchedBizRule = businessSpecificRules.find(matchesQty);
  const matchedWholesaleTier = [...wholesaleTiers]
    .sort((a, b) => b.minQty - a.minQty)
    .find(matchesQty);

  let effectivePrice = retailPrice;
  let priceSource = 'retail';

  if (matchedBizRule) {
    effectivePrice = matchedBizRule.unitPrice;
    priceSource = 'business_specific';
  } else if (matchedWholesaleTier) {
    effectivePrice = matchedWholesaleTier.unitPrice;
    priceSource = 'wholesale_tier';
  }

  const allApplicableMinQtys = [...businessSpecificRules, ...wholesaleTiers].map((r) => r.minQty);
  const minimumOrderQty =
    allApplicableMinQtys.length > 0 ? Math.min(...allApplicableMinQtys) : 1;

  return {
    variantId: numericVariantId,
    sku: variant.sku,
    variantName: variant.variant_name,
    retailPrice,
    effectivePrice,
    priceSource,
    isApprovedBusiness: true,
    minimumOrderQty,
    wholesaleTiers,
    businessSpecificRules,
  };
};

export const createPricingRule = async (payload) => {
  const variantCheck = await query('SELECT id FROM product_variants WHERE id = $1 LIMIT 1', [
    payload.variantId,
  ]);
  if (variantCheck.rowCount === 0) {
    throw new AppError('Product variant not found', 404);
  }

  if (payload.ruleType === 'business_specific') {
    const bpCheck = await query(
      "SELECT id, approval_status FROM business_profiles WHERE id = $1 LIMIT 1",
      [payload.businessProfileId]
    );
    if (bpCheck.rowCount === 0) {
      throw new AppError('Business profile not found', 404);
    }
    if (bpCheck.rows[0].approval_status !== 'approved') {
      throw new AppError('Business-specific pricing can only be set for approved businesses', 400);
    }
  }

  const res = await query(
    `INSERT INTO pricing_rules (
       variant_id, rule_type, business_profile_id, min_qty, max_qty,
       unit_price, starts_at, ends_at, is_active
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      payload.variantId,
      payload.ruleType,
      payload.ruleType === 'business_specific' ? payload.businessProfileId : null,
      payload.minQty,
      payload.maxQty ?? null,
      payload.unitPrice,
      payload.startsAt || null,
      payload.endsAt || null,
      payload.isActive ?? true,
    ]
  );

  return formatRule(res.rows[0]);
};

export const updatePricingRule = async (id, payload) => {
  const numericId = Number.parseInt(id, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid pricing rule ID', 400);
  }

  const existingRes = await query('SELECT * FROM pricing_rules WHERE id = $1 LIMIT 1', [numericId]);
  if (existingRes.rowCount === 0) {
    throw new AppError('Pricing rule not found', 404);
  }
  const existing = existingRes.rows[0];

  const nextMinQty = payload.minQty ?? existing.min_qty;
  const nextMaxQty = payload.maxQty !== undefined ? payload.maxQty : existing.max_qty;
  if (nextMaxQty !== null && nextMaxQty < nextMinQty) {
    throw new AppError('maxQty must be greater than or equal to minQty', 400);
  }

  const res = await query(
    `UPDATE pricing_rules
     SET min_qty = $1,
         max_qty = $2,
         unit_price = $3,
         starts_at = $4,
         ends_at = $5,
         is_active = $6,
         updated_at = NOW()
     WHERE id = $7
     RETURNING *`,
    [
      nextMinQty,
      nextMaxQty,
      payload.unitPrice ?? existing.unit_price,
      payload.startsAt !== undefined ? payload.startsAt || null : existing.starts_at,
      payload.endsAt !== undefined ? payload.endsAt || null : existing.ends_at,
      payload.isActive !== undefined ? payload.isActive : existing.is_active,
      numericId,
    ]
  );

  return formatRule(res.rows[0]);
};
