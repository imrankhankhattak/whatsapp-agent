require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initializeApp, applicationDefault, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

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

// --- WEBHOOK ENDPOINTS ---

// POST /webhook/reservation
app.post('/webhook/reservation', async (req, res) => {
  console.log('Received Reservation Webhook:', req.body);
  const { customer_name, phone_number, party_size, reservation_date, reservation_time } = req.body;
  
  const timestamp = new Date().toISOString();
  
  try {
    await db.collection('reservations').add({
      Timestamp: timestamp,
      Name: customer_name || '',
      Phone: phone_number || '',
      PartySize: party_size || '',
      Date: reservation_date || '',
      Time: reservation_time || '',
      Status: 'Pending'
    });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving reservation to Firestore:', error);
    res.status(500).json({ success: false, error: 'Failed to save to Firestore' });
  }
});

// POST /webhook/dinein
app.post('/webhook/dinein', async (req, res) => {
  console.log('Received Dine-in Webhook:', req.body);
  const { customer_name, phone_number, party_size, order_items, special_instructions } = req.body;
  
  const timestamp = new Date().toISOString();
  
  try {
    await db.collection('dine_in_orders').add({
      Timestamp: timestamp,
      Name: customer_name || '',
      Phone: phone_number || '',
      PartySize: party_size || '',
      OrderItems: order_items || '',
      SpecialInstructions: special_instructions || '',
      Status: 'Pending'
    });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving dine-in order to Firestore:', error);
    res.status(500).json({ success: false, error: 'Failed to save to Firestore' });
  }
});

// POST /webhook/takeaway
app.post('/webhook/takeaway', async (req, res) => {
  console.log('Received Takeaway Webhook:', req.body);
  const { customer_name, phone_number, order_items, pickup_time, special_instructions } = req.body;
  
  const timestamp = new Date().toISOString();
  
  try {
    await db.collection('takeaway_orders').add({
      Timestamp: timestamp,
      Name: customer_name || '',
      Phone: phone_number || '',
      OrderItems: order_items || '',
      PickupTime: pickup_time || '',
      SpecialInstructions: special_instructions || '',
      Status: 'Pending'
    });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving takeaway order to Firestore:', error);
    res.status(500).json({ success: false, error: 'Failed to save to Firestore' });
  }
});

app.listen(PORT, () => {
  console.log(`Webhook Receiver Server is running on port ${PORT}`);
});

module.exports = app;
