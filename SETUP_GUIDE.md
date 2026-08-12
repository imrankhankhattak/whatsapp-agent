# 🍽️ Dialogflow CX Restaurant Chatbot Setup Guide

Welcome to the comprehensive setup guide for deploying a Dialogflow CX restaurant chatbot system. This guide is reusable for setting up new restaurant clients and covers everything from Google Cloud configuration to WhatsApp integration.

## 📋 Prerequisites
- ✅ **Google account** (all services will be tied to this single account)
- ✅ **Node.js 18+** installed
- ✅ **Google Cloud CLI (`gcloud`)** installed

---

## ☁️ Part 1: Google Cloud Project Setup
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (suggest naming: `restaurant-agent-[name]`)
   > *![Screenshot Placeholder: Creating a new Google Cloud Project](placeholder-gcp-new-project.png)*
3. Enable billing (required for Cloud Functions)
4. Enable these APIs:
   - Dialogflow CX API
   - Google Sheets API
   - Cloud Functions API
   - Cloud Build API
5. Note down the **Project ID**

---

## 🔑 Part 2: Service Account Setup
1. Go to **IAM & Admin > Service Accounts**
2. Create a service account named `restaurant-agent-sa`
3. Grant roles: `Dialogflow API Admin`, `Cloud Functions Invoker`
   > *![Screenshot Placeholder: Granting IAM Roles to Service Account](placeholder-iam-roles.png)*
4. Create and download a JSON key file
5. Store the key file securely (recommend: `~/.config/gcloud/restaurant-agent-key.json`)
6. Set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable to the key path

---

## 📊 Part 3: Google Sheets Setup
1. Create a new Google Sheet named **"Restaurant Agent Data"**
2. Create 4 tabs (sheets):
   - `Reservations` with headers: Timestamp | Name | Phone | Party Size | Date | Time | Status
   - `Dine-In Orders` with headers: Timestamp | Name | Phone | Party Size | Order Items | Special Instructions | Status
   - `Takeaway Orders` with headers: Timestamp | Name | Phone | Order Items | Pickup Time | Special Instructions | Status
   - `Menu` with headers: Category | Item Name | Price
3. Add sample menu items to the Menu tab:
   - **Pizza**: Margherita Pizza (12.99), Pepperoni Pizza (14.99), BBQ Chicken Pizza (15.99)
   - **Burgers**: Classic Burger (10.99), Cheese Burger (11.99), Chicken Burger (12.99)
   - **Pasta**: Pasta Alfredo (13.99), Pasta Carbonara (14.99)
   - **Sides**: Caesar Salad (8.99), Garlic Bread (5.99), French Fries (4.99)
   - **Beverages**: Cola (2.99), Lemonade (3.99), Iced Tea (3.99), Water (1.99)
4. Share the sheet with the service account email (Editor access)
   > *![Screenshot Placeholder: Sharing Google Sheet with Service Account](placeholder-sheet-share.png)*
5. Copy the **Spreadsheet ID** from the URL

---

## 🚀 Part 4: Deploy the Webhook (Cloud Function)
1. Navigate to `webhook/` directory
2. Copy `.env.example` to `.env` and set `SPREADSHEET_ID`
3. Deploy using gcloud:
```bash
cd webhook
gcloud functions deploy dialogflowWebhook \
  --gen2 \
  --runtime=nodejs18 \
  --trigger-http \
  --allow-unauthenticated \
  --entry-point=dialogflowWebhook \
  --set-env-vars=SPREADSHEET_ID=your_spreadsheet_id \
  --region=us-central1 \
  --project=your_project_id
```
4. Note the deployed function URL
5. Test locally first:
```bash
npm install
npx @google-cloud/functions-framework --target=dialogflowWebhook --port=8080
curl -X POST http://localhost:8080 -H "Content-Type: application/json" -d @test/test_menu.json
```

---

