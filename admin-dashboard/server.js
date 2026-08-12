require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize Google Sheets API using Application Default Credentials
async function getSheetsInstance() {
  const auth = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const client = await auth.getClient();
  return google.sheets({ version: 'v4', auth: client });
}

// Helper: fetch data from a sheet
async function getSheetData(range) {
  try {
    const sheets = await getSheetsInstance();
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range,
    });
    return response.data.values || [];
  } catch (error) {
    console.error(`Error fetching ${range}:`, error);
    return [];
  }
}

// Helper: update a single cell
async function updateSheetCell(range, value) {
  try {
    const sheets = await getSheetsInstance();
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[value]],
      },
    });
    return true;
  } catch (error) {
    console.error(`Error updating cell ${range}:`, error);
    return false;
  }
}

// Helper: append a row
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

// Helper: update a full row
async function updateSheetRow(range, values) {
  try {
    const sheets = await getSheetsInstance();
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [values],
      },
    });
    return true;
  } catch (error) {
    console.error(`Error updating row ${range}:`, error);
    return false;
  }
}

// Helper: clear a row
async function clearSheetRow(range) {
  try {
    const sheets = await getSheetsInstance();
    await sheets.spreadsheets.values.clear({
      spreadsheetId: SPREADSHEET_ID,
      range,
    });
    return true;
  } catch (error) {
    console.error(`Error clearing row ${range}:`, error);
    return false;
  }
}

// Map Array of Arrays to Array of Objects based on headers
function mapRowsToObjects(rows) {
  if (!rows || rows.length === 0) return [];
  const headers = rows[0];
  return rows.slice(1).map((row, index) => {
    const obj = { _rowIndex: index + 2 }; // +2 because 1-based and 1 is header
    headers.forEach((header, i) => {
      obj[header] = row[i] || '';
    });
    return obj;
  });
}

// --- API ENDPOINTS ---

// GET /api/dashboard
app.get('/api/dashboard', async (req, res) => {
  try {
    const reservationsRaw = await getSheetData('Reservations!A:G');
    const dineinRaw = await getSheetData('Dine-In Orders!A:G');
    const takeawayRaw = await getSheetData('Takeaway Orders!A:G');

    const reservations = mapRowsToObjects(reservationsRaw);
    const dinein = mapRowsToObjects(dineinRaw);
    const takeaway = mapRowsToObjects(takeawayRaw);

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
        reservations: reservations.reverse().slice(0, 5),
        dinein: dinein.reverse().slice(0, 5),
        takeaway: takeaway.reverse().slice(0, 5),
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// GET /api/reservations
app.get('/api/reservations', async (req, res) => {
  const data = await getSheetData('Reservations!A:G');
  res.json(mapRowsToObjects(data));
});

// PATCH /api/reservations/:rowIndex
app.patch('/api/reservations/:rowIndex', async (req, res) => {
  const { rowIndex } = req.params;
  const { status } = req.body;
  const success = await updateSheetCell(`Reservations!G${rowIndex}`, status);
  if (success) res.json({ success: true, message: 'Status updated' });
  else res.status(500).json({ success: false, error: 'Update failed' });
});

// GET /api/dinein-orders
app.get('/api/dinein-orders', async (req, res) => {
  const data = await getSheetData('Dine-In Orders!A:G');
  res.json(mapRowsToObjects(data));
});

// PATCH /api/dinein-orders/:rowIndex
app.patch('/api/dinein-orders/:rowIndex', async (req, res) => {
  const { rowIndex } = req.params;
  const { status } = req.body;
  const success = await updateSheetCell(`Dine-In Orders!G${rowIndex}`, status);
  if (success) res.json({ success: true, message: 'Status updated' });
  else res.status(500).json({ success: false, error: 'Update failed' });
});

// GET /api/takeaway-orders
app.get('/api/takeaway-orders', async (req, res) => {
  const data = await getSheetData('Takeaway Orders!A:G');
  res.json(mapRowsToObjects(data));
});

// PATCH /api/takeaway-orders/:rowIndex
app.patch('/api/takeaway-orders/:rowIndex', async (req, res) => {
  const { rowIndex } = req.params;
  const { status } = req.body;
  const success = await updateSheetCell(`Takeaway Orders!G${rowIndex}`, status);
  if (success) res.json({ success: true, message: 'Status updated' });
  else res.status(500).json({ success: false, error: 'Update failed' });
});

// GET /api/menu
app.get('/api/menu', async (req, res) => {
  const data = await getSheetData('Menu!A:C');
  res.json(mapRowsToObjects(data));
});

// POST /api/menu
app.post('/api/menu', async (req, res) => {
  const { Category, ItemName, Price } = req.body;
  const success = await appendSheetRow('Menu!A:C', [Category, ItemName, Price]);
  if (success) res.json({ success: true, message: 'Menu item added' });
  else res.status(500).json({ success: false, error: 'Add failed' });
});

// PUT /api/menu/:rowIndex
app.put('/api/menu/:rowIndex', async (req, res) => {
  const { rowIndex } = req.params;
  const { Category, ItemName, Price } = req.body;
  const success = await updateSheetRow(`Menu!A${rowIndex}:C${rowIndex}`, [Category, ItemName, Price]);
  if (success) res.json({ success: true, message: 'Menu item updated' });
  else res.status(500).json({ success: false, error: 'Update failed' });
});

// DELETE /api/menu/:rowIndex
app.delete('/api/menu/:rowIndex', async (req, res) => {
  const { rowIndex } = req.params;
  const success = await clearSheetRow(`Menu!A${rowIndex}:C${rowIndex}`);
  if (success) res.json({ success: true, message: 'Menu item deleted' });
  else res.status(500).json({ success: false, error: 'Delete failed' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
