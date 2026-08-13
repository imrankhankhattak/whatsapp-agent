require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeApp, applicationDefault, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Firebase Admin SDK
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    initializeApp({
      credential: cert(serviceAccount)
    });
    console.log('Firebase Admin initialized with Vercel environment variable');
  } else {
    initializeApp({
      credential: applicationDefault()
    });
    console.log('Firebase Admin initialized with Application Default Credentials');
  }
} catch (error) {
  console.error('Failed to initialize Firebase Admin:', error.message);
}

const db = getFirestore();

// Helper: fetch all documents from a collection
async function getCollectionData(collectionName) {
  try {
    const snapshot = await db.collection(collectionName).get();
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error(`Error fetching ${collectionName}:`, error);
    return [];
  }
}

// --- API ENDPOINTS ---

// GET /api/dashboard
app.get('/api/dashboard', async (req, res) => {
  try {
    const reservations = await getCollectionData('reservations');
    const dinein = await getCollectionData('dine_in_orders');
    const takeaway = await getCollectionData('takeaway_orders');

    const todayStr = new Date().toISOString().split('T')[0];
    
    // Stats
    const totalReservationsToday = reservations.filter(r => r.Date === todayStr).length;
    const pendingReservations = reservations.filter(r => r.Status === 'Pending').length;
    
    const dineinToday = dinein.filter(d => {
      if (!d.Timestamp) return false;
      return d.Timestamp.startsWith(todayStr);
    }).length;

    const takeawayToday = takeaway.filter(t => {
      if (!t.Timestamp) return false;
      return t.Timestamp.startsWith(todayStr);
    }).length;

    res.json({
      stats: {
        totalReservationsToday,
        pendingReservations,
        totalDineInOrdersToday: dineinToday,
        totalTakeawayOrdersToday: takeawayToday,
      },
      recent: {
        reservations: reservations.sort((a, b) => b.Timestamp?.localeCompare(a.Timestamp)).slice(0, 5),
        dinein: dinein.sort((a, b) => b.Timestamp?.localeCompare(a.Timestamp)).slice(0, 5),
        takeaway: takeaway.sort((a, b) => b.Timestamp?.localeCompare(a.Timestamp)).slice(0, 5),
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// GET /api/reservations
app.get('/api/reservations', async (req, res) => {
  const data = await getCollectionData('reservations');
  res.json(data);
});

// PATCH /api/reservations/:id
app.patch('/api/reservations/:id', async (req, res) => {
  try {
    await db.collection('reservations').doc(req.params.id).update({ Status: req.body.status });
    res.json({ success: true, message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Update failed' });
  }
});

// GET /api/dinein-orders
app.get('/api/dinein-orders', async (req, res) => {
  const data = await getCollectionData('dine_in_orders');
  res.json(data);
});

// PATCH /api/dinein-orders/:id
app.patch('/api/dinein-orders/:id', async (req, res) => {
  try {
    await db.collection('dine_in_orders').doc(req.params.id).update({ Status: req.body.status });
    res.json({ success: true, message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Update failed' });
  }
});

// GET /api/takeaway-orders
app.get('/api/takeaway-orders', async (req, res) => {
  const data = await getCollectionData('takeaway_orders');
  res.json(data);
});

// PATCH /api/takeaway-orders/:id
app.patch('/api/takeaway-orders/:id', async (req, res) => {
  try {
    await db.collection('takeaway_orders').doc(req.params.id).update({ Status: req.body.status });
    res.json({ success: true, message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Update failed' });
  }
});

// GET /api/menu
app.get('/api/menu', async (req, res) => {
  const data = await getCollectionData('menu_items');
  res.json(data);
});

// POST /api/menu
app.post('/api/menu', async (req, res) => {
  try {
    await db.collection('menu_items').add({
      Category: req.body.Category,
      ItemName: req.body.ItemName,
      Price: req.body.Price
    });
    res.json({ success: true, message: 'Menu item added' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Add failed' });
  }
});

// PUT /api/menu/:id
app.put('/api/menu/:id', async (req, res) => {
  try {
    await db.collection('menu_items').doc(req.params.id).update({
      Category: req.body.Category,
      ItemName: req.body.ItemName,
      Price: req.body.Price
    });
    res.json({ success: true, message: 'Menu item updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Update failed' });
  }
});

// DELETE /api/menu/:id
app.delete('/api/menu/:id', async (req, res) => {
  try {
    await db.collection('menu_items').doc(req.params.id).delete();
    res.json({ success: true, message: 'Menu item deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Delete failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
