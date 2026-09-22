# Restaurant Agent — Dograh AI + Firebase Firestore Setup Guide

Follow this guide to get your voice AI restaurant assistant running from scratch. **No coding or command line experience required** (beyond running a few basic commands to start the servers).

---

## 🛠️ Prerequisites
- A Google account
- Node.js 18+ installed on your computer
- A free Dograh account ([app.dograh.com](https://app.dograh.com))

---

## Part 1: Sign Up for Dograh Cloud
1. Go to [app.dograh.com](https://app.dograh.com)
2. Create a free account.
3. You get 500 free credits upon signup, which is enough to build and test your voice agent without needing to provide your own OpenAI API key.

---

## Part 2: Firebase Firestore Database Setup (New)
We use Firebase to securely and instantly store your reservations, orders, and menu items.

1. Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add Project**. Name it something like "Restaurant Agent".
2. You can disable Google Analytics for this project.
3. Once the project is created, click **Build > Firestore Database** in the left sidebar.
4. Click **Create Database**. Choose **Start in Test Mode** (or production mode if you know how to configure security rules), and select a location close to you.
5. **Get your Server Key:**
   - In the top left corner, click the **Gear Icon** next to "Project Overview" and select **Project settings**.
   - Go to the **Service accounts** tab.
   - Click **Generate new private key** and click **Generate key** to confirm.
   - A `.json` file will download to your computer. Move this file to your `f:\WhatsappAgent` folder and rename it to `firebase-key.json` for simplicity.

---

## Part 3: Start the Webhook Receiver
The webhook receiver is a small server that catches data coming from Dograh and saves it to your new Firebase database.

1. Open your terminal/command prompt and navigate to the webhook folder:
   ```bash
   cd f:\WhatsappAgent\webhook-receiver
   ```
2. Open the `.env` file (create it if it doesn't exist, based on `.env.example`) and set the path to your JSON key:
   ```env
   PORT=3001
   GOOGLE_APPLICATION_CREDENTIALS=f:\WhatsappAgent\firebase-key.json
   ```
3. Run the server:
   ```bash
   npm install
   npm start
   ```
4. For Dograh to reach it from the internet, you need a public URL. Use `ngrok` for testing:
   ```bash
   npx ngrok http 3001
   ```
5. Copy the ngrok HTTPS URL (e.g., `https://abc123.ngrok.app`). You will use this in Dograh.

---

## Part 4: Start the Admin Dashboard
The admin dashboard lets you see orders and manage your menu.

1. Open a *new* terminal window and navigate to the dashboard folder:
   ```bash
   cd f:\WhatsappAgent\admin-dashboard
   ```
2. Open its `.env` file (create it based on `.env.example`) and add the same key path:
   ```env
   PORT=3000
   GOOGLE_APPLICATION_CREDENTIALS=f:\WhatsappAgent\firebase-key.json
   ```
3. Run the dashboard:
   ```bash
   npm install
   npm run dev
   ```
4. Open your browser and go to `http://localhost:3000` to see your dashboard!

---

## Part 5: Build the Dograh Voice Agent
Now we create the brain of the operation inside the Dograh dashboard.

### Step 5.1: Create New Workflow
1. Click **+ New Workflow** in the Dograh dashboard.
2. Name it "Restaurant Assistant".

### Step 5.2: Set Up Global Prompt
1. Click the **Global Node** (usually connected right after Start Call).
2. Paste the prompt found in `dograh-agent/prompts/global-prompt.md`.

### Step 5.3: Create the Main Agent Node
1. Add an **Agent Node** connected after Start Call. Name it "Main Router".
2. Paste the prompt from `dograh-agent/prompts/main-agent.md`.
3. Add these pathways (outgoing connections):
   - `reservation` — "Customer wants to reserve a table"
   - `dine_in` — "Customer wants to order for dine-in"
   - `takeaway` — "Customer wants takeaway/pickup"
   - `goodbye` — "Customer is done or says goodbye"

### Step 5.4: Create Flows & Webhooks
For **Reservations, Dine-In, and Takeaway**:
1. Create an **Agent Node** (e.g. "Reservation Agent") and connect it to the corresponding pathway from the Main Router.
2. Paste the prompt from the corresponding `.md` file in `dograh-agent/prompts/`.
3. Add the required variables to extract (found in `dograh-agent/variables.json`).
4. Add a pathway: `confirmed` — "Customer confirmed details".
5. Connect this pathway to a **Webhook Node**.
   - URL: `https://<YOUR-NGROK-URL>/webhook/reservation` (or `dinein` / `takeaway`)
   - Method: `POST`
   - Body: Copy the exact JSON from `dograh-agent/webhook-payloads.md`.
6. Connect the Webhook Node to an **End Call Node**.

---

## Part 6: Add Website Chat Widget
1. In the Dograh dashboard, go to your workflow.
2. Click **Add to Website** or find the embed settings.
3. Copy the embed HTML snippet.
4. Paste it into your restaurant website's HTML before the `</body>` tag.

## Part 7: Connect Twilio for Phone Calls (Optional)
1. Create a Twilio account at twilio.com and buy a phone number.
2. In Dograh dashboard, go to **Settings > Telephony**.
3. Add Twilio configuration (Account SID, Auth Token).
4. Configure inbound calls to route to your Restaurant Assistant workflow.
