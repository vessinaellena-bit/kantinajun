const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

console.clear();
console.log('\x1b[36m%s\x1b[0m', '=============================================================');
console.log('\x1b[32m\x1b[1m%s\x1b[0m', '  🍱 SISTEM KANTIN SEKOLAH — CLOUDFLARE TUNNEL ONLINE');
console.log('\x1b[36m%s\x1b[0m', '=============================================================');
console.log('  Memulai Server Kasir & Menghubungkan Cloudflare Tunnel...');
console.log('-------------------------------------------------------------\n');

// 1. Start Express Server
const serverPath = path.join(__dirname, 'server.js');
let expressProcess = null;

// Check if port 5000 is already active
const checkReq = http.get('http://localhost:5000/api/health', (res) => {
  console.log('✅ Server Express sudah aktif di port 5000');
  startCloudflared();
});

checkReq.on('error', () => {
  console.log('🚀 Menjalankan Server Express...');
  expressProcess = spawn('node', [serverPath], { cwd: __dirname, stdio: 'inherit' });
  setTimeout(startCloudflared, 2000);
});

// 2. Start Cloudflared Tunnel
function startCloudflared() {
  const cloudflaredPath = path.join(__dirname, '..', 'cloudflared.exe');
  
  if (!fs.existsSync(cloudflaredPath)) {
    console.error('❌ cloudflared.exe tidak ditemukan di:', cloudflaredPath);
    return;
  }

  console.log('⏳ Menghubungkan ke Jaringan Cloudflare Global...');

  const cf = spawn(cloudflaredPath, ['tunnel', '--url', 'http://localhost:5000'], {
    cwd: path.join(__dirname, '..')
  });

  let urlFound = false;

  cf.stderr.on('data', (data) => {
    const text = data.toString();
    
    // Look for trycloudflare.com URL
    const match = text.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);
    if (match && !urlFound) {
      urlFound = true;
      const publicUrl = match[0];
      const buyerUrl = `${publicUrl}?role=pembeli`;

      // Save public URL for poster-qr-meja.html
      fs.writeFileSync(path.join(__dirname, '..', 'active_tunnel.json'), JSON.stringify({
        tunnelUrl: publicUrl,
        buyerUrl: buyerUrl,
        updatedAt: new Date().toISOString()
      }, null, 2));

      console.log('\n\x1b[32m%s\x1b[0m', '=============================================================');
      console.log('\x1b[33m\x1b[1m%s\x1b[0m', '  🎉 CLOUDFLARE TUNNEL BERHASIL AKTIF (100% ONLINE)!');
      console.log('\x1b[32m%s\x1b[0m', '=============================================================');
      console.log('\x1b[1m%s\x1b[0m', '  📱 TAUTAN PEMBELI UNTUK HP (BISA DIBUKA DI MANA SAJA):');
      console.log('\x1b[36m\x1b[1m%s\x1b[0m', `  🌐 ${buyerUrl}`);
      console.log('\x1b[32m%s\x1b[0m', '-------------------------------------------------------------');
      console.log('\x1b[1m%s\x1b[0m', '  💻 AKSES KASIR ANDA (KOMPUTER / LAPTOP):');
      console.log('\x1b[32m%s\x1b[0m', `  👉 http://localhost:5000?role=penjual`);
      console.log('\x1b[32m%s\x1b[0m', '=============================================================');
      console.log('  💡 Siapa saja bisa buka link di atas menggunakan HP');
      console.log('     dengan Paket Data 4G/5G (Telkomsel/Indosat/XL/Tri/dll)');
      console.log('  💡 Tanpa perlu satu Wi-Fi & Bebas Error 503!');
      console.log('\x1b[32m%s\x1b[0m', '=============================================================\n');

      // Open cashier in browser
      const openCmd = process.platform === 'win32' ? 'start' : 'open';
      require('child_process').exec(`start http://localhost:5000?role=penjual`);
    }
  });

  cf.on('close', (code) => {
    console.log(`Cloudflare Tunnel ditutup (code: ${code})`);
  });
}
