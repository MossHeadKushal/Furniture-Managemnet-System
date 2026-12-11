import { closePool, query, withTransaction } from './pool.js';

const categoriesData = [
  { name: 'Sofa', slug: 'sofa', description: 'Solid wood and upholstered sofas', displayOrder: 1 },
  { name: 'Bed', slug: 'bed', description: 'Platform and storage beds in solid timber', displayOrder: 2 },
  { name: 'Dining Table', slug: 'dining-table', description: 'Handcrafted dining tables', displayOrder: 3 },
  { name: 'Chair', slug: 'chair', description: 'Lounge and dining chairs', displayOrder: 4 },
  { name: 'Wardrobe', slug: 'wardrobe', description: 'Custom and modular wardrobes', displayOrder: 5 },
  { name: 'Office Furniture', slug: 'office-furniture', description: 'Desks and ergonomic seating', displayOrder: 6 },
  { name: 'TV Unit', slug: 'tv-unit', description: 'Low-profile media consoles', displayOrder: 7 },
  { name: 'Cabinet', slug: 'cabinet', description: 'Fluted credenzas and storage cabinets', displayOrder: 8 },
  { name: 'Outdoor Furniture', slug: 'outdoor-furniture', description: 'Weather-treated teak and patio seating', displayOrder: 9 },
  { name: 'Custom Furniture', slug: 'custom-furniture', description: 'Made-to-measure workshop pieces', displayOrder: 10 },
];

const productsData = [
  {
    categorySlug: 'dining-table',
    name: 'Soren Dining Table',
    slug: 'soren-dining-table',
    description:
      'Crafted from sustainably harvested solid American black walnut with a gently chamfered 32mm tabletop and tapered mortise-and-tenon legs.',
    brand: 'Swastik Interior',
    material: 'Solid American Walnut',
    productType: 'standard',
    variants: [
      {
        sku: 'SI-DIN-402-WAL',
        variantName: '8-Seater, Dark American Walnut',
        size: '220 x 95 x 76 cm',
        color: 'Dark Walnut',
        material: 'Solid American Walnut',
        retailPrice: 145000,
        costPrice: 98000,
        weightKg: 68,
      },
      {
        sku: 'SI-DIN-402-OAK',
        variantName: '6-Seater, Natural White Oak',
        size: '180 x 90 x 76 cm',
        color: 'Natural Oak',
        material: 'European White Oak',
        retailPrice: 122000,
        costPrice: 82000,
        weightKg: 54,
      },
    ],
  },
  {
    categorySlug: 'sofa',
    name: 'Klara Linen Sofa',
    slug: 'klara-linen-sofa',
    description:
      'Deep-seated solid timber frame sofa upholstered in breathable Belgian linen with kiln-dried hardwood joinery.',
    brand: 'Swastik Interior',
    material: 'White Oak & Belgian Linen',
    productType: 'standard',
    variants: [
      {
        sku: 'SI-SOF-108-3OAK',
        variantName: 'Three-seater, Natural Oak',
        size: '230 x 94 x 78 cm',
        color: 'Warm Beige',
        material: 'White Oak',
        retailPrice: 118000,
        costPrice: 78000,
        weightKg: 58,
      },
      {
        sku: 'SI-SOF-108-2OAK',
        variantName: 'Two-seater, Natural Oak',
        size: '175 x 94 x 78 cm',
        color: 'Warm Beige',
        material: 'White Oak',
        retailPrice: 89000,
        costPrice: 60000,
        weightKg: 44,
      },
      {
        sku: 'SI-SOF-108-3WAL',
        variantName: 'Three-seater, Walnut',
        size: '230 x 94 x 78 cm',
        color: 'Dark Walnut',
        material: 'American Walnut',
        retailPrice: 129000,
        costPrice: 86000,
        weightKg: 60,
      },
    ],
  },
  {
    categorySlug: 'chair',
    name: 'Aalto Oak Lounge Chair',
    slug: 'aalto-oak-lounge-chair',
    description:
      'Sculpted lounge armchair in kiln-dried European white oak with hand-fitted cushions.',
    brand: 'Swastik Interior',
    material: 'European White Oak',
    productType: 'standard',
    variants: [
      {
        sku: 'SI-CHR-118-OAK',
        variantName: 'Standard, Natural Oak',
        size: '74 x 78 x 76 cm',
        color: 'Natural Oak',
        material: 'European White Oak',
        retailPrice: 48500,
        costPrice: 31000,
        weightKg: 18,
      },
    ],
  },
  {
    categorySlug: 'bed',
    name: 'Bergen Walnut Platform Bed',
    slug: 'bergen-walnut-platform-bed',
    description:
      'Low-profile solid walnut platform bed with integrated floating headboard and slatted support.',
    brand: 'Swastik Interior',
    material: 'Solid American Walnut',
    productType: 'made_to_order',
    variants: [
      {
        sku: 'SI-BED-210-Q',
        variantName: 'Queen Size, Dark Walnut',
        size: '215 x 170 x 92 cm',
        color: 'Dark Walnut',
        material: 'Solid American Walnut',
        retailPrice: 165000,
        costPrice: 112000,
        weightKg: 82,
      },
      {
        sku: 'SI-BED-210-K',
        variantName: 'King Size, Dark Walnut',
        size: '215 x 195 x 92 cm',
        color: 'Dark Walnut',
        material: 'Solid American Walnut',
        retailPrice: 188000,
        costPrice: 128000,
        weightKg: 94,
      },
    ],
  },
];

const seedCatalog = async () => {
  await withTransaction(async (client) => {
    const catIdBySlug = new Map();

    for (const cat of categoriesData) {
      const res = await client.query(
        `INSERT INTO categories (name, slug, description, is_active, display_order)
         VALUES ($1, $2, $3, TRUE, $4)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id, slug`,
        [cat.name, cat.slug, cat.description, cat.displayOrder]
      );
      catIdBySlug.set(res.rows[0].slug, res.rows[0].id);
    }

    for (const prod of productsData) {
      const categoryId = catIdBySlug.get(prod.categorySlug);
      const prodRes = await client.query(
        `INSERT INTO products (category_id, name, slug, description, brand, material, product_type, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [
          categoryId,
          prod.name,
          prod.slug,
          prod.description,
          prod.brand,
          prod.material,
          prod.productType,
        ]
      );
      const productId = prodRes.rows[0].id;

      for (const v of prod.variants) {
        await client.query(
          `INSERT INTO product_variants (
             product_id, sku, variant_name, size, color, material, retail_price, cost_price, weight_kg, is_active
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
           ON CONFLICT (sku) DO NOTHING`,
          [
            productId,
            v.sku,
            v.variantName,
            v.size,
            v.color,
            v.material,
            v.retailPrice,
            v.costPrice,
            v.weightKg,
          ]
        );
      }
    }
  });

  console.log('[Seed Catalog] Seeded categories and sample NPR furniture products.');
};

seedCatalog()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed Catalog Failed]', err.message);
    await closePool();
    process.exit(1);
  });
