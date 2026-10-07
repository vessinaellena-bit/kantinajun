const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Disable browser caching so mobile devices always get instant updates
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..'), { maxAge: 0, etag: false }));

// API Routes
app.use('/api/menu', require('./routes/menuRoutes'));
app.use('/api/transaksi', require('./routes/transaksiRoutes'));
app.use('/api/stok', require('./routes/stokRoutes'));
app.use('/api/siswa', require('./routes/siswaRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));

const os = require('os');

// Function to get local Wi-Fi / LAN IP addresses
function getLocalNetworkIPs() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push({ name, ip: net.address });
      }
    }
  }
  return ips;
}

// Health & Info check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Sistem Kantin Sekolah API Server is running!', networkIPs: getLocalNetworkIPs() });
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Start Server
if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(PORT, '0.0.0.0', () => {
    const networkIPs = getLocalNetworkIPs();
    console.log('\n======================================================');
    console.log('  🍱 SISTEM KANTIN SEKOLAH SERVER BERHASIL AKTIF!');
    console.log('======================================================');
    console.log(`  💻 Akses di Laptop/Komputer : http://localhost:${PORT}`);
    if (networkIPs.length > 0) {
      networkIPs.forEach(net => {
        console.log(`  📱 Akses di HP (Wi-Fi ${net.name}): http://${net.ip}:${PORT}`);
      });
    } else {
      console.log(`  📱 Akses di HP (Wi-Fi)      : http://192.168.1.45:${PORT}`);
    }
    console.log('======================================================');
    console.log('  💡 Pastikan HP & Komputer terhubung ke Wi-Fi yang sama.');
    console.log('======================================================\n');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`⚠️ Port ${PORT} sudah digunakan. Mencoba port 5050...`);
      const fallbackServer = app.listen(5050, '0.0.0.0', () => {
        console.log(`🚀 Server Kantin Sekolah aktif di: http://localhost:5050`);
      });
      fallbackServer.on('error', (e) => {
        console.error('❌ Gagal menjalankan server:', e.message);
      });
    } else {
      console.error('❌ Server error:', err.message);
    }
  });
}

module.exports = app;
