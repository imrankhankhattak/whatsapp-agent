require('dotenv').config();
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

try {
  initializeApp({
    credential: applicationDefault()
  });
  console.log('Firebase initialized');
  const db = getFirestore();
  db.collection('reservations').limit(1).get().then(snap => {
    console.log('Got data, size:', snap.size);
    process.exit(0);
  }).catch(err => {
    console.error('Error getting data:', err);
    process.exit(1);
  });
} catch (e) {
  console.error(e);
}
