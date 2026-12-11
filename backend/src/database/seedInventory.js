import { applyStockMovementInTx } from '../modules/inventory/inventory.service.js';
import { closePool, withTransaction } from './pool.js';

const seedInventory = async () => {
  await withTransaction(async (client) => {
    // 1. Create or fetch default Kathmandu Central Warehouse
    const whRes = await client.query(
      `INSERT INTO warehouses (name, code, address, city, phone, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (code) DO UPDATE SET is_active = TRUE
       RETURNING id, name, code`,
      [
        'Kathmandu Central Warehouse',
        'KTM-MAIN',
        'Balaju Industrial Estate, Ring Road',
        'Kathmandu',
        '01-4350000',
      ]
    );
    const warehouse = whRes.rows[0];

    // 2. Fetch all active variants
    const variantsRes = await client.query(
      'SELECT id, sku, variant_name FROM product_variants WHERE is_active = TRUE ORDER BY id ASC'
    );

    let seededCount = 0;
    for (const variant of variantsRes.rows) {
      const existingInv = await client.query(
        'SELECT id FROM inventory WHERE variant_id = $1 AND warehouse_id = $2 LIMIT 1',
        [variant.id, warehouse.id]
      );

      if (existingInv.rowCount === 0) {
        await applyStockMovementInTx(client, {
          variantId: variant.id,
          warehouseId: warehouse.id,
          movementType: 'purchase',
          quantity: 15,
          reason: 'Initial catalog stock seed',
          referenceType: 'initial_seed',
          referenceId: `SEED-${variant.sku}`,
        });
        seededCount += 1;
      }
    }

    console.log(
      `[Seed Inventory] Warehouse "${warehouse.name}" (${warehouse.code}) ready. Seeded stock for ${seededCount} variant(s).`
    );
  });
};

seedInventory()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed Inventory Failed]', err.message);
    await closePool();
    process.exit(1);
  });
