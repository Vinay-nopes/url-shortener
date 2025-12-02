# URL Shortener Application

A full-featured URL shortening application with advanced features including QR code generation, password protection, link expiration, and social media sharing.

## Features

1. **URL Shortening** - Convert long URLs into short, shareable links
2. **Custom Aliases** - Create custom short URLs with your own alias
3. **QR Code Generation** - Automatically generate downloadable QR codes for every shortened link
4. **Social Media Sharing** - Share links directly on WhatsApp, Twitter, Facebook, LinkedIn, Telegram, and Email
5. **Password Protection** - Secure your links with password protection
6. **Link Expiration** - Set expiration dates for your shortened links

## Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: React.js
- **Database**: SQLite
- **QR Code**: qrcode.react
- **Password Hashing**: bcryptjs

## Installation

1. Install all dependencies:
```bash
npm run install-all
```

2. Start the development server:
```bash
npm run dev
```

This will start both the backend server (port 5000) and the React frontend (port 3000).

**Important for QR Codes**: When the server starts, it will display your network IP address. Use that URL (e.g., `http://192.168.1.100:5000`) to access the app from your phone so QR codes work properly. The app automatically detects your network IP and uses it for shortened URLs.

Alternatively, you can set a `BASE_URL` environment variable:
```bash
BASE_URL=http://your-domain.com npm run dev
```

## Usage

1. Enter a URL you want to shorten
2. Optionally add a custom alias
3. Optionally set a password to protect the link
4. Optionally set an expiration date (in days)
5. Click "Shorten URL"
6. Copy the shortened URL, download the QR code, or share on social media

## API Endpoints

- `POST /api/urls/shorten` - Create a shortened URL
- `GET /api/urls/:code` - Get original URL (requires password if set)
- `POST /api/urls/:code/verify` - Verify password and get original URL
- `GET /api/urls/:code/stats` - Get link statistics
- `GET /api/qr/generate?url=...` - Generate QR code for a URL

## Project Structure

```
url/
├── server/
│   ├── index.js          # Express server setup
│   ├── database.js        # SQLite database setup
│   └── routes/
│       ├── urlRoutes.js  # URL shortening routes
│       └── qrRoutes.js   # QR code generation routes
├── client/
│   ├── public/
│   └── src/
│       ├── App.js        # Main React component
│       ├── App.css       # Styles
│       └── index.js      # React entry point
└── package.json
```

## Deployment

This app can be deployed to various free hosting platforms. See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions.

### Quick Deploy Options:

1. **Render** (Easiest) - Deploy both frontend and backend
2. **Vercel + Railway** - Best performance
3. **Netlify + Render** - Good for static frontend

### Environment Variables Needed:

**Backend:**
- `NODE_ENV=production`
- `PORT=5000` (or platform default)
- `BASE_URL=https://your-backend-domain.com`
- `FRONTEND_URL=https://your-frontend-domain.com` (for CORS)

**Frontend:**
- `REACT_APP_API_URL=https://your-backend-domain.com/api`

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions.

## License

MIT

