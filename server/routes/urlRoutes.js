const express = require('express');
const router = express.Router();
const { nanoid } = require('nanoid');
const bcrypt = require('bcryptjs');
const { dbOperations } = require('../database');
const { getBaseUrl } = require('../utils/getBaseUrl');

// Generate short URL
router.post('/shorten', async (req, res) => {
  try {
    const { originalUrl, customAlias, password, expirationDays } = req.body;

    if (!originalUrl) {
      return res.status(400).json({ error: 'Original URL is required' });
    }

    // Validate URL
    try {
      new URL(originalUrl);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    let shortCode = customAlias || nanoid(8);
    
    // Check if custom alias already exists
    if (customAlias) {
      const exists = await dbOperations.checkCodeExists(customAlias);
      if (exists) {
        return res.status(400).json({ error: 'Custom alias already exists' });
      }
    } else {
      // Ensure generated code doesn't exist
      let exists = await dbOperations.checkCodeExists(shortCode);
      while (exists) {
        shortCode = nanoid(8);
        exists = await dbOperations.checkCodeExists(shortCode);
      }
    }

    // Hash password if provided
    let passwordHash = null;
    if (password) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    // Calculate expiration timestamp
    let expiresAt = null;
    if (expirationDays && expirationDays > 0) {
      expiresAt = Date.now() + (expirationDays * 24 * 60 * 60 * 1000);
    }

    // Save to database
    await dbOperations.createUrl(shortCode, originalUrl, passwordHash, expiresAt);

    const baseUrl = getBaseUrl(req);
    const shortUrl = `${baseUrl}/${shortCode}`;

    res.json({
      shortUrl,
      shortCode,
      originalUrl,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null
    });
  } catch (error) {
    console.error('Error shortening URL:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Redirect to original URL
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const urlData = await dbOperations.getUrlByCode(code);

    if (!urlData) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    // Check expiration
    if (urlData.expires_at && Date.now() > urlData.expires_at) {
      return res.status(410).json({ error: 'This link has expired' });
    }

    // Increment click count
    await dbOperations.incrementClickCount(code);

    res.json({
      originalUrl: urlData.original_url,
      requiresPassword: !!urlData.password_hash,
      clickCount: urlData.click_count + 1
    });
  } catch (error) {
    console.error('Error retrieving URL:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Verify password and get original URL
router.post('/:code/verify', async (req, res) => {
  try {
    const { code } = req.params;
    const { password } = req.body;

    const urlData = await dbOperations.getUrlByCode(code);

    if (!urlData) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    // Check expiration
    if (urlData.expires_at && Date.now() > urlData.expires_at) {
      return res.status(410).json({ error: 'This link has expired' });
    }

    // Verify password
    if (urlData.password_hash) {
      if (!password) {
        return res.status(401).json({ error: 'Password required' });
      }
      const isValid = await bcrypt.compare(password, urlData.password_hash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid password' });
      }
    }

    res.json({
      originalUrl: urlData.original_url,
      clickCount: urlData.click_count
    });
  } catch (error) {
    console.error('Error verifying password:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get URL stats
router.get('/:code/stats', async (req, res) => {
  try {
    const { code } = req.params;
    const urlData = await dbOperations.getUrlByCode(code);

    if (!urlData) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    res.json({
      shortCode: urlData.short_code,
      clickCount: urlData.click_count,
      createdAt: new Date(urlData.created_at).toISOString(),
      expiresAt: urlData.expires_at ? new Date(urlData.expires_at).toISOString() : null,
      isExpired: urlData.expires_at ? Date.now() > urlData.expires_at : false
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