## 🤖 Part 5: Create Dialogflow CX Agent
1. Go to Dialogflow CX console ([dialogflow.cloud.google.com/cx](https://dialogflow.cloud.google.com/cx))
2. Select your project
3. Create a new agent:
   - **Name**: Restaurant Assistant
   - **Location**: us-central1 (or preferred)
   - **Timezone**: Your timezone
   - **Default language**: English
   > *![Screenshot Placeholder: Creating Dialogflow CX Agent](placeholder-cx-agent.png)*
4. Create Custom Entity Types (reference: `dialogflow-cx-agent/entityTypes/`)
   - Import `service-type` and `menu-item` entities
5. Create Intents (reference: `dialogflow-cx-agent/intents/`)
   - Create each intent with the provided training phrases
6. Add Webhook:
   - Go to Manage > Webhooks
   - Create webhook with the Cloud Function URL from Part 4
   - Name: `sheets-webhook`
7. Build Flows (reference: `dialogflow-cx-agent/flows/`)
   - Follow the flow definitions to create each flow with pages, parameters, routes, and fulfillment
   - Connect webhook calls using the appropriate tags
8. Test in the Dialogflow CX Simulator

---

## 💻 Part 6: Admin Dashboard Setup
1. Navigate to `admin-dashboard/`
2. Copy `.env.example` to `.env`
3. Set `SPREADSHEET_ID` and `PORT` (default 3000)
4. Install and run:
```bash
npm install
npm run dev
```
5. Open [http://localhost:3000](http://localhost:3000)
6. For production, deploy to Cloud Run:
```bash
gcloud run deploy restaurant-admin \
  --source=. \
  --port=3000 \
  --allow-unauthenticated \
  --set-env-vars=SPREADSHEET_ID=your_spreadsheet_id \
  --region=us-central1 \
  --project=your_project_id
```

---

## 🌐 Part 7: Website Chat Widget (Dialogflow CX Messenger)
1. In Dialogflow CX console, go to Manage > Integrations
2. Click "Dialogflow CX Messenger"
3. Enable the integration
4. Copy the provided HTML snippet (it looks like):
```html
<df-messenger
  chat-icon="https://your-icon-url"
  intent="WELCOME"
  chat-title="Restaurant Assistant"
  agent-id="your-agent-id"
  language-code="en"
></df-messenger>
<script src="https://www.gstatic.com/dialogflow-console/fast/messenger-cx/bootstrap.js?v=1"></script>
```
5. Paste this into your restaurant website before `</body>`
6. Customize the appearance (colors, position) using CSS
7. Link your website URL in your Google Business Profile

---

## 📱 Part 8: WhatsApp Business Integration (via Twilio)
1. Create a Twilio account ([twilio.com](https://twilio.com))
2. Get a Twilio phone number with WhatsApp capability
3. In Twilio Console > Messaging > Try it out > Send a WhatsApp Message:
   - Follow the sandbox setup for testing
4. Set up a webhook connector:
   - Create a small middleware Cloud Function that converts Twilio WhatsApp messages to Dialogflow CX API calls and vice versa
   - OR use Twilio's built-in Dialogflow integration (Twilio Studio)
5. For production WhatsApp Business:
   - Apply for WhatsApp Business API access through Twilio
   - Configure your business profile
   - Set the webhook URL to your middleware function
6. Add your WhatsApp number to your Google Business Profile description

**Provide the middleware code snippet for the Twilio-Dialogflow connector:**
```javascript
// twilio-dialogflow-middleware.js
const { SessionsClient } = require('@google-cloud/dialogflow-cx');
const twilio = require('twilio');

exports.whatsappWebhook = async (req, res) => {
  const incomingMessage = req.body.Body;
  const from = req.body.From;
  
  // Create Dialogflow CX session
  const client = new SessionsClient();
  const sessionPath = client.projectLocationAgentSessionPath(
    'YOUR_PROJECT_ID',
    'YOUR_LOCATION',
    'YOUR_AGENT_ID',
    from // use phone number as session ID
  );
  
  const request = {
    session: sessionPath,
    queryInput: {
      text: { text: incomingMessage },
      languageCode: 'en',
    },
  };
  
  const [response] = await client.detectIntent(request);
  const botReply = response.queryResult.responseMessages
    .map(m => m.text?.text?.join('\n'))
    .filter(Boolean)
    .join('\n');
  
  const twiml = new twilio.twiml.MessagingResponse();
  twiml.message(botReply);
  res.type('text/xml').send(twiml.toString());
};
```

---

## 🧾 Part 9: Single Google Account Integration Checklist
Provide a checklist ensuring everything is under one account:
- [ ] 🔑 GCP Project owned by the main Google account
- [ ] 📄 Google Sheet owned by the main Google account
- [ ] 🤖 Service Account created within the same GCP project
- [ ] 🤝 Sheet shared with Service Account email
- [ ] 💬 Dialogflow CX agent in the same GCP project
- [ ] ⚡ Cloud Functions deployed to the same GCP project
- [ ] 💻 Admin dashboard using the same Service Account credentials
- [ ] 💳 All billing under one account

---

## 🛠️ Troubleshooting
Common issues and solutions:
- ⏱️ **Webhook timeout**: (increase timeout in gcloud deploy)
- 🚫 **Sheet permission denied**: (verify service account email is added as Editor)
- ❓ **Dialogflow parameter not captured**: (check entity types match training phrases)
- 📱 **WhatsApp sandbox limitations**: Make sure recipients have explicitly opted in via sandbox testing methods until full production approval.
