// ==========================================================
// SISTEM KANTIN SEKOLAH — SUPABASE CLOUD CLIENT & ADAPTER
// ==========================================================

const SUPABASE_STORAGE_URL_KEY = 'canteen_supabase_url';
const SUPABASE_STORAGE_ANON_KEY = 'canteen_supabase_key';

// Default Supabase Credentials (jika ingin di-hardcode) atau baca dari LocalStorage
const DEFAULT_SUPABASE_URL = 'https://pvslicfofcoxmeaxbpvn.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2c2xpY2ZvZmNveG1lYXhicHZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxMjY0NTUsImV4cCI6MjEwNTcwMjQ1NX0.mHSWvC-pYOQvOG-xBu4IGJHNyESXEP6u0wFR9mCgUr4';


let _supabaseClient = null;

/**
 * Mendapatkan konfigurasi Supabase saat ini (URL & Key)
 */
function getSupabaseConfig() {
  let url = localStorage.getItem(SUPABASE_STORAGE_URL_KEY);
  let key = localStorage.getItem(SUPABASE_STORAGE_ANON_KEY);

  // Jika belum diset atau masih menggunakan URL project lama, perbarui dengan DEFAULT
  if (!url || url.includes('hrxxrkucmnplnkglpjaf')) {
    url = DEFAULT_SUPABASE_URL;
    key = DEFAULT_SUPABASE_ANON_KEY;
    try {
      localStorage.setItem(SUPABASE_STORAGE_URL_KEY, url);
      localStorage.setItem(SUPABASE_STORAGE_ANON_KEY, key);
    } catch (e) {}
  }

  return { url: (url || DEFAULT_SUPABASE_URL || '').trim(), key: (key || DEFAULT_SUPABASE_ANON_KEY || '').trim() };
}

/**
 * Menyimpan konfigurasi Supabase ke LocalStorage
 */
function saveSupabaseConfig(url, key) {
  if (url) localStorage.setItem(SUPABASE_STORAGE_URL_KEY, url.trim());
  else localStorage.removeItem(SUPABASE_STORAGE_URL_KEY);

  if (key) localStorage.setItem(SUPABASE_STORAGE_ANON_KEY, key.trim());
  else localStorage.removeItem(SUPABASE_STORAGE_ANON_KEY);

  _supabaseClient = null; // Reset client instance
  return getSupabaseClient();
}

/**
 * Cek apakah kredensial Supabase sudah terisi
 */
function isSupabaseConfigured() {
  const { url, key } = getSupabaseConfig();
  return Boolean(url && key && url.startsWith('http'));
}

/**
 * Inisialisasi atau ambil instance Supabase Client
 */
function getSupabaseClient() {
  if (_supabaseClient) return _supabaseClient;
  const { url, key } = getSupabaseConfig();
  
  if (!url || !key || typeof window.supabase === 'undefined') {
    return null;
  }

  try {
    _supabaseClient = window.supabase.createClient(url, key, {
      auth: { persistSession: false },
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    });
    return _supabaseClient;
  } catch (err) {
    console.error('Gagal menginisialisasi Supabase Client:', err);
    return null;
  }
}

/**
 * Uji koneksi ke database Supabase
 */
async function testSupabaseConnection(customUrl, customKey) {
  try {
    let client = null;
    if (customUrl && customKey) {
      if (typeof window.supabase === 'undefined') {
        return { success: false, message: 'Library Supabase JS belum siap dimuat di browser.' };
      }
      client = window.supabase.createClient(customUrl.trim(), customKey.trim());
    } else {
      client = getSupabaseClient();
    }

    if (!client) {
      return { success: false, message: 'URL atau Anon Key Supabase belum diisi.' };
    }

    // Coba query sederhana ke tabel menu
    const { data, error } = await client.from('menu').select('id_menu').limit(1);
    if (error) {
      // Jika error karena tabel belum ada
      if (error.code === '42P01') {
        return {
          success: false,
          code: 'TABLE_NOT_FOUND',
          message: 'Koneksi berhasil, namun tabel database belum dibuat di Supabase! Harap jalankan SQL skema di SQL Editor Supabase.'
        };
      }
      return { success: false, message: error.message || 'Gagal tersambung ke database Supabase.' };
    }

    return { success: true, message: 'Koneksi ke Supabase Cloud Berhasil Aktif!' };
  } catch (err) {
    return { success: false, message: err.message || 'Terjadi kesalahan saat menguji koneksi.' };
  }
}

