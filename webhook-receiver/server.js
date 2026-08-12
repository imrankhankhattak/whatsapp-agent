require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');

const app = express();
const PORT = process.env.PORT || 3001;
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

app.use(cors());
app.use(express.json());

// Initialize Google Sheets API using Application Default Credentials
async function getSheetsInstance() {
  const auth = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const client = await auth.getClient();
  return google.sheets({ version: 'v4', auth: client });
}

// Helper: append a row to a sheet
async function appendSheetRow(range, values) {
  try {
    const sheets = await getSheetsInstance();
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [values],
      },
    });
    return true;
  } catch (error) {
    console.error(`Error appending row to ${range}:`, error);
    return false;
  }
}

// --- WEBHOOK ENDPOINTS ---

// POST /webhook/reservation
app.post('/webhook/reservation', async (req, res) => {
  console.log('Received Reservation Webhook:', req.body);
  const { customer_name, phone_number, party_size, reservation_date, reservation_time } = req.body;
  
  const timestamp = new Date().toISOString();
  const values = [timestamp, customer_name, phone_number, party_size, reservation_date, reservation_time, "Pending"];
  
  const success = await appendSheetRow('Reservations!A:G', values);
  if (success) {
    res.status(200).json({ success: true });
  } else {
    res.status(500).json({ success: false, error: 'Failed to save to Google Sheets' });
  }
});

// POST /webhook/dinein
app.post('/webhook/dinein', async (req, res) => {
  console.log('Received Dine-in Webhook:', req.body);
  const { customer_name, phone_number, party_size, order_items, special_instructions } = req.body;
  
  const timestamp = new Date().toISOString();
  const values = [timestamp, customer_name, phone_number, party_size, order_items, special_instructions || '', "Pending"];
  
  const success = await appendSheetRow('Dine-In Orders!A:G', values);
  if (success) {
    res.status(200).json({ success: true });
  } else {
    res.status(500).json({ success: false, error: 'Failed to save to Google Sheets' });
  }
});

// POST /webhook/takeaway
app.post('/webhook/takeaway', async (req, res) => {
  console.log('Received Takeaway Webhook:', req.body);
  const { customer_name, phone_number, order_items, pickup_time, special_instructions } = req.body;
  
  const timestamp = new Date().toISOString();
  const values = [timestamp, customer_name, phone_number, order_items, pickup_time, special_instructions || '', "Pending"];
  
  const success = await appendSheetRow('Takeaway Orders!A:G', values);
  if (success) {
    res.status(200).json({ success: true });
  } else {
    res.status(500).json({ success: false, error: 'Failed to save to Google Sheets' });
  }
});

app.listen(PORT, () => {
  console.log(`Webhook Receiver Server is running on port ${PORT}`);
});
