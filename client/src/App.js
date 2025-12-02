import React, { useState, useEffect } from 'react';
import './App.css';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';

// Get API base URL - use environment variable or detect from window location
const getApiBase = () => {
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  // In development, try to use the same host but different port
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000/api';
  }
  // If accessed via IP, use the same IP for API
  return `http://${hostname}:5000/api`;
};

const API_BASE = getApiBase();

function App() {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [password, setPassword] = useState('');
  const [expirationDays, setExpirationDays] = useState('');
  const [shortUrl, setShortUrl] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [redirecting, setRedirecting] = useState(false);
  const [passwordProtectedCode, setPasswordProtectedCode] = useState(null);

  // Check URL parameters for password-protected links
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const needsPassword = urlParams.get('password') === 'true';
    
    if (code && needsPassword) {
      setPasswordProtectedCode(code);
      setShowPasswordModal(true);
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleShorten = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/urls/shorten`, {
        originalUrl,
        customAlias: customAlias || undefined,
        password: password || undefined,
        expirationDays: expirationDays ? parseInt(expirationDays) : undefined
      });

      setShortUrl(response.data.shortUrl);
      setShortCode(response.data.shortCode);
      setQrCodeUrl(response.data.shortUrl);
      
      // Reset form
      setOriginalUrl('');
      setCustomAlias('');
      setPassword('');
      setExpirationDays('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to shorten URL');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shortUrl);
    alert('Copied to clipboard!');
  };

  const handleDownloadQR = async () => {
    try {
      // Try backend API first
      const response = await axios.get(`${API_BASE}/qr/generate`, {
        params: { url: shortUrl },
        responseType: 'blob'
      });
      
      if (response.data instanceof Blob) {
        const url = window.URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = `qrcode-${shortCode}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        return;
      }
    } catch (err) {
      console.log('Backend QR download failed, using SVG fallback:', err);
    }

    // Fallback: convert SVG to image
    try {
      const svgElement = document.querySelector('#qrcode-canvas svg');
      if (svgElement) {
        const svgData = new XMLSerializer().serializeToString(svgElement);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          const url = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.download = `qrcode-${shortCode}.png`;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          link.remove();
        };
        
        img.onerror = () => {
          setError('Failed to convert QR code to image');
        };
        
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        img.src = svgUrl;
      } else {
        setError('QR code element not found');
      }
    } catch (err) {
      console.error('SVG conversion error:', err);
      setError('Failed to download QR code: ' + (err.message || 'Unknown error'));
    }
  };

  const handleShare = (platform) => {
    const text = `Check out this link: ${shortUrl}`;
    let shareUrl = '';

    switch (platform) {
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shortUrl)}`;
        break;
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shortUrl)}`;
        break;
      case 'email':
        shareUrl = `mailto:?subject=Check out this link&body=${encodeURIComponent(text)}`;
        break;
      case 'telegram':
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(shortUrl)}&text=${encodeURIComponent('Check out this link')}`;
        break;
      default:
        return;
    }

    window.open(shareUrl, '_blank');
  };

  const handleRedirect = async () => {
    setRedirecting(true);
    setPasswordError('');

    try {
      const response = await axios.get(`${API_BASE}/urls/${shortCode}`);
      
      if (response.data.requiresPassword) {
        setShowPasswordModal(true);
        setRedirecting(false);
        return;
      }

      window.open(response.data.originalUrl, '_blank');
      setRedirecting(false);
    } catch (err) {
      if (err.response?.status === 410) {
        setError('This link has expired');
      } else {
        setError(err.response?.data?.error || 'Failed to redirect');
      }
      setRedirecting(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    const codeToVerify = passwordProtectedCode || shortCode;
    if (!codeToVerify) {
      setPasswordError('No code found');
      return;
    }

    try {
      const response = await axios.post(`${API_BASE}/urls/${codeToVerify}/verify`, {
        password: passwordInput
      });

      // Redirect to original URL (use window.location.href for direct access)
      if (passwordProtectedCode) {
        window.location.href = response.data.originalUrl;
      } else {
        window.open(response.data.originalUrl, '_blank');
      }
      setShowPasswordModal(false);
      setPasswordInput('');
      setPasswordProtectedCode(null);
    } catch (err) {
      setPasswordError(err.response?.data?.error || 'Invalid password');
    }
  };

  return (
    <div className="App">
      <div className="container">
        <header>
          <h1>🔗 URL Shortener</h1>
          <p>Shorten, customize, and share your links with advanced features</p>
        </header>

        <div className="main-content">
          <div className="shorten-form-container">
            <form onSubmit={handleShorten} className="shorten-form">
              <div className="form-group">
                <label htmlFor="originalUrl">Enter URL to Shorten</label>
                <input
                  type="url"
                  id="originalUrl"
                  value={originalUrl}
                  onChange={(e) => setOriginalUrl(e.target.value)}
                  placeholder="https://example.com/very/long/url"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="customAlias">Custom Alias (Optional)</label>
                <input
                  type="text"
                  id="customAlias"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  placeholder="my-custom-link"
                  pattern="[a-zA-Z0-9-_]+"
                  title="Only letters, numbers, hyphens, and underscores allowed"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="password">Password (Optional)</label>
                  <input
                    type="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Protect your link"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="expirationDays">Expires In (Days)</label>
                  <input
                    type="number"
                    id="expirationDays"
                    value={expirationDays}
                    onChange={(e) => setExpirationDays(e.target.value)}
                    placeholder="e.g., 7"
                    min="1"
                  />
                </div>
              </div>

              {error && <div className="error-message">{error}</div>}

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Shortening...' : 'Shorten URL'}
              </button>
            </form>
          </div>

          {shortUrl && (
            <div className="result-container">
              <div className="result-box">
                <h2>Your Shortened URL</h2>
                {shortUrl.includes('localhost') && (
                  <div className="network-warning">
                    ⚠️ QR code uses localhost. For phone access, use your network IP: <code>{window.location.hostname === 'localhost' ? 'http://YOUR_IP:5000' : `http://${window.location.hostname}:5000`}</code>
                  </div>
                )}
                <div className="short-url-display">
                  <input
                    type="text"
                    value={shortUrl}
                    readOnly
                    className="short-url-input"
                  />
                  <button onClick={handleCopy} className="btn-copy">
                    📋 Copy
                  </button>
                </div>

                <div className="qr-section">
                  <h3>QR Code</h3>
                  <div className="qr-code-wrapper">
                    <div id="qrcode-canvas">
                      <QRCodeSVG
                        value={shortUrl}
                        size={200}
                        level="M"
                        includeMargin={true}
                      />
                    </div>
                  </div>
                  <button onClick={handleDownloadQR} className="btn-download">
                    ⬇️ Download QR Code
                  </button>
                </div>

                <div className="share-section">
                  <h3>Share on</h3>
                  <div className="share-buttons">
                    <button onClick={() => handleShare('whatsapp')} className="share-btn whatsapp">
                      WhatsApp
                    </button>
                    <button onClick={() => handleShare('twitter')} className="share-btn twitter">
                      Twitter
                    </button>
                    <button onClick={() => handleShare('facebook')} className="share-btn facebook">
                      Facebook
                    </button>
                    <button onClick={() => handleShare('linkedin')} className="share-btn linkedin">
                      LinkedIn
                    </button>
                    <button onClick={() => handleShare('telegram')} className="share-btn telegram">
                      Telegram
                    </button>
                    <button onClick={() => handleShare('email')} className="share-btn email">
                      Email
                    </button>
                  </div>
                </div>

                <button onClick={handleRedirect} className="btn-test" disabled={redirecting}>
                  {redirecting ? 'Redirecting...' : '🔗 Test Link'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => {
          if (!passwordProtectedCode) {
            setShowPasswordModal(false);
          }
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Password Required</h2>
            <p style={{ marginBottom: '15px', color: '#666' }}>
              {passwordProtectedCode 
                ? `This link is password protected. Enter the password to continue.`
                : 'Enter password to access this link'}
            </p>
            <form onSubmit={handlePasswordSubmit}>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                autoFocus
                required
              />
              {passwordError && <div className="error-message">{passwordError}</div>}
              <div className="modal-buttons">
                <button type="submit" className="btn-primary">Verify & Continue</button>
                {!passwordProtectedCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordInput('');
                      setPasswordError('');
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

