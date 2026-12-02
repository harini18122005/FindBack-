import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Claim from '../src/models/Claim.js';
import Item from '../src/models/Item.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run demo seed script in production environment.');
  process.exit(1);
}

const DEMO_IDS = {
  lostWallet: new mongoose.Types.ObjectId('675000000000000000000101'),
  foundWallet: new mongoose.Types.ObjectId('675000000000000000000102'),
  foundBottle: new mongoose.Types.ObjectId('675000000000000000000103'),
  wrongClaim: new mongoose.Types.ObjectId('675000000000000000000201'),
  genuineClaim: new mongoose.Types.ObjectId('675000000000000000000202'),
};

const demoItemIds = [DEMO_IDS.lostWallet, DEMO_IDS.foundWallet, DEMO_IDS.foundBottle];
const demoClaimIds = [DEMO_IDS.wrongClaim, DEMO_IDS.genuineClaim];

async function cleanDemoData() {
  const deletedClaims = await Claim.deleteMany({ _id: { $in: demoClaimIds } });
  const deletedItems = await Item.deleteMany({ _id: { $in: demoItemIds } });
  return {
    deletedClaims: deletedClaims.deletedCount,
    deletedItems: deletedItems.deletedCount,
  };
}

async function seedDemoData() {
  await cleanDemoData();

  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);

  await Item.insertMany([
    {
      _id: DEMO_IDS.lostWallet,
      type: 'lost',
      itemName: 'Brown Leather Wallet',
      category: 'Wallet',
      description: 'Slim brown bifold leather wallet lost near the library study tables.',
      location: 'Central Library',
      date: yesterday,
      imageUrl: '',
      privateDetails: 'Contains campus ID ending in 4082 and a folded library receipt inside.',
      hasPrivateDetails: true,
      reviewCode: 'DEMO11',
      status: 'open',
    },
    {
      _id: DEMO_IDS.foundWallet,
      type: 'found',
      itemName: 'Brown Leather Wallet',
      category: 'Wallet',
      description: 'Found a brown leather bifold wallet on a 2nd floor reading desk.',
      location: 'Central Library',
      date: today,
      imageUrl: '',
      privateDetails: 'Campus ID ending in 4082 and silver metro card inside inner slot.',
      hasPrivateDetails: true,
      reviewCode: 'DEMO22',
      status: 'open',
    },
    {
      _id: DEMO_IDS.foundBottle,
      type: 'found',
      itemName: 'Blue Insulated Bottle',
      category: 'Water Bottle',
      description: 'Matte blue insulated water bottle left outside Lecture Hall 4.',
      location: 'Main Academic Block',
      date: today,
      imageUrl: '',
      privateDetails: 'Small dent on base and teal silicone sleeve.',
      hasPrivateDetails: true,
      reviewCode: 'DEMO33',
      status: 'open',
    },
  ]);

  await Claim.insertMany([
    {
      _id: DEMO_IDS.wrongClaim,
      itemId: DEMO_IDS.foundWallet,
      claimantName: 'Rohan Das',
      claimantContact: 'rohan.das@campus.edu',
      description: 'Black zippered wallet with a gym membership card inside.',
      status: 'Pending',
      rejectionReason: '',
    },
    {
      _id: DEMO_IDS.genuineClaim,
      itemId: DEMO_IDS.foundWallet,
      claimantName: 'Meera Nair',
      claimantContact: 'meera.nair@campus.edu',
      description: 'Brown bifold leather wallet with my campus ID ending in 4082 and a silver metro card.',
      status: 'Pending',
      rejectionReason: '',
    },
  ]);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not configured in server/.env.');
    process.exit(1);
  }

  const isCleanMode = process.argv.includes('--clean');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });

  if (isCleanMode) {
    const result = await cleanDemoData();
    console.log(
      `Demo cleanup complete: removed ${result.deletedItems} items and ${result.deletedClaims} claims.`
    );
  } else {
    await seedDemoData();
    console.log('Local demo data seeded (3 items, 2 pending claims on Found Brown Leather Wallet).');
    console.log('Local presenter notes (never exposed publicly):');
    console.log(`- Found Wallet Item ID: ${DEMO_IDS.foundWallet.toString()} | Review Code: DEMO22`);
    console.log(`- Lost Wallet Item ID:  ${DEMO_IDS.lostWallet.toString()} | Review Code: DEMO11`);
    console.log(`- Genuine Claim ID (for receipt step): ${DEMO_IDS.genuineClaim.toString()}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Demo seed error:', err.message);
  process.exit(1);
});
