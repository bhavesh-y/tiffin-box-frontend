# TiffinBox Frontend

React & Vite frontend for the TiffinBox Home Tiffin Service Manager.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

## Tech Stack
- **Framework:** React 18
- **Bundler:** Vite 5
- **Routing:** React Router v6 (with client-side SPA redirects)
- **Styling:** Vanilla CSS with custom typography & responsive design
- **State & Auth:** React Context API with automatic token refresh

---

## Deploy to Netlify

### Step 1: Connect to Netlify
1. Log in to [Netlify](https://app.netlify.com/).
2. Click **Add new site** > **Import an existing project**.
3. Choose **GitHub** and select `bhavesh-y/tiffin-box-frontend`.

### Step 2: Build Settings
Netlify will automatically detect `netlify.toml`:
- **Build command:** `npm run build`
- **Publish directory:** `dist`

### Step 3: Environment Variables (Optional)
Under **Site configuration** > **Environment variables**, you can set:
- **`VITE_API_URL`**: `https://tiffin-box-backend-9kwi.onrender.com`

*(If not set, the app defaults to your live Render backend in production automatically).*

### Step 4: Deploy
Click **Deploy site**. Netlify will build the app and give you a live URL (e.g. `https://your-site.netlify.app`).

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start Vite dev server (proxies /api to http://localhost:5001)
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).
