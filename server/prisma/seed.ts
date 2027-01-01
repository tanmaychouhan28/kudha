import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Resetting & seeding KUDHA with 1 demo customer (Tanmay) and 1 subscribed shop...');

  await prisma.auditLog.deleteMany();
  await prisma.review.deleteMany();
  await prisma.message.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.scrapRequest.deleteMany();
  await prisma.dealerPrice.deleteMany();
  await prisma.scrapCategory.deleteMany();
  await prisma.savedAddress.deleteMany();
  await prisma.dealer.deleteMany();
  await prisma.user.deleteMany();

  const pwHash = await bcrypt.hash('123456', 10);

  // 1. Exact 10 Household Scrap Categories (each with its own pricing unit)
  const categoriesData = [
    {
      code: 'NEWSPAPER',
      name: 'Newspaper / Raddi',
      description: 'Daily newspapers, plain paper bundles, old exam papers',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 14,
      sortOrder: 1,
    },
    {
      code: 'OLD_BOOKS',
      name: 'Old Books',
      description: 'School textbooks, notebooks, novels, paperbacks',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 12,
      sortOrder: 2,
    },
    {
      code: 'MAGAZINES',
      name: 'Magazines',
      description: 'Glossy magazines, brochures, catalogs',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 10,
      sortOrder: 3,
    },
    {
      code: 'CARDBOARD',
      name: 'Cardboard',
      description: 'Delivery cartons, shoe boxes, flattened shipping boxes',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 8,
      sortOrder: 4,
    },
    {
      code: 'PLASTIC_BOTTLES',
      name: 'Plastic Bottles',
      description: 'Water bottles, cold drink PET bottles (rinsed)',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 15,
      sortOrder: 5,
    },
    {
      code: 'PLASTIC_DABBA',
      name: 'Plastic Dabba / Containers',
      description: 'Food containers, small buckets, storage tubs',
      unitType: 'piece',
      unitLabel: 'per piece',
      sampleRate: 3,
      sortOrder: 6,
    },
    {
      code: 'IRON_SCRAP',
      name: 'Iron Scrap',
      description: 'Old iron grilles, rods, metal buckets, broken frames',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 28,
      sortOrder: 7,
    },
    {
      code: 'ALUMINIUM',
      name: 'Aluminium',
      description: 'Old aluminium utensils, cans, window frames',
      unitType: 'kg',
      unitLabel: 'per kg',
      sampleRate: 110,
      sortOrder: 8,
    },
    {
      code: 'OLD_ELECTRONICS',
      name: 'Old Electronics',
      description: 'Mixers, old phones, fans, radios, chargers, small appliances',
      unitType: 'piece',
      unitLabel: 'per piece',
      sampleRate: 150,
      sortOrder: 9,
    },
    {
      code: 'OTHER_HOUSEHOLD',
      name: 'Other Household Scrap',
      description: 'Mixed items, old glass bottles, brassware, misc home scrap',
      unitType: 'custom',
      unitLabel: 'Custom quotation',
      sampleRate: null,
      sortOrder: 10,
    },
  ];

  const categories: Record<string, any> = {};
  for (const cat of categoriesData) {
    categories[cat.code] = await prisma.scrapCategory.create({ data: cat });
  }

  // 2. Single Demo Customer: Tanmay
  const tanmay = await prisma.user.create({
    data: {
      userCode: 'CUST-1001',
      role: 'CUSTOMER',
      fullName: 'Tanmay',
      phone: '9820011223',
      email: 'tanmay@example.com',
      passwordHash: pwHash,
      area: 'Mira Road East',
      pincode: '401107',
      address: 'Shanti Park, Mira Road East, Thane 401107',
    },
  });

  await prisma.savedAddress.create({
    data: {
      userId: tanmay.id,
      label: 'Home',
      fullAddress: 'Shanti Park, Mira Road East, Thane 401107',
      area: 'Mira Road East',
      pincode: '401107',
      latitude: 19.2813,
      longitude: 72.8685,
      isDefault: true,
    },
  });

  // 3. Single Demo Shop WITH Active Yearly Subscription (₹11,111/yr)
  const dealerUser = await prisma.user.create({
    data: {
      userCode: 'DLR-2001',
      role: 'DEALER',
      fullName: 'Ramesh Sharma',
      phone: '9820111001',
      email: 'ramesh.raddi@example.com',
      passwordHash: pwHash,
      area: 'Mira Road East',
      pincode: '401107',
      address: 'Shop 4, Shanti Park Main Road, Mira Road East',
    },
  });

  const dealer = await prisma.dealer.create({
    data: {
      userId: dealerUser.id,
      businessName: 'Ramesh Raddi Center',
      ownerName: 'Ramesh Sharma',
      phone: '9820111001',
      email: 'ramesh.raddi@example.com',
      shopAddress: 'Shop 4, Shanti Park Main Road, Mira Road East',
      area: 'Mira Road East',
      pincode: '401107',
      latitude: 19.2825,
      longitude: 72.8669,
      serviceRadiusKm: 10.0,
      workingHours: '8:30 AM – 7:30 PM',
      identityDocRef: 'DEMO-ID-DLR-2001',
      businessDocRef: 'DEMO-SHOP-DLR-2001',
      isVerified: true,
      isDemo: true,
      isAvailable: true,
      subscriptionPlan: 'YEARLY',
      subscriptionStatus: 'ACTIVE',
      subscriptionFee: 11111,
      subscriptionStartedAt: new Date(),
      subscriptionExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      subscriptionRef: 'DEMO-SUB-YEARLY-001',
    },
  });

  const prices: Record<string, number | null> = {
    NEWSPAPER: 14,
    OLD_BOOKS: 12,
    MAGAZINES: 10,
    CARDBOARD: 8,
    PLASTIC_BOTTLES: 15,
    PLASTIC_DABBA: 3,
    IRON_SCRAP: 28,
    ALUMINIUM: 110,
    OLD_ELECTRONICS: 150,
    OTHER_HOUSEHOLD: null,
  };

  for (const [code, price] of Object.entries(prices)) {
    const cat = categories[code];
    if (!cat) continue;
    await prisma.dealerPrice.create({
      data: {
        dealerId: dealer.id,
        scrapCategoryId: cat.id,
        pricePerUnit: price,
        isAccepted: true,
      },
    });
  }

  console.log('Clean seed completed.');
  console.log('Customer (Tanmay): 9820011223 / PIN: 123456');
  console.log('Subscribed Shop:   9820111001 (Ramesh Raddi Center) / Password: 123456 (YEARLY ACTIVE ₹11,111)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
