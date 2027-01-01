import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { getAuth } from '../src/config/auth';
import { CategoryModel } from '../src/models/Category';
import { ServiceAreaModel } from '../src/models/ServiceArea';
import { UserModel } from '../src/models/User';

const CATEGORIES = [
  {
    name: 'Paper & Cardboard',
    slug: 'paper-cardboard',
    description: 'Clean dry paper, newspapers, office sheets, cartons and corrugated boxes.',
    image: '/images/category-paper.svg',
    pricePerKg: 18,
    active: true,
    acceptedItems: ['Newspapers', 'Office paper', 'Cardboard boxes', 'Magazines'],
  },
  {
    name: 'Plastics',
    slug: 'plastics',
    description: 'Rinsed PET bottles, HDPE containers and rigid plastic packaging.',
    image: '/images/category-plastic.svg',
    pricePerKg: 35,
    active: true,
    acceptedItems: ['PET bottles', 'HDPE jugs', 'Plastic containers', 'Bottle caps'],
  },
  {
    name: 'Glass',
    slug: 'glass',
    description: 'Clear, green and brown glass bottles and jars, emptied and rinsed.',
    image: '/images/category-glass.svg',
    pricePerKg: 12,
    active: true,
    acceptedItems: ['Glass bottles', 'Food jars', 'Beverage bottles'],
  },
  {
    name: 'Metals',
    slug: 'metals',
    description: 'Clean ferrous and non-ferrous scrap including cans and aluminium foil.',
    image: '/images/category-metal.svg',
    pricePerKg: 65,
    active: true,
    acceptedItems: ['Aluminium cans', 'Steel tins', 'Copper wire', 'Scrap metal'],
  },
  {
    name: 'Organic Waste',
    slug: 'organic-waste',
    description: 'Separated kitchen scraps, garden trimmings and compostable matter.',
    image: '/images/category-organic.svg',
    pricePerKg: 8,
    active: true,
    acceptedItems: ['Fruit peels', 'Vegetable scraps', 'Leaves', 'Coffee grounds'],
  },
  {
    name: 'E-Waste',
    slug: 'e-waste',
    description: 'Small electronics, chargers, cables and reusable device components.',
    image: '/images/category-ewaste.svg',
    pricePerKg: 120,
    active: true,
    acceptedItems: ['Mobile phones', 'Chargers', 'Cables', 'Small appliances'],
  },
];

const AREAS = [
  {
    name: 'Dhanmondi',
    city: 'Dhaka',
    description: 'Residential and commercial pickup coverage across Dhanmondi and adjacent lanes.',
    postalCodes: ['1205', '1209', '1207'],
    active: true,
  },
  {
    name: 'Gulshan',
    city: 'Dhaka',
    description: 'Daily collection for Gulshan avenues, offices and apartment complexes.',
    postalCodes: ['1212', '1213'],
    active: true,
  },
  {
    name: 'Banani',
    city: 'Dhaka',
    description: 'Doorstep recycling for Banani residential blocks and business districts.',
    postalCodes: ['1213', '1217'],
    active: true,
  },
  {
    name: 'Uttara',
    city: 'Dhaka',
    description: 'Scheduled collection across Uttara sectors and surrounding neighborhoods.',
    postalCodes: ['1230', '1235', '1236'],
    active: true,
  },
  {
    name: 'Mirpur',
    city: 'Dhaka',
    description: 'Coverage for Mirpur residential areas and nearby markets.',
    postalCodes: ['1216', '1219'],
    active: true,
  },
  {
    name: 'Chattogram City',
    city: 'Chattogram',
    description: 'Central Chattogram pickup zones including Agrabad and Nasirabad.',
    postalCodes: ['4000', '4100'],
    active: true,
  },
  {
    name: 'Sylhet Sadar',
    city: 'Sylhet',
    description: 'Downtown Sylhet coverage for households and small businesses.',
    postalCodes: ['3100', '3103'],
    active: true,
  },
];

async function seed() {
  await connectDatabase();
  console.log('Connected to MongoDB');

  for (const category of CATEGORIES) {
    await CategoryModel.updateOne(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true }
    );
  }
  console.log(`Seeded ${CATEGORIES.length} categories (idempotent)`);

  for (const area of AREAS) {
    await ServiceAreaModel.updateOne(
      { name: area.name, city: area.city },
      { $setOnInsert: area },
      { upsert: true }
    );
  }
  console.log(`Seeded ${AREAS.length} service areas (idempotent)`);

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME || 'Platform Administrator';

  if (adminEmail && adminPassword) {
    const exists = await UserModel.findOne({ email: adminEmail }).lean();
    if (exists) {
      console.log(`Admin ${adminEmail} already exists; skipping creation`);
    } else {
      const auth = await getAuth();
      const signUp = await auth.api.signUpEmail({
        body: { name: adminName, email: adminEmail, password: adminPassword },
      });
      if (!signUp?.user?.id) throw new Error('Better Auth failed to create the admin user');
      await UserModel.findByIdAndUpdate(String(signUp.user.id), {
        $set: { role: 'admin', isActive: true },
      });
      console.log(`Created admin account: ${adminEmail}`);
    }
  } else {
    console.log('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create the first admin account.');
    console.log('Operators can then be created from /admin/operators.');
  }

  await disconnectDatabase();
  console.log('Seed complete');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
