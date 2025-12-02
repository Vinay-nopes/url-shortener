const os = require('os');

/**
 * Get network IP addresses for display
 */
function getNetworkInfo() {
  const networkInterfaces = os.networkInterfaces();
  const addresses = [];

  for (const interfaceName of Object.keys(networkInterfaces)) {
    const iface = networkInterfaces[interfaceName];
    for (const address of iface) {
      if (address.family === 'IPv4' && !address.internal) {
        addresses.push({
          interface: interfaceName,
          address: address.address,
          netmask: address.netmask
        });
      }
    }
  }

  return addresses;
}

module.exports = { getNetworkInfo };

