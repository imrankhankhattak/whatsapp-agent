require('dotenv').config();
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
try {
  admin.initializeApp({
    credential: admin.credential.applicationDefault()
  });
  console.log('Firebase Admin initialized successfully');
} catch (error) {
  console.error('Failed to initialize Firebase Admin:', error.message);
  console.error('Did you set GOOGLE_APPLICATION_CREDENTIALS in your .env file?');
  process.exit(1);
}

const db = admin.firestore();

const initialMenu = [
  { Category: 'Pizza', ItemName: 'Margherita Pizza', Price: '$12.99' },
  { Category: 'Pizza', ItemName: 'Pepperoni Pizza', Price: '$14.99' },
  { Category: 'Pizza', ItemName: 'BBQ Chicken Pizza', Price: '$15.99' },
  { Category: 'Burgers', ItemName: 'Classic Burger', Price: '$10.99' },
  { Category: 'Burgers', ItemName: 'Cheese Burger', Price: '$11.99' },
  { Category: 'Burgers', ItemName: 'Chicken Burger', Price: '$12.99' },
  { Category: 'Pasta', ItemName: 'Pasta Alfredo', Price: '$13.99' },
  { Category: 'Pasta', ItemName: 'Pasta Carbonara', Price: '$14.99' },
  { Category: 'Sides', ItemName: 'Caesar Salad', Price: '$8.99' },
  { Category: 'Sides', ItemName: 'Garlic Bread', Price: '$5.99' },
  { Category: 'Sides', ItemName: 'French Fries', Price: '$4.99' },
  { Category: 'Beverages', ItemName: 'Cola', Price: '$2.99' },
  { Category: 'Beverages', ItemName: 'Lemonade', Price: '$3.99' },
  { Category: 'Beverages', ItemName: 'Iced Tea', Price: '$3.99' },
  { Category: 'Beverages', ItemName: 'Water', Price: '$1.99' }
];

async function seedMenu() {
  try {
    const batch = db.batch();
    const menuRef = db.collection('menu_items');

    for (const item of initialMenu) {
      const docRef = menuRef.doc(); // Auto-generate ID
      batch.set(docRef, item);
    }

    await batch.commit();
    console.log(`Successfully seeded ${initialMenu.length} menu items!`);
  } catch (error) {
    console.error('Error seeding menu:', error);
  } finally {
    process.exit(0);
  }
}

seedMenu();
