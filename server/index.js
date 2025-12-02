const express = require('express');
const cors = require('cors');
const path = require('path');
const urlRoutes = require('./routes/urlRoutes');
const qrRoutes = require('./routes/qrRoutes');
const { dbOperations } = require('./database');
const bcrypt = require('bcryptjs');
const { getNetworkInfo } = require('./utils/getNetworkInfo');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const corsOptions = {
  origin: process.env.FRONTEND_URL || process.env.NODE_ENV === 'production' 
    ? false 
    : 'http://localhost:3000',
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const { dbOperations } = require('./database');
    // Simple database check
    await dbOperations.checkCodeExists('health-check-test-code-12345');
    res.json({ 
      status: 'ok', 
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'error', 
      database: 'error',
      error: error.message 
    });
  }
});

// Routes
app.use('/api/urls', urlRoutes);
app.use('/api/qr', qrRoutes);

// Redirect route for short URLs (must be before React app route in production)
app.get('/:code', async (req, res, next) => {
  try {
    const { code } = req.params;
    
    // Skip if it's likely a static file or API route
    if (code.includes('.') || code === 'favicon.ico') {
      return next();
    }

    const urlData = await dbOperations.getUrlByCode(code);

    if (!urlData) {
      // If not found and in production, let React handle it
      if (process.env.NODE_ENV === 'production') {
        return next();
      }
      return res.status(404).json({ error: 'Short URL not found' });
    }

    // Check expiration
    if (urlData.expires_at && Date.now() > urlData.expires_at) {
      return res.status(410).send('This link has expired');
    }

    // If password protected, redirect to React app with password prompt
    if (urlData.password_hash) {
      // Check if request is from API (Accept: application/json header)
      const isApiRequest = req.get('Accept') && req.get('Accept').includes('application/json');
      
      if (isApiRequest) {
        // Return JSON for API requests
        return res.json({ 
          requiresPassword: true, 
          code,
          message: 'This link is password protected' 
        });
      }
      
      // For browser requests, redirect to React app
      // In development, redirect to React dev server on same host
      if (process.env.NODE_ENV !== 'production') {
        const hostname = req.hostname;
        // If accessing via IP, redirect to same IP with React port
        if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
          return res.redirect(`http://${hostname}:3000/?code=${code}&password=true`);
        }
        // Otherwise redirect to localhost React dev server
        return res.redirect(`http://localhost:3000/?code=${code}&password=true`);
      }
      // In production, redirect to same domain
      return res.redirect(`/?code=${code}&password=true`);
    }

    // Increment click count and redirect
    await dbOperations.incrementClickCount(code);
    res.redirect(urlData.original_url);
  } catch (error) {
    console.error('Error redirecting:', error);
    next(error);
  }
});

// Serve static files from React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`\n📍 Access your app at:`);
  console.log(`   Local:   http://localhost:${PORT}`);
  
  const networkInfo = getNetworkInfo();
  if (networkInfo.length > 0) {
    console.log(`\n📱 Access from other devices on your network:`);
    networkInfo.forEach(({ address }) => {
      console.log(`   Network: http://${address}:${PORT}`);
    });
    console.log(`\n💡 Tip: Use the network URL above for QR codes to work on your phone!`);
  } else {
    console.log(`\n⚠️  Could not detect network IP. Set BASE_URL environment variable for network access.`);
  }
  console.log(`\n`);
});

