# RealCheck 🔍
**Photo Authenticity Analyzer — Is that dating profile photo real?**

---

## How to get this live in 4 steps

### Step 1 — Install the tools you need (one time only)

1. Download and install **Node.js** from https://nodejs.org (click the "LTS" button)
2. Download and install **VS Code** from https://code.visualstudio.com (free code editor)
3. Create a free account at **https://github.com** (needed for Vercel deployment)
4. Create a free account at **https://vercel.com** (sign up with your GitHub account)

---

### Step 2 — Set up the project on your computer

1. Download this project folder (realcheck) to your Desktop
2. Open **VS Code**
3. Go to **File → Open Folder** and select the `realcheck` folder
4. Open the Terminal in VS Code: go to **Terminal → New Terminal**
5. Type this command and press Enter:
   ```
   npm install
   ```
   Wait for it to finish (may take 1-2 minutes)

---

### Step 3 — Add your Anthropic API key

1. In the `realcheck` folder, find the file called `.env.example`
2. Make a copy of it and name the copy `.env.local`
3. Open `.env.local` and replace `sk-ant-your-key-here` with your actual Anthropic API key
4. Save the file

To test locally, run:
```
npm run dev
```
Then open http://localhost:3000 in your browser. The app should work!

---

### Step 4 — Deploy to the internet (free with Vercel)

1. Go to https://github.com and create a **New Repository** called `realcheck`
2. In VS Code terminal, run these commands one at a time:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/realcheck.git
   git push -u origin main
   ```
   (Replace YOUR_USERNAME with your GitHub username)

3. Go to https://vercel.com and click **"Add New Project"**
4. Select your `realcheck` repository and click **Deploy**
5. Before finalizing, click **"Environment Variables"** and add:
   - Name: `ANTHROPIC_API_KEY`
   - Value: your Anthropic API key (same one from .env.local)
6. Click **Deploy** — Vercel will give you a URL like `realcheck.vercel.app`

---

### Connecting your realcheck.app domain

1. Buy `realcheck.app` at https://namecheap.com (~$15/year)
2. In Vercel, go to your project → **Settings → Domains**
3. Add `realcheck.app`
4. Vercel will show you DNS settings — copy them into Namecheap's DNS settings
5. Wait 10-30 minutes and your app will be live at realcheck.app!

---

## Monetization (coming soon)

When you're ready to charge users, we'll add Stripe for payments.
The app currently gives users 3 free scans tracked in their browser.

---

## Questions?
Email: hello@realcheck.app
