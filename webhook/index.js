const functions = require('@google-cloud/functions-framework');
const { google } = require('googleapis');

// Helper to format response for Dialogflow CX
const formatResponse = (message) => {
  return {
    fulfillment_response: {
      messages: [
        {
          text: {
            text: [message],
          },
        },
      ],
    },
  };
};

async function getAuthClient() {
  const auth = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return await auth.getClient();
}

async function appendToSheet(tabName, values) {
  const spreadsheetId = process.env.SPREADSHEET_ID;
  if (!spreadsheetId) {
    throw new Error('SPREADSHEET_ID environment variable is missing');
  }
  
  const authClient = await getAuthClient();
  const sheets = google.sheets({ version: 'v4', auth: authClient });
  
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${tabName}!A1`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    resource: {
      values: [values],
    },
  });
}

functions.http('dialogflowWebhook', async (req, res) => {
  try {
    const tag = req.body?.fulfillmentInfo?.tag;
    const parameters = req.body?.sessionInfo?.parameters || {};
    
    if (!tag) {
      return res.status(200).json(formatResponse("I didn't receive a specific action tag."));
    }

    const timestamp = new Date().toISOString();

    if (tag === 'save-reservation') {
      const name = parameters['customer-name'] || '';
      const phone = parameters['phone-number'] || '';
      const partySize = parameters['party-size'] || '';
      const date = parameters['reservation-date'] || '';
      const time = parameters['reservation-time'] || '';

      await appendToSheet('Reservations', [timestamp, name, phone, partySize, date, time, 'Pending']);
      
      const msg = `Reservation confirmed for ${name}! Party of ${partySize} on ${date} at ${time}. We will contact you at ${phone} if needed.`;
      return res.status(200).json(formatResponse(msg));
    } 
    else if (tag === 'save-dinein-order') {
      const name = parameters['customer-name'] || '';
      const phone = parameters['phone-number'] || '';
      const partySize = parameters['party-size'] || '';
      const items = Array.isArray(parameters['order-items']) ? parameters['order-items'].join(', ') : parameters['order-items'] || '';
      const instructions = parameters['special-instructions'] || '';

      await appendToSheet('Dine-In Orders', [timestamp, name, phone, partySize, items, instructions, 'Pending']);
      
      const msg = `Your dine-in order for ${partySize} person(s) under the name ${name} has been placed. Items: ${items}. Instructions: ${instructions || 'None'}.`;
      return res.status(200).json(formatResponse(msg));
    } 
    else if (tag === 'save-takeaway-order') {
      const name = parameters['customer-name'] || '';
      const phone = parameters['phone-number'] || '';
      const items = Array.isArray(parameters['order-items']) ? parameters['order-items'].join(', ') : parameters['order-items'] || '';
      const pickupTime = parameters['pickup-time'] || '';
      const instructions = parameters['special-instructions'] || '';

      await appendToSheet('Takeaway Orders', [timestamp, name, phone, items, pickupTime, instructions, 'Pending']);
      
      const msg = `Your takeaway order for ${name} has been confirmed. Pickup time: ${pickupTime}. Items: ${items}. We will contact you at ${phone} if we need to.`;
      return res.status(200).json(formatResponse(msg));
    } 
    else if (tag === 'get-menu') {
      const spreadsheetId = process.env.SPREADSHEET_ID;
      if (!spreadsheetId) {
        throw new Error('SPREADSHEET_ID missing');
      }
      
      const authClient = await getAuthClient();
      const sheets = google.sheets({ version: 'v4', auth: authClient });
      
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: 'Menu!A:C',
      });
      
      const rows = response.data.values;
      if (!rows || rows.length === 0) {
        return res.status(200).json(formatResponse('Sorry, the menu is currently unavailable.'));
      }
      
      // Group by category (column A)
      const menu = {};
      // Skip header row if it exists, assuming row 1 is headers: Category, Item, Price
      for (let i = 1; i < rows.length; i++) {
        const [category, item, price] = rows[i];
        if (!menu[category]) {
          menu[category] = [];
        }
        menu[category].push(`${item} - ${price}`);
      }
      
      let menuText = "Here is our menu:\n\n";
      for (const [category, items] of Object.entries(menu)) {
        menuText += `**${category}**\n`;
        menuText += items.join('\n') + '\n\n';
      }
      
      return res.status(200).json(formatResponse(menuText.trim()));
    }
    
    return res.status(200).json(formatResponse("I'm not sure how to handle this action."));

  } catch (error) {
    console.error('Error processing webhook:', error);
    return res.status(200).json(formatResponse("Sorry, there was an error processing your request. Please try again later."));
  }
});