/**
 * Mengambil semua data dari Cloud Database Supabase
 */
async function fetchAllSupabaseData() {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase client belum dikonfigurasi');

  const [
    suppliersRes,
    menusRes,
    studentsRes,
    transactionsRes,
    detailsRes,
    paymentsRes,
    stocksRes,
    feedbacksRes
  ] = await Promise.all([
    client.from('supplier').select('*').order('nama_supplier', { ascending: true }),
    client.from('menu').select('*').order('nama_menu', { ascending: true }),
    client.from('siswa').select('*').order('nama', { ascending: true }),
    client.from('transaksi').select('*').order('tanggal', { ascending: false }),
    client.from('detail_transaksi').select('*'),
    client.from('pembayaran').select('*'),
    client.from('stok_log').select('*').order('tanggal', { ascending: false }),
    client.from('feedback').select('*').order('tanggal', { ascending: false })
  ]);

  if (menusRes.error) throw menusRes.error;
  if (studentsRes.error) throw studentsRes.error;
  if (suppliersRes.error) throw suppliersRes.error;
  if (transactionsRes.error) throw transactionsRes.error;
  if (stocksRes.error) throw stocksRes.error;
  if (feedbacksRes.error) throw feedbacksRes.error;

  const rawTrx = transactionsRes.data || [];
  const rawDetails = detailsRes.data || [];
  const rawPayments = paymentsRes.data || [];

  // Gabungkan items & pembayaran ke dalam objek transaksi untuk kemudahan frontend
  const fullTransactions = rawTrx.map((trx) => {
    const trxItems = rawDetails.filter((d) => d.id_transaksi === trx.id_transaksi);
    const trxPay = rawPayments.find((p) => p.id_transaksi === trx.id_transaksi);
    return {
      ...trx,
      status_transaksi: trx.status_transaksi === 'pending' ? 'menunggu_kasir' : trx.status_transaksi,
      items: trxItems,
      pembayaran: trxPay || {
        id_pembayaran: 'PAY-' + trx.id_transaksi,
        jumlah_bayar: trx.total_harga,
        kembalian: 0,
        metode: trx.metode_pembayaran,
        status: (trx.status_transaksi === 'selesai' || trx.metode_pembayaran === 'Saldo Siswa' || trx.metode_pembayaran === 'QRIS') ? 'lunas' : 'menunggu'
      }
    };
  });

  return {
    suppliers: suppliersRes.data || [],
    menus: menusRes.data || [],
    students: studentsRes.data || [],
    transactions: fullTransactions,
    stockLogs: stocksRes.data || [],
    feedbacks: feedbacksRes.data || []
  };
}

/**
 * Upload / Seed Data Awal ke Supabase jika tabel masih kosong
 */
