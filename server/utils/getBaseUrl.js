const os = require('os');

/**
 * Get the base URL for the application
 * Priority: BASE_URL env variable > Network IP > localhost
 */
function getBaseUrl(req) {
  // If BASE_URL is set in environment, use it
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }

  // Get the host from request
  const host = req.get('host');
  
  // If it's already an IP or domain (not localhost), use it
  if (host && !host.includes('localhost') && !host.includes('127.0.0.1')) {
    return `${req.protocol}://${host}`;
  }

  // Try to get network IP address
  const networkInterfaces = os.networkInterfaces();
  let networkIp = null;

  // Find the first non-internal IPv4 address
  for (const interfaceName of Object.keys(networkInterfaces)) {
    const addresses = networkInterfaces[interfaceName];
    for (const address of addresses) {
      if (address.family === 'IPv4' && !address.internal) {
        networkIp = address.address;
        break;
      }
    }
    if (networkIp) break;
  }

  // Use network IP if found, otherwise fallback to localhost
  if (networkIp) {
    const port = process.env.PORT || 5000;
    return `http://${networkIp}:${port}`;
  }

  // Fallback to localhost
  return `${req.protocol}://${host || 'localhost:5000'}`;
}

module.exports = { getBaseUrl };

