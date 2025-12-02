# Troubleshooting Guide

## Database Issues

### Problem: Database not working or errors

**Solutions:**
1. Check if the database file exists at `server/urls.db`
2. Ensure you have write permissions in the `server/` directory
3. Delete `server/urls.db` and restart the server to recreate it
4. Check the console for database connection errors

**Test database connection:**
```bash
curl http://localhost:5000/api/health
```

Should return: `{"status":"ok","database":"connected",...}`

## QR Code Issues

### Problem: QR code not displaying

**Solutions:**
1. Check browser console for errors
2. Ensure `qrcode.react` package is installed: `cd client && npm install`
3. Clear browser cache and reload

### Problem: QR code download not working

**Solutions:**
1. Check browser console for errors
2. The app will automatically fallback to SVG conversion if backend fails
3. Ensure backend server is running on port 5000
4. Check network tab in browser dev tools for API errors

### Problem: QR code scans but redirects to localhost

**Solutions:**
1. Access the app using your network IP (not localhost)
2. Check server console for network IP address
3. Set `BASE_URL` environment variable:
   ```bash
   BASE_URL=http://YOUR_IP:5000 npm run dev
   ```

## Common Issues

### Port already in use
```bash
# Kill process on port 5000 (Windows)
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Or change port
PORT=5001 npm run dev
```

### Dependencies not installed
```bash
npm run install-all
```

### Database locked errors
- Close all database connections
- Restart the server
- If persistent, delete `server/urls.db` and restart

