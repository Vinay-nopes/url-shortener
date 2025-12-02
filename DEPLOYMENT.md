# Deployment Guide - Free Hosting Platforms

This guide covers deploying the URL Shortener app to various free hosting platforms.

## Prerequisites

1. **GitHub Account** - Most platforms require connecting to GitHub
2. **Node.js 18+** - Ensure your app works with Node.js 18 or later
3. **Git Repository** - Push your code to GitHub

## Option 1: Render (Recommended - Easiest)

Render offers free hosting for both frontend and backend with automatic deployments.

### Steps:

1. **Create Account**: Go to [render.com](https://render.com) and sign up with GitHub

2. **Deploy Backend**:
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Settings:
     - **Name**: `url-shortener-backend`
     - **Environment**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm run server`
     - **Root Directory**: Leave empty (or set to project root)
   - Add Environment Variables:
     ```
     NODE_ENV=production
     PORT=5000
     BASE_URL=https://your-backend-name.onrender.com
     ```
   - Click "Create Web Service"

3. **Deploy Frontend**:
   - Click "New +" → "Static Site"
   - Connect your GitHub repository
   - Settings:
     - **Build Command**: `cd client && npm install && npm run build`
     - **Publish Directory**: `client/build`
   - Add Environment Variable:
     ```
     REACT_APP_API_URL=https://your-backend-name.onrender.com/api
     ```
   - Click "Create Static Site"

4. **Update Backend CORS** (if needed):
   - In `server/index.js`, update CORS to allow your frontend domain

**Free Tier**: 750 hours/month, spins down after 15 min inactivity

---

## Option 2: Vercel (Frontend) + Railway (Backend)

### Deploy Backend on Railway:

1. **Create Account**: Go to [railway.app](https://railway.app) and sign up with GitHub

2. **Deploy**:
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository
   - Railway auto-detects Node.js
   - Add Environment Variables:
     ```
     NODE_ENV=production
     PORT=5000
     BASE_URL=https://your-app.railway.app
     ```
   - Railway will provide a URL like `https://your-app.up.railway.app`

### Deploy Frontend on Vercel:

1. **Create Account**: Go to [vercel.com](https://vercel.com) and sign up with GitHub

2. **Deploy**:
   - Click "New Project" → Import your repository
   - Framework Preset: **Other**
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `build`
   - Environment Variables:
     ```
     REACT_APP_API_URL=https://your-app.railway.app/api
     ```
   - Click "Deploy"

**Free Tier**: 
- Railway: $5 credit/month (usually enough for small apps)
- Vercel: Unlimited for personal projects

---

## Option 3: Fly.io (Full Stack)

Fly.io can host both frontend and backend.

1. **Install Fly CLI**:
   ```bash
   # Windows (PowerShell)
   powershell -Command "iwr https://fly.io/install.ps1 -useb | iex"
   
   # Mac/Linux
   curl -L https://fly.io/install.sh | sh
   ```

2. **Login**:
   ```bash
   fly auth login
   ```

3. **Initialize Backend**:
   ```bash
   cd server
   fly launch
   ```
   - Follow prompts
   - Set environment variables when prompted

4. **Deploy Frontend Separately** or use Vercel/Netlify

**Free Tier**: 3 shared VMs, 3GB storage

---

## Option 4: Netlify (Frontend) + Render/Railway (Backend)

### Deploy Frontend on Netlify:

1. Go to [netlify.com](https://netlify.com) and sign up

2. **Deploy**:
   - Click "Add new site" → "Import an existing project"
   - Connect GitHub repository
   - Build settings:
     - **Base directory**: `client`
     - **Build command**: `npm run build`
     - **Publish directory**: `client/build`
   - Environment Variables:
     ```
     REACT_APP_API_URL=https://your-backend.onrender.com/api
     ```
   - Click "Deploy site"

**Free Tier**: 100GB bandwidth/month, 300 build minutes/month

---

## Production Configuration

### 1. Update CORS Settings

Edit `server/index.js`:

```javascript
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'https://your-frontend-domain.vercel.app',
  credentials: true
};
app.use(cors(corsOptions));
```

### 2. Environment Variables

Create `.env` file (don't commit this):

```env
NODE_ENV=production
PORT=5000
BASE_URL=https://your-backend-domain.com
FRONTEND_URL=https://your-frontend-domain.com
```

### 3. Database Considerations

- SQLite works for small apps, but consider PostgreSQL for production
- Render/Railway offer free PostgreSQL databases
- See `UPGRADE_DATABASE.md` for PostgreSQL migration

### 4. Build the App

```bash
# Install dependencies
npm run install-all

# Build frontend
cd client
npm run build
cd ..
```

---

## Quick Deploy Checklist

- [ ] Code pushed to GitHub
- [ ] Environment variables set
- [ ] CORS configured for frontend domain
- [ ] Frontend built successfully
- [ ] Backend starts without errors
- [ ] Database file is in `.gitignore` (SQLite will be recreated)
- [ ] Test shortened URLs work
- [ ] Test QR codes work
- [ ] Test password protection works

---

## Recommended Setup (Easiest)

**For beginners**: Use **Render** for both frontend and backend
- Single platform
- Automatic deployments
- Free SSL certificates
- Easy environment variable management

**For better performance**: Use **Vercel** (frontend) + **Railway** (backend)
- Faster deployments
- Better performance
- More control

---

## Troubleshooting

### CORS Errors
- Ensure `FRONTEND_URL` environment variable matches your frontend domain
- Check CORS configuration in `server/index.js`

### Database Errors
- SQLite file is created automatically
- Ensure write permissions
- For production, consider PostgreSQL

### Build Failures
- Check Node.js version (should be 18+)
- Ensure all dependencies are in `package.json`
- Check build logs for specific errors

### QR Codes Not Working
- Ensure `BASE_URL` is set correctly
- QR codes use the `BASE_URL` for shortened links
- Test with a network-accessible URL

---

## Need Help?

- Check platform-specific documentation
- Review error logs in hosting dashboard
- Test locally first: `npm run dev`

