// Development seed. SAFE BY DESIGN: refuses to run in production, never drops anything,
// and only inserts into collections that are currently empty.
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Service, Expense } from '../models/Salon.js';
import crypto from 'node:crypto';

if (env.NODE_ENV === 'production') {
  console.error('Refusing to seed a production database.');
  process.exit(1);
}

const pw = (name) => process.env[name] || crypto.randomBytes(6).toString('hex') + 'A1';
const creds = {};

const products = [
  ['Keratin Repair Shampoo', 'Kelo', 'Hair', 39, 0, 14, '#1F3D2F', 'p1.png', true, 'Strengthening shampoo with keratin and amino acids for damaged hair.'],
  ['Leave-in Silk Serum', 'Aurum', 'Hair', 44, 0, 8, '#C2410C', 'p2.png', true, 'Lightweight leave-in serum that tames frizz and adds shine.'],
  ['Heat Protect Spray', 'Kelo', 'Hair', 29, 34, 11, '#2B4C7E', 'p3.png', false, 'Protects hair up to 230°C while styling.'],
  ['Colour-Lock Conditioner', 'Verde Lab', 'Hair', 36, 0, 6, '#6B2D5C', 'p4.png', false, 'Seals in colour and softens after every wash.'],
  ['Scalp Detox Mask', 'Halden', 'Hair', 52, 0, 3, '#3F3F46', 'p5.png', false, 'Clay mask that clears build-up and calms the scalp.'],
  ['Argan Repair Oil', 'Aurum', 'Hair', 49, 61, 9, '#8A5A12', 'p6.png', true, 'Cold-pressed argan oil for dry ends.'],
  ['Hydra Glow Serum', 'Noor', 'Skin', 68, 0, 12, '#0F766E', 'p7.png', true, 'Hyaluronic serum for all-day hydration.'],
  ['Gel Polish, Rose Clay', 'Solenne', 'Nails', 19, 0, 20, '#B4543A', 'p8.png', false, 'Long-wear gel polish in a muted rose.'],
  ['Studio Gift Box', 'Marigold', 'Gifts', 79, 95, 10, '#C2410C', 'n20.jpg', true, 'Serum, oil and shampoo in a ready-to-give box with dried orange and eucalyptus.'],
  ['Wide-Tooth Detangling Comb', 'Marigold', 'Tools', 14, 0, 40, '#8A5A12', 'n17.jpg', false, 'Hand-finished wooden comb that detangles wet hair without breakage.'],
  ['Scalp Massage Dropper Oil', 'Aurum', 'Hair', 32, 0, 15, '#8A5A12', 'l6.jpg', false, 'Light botanical oil in an amber dropper bottle for nightly scalp massage.'],
  ['Everyday Hydration Trio', 'Kelo', 'Body', 58, 72, 7, '#1F3D2F', 'n13.jpg', false, 'Cleanser, conditioner and balm set in matching refillable packaging.'],
  ['Pro Styling Set', 'Verde Lab', 'Tools', 64, 0, 4, '#3F3F46', 'l4.jpg', false, 'Salon-tested styling essentials for a polished finish at home.'],
  ['Glow Facial Oil', 'Noor', 'Skin', 46, 0, 0, '#0F766E', 'l3.jpg', false, 'Nourishing facial oil for a dewy finish. Back in stock soon.'],
];

const services = [
  ['Signature Cut & Blow-dry', 'Hair', 60, 65], ['Full Colour', 'Colour', 120, 140], ['Balayage', 'Colour', 180, 220],
  ['Keratin Smoothing', 'Hair', 150, 180], ['Hydra Facial', 'Skin', 60, 95], ['Gel Manicure', 'Nails', 45, 40], ['Aroma Massage', 'Spa', 60, 80],
];

await connectDB();
try {
  if ((await User.countDocuments()) === 0) {
    const people = [
      ['Admin Owner', 'admin@marigold.test', 'admin', 'Owner'],
      ['Mira Manager', 'manager@marigold.test', 'manager', 'Salon manager'],
      ['Sana Stylist', 'sana@marigold.test', 'stylist', 'Senior stylist'],
      ['Ravi Stylist', 'ravi@marigold.test', 'stylist', 'Colourist'],
      ['Cara Cashier', 'cashier@marigold.test', 'cashier', 'Front desk'],
      ['Demo Customer', 'customer@marigold.test', 'customer'],
    ];
    for (const [name, email, role, title] of people) {
      const password = pw(`SEED_${role.toUpperCase()}_PASSWORD`);
      creds[email] = password;
      await User.create({ name, email, role, title, passwordHash: await User.hashPassword(password) });
    }
    console.log('Seeded users. Credentials (shown once):', creds);
  } else console.log('Users exist; skipped.');

  if ((await Product.countDocuments()) === 0) {
    await Product.insertMany(
      products.map(([name, brand, category, price, cmp, stock, tone, img, featured, description]) => ({
        name, brand, category, price, compareAtPrice: cmp || undefined, stock, tone, description,
        cost: Math.round(price * 0.45), isFeatured: featured, image: `/images/${img}`,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        sku: 'MG-' + name.replace(/[^A-Za-z]/g, '').slice(0, 5).toUpperCase(),
      }))
    );
    console.log('Seeded products.');
  }
  if ((await Service.countDocuments()) === 0) {
    await Service.insertMany(services.map(([name, category, durationMin, price]) => ({ name, category, durationMin, price })));
    console.log('Seeded services.');
  }
  if ((await Expense.countDocuments()) === 0) {
    await Expense.insertMany([
      { title: 'Studio rent', category: 'Rent', amount: 1800 }, { title: 'Hair colour supplies', category: 'Supplies', amount: 420 }, { title: 'Electricity', category: 'Utilities', amount: 160 },
    ]);
  }
} finally {
  await disconnectDB();
}
