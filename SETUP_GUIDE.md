# 🎙️ Dograh Voice AI Agent Setup Guide: Restaurant Assistant

This guide walks you through building a comprehensive voice AI agent for a restaurant using Dograh Cloud. The agent can handle table reservations, dine-in orders, takeaway orders, and menu viewing. All data is automatically pushed to a Google Sheet via a webhook, which is then read by the admin dashboard.

**Key Features:**
*   Built entirely on **Dograh Cloud** (app.dograh.com) — no gcloud CLI needed!
*   500 free credits on sign-up (no separate LLM API key required).
*   Data syncs to Google Sheets via webhook.
*   Admin dashboard (already built) reads from Google Sheets.
*   Embeddable website widget for voice + text chat.
*   Optional Twilio integration for phone calls.

---

## 🛠️ Prerequisites
- Google account (for Google Sheets).
- Node.js 18+ installed on your computer.
- A free Dograh account (sign up at app.dograh.com).
- No gcloud CLI needed!

---

## Part 1: Sign Up for Dograh Cloud ☁️
1. Go to [app.dograh.com](https://app.dograh.com).
2. Create a free account.
3. You will receive 500 free credits upon sign-up (plenty for testing and development).
4. **Note:** No separate OpenAI API key is needed — Dograh provides the managed LLM out of the box!

---

## Part 2: Google Sheets Setup 📊
1. Create a new Google Sheet named **"Restaurant Agent Data"**.
2. Create 4 separate tabs (sheets) with the following exact headers in row 1:
   - **`Reservations`**: Timestamp | Name | Phone | Party Size | Date | Time | Status
   - **`Dine-In Orders`**: Timestamp | Name | Phone | Party Size | Order Items | Special Instructions | Status
   - **`Takeaway Orders`**: Timestamp | Name | Phone | Order Items | Pickup Time | Special Instructions | Status
   - **`Menu`**: Category | Item Name | Price
3. Add sample menu items to the `Menu` tab:
   - **Pizza**: Margherita Pizza ($12.99), Pepperoni Pizza ($14.99), BBQ Chicken Pizza ($15.99)
   - **Burgers**: Classic Burger ($10.99), Cheese Burger ($11.99), Chicken Burger ($12.99)
   - **Pasta**: Pasta Alfredo ($13.99), Pasta Carbonara ($14.99)
   - **Sides**: Caesar Salad ($8.99), Garlic Bread ($5.99), French Fries ($4.99)
   - **Beverages**: Cola ($2.99), Lemonade ($3.99), Iced Tea ($3.99), Water ($1.99)
4. For the webhook receiver to access the sheet, you need a Google Cloud Service Account:
   - Go to [console.cloud.google.com](https://console.cloud.google.com) (this is just to enable the Sheets API, NOT for deploying code).
   - Create a new project (or use an existing one).
   - Enable the **Google Sheets API**.
   - Create a **Service Account** and download the JSON key file.
   - Share your newly created Google Sheet with the service account email address, granting **Editor** access.
   - Set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable on your machine to point to the downloaded JSON key file path.
5. Copy the **Spreadsheet ID** from the Google Sheet URL (the long string of characters between `/d/` and `/edit`).

---

## Part 3: Start the Webhook Receiver 🔗
1. Open your terminal and navigate to the `webhook-receiver/` folder.
2. Copy `.env.example` to `.env` and set your `SPREADSHEET_ID`.
3. Run the following commands to start the server:
```bash
npm install
npm start
```
4. The server will start on port `3001`.
5. For Dograh to reach your local server, you need a public URL. Use ngrok for testing:
```bash
npx ngrok http 3001
```
6. Copy the secure **ngrok HTTPS URL** (e.g., `https://abc123.ngrok.io`).
7. *(For production, deploy the webhook receiver to a hosting provider like Render, Railway, Vercel, etc.)*

---

## Part 4: Build the Dograh Voice Agent 🤖
Follow these step-by-step instructions in the Dograh dashboard:

### Step 4.1: Create New Workflow
1. Click **"+ New Workflow"** in the Dograh dashboard.
2. Name it **"Restaurant Assistant"**.
3. You will see the visual workflow builder with a default **Start Call** node.

### Step 4.2: Set Up Global Prompt
1. Click the **Global Node**.
2. Paste the global prompt found in `dograh-agent/prompts/global-prompt.md`.
3. This sets the overarching persona and rules for all agent nodes.

### Step 4.3: Create the Main Agent Node
1. Add an **Agent Node** connected directly after the Start Call node.
2. Name it **"Main Router"**.
3. Paste the prompt from `dograh-agent/prompts/main-agent.md`.
4. Add the following pathways (outgoing connections based on user intent):
   - `reservation` — "Customer wants to reserve a table"
   - `dine_in` — "Customer wants to order for dine-in"
   - `takeaway` — "Customer wants takeaway/pickup"
   - `goodbye` — "Customer is done or says goodbye"

### Step 4.4: Create Reservation Flow
1. Add a new Agent Node and name it **"Reservation Agent"**.
2. Connect it from the Main Router's `reservation` pathway.
3. Paste the prompt from `dograh-agent/prompts/reservation-agent.md`.
4. Add the following variables to extract during the conversation: `customer_name`, `phone_number`, `party_size`, `reservation_date`, `reservation_time`.
5. Add a pathway: `confirmed` — "Customer confirmed all reservation details".
6. Add a **Webhook Node** connected after the `confirmed` pathway:
   - **URL**: `https://your-ngrok-url.ngrok.io/webhook/reservation` (replace with your actual ngrok URL)
   - **Method**: POST
   - **Body**: See `dograh-agent/webhook-payloads.md` for the exact JSON structure.
7. Connect the Webhook Node to an **End Call Node**.

### Step 4.5: Create Dine-In Order Flow
Follow the same pattern as the reservation flow:
1. Add an Agent Node named **"Dine-In Agent"** and connect it from the Main Router's `dine_in` pathway.
2. Paste the prompt from `dograh-agent/prompts/dinein-agent.md`.
3. Variables to extract: `customer_name`, `phone_number`, `party_size`, `order_items`, `special_instructions`.
4. Add pathway: `confirmed`.
5. Add a Webhook Node:
   - **URL**: `https://your-ngrok-url.ngrok.io/webhook/dinein`
6. Connect to an **End Call Node**.

### Step 4.6: Create Takeaway Order Flow
1. Add an Agent Node named **"Takeaway Agent"** and connect it from the Main Router's `takeaway` pathway.
2. Paste the prompt from `dograh-agent/prompts/takeaway-agent.md`.
3. Variables to extract: `customer_name`, `phone_number`, `order_items`, `pickup_time`, `special_instructions`.
4. Add pathway: `confirmed`.
5. Add a Webhook Node:
   - **URL**: `https://your-ngrok-url.ngrok.io/webhook/takeaway`
6. Connect to an **End Call Node**.

### Step 4.7: Connect Goodbye
1. Connect the Main Router's `goodbye` pathway directly to an **End Call Node**.
2. Set the End Call message to: "Thank you for contacting us! Have a wonderful day!"

### Step 4.8: Test with Web Call
1. Click the **"Test"** or **"Web Call"** button in the Dograh dashboard.
2. Talk to your agent — try making a reservation or placing an order.
3. Check that the extracted data successfully appears in your Google Sheets tabs.
4. Check that the admin dashboard at `localhost:3000` reflects the new data.

---

## Part 5: Start the Admin Dashboard 🖥️
1. Open a new terminal and navigate to the `admin-dashboard/` folder.
2. Copy `.env.example` to `.env` and set your `SPREADSHEET_ID`.
3. Run the following commands:
```bash
npm install
npm run dev
```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.
5. You will now see your reservations, orders, and menu management interface!

---

## Part 6: Add Website Chat Widget 🌐
1. In the Dograh dashboard, go to your workflow.
2. Click **"Add to Website"** or locate the embed settings.
3. Copy the embed HTML script tag snippet. It will look something like this:
```html
<script src="https://app.dograh.com/widget/your-agent-id.js"></script>
```
4. Paste this script tag into your restaurant website's HTML, just before the closing `</body>` tag.
5. Visitors to your website can now use voice-chat or text-chat to interact with your restaurant agent!
6. Don't forget to link your website in your **Google Business Profile**.

---

## Part 7: Connect Twilio for Phone Calls (Optional) 📞
1. Create a Twilio account at [twilio.com](https://www.twilio.com/).
2. Purchase a phone number.
3. In the Dograh dashboard, navigate to **Settings > Telephony**.
4. Add your Twilio configuration details:
   - Account SID
   - Auth Token
   - Phone number
5. Configure inbound calls in Twilio to route to your Dograh Restaurant Assistant workflow.
6. Now customers can physically CALL your restaurant's phone number and talk directly to the AI agent!
7. Add this phone number to your **Google Business Profile** so customers can find it easily.

---

## Part 8: Single Account Integration Checklist ✅
- [ ] Dograh account created (app.dograh.com)
- [ ] Google Sheet created and shared with Service Account
- [ ] Webhook receiver running locally and accessible via ngrok
- [ ] Dograh workflow built with all nodes, pathways, and webhooks
- [ ] Admin dashboard running locally
- [ ] Website widget embedded on the restaurant site (optional)
- [ ] Twilio connected for phone calls (optional)
- [ ] Google Business Profile updated with website and contact methods

---

## 🛑 Troubleshooting
- **Webhook not receiving data**: Ensure ngrok is running and the exact HTTPS URL is correctly pasted in the Dograh webhook node.
- **Google Sheets permission denied**: Verify the service account email has **Editor** access to the Google Sheet.
- **Agent not routing correctly**: Review the pathway descriptions in the Main Router node. Make sure they clearly describe the user intent.
- **Variables not extracted**: Check that the variable names defined in Dograh exactly match the keys expected in the webhook payload.
- **Credits running low**: If you run out of the 500 free credits, upgrade your Dograh plan or optimize your prompts to use fewer tokens.
