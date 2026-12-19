import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma";

const prisma = new PrismaClient();

const PRODUCTS = [
  // Meglévő / korábbi seed tételek
  {
    slug: "bzs-archive-tee-black",
    name: "BZS Archive Tee — Black",
    priceCents: 1490000,
    stock: 25,
    active: true,
  },
  {
    slug: "bzs-archive-tee-washed-grey",
    name: "BZS Archive Tee — Washed Grey",
    priceCents: 1490000,
    stock: 18,
    active: true,
  },
  {
    slug: "bzs-industrial-hoodie-black",
    name: "BZS Industrial Hoodie — Black",
    priceCents: 2990000,
    stock: 12,
    active: true,
  },
  {
    slug: "bzs-heavy-zip-hoodie-charcoal",
    name: "BZS Heavy Zip Hoodie — Charcoal",
    priceCents: 3290000,
    stock: 10,
    active: true,
  },

  // Kosár / katalógus által használt slugok (a 404-es hiba javításához)
  {
    slug: "bzs-polo-navy",
    name: "BZS Archívum Póló — Sötétkék",
    priceCents: 1299000,
    stock: 20,
    active: true,
  },
  {
    slug: "bzs-polo-black",
    name: "BZS Archívum Póló — Fekete",
    priceCents: 1299000,
    stock: 21,
    active: true,
  },
  {
    slug: "bzs-hoodie-black",
    name: "BZS Felhúzós Hoodie — Fekete",
    priceCents: 2990000,
    stock: 15,
    active: true,
  },
  {
    slug: "bzs-zip-hoodie-black",
    name: "BZS Cipzáras Hoodie — Fekete",
    priceCents: 3290000,
    stock: 12,
    active: true,
  },
  {
    slug: "bzs-sweatpants-black",
    name: "BZS Melegítőnadrág — Fekete",
    priceCents: 2490000,
    stock: 14,
    active: true,
  },
  {
    slug: "bzs-cap-black",
    name: "BZS Baseball Sapka — Fekete",
    priceCents: 999000,
    stock: 20,
    active: true,
  },
  {
    slug: "bzs-sunglasses-black",
    name: "BZS Napszemüveg — Fekete",
    priceCents: 1199000,
    stock: 16,
    active: true,
  },
];

async function main() {
  for (const product of PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        priceCents: product.priceCents,
        stock: product.stock,
        active: product.active,
      },
      create: product,
    });
  }

  console.log(`Seed kész: ${PRODUCTS.length} termék feltöltve / frissítve.`);
}

main()
  .catch((error) => {
    console.error("Seed hiba:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