async function seedInitialDataToSupabase(initialData) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase client belum dikonfigurasi');

  const { suppliers, menus, students, transactions, stockLogs, feedbacks } = initialData;

  // 1. Suppliers
  if (suppliers && suppliers.length > 0) {
    const { error } = await client.from('supplier').upsert(suppliers, { onConflict: 'id_supplier' });
    if (error) console.warn('Seed supplier error:', error.message);
  }

  // 2. Menus
  if (menus && menus.length > 0) {
    const cleanMenus = menus.map(m => ({
      id_menu: m.id_menu,
      nama_menu: m.nama_menu,
      kategori: m.kategori,
      subkategori: m.subkategori || 'Lainnya',
      harga: m.harga,
      stok: m.stok || 0,
      status: m.status || 'tersedia',
      deskripsi: m.deskripsi || '',
      gambar: m.gambar || '',
      id_supplier: m.id_supplier || null
    }));
    const { error } = await client.from('menu').upsert(cleanMenus, { onConflict: 'id_menu' });
    if (error) console.warn('Seed menu error:', error.message);
  }

  // 3. Siswa
  if (students && students.length > 0) {
    const cleanStudents = students.map(s => ({
      id_siswa: s.id_siswa,
      nama: s.nama,
      kelas: s.kelas,
      nomor_induk: s.nomor_induk,
      saldo: s.saldo || 0,
      pin: s.pin || '1234'
    }));
    const { error } = await client.from('siswa').upsert(cleanStudents, { onConflict: 'id_siswa' });
    if (error) console.warn('Seed siswa error:', error.message);
  }

  // 4. Transaksi & Detail & Pembayaran
  if (transactions && transactions.length > 0) {
    const trxRows = transactions.map(t => ({
      id_transaksi: t.id_transaksi,
      tanggal: t.tanggal,
      id_siswa: t.id_siswa || null,
      total_harga: t.total_harga,
      metode_pembayaran: t.metode_pembayaran,
      status_transaksi: t.status_transaksi || 'selesai',
      kasir_nama: t.kasir_nama || 'Kasir Utama',
      catatan: t.catatan || ''
    }));
    await client.from('transaksi').upsert(trxRows, { onConflict: 'id_transaksi' });

    // Details
    const detailRows = [];
    const paymentRows = [];
    transactions.forEach(t => {
      if (t.items) {
        t.items.forEach(it => {
          detailRows.push({
            id_detail: it.id_detail || ('DTL-' + Math.random().toString(36).substring(2, 9)),
            id_transaksi: t.id_transaksi,
            id_menu: it.id_menu,
            nama_menu: it.nama_menu,
            jumlah: it.jumlah,
            harga_satuan: it.harga_satuan,
            subtotal: it.subtotal
          });
        });
      }
      if (t.pembayaran) {
        paymentRows.push({
          id_pembayaran: t.pembayaran.id_pembayaran || ('PAY-' + t.id_transaksi),
          id_transaksi: t.id_transaksi,
          tanggal: t.tanggal,
          jumlah_bayar: t.pembayaran.jumlah_bayar || t.total_harga,
          kembalian: t.pembayaran.kembalian || 0,
          metode: t.metode_pembayaran,
          status: t.pembayaran.status || 'lunas'
        });
      }
    });

    if (detailRows.length > 0) {
      await client.from('detail_transaksi').upsert(detailRows, { onConflict: 'id_detail' });
    }
    if (paymentRows.length > 0) {
      await client.from('pembayaran').upsert(paymentRows, { onConflict: 'id_pembayaran' });
    }
  }

  // 5. Stock Logs
  if (stockLogs && stockLogs.length > 0) {
    const cleanStocks = stockLogs.map(st => ({
      id_stok: st.id_stok,
      id_menu: st.id_menu,
      tanggal: st.tanggal,
      jenis: st.jenis,
      jumlah: st.jumlah,
      keterangan: st.keterangan,
      id_supplier: st.id_supplier || null
    }));
    await client.from('stok_log').upsert(cleanStocks, { onConflict: 'id_stok' });
  }

  // 6. Feedbacks
  if (feedbacks && feedbacks.length > 0) {
    const cleanFeedbacks = feedbacks.map(f => ({
      id_feedback: f.id_feedback,
      id_menu: f.id_menu,
      id_siswa: f.id_siswa || null,
      rating: f.rating,
      komentar: f.komentar || '',
      tanggal: f.tanggal
    }));
    await client.from('feedback').upsert(cleanFeedbacks, { onConflict: 'id_feedback' });
  }

  return true;
}

window.CanteenSupabase = {
  getSupabaseConfig,
  saveSupabaseConfig,
  isSupabaseConfigured,
  getSupabaseClient,
  testSupabaseConnection,
  fetchAllSupabaseData,
  seedInitialDataToSupabase
};
