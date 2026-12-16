// ==========================================================
// SISTEM KANTIN SEKOLAH (SCHOOL CANTEEN SYSTEM)
// Complete React 18 Application Core Logic & State Management
// ==========================================================

// --- AUTO-WIPE DUMMY MOCK DATA FROM BROWSER STORAGE IMMEDIATELY ---
(function cleanOldMockDataImmediately() {
  try {
    const savedMenus = localStorage.getItem('canteen_menus');
    if (savedMenus && (savedMenus.includes('MNU-001') || savedMenus.includes('Ayam Geprek') || savedMenus.includes('Es Jeruk') || savedMenus.includes('Nasi Goreng'))) {
      localStorage.removeItem('canteen_menus');
      localStorage.removeItem('canteen_transactions');
      localStorage.removeItem('canteen_stocks');
      localStorage.removeItem('canteen_feedbacks');
      localStorage.removeItem('canteen_suppliers');
    }
    if (localStorage.getItem('canteen_v3_wiped') !== 'true') {
      localStorage.removeItem('canteen_menus');
      localStorage.removeItem('canteen_transactions');
      localStorage.removeItem('canteen_stocks');
      localStorage.removeItem('canteen_feedbacks');
      localStorage.removeItem('canteen_suppliers');
      localStorage.removeItem('canteen_closings');
      localStorage.setItem('canteen_v3_wiped', 'true');
    }
  } catch (e) {
    console.error('Cache wipe error:', e);
  }
})();


const { useState, useEffect, useMemo, useRef } = React;

// --- INITIAL DATA (BERSIH / KOSONG DARI AWAL) ---
const INITIAL_SUPPLIERS = [];
const INITIAL_MENUS = [];
const INITIAL_STUDENTS = [];
const INITIAL_CLOSINGS = [];
const INITIAL_TRANSACTIONS = [];
const INITIAL_STOCKS = [];
const INITIAL_FEEDBACKS = [];

// --- KATEGORI & SUBKATEGORI MASTER DEFINITION ---
const CATEGORY_DEFINITIONS = {
  'Makanan Berat': {
    icon: '🍲',
    subcategories: ['Semua', 'Nasi & Lauk', 'Mie & Olahan', 'Soto & Kuah', 'Ayam & Daging', 'Lainnya']
  },
  'Makanan Ringan': {
    icon: '🥪',
    subcategories: ['Semua', 'Gorengan', 'Roti & Pastry', 'Keripik & Gurih', 'Camilan Manis', 'Lainnya']
  },
  'Minuman': {
    icon: '🥤',
    subcategories: ['Semua', 'Susu', 'Kopi', 'Air Putih', 'Teh', 'Jus & Buah', 'Lainnya']
  },
  'Paket Hemat': {
    icon: '🍱',
    subcategories: ['Semua', 'Paket Kenyang', 'Paket Hemat Pelajar', 'Paket Snack & Drink', 'Lainnya']
  }
};

// --- SOUND SYNTHESIZER UTILITY ---
const playSound = (type = 'click') => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'click') {
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'add') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.08); // E5
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === 'success') {
      // Fanfare chord
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.06);
        g.gain.setValueAtTime(0.07, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.35);
        o.start(now + i * 0.06);
        o.stop(now + i * 0.06 + 0.35);
      });
    }
  } catch (e) {
    // AudioContext blocked or not supported
  }
};

// --- NUMBER & DATE FORMATTERS ---
const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(number || 0);
};

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatFullDate = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
};

const formatTimeOnly = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatMonthYear = (yearMonthStr) => {
  if (!yearMonthStr) return '-';
  const [y, m] = yearMonthStr.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric'
  });
};

// ==========================================================
// MAIN COMPONENT: SchoolCanteenApp
// ==========================================================
function SchoolCanteenApp() {
  // One-time automatic cleanup to wipe old dummy data from browser cache
  try {
    if (localStorage.getItem('canteen_clean_slate_v2') !== 'true') {
      localStorage.removeItem('canteen_menus');
      localStorage.removeItem('canteen_students');
      localStorage.removeItem('canteen_suppliers');
      localStorage.removeItem('canteen_transactions');
      localStorage.removeItem('canteen_stocks');
      localStorage.removeItem('canteen_feedbacks');
      localStorage.removeItem('canteen_closings');
      localStorage.setItem('canteen_clean_slate_v2', 'true');
    }
  } catch (e) {}
  // Navigation
  const [activeTab, setActiveTab] = useState('pos'); // 'pos', 'excel_report', 'menu', 'stok', 'transaksi', 'laporan', 'siswa', 'supplier', 'feedback'
  
  // App State with LocalStorage Persistence
  const [menus, setMenus] = useState(() => {
    try {
      const saved = localStorage.getItem('canteen_menus');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some((m) => m.id_menu === 'MNU-001' || m.nama_menu?.includes('Ayam Geprek') || m.nama_menu?.includes('Nasi Goreng'))) {
          localStorage.removeItem('canteen_menus');
          return [];
        }
        return parsed;
      }
    } catch (e) {}
    return INITIAL_MENUS;
  });

  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem('canteen_students');
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [suppliers, setSuppliers] = useState(() => {
    const saved = localStorage.getItem('canteen_suppliers');
    return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
  });

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('canteen_transactions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some((t) => t.id_transaksi?.startsWith('TRX-20260901'))) {
          localStorage.removeItem('canteen_transactions');
          return [];
        }
        return parsed;
      }
    } catch (e) {}
    return INITIAL_TRANSACTIONS;
  });

  const [stockLogs, setStockLogs] = useState(() => {
    const saved = localStorage.getItem('canteen_stocks');
    return saved ? JSON.parse(saved) : INITIAL_STOCKS;
  });

  const [feedbacks, setFeedbacks] = useState(() => {
    const saved = localStorage.getItem('canteen_feedbacks');
    return saved ? JSON.parse(saved) : INITIAL_FEEDBACKS;
  });

  const [closings, setClosings] = useState(() => {
    const saved = localStorage.getItem('canteen_closings');
    return saved ? JSON.parse(saved) : INITIAL_CLOSINGS;
  });

  // Excel Spreadsheet & Closing Shift State
  const [excelActiveSheet, setExcelActiveSheet] = useState('harian'); // 'harian', 'bulanan', 'siswa', 'selisih'
  const [excelSelectedDate, setExcelSelectedDate] = useState('2026-09-28');
  const [excelSelectedMonth, setExcelSelectedMonth] = useState('2026-09');
  const [excelSelectedStudent, setExcelSelectedStudent] = useState('all');
  const [excelPaymentFilter, setExcelPaymentFilter] = useState('Semua');
  const [excelSearchQuery, setExcelSearchQuery] = useState('');
  const [excelStudentViewMode, setExcelStudentViewMode] = useState('cards'); // 'cards' (ledger) or 'matrix'

  // Closing Shift Modal State
  const [closingModal, setClosingModal] = useState({
    open: false,
    date: '2026-09-28',
    cashier: 'Ibu Kantin Siti',
    startingCash: 100000,
    denominations: { 100000: 0, 50000: 0, 20000: 0, 10000: 0, 5000: 0, 2000: 0, 1000: 0, coins: 0 },
    customPhysicalCash: '',
    note: ''
  });
  const [closingReceiptModal, setClosingReceiptModal] = useState(null);

  // Supabase Cloud State
  const [supabaseStatus, setSupabaseStatus] = useState(() => {
    return window.CanteenSupabase?.isSupabaseConfigured() ? 'connecting' : 'disconnected';
  });
  const [supabaseErrorMsg, setSupabaseErrorMsg] = useState('');
  const [supabaseConfigModal, setSupabaseConfigModal] = useState({
    open: false,
    url: '',
    key: '',
    testing: false,
    testResult: null
  });
  const [isSeedingSupabase, setIsSeedingSupabase] = useState(false);

  // Save changes to LocalStorage as cache/fallback
  useEffect(() => {
    localStorage.setItem('canteen_menus', JSON.stringify(menus));
  }, [menus]);

  useEffect(() => {
    localStorage.setItem('canteen_closings', JSON.stringify(closings));
  }, [closings]);

  useEffect(() => {
    localStorage.setItem('canteen_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('canteen_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('canteen_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('canteen_stocks', JSON.stringify(stockLogs));
  }, [stockLogs]);

  useEffect(() => {
    localStorage.setItem('canteen_feedbacks', JSON.stringify(feedbacks));
  }, [feedbacks]);

  // Toast System
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  };

  // Sync / Load data from Supabase Cloud
  const loadSupabaseData = async (showNotification = false) => {
    if (!window.CanteenSupabase || !window.CanteenSupabase.isSupabaseConfigured()) {
      setSupabaseStatus('disconnected');
      return;
    }

    setSupabaseStatus('connecting');
    try {
      const cloudData = await window.CanteenSupabase.fetchAllSupabaseData();
      if (cloudData.menus) setMenus(cloudData.menus);
      if (cloudData.students) setStudents(cloudData.students);
      if (cloudData.suppliers) setSuppliers(cloudData.suppliers);
      if (cloudData.transactions) setTransactions(cloudData.transactions);
      if (cloudData.stockLogs) setStockLogs(cloudData.stockLogs);
      if (cloudData.feedbacks) setFeedbacks(cloudData.feedbacks);

      setSupabaseStatus('connected');
      setSupabaseErrorMsg('');
      if (showNotification) showToast('Data tersinkronisasi dengan Supabase Cloud!', 'success');
    } catch (err) {
      console.error('Supabase fetch error:', err);
      setSupabaseStatus('error');
      setSupabaseErrorMsg(err.message || 'Gagal memuat data dari Supabase');
      if (showNotification) showToast(`Gagal sync Supabase: ${err.message}`, 'error');
    }
  };

  // On Mount: Connect to Supabase, Setup Realtime & Auto-Sync Polling
  useEffect(() => {
    if (window.CanteenSupabase && window.CanteenSupabase.isSupabaseConfigured()) {
      loadSupabaseData(false);

      // Auto-poll sync every 3.5 seconds for instant menu updates on all phones
      const pollTimer = setInterval(() => {
        loadSupabaseData(false);
      }, 3500);

      const client = window.CanteenSupabase.getSupabaseClient();
      let channel = null;
      if (client) {
        try {
          channel = client.channel('public:canteen_realtime')
            .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
              console.log('Realtime change event from Supabase:', payload);
              loadSupabaseData(false);
            })
            .subscribe();
        } catch (e) {
          console.warn('Realtime channel error:', e);
        }
      }

      return () => {
        clearInterval(pollTimer);
        if (channel && client) {
          client.removeChannel(channel);
        }
      };
    }
  }, []);

  // --- AUTH & MULTI-ROLE STATE (PENJUAL vs PEMBELI / SISWA / TAMU) ---
  const [currentUser, setCurrentUser] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const roleParam = params.get('role');
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (roleParam === 'penjual' || roleParam === 'kasir') {
      const sellerUser = {
        role: 'penjual',
        id_siswa: null,
        nama: 'Ibu Kantin Siti',
        kelas: 'Admin & Kasir Kantin',
        nomor_induk: 'ADM-001',
        foto: null,
        isGuest: false
      };
      try { localStorage.setItem('canteen_current_user', JSON.stringify(sellerUser)); } catch (e) {}
      return sellerUser;
    }

    if (roleParam === 'pembeli' || roleParam === 'order' || isMobile) {
      const saved = localStorage.getItem('canteen_current_user');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.role === 'pembeli') return parsed;
        } catch (e) {}
      }
      return {
        role: 'pembeli',
        id_siswa: null,
        nama: 'Pengunjung Kantin',
        kelas: 'Belum Terdaftar',
        nomor_induk: '-',
        foto: null,
        isGuest: true
      };
    }

    const saved = localStorage.getItem('canteen_current_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }

    return {
      role: 'penjual',
      id_siswa: null,
      nama: 'Ibu Kantin Siti',
      kelas: 'Admin & Kasir Kantin',
      nomor_induk: 'ADM-001',
      foto: null,
      isGuest: false
    };
  });

  const [loginModal, setLoginModal] = useState(false);
  const [accountModal, setAccountModal] = useState(false);
  const [mobileQrModal, setMobileQrModal] = useState(false);
  const [loginTab, setLoginTab] = useState('siswa'); // 'siswa', 'tamu', 'penjual', 'daftar'
  const [loginSearchQuery, setLoginSearchQuery] = useState('');
  const [customerActiveTab, setCustomerActiveTab] = useState('pesan'); // 'pesan', 'riwayat', 'kartu', 'ulasan'
  const [customerOrderType, setCustomerOrderType] = useState('Dine In'); // 'Dine In' | 'Takeaway'
  const [customerPaymentMethod, setCustomerPaymentMethod] = useState('Saldo Siswa'); // 'Saldo Siswa', 'QRIS', 'Tunai'
  const [customerOrderNote, setCustomerOrderNote] = useState('');
  const [mobileCartDrawerOpen, setMobileCartDrawerOpen] = useState(false);
  const [orderSuccessModal, setOrderSuccessModal] = useState(null);
  const [guestLoginForm, setGuestLoginForm] = useState({ nama: '', kelas: 'Umum / Tamu' });
  const [studentLoginCredentials, setStudentLoginCredentials] = useState({ identifier: '', pin: '' });
  const [newStudentForm, setNewStudentForm] = useState({ nama: '', nomor_induk: '', kelas: 'Kelas 1 SD', pin: '1234', saldo: 50000 });
  const [isRegisteringStudent, setIsRegisteringStudent] = useState(false);
  const [sellerPinInput, setSellerPinInput] = useState('');
  const [sellerNameInput, setSellerNameInput] = useState('Ibu Kantin Siti');

  // Save currentUser to LocalStorage
  useEffect(() => {
    localStorage.setItem('canteen_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  // Current logged in student helper
  const currentStudentData = useMemo(() => {
    if (!currentUser.id_siswa) return null;
    return students.find((s) => s.id_siswa === currentUser.id_siswa) || null;
  }, [students, currentUser]);

  // POS State
  const [cart, setCart] = useState([]);
  const [searchMenu, setSearchMenu] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedSubCategory, setSelectedSubCategory] = useState('Semua');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Tunai'); // 'Tunai', 'QRIS', 'Saldo Siswa'
  const [cashGiven, setCashGiven] = useState('');
  const [orderNote, setOrderNote] = useState('');

  // Modals State
  const [receiptModalTrx, setReceiptModalTrx] = useState(null);
  const [qrisModalData, setQrisModalData] = useState(null);
  const [menuModal, setMenuModal] = useState({ open: false, mode: 'create', data: null });
  const [modalCategory, setModalCategory] = useState('Makanan Berat');
  const [priceModal, setPriceModal] = useState({ open: false, menu: null, newPrice: '' });
  const [stockModal, setStockModal] = useState({ open: false, type: 'masuk', menuId: '', qty: 1, note: '', supplierId: '' });
  const [expiredModal, setExpiredModal] = useState({
    open: false,
    menuId: '',
    qty: 1,
    reason: 'Kadaluarsa (Expired Date Lewat)',
    customNote: '',
    autoMarkUnavailable: true
  });
  const [stockFilterType, setStockFilterType] = useState('Semua'); // 'Semua', 'masuk', 'keluar_biasa', 'expired'
  const [studentModal, setStudentModal] = useState({ open: false, mode: 'create', data: null });
  const [topupModal, setTopupModal] = useState({ open: false, student: null, amount: 20000 });
  const [supplierModal, setSupplierModal] = useState({ open: false, data: null });
  const [feedbackModal, setFeedbackModal] = useState({ open: false, menuId: '', studentId: '', rating: 5, comment: '' });
  const [trxDetailModal, setTrxDetailModal] = useState(null);

  // Cart Calculations
  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.harga * item.jumlah, 0);
  }, [cart]);

  const selectedStudent = useMemo(() => {
    return students.find((s) => s.id_siswa === selectedStudentId);
  }, [students, selectedStudentId]);

  const cashChange = useMemo(() => {
    if (paymentMethod !== 'Tunai') return 0;
    const given = Number(cashGiven) || 0;
    return Math.max(0, given - cartSubtotal);
  }, [paymentMethod, cashGiven, cartSubtotal]);

  // Main Categories list
  const mainCategories = ['Semua', 'Makanan Berat', 'Makanan Ringan', 'Minuman', 'Paket Hemat'];

  // Current Available Subcategories based on selected category
  const activeSubcategories = useMemo(() => {
    if (selectedCategory === 'Semua') {
      const set = new Set();
      menus.forEach((m) => {
        if (m.subkategori && m.subkategori !== 'Lainnya') set.add(m.subkategori);
      });
      return ['Semua', ...Array.from(set)];
    }
    return CATEGORY_DEFINITIONS[selectedCategory]?.subcategories || ['Semua'];
  }, [selectedCategory, menus]);

  // Filtered Menus for POS
  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      // Compatibility mapping
      const cat = (m.kategori === 'Minuman Segar' ? 'Minuman' : (m.kategori === 'Camilan/Snack' ? 'Makanan Ringan' : m.kategori));
      const matchCat = selectedCategory === 'Semua' || cat === selectedCategory || m.kategori === selectedCategory;
      const matchSubCat = selectedSubCategory === 'Semua' || m.subkategori === selectedSubCategory;
      const matchSearch = m.nama_menu.toLowerCase().includes(searchMenu.toLowerCase()) ||
                          (m.deskripsi && m.deskripsi.toLowerCase().includes(searchMenu.toLowerCase())) ||
                          (m.subkategori && m.subkategori.toLowerCase().includes(searchMenu.toLowerCase()));
      return matchCat && matchSubCat && matchSearch;
    });
  }, [menus, selectedCategory, selectedSubCategory, searchMenu]);

  // Rating maps
  const menuRatings = useMemo(() => {
    const map = {};
    menus.forEach((m) => {
      const fbs = feedbacks.filter((f) => f.id_menu === m.id_menu);
      if (fbs.length > 0) {
        const sum = fbs.reduce((acc, curr) => acc + curr.rating, 0);
        map[m.id_menu] = { avg: (sum / fbs.length).toFixed(1), count: fbs.length };
      } else {
        map[m.id_menu] = { avg: '5.0', count: 0 };
      }
    });
    return map;
  }, [menus, feedbacks]);

  // Low stock counter
  const lowStockCount = useMemo(() => {
    return menus.filter((m) => m.stok <= 5 || m.status === 'tidak').length;
  }, [menus]);

  // --- CART ACTIONS ---
  const addToCart = (menu) => {
    // Auth Guard: Pembeli wajib login / daftar akun sebelum bisa memesan
    if (currentUser.role === 'pembeli' && currentUser.isGuest) {
      playSound('click');
      showToast('⚠️ Silakan Masuk atau Buat Akun terlebih dahulu untuk memesan menu!', 'error');
      setLoginTab('daftar');
      setLoginModal(true);
      return;
    }

    if (menu.status !== 'tersedia' || menu.stok <= 0) {
      showToast(`Maaf, ${menu.nama_menu} sedang habis!`, 'error');
      return;
    }

    playSound('add');
    setCart((prev) => {
      const existing = prev.find((item) => item.id_menu === menu.id_menu);
      if (existing) {
        if (existing.jumlah >= menu.stok) {
          showToast(`Stok ${menu.nama_menu} hanya tersisa ${menu.stok}`, 'error');
          return prev;
        }
        return prev.map((item) =>
          item.id_menu === menu.id_menu ? { ...item, jumlah: item.jumlah + 1 } : item
        );
      }
      return [...prev, { ...menu, jumlah: 1 }];
    });
  };

  const updateCartQty = (id_menu, delta) => {
    if (currentUser.role === 'pembeli' && currentUser.isGuest) {
      showToast('⚠️ Silakan Masuk atau Buat Akun terlebih dahulu!', 'error');
      setLoginTab('daftar');
      setLoginModal(true);
      return;
    }
    playSound('click');
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.id_menu === id_menu) {
            const targetMenu = menus.find((m) => m.id_menu === id_menu);
            const newQty = item.jumlah + delta;
            if (newQty > (targetMenu ? targetMenu.stok : 99)) {
              showToast(`Stok tidak mencukupi!`, 'error');
              return item;
            }
            return { ...item, jumlah: newQty };
          }
          return item;
        })
        .filter((item) => item.jumlah > 0);
    });
  };

  const removeFromCart = (id_menu) => {
    playSound('click');
    setCart((prev) => prev.filter((item) => item.id_menu !== id_menu));
  };

  const clearCart = () => {
    playSound('click');
    setCart([]);
    setCashGiven('');
    setOrderNote('');
  };

  // --- AUTH & ROLE SWITCH HANDLERS ---
  const handleLoginAsStudent = (student) => {
    playSound('success');
    const userObj = {
      role: 'pembeli',
      id_siswa: student.id_siswa,
      nama: student.nama,
      kelas: student.kelas,
      nomor_induk: student.nomor_induk,
      foto: student.foto || null,
      isGuest: false
    };
    setCurrentUser(userObj);
    setSelectedStudentId(student.id_siswa);
    setCustomerPaymentMethod('Saldo Siswa');
    setLoginModal(false);
    showToast(`Selamat datang, ${student.nama}! Mode Pembeli aktif.`, 'success');
  };

  const handleLoginAsGuest = (nama, kelas) => {
    playSound('success');
    const guestName = (nama && nama.trim()) || `Tamu-${Math.floor(100 + Math.random() * 900)}`;
    const guestClass = (kelas && kelas.trim()) || 'Tamu / Umum';
    const userObj = {
      role: 'pembeli',
      id_siswa: null,
      nama: guestName,
      kelas: guestClass,
      nomor_induk: '-',
      foto: null,
      isGuest: true
    };
    setCurrentUser(userObj);
    setSelectedStudentId('');
    setCustomerPaymentMethod('QRIS');
    setLoginModal(false);
    showToast(`Masuk sebagai ${guestName}! Mode Pesan Mandiri aktif.`, 'success');
  };

  const handleLoginAsSeller = (pin, name) => {
    if (!pin || pin.trim() !== '1234') {
      showToast('PIN Kasir salah! (PIN Default: 1234)', 'error');
      return;
    }
    playSound('success');
    const userObj = {
      role: 'penjual',
      id_siswa: null,
      nama: name || 'Ibu Kantin Siti',
      kelas: 'Admin & Kasir Kantin',
      nomor_induk: 'ADM-001',
      foto: null,
      isGuest: false
    };
    setCurrentUser(userObj);
    setLoginModal(false);
    showToast('Mode Penjual / Kasir aktif!', 'success');
  };

  const handleLoginWithCredentials = (identifier, pin) => {
    if (!identifier || !identifier.trim()) {
      showToast('Masukkan NISN, No. HP, atau Nama Akun Anda!', 'error');
      return;
    }

    const cleanId = identifier.trim().toLowerCase();
    const targetStudent = students.find((s) =>
      (s.nomor_induk && s.nomor_induk.toLowerCase() === cleanId) ||
      (s.nama && s.nama.toLowerCase() === cleanId) ||
      (s.id_siswa && s.id_siswa.toLowerCase() === cleanId)
    );

    if (!targetStudent) {
      showToast('Akun tidak ditemukan! Silakan periksa kembali atau buat akun baru.', 'error');
      return;
    }

    if (!pin || !pin.trim()) {
      showToast('Silakan masukkan PIN / Password akun Anda!', 'error');
      return;
    }

    const expectedPin = targetStudent.pin || '1234';
    if (expectedPin !== pin.trim()) {
      showToast('PIN / Password salah! Silakan periksa kembali PIN Anda.', 'error');
      return;
    }

    handleLoginAsStudent(targetStudent);
    setStudentLoginCredentials({ identifier: '', pin: '' });
  };

  const handleLogoutCustomer = () => {
    playSound('click');
    localStorage.removeItem('canteen_current_user');
    setCurrentUser({
      role: 'pembeli',
      id_siswa: null,
      nama: 'Tamu / Pembeli',
      kelas: 'Umum',
      nomor_induk: '-',
      foto: null,
      isGuest: true
    });
    setCart([]);
    showToast('Anda telah keluar dari akun.', 'info');
  };

  const handleRegisterAndLoginStudent = async (studentData) => {
    const trimmedName = studentData.nama ? studentData.nama.trim() : '';
    const trimmedNoInduk = studentData.nomor_induk ? studentData.nomor_induk.trim() : '';

    if (!trimmedName) {
      showToast('Nama lengkap wajib diisi!', 'error');
      return;
    }
    if (!trimmedNoInduk) {
      showToast('NISN / No. WhatsApp wajib diisi!', 'error');
      return;
    }

    setIsRegisteringStudent(true);
    try {
      // 1. Cek Duplikasi di State Lokal
      const duplicateByName = students.find((s) =>
        s.nama && s.nama.trim().toLowerCase() === trimmedName.toLowerCase()
      );
      if (duplicateByName) {
        showToast(`Akun dengan nama "${duplicateByName.nama}" sudah terdaftar! Silakan langsung login.`, 'error');
        setStudentLoginCredentials({ identifier: duplicateByName.nomor_induk || duplicateByName.nama, pin: '' });
        setLoginTab('login_siswa');
        return;
      }

      const duplicateById = students.find((s) =>
        s.nomor_induk && s.nomor_induk.trim().toLowerCase() === trimmedNoInduk.toLowerCase()
      );
      if (duplicateById) {
        showToast(`NISN / No. WhatsApp "${trimmedNoInduk}" sudah terdaftar pada akun "${duplicateById.nama}"! Silakan login.`, 'error');
        setStudentLoginCredentials({ identifier: duplicateById.nomor_induk, pin: '' });
        setLoginTab('login_siswa');
        return;
      }

      const client = window.CanteenSupabase?.getSupabaseClient();
      const isCloud = client && window.CanteenSupabase?.isSupabaseConfigured();

      // 2. Cek Duplikasi di Supabase Cloud (jika terhubung)
      if (isCloud) {
        try {
          const { data: existingCloud } = await client
            .from('siswa')
            .select('id_siswa, nama, nomor_induk')
            .or(`nomor_induk.eq.${trimmedNoInduk},nama.ilike.${trimmedName}`)
            .limit(1);

          if (existingCloud && existingCloud.length > 0) {
            const match = existingCloud[0];
            showToast(`Akun "${match.nama}" (${match.nomor_induk}) sudah terdaftar di database! Silakan login.`, 'error');
            setStudentLoginCredentials({ identifier: match.nomor_induk || match.nama, pin: '' });
            setLoginTab('login_siswa');
            return;
          }
        } catch (checkErr) {
          console.warn('Cek duplikasi cloud siswa warning:', checkErr);
        }
      }

      const cleanPin = (studentData.pin && studentData.pin.trim()) || '1234';
      const id_siswa = 'SIS-' + Math.floor(1000 + Math.random() * 9000);
      const initialSaldo = studentData.saldo !== undefined && studentData.saldo !== '' ? Number(studentData.saldo) : 50000;

      // Data lengkap untuk UI frontend
      const newStudent = {
        id_siswa,
        nama: trimmedName,
        nomor_induk: trimmedNoInduk,
        kelas: (studentData.kelas && studentData.kelas.trim()) || 'Kelas 1 SD',
        saldo: initialSaldo,
        pin: cleanPin,
        status: 'aktif',
        foto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
        created_at: new Date().toISOString()
      };

      // Bersihkan payload khusus untuk database Supabase (hanya kolom yang valid di schema Postgres)
      const supabasePayload = {
        id_siswa: newStudent.id_siswa,
        nama: newStudent.nama,
        kelas: newStudent.kelas,
        nomor_induk: newStudent.nomor_induk,
        saldo: newStudent.saldo,
        pin: newStudent.pin
      };

      if (isCloud) {
        try {
          const { data: insertedData, error: insertError } = await client
            .from('siswa')
            .insert([supabasePayload])
            .select();

          if (insertError) {
            console.error('Supabase create student error:', insertError);
            showToast(`Gagal mendaftar ke server: ${insertError.message}`, 'error');
            return;
          }
          console.log('✅ Akun baru berhasil tersimpan langsung ke Cloud Supabase:', insertedData);
        } catch (err) {
          console.error('Supabase exception create student:', err);
          showToast(`Terjadi kesalahan koneksi server: ${err.message}`, 'error');
          return;
        }
      }

      // Update Local State & LocalStorage
      const updatedList = [newStudent, ...students.filter(s => s.id_siswa !== id_siswa)];
      setStudents(updatedList);
      try {
        localStorage.setItem('canteen_students', JSON.stringify(updatedList));
      } catch (e) {}

      // Auto-login & Aktifkan Mode Pembeli
      handleLoginAsStudent(newStudent);
      playSound('success');
      showToast(`🎉 Akun "${newStudent.nama}" berhasil dibuat & langsung terdaftar di sistem kasir!`, 'success');
    } finally {
      setIsRegisteringStudent(false);
    }
  };

  // --- CUSTOMER SELF-SERVICE CHECKOUT PROCESS ---
  const handleCustomerCheckout = () => {
    if (currentUser.isGuest) {
      showToast('⚠️ Silakan Masuk atau Buat Akun terlebih dahulu untuk menyelesaikan pesanan!', 'error');
      setLoginTab('daftar');
      setLoginModal(true);
      return;
    }

    if (cart.length === 0) {
      showToast('Keranjang belanja masih kosong! Pilih menu makanan terlebih dahulu.', 'error');
      return;
    }

    // Check Saldo Siswa
    if (customerPaymentMethod === 'Saldo Siswa') {
      if (currentUser.isGuest || !currentUser.id_siswa) {
        showToast('Tamu umum harus membayar via QRIS atau Tunai di Kasir!', 'error');
        return;
      }
      const activeStudent = students.find((s) => s.id_siswa === currentUser.id_siswa);
      const studentSaldo = activeStudent ? activeStudent.saldo : 0;
      if (studentSaldo < cartSubtotal) {
        showToast(`Saldo E-Kantin tidak mencukupi (Saldo: ${formatRupiah(studentSaldo)}). Silakan pilih QRIS atau Tunai di Kasir!`, 'error');
        return;
      }
    }

    if (customerPaymentMethod === 'QRIS') {
      setQrisModalData({
        amount: cartSubtotal,
        studentName: currentUser.nama,
        itemsCount: cart.reduce((sum, i) => sum + i.jumlah, 0),
        isCustomerSelfOrder: true
      });
      return;
    }

    executeCustomerFinishOrder();
  };

  const executeCustomerFinishOrder = async () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const id_transaksi = `TRX-${dateStr}-${randomSuffix}`;
    const id_pembayaran = `PAY-${dateStr}-${randomSuffix}`;
    const timestamp = new Date().toISOString();

    const todayDate = timestamp.slice(0, 10);
    const todayCount = transactions.filter((t) => t.tanggal.startsWith(todayDate)).length + 1;
    const queueNumber = `ANT-${todayCount.toString().padStart(2, '0')}`;

    const orderItems = cart.map((item, idx) => ({
      id_detail: `DTL-${randomSuffix}-${idx + 1}`,
      id_transaksi,
      id_menu: item.id_menu,
      nama_menu: item.nama_menu,
      jumlah: item.jumlah,
      harga_satuan: item.harga,
      subtotal: item.harga * item.jumlah
    }));

    const finalPayment = {
      id_pembayaran,
      id_transaksi,
      tanggal: timestamp,
      jumlah_bayar: cartSubtotal,
      kembalian: 0,
      metode: customerPaymentMethod,
      status: customerPaymentMethod === 'Tunai' ? 'menunggu' : 'lunas'
    };

    const newTransaction = {
      id_transaksi,
      tanggal: timestamp,
      id_siswa: currentUser.id_siswa || null,
      nama_siswa: currentUser.nama,
      kelas_siswa: currentUser.kelas,
      nomor_induk: currentUser.nomor_induk || '-',
      total_harga: cartSubtotal,
      metode_pembayaran: customerPaymentMethod,
      status_transaksi: customerPaymentMethod === 'Tunai' ? 'menunggu_kasir' : 'selesai',
      kasir_nama: 'Self-Service E-Kantin',
      tipe_pesanan: customerOrderType,
      nomor_antrean: queueNumber,
      catatan: customerOrderNote ? `[${customerOrderType.toUpperCase()}] ${customerOrderNote}` : `[${customerOrderType.toUpperCase()}]`,
      items: orderItems,
      pembayaran: finalPayment
    };

    // 1. Kurangi Stok Menu & Log
    const createdStockLogs = [];
    const updatedMenus = menus.map((m) => {
      const inCart = cart.find((c) => c.id_menu === m.id_menu);
      if (inCart) {
        const nextStok = Math.max(0, m.stok - inCart.jumlah);
        const logItem = {
          id_stok: `STK-${Math.floor(1000 + Math.random() * 9000)}`,
          id_menu: m.id_menu,
          tanggal: timestamp,
          jenis: 'keluar',
          jumlah: inCart.jumlah,
          keterangan: `Pesan Mandiri Pembeli (${queueNumber})`,
          id_supplier: m.id_supplier || null
        };
        createdStockLogs.push(logItem);
        return {
          ...m,
          stok: nextStok,
          status: nextStok === 0 ? 'tidak' : m.status
        };
      }
      return m;
    });

    const newStockLogs = [...createdStockLogs, ...stockLogs];

    // 2. Potong Saldo Siswa jika Saldo Siswa
    if (customerPaymentMethod === 'Saldo Siswa' && currentUser.id_siswa) {
      setStudents((prev) =>
        prev.map((s) => (s.id_siswa === currentUser.id_siswa ? { ...s, saldo: s.saldo - cartSubtotal } : s))
      );
    }

    // Update Local States
    setMenus(updatedMenus);
    setStockLogs(newStockLogs);
    setTransactions([newTransaction, ...transactions]);

    // Send to Supabase if connected
    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('transaksi').insert([{
          id_transaksi,
          tanggal: timestamp,
          id_siswa: currentUser.id_siswa || null,
          total_harga: cartSubtotal,
          metode_pembayaran: customerPaymentMethod,
          status_transaksi: customerPaymentMethod === 'Tunai' ? 'pending' : 'selesai',
          kasir_nama: 'Self-Service E-Kantin',
          catatan: newTransaction.catatan
        }]);

        await client.from('detail_transaksi').insert(orderItems);
        
        const cleanPaymentRow = {
          ...finalPayment,
          status: customerPaymentMethod === 'Tunai' ? 'pending' : 'lunas'
        };
        await client.from('pembayaran').insert([cleanPaymentRow]);

        if (createdStockLogs.length > 0) {
          await client.from('stok_log').insert(createdStockLogs);
        }

        for (const item of cart) {
          const target = updatedMenus.find((m) => m.id_menu === item.id_menu);
          if (target) {
            await client.from('menu').update({
              stok: target.stok,
              status: target.status,
              updated_at: timestamp
            }).eq('id_menu', target.id_menu);
          }
        }

        if (customerPaymentMethod === 'Saldo Siswa' && currentUser.id_siswa) {
          const activeS = students.find((s) => s.id_siswa === currentUser.id_siswa);
          const nextSaldo = Math.max(0, (activeS ? activeS.saldo : 0) - cartSubtotal);
          await client.from('siswa').update({ saldo: nextSaldo }).eq('id_siswa', currentUser.id_siswa);
        }
      } catch (err) {
        console.error('Gagal simpan pesanan mandiri ke Supabase:', err);
      }
    }

    // Sound & Notif
    playSound('success');
    showToast(`Pesanan Anda berhasil dibuat! Nomor Antrean: ${queueNumber}`, 'success');

    // Reset Form & Show Success Modal
    setOrderSuccessModal({
      trx: newTransaction,
      queueNumber
    });
    setCart([]);
    setCustomerOrderNote('');
    setMobileCartDrawerOpen(false);
    if (qrisModalData) setQrisModalData(null);
  };

  // --- LIVE ORDER STATUS UPDATER (KASIR & ANTRIAN) ---
  const handleUpdateOrderStatus = (id_transaksi, newStatus, newPaymentStatus = null) => {
    playSound('click');
    setTransactions((prev) =>
      prev.map((t) => {
        if (t.id_transaksi === id_transaksi) {
          const updated = {
            ...t,
            status_transaksi: newStatus,
            pembayaran: newPaymentStatus
              ? { ...t.pembayaran, status: newPaymentStatus }
              : t.pembayaran
          };
          return updated;
        }
        return t;
      })
    );

    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      const dbStatus = (newStatus === 'menunggu_kasir' || newStatus === 'diproses' || newStatus === 'siap_diambil') ? 'pending' : newStatus;
      client.from('transaksi').update({ status_transaksi: dbStatus }).eq('id_transaksi', id_transaksi);
      if (newPaymentStatus) {
        const dbPayStatus = newPaymentStatus === 'menunggu' ? 'pending' : newPaymentStatus;
        client.from('pembayaran').update({ status: dbPayStatus }).eq('id_transaksi', id_transaksi);
      }
    }

    showToast(`Status pesanan ${id_transaksi} diperbarui: ${newStatus.toUpperCase()}`, 'info');
  };

  // --- CHECKOUT PROCESS ---
  const handleCheckout = () => {
    if (cart.length === 0) {
      showToast('Keranjang belanja masih kosong!', 'error');
      return;
    }

    // Validasi Pembayaran
    if (paymentMethod === 'Saldo Siswa') {
      if (!selectedStudent) {
        showToast('Pilih data siswa terlebih dahulu untuk bayar dengan Saldo!', 'error');
        return;
      }
      if (selectedStudent.saldo < cartSubtotal) {
        showToast(`Saldo siswa tidak cukup (Saldo: ${formatRupiah(selectedStudent.saldo)})`, 'error');
        return;
      }
    }

    if (paymentMethod === 'Tunai') {
      const given = Number(cashGiven);
      if (!given || given < cartSubtotal) {
        showToast(`Uang tunai yang diberikan kurang dari total belanja!`, 'error');
        return;
      }
    }

    if (paymentMethod === 'QRIS') {
      // Trigger QRIS Modal simulation
      setQrisModalData({
        amount: cartSubtotal,
        studentName: selectedStudent ? selectedStudent.nama : 'Umum / Tamu',
        itemsCount: cart.reduce((sum, i) => sum + i.jumlah, 0)
      });
      return;
    }

    executeFinishOrder();
  };

  const executeFinishOrder = async () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const id_transaksi = `TRX-${dateStr}-${randomSuffix}`;
    const id_pembayaran = `PAY-${dateStr}-${randomSuffix}`;
    const timestamp = new Date().toISOString();

    const orderItems = cart.map((item, idx) => ({
      id_detail: `DTL-${randomSuffix}-${idx + 1}`,
      id_transaksi,
      id_menu: item.id_menu,
      nama_menu: item.nama_menu,
      jumlah: item.jumlah,
      harga_satuan: item.harga,
      subtotal: item.harga * item.jumlah
    }));

    const finalPayment = {
      id_pembayaran,
      id_transaksi,
      tanggal: timestamp,
      jumlah_bayar: paymentMethod === 'Tunai' ? (Number(cashGiven) || cartSubtotal) : cartSubtotal,
      kembalian: paymentMethod === 'Tunai' ? cashChange : 0,
      metode: paymentMethod,
      status: 'lunas'
    };

    const newTransaction = {
      id_transaksi,
      tanggal: timestamp,
      id_siswa: selectedStudentId || null,
      nama_siswa: selectedStudent ? selectedStudent.nama : 'Umum / Tamu',
      kelas_siswa: selectedStudent ? selectedStudent.kelas : '-',
      nomor_induk: selectedStudent ? selectedStudent.nomor_induk : '-',
      total_harga: cartSubtotal,
      metode_pembayaran: paymentMethod,
      status_transaksi: 'selesai',
      kasir_nama: 'Ibu Kantin Siti',
      catatan: orderNote || null,
      items: orderItems,
      pembayaran: finalPayment
    };

    // 1. Kurangi Stok Menu & Buat Log Stok Keluar
    const createdStockLogs = [];
    const updatedMenus = menus.map((m) => {
      const inCart = cart.find((c) => c.id_menu === m.id_menu);
      if (inCart) {
        const nextStok = Math.max(0, m.stok - inCart.jumlah);
        const logItem = {
          id_stok: `STK-${Math.floor(1000 + Math.random() * 9000)}`,
          id_menu: m.id_menu,
          tanggal: timestamp,
          jenis: 'keluar',
          jumlah: inCart.jumlah,
          keterangan: `Penjualan ${id_transaksi}`,
          id_supplier: m.id_supplier || null
        };
        createdStockLogs.push(logItem);
        return {
          ...m,
          stok: nextStok,
          status: nextStok === 0 ? 'tidak' : m.status
        };
      }
      return m;
    });

    const newStockLogs = [...createdStockLogs, ...stockLogs];

    // 2. Potong Saldo Siswa jika Saldo Siswa
    if (paymentMethod === 'Saldo Siswa' && selectedStudentId) {
      setStudents((prev) =>
        prev.map((s) => (s.id_siswa === selectedStudentId ? { ...s, saldo: s.saldo - cartSubtotal } : s))
      );
    }

    // Update Local States (Optimistic)
    setMenus(updatedMenus);
    setStockLogs(newStockLogs);
    setTransactions([newTransaction, ...transactions]);

    // Send to Supabase if connected
    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('transaksi').insert([{
          id_transaksi,
          tanggal: timestamp,
          id_siswa: selectedStudentId || null,
          total_harga: cartSubtotal,
          metode_pembayaran: paymentMethod,
          status_transaksi: 'selesai',
          kasir_nama: 'Ibu Kantin Siti',
          catatan: orderNote || null
        }]);

        await client.from('detail_transaksi').insert(orderItems);
        await client.from('pembayaran').insert([finalPayment]);

        if (createdStockLogs.length > 0) {
          await client.from('stok_log').insert(createdStockLogs);
        }

        for (const item of cart) {
          const target = updatedMenus.find(m => m.id_menu === item.id_menu);
          if (target) {
            await client.from('menu').update({
              stok: target.stok,
              status: target.status,
              updated_at: timestamp
            }).eq('id_menu', target.id_menu);
          }
        }

        if (paymentMethod === 'Saldo Siswa' && selectedStudentId && selectedStudent) {
          const nextSaldo = Math.max(0, selectedStudent.saldo - cartSubtotal);
          await client.from('siswa').update({ saldo: nextSaldo }).eq('id_siswa', selectedStudentId);
        }
      } catch (err) {
        console.error('Gagal simpan transaksi ke Supabase:', err);
      }
    }

    // Sound & Notif
    playSound('success');
    showToast(`Transaksi ${id_transaksi} Berhasil!`, 'success');

    // Reset Form & Show Receipt Modal
    setReceiptModalTrx(newTransaction);
    setCart([]);
    setCashGiven('');
    setOrderNote('');
    if (qrisModalData) setQrisModalData(null);
  };

  // --- CRUD MENU & HARGA ---
  const handleSaveMenu = async (menuData) => {
    const client = window.CanteenSupabase?.getSupabaseClient();
    const isCloud = client && window.CanteenSupabase?.isSupabaseConfigured();

    const cleanSupplierId = (menuData.id_supplier && menuData.id_supplier.trim()) ? menuData.id_supplier.trim() : null;

    if (menuModal.mode === 'create') {
      const id_menu = 'MNU-' + Math.floor(1000 + Math.random() * 9000);
      const newMenu = {
        ...menuData,
        id_menu,
        stok: Number(menuData.stok) || 0,
        harga: Number(menuData.harga) || 0,
        status: menuData.status || 'tersedia',
        id_supplier: cleanSupplierId
      };
      setMenus((prev) => [...prev, newMenu]);

      const initialStockLog = newMenu.stok > 0 ? {
        id_stok: 'STK-' + Math.floor(1000 + Math.random() * 9000),
        id_menu,
        tanggal: new Date().toISOString(),
        jenis: 'masuk',
        jumlah: newMenu.stok,
        keterangan: 'Stok Awal Menu Baru',
        id_supplier: cleanSupplierId
      } : null;

      if (initialStockLog) {
        setStockLogs((prev) => [initialStockLog, ...prev]);
      }

      if (isCloud) {
        try {
          const cloudMenuPayload = {
            id_menu: newMenu.id_menu,
            nama_menu: newMenu.nama_menu,
            kategori: newMenu.kategori || 'Makanan Berat',
            harga: Number(newMenu.harga) || 0,
            stok: Number(newMenu.stok) || 0,
            status: newMenu.status || 'tersedia',
            deskripsi: newMenu.deskripsi || '',
            gambar: newMenu.gambar || '',
            id_supplier: cleanSupplierId
          };
          const { error: insertErr } = await client.from('menu').insert([cloudMenuPayload]);
          if (insertErr) {
            console.error('Supabase create menu error:', insertErr);
          } else {
            console.log('✅ Menu synced to Supabase Cloud successfully:', cloudMenuPayload.nama_menu);
          }
          if (initialStockLog) {
            await client.from('stok_log').insert([initialStockLog]);
          }
        } catch (err) {
          console.error('Supabase create menu error:', err);
        }
      }
      showToast(`Menu "${newMenu.nama_menu}" berhasil ditambahkan & tersinkron ke HP pembeli!`, 'success');
    } else {
      const updatedMenu = {
        ...menuData,
        harga: Number(menuData.harga) || 0,
        stok: Number(menuData.stok) || 0,
        id_supplier: cleanSupplierId,
        updated_at: new Date().toISOString()
      };
      setMenus((prev) =>
        prev.map((m) =>
          m.id_menu === menuData.id_menu
            ? { ...m, ...updatedMenu }
            : m
        )
      );

      if (isCloud) {
        try {
          const cloudUpdatePayload = {
            nama_menu: updatedMenu.nama_menu,
            kategori: updatedMenu.kategori || 'Makanan Berat',
            harga: Number(updatedMenu.harga) || 0,
            stok: Number(updatedMenu.stok) || 0,
            status: updatedMenu.status || 'tersedia',
            deskripsi: updatedMenu.deskripsi || '',
            gambar: updatedMenu.gambar || '',
            id_supplier: cleanSupplierId,
            updated_at: new Date().toISOString()
          };
          await client.from('menu').update(cloudUpdatePayload).eq('id_menu', menuData.id_menu);
        } catch (err) {
          console.error('Supabase update menu error:', err);
        }
      }
      showToast(`Menu "${menuData.nama_menu}" berhasil diperbarui!`, 'success');
    }
    setMenuModal({ open: false, mode: 'create', data: null });
  };

  const handleUpdatePrice = async () => {
    if (!priceModal.menu || !priceModal.newPrice) return;
    const priceVal = Number(priceModal.newPrice);
    if (priceVal < 0) {
      showToast('Harga tidak boleh negatif', 'error');
      return;
    }
    setMenus(
      menus.map((m) => (m.id_menu === priceModal.menu.id_menu ? { ...m, harga: priceVal } : m))
    );

    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('menu').update({
          harga: priceVal,
          updated_at: new Date().toISOString()
        }).eq('id_menu', priceModal.menu.id_menu);
      } catch (err) {
        console.error('Supabase update price error:', err);
      }
    }

    showToast(`Harga "${priceModal.menu.nama_menu}" diubah jadi ${formatRupiah(priceVal)}`, 'success');
    setPriceModal({ open: false, menu: null, newPrice: '' });
  };

  const handleToggleMenuStatus = async (id_menu) => {
    playSound('click');
    const targetMenu = menus.find((m) => m.id_menu === id_menu);
    if (!targetMenu) return;
    const nextStatus = targetMenu.status === 'tersedia' ? 'tidak' : 'tersedia';

    setMenus(
      menus.map((m) => {
        if (m.id_menu === id_menu) {
          return { ...m, status: nextStatus };
        }
        return m;
      })
    );

    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('menu').update({
          status: nextStatus,
          updated_at: new Date().toISOString()
        }).eq('id_menu', id_menu);
      } catch (err) {
        console.error('Supabase toggle status error:', err);
      }
    }

    showToast(`Status "${targetMenu.nama_menu}" diubah jadi ${nextStatus.toUpperCase()}`, 'info');
  };

  const handleDeleteMenu = async (id_menu, nama_menu) => {
    if (window.confirm(`Yakin ingin menghapus menu "${nama_menu}"?`)) {
      setMenus(menus.filter((m) => m.id_menu !== id_menu));

      const client = window.CanteenSupabase?.getSupabaseClient();
      if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
        try {
          await client.from('menu').delete().eq('id_menu', id_menu);
        } catch (err) {
          console.error('Supabase delete menu error:', err);
        }
      }

      showToast(`Menu "${nama_menu}" berhasil dihapus`, 'info');
    }
  };

  // --- MUTASI STOK ---
  const handleSaveStockMutation = async () => {
    const { type, menuId, qty, note, supplierId } = stockModal;
    const quantity = parseInt(qty, 10);
    if (!menuId || !quantity || quantity <= 0) {
      showToast('Harap pilih menu dan masukkan jumlah stok yang valid!', 'error');
      return;
    }

    const targetMenu = menus.find((m) => m.id_menu === menuId);
    if (!targetMenu) return;

    if (type === 'keluar' && targetMenu.stok < quantity) {
      showToast(`Jumlah keluar melebihi stok yang ada (stok: ${targetMenu.stok})`, 'error');
      return;
    }

    const newStockLog = {
      id_stok: 'STK-' + Math.floor(1000 + Math.random() * 9000),
      id_menu: menuId,
      tanggal: new Date().toISOString(),
      jenis: type,
      jumlah: quantity,
      keterangan: note || (type === 'masuk' ? 'Restock Pasokan' : 'Penyesuaian Stok / Rusak'),
      id_supplier: supplierId || null
    };

    const updatedStok = type === 'masuk' ? targetMenu.stok + quantity : targetMenu.stok - quantity;
    const updatedStatus = updatedStok <= 0 ? 'tidak' : 'tersedia';

    setStockLogs([newStockLog, ...stockLogs]);
    setMenus(
      menus.map((m) => {
        if (m.id_menu === menuId) {
          return {
            ...m,
            stok: updatedStok,
            status: updatedStatus
          };
        }
        return m;
      })
    );

    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('stok_log').insert([newStockLog]);
        await client.from('menu').update({
          stok: updatedStok,
          status: updatedStatus,
          updated_at: new Date().toISOString()
        }).eq('id_menu', menuId);
      } catch (err) {
        console.error('Supabase stock mutation error:', err);
      }
    }

    playSound('success');
    showToast(`Berhasil mencatat stok ${type} (${quantity} porsi) untuk "${targetMenu.nama_menu}"`, 'success');
    setStockModal({ open: false, type: 'masuk', menuId: '', qty: 1, note: '', supplierId: '' });
  };

  // --- PENCATATAN BARANG KADALUARSA / RUSAK (AFKIR & WASTE) ---
  const handleSaveExpiredItem = async () => {
    const { menuId, qty, reason, customNote, autoMarkUnavailable } = expiredModal;
    const quantity = parseInt(qty, 10);

    if (!menuId) {
      showToast('Pilih menu/barang yang kadaluarsa atau rusak terlebih dahulu!', 'error');
      return;
    }

    const targetMenu = menus.find((m) => m.id_menu === menuId);
    if (!targetMenu) {
      showToast('Menu tidak ditemukan!', 'error');
      return;
    }

    if (!quantity || quantity <= 0) {
      showToast('Jumlah barang yang rusak/expired minimal 1 porsi!', 'error');
      return;
    }

    if (quantity > targetMenu.stok) {
      showToast(`Jumlah yang dibuang (${quantity}) melebihi stok yang ada (${targetMenu.stok} porsi)!`, 'error');
      return;
    }

    const lossValue = quantity * targetMenu.harga;
    const updatedStok = Math.max(0, targetMenu.stok - quantity);
    const updatedStatus = (updatedStok === 0 && autoMarkUnavailable) ? 'tidak' : targetMenu.status;
    const finalReason = reason === 'Lainnya (Tulis Manual)' && customNote ? customNote : `${reason}${customNote ? ' (' + customNote + ')' : ''}`;
    const logKeterangan = `[KADALUARSA/RUSAK] ${finalReason} | Kerugian: ${formatRupiah(lossValue)}`;

    const newStockLog = {
      id_stok: 'EXP-' + Math.floor(1000 + Math.random() * 9000),
      id_menu: menuId,
      tanggal: new Date().toISOString(),
      jenis: 'keluar',
      jumlah: quantity,
      keterangan: logKeterangan,
      id_supplier: targetMenu.id_supplier || null
    };

    // Update Local States
    const newStockLogs = [newStockLog, ...stockLogs];
    setStockLogs(newStockLogs);

    const updatedMenus = menus.map((m) => {
      if (m.id_menu === menuId) {
        return {
          ...m,
          stok: updatedStok,
          status: updatedStatus
        };
      }
      return m;
    });
    setMenus(updatedMenus);

    // Sync to Supabase Cloud
    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('stok_log').insert([newStockLog]);
        await client.from('menu').update({
          stok: updatedStok,
          status: updatedStatus,
          updated_at: new Date().toISOString()
        }).eq('id_menu', menuId);
      } catch (err) {
        console.error('Supabase save expired error:', err);
      }
    }

    playSound('click');
    showToast(`🗑️ ${quantity} porsi "${targetMenu.nama_menu}" dicatat sebagai Kadaluarsa/Rusak. Estimasi kerugian: ${formatRupiah(lossValue)}`, 'info');
    setExpiredModal({ open: false, menuId: '', qty: 1, reason: 'Kadaluarsa (Expired Date Lewat)', customNote: '', autoMarkUnavailable: true });
  };

  // --- SISWA & TOPUP ---
  const handleSaveStudent = async (studentData) => {
    const client = window.CanteenSupabase?.getSupabaseClient();
    const isCloud = client && window.CanteenSupabase?.isSupabaseConfigured();

    if (studentModal.mode === 'create') {
      const id_siswa = 'SIS-' + Math.floor(1000 + Math.random() * 9000);
      const newStudent = {
        ...studentData,
        id_siswa,
        saldo: Number(studentData.saldo) || 0
      };
      setStudents([...students, newStudent]);

      if (isCloud) {
        try {
          await client.from('siswa').insert([newStudent]);
        } catch (err) {
          console.error('Supabase save student error:', err);
        }
      }
      showToast(`Siswa "${newStudent.nama}" berhasil didaftarkan`, 'success');
    } else {
      const updated = { ...studentData, saldo: Number(studentData.saldo) };
      setStudents(
        students.map((s) => (s.id_siswa === studentData.id_siswa ? { ...s, ...updated } : s))
      );

      if (isCloud) {
        try {
          await client.from('siswa').update(updated).eq('id_siswa', studentData.id_siswa);
        } catch (err) {
          console.error('Supabase update student error:', err);
        }
      }
      showToast(`Data siswa "${studentData.nama}" diperbarui`, 'success');
    }
    setStudentModal({ open: false, mode: 'create', data: null });
  };

  const handleTopupBalance = async () => {
    if (!topupModal.student || !topupModal.amount) return;
    const nominal = Number(topupModal.amount);
    if (nominal <= 0) {
      showToast('Nominal topup harus lebih dari 0', 'error');
      return;
    }

    const newSaldo = topupModal.student.saldo + nominal;
    setStudents(
      students.map((s) =>
        s.id_siswa === topupModal.student.id_siswa ? { ...s, saldo: newSaldo } : s
      )
    );

    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('siswa').update({ saldo: newSaldo }).eq('id_siswa', topupModal.student.id_siswa);
      } catch (err) {
        console.error('Supabase topup error:', err);
      }
    }

    playSound('success');
    showToast(
      `Top-Up Saldo ${formatRupiah(nominal)} untuk ${topupModal.student.nama} berhasil!`,
      'success'
    );
    setTopupModal({ open: false, student: null, amount: 20000 });
  };

  // --- SUPPLIER ---
  const handleSaveSupplier = async (supData) => {
    const client = window.CanteenSupabase?.getSupabaseClient();
    const isCloud = client && window.CanteenSupabase?.isSupabaseConfigured();

    if (supData.id_supplier) {
      setSuppliers(suppliers.map((s) => (s.id_supplier === supData.id_supplier ? supData : s)));
      if (isCloud) {
        try {
          await client.from('supplier').update(supData).eq('id_supplier', supData.id_supplier);
        } catch (err) {
          console.error('Supabase update supplier error:', err);
        }
      }
      showToast(`Supplier "${supData.nama_supplier}" diperbarui`, 'success');
    } else {
      const id_supplier = 'SUP-' + Math.floor(1000 + Math.random() * 9000);
      const newSup = { ...supData, id_supplier };
      setSuppliers([...suppliers, newSup]);
      if (isCloud) {
        try {
          await client.from('supplier').insert([newSup]);
        } catch (err) {
          console.error('Supabase create supplier error:', err);
        }
      }
      showToast(`Supplier "${supData.nama_supplier}" berhasil ditambahkan`, 'success');
    }
    setSupplierModal({ open: false, data: null });
  };

  // --- FEEDBACK & RATING ---
  const handleSaveFeedback = async () => {
    if (!feedbackModal.menuId) {
      showToast('Pilih menu yang ingin diulas!', 'error');
      return;
    }
    const newFeedback = {
      id_feedback: 'FDB-' + Math.floor(1000 + Math.random() * 9000),
      id_menu: feedbackModal.menuId,
      id_siswa: feedbackModal.studentId || null,
      rating: Number(feedbackModal.rating),
      komentar: feedbackModal.comment || 'Makanan sangat lezat dan higienis!',
      tanggal: new Date().toISOString()
    };
    setFeedbacks([newFeedback, ...feedbacks]);

    const client = window.CanteenSupabase?.getSupabaseClient();
    if (client && window.CanteenSupabase?.isSupabaseConfigured()) {
      try {
        await client.from('feedback').insert([newFeedback]);
      } catch (err) {
        console.error('Supabase create feedback error:', err);
      }
    }

    playSound('success');
    showToast('Terima kasih! Ulasan & rating Anda telah tersimpan.', 'success');
    setFeedbackModal({ open: false, menuId: '', studentId: '', rating: 5, comment: '' });
  };

  // --- CLOSING SHIFT HANDLERS ---
  const openClosingModalForDate = (targetDate = null) => {
    const dStr = targetDate || excelSelectedDate || new Date().toISOString().slice(0, 10);
    const existing = closings.find((c) => c.tanggal === dStr);

    if (existing) {
      setClosingModal({
        open: true,
        date: existing.tanggal,
        cashier: existing.kasir_nama || 'Ibu Kantin Siti',
        startingCash: existing.modal_awal || 100000,
        denominations: existing.denominations || { 100000: 0, 50000: 0, 20000: 0, 10000: 0, 5000: 0, 2000: 0, 1000: 0, coins: 0 },
        customPhysicalCash: existing.total_uang_fisik ? String(existing.total_uang_fisik) : '',
        note: existing.catatan || ''
      });
    } else {
      setClosingModal({
        open: true,
        date: dStr,
        cashier: 'Ibu Kantin Siti',
        startingCash: 100000,
        denominations: { 100000: 0, 50000: 0, 20000: 0, 10000: 0, 5000: 0, 2000: 0, 1000: 0, coins: 0 },
        customPhysicalCash: '',
        note: ''
      });
    }
  };

  const handleSaveClosing = (closingData) => {
    const { date, cashier, startingCash, physicalCash, denominations, note } = closingData;
    
    // Calculate system sales for this date
    const dayTrx = transactions.filter((t) => t.tanggal.startsWith(date));
    const total_tunai_sistem = dayTrx.filter((t) => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0);
    const total_qris_sistem = dayTrx.filter((t) => t.metode_pembayaran === 'QRIS').reduce((s, t) => s + t.total_harga, 0);
    const total_saldo_sistem = dayTrx.filter((t) => t.metode_pembayaran === 'Saldo Siswa').reduce((s, t) => s + t.total_harga, 0);
    const total_omset_sistem = total_tunai_sistem + total_qris_sistem + total_saldo_sistem;
    
    const expected_in_drawer = Number(startingCash || 0) + total_tunai_sistem;
    const actual_physical = Number(physicalCash || 0);
    const selisih = actual_physical - expected_in_drawer;
    
    let status = 'pas';
    if (selisih > 0) status = 'lebih';
    else if (selisih < 0) status = 'kurang';

    const existingIdx = closings.findIndex((c) => c.tanggal === date);
    const dateCode = date.replace(/-/g, '');
    const newRecord = {
      id_closing: existingIdx >= 0 ? closings[existingIdx].id_closing : `CLS-${dateCode}-01`,
      tanggal: date,
      kasir_nama: cashier || 'Ibu Kantin Siti',
      modal_awal: Number(startingCash || 0),
      total_tunai_sistem,
      total_qris_sistem,
      total_saldo_sistem,
      total_omset_sistem,
      total_uang_fisik: actual_physical,
      selisih,
      status,
      catatan: note || (status === 'pas' ? 'Penutupan kasir pas / balance.' : (status === 'lebih' ? `Kelebihan kas ${formatRupiah(selisih)}` : `Kekurangan kas ${formatRupiah(Math.abs(selisih))}`)),
      denominations: denominations || {},
      created_at: new Date().toISOString()
    };

    let nextClosings = [];
    if (existingIdx >= 0) {
      nextClosings = [...closings];
      nextClosings[existingIdx] = newRecord;
    } else {
      nextClosings = [newRecord, ...closings];
    }

    setClosings(nextClosings);
    setClosingModal({ ...closingModal, open: false });
    playSound('success');
    showToast(`Berita acara tutup kasir tanggal ${formatFullDate(date)} berhasil disimpan! (${status.toUpperCase()})`, 'success');
    setClosingReceiptModal(newRecord);
  };

  const handleDeleteClosing = (id_closing) => {
    if (window.confirm('Hapus riwayat penutupan kasir ini?')) {
      setClosings(closings.filter((c) => c.id_closing !== id_closing));
      showToast('Riwayat closing kasir telah dihapus.', 'info');
    }
  };

  // --- EXPORT TO REAL EXCEL WORKBOOK (.XLSX) ---
  const handleExportExcelWorkbook = () => {
    if (typeof window.XLSX === 'undefined') {
      showToast('Library XLSX belum siap dimuat.', 'error');
      return;
    }

    try {
      const wb = window.XLSX.utils.book_new();

      // 1. SHEET 1: LAPORAN HARIAN (CLOSING KASIR)
      const dailyTrx = transactions.filter((t) => t.tanggal.startsWith(excelSelectedDate));
      const dailyClosing = closings.find((c) => c.tanggal === excelSelectedDate);
      const dailyRows = [
        ['LAPORAN PENJUALAN HARIAN KANTIN SEKOLAH (CLOSING TRANSAKSI)'],
        ['Tanggal Transaksi:', formatFullDate(excelSelectedDate), 'Status Kasir:', dailyClosing ? `TUTUP KASIR (${dailyClosing.status.toUpperCase()} ${dailyClosing.selisih !== 0 ? formatRupiah(dailyClosing.selisih) : ''})` : 'BELUM CLOSING'],
        ['Waktu Cetak:', new Date().toLocaleString('id-ID'), 'Kasir:', dailyClosing ? dailyClosing.kasir_nama : 'Ibu Kantin Siti'],
        [],
        ['No', 'Waktu Transaksi', 'ID Transaksi', 'Nama Pembeli / Siswa', 'Kelas / NIS', 'Rincian Menu & Qty', 'Harga Satuan (Rp)', 'Subtotal (Rp)', 'Total Belanja (Rp)', 'Metode Pembayaran', 'Nominal Bayar (Rp)', 'Kembalian (Rp)', 'Kasir', 'Catatan']
      ];

      let sumDailyBelanja = 0;
      let sumDailyTunai = 0;
      let sumDailyQris = 0;
      let sumDailySaldo = 0;
      let sumDailyKembalian = 0;

      dailyTrx.forEach((trx, idx) => {
        const student = students.find((s) => s.id_siswa === trx.id_siswa);
        const sName = trx.nama_siswa || (student ? student.nama : 'Umum / Tamu');
        const sClass = trx.kelas_siswa || (student ? `${student.kelas} (${student.nomor_induk})` : '-');
        const itemsDesc = (trx.items || []).map((i) => `${i.nama_menu} (${i.jumlah}x @Rp${i.harga_satuan})`).join(', ');
        const firstItem = (trx.items && trx.items[0]) ? trx.items[0] : { harga_satuan: trx.total_harga, subtotal: trx.total_harga };

        sumDailyBelanja += trx.total_harga;
        if (trx.metode_pembayaran === 'Tunai') sumDailyTunai += trx.total_harga;
        if (trx.metode_pembayaran === 'QRIS') sumDailyQris += trx.total_harga;
        if (trx.metode_pembayaran === 'Saldo Siswa') sumDailySaldo += trx.total_harga;
        sumDailyKembalian += (trx.pembayaran?.kembalian || 0);

        dailyRows.push([
          idx + 1,
          formatTimeOnly(trx.tanggal),
          trx.id_transaksi,
          sName,
          sClass,
          itemsDesc,
          firstItem.harga_satuan,
          firstItem.subtotal,
          trx.total_harga,
          trx.metode_pembayaran,
          trx.pembayaran?.jumlah_bayar || trx.total_harga,
          trx.pembayaran?.kembalian || 0,
          trx.kasir_nama || 'Ibu Kantin Siti',
          trx.catatan || '-'
        ]);
      });

      dailyRows.push([]);
      dailyRows.push([
        'TOTAL',
        `${dailyTrx.length} Transaksi`,
        '',
        '',
        '',
        '',
        '',
        '',
        sumDailyBelanja,
        `Tunai: ${sumDailyTunai} | QRIS: ${sumDailyQris} | Saldo: ${sumDailySaldo}`,
        '',
        sumDailyKembalian,
        '',
        ''
      ]);

      const wsDaily = window.XLSX.utils.aoa_to_sheet(dailyRows);
      window.XLSX.utils.book_append_sheet(wb, wsDaily, 'Laporan_Harian');

      // 2. SHEET 2: LAPORAN BULANAN (REKAP HARIAN)
      const [year, month] = excelSelectedMonth.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      const monthlyRows = [
        [`LAPORAN PENJUALAN BULANAN KANTIN SEKOLAH — ${formatMonthYear(excelSelectedMonth)}`],
        ['Periode Bulan:', excelSelectedMonth, 'Jumlah Hari:', daysInMonth, 'Tanggal Ekspor:', new Date().toLocaleDateString('id-ID')],
        [],
        ['No', 'Tanggal', 'Hari', 'Jumlah Transaksi', 'Total Item Terjual', 'Omset Tunai (Rp)', 'Omset QRIS (Rp)', 'Omset Saldo Siswa (Rp)', 'Total Omset Harian (Rp)', 'Status Closing', 'Selisih Kasir (Rp)', 'Kasir & Keterangan']
      ];

      let mSumTrx = 0;
      let mSumItems = 0;
      let mSumTunai = 0;
      let mSumQris = 0;
      let mSumSaldo = 0;
      let mSumTotal = 0;
      let mSumSelisih = 0;

      for (let day = 1; day <= daysInMonth; day++) {
        const dStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dateObj = new Date(year, month - 1, day);
        const dayName = dateObj.toLocaleDateString('id-ID', { weekday: 'long' });
        const dayTrx = transactions.filter((t) => t.tanggal.startsWith(dStr));
        const closing = closings.find((c) => c.tanggal === dStr);

        const dTrxCount = dayTrx.length;
        const dItemsCount = dayTrx.reduce((acc, t) => acc + (t.items ? t.items.reduce((s, i) => s + i.jumlah, 0) : 1), 0);
        const dTunai = dayTrx.filter((t) => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0);
        const dQris = dayTrx.filter((t) => t.metode_pembayaran === 'QRIS').reduce((s, t) => s + t.total_harga, 0);
        const dSaldo = dayTrx.filter((t) => t.metode_pembayaran === 'Saldo Siswa').reduce((s, t) => s + t.total_harga, 0);
        const dTotal = dTunai + dQris + dSaldo;
        const dSelisih = closing ? closing.selisih : 0;

        mSumTrx += dTrxCount;
        mSumItems += dItemsCount;
        mSumTunai += dTunai;
        mSumQris += dQris;
        mSumSaldo += dSaldo;
        mSumTotal += dTotal;
        mSumSelisih += dSelisih;

        monthlyRows.push([
          day,
          dStr,
          dayName,
          dTrxCount,
          dItemsCount,
          dTunai,
          dQris,
          dSaldo,
          dTotal,
          closing ? `Tutup Kasir (${closing.status.toUpperCase()})` : (dTrxCount > 0 ? 'Belum Closing' : '-'),
          closing ? dSelisih : '-',
          closing ? `${closing.kasir_nama}: ${closing.catatan}` : '-'
        ]);
      }

      monthlyRows.push([]);
      monthlyRows.push([
        'TOTAL BULAN INI',
        '',
        '',
        mSumTrx,
        mSumItems,
        mSumTunai,
        mSumQris,
        mSumSaldo,
        mSumTotal,
        '',
        mSumSelisih,
        ''
      ]);

      const wsMonthly = window.XLSX.utils.aoa_to_sheet(monthlyRows);
      window.XLSX.utils.book_append_sheet(wb, wsMonthly, 'Laporan_Bulanan');

      // 3. SHEET 3: REKAPITULASI PEMBELI & SISWA BERJEJER KRONOLOGIS
      const studentRows = [
        ['REKAPITULASI RIWAYAT PEMBELIAN SISWA & PEMBELI KANTIN (BERJEJER KRONOLOGIS)'],
        ['Periode Bulan:', formatMonthYear(excelSelectedMonth), 'Kantin Sekolah Terpadu'],
        [],
        ['No', 'ID Siswa', 'Nama Siswa / Pembeli', 'Kelas', 'Nomor Induk (NIS)', 'Tanggal Pembelian', 'Bulan & Tahun', 'Jam Transaksi', 'Menu Yang Dibeli & Qty', 'Total Belanja (Rp)', 'Metode Pembayaran', 'Sisa Saldo E-Kantin Saat Ini (Rp)']
      ];

      let sIdx = 1;
      students.forEach((st) => {
        const sTrx = transactions.filter((t) => t.id_siswa === st.id_siswa);
        if (sTrx.length > 0) {
          sTrx.sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
          sTrx.forEach((trx) => {
            const dObj = new Date(trx.tanggal);
            const tglStr = dObj.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
            const blnThn = dObj.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
            const jamStr = formatTimeOnly(trx.tanggal);
            const itemsStr = (trx.items || []).map((i) => `${i.nama_menu} (${i.jumlah}x)`).join(', ');

            studentRows.push([
              sIdx++,
              st.id_siswa,
              st.nama,
              st.kelas,
              st.nomor_induk,
              tglStr,
              blnThn,
              jamStr,
              itemsStr,
              trx.total_harga,
              trx.metode_pembayaran,
              st.saldo
            ]);
          });
          studentRows.push([]); // blank separator
        }
      });

      const wsStudent = window.XLSX.utils.aoa_to_sheet(studentRows);
      window.XLSX.utils.book_append_sheet(wb, wsStudent, 'Rekap_Per_Siswa');

      // 4. SHEET 4: REKONSILIASI KAS (SELISIH KURANG / LEBIH)
      const reconRows = [
        ['REKONSILIASI KAS & AUDIT SELISIH TUTUP KASIR (KURANG / LEBIH)'],
        ['Kantin Sekolah', '', 'Tanggal Rekonsiliasi:', new Date().toLocaleString('id-ID')],
        [],
        ['No', 'ID Closing', 'Tanggal Closing', 'Kasir Bertugas', 'Modal Awal Kasir (Rp)', 'Penjualan Tunai Sistem (Rp)', 'Seharusnya Di Laci (Rp)', 'Uang Fisik Aktual (Rp)', 'Selisih Kasir (Rp)', 'Status Selisih', 'Keterangan / Alasan Selisih']
      ];

      closings.forEach((c, idx) => {
        const expected = (c.modal_awal || 0) + (c.total_tunai_sistem || 0);
        reconRows.push([
          idx + 1,
          c.id_closing,
          formatFullDate(c.tanggal),
          c.kasir_nama,
          c.modal_awal || 0,
          c.total_tunai_sistem || 0,
          expected,
          c.total_uang_fisik || 0,
          c.selisih || 0,
          c.status ? c.status.toUpperCase() : 'PAS',
          c.catatan || '-'
        ]);
      });

      const wsRecon = window.XLSX.utils.aoa_to_sheet(reconRows);
      window.XLSX.utils.book_append_sheet(wb, wsRecon, 'Rekonsiliasi_Selisih_Kas');

      // Download file
      const fileName = `Laporan_Excel_Kantin_Sekolah_${excelSelectedMonth}_${Date.now()}.xlsx`;
      window.XLSX.writeFile(wb, fileName);
      showToast(`File Excel multi-sheet "${fileName}" berhasil diunduh!`, 'success');
      playSound('success');
    } catch (err) {
      console.error('Export Excel error:', err);
      showToast(`Gagal ekspor Excel: ${err.message}`, 'error');
    }
  };

  const handleExportCurrentSheetCSV = () => {
    handleExportCSV();
  };

  // --- RESET TO SEED DATA ---
  const handleResetData = () => {
    if (window.confirm('Kosongkan seluruh data kantin (hapus semua transaksi, menu, siswa, dan stok)?')) {
      try {
        localStorage.clear();
        localStorage.setItem('canteen_clean_slate_v2', 'true');
      } catch (e) {}
      setMenus([]);
      setStudents([]);
      setSuppliers([]);
      setTransactions([]);
      setStockLogs([]);
      setFeedbacks([]);
      setClosings([]);
      setCart([]);
      showToast('Seluruh data kantin berhasil dikosongkan!', 'info');
    }
  };

  // --- EXPORT TO CSV ---
  const handleExportCSV = () => {
    const headers = ['ID Transaksi', 'Tanggal', 'Siswa', 'Kelas', 'Total Harga', 'Metode Pembayaran', 'Status'];
    const rows = transactions.map((t) => [
      t.id_transaksi,
      t.tanggal,
      `"${t.nama_siswa || 'Umum'}"`,
      `"${t.kelas_siswa || '-'}"`,
      t.total_harga,
      t.metode_pembayaran,
      t.status_transaksi
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Kantin_Sekolah_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Laporan CSV berhasil diunduh!', 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-slate-950">
      

      {/* ========================================================== */}
      {/* --- CUSTOMER (PEMBELI / SISWA / TAMU) VIEW --- */}
      {/* ========================================================== */}
      {currentUser.role === 'pembeli' ? (
        <div className="flex-1 flex flex-col pb-32 lg:pb-8">
          
          {/* --- CUSTOMER TOP HEADER --- */}
          <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between shadow-xl">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-slate-950 font-black text-xl">
                🍱
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-base sm:text-lg font-black tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                    E-Kantin Pintar
                  </h1>
                </div>
                <p className="text-[11px] text-slate-400 hidden sm:block">
                  Pesan makanan & minuman higienis langsung dari HP Anda
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 sm:space-x-3">
              {/* User Profile Pill */}
              <div
                onClick={() => {
                  playSound('click');
                  if (currentUser.isGuest) {
                    setLoginTab('daftar');
                    setLoginModal(true);
                  } else {
                    setAccountModal(true);
                  }
                }}
                className="cursor-pointer flex items-center space-x-2 px-3 py-1.5 rounded-2xl bg-slate-800/90 hover:bg-slate-700/80 border border-slate-700 transition shadow-inner text-left"
                title="Klik untuk info akun / login"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-slate-950 font-black text-xs shadow">
                  {currentUser.isGuest ? '👤' : (currentUser.nama ? currentUser.nama.charAt(0).toUpperCase() : '🎓')}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200 leading-tight flex items-center space-x-1">
                    <span className="truncate max-w-[80px] xs:max-w-[120px] sm:max-w-[150px]">{currentUser.nama}</span>
                    <span className="text-[10px] text-slate-400">▾</span>
                  </div>
                  <div className="text-[10px] text-emerald-400 font-semibold leading-tight">
                    {currentUser.isGuest ? 'Masuk / Daftar Akun' : `Saldo: ${formatRupiah(currentStudentData?.saldo || 0)}`}
                  </div>
                </div>
              </div>

              {!currentUser.isGuest && (
                <button
                  onClick={handleLogoutCustomer}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 text-slate-400 border border-slate-700 transition text-xs font-bold"
                  title="Keluar dari akun Anda"
                >
                  🚪 Keluar
                </button>
              )}

              {/* Buka di HP Button */}
              <button
                onClick={() => { playSound('click'); setMobileQrModal(true); }}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/50 text-teal-300 font-bold text-xs transition shadow-sm"
                title="Buka Aplikasi ini di HP Anda"
              >
                <span>📱</span>
                <span className="hidden sm:inline">Buka di HP</span>
              </button>

              {/* Desktop Only: Masuk Kasir POS PIN Button */}
              <button
                onClick={() => {
                  playSound('click');
                  setLoginTab('penjual');
                  setLoginModal(true);
                }}
                className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold text-xs transition shadow-sm"
                title="Buka Dashboard Kasir POS (Memerlukan PIN Kasir 1234)"
              >
                <span>🔐</span>
                <span>Masuk Kasir POS</span>
              </button>



              {/* Cart Button */}
              <button
                onClick={() => { playSound('click'); setMobileCartDrawerOpen(true); }}
                className="relative px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black transition shadow-lg shadow-emerald-500/30 flex items-center space-x-1.5 border border-emerald-300/40 active:scale-95 cursor-pointer"
                title="Buka Keranjang Belanja"
              >
                <span className="text-base">🛒</span>
                <span className="text-xs font-black">
                  {cart.reduce((s, i) => s + i.jumlah, 0) > 0
                    ? `${cart.reduce((s, i) => s + i.jumlah, 0)} Item`
                    : 'Keranjang'}
                </span>
                {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] flex items-center justify-center shadow-lg border-2 border-slate-900 animate-bounce">
                    {cart.reduce((s, i) => s + i.jumlah, 0)}
                  </span>
                )}
              </button>
            </div>
          </header>

          {/* --- CUSTOMER NAVIGATION TABS --- */}
          <nav className="bg-slate-900 border-b border-slate-800 px-4 sm:px-6 py-2 flex items-center space-x-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'pesan', label: '🍱 Pesan Menu', desc: 'Katalog Makanan & Minuman' },
              {
                id: 'riwayat',
                label: '📜 Riwayat Pesanan Saya',
                desc: 'Status & E-Struk',
                badge: transactions.filter((t) => (currentUser.id_siswa && t.id_siswa === currentUser.id_siswa) || t.nama_siswa === currentUser.nama).length
              },
              { id: 'kartu', label: '💳 Kartu E-Kantin Saya', desc: 'Kartu Siswa & Sisa Saldo' },
              { id: 'ulasan', label: '⭐ Rating & Ulasan', desc: 'Review Menu' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { playSound('click'); setCustomerActiveTab(tab.id); }}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                  customerActiveTab === tab.id
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    customerActiveTab === tab.id ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* --- CUSTOMER MAIN BODY CONTENT --- */}
          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            
            {/* 1. CUSTOMER TAB: PESAN MENU (SELF-SERVICE POS) */}
            {customerActiveTab === 'pesan' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left: Food Catalog (8 cols on desktop) */}
                <div className="lg:col-span-8 space-y-4">
                  
                  {/* Auth Gate Banner for Unregistered Users */}
                  {currentUser.isGuest && (
                    <div className="glass-panel p-4 sm:p-5 rounded-2xl border-2 border-emerald-500/50 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 shadow-xl space-y-3 animate-fade-in">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center space-x-3">
                          <span className="text-3xl">👋</span>
                          <div>
                            <h3 className="font-black text-sm sm:text-base text-slate-100">Selamat Datang di E-Kantin Sekolah!</h3>
                            <p className="text-xs text-slate-400">Silakan Buat Akun atau Masuk Akun Anda untuk mulai memesan makanan.</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => { playSound('click'); setLoginTab('daftar'); setLoginModal(true); }}
                            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition"
                          >
                            📝 Buat Akun Baru
                          </button>
                          <button
                            onClick={() => { playSound('click'); setLoginTab('login_siswa'); setLoginModal(true); }}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition"
                          >
                            🔑 Masuk Akun
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Greeting & Search Header */}
                  <div className="glass-panel p-4 sm:p-5 rounded-2xl space-y-3.5 shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base sm:text-lg font-black text-slate-100 flex items-center space-x-2">
                          <span>👋 Hai, {currentUser.isGuest ? 'Pengunjung Kantin' : currentUser.nama}!</span>
                        </h2>
                        <p className="text-xs text-slate-400">
                          {currentUser.isGuest
                            ? 'Daftar akun untuk mendapatkan saldo E-Kantin & memesan makanan favorit.'
                            : 'Pilih menu favoritmu, tambahkan ke keranjang, dan pesan dengan mudah.'}
                        </p>
                      </div>

                      {/* Student Balance Quick Chip */}
                      {!currentUser.isGuest && (
                        <div className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center space-x-2">
                          <span>💳 Saldo E-Kantin:</span>
                          <span className="font-extrabold text-emerald-400">{formatRupiah(currentStudentData?.saldo || 0)}</span>
                        </div>
                      )}
                    </div>

                    {/* Search Bar */}
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm">
                        🔍
                      </span>
                      <input
                        type="text"
                        placeholder="Cari makanan, minuman, snack, kopi..."
                        value={searchMenu}
                        onChange={(e) => setSearchMenu(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 focus:border-emerald-500 focus:outline-none text-sm text-slate-100 placeholder-slate-500 transition"
                      />
                      {searchMenu && (
                        <button
                          onClick={() => setSearchMenu('')}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Main Categories */}
                    <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pt-1">
                      {mainCategories.map((cat) => (
                        <button
                          key={cat}
                          onClick={() => {
                            playSound('click');
                            setSelectedCategory(cat);
                            setSelectedSubCategory('Semua');
                          }}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                            selectedCategory === cat
                              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                              : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60'
                          }`}
                        >
                          {cat === 'Semua' ? '🍽️ Semua Menu' : `${CATEGORY_DEFINITIONS[cat]?.icon || '📦'} ${cat}`}
                        </button>
                      ))}
                    </div>

                    {/* Subcategories Filter Chips */}
                    {activeSubcategories.length > 1 && (
                      <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pt-0.5 border-t border-slate-800/80">
                        {activeSubcategories.map((sub) => (
                          <button
                            key={sub}
                            onClick={() => {
                              playSound('click');
                              setSelectedSubCategory(sub);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap ${
                              selectedSubCategory === sub
                                ? 'bg-teal-500/20 text-teal-300 border border-teal-500/50'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                            }`}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Menu Catalog Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-3 gap-3.5 sm:gap-4">
                    {filteredMenus.map((menu) => {
                      const inCart = cart.find((c) => c.id_menu === menu.id_menu);
                      const ratingInfo = menuRatings[menu.id_menu] || { avg: '5.0', count: 0 };
                      const isAvailable = menu.status === 'tersedia' && menu.stok > 0;

                      return (
                        <div
                          key={menu.id_menu}
                          className={`glass-card rounded-2xl overflow-hidden flex flex-col justify-between border transition group ${
                            !isAvailable ? 'opacity-60 grayscale-[0.3]' : ''
                          }`}
                        >
                          <div>
                            {/* Product Image */}
                            <div className="relative h-32 sm:h-36 bg-slate-900 overflow-hidden">
                              <img
                                src={menu.gambar || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'}
                                alt={menu.nama_menu}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                loading="lazy"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>

                              {/* Category Tag */}
                              <div className="absolute top-2 left-2">
                                <span className="px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm text-[10px] font-bold text-slate-300 border border-slate-700/60">
                                  {menu.subkategori || menu.kategori}
                                </span>
                              </div>

                              {/* Stock Badge */}
                              <div className="absolute top-2 right-2">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black backdrop-blur-sm shadow ${
                                  !isAvailable
                                    ? 'bg-rose-950/90 text-rose-300 border border-rose-700/60'
                                    : menu.stok <= 5
                                    ? 'bg-amber-950/90 text-amber-300 border border-amber-700/60 animate-pulse'
                                    : 'bg-emerald-950/90 text-emerald-300 border border-emerald-700/60'
                                }`}>
                                  {!isAvailable ? 'Habis' : `Stok: ${menu.stok}`}
                                </span>
                              </div>

                              {/* Rating & Price Pill */}
                              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                                <span className="text-xs font-extrabold text-emerald-400 bg-slate-950/85 px-2 py-0.5 rounded-lg border border-emerald-500/40">
                                  {formatRupiah(menu.harga)}
                                </span>
                                <span className="text-[10px] font-bold text-amber-300 bg-slate-950/85 px-1.5 py-0.5 rounded-lg border border-amber-500/40 flex items-center space-x-0.5">
                                  <span>⭐</span>
                                  <span>{ratingInfo.avg}</span>
                                </span>
                              </div>
                            </div>

                            {/* Menu Info */}
                            <div className="p-3 space-y-1">
                              <h3 className="font-bold text-xs sm:text-sm text-slate-100 line-clamp-1 leading-snug" title={menu.nama_menu}>
                                {menu.nama_menu}
                              </h3>
                              <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                                {menu.deskripsi || 'Menu kantin lezat dan higienis.'}
                              </p>
                            </div>
                          </div>

                          {/* Cart Action Button / Stepper */}
                          <div className="p-3 pt-0">
                            {!isAvailable ? (
                              <button
                                disabled
                                className="w-full py-2 rounded-xl bg-slate-800 text-slate-500 text-xs font-bold cursor-not-allowed"
                              >
                                Stok Habis
                              </button>
                            ) : inCart ? (
                              <div className="flex items-center justify-between bg-slate-900 border border-emerald-500/50 rounded-xl p-1 shadow-sm">
                                <button
                                  onClick={() => updateCartQty(menu.id_menu, -1)}
                                  className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-black text-sm flex items-center justify-center transition"
                                >
                                  -
                                </button>
                                <span className="text-xs font-black text-emerald-300 px-2">
                                  {inCart.jumlah} di Keranjang
                                </span>
                                <button
                                  onClick={() => updateCartQty(menu.id_menu, 1)}
                                  className="w-7 h-7 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center transition"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => addToCart(menu)}
                                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition shadow-md shadow-emerald-500/20 flex items-center justify-center space-x-1.5"
                              >
                                <span>+</span>
                                <span>Pesan Menu</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {filteredMenus.length === 0 && (
                    <div className="text-center py-12 glass-panel rounded-2xl space-y-2">
                      <div className="text-4xl">🔍</div>
                      <div className="text-sm font-bold text-slate-300">Menu tidak ditemukan</div>
                      <div className="text-xs text-slate-500">Coba ganti kata kunci pencarian atau kategori filter</div>
                    </div>
                  )}
                </div>

                {/* Right: Order Checkout Panel (Desktop/Tablet 4 cols) */}
                <div className="hidden lg:block lg:col-span-4 sticky top-20">
                  <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
                    
                    {/* Header Cart */}
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">🛒</span>
                        <h3 className="font-extrabold text-sm text-slate-100">Pesanan Anda</h3>
                      </div>
                      {cart.length > 0 && (
                        <button
                          onClick={clearCart}
                          className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold"
                        >
                          Kosongkan
                        </button>
                      )}
                    </div>

                    {/* Order Type Toggle (Dine In vs Takeaway) */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                        Tipe Pesanan
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => { playSound('click'); setCustomerOrderType('Dine In'); }}
                          className={`py-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center space-x-1.5 border ${
                            customerOrderType === 'Dine In'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          <span>🍽️</span>
                          <span>Makan di Sini</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { playSound('click'); setCustomerOrderType('Takeaway'); }}
                          className={`py-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center space-x-1.5 border ${
                            customerOrderType === 'Takeaway'
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          <span>🛍️</span>
                          <span>Bungkus</span>
                        </button>
                      </div>
                    </div>

                    {/* Cart Items List */}
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {cart.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 space-y-1">
                          <div className="text-3xl">🧺</div>
                          <div className="text-xs font-semibold">Keranjang masih kosong</div>
                          <div className="text-[10px]">Klik tombol "+ Pesan Menu" untuk memilih</div>
                        </div>
                      ) : (
                        cart.map((item) => (
                          <div
                            key={item.id_menu}
                            className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs"
                          >
                            <div className="space-y-0.5 flex-1 pr-2">
                              <div className="font-bold text-slate-200 line-clamp-1">{item.nama_menu}</div>
                              <div className="text-[10px] text-slate-400">{formatRupiah(item.harga)} / porsi</div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <div className="flex items-center space-x-1 bg-slate-950 px-1.5 py-0.5 rounded-lg border border-slate-800">
                                <button
                                  onClick={() => updateCartQty(item.id_menu, -1)}
                                  className="w-5 h-5 rounded text-emerald-400 font-bold hover:bg-slate-800 text-xs"
                                >
                                  -
                                </button>
                                <span className="font-black text-slate-100 text-xs w-4 text-center">
                                  {item.jumlah}
                                </span>
                                <button
                                  onClick={() => updateCartQty(item.id_menu, 1)}
                                  className="w-5 h-5 rounded text-emerald-400 font-bold hover:bg-slate-800 text-xs"
                                >
                                  +
                                </button>
                              </div>
                              <span className="font-extrabold text-emerald-400 w-16 text-right">
                                {formatRupiah(item.harga * item.jumlah)}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Order Notes */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-300">
                        Catatan Khusus (Opsional)
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Es sedikit, jangan pedas, sendok 2..."
                        value={customerOrderNote}
                        onChange={(e) => setCustomerOrderNote(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700/80 focus:border-emerald-500 focus:outline-none text-xs text-slate-100 placeholder-slate-500"
                      />
                    </div>

                    {/* Payment Method Selector */}
                    <div className="space-y-2 pt-1 border-t border-slate-800">
                      <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                        Metode Pembayaran
                      </label>
                      
                      <div className="space-y-1.5">
                        {/* 1. Saldo Siswa */}
                        <div
                          onClick={() => {
                            playSound('click');
                            setCustomerPaymentMethod('Saldo Siswa');
                          }}
                          className={`p-2.5 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                            customerPaymentMethod === 'Saldo Siswa'
                              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 shadow-sm'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="text-base">💳</span>
                            <div>
                              <div className="font-bold leading-tight">Saldo E-Kantin Siswa</div>
                              <div className="text-[10px] text-slate-400">
                                {currentUser.isGuest ? 'Hanya untuk Siswa terdaftar' : `Sisa Saldo: ${formatRupiah(currentStudentData?.saldo || 0)}`}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs">{customerPaymentMethod === 'Saldo Siswa' ? '🟢' : '⚪'}</span>
                        </div>

                        {/* 2. QRIS Dinamis */}
                        <div
                          onClick={() => {
                            playSound('click');
                            setCustomerPaymentMethod('QRIS');
                          }}
                          className={`p-2.5 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                            customerPaymentMethod === 'QRIS'
                              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 shadow-sm'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="text-base">📱</span>
                            <div>
                              <div className="font-bold leading-tight">QRIS Dinamis</div>
                              <div className="text-[10px] text-slate-400">Scan via GoPay, OVO, Dana, BCA, dll</div>
                            </div>
                          </div>
                          <span className="text-xs">{customerPaymentMethod === 'QRIS' ? '🟢' : '⚪'}</span>
                        </div>

                        {/* 3. Bayar Tunai Kasir */}
                        <div
                          onClick={() => {
                            playSound('click');
                            setCustomerPaymentMethod('Tunai');
                          }}
                          className={`p-2.5 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                            customerPaymentMethod === 'Tunai'
                              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 shadow-sm'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="text-base">💵</span>
                            <div>
                              <div className="font-bold leading-tight">Bayar Tunai di Kasir</div>
                              <div className="text-[10px] text-slate-400">Dapat No. Antrean & bayar saat ambil</div>
                            </div>
                          </div>
                          <span className="text-xs">{customerPaymentMethod === 'Tunai' ? '🟢' : '⚪'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Price Summary */}
                    <div className="border-t border-slate-800 pt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Total ({cart.reduce((s, i) => s + i.jumlah, 0)} Item):</span>
                        <span className="font-semibold text-slate-200">{formatRupiah(cartSubtotal)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400 text-[11px]">
                        <span>Biaya Layanan:</span>
                        <span className="text-emerald-400 font-bold">Gratis (Rp 0)</span>
                      </div>
                      <div className="flex justify-between text-sm font-extrabold text-slate-100 pt-1 border-t border-slate-800/80">
                        <span>Total Tagihan:</span>
                        <span className="text-emerald-400 text-base font-black">{formatRupiah(cartSubtotal)}</span>
                      </div>
                    </div>

                    {/* Checkout Button */}
                    <button
                      onClick={handleCustomerCheckout}
                      disabled={cart.length === 0}
                      className={`w-full py-3.5 rounded-xl font-black text-sm transition shadow-lg flex items-center justify-center space-x-2 ${
                        cart.length === 0
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/25 active:scale-[0.98]'
                      }`}
                    >
                      <span>🚀</span>
                      <span>Pesan Sekarang • {formatRupiah(cartSubtotal)}</span>
                    </button>

                  </div>
                </div>

              </div>
            )}

            {/* 2. CUSTOMER TAB: RIWAYAT PESANAN SAYA */}
            {customerActiveTab === 'riwayat' && (
              <div className="space-y-4 max-w-4xl mx-auto">
                <div className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-100 flex items-center space-x-2">
                      <span>📜 Riwayat Pesanan Anda</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Daftar pesanan makanan & minuman yang pernah Anda pesan di kantin sekolah.
                    </p>
                  </div>
                  <button
                    onClick={() => setCustomerActiveTab('pesan')}
                    className="self-start sm:self-auto px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition flex items-center space-x-1.5"
                  >
                    <span>+</span>
                    <span>Pesan Menu Baru</span>
                  </button>
                </div>

                {/* Auth Gate if Guest */}
                {currentUser.isGuest ? (
                  <div className="glass-panel p-10 rounded-2xl text-center space-y-4 max-w-md mx-auto shadow-xl">
                    <div className="w-16 h-16 mx-auto rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-3xl">
                      🔒
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-extrabold text-base text-slate-100">Riwayat Pesanan Terkunci</h3>
                      <p className="text-xs text-slate-400">
                        Silakan Masuk atau Buat Akun terlebih dahulu untuk melihat antrean dan struk pesanan Anda.
                      </p>
                    </div>
                    <div className="flex justify-center space-x-2">
                      <button
                        onClick={() => { playSound('click'); setLoginTab('daftar'); setLoginModal(true); }}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition"
                      >
                        📝 Buat Akun Baru
                      </button>
                      <button
                        onClick={() => { playSound('click'); setLoginTab('login_siswa'); setLoginModal(true); }}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition"
                      >
                        🔑 Masuk Akun
                      </button>
                    </div>
                  </div>
                ) : (
                (() => {
                  const myOrders = transactions.filter((t) =>
                    (currentUser.id_siswa && t.id_siswa === currentUser.id_siswa) ||
                    t.nama_siswa === currentUser.nama
                  );

                  if (myOrders.length === 0) {
                    return (
                      <div className="glass-panel p-12 rounded-2xl text-center space-y-3">
                        <div className="text-5xl">🍽️</div>
                        <div className="text-base font-bold text-slate-300">Belum Ada Riwayat Pesanan</div>
                        <p className="text-xs text-slate-500 max-w-md mx-auto">
                          Anda belum pernah melakukan pemesanan. Yuk pesan menu favorit Anda sekarang!
                        </p>
                        <button
                          onClick={() => setCustomerActiveTab('pesan')}
                          className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20"
                        >
                          Buka Menu Kantin 🍱
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3.5">
                      {myOrders.map((order) => (
                        <div
                          key={order.id_transaksi}
                          className="glass-card p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-3 hover:border-emerald-500/40 transition shadow-md"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b border-slate-800 gap-2">
                            <div className="flex items-center space-x-2.5">
                              <span className="text-xl">
                                {order.catatan?.includes('BUNGKUS') ? '🛍️' : '🍽️'}
                              </span>
                              <div>
                                <div className="text-xs font-bold text-slate-200 flex items-center space-x-2">
                                  <span>{order.id_transaksi}</span>
                                  {order.nomor_antrean && (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-400 font-black text-[10px] border border-emerald-800">
                                      {order.nomor_antrean}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400">{formatDate(order.tanggal)}</div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                order.status_transaksi === 'selesai'
                                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                                  : 'bg-amber-950 text-amber-300 border border-amber-700/60 animate-pulse'
                              }`}>
                                {order.status_transaksi === 'selesai' ? '✅ Lunas / Selesai' : '⏳ Menunggu Kasir'}
                              </span>
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                                {order.metode_pembayaran}
                              </span>
                            </div>
                          </div>

                          {/* Items Breakdown */}
                          <div className="space-y-1.5 py-1">
                            {order.items && order.items.map((it, idx) => (
                              <div key={idx} className="flex justify-between text-xs text-slate-300">
                                <span>{it.jumlah}x {it.nama_menu}</span>
                                <span className="font-semibold text-slate-400">{formatRupiah(it.subtotal)}</span>
                              </div>
                            ))}
                          </div>

                          {/* Order Note */}
                          {order.catatan && (
                            <div className="p-2 rounded-lg bg-slate-950/60 text-[11px] text-slate-400 italic border border-slate-800/80">
                              <b>Catatan:</b> {order.catatan}
                            </div>
                          )}

                          {/* Bottom Total & Actions */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                            <div>
                              <span className="text-[10px] text-slate-400">Total Pembayaran:</span>
                              <div className="text-sm font-black text-emerald-400">{formatRupiah(order.total_harga)}</div>
                            </div>

                            <button
                              onClick={() => {
                                playSound('click');
                                setReceiptModalTrx(order);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition flex items-center space-x-1.5"
                            >
                              <span>🧾</span>
                              <span>Lihat / Cetak Struk</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })())}
              </div>
            )}

            {/* 3. CUSTOMER TAB: KARTU E-KANTIN SAYA */}
            {customerActiveTab === 'kartu' && (
              <div className="space-y-6 max-w-3xl mx-auto">
                
                {/* Auth Gate if Guest */}
                {currentUser.isGuest ? (
                  <div className="glass-panel p-10 rounded-2xl text-center space-y-4 max-w-md mx-auto shadow-xl">
                    <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-3xl">
                      💳
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-extrabold text-base text-slate-100">Kartu E-Kantin Belum Aktif</h3>
                      <p className="text-xs text-slate-400">
                        Buat akun siswa sekarang untuk mengaktifkan kartu pintar digital dan saldo E-Kantin Anda!
                      </p>
                    </div>
                    <button
                      onClick={() => { playSound('click'); setLoginTab('daftar'); setLoginModal(true); }}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20"
                    >
                      ✨ Buat Akun & Dapatkan Kartu Siswa
                    </button>
                  </div>
                ) : currentStudentData ? (
                  <div className="student-virtual-card p-6 sm:p-8 text-white space-y-6 shadow-2xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-3xl">🍱</span>
                        <div>
                          <div className="font-black text-sm tracking-wider uppercase">SMART E-KANTIN CARD</div>
                          <div className="text-[10px] text-emerald-200">Kartu Pembayaran Digital Siswa</div>
                        </div>
                      </div>
                      <div className="w-10 h-7 rounded bg-amber-400/80 border border-amber-300 flex items-center justify-center font-bold text-[9px] text-slate-950 shadow">
                        CHIP
                      </div>
                    </div>

                    <div className="pt-2">
                      <div className="text-[11px] text-emerald-200 font-medium">Sisa Saldo Aktif</div>
                      <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                        {formatRupiah(currentStudentData.saldo)}
                      </div>
                    </div>

                    <div className="flex items-end justify-between pt-2">
                      <div className="space-y-1">
                        <div className="font-extrabold text-base tracking-wide uppercase">{currentStudentData.nama}</div>
                        <div className="text-xs text-emerald-200 font-mono flex items-center space-x-2">
                          <span>NIS: {currentStudentData.nomor_induk}</span>
                          <span>•</span>
                          <span>Kelas: {currentStudentData.kelas}</span>
                        </div>
                      </div>

                      {/* QR Code for Student ID */}
                      <div className="bg-white p-1.5 rounded-xl shadow-md">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=SISWA-${currentStudentData.id_siswa}`}
                          alt="QR Siswa"
                          className="w-14 h-14 object-contain rounded"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="glass-panel p-8 rounded-2xl text-center space-y-4">
                    <div className="text-5xl">👤</div>
                    <h3 className="text-lg font-bold text-slate-200">Anda Masuk sebagai Tamu Umum</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Daftarkan diri Anda sebagai Siswa atau masuk dengan akun Siswa untuk mendapatkan Kartu Digital E-Kantin dan fasilitas Saldo!
                    </p>
                    <div className="flex justify-center space-x-3 pt-2">
                      <button
                        onClick={() => { setLoginTab('daftar'); setLoginModal(true); }}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs shadow-lg"
                      >
                        📝 Daftar Akun Siswa Baru
                      </button>
                      <button
                        onClick={() => { setLoginTab('siswa'); setLoginModal(true); }}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                      >
                        👨‍🎓 Pilih Akun Siswa
                      </button>
                    </div>
                  </div>
                )}

                {/* Spending Stats */}
                {!currentUser.isGuest && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-1">
                      <div className="text-xs text-slate-400">Total Transaksi Belanja</div>
                      <div className="text-2xl font-black text-emerald-400">
                        {transactions.filter((t) => t.id_siswa === currentUser.id_siswa).length}x
                      </div>
                    </div>
                    <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-1">
                      <div className="text-xs text-slate-400">Total Pengeluaran</div>
                      <div className="text-2xl font-black text-teal-300">
                        {formatRupiah(
                          transactions
                            .filter((t) => t.id_siswa === currentUser.id_siswa)
                            .reduce((sum, t) => sum + t.total_harga, 0)
                        )}
                      </div>
                    </div>
                    <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-1">
                      <div className="text-xs text-slate-400">Status Akun Siswa</div>
                      <div className="text-2xl font-black text-emerald-400 flex items-center space-x-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span className="text-base font-bold uppercase">Aktif</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Info Cara Top Up Saldo */}
                <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-3">
                  <h4 className="font-black text-sm text-slate-200 flex items-center space-x-2">
                    <span>💡</span>
                    <span>Cara Isi Ulang (Top Up) Saldo E-Kantin</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                      <div className="font-bold text-emerald-400">1. Top Up Langsung di Kasir Kantin</div>
                      <div className="text-[11px] text-slate-400">
                        Kunjungi meja kasir kantin sekolah, sebutkan nama/NIS Anda, dan serahkan uang tunai top-up tanpa biaya admin.
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                      <div className="font-bold text-teal-400">2. Scan QRIS di Kasir</div>
                      <div className="text-[11px] text-slate-400">
                        Bisa juga top up saldo dengan scan QRIS di meja kasir melalui GoPay, OVO, Dana, ShopeePay, atau Mobile Banking.
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* 4. CUSTOMER TAB: RATING & ULASAN */}
            {customerActiveTab === 'ulasan' && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-100 flex items-center space-x-2">
                      <span>⭐ Rating & Ulasan Makanan</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Bantu kantin sekolah meningkatkan kualitas makanan dengan memberikan ulasan Anda!
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      playSound('click');
                      setFeedbackModal({
                        open: true,
                        menuId: menus[0]?.id_menu || '',
                        studentId: currentUser.id_siswa || students[0]?.id_siswa || '',
                        rating: 5,
                        comment: ''
                      });
                    }}
                    className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-black text-xs shadow-md transition flex items-center space-x-1.5"
                  >
                    <span>⭐</span>
                    <span>Tulis Ulasan Baru</span>
                  </button>
                </div>

                {/* Reviews List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {feedbacks.map((fb) => {
                    const targetMenu = menus.find((m) => m.id_menu === fb.id_menu);
                    return (
                      <div key={fb.id_feedback} className="glass-card p-4 rounded-2xl border border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-xs text-slate-200 flex items-center space-x-1.5">
                            <span>🍲</span>
                            <span>{targetMenu?.nama_menu || fb.id_menu}</span>
                          </div>
                          <div className="text-amber-400 text-xs font-black">
                            {'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}
                          </div>
                        </div>
                        <p className="text-xs text-slate-300 italic bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
                          "{fb.komentar}"
                        </p>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                          <span>Oleh: <b>{fb.nama_siswa || 'Siswa Kantin'}</b></span>
                          <span>{formatDate(fb.tanggal)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </main>

          {/* --- MOBILE FLOATING CART SUMMARY BAR --- */}
          {cart.length > 0 && (
            <div className="lg:hidden fixed bottom-[64px] inset-x-0 z-30 px-3 py-2">
              <div
                onClick={() => { playSound('click'); setMobileCartDrawerOpen(true); }}
                className="glass-panel bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 text-slate-950 px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between cursor-pointer font-black border-2 border-emerald-200 animate-slide-up ring-4 ring-emerald-500/20 active:scale-[0.98] transition"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-950 text-emerald-400 flex items-center justify-center text-lg font-black shadow">
                    🛒
                  </div>
                  <div>
                    <div className="text-[11px] font-extrabold text-slate-950 leading-tight">
                      {cart.reduce((s, i) => s + i.jumlah, 0)} Item di Keranjang
                    </div>
                    <div className="text-sm font-black text-slate-950">{formatRupiah(cartSubtotal)}</div>
                  </div>
                </div>
                <div className="flex items-center space-x-1.5 bg-slate-950 text-emerald-300 px-3.5 py-2 rounded-xl text-xs font-black shadow-lg">
                  <span>Lihat & Bayar</span>
                  <span>➡️</span>
                </div>
              </div>
            </div>
          )}

          {/* --- MOBILE BOTTOM NAVIGATION BAR FOR CUSTOMER --- */}
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-2xl">
            {/* 1. Menu Katalog Tab */}
            <button
              onClick={() => { playSound('click'); setCustomerActiveTab('pesan'); }}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition relative ${
                customerActiveTab === 'pesan'
                  ? 'text-emerald-400 font-extrabold'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <span className="text-lg">🍱</span>
              <span className="text-[10px] mt-0.5 font-bold">Menu</span>
            </button>

            {/* 2. Dedicated Keranjang Button */}
            <button
              onClick={() => { playSound('click'); setMobileCartDrawerOpen(true); }}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition relative ${
                cart.length > 0
                  ? 'text-emerald-400 font-black'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <span className="text-lg relative">
                🛒
                {cart.reduce((s, i) => s + i.jumlah, 0) > 0 && (
                  <span className="absolute -top-1 -right-3 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black min-w-[16px] text-center shadow-md animate-bounce">
                    {cart.reduce((s, i) => s + i.jumlah, 0)}
                  </span>
                )}
              </span>
              <span className="text-[10px] mt-0.5 font-bold">Keranjang</span>
            </button>

            {/* 3. Riwayat Pesanan Tab */}
            <button
              onClick={() => { playSound('click'); setCustomerActiveTab('riwayat'); }}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition relative ${
                customerActiveTab === 'riwayat'
                  ? 'text-emerald-400 font-extrabold'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <span className="text-lg relative">
                📜
                {transactions.filter((t) => (currentUser.id_siswa && t.id_siswa === currentUser.id_siswa) || t.nama_siswa === currentUser.nama).length > 0 && (
                  <span className="absolute -top-1 -right-2 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black min-w-[14px] text-center">
                    {transactions.filter((t) => (currentUser.id_siswa && t.id_siswa === currentUser.id_siswa) || t.nama_siswa === currentUser.nama).length}
                  </span>
                )}
              </span>
              <span className="text-[10px] mt-0.5 font-bold">Riwayat</span>
            </button>

            {/* 4. Kartu Siswa Tab */}
            <button
              onClick={() => { playSound('click'); setCustomerActiveTab('kartu'); }}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition relative ${
                customerActiveTab === 'kartu'
                  ? 'text-emerald-400 font-extrabold'
                  : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <span className="text-lg">💳</span>
              <span className="text-[10px] mt-0.5 font-bold">Kartu</span>
            </button>

            {/* 5. Akun / Masuk Tab */}
            <button
              onClick={() => {
                playSound('click');
                if (currentUser.isGuest) {
                  setLoginTab('daftar');
                  setLoginModal(true);
                } else {
                  setAccountModal(true);
                }
              }}
              className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-slate-400 hover:text-emerald-400 font-semibold transition"
            >
              <span className="text-lg">{currentUser.isGuest ? '🔑' : '👤'}</span>
              <span className="text-[10px] mt-0.5 font-bold">{currentUser.isGuest ? 'Masuk' : 'Akun'}</span>
            </button>
          </div>

        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          {/* --- TOP NAVBAR --- */}
          <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3.5 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-slate-950 font-black text-xl">
            🍱
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg lg:text-xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                Sistem Kantin Sekolah
              </h1>
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800/60">
                POS & Smart Canteen
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium hidden sm:block">
              Manajemen Penjualan, Kasir Siswa, Stok & Laporan Terpadu
            </p>
          </div>
        </div>

        {/* Global Quick Info & Reset */}
        <div className="flex items-center space-x-3">
          {/* Supabase Cloud Connection Status Button */}
          <button
            onClick={() => {
              const cfg = window.CanteenSupabase?.getSupabaseConfig() || { url: '', key: '' };
              setSupabaseConfigModal({
                open: true,
                url: cfg.url,
                key: cfg.key,
                testing: false,
                testResult: null
              });
            }}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-bold transition border shadow-sm ${
              supabaseStatus === 'connected'
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/60 shadow-emerald-900/20'
                : supabaseStatus === 'connecting'
                ? 'bg-amber-950/80 border-amber-500/50 text-amber-300 animate-pulse'
                : supabaseStatus === 'error'
                ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-extrabold ring-2 ring-emerald-400/50 animate-pulse'
            }`}
            title="Pengaturan Database Supabase Cloud"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${
              supabaseStatus === 'connected' ? 'bg-emerald-400 shadow-md shadow-emerald-400' :
              supabaseStatus === 'connecting' ? 'bg-amber-400' :
              supabaseStatus === 'error' ? 'bg-rose-400' : 'bg-slate-950'
            }`}></span>
            <span className="flex items-center space-x-1">
              <span>⚡</span>
              <span className="hidden sm:inline">
                {supabaseStatus === 'connected' ? 'Supabase: Terhubung' :
                 supabaseStatus === 'connecting' ? 'Menghubungkan...' :
                 supabaseStatus === 'error' ? 'Supabase Error' : 'Hubungkan Supabase'}
              </span>
              <span className="sm:hidden">
                {supabaseStatus === 'connected' ? 'Cloud' : 'Setup'}
              </span>
            </span>
          </button>

          {lowStockCount > 0 && (
            <button
              onClick={() => setActiveTab('stok')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold hover:bg-amber-500/20 transition"
              title="Periksa stok menipis"
            >
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>{lowStockCount} Menu Stok Menipis</span>
            </button>
          )}

          {/* Poster QR Meja Kantin Button */}
          <a
            href="poster-qr-meja.html"
            target="_blank"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/50 text-indigo-300 text-xs font-bold transition shadow-sm"
            title="Buka & Cetak Poster QR Code untuk Ditempel di Meja Kantin"
          >
            <span>🖨️</span>
            <span className="hidden sm:inline">Cetak Poster Meja</span>
          </a>

          {/* Buka di HP Button */}
          <button
            onClick={() => { playSound('click'); setMobileQrModal(true); }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/50 text-teal-300 text-xs font-bold transition shadow-sm"
            title="Tampilkan QR Code untuk Membuka di HP"
          >
            <span>📱</span>
            <span className="hidden sm:inline">Buka di HP</span>
          </button>

          {/* Switch to Customer View Button */}
          <button
            onClick={() => {
              playSound('click');
              if (students.length > 0) {
                handleLoginAsStudent(students[0]);
              } else {
                handleLoginAsGuest('Siswa Kantin', 'X-IPA-1');
              }
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 text-xs font-bold transition shadow-sm"
            title="Beralih ke Tampilan Pembeli / Siswa (Pesan Mandiri di HP)"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>📱 Mode Pembeli / Siswa</span>
          </button>

          <button
            onClick={() => setFeedbackModal({ open: true, menuId: menus[0]?.id_menu || '', studentId: students[0]?.id_siswa || '', rating: 5, comment: '' })}
            className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold hover:bg-indigo-500/20 transition"
          >
            <span>⭐ Beri Ulasan</span>
          </button>

          {/* Quick Action: Tutup Kantin / Closing Kasir */}
          <button
            onClick={() => { playSound('click'); openClosingModalForDate(); }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 text-xs font-bold transition shadow-sm"
            title="Tutup Kasir Harian & Rekonsiliasi Selisih Uang Fisik"
          >
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>
            <span>🔴 Tutup Kasir / Closing</span>
          </button>

          <button
            onClick={handleResetData}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-xs border border-slate-700 transition"
            title="Reset Data Simulasi"
          >
            🔄 Reset Data
          </button>
        </div>
      </header>

      {/* --- SUB NAVIGATION TABS --- */}
      <nav className="bg-slate-900 border-b border-slate-800 px-4 lg:px-8 py-2 overflow-x-auto no-scrollbar flex items-center space-x-1.5 sm:space-x-2">
        {[
          { id: 'pos', label: 'Kasir (POS)', icon: '🛒', badge: cart.reduce((s, i) => s + i.jumlah, 0) },
          { id: 'excel_report', label: 'Rekap Excel & Closing', icon: '📗', badge: 'Excel' },
          { id: 'menu', label: 'Kelola Menu & Harga', icon: '🍲', count: menus.length },
          { id: 'stok', label: 'Stok & Mutasi', icon: '📦', alert: lowStockCount > 0 },
          { id: 'transaksi', label: 'Riwayat Transaksi', icon: '📜', count: transactions.length },
          { id: 'laporan', label: 'Laporan & Analytics', icon: '📊' },
          { id: 'siswa', label: 'Data Siswa (E-Kantin)', icon: '👨‍🎓', count: students.length },
          { id: 'supplier', label: 'Data Supplier', icon: '🚚', count: suppliers.length },
          { id: 'feedback', label: 'Rating & Ulasan', icon: '⭐', count: feedbacks.length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => { playSound('click'); setActiveTab(tab.id); }}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.badge > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-slate-950 text-emerald-400 text-[10px] font-extrabold">
                {tab.badge}
              </span>
            )}
            {tab.alert && activeTab !== tab.id && (
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            )}
          </button>
        ))}
      </nav>

      {/* --- MAIN BODY CONTENT --- */}
      <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">

        {/* 1. TAB: POS KASIR */}
        {activeTab === 'pos' && (
          <div className="space-y-6">

            {/* --- LIVE ORDERS NOTIFICATION & QUEUE FROM HP (ANTREAN PESANAN DARI HP) --- */}
            {(() => {
              const liveIncomingOrders = transactions.filter(
                (t) => t.status_transaksi === 'menunggu_kasir' || t.status_transaksi === 'diproses' || t.status_transaksi === 'siap_diambil'
              );

              if (liveIncomingOrders.length === 0) return null;

              return (
                <div className="glass-panel p-4 sm:p-5 rounded-2xl border-2 border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 shadow-xl space-y-3.5 animate-fade-in">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center space-x-2.5">
                      <span className="w-3 h-3 rounded-full bg-amber-400 animate-ping"></span>
                      <h3 className="font-black text-sm sm:text-base text-amber-300 flex items-center space-x-2">
                        <span>🔔 Antrean Pesanan Masuk dari HP Pembeli</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-xs">
                          {liveIncomingOrders.length} Pesanan Aktif
                        </span>
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">
                      Pesanan yang dipesan langsung oleh siswa/pembeli dari HP
                    </span>
                  </div>

                  {/* Grid Cards of Live Orders */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {liveIncomingOrders.map((ord) => (
                      <div
                        key={ord.id_transaksi}
                        className="p-3.5 rounded-2xl bg-slate-950/90 border border-amber-500/30 space-y-2.5 shadow-md flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono font-black text-sm text-emerald-400 px-2 py-0.5 rounded bg-slate-900 border border-emerald-500/40">
                                {ord.nomor_antrean || ord.id_transaksi}
                              </span>
                              <span className="text-xs font-bold text-slate-200">{ord.nama_siswa}</span>
                            </div>
                            <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              (ord.status_transaksi === 'menunggu_kasir' || ord.status_transaksi === 'pending')
                                ? 'bg-amber-950 text-amber-300 border border-amber-500/50 animate-pulse'
                                : ord.status_transaksi === 'diproses'
                                ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/50'
                                : 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
                            }`}>
                              {(ord.status_transaksi === 'menunggu_kasir' || ord.status_transaksi === 'pending') ? '⏳ Menunggu Kasir' : ord.status_transaksi === 'diproses' ? '👨‍🍳 Diproses' : '✅ Siap Diambil'}
                            </span>
                          </div>

                          {/* Items */}
                          <div className="text-xs text-slate-300 space-y-0.5 py-1 border-t border-b border-slate-800/80">
                            {ord.items && ord.items.map((it, idx) => (
                              <div key={idx} className="flex justify-between text-[11px]">
                                <span>{it.jumlah}x {it.nama_menu}</span>
                                <span className="font-semibold text-slate-400">{formatRupiah(it.subtotal)}</span>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-between items-center text-xs">
                            <span className="text-[10px] text-slate-400">Total ({ord.metode_pembayaran}):</span>
                            <span className="font-black text-emerald-400">{formatRupiah(ord.total_harga)}</span>
                          </div>

                          {ord.catatan && (
                            <div className="text-[10px] text-slate-400 italic bg-slate-900 p-1.5 rounded">
                              {ord.catatan}
                            </div>
                          )}
                        </div>

                        {/* Kasir Action Buttons for This Order */}
                        <div className="space-y-1.5 pt-1">
                          {(ord.status_transaksi === 'menunggu_kasir' || ord.status_transaksi === 'pending') && ord.metode_pembayaran === 'Tunai' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(ord.id_transaksi, 'diproses', 'lunas')}
                              className="w-full py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition shadow flex items-center justify-center space-x-1"
                            >
                              <span>💵</span>
                              <span>Terima Pembayaran Tunai & Masak</span>
                            </button>
                          )}

                          {(ord.status_transaksi === 'menunggu_kasir' || ord.status_transaksi === 'pending') && ord.metode_pembayaran !== 'Tunai' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(ord.id_transaksi, 'diproses')}
                              className="w-full py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-black text-xs transition shadow flex items-center justify-center space-x-1"
                            >
                              <span>👨‍🍳</span>
                              <span>Mulai Siapkan Pesanan</span>
                            </button>
                          )}

                          {ord.status_transaksi === 'diproses' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(ord.id_transaksi, 'siap_diambil')}
                              className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition shadow flex items-center justify-center space-x-1"
                            >
                              <span>📢</span>
                              <span>Panggil: Pesanan Siap Diambil</span>
                            </button>
                          )}

                          {ord.status_transaksi === 'siap_diambil' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(ord.id_transaksi, 'selesai')}
                              className="w-full py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition shadow flex items-center justify-center space-x-1"
                            >
                              <span>✅</span>
                              <span>Pesanan Selesai / Diserahkan</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              playSound('click');
                              setReceiptModalTrx(ord);
                            }}
                            className="w-full py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-[10px] transition border border-slate-800"
                          >
                            🖨️ Cetak Struk / Nota
                          </button>
                        </div>

                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left: Product Catalog & Search (7 or 8 cols) */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              
              {/* Search & Category Filter Bar */}
              <div className="glass-panel p-4 rounded-2xl space-y-3 shadow-md">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm">
                      🔍
                    </span>
                    <input
                      type="text"
                      placeholder="Cari makanan, minuman, snack..."
                      value={searchMenu}
                      onChange={(e) => setSearchMenu(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700/80 focus:border-emerald-500 focus:outline-none text-sm text-slate-100 placeholder-slate-500"
                    />
                    {searchMenu && (
                      <button
                        onClick={() => setSearchMenu('')}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      playSound('click');
                      setExpiredModal({
                        open: true,
                        menuId: menus[0]?.id_menu || '',
                        qty: 1,
                        reason: 'Kadaluarsa (Expired Date Lewat)',
                        customNote: '',
                        autoMarkUnavailable: true
                      });
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold text-xs transition flex items-center justify-center space-x-1.5 shadow-sm whitespace-nowrap self-stretch sm:self-auto active:scale-95"
                    title="Catat barang/menu yang kadaluarsa, basi, atau rusak"
                  >
                    <span>🗑️</span>
                    <span>Catat Kadaluarsa / Rusak</span>
                  </button>
                </div>

                {/* Main Categories Bar */}
                <div className="flex items-center space-x-2 overflow-x-auto pb-1 no-scrollbar text-xs">
                  {mainCategories.map((cat) => {
                    const icon = cat === 'Semua' ? '✨' : CATEGORY_DEFINITIONS[cat]?.icon || '🍱';
                    const isSelected = selectedCategory === cat;
                    const count = menus.filter((m) => {
                      if (cat === 'Semua') return true;
                      const c = (m.kategori === 'Minuman Segar' ? 'Minuman' : (m.kategori === 'Camilan/Snack' ? 'Makanan Ringan' : m.kategori));
                      return c === cat || m.kategori === cat;
                    }).length;

                    return (
                      <button
                        key={cat}
                        onClick={() => {
                          playSound('click');
                          setSelectedCategory(cat);
                          setSelectedSubCategory('Semua');
                        }}
                        className={`px-3.5 py-2 rounded-xl font-semibold transition flex items-center space-x-2 whitespace-nowrap shadow-sm ${
                          isSelected
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-extrabold shadow-emerald-950/50 scale-[1.02]'
                            : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800/80 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-sm">{icon}</span>
                        <span>{cat}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-slate-950/30 text-slate-950 font-black' : 'bg-slate-800 text-slate-400'}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Subcategories Filter Chips */}
                {activeSubcategories.length > 1 && (
                  <div className="flex items-center space-x-1.5 overflow-x-auto pt-2 pb-1 no-scrollbar text-[11px] border-t border-slate-800/80">
                    <span className="text-slate-400 font-medium whitespace-nowrap mr-1 flex items-center space-x-1">
                      <span>🏷️</span>
                      <span className="hidden sm:inline">Subkategori:</span>
                    </span>
                    {activeSubcategories.map((sub) => {
                      const isSubSelected = selectedSubCategory === sub;
                      let subIcon = '';
                      if (sub === 'Susu') subIcon = '🥛 ';
                      else if (sub === 'Kopi') subIcon = '☕ ';
                      else if (sub === 'Air Putih') subIcon = '💧 ';
                      else if (sub === 'Teh') subIcon = '🍵 ';
                      else if (sub === 'Jus & Buah') subIcon = '🍹 ';
                      else if (sub === 'Gorengan') subIcon = '🥟 ';
                      else if (sub === 'Roti & Pastry') subIcon = '🍞 ';
                      else if (sub === 'Keripik & Gurih') subIcon = '🍟 ';
                      else if (sub === 'Camilan Manis') subIcon = '🥞 ';
                      else if (sub === 'Nasi & Lauk') subIcon = '🍚 ';
                      else if (sub === 'Mie & Olahan') subIcon = '🍜 ';
                      else if (sub === 'Soto & Kuah') subIcon = '🍲 ';
                      else if (sub === 'Ayam & Daging') subIcon = '🍗 ';

                      return (
                        <button
                          key={sub}
                          onClick={() => {
                            playSound('click');
                            setSelectedSubCategory(sub);
                          }}
                          className={`px-2.5 py-1 rounded-lg font-medium transition whitespace-nowrap flex items-center space-x-1 ${
                            isSubSelected
                              ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/60 font-bold'
                              : 'bg-slate-950/80 text-slate-400 hover:text-slate-200 border border-slate-800'
                          }`}
                        >
                          <span>{subIcon}{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Product Grid */}
              {filteredMenus.length === 0 ? (
                <div className="glass-panel p-12 rounded-2xl text-center space-y-3">
                  <div className="text-4xl">🍽️</div>
                  <h3 className="text-base font-semibold text-slate-300">Tidak ada menu yang cocok</h3>
                  <p className="text-xs text-slate-500">Coba ubah kata kunci pencarian atau kategori menu.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-3 gap-3.5 sm:gap-4">
                  {filteredMenus.map((item) => {
                    const isAvailable = item.status === 'tersedia' && item.stok > 0;
                    const ratingInfo = menuRatings[item.id_menu] || { avg: '5.0', count: 0 };

                    return (
                      <div
                        key={item.id_menu}
                        onClick={() => isAvailable && addToCart(item)}
                        className={`glass-card rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer group relative ${
                          !isAvailable ? 'opacity-60 grayscale-[40%] cursor-not-allowed' : ''
                        }`}
                      >
                        {/* Image Container */}
                        <div className="relative h-32 sm:h-36 w-full bg-slate-900 overflow-hidden">
                          <img
                            src={item.gambar || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
                            alt={item.nama_menu}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30"></div>
                          
                          {/* Badges: Kategori & Subkategori */}
                          <div className="absolute top-2 left-2 flex flex-col gap-1 items-start max-w-[70%]">
                            <span className="px-2 py-0.5 rounded-md bg-slate-950/85 backdrop-blur-md text-emerald-300 text-[10px] font-bold border border-emerald-500/40 truncate">
                              {item.kategori}
                            </span>
                            {item.subkategori && item.subkategori !== 'Lainnya' && (
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-900/90 backdrop-blur-md text-cyan-300 text-[9px] font-semibold border border-cyan-500/30 truncate">
                                {item.subkategori}
                              </span>
                            )}
                          </div>

                          {/* Rating Badge */}
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-md text-amber-300 text-[10px] font-bold flex items-center space-x-1 border border-amber-500/30">
                            <span>★</span>
                            <span>{ratingInfo.avg}</span>
                          </span>

                          {/* Stock Status Badge */}
                          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px]">
                            <span className={`px-2 py-0.5 rounded font-bold ${
                              item.stok > 5 ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-800' :
                              item.stok > 0 ? 'bg-amber-950/90 text-amber-300 border border-amber-800' :
                              'bg-rose-950/90 text-rose-300 border border-rose-800'
                            }`}>
                              {item.stok > 0 ? `Stok: ${item.stok}` : 'Habis'}
                            </span>
                          </div>
                        </div>

                        {/* Card Info */}
                        <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2">
                          <div>
                            <h4 className="font-bold text-sm text-slate-100 group-hover:text-emerald-300 transition line-clamp-1">
                              {item.nama_menu}
                            </h4>
                            <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                              {item.deskripsi || 'Menu kantin lezat dan bergizi.'}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                            <span className="text-sm sm:text-base font-extrabold text-emerald-400">
                              {formatRupiah(item.harga)}
                            </span>
                            <div className="flex items-center space-x-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playSound('click');
                                  setExpiredModal({
                                    open: true,
                                    menuId: item.id_menu,
                                    qty: 1,
                                    reason: 'Kadaluarsa (Expired Date Lewat)',
                                    customNote: '',
                                    autoMarkUnavailable: true
                                  });
                                }}
                                className="p-1 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700/80 transition text-xs"
                                title="Catat barang ini kadaluarsa / rusak"
                              >
                                🗑️
                              </button>
                              <button
                                disabled={!isAvailable}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                                  isAvailable
                                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <span>+</span>
                                <span>Pesan</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Cart & Checkout Section (5 or 4 cols) */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-4 sticky top-24">
              <div className="glass-panel p-4 sm:p-5 rounded-2xl space-y-4 shadow-xl border-slate-800">
                
                {/* Cart Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xl">🛒</span>
                    <h3 className="font-bold text-base text-slate-100">Pesanan Kasir</h3>
                  </div>
                  {cart.length > 0 && (
                    <button
                      onClick={clearCart}
                      className="text-xs text-rose-400 hover:text-rose-300 font-medium"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>

                {/* Pilih Siswa / Pembeli */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                    <span>Identitas Pembeli (Siswa):</span>
                    <button
                      onClick={() => setActiveTab('siswa')}
                      className="text-[11px] text-emerald-400 hover:underline"
                    >
                      + Siswa Baru
                    </button>
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">-- Pembeli Umum / Tamu --</option>
                    {students.map((s) => (
                      <option key={s.id_siswa} value={s.id_siswa}>
                        {s.nama} ({s.kelas}) - Saldo: {formatRupiah(s.saldo)}
                      </option>
                    ))}
                  </select>

                  {/* Student Balance Card Preview */}
                  {selectedStudent && (
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 flex items-center justify-between text-xs animate-fade-in">
                      <div>
                        <div className="font-bold text-slate-200">{selectedStudent.nama}</div>
                        <div className="text-[10px] text-slate-400">{selectedStudent.nomor_induk} • {selectedStudent.kelas}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">Saldo E-Kantin:</div>
                        <div className="font-extrabold text-emerald-400">{formatRupiah(selectedStudent.saldo)}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Cart Items List */}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {cart.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs space-y-1">
                      <div>🛍️ Keranjang kosong</div>
                      <p>Pilih menu makanan/minuman di samping untuk memesan.</p>
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item.id_menu}
                        className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div className="flex-1 pr-2">
                          <div className="font-bold text-slate-200 line-clamp-1">{item.nama_menu}</div>
                          <div className="text-slate-400 text-[11px]">{formatRupiah(item.harga)}</div>
                        </div>

                        {/* Qty Controls */}
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => updateCartQty(item.id_menu, -1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-xs"
                          >
                            -
                          </button>
                          <span className="font-bold text-slate-100 min-w-[16px] text-center">{item.jumlah}</span>
                          <button
                            onClick={() => updateCartQty(item.id_menu, 1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-xs"
                          >
                            +
                          </button>
                        </div>

                        <div className="font-extrabold text-slate-200 pl-3 min-w-[65px] text-right">
                          {formatRupiah(item.harga * item.jumlah)}
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id_menu)}
                          className="text-slate-500 hover:text-rose-400 pl-2 text-xs"
                          title="Hapus item"
                        >
                          ✕
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Note / Catatan Pesanan */}
                <div>
                  <input
                    type="text"
                    placeholder="Catatan pesanan (contoh: pedas, es sedikit)..."
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-600"
                  />
                </div>

                {/* Subtotal & Calculations */}
                <div className="space-y-1.5 pt-3 border-t border-slate-800 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Jumlah Item:</span>
                    <span className="font-bold text-slate-200">{cart.reduce((s, i) => s + i.jumlah, 0)} porsi</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-slate-100 pt-1">
                    <span>Total Tagihan:</span>
                    <span className="text-base text-emerald-400">{formatRupiah(cartSubtotal)}</span>
                  </div>
                </div>

                {/* Metode Pembayaran */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="text-xs font-semibold text-slate-300">Metode Pembayaran:</label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                    {[
                      { id: 'Tunai', label: '💵 Tunai' },
                      { id: 'QRIS', label: '📱 QRIS' },
                      { id: 'Saldo Siswa', label: '💳 Saldo' }
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => { playSound('click'); setPaymentMethod(m.id); }}
                        className={`py-2 px-1 rounded-xl border text-center transition ${
                          paymentMethod === m.id
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-extrabold shadow-sm'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payment Specific Input: Cash / Saldo */}
                {paymentMethod === 'Tunai' && (
                  <div className="space-y-2 p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs animate-fade-in">
                    <label className="font-semibold text-slate-300">Uang Diterima (Rp):</label>
                    <input
                      type="number"
                      placeholder="Masukkan nominal uang..."
                      value={cashGiven}
                      onChange={(e) => setCashGiven(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-bold text-sm focus:border-emerald-500 focus:outline-none"
                    />

                    {/* Quick Cash Buttons */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        onClick={() => setCashGiven(cartSubtotal.toString())}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-400"
                      >
                        Uang Pas
                      </button>
                      {[20000, 50000, 100000].map((nom) => (
                        <button
                          key={nom}
                          onClick={() => setCashGiven(nom.toString())}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300"
                        >
                          {formatRupiah(nom)}
                        </button>
                      ))}
                    </div>

                    {/* Kembalian */}
                    <div className="flex justify-between pt-2 border-t border-slate-800 text-xs font-bold">
                      <span className="text-slate-400">Kembalian:</span>
                      <span className={`text-sm ${cashChange >= 0 ? 'text-amber-400 font-extrabold' : 'text-rose-400'}`}>
                        {formatRupiah(cashChange)}
                      </span>
                    </div>
                  </div>
                )}

                {paymentMethod === 'Saldo Siswa' && (
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1.5 animate-fade-in">
                    <div className="flex justify-between text-slate-300">
                      <span>Status Pembeli:</span>
                      <span className="font-bold text-slate-100">
                        {selectedStudent ? `${selectedStudent.nama} (${selectedStudent.kelas})` : 'Belum dipilih'}
                      </span>
                    </div>
                    {selectedStudent && (
                      <div className="flex justify-between text-slate-300">
                        <span>Sisa Saldo Setelah Transaksi:</span>
                        <span className={`font-extrabold ${
                          selectedStudent.saldo - cartSubtotal >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {formatRupiah(selectedStudent.saldo - cartSubtotal)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Checkout Submit Button */}
                <button
                  disabled={cart.length === 0}
                  onClick={handleCheckout}
                  className={`w-full py-3 rounded-xl font-extrabold text-sm transition shadow-lg flex items-center justify-center space-x-2 ${
                    cart.length > 0
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/25 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span>⚡ Selesaikan & Cetak Struk</span>
                  <span>({formatRupiah(cartSubtotal)})</span>
                </button>
              </div>
            </div>

          </div>
        </div>
        )}

        {/* 2. TAB: KELOLA MENU & HARGA */}
        {activeTab === 'menu' && (
          <div className="space-y-5 animate-fade-in">
            {/* Header & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
              <div>
                <h2 className="text-lg font-bold text-slate-100">Daftar Menu & Kelola Harga</h2>
                <p className="text-xs text-slate-400">Tambah menu baru, atur harga, dan update status ketersediaan makanan/minuman.</p>
              </div>
              <button
                onClick={() => setMenuModal({ open: true, mode: 'create', data: null })}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center space-x-1.5 self-start sm:self-auto"
              >
                <span>+</span>
                <span>Tambah Menu Baru</span>
              </button>
            </div>

            {/* Table of Menus */}
            <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">Menu</th>
                      <th className="px-4 py-3.5">Kategori</th>
                      <th className="px-4 py-3.5">Harga Jual</th>
                      <th className="px-4 py-3.5">Stok Saat Ini</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Supplier Mitra</th>
                      <th className="px-4 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {menus.map((item) => {
                      const supplierObj = suppliers.find((s) => s.id_supplier === item.id_supplier);
                      return (
                        <tr key={item.id_menu} className="hover:bg-slate-900/50 transition">
                          <td className="px-4 py-3 flex items-center space-x-3">
                            <img
                              src={item.gambar || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'}
                              alt={item.nama_menu}
                              className="w-10 h-10 rounded-lg object-cover bg-slate-900 border border-slate-700"
                            />
                            <div>
                              <div className="font-bold text-slate-100">{item.nama_menu}</div>
                              <div className="text-[10px] text-slate-400">{item.id_menu}</div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1 items-start">
                              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                                {item.kategori}
                              </span>
                              {item.subkategori && item.subkategori !== 'Lainnya' && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 text-[10px] font-semibold border border-cyan-500/30">
                                  {item.subkategori}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-extrabold text-emerald-400">
                            {formatRupiah(item.harga)}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              item.stok > 5 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' :
                              item.stok > 0 ? 'bg-amber-950 text-amber-400 border border-amber-800/60' :
                              'bg-rose-950 text-rose-400 border border-rose-800/60'
                            }`}>
                              {item.stok} porsi
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleToggleMenuStatus(item.id_menu)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition flex items-center space-x-1.5 ${
                                item.status === 'tersedia'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'tersedia' ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                              <span>{item.status === 'tersedia' ? 'Tersedia' : 'Tidak Tersedia'}</span>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-[11px]">
                            {supplierObj ? supplierObj.nama_supplier : '-'}
                          </td>
                          <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => {
                                playSound('click');
                                setExpiredModal({
                                  open: true,
                                  menuId: item.id_menu,
                                  qty: item.stok > 0 ? 1 : 1,
                                  reason: 'Kadaluarsa (Expired Date Lewat)',
                                  customNote: '',
                                  autoMarkUnavailable: true
                                });
                              }}
                              className="px-2 py-1 rounded bg-rose-950/70 hover:bg-rose-900 border border-rose-800/60 text-rose-300 text-[11px] font-semibold transition"
                              title="Catat Kadaluarsa / Rusak (Afkir)"
                            >
                              🗑️ Afkir
                            </button>
                            <button
                              onClick={() => setPriceModal({ open: true, menu: item, newPrice: item.harga.toString() })}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold transition"
                              title="Ubah Harga"
                            >
                              🏷️ Ubah Harga
                            </button>
                            <button
                              onClick={() => setMenuModal({ open: true, mode: 'edit', data: item })}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 text-[11px] font-semibold transition"
                              title="Edit Menu"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => handleDeleteMenu(item.id_menu, item.nama_menu)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-950 text-rose-400 text-[11px] font-semibold transition"
                              title="Hapus Menu"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. TAB: KELOLA STOK & MUTASI STOK */}
        {activeTab === 'stok' && (
          <div className="space-y-5 animate-fade-in">
            
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                <div className="text-xs text-slate-400 font-medium">Total Menu / SKU</div>
                <div className="text-2xl font-black text-slate-100">{menus.length}</div>
                <div className="text-[10px] text-slate-500">Item terdaftar di kantin</div>
              </div>
              <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                <div className="text-xs text-slate-400 font-medium">Stok Aman (&gt; 5)</div>
                <div className="text-2xl font-black text-emerald-400">{menus.filter((m) => m.stok > 5).length}</div>
                <div className="text-[10px] text-emerald-500/80">Siap disajikan</div>
              </div>
              <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                <div className="text-xs text-slate-400 font-medium">Stok Menipis (1 - 5)</div>
                <div className="text-2xl font-black text-amber-400">{menus.filter((m) => m.stok > 0 && m.stok <= 5).length}</div>
                <div className="text-[10px] text-amber-500/80">Perlu restock segera</div>
              </div>
              <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                <div className="text-xs text-slate-400 font-medium">Stok Habis (0)</div>
                <div className="text-2xl font-black text-rose-400">{menus.filter((m) => m.stok === 0).length}</div>
                <div className="text-[10px] text-rose-500/80">Tidak bisa dipesan</div>
              </div>
              {(() => {
                const expiredLogs = stockLogs.filter((l) => l.keterangan && l.keterangan.includes('[KADALUARSA/RUSAK]'));
                const totalExpiredQty = expiredLogs.reduce((sum, l) => sum + (Number(l.jumlah) || 0), 0);
                return (
                  <div className="glass-panel p-4 rounded-2xl border-rose-900/50 bg-rose-950/25 space-y-1 col-span-2 sm:col-span-1">
                    <div className="text-xs text-rose-300 font-bold flex items-center justify-between">
                      <span>Barang Afkir / Rusak</span>
                      <span>🗑️</span>
                    </div>
                    <div className="text-2xl font-black text-rose-300">{totalExpiredQty} porsi</div>
                    <div className="text-[10px] text-rose-400/80">{expiredLogs.length} kali pencatatan</div>
                  </div>
                );
              })()}
            </div>

            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-base text-slate-100">Riwayat Mutasi Stok (Kartu Stok)</h3>
                <p className="text-xs text-slate-400">Pencatatan barang masuk dari supplier, penjualan, dan barang afkir/kadaluarsa.</p>
              </div>
              <div className="flex items-center flex-wrap gap-2">
                <button
                  onClick={() => setStockModal({ open: true, type: 'masuk', menuId: menus[0]?.id_menu || '', qty: 10, note: 'Restock Pasokan Harian', supplierId: suppliers[0]?.id_supplier || '' })}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 transition active:scale-95"
                >
                  📥 Catat Stok Masuk
                </button>
                <button
                  onClick={() => setStockModal({ open: true, type: 'keluar', menuId: menus[0]?.id_menu || '', qty: 1, note: 'Pemakaian Rutin', supplierId: '' })}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs transition active:scale-95"
                >
                  📤 Stok Keluar Lain
                </button>
                <button
                  onClick={() => {
                    playSound('click');
                    setExpiredModal({
                      open: true,
                      menuId: menus[0]?.id_menu || '',
                      qty: 1,
                      reason: 'Kadaluarsa (Expired Date Lewat)',
                      customNote: '',
                      autoMarkUnavailable: true
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-bold text-xs shadow-md shadow-rose-900/40 flex items-center space-x-1.5 transition active:scale-95"
                >
                  <span>🗑️</span>
                  <span>Catat Kadaluarsa / Rusak</span>
                </button>
              </div>
            </div>

            {/* Filter Tabs for Mutasi Stok */}
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
              <span className="text-slate-400 text-xs font-semibold whitespace-nowrap mr-1">Filter Mutasi:</span>
              {[
                { id: 'Semua', label: `Semua Mutasi (${stockLogs.length})` },
                { id: 'masuk', label: `📥 Stok Masuk (${stockLogs.filter((l) => l.jenis === 'masuk').length})` },
                { id: 'keluar_biasa', label: `📤 Stok Keluar (${stockLogs.filter((l) => l.jenis === 'keluar' && (!l.keterangan || !l.keterangan.includes('[KADALUARSA/RUSAK]'))).length})` },
                { id: 'expired', label: `🗑️ Kadaluarsa & Rusak (${stockLogs.filter((l) => l.keterangan && l.keterangan.includes('[KADALUARSA/RUSAK]')).length})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStockFilterType(tab.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap text-xs ${
                    stockFilterType === tab.id
                      ? tab.id === 'expired'
                        ? 'bg-rose-500 text-white shadow-lg shadow-rose-900/30'
                        : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-950/30'
                      : 'bg-slate-900/90 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Stock Logs Table */}
            <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">ID Log</th>
                      <th className="px-4 py-3.5">Tanggal & Waktu</th>
                      <th className="px-4 py-3.5">Nama Menu</th>
                      <th className="px-4 py-3.5">Jenis Mutasi</th>
                      <th className="px-4 py-3.5">Jumlah</th>
                      <th className="px-4 py-3.5">Keterangan</th>
                      <th className="px-4 py-3.5">Supplier Terkait</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {stockLogs
                      .filter((log) => {
                        const isExpired = log.keterangan && log.keterangan.includes('[KADALUARSA/RUSAK]');
                        if (stockFilterType === 'masuk') return log.jenis === 'masuk';
                        if (stockFilterType === 'keluar_biasa') return log.jenis === 'keluar' && !isExpired;
                        if (stockFilterType === 'expired') return isExpired;
                        return true;
                      })
                      .map((log) => {
                        const menuObj = menus.find((m) => m.id_menu === log.id_menu);
                        const supplierObj = suppliers.find((s) => s.id_supplier === log.id_supplier);
                        const isExpired = log.keterangan && log.keterangan.includes('[KADALUARSA/RUSAK]');
                        return (
                          <tr key={log.id_stok} className={`transition ${isExpired ? 'bg-rose-950/20 hover:bg-rose-950/35' : 'hover:bg-slate-900/50'}`}>
                            <td className="px-4 py-3 font-mono text-[11px] text-slate-400">{log.id_stok}</td>
                            <td className="px-4 py-3 text-slate-300">{formatDate(log.tanggal)}</td>
                            <td className="px-4 py-3 font-bold text-slate-100">
                              {menuObj ? menuObj.nama_menu : log.id_menu}
                            </td>
                            <td className="px-4 py-3">
                              {isExpired ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-rose-950 text-rose-300 border border-rose-700/60 inline-flex items-center space-x-1">
                                  <span>🗑️</span>
                                  <span>Afkir / Rusak</span>
                                </span>
                              ) : (
                                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                  log.jenis === 'masuk'
                                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                                    : 'bg-rose-950 text-rose-400 border border-rose-800/60'
                                }`}>
                                  {log.jenis === 'masuk' ? '📥 Masuk' : '📤 Keluar'}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-extrabold text-slate-100">
                              {log.jumlah} porsi
                            </td>
                            <td className="px-4 py-3 text-slate-300 text-[11px]">
                              {isExpired ? (
                                <span className="text-rose-300 font-medium">{log.keterangan}</span>
                              ) : (
                                log.keterangan
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-400 text-[11px]">
                              {supplierObj ? supplierObj.nama_supplier : '-'}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* 4. TAB: RIWAYAT TRANSAKSI */}
        {activeTab === 'transaksi' && (
          <div className="space-y-5 animate-fade-in">
            {/* Header & Export Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-base text-slate-100">Riwayat Transaksi Penjualan</h3>
                <p className="text-xs text-slate-400">Total {transactions.length} transaksi tercatat dalam sistem.</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleExportCSV}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition flex items-center space-x-1.5"
                >
                  <span>📥</span>
                  <span>Ekspor CSV</span>
                </button>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">No. Transaksi</th>
                      <th className="px-4 py-3.5">Tanggal & Waktu</th>
                      <th className="px-4 py-3.5">Pembeli (Siswa)</th>
                      <th className="px-4 py-3.5">Rincian Item</th>
                      <th className="px-4 py-3.5">Total Bayar</th>
                      <th className="px-4 py-3.5">Metode</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Nota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {transactions.map((trx) => (
                      <tr key={trx.id_transaksi} className="hover:bg-slate-900/50 transition">
                        <td className="px-4 py-3 font-mono font-bold text-emerald-400">{trx.id_transaksi}</td>
                        <td className="px-4 py-3 text-slate-300">{formatDate(trx.tanggal)}</td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-100">{trx.nama_siswa || 'Umum / Tamu'}</div>
                          <div className="text-[10px] text-slate-400">{trx.kelas_siswa || '-'}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-300 text-[11px]">
                          {trx.items && trx.items.length > 0 ? (
                            <span>{trx.items.length} macam item ({trx.items.reduce((s, i) => s + i.jumlah, 0)} porsi)</span>
                          ) : (
                            <span>-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-extrabold text-slate-100">
                          {formatRupiah(trx.total_harga)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold">
                            {trx.metode_pembayaran}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-bold">
                            Lunas
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setReceiptModalTrx(trx)}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 text-[11px] font-semibold transition"
                          >
                            🧾 Struk
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================== */}
        {/* REKAP EXCEL & CLOSING KASIR SPREADSHEET SYSTEM */}
        {/* ========================================================== */}
        {activeTab === 'excel_report' && (
          <div className="space-y-5 animate-fade-in">

            {/* --- EXCEL RIBBON / TOOLBAR --- */}
            <div className="bg-[#0f2417] border border-emerald-700/60 rounded-2xl p-4 shadow-xl space-y-4">
              {/* Top Title & Excel Compatibility Badge */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-emerald-800/50 pb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-slate-950 font-black text-xl shadow-lg shadow-emerald-900/50">
                    📗
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="font-extrabold text-base lg:text-lg text-emerald-300">
                        Sistem Rekapitulasi & Pembukuan Excel Kantin Sekolah
                      </h2>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-900/80 text-emerald-300 border border-emerald-600/60 font-bold">
                        Excel .XLSX Engine
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Laporan Harian Tutup Kasir, Rekap Bulanan, Riwayat Siswa Berjejer & Audit Selisih Kas (Kurang/Lebih).
                    </p>
                  </div>
                </div>

                {/* Ribbon Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleExportExcelWorkbook}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md shadow-emerald-500/20 flex items-center space-x-1.5 transition"
                    title="Unduh seluruh laporan dalam 1 file Excel multi-sheet (.xlsx)"
                  >
                    <span>📥</span>
                    <span>Unduh File Excel (.xlsx)</span>
                  </button>

                  <button
                    onClick={handleExportCurrentSheetCSV}
                    className="px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-emerald-700/50 text-emerald-300 font-bold text-xs flex items-center space-x-1.5 transition"
                    title="Unduh data dalam format CSV"
                  >
                    <span>📄</span>
                    <span>Unduh CSV</span>
                  </button>

                  <button
                    onClick={() => window.print()}
                    className="px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-1.5 transition"
                    title="Cetak lembar laporan ke printer atau simpan PDF"
                  >
                    <span>🖨️</span>
                    <span>Cetak / PDF</span>
                  </button>

                  <button
                    onClick={() => openClosingModalForDate(excelSelectedDate)}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-md shadow-rose-900/40 flex items-center space-x-1.5 transition animate-pulse"
                    title="Lakukan Tutup Kasir Harian & Hitung Selisih Uang Fisik"
                  >
                    <span>🔴</span>
                    <span>Tutup Kasir Hari Ini</span>
                  </button>
                </div>
              </div>

              {/* Sub-Sheet Navigation Tabs (Excel Workbook Tabs) */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-b border-emerald-800/30 pb-3">
                {[
                  { id: 'harian', label: '📅 Sheet 1: Laporan Harian (Closing & Detail)', desc: 'Rincian transaksi & status tutup kasir' },
                  { id: 'bulanan', label: '📆 Sheet 2: Laporan Bulanan (1-31 Hari)', desc: 'Rekapitulasi penjualan per hari dalam sebulan' },
                  { id: 'siswa', label: '👥 Sheet 3: Rekap Siswa (Berjejer & Pivot Matrix)', desc: 'Riwayat berjejer tanggal, bulan, tahun & menu siswa' },
                  { id: 'selisih', label: '⚖️ Sheet 4: Rekonsiliasi Kas (Kurang / Lebih)', desc: 'Audit selisih uang fisik vs omset sistem' }
                ].map((sh) => (
                  <button
                    key={sh.id}
                    onClick={() => { playSound('click'); setExcelActiveSheet(sh.id); }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
                      excelActiveSheet === sh.id
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                        : 'bg-slate-900/80 text-slate-300 hover:text-white hover:bg-emerald-950/60 border border-emerald-900/40'
                    }`}
                  >
                    <span>{sh.label}</span>
                  </button>
                ))}
              </div>

              {/* Formula Bar & Interactive Filtering Ribbon */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs">
                {/* Cell Formula / Address indicator */}
                <div className="md:col-span-3 flex items-center space-x-2 bg-slate-950/90 px-3 py-2 rounded-xl border border-emerald-800/40 font-mono text-[11px]">
                  <span className="text-emerald-400 font-bold">fx</span>
                  <span className="text-slate-400">|</span>
                  <span className="text-slate-200 truncate font-semibold">
                    {excelActiveSheet === 'harian' ? `=SUM(Total_Belanja_Harian)` :
                     excelActiveSheet === 'bulanan' ? `=SUM(Omset_Harian[1..31])` :
                     excelActiveSheet === 'siswa' ? `=GROUP_BY(Siswa, Tanggal)` :
                     `=SELISIH(Fisik - Seharusnya)`}
                  </span>
                </div>

                {/* Filter Controls */}
                <div className="md:col-span-9 flex flex-wrap items-center gap-2">
                  {excelActiveSheet === 'harian' && (
                    <div className="flex items-center space-x-1.5 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-700">
                      <span className="text-slate-400">Pilih Tanggal:</span>
                      <input
                        type="date"
                        value={excelSelectedDate}
                        onChange={(e) => setExcelSelectedDate(e.target.value)}
                        className="bg-transparent text-slate-100 font-bold focus:outline-none"
                      />
                    </div>
                  )}

                  {(excelActiveSheet === 'bulanan' || excelActiveSheet === 'siswa') && (
                    <div className="flex items-center space-x-1.5 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-700">
                      <span className="text-slate-400">Pilih Bulan:</span>
                      <input
                        type="month"
                        value={excelSelectedMonth}
                        onChange={(e) => setExcelSelectedMonth(e.target.value)}
                        className="bg-transparent text-slate-100 font-bold focus:outline-none"
                      />
                    </div>
                  )}

                  {(excelActiveSheet === 'harian' || excelActiveSheet === 'siswa') && (
                    <div className="flex items-center space-x-1.5 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-700">
                      <span className="text-slate-400">Siswa:</span>
                      <select
                        value={excelSelectedStudent}
                        onChange={(e) => setExcelSelectedStudent(e.target.value)}
                        className="bg-transparent text-slate-100 font-semibold focus:outline-none max-w-[140px]"
                      >
                        <option value="all">-- Semua Siswa --</option>
                        {students.map((s) => (
                          <option key={s.id_siswa} value={s.id_siswa}>{s.nama}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {excelActiveSheet === 'harian' && (
                    <div className="flex items-center space-x-1.5 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-700">
                      <span className="text-slate-400">Metode:</span>
                      <select
                        value={excelPaymentFilter}
                        onChange={(e) => setExcelPaymentFilter(e.target.value)}
                        className="bg-transparent text-slate-100 font-semibold focus:outline-none"
                      >
                        <option value="Semua">Semua Metode</option>
                        <option value="Tunai">💵 Tunai</option>
                        <option value="QRIS">📱 QRIS</option>
                        <option value="Saldo Siswa">💳 Saldo Siswa</option>
                      </select>
                    </div>
                  )}

                  {/* Search Input */}
                  <div className="flex-1 min-w-[160px]">
                    <input
                      type="text"
                      placeholder="Cari nama pembeli, menu, trx ID..."
                      value={excelSearchQuery}
                      onChange={(e) => setExcelSearchQuery(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-950/90 border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================== */}
            {/* SHEET 1: LAPORAN HARIAN (CLOSING KASIR & RINCIAN TRANSAKSI) */}
            {/* ========================================================== */}
            {excelActiveSheet === 'harian' && (() => {
              const dailyTrx = transactions.filter((t) => t.tanggal.startsWith(excelSelectedDate));
              const filteredDaily = dailyTrx.filter((t) => {
                const student = students.find((s) => s.id_siswa === t.id_siswa);
                const sName = (t.nama_siswa || (student ? student.nama : 'Umum')).toLowerCase();
                const sClass = (t.kelas_siswa || (student ? student.kelas : '')).toLowerCase();
                const trxId = t.id_transaksi.toLowerCase();
                const query = excelSearchQuery.toLowerCase();
                const matchesSearch = !query || sName.includes(query) || sClass.includes(query) || trxId.includes(query);
                const matchesPayment = excelPaymentFilter === 'Semua' || t.metode_pembayaran === excelPaymentFilter;
                const matchesStudent = excelSelectedStudent === 'all' || t.id_siswa === excelSelectedStudent;
                return matchesSearch && matchesPayment && matchesStudent;
              });

              const totalDailyOmset = dailyTrx.reduce((s, t) => s + t.total_harga, 0);
              const totalDailyTunai = dailyTrx.filter((t) => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0);
              const totalDailyQris = dailyTrx.filter((t) => t.metode_pembayaran === 'QRIS').reduce((s, t) => s + t.total_harga, 0);
              const totalDailySaldo = dailyTrx.filter((t) => t.metode_pembayaran === 'Saldo Siswa').reduce((s, t) => s + t.total_harga, 0);
              const totalDailyKembalian = dailyTrx.reduce((s, t) => s + (t.pembayaran?.kembalian || 0), 0);
              const dayClosing = closings.find((c) => c.tanggal === excelSelectedDate);

              return (
                <div className="space-y-4">
                  {/* Daily KPI & Closing Status Banner */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Total Omset Harian</span>
                        <span>💰</span>
                      </div>
                      <div className="text-xl font-black text-emerald-400">{formatRupiah(totalDailyOmset)}</div>
                      <div className="text-[10px] text-slate-400">{dailyTrx.length} Transaksi Selesai</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Penjualan Tunai</span>
                        <span>💵</span>
                      </div>
                      <div className="text-xl font-black text-amber-400">{formatRupiah(totalDailyTunai)}</div>
                      <div className="text-[10px] text-slate-400">Masuk laci uang fisik kasir</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>QRIS (Bank)</span>
                        <span>📱</span>
                      </div>
                      <div className="text-xl font-black text-indigo-400">{formatRupiah(totalDailyQris)}</div>
                      <div className="text-[10px] text-slate-400">Masuk rekening digital kantin</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Saldo E-Kantin Siswa</span>
                        <span>💳</span>
                      </div>
                      <div className="text-xl font-black text-teal-400">{formatRupiah(totalDailySaldo)}</div>
                      <div className="text-[10px] text-slate-400">Debit otomatis kartu siswa</div>
                    </div>

                    {/* Closing Verification Badge Card */}
                    <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                      dayClosing
                        ? dayClosing.status === 'pas'
                          ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                          : dayClosing.status === 'lebih'
                          ? 'bg-amber-950/60 border-amber-500/50 text-amber-300'
                          : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300'
                    }`}>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider">Status Tutup Kasir</div>
                        <div className="text-sm font-black flex items-center space-x-1.5 mt-0.5">
                          {dayClosing ? (
                            <>
                              <span>{dayClosing.status === 'pas' ? '🟢 PAS / BALANCE' : dayClosing.status === 'lebih' ? `🟡 LEBIH ${formatRupiah(dayClosing.selisih)}` : `🔴 KURANG ${formatRupiah(Math.abs(dayClosing.selisih))}`}</span>
                            </>
                          ) : (
                            <span className="text-amber-400">⚪ Belum Tutup Kasir</span>
                          )}
                        </div>
                      </div>
                      <div className="pt-2">
                        {dayClosing ? (
                          <button
                            onClick={() => setClosingReceiptModal(dayClosing)}
                            className="w-full py-1 rounded-lg bg-slate-950/60 hover:bg-slate-950 border border-slate-700 text-[11px] font-bold text-slate-200 transition"
                          >
                            📜 Lihat Berita Acara
                          </button>
                        ) : (
                          <button
                            onClick={() => openClosingModalForDate(excelSelectedDate)}
                            className="w-full py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition shadow"
                          >
                            🔴 Tutup Sekarang
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Excel Spreadsheet Table Grid */}
                  <div className="excel-table-container shadow-2xl">
                    <table className="excel-grid-table">
                      <thead>
                        {/* Excel Column Letters Row */}
                        <tr>
                          <th className="excel-row-header"></th>
                          {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'].map((col) => (
                            <th key={col} className="excel-col-letter">{col}</th>
                          ))}
                        </tr>
                        {/* Column Names Row */}
                        <tr>
                          <th className="excel-row-header">#</th>
                          <th className="min-w-[50px] text-center">No</th>
                          <th className="min-w-[80px]">Waktu</th>
                          <th className="min-w-[130px]">No Transaksi</th>
                          <th className="min-w-[160px]">Nama Pembeli</th>
                          <th className="min-w-[120px]">Kelas / NIS</th>
                          <th className="min-w-[220px]">Rincian Menu & Qty</th>
                          <th className="min-w-[100px] text-right">Harga Satuan</th>
                          <th className="min-w-[100px] text-right">Subtotal</th>
                          <th className="min-w-[120px] text-right bg-emerald-950/40 text-emerald-300">Total Belanja</th>
                          <th className="min-w-[120px] text-center">Metode Bayar</th>
                          <th className="min-w-[100px] text-right">Nominal Bayar</th>
                          <th className="min-w-[100px] text-right">Kembalian</th>
                          <th className="min-w-[110px]">Kasir</th>
                          <th className="min-w-[140px]">Catatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredDaily.length === 0 ? (
                          <tr>
                            <td colSpan="15" className="py-12 text-center text-slate-500 space-y-2">
                              <div className="text-3xl">📭</div>
                              <div className="font-semibold text-sm">Tidak ada data transaksi untuk tanggal {formatFullDate(excelSelectedDate)}</div>
                              <p className="text-xs text-slate-400">Pilih tanggal lain melalui filter di atas atau lakukan transaksi kasir baru.</p>
                            </td>
                          </tr>
                        ) : (
                          filteredDaily.map((trx, idx) => {
                            const student = students.find((s) => s.id_siswa === trx.id_siswa);
                            const sName = trx.nama_siswa || (student ? student.nama : 'Umum / Tamu');
                            const sClass = trx.kelas_siswa || (student ? student.kelas : '-');
                            const sNIS = trx.nomor_induk || (student ? student.nomor_induk : '-');
                            const firstItem = (trx.items && trx.items[0]) ? trx.items[0] : { harga_satuan: trx.total_harga, subtotal: trx.total_harga };

                            return (
                              <tr key={trx.id_transaksi} className="transition hover:bg-emerald-500/10">
                                <td className="excel-row-header">{idx + 1}</td>
                                <td className="text-center font-mono text-slate-400">{idx + 1}</td>
                                <td className="font-mono text-slate-300">{formatTimeOnly(trx.tanggal)}</td>
                                <td className="font-mono text-emerald-400 font-bold">{trx.id_transaksi}</td>
                                <td className="font-bold text-slate-100 flex items-center space-x-1.5">
                                  <span>{trx.id_siswa ? '👨‍🎓' : '👤'}</span>
                                  <span>{sName}</span>
                                </td>
                                <td className="text-slate-300">{sClass} {sNIS !== '-' ? `(${sNIS})` : ''}</td>
                                <td className="text-slate-200">
                                  {(trx.items || []).map((it, iIdx) => (
                                    <div key={iIdx} className="text-[11px] leading-tight">
                                      • <span className="font-semibold">{it.nama_menu}</span> <span className="text-emerald-400">({it.jumlah}x)</span>
                                    </div>
                                  ))}
                                </td>
                                <td className="text-right font-mono text-slate-300">{formatRupiah(firstItem.harga_satuan)}</td>
                                <td className="text-right font-mono text-slate-300">{formatRupiah(firstItem.subtotal)}</td>
                                <td className="text-right font-mono font-black text-emerald-400 bg-emerald-950/20">{formatRupiah(trx.total_harga)}</td>
                                <td className="text-center">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    trx.metode_pembayaran === 'Tunai'
                                      ? 'bg-amber-950/80 border-amber-600 text-amber-300'
                                      : trx.metode_pembayaran === 'QRIS'
                                      ? 'bg-indigo-950/80 border-indigo-600 text-indigo-300'
                                      : 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                                  }`}>
                                    {trx.metode_pembayaran}
                                  </span>
                                </td>
                                <td className="text-right font-mono text-slate-300">{formatRupiah(trx.pembayaran?.jumlah_bayar || trx.total_harga)}</td>
                                <td className="text-right font-mono text-slate-400">{formatRupiah(trx.pembayaran?.kembalian || 0)}</td>
                                <td className="text-slate-300">{trx.kasir_nama || 'Ibu Kantin Siti'}</td>
                                <td className="text-slate-400 italic">{trx.catatan || '-'}</td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                      {/* Excel Formula Summary Footer */}
                      <tfoot>
                        <tr className="bg-slate-900 font-bold border-t-2 border-emerald-600 text-xs text-slate-100">
                          <td className="excel-row-header font-bold text-emerald-400">SUM</td>
                          <td colSpan="7" className="text-right text-emerald-300 font-mono pr-3">
                            TOTAL FORMULA =SUM(I1:I{filteredDaily.length}) :
                          </td>
                          <td className="text-right font-mono text-base font-black text-emerald-400 bg-emerald-950/60">
                            {formatRupiah(filteredDaily.reduce((s, t) => s + t.total_harga, 0))}
                          </td>
                          <td className="text-center text-[11px] font-mono text-slate-300">
                            Tunai: {formatRupiah(filteredDaily.filter(t => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0))}
                          </td>
                          <td className="text-right font-mono text-slate-300">
                            {formatRupiah(filteredDaily.reduce((s, t) => s + (t.pembayaran?.jumlah_bayar || t.total_harga), 0))}
                          </td>
                          <td className="text-right font-mono text-slate-300">
                            {formatRupiah(filteredDaily.reduce((s, t) => s + (t.pembayaran?.kembalian || 0), 0))}
                          </td>
                          <td colSpan="2" className="text-slate-400 text-[11px] italic">
                            {filteredDaily.length} Transaksi Terverifikasi
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Previous Closing Audit History for Selected Date */}
                  {dayClosing && (
                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-2 text-xs">
                      <div className="font-bold text-slate-200 flex items-center justify-between">
                        <span className="flex items-center space-x-1.5">
                          <span>📋</span>
                          <span>Berita Acara Closing Kasir Tanggal {formatFullDate(excelSelectedDate)}:</span>
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] uppercase ${
                          dayClosing.status === 'pas' ? 'bg-emerald-950 text-emerald-400 border border-emerald-700' :
                          dayClosing.status === 'lebih' ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                          'bg-rose-950 text-rose-300 border border-rose-700'
                        }`}>
                          Status: {dayClosing.status.toUpperCase()} ({dayClosing.selisih >= 0 ? `+${formatRupiah(dayClosing.selisih)}` : formatRupiah(dayClosing.selisih)})
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-slate-300">
                        <div>Kasir: <b className="text-slate-100">{dayClosing.kasir_nama}</b></div>
                        <div>Modal Awal: <b className="text-slate-100">{formatRupiah(dayClosing.modal_awal)}</b></div>
                        <div>Omset Tunai Sistem: <b className="text-amber-400">{formatRupiah(dayClosing.total_tunai_sistem)}</b></div>
                        <div>Uang Fisik Dihitung: <b className="text-emerald-400">{formatRupiah(dayClosing.total_uang_fisik)}</b></div>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-[11px]">
                        <b>Catatan Kasir:</b> {dayClosing.catatan || 'Tidak ada catatan khusus.'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ========================================================== */}
            {/* SHEET 2: LAPORAN PENJUALAN BULANAN (REKAP 1 - 31 HARI) */}
            {/* ========================================================== */}
            {excelActiveSheet === 'bulanan' && (() => {
              const [selectedYear, selectedMonthNum] = excelSelectedMonth.split('-').map(Number);
              const totalDaysInMonth = new Date(selectedYear, selectedMonthNum, 0).getDate();
              const monthlyTransactions = transactions.filter((t) => t.tanggal.startsWith(excelSelectedMonth));
              const monthlyGrandTotal = monthlyTransactions.reduce((s, t) => s + t.total_harga, 0);
              const monthlyTotalTunai = monthlyTransactions.filter((t) => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0);
              const monthlyTotalQris = monthlyTransactions.filter((t) => t.metode_pembayaran === 'QRIS').reduce((s, t) => s + t.total_harga, 0);
              const monthlyTotalSaldo = monthlyTransactions.filter((t) => t.metode_pembayaran === 'Saldo Siswa').reduce((s, t) => s + t.total_harga, 0);
              const monthlyClosings = closings.filter((c) => c.tanggal.startsWith(excelSelectedMonth));
              const monthlyTotalSelisih = monthlyClosings.reduce((s, c) => s + (c.selisih || 0), 0);

              return (
                <div className="space-y-4">
                  {/* Monthly Top KPI Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Total Pendapatan Bulan</span>
                        <span>📊</span>
                      </div>
                      <div className="text-xl font-black text-emerald-400">{formatRupiah(monthlyGrandTotal)}</div>
                      <div className="text-[10px] text-slate-400">Periode: {formatMonthYear(excelSelectedMonth)}</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Rata-Rata / Hari</span>
                        <span>📈</span>
                      </div>
                      <div className="text-xl font-black text-indigo-400">
                        {formatRupiah(totalDaysInMonth ? monthlyGrandTotal / totalDaysInMonth : 0)}
                      </div>
                      <div className="text-[10px] text-slate-400">Dari {totalDaysInMonth} hari operasional</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Total Tunai Kasir</span>
                        <span>💵</span>
                      </div>
                      <div className="text-xl font-black text-amber-400">{formatRupiah(monthlyTotalTunai)}</div>
                      <div className="text-[10px] text-slate-400">QRIS: {formatRupiah(monthlyTotalQris)}</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Omset Saldo Siswa</span>
                        <span>💳</span>
                      </div>
                      <div className="text-xl font-black text-teal-400">{formatRupiah(monthlyTotalSaldo)}</div>
                      <div className="text-[10px] text-slate-400">Cashless kartu kantin</div>
                    </div>

                    <div className={`p-4 rounded-2xl border space-y-1 ${
                      monthlyTotalSelisih === 0
                        ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300'
                        : monthlyTotalSelisih > 0
                        ? 'bg-amber-950/60 border-amber-600/50 text-amber-300'
                        : 'bg-rose-950/60 border-rose-600/50 text-rose-300'
                    }`}>
                      <div className="text-[10px] font-bold uppercase tracking-wider flex justify-between">
                        <span>Net Selisih Kasir Bulan Ini</span>
                        <span>⚖️</span>
                      </div>
                      <div className="text-xl font-black">
                        {monthlyTotalSelisih >= 0 ? `+${formatRupiah(monthlyTotalSelisih)}` : formatRupiah(monthlyTotalSelisih)}
                      </div>
                      <div className="text-[10px] opacity-80">{monthlyClosings.length} Hari Closing Terdata</div>
                    </div>
                  </div>

                  {/* Monthly Table Grid (Day 1..31) */}
                  <div className="excel-table-container shadow-2xl">
                    <table className="excel-grid-table">
                      <thead>
                        <tr>
                          <th className="excel-row-header"></th>
                          {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].map((col) => (
                            <th key={col} className="excel-col-letter">{col}</th>
                          ))}
                        </tr>
                        <tr>
                          <th className="excel-row-header">#</th>
                          <th className="min-w-[50px] text-center">No</th>
                          <th className="min-w-[120px]">Tanggal</th>
                          <th className="min-w-[90px]">Hari</th>
                          <th className="min-w-[100px] text-center">Jml Transaksi</th>
                          <th className="min-w-[100px] text-center">Item Terjual</th>
                          <th className="min-w-[120px] text-right">Omset Tunai (Rp)</th>
                          <th className="min-w-[120px] text-right">Omset QRIS (Rp)</th>
                          <th className="min-w-[130px] text-right">Omset Saldo Siswa (Rp)</th>
                          <th className="min-w-[140px] text-right bg-emerald-950/40 text-emerald-300">Total Omset Harian</th>
                          <th className="min-w-[130px] text-center">Status Closing</th>
                          <th className="min-w-[120px] text-center">Selisih Kasir</th>
                          <th className="min-w-[180px]">Kasir & Keterangan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: totalDaysInMonth }).map((_, dIdx) => {
                          const dayNum = dIdx + 1;
                          const dStr = `${selectedYear}-${String(selectedMonthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                          const dObj = new Date(selectedYear, selectedMonthNum - 1, dayNum);
                          const dayName = dObj.toLocaleDateString('id-ID', { weekday: 'long' });
                          const isWeekend = dObj.getDay() === 0 || dObj.getDay() === 6;

                          const dayTrx = transactions.filter((t) => t.tanggal.startsWith(dStr));
                          const dTrxCount = dayTrx.length;
                          const dItemsCount = dayTrx.reduce((acc, t) => acc + (t.items ? t.items.reduce((s, i) => s + i.jumlah, 0) : 1), 0);
                          const dTunai = dayTrx.filter((t) => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0);
                          const dQris = dayTrx.filter((t) => t.metode_pembayaran === 'QRIS').reduce((s, t) => s + t.total_harga, 0);
                          const dSaldo = dayTrx.filter((t) => t.metode_pembayaran === 'Saldo Siswa').reduce((s, t) => s + t.total_harga, 0);
                          const dTotal = dTunai + dQris + dSaldo;
                          const closing = closings.find((c) => c.tanggal === dStr);

                          return (
                            <tr
                              key={dStr}
                              onClick={() => {
                                setExcelSelectedDate(dStr);
                                setExcelActiveSheet('harian');
                                playSound('click');
                              }}
                              className={`cursor-pointer transition ${
                                dTotal > 0
                                  ? 'hover:bg-emerald-500/15'
                                  : isWeekend
                                  ? 'opacity-60 bg-slate-950/40'
                                  : 'hover:bg-slate-800/40'
                              }`}
                              title="Klik untuk membuka rincian transaksi harian tanggal ini"
                            >
                              <td className="excel-row-header">{dayNum}</td>
                              <td className="text-center font-mono text-slate-400">{dayNum}</td>
                              <td className="font-mono font-bold text-slate-200">{dStr}</td>
                              <td className={`font-semibold ${isWeekend ? 'text-amber-400' : 'text-slate-300'}`}>{dayName}</td>
                              <td className="text-center font-mono text-slate-300">{dTrxCount > 0 ? `${dTrxCount} trx` : '-'}</td>
                              <td className="text-center font-mono text-slate-300">{dItemsCount > 0 ? `${dItemsCount} porsi` : '-'}</td>
                              <td className="text-right font-mono text-slate-300">{dTunai > 0 ? formatRupiah(dTunai) : '-'}</td>
                              <td className="text-right font-mono text-slate-300">{dQris > 0 ? formatRupiah(dQris) : '-'}</td>
                              <td className="text-right font-mono text-slate-300">{dSaldo > 0 ? formatRupiah(dSaldo) : '-'}</td>
                              <td className="text-right font-mono font-black text-emerald-400 bg-emerald-950/20">
                                {dTotal > 0 ? formatRupiah(dTotal) : '-'}
                              </td>
                              <td className="text-center">
                                {closing ? (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    closing.status === 'pas'
                                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                      : closing.status === 'lebih'
                                      ? 'bg-amber-950 text-amber-300 border-amber-600'
                                      : 'bg-rose-950 text-rose-300 border-rose-600'
                                  }`}>
                                    {closing.status.toUpperCase()}
                                  </span>
                                ) : dTrxCount > 0 ? (
                                  <span className="text-[10px] font-bold text-amber-400">Belum Closing</span>
                                ) : (
                                  <span className="text-slate-600">-</span>
                                )}
                              </td>
                              <td className="text-center font-mono font-bold">
                                {closing ? (
                                  closing.selisih === 0 ? (
                                    <span className="text-emerald-400">Rp 0 (Pas)</span>
                                  ) : closing.selisih > 0 ? (
                                    <span className="text-amber-300">+{formatRupiah(closing.selisih)}</span>
                                  ) : (
                                    <span className="text-rose-400">{formatRupiah(closing.selisih)}</span>
                                  )
                                ) : '-'}
                              </td>
                              <td className="text-slate-400 text-[11px] truncate max-w-[200px]">
                                {closing ? `${closing.kasir_nama}: ${closing.catatan || 'OK'}` : isWeekend ? 'Libur Akhir Pekan' : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      {/* Excel Formula Summary Footer */}
                      <tfoot>
                        <tr className="bg-slate-900 font-bold border-t-2 border-emerald-600 text-xs text-slate-100">
                          <td className="excel-row-header font-bold text-emerald-400">SUM</td>
                          <td colSpan="3" className="text-right text-emerald-300 font-mono pr-3">
                            TOTAL FORMULA =SUM(Bulan_{formatMonthYear(excelSelectedMonth)}) :
                          </td>
                          <td className="text-center font-mono text-slate-100">{monthlyTransactions.length} trx</td>
                          <td className="text-center font-mono text-slate-100">
                            {monthlyTransactions.reduce((acc, t) => acc + (t.items ? t.items.reduce((s, i) => s + i.jumlah, 0) : 1), 0)} porsi
                          </td>
                          <td className="text-right font-mono text-slate-200">{formatRupiah(monthlyTotalTunai)}</td>
                          <td className="text-right font-mono text-slate-200">{formatRupiah(monthlyTotalQris)}</td>
                          <td className="text-right font-mono text-slate-200">{formatRupiah(monthlyTotalSaldo)}</td>
                          <td className="text-right font-mono text-base font-black text-emerald-400 bg-emerald-950/60">
                            {formatRupiah(monthlyGrandTotal)}
                          </td>
                          <td className="text-center font-mono text-slate-300">{monthlyClosings.length} Hari Tutup</td>
                          <td className="text-center font-mono font-bold text-amber-300">
                            {monthlyTotalSelisih >= 0 ? `+${formatRupiah(monthlyTotalSelisih)}` : formatRupiah(monthlyTotalSelisih)}
                          </td>
                          <td className="text-slate-400 text-[11px] italic">Laporan Bulanan Lengkap</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* ========================================================== */}
            {/* SHEET 3: REKAP SISWA (BERJEJER KRONOLOGIS LENGKAP & MATRIX) */}
            {/* ========================================================== */}
            {excelActiveSheet === 'siswa' && (() => {
              const [selectedYear, selectedMonthNum] = excelSelectedMonth.split('-').map(Number);
              const totalDaysInMonth = new Date(selectedYear, selectedMonthNum, 0).getDate();

              const studentRecords = students.map((st) => {
                const sTrx = transactions.filter((t) => {
                  const matchMonth = !excelSelectedMonth || t.tanggal.startsWith(excelSelectedMonth);
                  return t.id_siswa === st.id_siswa && matchMonth;
                }).sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));

                const totalSpent = sTrx.reduce((s, t) => s + t.total_harga, 0);
                const visitCount = sTrx.length;

                // Favorite menu calculation
                const menuCounts = {};
                sTrx.forEach((trx) => {
                  (trx.items || []).forEach((item) => {
                    menuCounts[item.nama_menu] = (menuCounts[item.nama_menu] || 0) + item.jumlah;
                  });
                });
                const favMenu = Object.entries(menuCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

                // Daily matrix 1..31
                const dailyMatrix = {};
                for (let d = 1; d <= totalDaysInMonth; d++) {
                  const dayKey = `${excelSelectedMonth}-${String(d).padStart(2, '0')}`;
                  const daySpent = sTrx.filter((t) => t.tanggal.startsWith(dayKey)).reduce((s, t) => s + t.total_harga, 0);
                  dailyMatrix[d] = daySpent;
                }

                return {
                  ...st,
                  transactions: sTrx,
                  totalSpent,
                  visitCount,
                  favMenu,
                  dailyMatrix
                };
              }).filter((st) => {
                const query = excelSearchQuery.toLowerCase();
                const matchesSearch = !query || st.nama.toLowerCase().includes(query) || st.kelas.toLowerCase().includes(query) || st.nomor_induk.toLowerCase().includes(query);
                const matchesStudent = excelSelectedStudent === 'all' || st.id_siswa === excelSelectedStudent;
                return matchesSearch && matchesStudent;
              });

              return (
                <div className="space-y-4">
                  {/* View Mode Switcher Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 p-4 rounded-2xl border border-slate-800">
                    <div>
                      <h3 className="font-extrabold text-base text-slate-100 flex items-center space-x-2">
                        <span>👥</span>
                        <span>Rekapitulasi Pembelian Siswa & Pelanggan Kantin</span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Nama orang yang sama berjejer dengan tanggal, bulan, tahun, rincian menu, dan metode pembayaran tertulis jelas.
                      </p>
                    </div>

                    {/* Mode Toggle Buttons */}
                    <div className="flex items-center space-x-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                      <button
                        onClick={() => { playSound('click'); setExcelStudentViewMode('cards'); }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                          excelStudentViewMode === 'cards'
                            ? 'bg-emerald-500 text-slate-950 shadow-md'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span>📜</span>
                        <span>Berjejer Kronologis Per Orang</span>
                      </button>

                      <button
                        onClick={() => { playSound('click'); setExcelStudentViewMode('matrix'); }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                          excelStudentViewMode === 'matrix'
                            ? 'bg-emerald-500 text-slate-950 shadow-md'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span>📊</span>
                        <span>Tabel Matrix Horizontal (1-31)</span>
                      </button>
                    </div>
                  </div>

                  {/* MODE 1: TAMPILAN BERJEJER KRONOLOGIS PER ORANG (LEDGER CARDS & TABLES) */}
                  {excelStudentViewMode === 'cards' && (
                    <div className="space-y-6">
                      {studentRecords.map((st) => (
                        <div key={st.id_siswa} className="glass-panel p-5 rounded-3xl border-slate-800 shadow-xl space-y-4">
                          {/* Student Header Card */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                            <div className="flex items-center space-x-3.5">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center font-black text-slate-950 text-xl shadow-lg">
                                {st.nama.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center space-x-2">
                                  <h4 className="font-black text-base text-slate-100">{st.nama}</h4>
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-mono font-bold border border-emerald-800">
                                    {st.kelas}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400 font-mono">
                                  {st.nomor_induk} • ID: {st.id_siswa}
                                </div>
                              </div>
                            </div>

                            {/* Summary Stats for this Student */}
                            <div className="flex flex-wrap items-center gap-4 text-xs">
                              <div className="p-2 px-3 rounded-xl bg-slate-950/80 border border-slate-800">
                                <div className="text-[10px] text-slate-400">Total Belanja Bulan Ini:</div>
                                <div className="font-extrabold text-emerald-400 text-sm">{formatRupiah(st.totalSpent)}</div>
                              </div>
                              <div className="p-2 px-3 rounded-xl bg-slate-950/80 border border-slate-800">
                                <div className="text-[10px] text-slate-400">Frekuensi Jajan:</div>
                                <div className="font-extrabold text-indigo-300 text-sm">{st.visitCount} Kali</div>
                              </div>
                              <div className="p-2 px-3 rounded-xl bg-slate-950/80 border border-slate-800">
                                <div className="text-[10px] text-slate-400">Sisa Saldo E-Kantin:</div>
                                <div className="font-extrabold text-teal-400 text-sm">{formatRupiah(st.saldo)}</div>
                              </div>
                            </div>
                          </div>

                          {/* Student Chronological Purchases Table */}
                          {st.transactions.length === 0 ? (
                            <div className="py-6 text-center text-slate-500 text-xs">
                              Belum ada transaksi untuk siswa ini pada periode {formatMonthYear(excelSelectedMonth)}.
                            </div>
                          ) : (
                            <div className="excel-table-container">
                              <table className="excel-grid-table">
                                <thead>
                                  <tr>
                                    <th className="excel-row-header">#</th>
                                    <th className="min-w-[50px] text-center">No</th>
                                    <th className="min-w-[140px]">Tanggal, Bulan & Tahun</th>
                                    <th className="min-w-[80px]">Waktu / Jam</th>
                                    <th className="min-w-[130px]">No Transaksi</th>
                                    <th className="min-w-[220px]">Menu Yang Dibeli & Qty</th>
                                    <th className="min-w-[120px] text-right bg-emerald-950/40 text-emerald-300">Total Bayar</th>
                                    <th className="min-w-[120px] text-center">Metode Pembayaran</th>
                                    <th className="min-w-[110px]">Kasir</th>
                                    <th className="min-w-[140px]">Catatan</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {st.transactions.map((trx, tIdx) => {
                                    return (
                                      <tr key={trx.id_transaksi} className="hover:bg-emerald-500/10 transition">
                                        <td className="excel-row-header">{tIdx + 1}</td>
                                        <td className="text-center font-mono text-slate-400">{tIdx + 1}</td>
                                        <td className="font-bold text-slate-100 font-mono">
                                          {formatFullDate(trx.tanggal)}
                                        </td>
                                        <td className="font-mono text-slate-300">{formatTimeOnly(trx.tanggal)}</td>
                                        <td className="font-mono text-emerald-400 font-bold">{trx.id_transaksi}</td>
                                        <td className="text-slate-200">
                                          {(trx.items || []).map((it, iIdx) => (
                                            <div key={iIdx} className="text-[11px]">
                                              • <span className="font-semibold">{it.nama_menu}</span> <span className="text-emerald-400">({it.jumlah}x @{formatRupiah(it.harga_satuan)})</span>
                                            </div>
                                          ))}
                                        </td>
                                        <td className="text-right font-mono font-black text-emerald-400 bg-emerald-950/20">
                                          {formatRupiah(trx.total_harga)}
                                        </td>
                                        <td className="text-center">
                                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                            trx.metode_pembayaran === 'Tunai'
                                              ? 'bg-amber-950/80 border-amber-600 text-amber-300'
                                              : trx.metode_pembayaran === 'QRIS'
                                              ? 'bg-indigo-950/80 border-indigo-600 text-indigo-300'
                                              : 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                                          }`}>
                                            {trx.metode_pembayaran}
                                          </span>
                                        </td>
                                        <td className="text-slate-300">{trx.kasir_nama || 'Ibu Kantin Siti'}</td>
                                        <td className="text-slate-400 italic">{trx.catatan || '-'}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot>
                                  <tr className="bg-slate-900 font-bold border-t border-emerald-600 text-xs">
                                    <td className="excel-row-header">TOTAL</td>
                                    <td colSpan="5" className="text-right text-emerald-300 pr-3 font-mono">
                                      Total Belanja {st.nama} ({st.visitCount} Transaksi):
                                    </td>
                                    <td className="text-right font-mono text-emerald-400 font-black text-sm bg-emerald-950/60">
                                      {formatRupiah(st.totalSpent)}
                                    </td>
                                    <td colSpan="3" className="text-slate-400 text-[11px] italic">
                                      Menu Favorit: <b className="text-slate-200">{st.favMenu}</b>
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* MODE 2: TABEL PIVOT MATRIX HORIZONTAL (1-31 HARI ALA EXCEL) */}
                  {excelStudentViewMode === 'matrix' && (
                    <div className="excel-table-container shadow-2xl">
                      <table className="excel-grid-table">
                        <thead>
                          <tr>
                            <th className="excel-row-header">#</th>
                            <th className="min-w-[50px] text-center">No</th>
                            <th className="min-w-[160px]">Nama Siswa</th>
                            <th className="min-w-[90px]">Kelas</th>
                            <th className="min-w-[100px]">NIS</th>
                            {Array.from({ length: totalDaysInMonth }).map((_, dIdx) => (
                              <th key={dIdx} className="min-w-[65px] text-center font-mono">
                                Tgl {String(dIdx + 1).padStart(2, '0')}
                              </th>
                            ))}
                            <th className="min-w-[130px] text-right bg-emerald-950/50 text-emerald-300 font-bold">
                              TOTAL SEBULAN
                            </th>
                            <th className="min-w-[100px] text-center">Jml Kunjungan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentRecords.map((st, sIdx) => (
                            <tr key={st.id_siswa} className="hover:bg-emerald-500/10 transition">
                              <td className="excel-row-header">{sIdx + 1}</td>
                              <td className="text-center font-mono text-slate-400">{sIdx + 1}</td>
                              <td className="font-bold text-slate-100">{st.nama}</td>
                              <td className="text-slate-300">{st.kelas}</td>
                              <td className="font-mono text-slate-400">{st.nomor_induk}</td>
                              {Array.from({ length: totalDaysInMonth }).map((_, dIdx) => {
                                const dayNum = dIdx + 1;
                                const spent = st.dailyMatrix[dayNum] || 0;
                                return (
                                  <td
                                    key={dayNum}
                                    className={`text-center font-mono text-[11px] ${
                                      spent > 0 ? 'font-bold text-emerald-300 bg-emerald-950/20' : 'text-slate-600'
                                    }`}
                                  >
                                    {spent > 0 ? formatRupiah(spent) : '-'}
                                  </td>
                                );
                              })}
                              <td className="text-right font-mono font-black text-emerald-400 bg-emerald-950/40">
                                {formatRupiah(st.totalSpent)}
                              </td>
                              <td className="text-center font-mono font-bold text-indigo-300">
                                {st.visitCount}x
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-900 font-bold border-t-2 border-emerald-600 text-xs text-slate-100">
                            <td className="excel-row-header font-bold text-emerald-400">SUM</td>
                            <td colSpan="4" className="text-right text-emerald-300 font-mono pr-3">
                              TOTAL PENDAPATAN HARIAN DARI SISWA:
                            </td>
                            {Array.from({ length: totalDaysInMonth }).map((_, dIdx) => {
                              const dayNum = dIdx + 1;
                              const totalDay = studentRecords.reduce((s, st) => s + (st.dailyMatrix[dayNum] || 0), 0);
                              return (
                                <td key={dayNum} className="text-center font-mono text-[11px] font-black text-emerald-400 bg-emerald-950/40">
                                  {totalDay > 0 ? formatRupiah(totalDay) : '-'}
                                </td>
                              );
                            })}
                            <td className="text-right font-mono text-emerald-400 font-black text-sm bg-emerald-950/80">
                              {formatRupiah(studentRecords.reduce((s, st) => s + st.totalSpent, 0))}
                            </td>
                            <td className="text-center font-mono text-indigo-300">
                              {studentRecords.reduce((s, st) => s + st.visitCount, 0)}x Total
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ========================================================== */}
            {/* SHEET 4: REKONSILIASI & AUDIT KAS (SELISIH KURANG / LEBIH) */}
            {/* ========================================================== */}
            {excelActiveSheet === 'selisih' && (() => {
              const allReconciliations = [...closings].sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
              const totalPasCount = allReconciliations.filter((c) => c.status === 'pas').length;
              const totalLebihCount = allReconciliations.filter((c) => c.status === 'lebih').length;
              const totalKurangCount = allReconciliations.filter((c) => c.status === 'kurang').length;
              const netCumulativeDiscrepancy = allReconciliations.reduce((s, c) => s + (c.selisih || 0), 0);

              return (
                <div className="space-y-4">
                  {/* Reconciliation Overview Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    <div className="glass-panel p-4 rounded-2xl border-slate-800 space-y-1">
                      <div className="text-[11px] text-slate-400 font-semibold flex justify-between">
                        <span>Total Sesi Closing</span>
                        <span>📋</span>
                      </div>
                      <div className="text-xl font-black text-indigo-400">{allReconciliations.length} Hari</div>
                      <div className="text-[10px] text-slate-400">Riwayat audit tersimpan</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-emerald-900/60 space-y-1">
                      <div className="text-[11px] text-emerald-400 font-semibold flex justify-between">
                        <span>Closing Pas / Match</span>
                        <span>🟢</span>
                      </div>
                      <div className="text-xl font-black text-emerald-400">{totalPasCount} Hari</div>
                      <div className="text-[10px] text-slate-400">Selisih tepat Rp 0</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-amber-900/60 space-y-1">
                      <div className="text-[11px] text-amber-400 font-semibold flex justify-between">
                        <span>Closing Lebih (Surplus)</span>
                        <span>🟡</span>
                      </div>
                      <div className="text-xl font-black text-amber-400">{totalLebihCount} Hari</div>
                      <div className="text-[10px] text-slate-400">Uang fisik lebih dari sistem</div>
                    </div>

                    <div className="glass-panel p-4 rounded-2xl border-rose-900/60 space-y-1">
                      <div className="text-[11px] text-rose-400 font-semibold flex justify-between">
                        <span>Closing Kurang (Defisit)</span>
                        <span>🔴</span>
                      </div>
                      <div className="text-xl font-black text-rose-400">{totalKurangCount} Hari</div>
                      <div className="text-[10px] text-slate-400">Uang fisik kurang dari sistem</div>
                    </div>

                    <div className={`p-4 rounded-2xl border space-y-1 ${
                      netCumulativeDiscrepancy === 0
                        ? 'bg-emerald-950/60 border-emerald-600 text-emerald-300'
                        : netCumulativeDiscrepancy > 0
                        ? 'bg-amber-950/60 border-amber-600 text-amber-300'
                        : 'bg-rose-950/60 border-rose-600 text-rose-300'
                    }`}>
                      <div className="text-[10px] font-bold uppercase tracking-wider flex justify-between">
                        <span>Net Akumulasi Selisih</span>
                        <span>⚖️</span>
                      </div>
                      <div className="text-xl font-black">
                        {netCumulativeDiscrepancy >= 0 ? `+${formatRupiah(netCumulativeDiscrepancy)}` : formatRupiah(netCumulativeDiscrepancy)}
                      </div>
                      <div className="text-[10px] opacity-80">Total selisih seluruh periode</div>
                    </div>
                  </div>

                  {/* Reconciliation Table */}
                  <div className="excel-table-container shadow-2xl">
                    <table className="excel-grid-table">
                      <thead>
                        <tr>
                          <th className="excel-row-header">#</th>
                          <th className="min-w-[50px] text-center">No</th>
                          <th className="min-w-[130px]">ID Closing</th>
                          <th className="min-w-[140px]">Tanggal Tutup Kasir</th>
                          <th className="min-w-[140px]">Kasir Bertugas</th>
                          <th className="min-w-[120px] text-right">Modal Awal Kasir</th>
                          <th className="min-w-[130px] text-right">Penjualan Tunai</th>
                          <th className="min-w-[140px] text-right bg-slate-900 text-slate-300">Seharusnya Di Laci</th>
                          <th className="min-w-[140px] text-right bg-emerald-950/40 text-emerald-300">Uang Fisik Dihitung</th>
                          <th className="min-w-[130px] text-center">Nilai Selisih</th>
                          <th className="min-w-[120px] text-center">Status Audit</th>
                          <th className="min-w-[220px]">Keterangan / Alasan Selisih</th>
                          <th className="min-w-[120px] text-center">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allReconciliations.length === 0 ? (
                          <tr>
                            <td colSpan="13" className="py-10 text-center text-slate-500 text-xs">
                              Belum ada catatan rekonsiliasi kas. Klik tombol "Tutup Kasir Hari Ini" untuk membuat penutupan kasir pertama.
                            </td>
                          </tr>
                        ) : (
                          allReconciliations.map((c, idx) => {
                            const expectedInDrawer = (c.modal_awal || 0) + (c.total_tunai_sistem || 0);
                            return (
                              <tr key={c.id_closing} className="hover:bg-emerald-500/10 transition">
                                <td className="excel-row-header">{idx + 1}</td>
                                <td className="text-center font-mono text-slate-400">{idx + 1}</td>
                                <td className="font-mono font-bold text-emerald-400">{c.id_closing}</td>
                                <td className="font-bold text-slate-100 font-mono">{formatFullDate(c.tanggal)}</td>
                                <td className="text-slate-200">{c.kasir_nama}</td>
                                <td className="text-right font-mono text-slate-300">{formatRupiah(c.modal_awal)}</td>
                                <td className="text-right font-mono text-amber-400 font-semibold">{formatRupiah(c.total_tunai_sistem)}</td>
                                <td className="text-right font-mono font-bold text-slate-200 bg-slate-900/60">{formatRupiah(expectedInDrawer)}</td>
                                <td className="text-right font-mono font-black text-emerald-400 bg-emerald-950/20">{formatRupiah(c.total_uang_fisik)}</td>
                                <td className="text-center font-mono font-black">
                                  {c.selisih === 0 ? (
                                    <span className="text-emerald-400">Rp 0 (Pas)</span>
                                  ) : c.selisih > 0 ? (
                                    <span className="text-amber-300">+{formatRupiah(c.selisih)}</span>
                                  ) : (
                                    <span className="text-rose-400">{formatRupiah(c.selisih)}</span>
                                  )}
                                </td>
                                <td className="text-center">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                                    c.status === 'pas'
                                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                      : c.status === 'lebih'
                                      ? 'bg-amber-950 text-amber-300 border-amber-600'
                                      : 'bg-rose-950 text-rose-300 border-rose-600'
                                  }`}>
                                    {c.status.toUpperCase()}
                                  </span>
                                </td>
                                <td className="text-slate-300 text-[11px]">{c.catatan || '-'}</td>
                                <td className="text-center">
                                  <div className="flex items-center justify-center space-x-1.5">
                                    <button
                                      onClick={() => setClosingReceiptModal(c)}
                                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                                      title="Cetak Berita Acara"
                                    >
                                      🖨️
                                    </button>
                                    <button
                                      onClick={() => handleDeleteClosing(c.id_closing)}
                                      className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs"
                                      title="Hapus Rekon"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

          </div>
        )}

        {/* 5. TAB: LAPORAN & ANALYTICS DASHBOARD */}
        {activeTab === 'laporan' && (
          <div className="space-y-6 animate-fade-in">
            {/* Direct Link to Excel Spreadsheet View */}
            <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900 to-teal-950/80 p-4 rounded-2xl border border-emerald-600/40 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center space-x-3">
                <div className="text-3xl">📗</div>
                <div>
                  <h4 className="font-extrabold text-sm text-emerald-300">
                    Buka Sistem Rekapitulasi Pembukuan & Tutup Kasir Format Excel
                  </h4>
                  <p className="text-xs text-slate-300">
                    Tabel grid Excel interaktif, ekspor multi-sheet .XLSX, rincian pembeli berjejer, dan rekonsiliasi selisih kas.
                  </p>
                </div>
              </div>
              <button
                onClick={() => { playSound('click'); setActiveTab('excel_report'); }}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md transition whitespace-nowrap"
              >
                📊 Buka Lembar Kerja Excel ➔
              </button>
            </div>
            
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-panel p-5 rounded-2xl border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Total Pendapatan (Omset)</span>
                  <span className="text-emerald-400 text-base">💰</span>
                </div>
                <div className="text-2xl font-black text-emerald-400">
                  {formatRupiah(transactions.reduce((s, t) => s + t.total_harga, 0))}
                </div>
                <div className="text-[11px] text-slate-400">Dari seluruh riwayat pesanan</div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Total Transaksi Selesai</span>
                  <span className="text-indigo-400 text-base">🛒</span>
                </div>
                <div className="text-2xl font-black text-indigo-400">
                  {transactions.length}
                </div>
                <div className="text-[11px] text-slate-400">Pesanan berhasil diproses</div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Rata-Rata Nilai Belanja</span>
                  <span className="text-amber-400 text-base">📊</span>
                </div>
                <div className="text-2xl font-black text-amber-400">
                  {formatRupiah(transactions.length ? transactions.reduce((s, t) => s + t.total_harga, 0) / transactions.length : 0)}
                </div>
                <div className="text-[11px] text-slate-400">Per transaksi siswa</div>
              </div>

              <div className="glass-panel p-5 rounded-2xl border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Total Saldo E-Kantin Siswa</span>
                  <span className="text-teal-400 text-base">💳</span>
                </div>
                <div className="text-2xl font-black text-teal-400">
                  {formatRupiah(students.reduce((s, st) => s + st.saldo, 0))}
                </div>
                <div className="text-[11px] text-slate-400">Tersimpan di akun siswa</div>
              </div>
            </div>

            {/* Top Selling Menus & Payment Breakdown Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Laporan Menu Terlaris (7 cols) */}
              <div className="lg:col-span-7 glass-panel p-5 rounded-2xl space-y-4 shadow-lg border-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-100 flex items-center space-x-2">
                      <span>🏆</span>
                      <span>Laporan Menu Terlaris (Best Sellers)</span>
                    </h3>
                    <p className="text-xs text-slate-400">Makanan dan minuman paling banyak dibeli siswa.</p>
                  </div>
                </div>

                {/* Top Selling Ranking List */}
                <div className="space-y-3">
                  {(() => {
                    const salesMap = {};
                    transactions.forEach((trx) => {
                      if (trx.items) {
                        trx.items.forEach((item) => {
                          if (!salesMap[item.id_menu]) {
                            salesMap[item.id_menu] = { id_menu: item.id_menu, nama_menu: item.nama_menu, qty: 0, omset: 0 };
                          }
                          salesMap[item.id_menu].qty += item.jumlah;
                          salesMap[item.id_menu].omset += item.subtotal;
                        });
                      }
                    });
                    const sorted = Object.values(salesMap).sort((a, b) => b.qty - a.qty).slice(0, 5);
                    const maxQty = sorted[0]?.qty || 1;

                    return sorted.map((top, idx) => {
                      const menuObj = menus.find((m) => m.id_menu === top.id_menu);
                      const pct = Math.round((top.qty / maxQty) * 100);

                      return (
                        <div key={top.id_menu} className="space-y-1.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center space-x-2">
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                                idx === 0 ? 'bg-amber-400 text-slate-950' :
                                idx === 1 ? 'bg-slate-300 text-slate-950' :
                                idx === 2 ? 'bg-amber-700 text-slate-100' :
                                'bg-slate-800 text-slate-400'
                              }`}>
                                {idx + 1}
                              </span>
                              <span className="font-bold text-slate-100">{top.nama_menu}</span>
                              {menuObj && <span className="text-[10px] text-slate-500">({menuObj.kategori})</span>}
                            </div>
                            <div className="text-right">
                              <span className="font-extrabold text-emerald-400">{top.qty} terjual</span>
                              <span className="text-slate-400 text-[11px] ml-2">({formatRupiah(top.omset)})</span>
                            </div>
                          </div>
                          {/* Progress Bar */}
                          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Laporan Metode Pembayaran & Kategori (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                
                {/* Payment Breakdown Card */}
                <div className="glass-panel p-5 rounded-2xl space-y-4 shadow-lg border-slate-800">
                  <h3 className="font-bold text-base text-slate-100 flex items-center space-x-2">
                    <span>💳</span>
                    <span>Metode Pembayaran</span>
                  </h3>
                  <div className="space-y-2.5">
                    {['Tunai', 'QRIS', 'Saldo Siswa'].map((method) => {
                      const count = transactions.filter((t) => t.metode_pembayaran === method).length;
                      const totalNom = transactions
                        .filter((t) => t.metode_pembayaran === method)
                        .reduce((s, t) => s + t.total_harga, 0);
                      const totalAll = transactions.reduce((s, t) => s + t.total_harga, 0) || 1;
                      const pct = Math.round((totalNom / totalAll) * 100);

                      return (
                        <div key={method} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-300">{method}</span>
                            <span className="text-slate-100">{formatRupiah(totalNom)} ({pct}%)</span>
                          </div>
                          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                method === 'Tunai' ? 'bg-amber-400' :
                                method === 'QRIS' ? 'bg-indigo-400' :
                                'bg-emerald-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Print Ready Report Button */}
                <div className="glass-panel p-4 rounded-2xl text-center space-y-2">
                  <p className="text-xs text-slate-400">Cetak rekapitulasi laporan pendapatan harian untuk pembukuan sekolah.</p>
                  <button
                    onClick={() => window.print()}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs border border-slate-700 transition"
                  >
                    🖨️ Cetak / Simpan PDF Laporan
                  </button>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* 6. TAB: DATA SISWA / PEMBELI (E-KANTIN) */}
        {activeTab === 'siswa' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-base text-slate-100">Data Siswa / Pembeli (Kartu E-Kantin)</h3>
                <p className="text-xs text-slate-400">Kelola identitas siswa, kelas, nomor induk (NIS), dan top-up saldo cashless.</p>
              </div>
              <button
                onClick={() => setStudentModal({ open: true, mode: 'create', data: null })}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20"
              >
                + Tambah Siswa Baru
              </button>
            </div>

            <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3.5">ID Siswa</th>
                      <th className="px-4 py-3.5">Nama Lengkap</th>
                      <th className="px-4 py-3.5">Kelas</th>
                      <th className="px-4 py-3.5">Nomor Induk (NIS)</th>
                      <th className="px-4 py-3.5">Saldo E-Kantin</th>
                      <th className="px-4 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {students.map((student) => (
                      <tr key={student.id_siswa} className="hover:bg-slate-900/50 transition">
                        <td className="px-4 py-3 font-mono text-slate-400">{student.id_siswa}</td>
                        <td className="px-4 py-3 font-bold text-slate-100">{student.nama}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                            {student.kelas}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300">{student.nomor_induk}</td>
                        <td className="px-4 py-3 font-extrabold text-emerald-400 text-sm">
                          {formatRupiah(student.saldo)}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1">
                          <button
                            onClick={() => setTopupModal({ open: true, student, amount: 25000 })}
                            className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold transition"
                          >
                            💰 Top-Up Saldo
                          </button>
                          <button
                            onClick={() => setStudentModal({ open: true, mode: 'edit', data: student })}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 text-[11px] font-semibold transition"
                          >
                            ✏️ Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 7. TAB: DATA SUPPLIER */}
        {activeTab === 'supplier' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-base text-slate-100">Data Mitra Supplier Kantin</h3>
                <p className="text-xs text-slate-400">Pemasok bahan makanan, minuman, dan kemasan higienis kantin sekolah.</p>
              </div>
              <button
                onClick={() => setSupplierModal({ open: true, data: null })}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20"
              >
                + Tambah Supplier Baru
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {suppliers.map((sup) => (
                <div key={sup.id_supplier} className="glass-panel p-5 rounded-2xl border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-emerald-400 font-bold">{sup.id_supplier}</span>
                    <button
                      onClick={() => setSupplierModal({ open: true, data: sup })}
                      className="text-xs text-indigo-300 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-slate-100">{sup.nama_supplier}</h4>
                    <p className="text-xs text-slate-400 mt-1">{sup.alamat}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Kontak/WA:</span>
                    <span className="font-mono font-bold text-slate-200">{sup.kontak}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. TAB: RATING & FEEDBACK */}
        {activeTab === 'feedback' && (
          <div className="space-y-5 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-base text-slate-100">Rating & Ulasan Siswa</h3>
                <p className="text-xs text-slate-400">Kumpulan testimoni, kepuasan rasa, dan evaluasi kualitas kantin sekolah.</p>
              </div>
              <button
                onClick={() => setFeedbackModal({ open: true, menuId: menus[0]?.id_menu || '', studentId: students[0]?.id_siswa || '', rating: 5, comment: '' })}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20"
              >
                ⭐ Tulis Ulasan Baru
              </button>
            </div>

            {/* Feedback Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {feedbacks.map((fb) => {
                const menuObj = menus.find((m) => m.id_menu === fb.id_menu);
                const studentObj = students.find((s) => s.id_siswa === fb.id_siswa);
                return (
                  <div key={fb.id_feedback} className="glass-panel p-4 rounded-2xl border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-emerald-400 text-[11px] font-bold">
                        {menuObj ? menuObj.nama_menu : fb.id_menu}
                      </span>
                      <div className="flex text-amber-400 text-xs">
                        {'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 italic">
                      "{fb.komentar}"
                    </p>
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Oleh: <strong className="text-slate-300">{studentObj ? studentObj.nama : 'Siswa'}</strong></span>
                      <span>{formatDate(fb.tanggal)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </main>
        </div>
      )}

      {/* --- MODAL: THERMAL RECEIPT (STRUK PEMBELIAN) --- */}
      {receiptModalTrx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl space-y-4 p-5 animate-pop-in">
            
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-100 flex items-center space-x-1.5">
                <span>🧾</span>
                <span>Struk Transaksi Kasir</span>
              </h3>
              <button
                onClick={() => setReceiptModalTrx(null)}
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Area Struk Fisik / Print Area */}
            <div id="thermal-receipt-area" className="bg-white text-slate-900 p-4 rounded-xl receipt-font text-xs space-y-2.5 shadow-inner border border-slate-300">
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-400 pb-2">
                <div className="font-black text-sm uppercase">KANTIN SEHAT SEKOLAH</div>
                <div className="text-[10px]">Jl. Pendidikan No. 1, Smart Campus</div>
                <div className="text-[10px]">Telp: (021) 7890-1234</div>
              </div>

              <div className="text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span>No. Trx:</span>
                  <span className="font-bold">{receiptModalTrx.id_transaksi}</span>
                </div>
                <div className="flex justify-between">
                  <span>Waktu:</span>
                  <span>{formatDate(receiptModalTrx.tanggal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir:</span>
                  <span>{receiptModalTrx.kasir_nama || 'Ibu Kantin'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pembeli:</span>
                  <span className="font-bold">{receiptModalTrx.nama_siswa || 'Umum'} ({receiptModalTrx.kelas_siswa || '-'})</span>
                </div>
              </div>

              {/* Items List */}
              <div className="border-t border-b border-dashed border-slate-400 py-2 space-y-1 text-[11px]">
                {receiptModalTrx.items && receiptModalTrx.items.map((it, idx) => (
                  <div key={idx}>
                    <div className="font-semibold">{it.nama_menu}</div>
                    <div className="flex justify-between text-[10px] text-slate-600 pl-2">
                      <span>{it.jumlah} x {formatRupiah(it.harga_satuan)}</span>
                      <span className="font-bold text-slate-900">{formatRupiah(it.subtotal)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between font-extrabold">
                  <span>TOTAL:</span>
                  <span>{formatRupiah(receiptModalTrx.total_harga)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>Metode:</span>
                  <span>{receiptModalTrx.metode_pembayaran}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>Bayar:</span>
                  <span>{formatRupiah(receiptModalTrx.pembayaran?.jumlah_bayar || receiptModalTrx.total_harga)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>Kembali:</span>
                  <span>{formatRupiah(receiptModalTrx.pembayaran?.kembalian || 0)}</span>
                </div>
              </div>

              <div className="text-center pt-2 border-t border-dashed border-slate-400 text-[10px] space-y-0.5">
                <div>Terima kasih atas kunjungannya!</div>
                <div className="font-bold">Makan Sehat, Belajar Semangat 🍱</div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-2 pt-1 no-print">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition shadow-md"
              >
                🖨️ Cetak Struk Kasir
              </button>
              <button
                onClick={() => setReceiptModalTrx(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODAL: QRIS DINAMIS --- */}
      {qrisModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl p-5 space-y-4 text-center animate-pop-in shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">QRIS Standar Nasional</span>
              <button onClick={() => setQrisModalData(null)} className="text-slate-400 text-sm">✕</button>
            </div>

            <div className="bg-white p-4 rounded-2xl mx-auto inline-block shadow-md">
              <div className="text-slate-900 font-black text-sm tracking-tight mb-2">QRIS KANTIN SEKOLAH</div>
              {/* Fake QR Image placeholder with Canvas-like QR */}
              <div className="w-48 h-48 bg-slate-950 rounded-xl flex items-center justify-center p-2 relative overflow-hidden">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=KANTIN-PAY-${qrisModalData.amount}-${Date.now()}`}
                  alt="QRIS Code"
                  className="w-full h-full object-contain rounded"
                />
              </div>
              <div className="text-slate-900 font-mono text-[10px] font-bold mt-2">NMID: ID1029384756123</div>
            </div>

            <div>
              <div className="text-xs text-slate-400">Total Pembayaran:</div>
              <div className="text-xl font-black text-emerald-400">{formatRupiah(qrisModalData.amount)}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Siswa: {qrisModalData.studentName}</div>
            </div>

            <button
              onClick={qrisModalData.isCustomerSelfOrder ? executeCustomerFinishOrder : executeFinishOrder}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20"
            >
              ✅ Simulasi Scan & Bayar Sukses
            </button>
          </div>
        </div>
      )}

      {/* --- MODAL: CREATE / EDIT MENU --- */}
      {menuModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-slate-100">
                {menuModal.mode === 'create' ? '🍲 Tambah Menu Kantin Baru' : '✏️ Edit Menu'}
              </h3>
              <button onClick={() => setMenuModal({ open: false, mode: 'create', data: null })} className="text-slate-400 text-sm">✕</button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                handleSaveMenu({
                  id_menu: menuModal.data?.id_menu,
                  nama_menu: formData.get('nama_menu'),
                  kategori: formData.get('kategori'),
                  subkategori: formData.get('subkategori'),
                  harga: formData.get('harga'),
                  stok: formData.get('stok'),
                  status: formData.get('status'),
                  deskripsi: formData.get('deskripsi'),
                  gambar: formData.get('gambar'),
                  id_supplier: formData.get('id_supplier')
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Nama Makanan / Minuman:</label>
                <input
                  type="text"
                  name="nama_menu"
                  required
                  defaultValue={menuModal.data?.nama_menu || ''}
                  placeholder="Contoh: Susu Cokelat / Ayam Geprek"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Kategori Utama:</label>
                  <select
                    name="kategori"
                    defaultValue={menuModal.data?.kategori || modalCategory}
                    onChange={(e) => setModalCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="Makanan Berat">🍲 Makanan Berat</option>
                    <option value="Makanan Ringan">🥪 Makanan Ringan / Snack</option>
                    <option value="Minuman">🥤 Minuman</option>
                    <option value="Paket Hemat">🍱 Paket Hemat</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Subkategori:</label>
                  <select
                    name="subkategori"
                    defaultValue={menuModal.data?.subkategori || (CATEGORY_DEFINITIONS[modalCategory]?.subcategories.filter(s => s !== 'Semua')[0] || 'Lainnya')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    {(CATEGORY_DEFINITIONS[modalCategory]?.subcategories || ['Nasi & Lauk', 'Susu', 'Kopi', 'Lainnya'])
                      .filter(s => s !== 'Semua')
                      .map((sub) => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Harga Jual (Rp):</label>
                  <input
                    type="number"
                    name="harga"
                    required
                    min="0"
                    defaultValue={menuModal.data?.harga || 10000}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Stok Awal (Porsi):</label>
                  <input
                    type="number"
                    name="stok"
                    required
                    min="0"
                    defaultValue={menuModal.data?.stok || 20}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Status Ketersediaan:</label>
                  <select
                    name="status"
                    defaultValue={menuModal.data?.status || 'tersedia'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="tersedia">Tersedia</option>
                    <option value="tidak">Tidak Tersedia</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Mitra Supplier:</label>
                  <select
                    name="id_supplier"
                    defaultValue={menuModal.data?.id_supplier || ''}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">-- Tanpa Supplier / Dapur Sendiri --</option>
                    {suppliers.map((s) => (
                      <option key={s.id_supplier} value={s.id_supplier}>{s.nama_supplier}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">URL Gambar Foto Makanan:</label>
                <input
                  type="url"
                  name="gambar"
                  defaultValue={menuModal.data?.gambar || ''}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-[11px]"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Deskripsi Singkat:</label>
                <textarea
                  name="deskripsi"
                  rows="2"
                  defaultValue={menuModal.data?.deskripsi || ''}
                  placeholder="Keterangan bahan dan rasa..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                ></textarea>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  Simpan Menu
                </button>
                <button
                  type="button"
                  onClick={() => setMenuModal({ open: false, mode: 'create', data: null })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: KELOLA HARGA CEPAT --- */}
      {priceModal.open && priceModal.menu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xs rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <h3 className="font-bold text-sm text-slate-100">🏷️ Ubah Harga Menu</h3>
            <div className="text-xs text-slate-400">
              Menu: <strong className="text-slate-200">{priceModal.menu.nama_menu}</strong>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Harga Baru (Rp):</label>
              <input
                type="number"
                value={priceModal.newPrice}
                onChange={(e) => setPriceModal({ ...priceModal, newPrice: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold focus:border-emerald-500 focus:outline-none text-sm"
              />
            </div>
            <div className="flex space-x-2 pt-2">
              <button
                onClick={handleUpdatePrice}
                className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Update Harga
              </button>
              <button
                onClick={() => setPriceModal({ open: false, menu: null, newPrice: '' })}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 text-xs"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: MUTASI STOK MASUK / KELUAR --- */}
      {stockModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-slate-100">
                {stockModal.type === 'masuk' ? '📥 Catat Stok Masuk (Restock)' : '📤 Catat Stok Keluar / Rusak'}
              </h3>
              <button onClick={() => setStockModal({ ...stockModal, open: false })} className="text-slate-400 text-sm">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Pilih Menu:</label>
                <select
                  value={stockModal.menuId}
                  onChange={(e) => setStockModal({ ...stockModal, menuId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  {menus.map((m) => (
                    <option key={m.id_menu} value={m.id_menu}>
                      {m.nama_menu} (Stok saat ini: {m.stok})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Jumlah Porsi ({stockModal.type === 'masuk' ? '+' : '-'}):</label>
                <input
                  type="number"
                  min="1"
                  value={stockModal.qty}
                  onChange={(e) => setStockModal({ ...stockModal, qty: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {stockModal.type === 'masuk' && (
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Supplier Pemasok:</label>
                  <select
                    value={stockModal.supplierId}
                    onChange={(e) => setStockModal({ ...stockModal, supplierId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">-- Dapur Sendiri --</option>
                    {suppliers.map((s) => (
                      <option key={s.id_supplier} value={s.id_supplier}>{s.nama_supplier}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Keterangan Mutasi:</label>
                <input
                  type="text"
                  placeholder="Contoh: Pasokan harian, rusak, kadaluarsa..."
                  value={stockModal.note}
                  onChange={(e) => setStockModal({ ...stockModal, note: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  onClick={handleSaveStockMutation}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs text-slate-950 ${
                    stockModal.type === 'masuk' ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-rose-500 hover:bg-rose-400'
                  }`}
                >
                  Simpan Mutasi Stok
                </button>
                <button
                  onClick={() => setStockModal({ ...stockModal, open: false })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: CREATE / EDIT SISWA --- */}
      {studentModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-slate-100">
                {studentModal.mode === 'create' ? '👨‍🎓 Tambah Siswa Baru' : '✏️ Edit Data Siswa'}
              </h3>
              <button onClick={() => setStudentModal({ open: false, mode: 'create', data: null })} className="text-slate-400 text-sm">✕</button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                handleSaveStudent({
                  id_siswa: studentModal.data?.id_siswa,
                  nama: fd.get('nama'),
                  kelas: fd.get('kelas'),
                  nomor_induk: fd.get('nomor_induk'),
                  saldo: fd.get('saldo')
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Nama Lengkap Siswa:</label>
                <input
                  type="text"
                  name="nama"
                  required
                  defaultValue={studentModal.data?.nama || ''}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Kelas / Kategori:</label>
                  <select
                    name="kelas"
                    defaultValue={studentModal.data?.kelas || 'Kelas 1 SD'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <optgroup label="🎒 SD (Kelas 1 - 6)">
                      <option value="Kelas 1 SD">Kelas 1 SD</option>
                      <option value="Kelas 2 SD">Kelas 2 SD</option>
                      <option value="Kelas 3 SD">Kelas 3 SD</option>
                      <option value="Kelas 4 SD">Kelas 4 SD</option>
                      <option value="Kelas 5 SD">Kelas 5 SD</option>
                      <option value="Kelas 6 SD">Kelas 6 SD</option>
                    </optgroup>
                    <optgroup label="📚 SMP (Kelas 1 - 3)">
                      <option value="Kelas 1 SMP (VII)">Kelas 1 SMP (VII)</option>
                      <option value="Kelas 2 SMP (VIII)">Kelas 2 SMP (VIII)</option>
                      <option value="Kelas 3 SMP (IX)">Kelas 3 SMP (IX)</option>
                    </optgroup>
                    <optgroup label="🎓 SMA (Kelas 1 - 3)">
                      <option value="Kelas X (1 SMA)">Kelas X (1 SMA)</option>
                      <option value="Kelas XI (2 SMA)">Kelas XI (2 SMA)</option>
                      <option value="Kelas XII (3 SMA)">Kelas XII (3 SMA)</option>
                    </optgroup>
                    <optgroup label="👤 Lainnya">
                      <option value="Guru / Staf">Guru / Staf</option>
                      <option value="Tamu">Tamu</option>
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Nomor Induk (NIS):</label>
                  <input
                    type="text"
                    name="nomor_induk"
                    required
                    defaultValue={studentModal.data?.nomor_induk || 'NIS-2024099'}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Saldo Awal (Rp):</label>
                <input
                  type="number"
                  name="saldo"
                  min="0"
                  defaultValue={studentModal.data?.saldo || 50000}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none font-bold"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  Simpan Siswa
                </button>
                <button
                  type="button"
                  onClick={() => setStudentModal({ open: false, mode: 'create', data: null })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: TOP-UP SALDO SISWA --- */}
      {topupModal.open && topupModal.student && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xs rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <h3 className="font-bold text-sm text-slate-100">💰 Top-Up Saldo E-Kantin</h3>
            <div className="text-xs bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="font-bold text-slate-200">{topupModal.student.nama}</div>
              <div className="text-[10px] text-slate-400">{topupModal.student.nomor_induk} • {topupModal.student.kelas}</div>
              <div className="text-xs font-extrabold text-emerald-400 pt-1">
                Saldo Saat Ini: {formatRupiah(topupModal.student.saldo)}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Nominal Top-Up (Rp):</label>
              <input
                type="number"
                value={topupModal.amount}
                onChange={(e) => setTopupModal({ ...topupModal, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold focus:border-emerald-500 focus:outline-none text-sm"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[10000, 20000, 50000, 100000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setTopupModal({ ...topupModal, amount: amt })}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300"
                  >
                    +{formatRupiah(amt)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                onClick={handleTopupBalance}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Konfirmasi Top-Up
              </button>
              <button
                onClick={() => setTopupModal({ open: false, student: null, amount: 20000 })}
                className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: CREATE / EDIT SUPPLIER --- */}
      {supplierModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <h3 className="font-bold text-sm text-slate-100">🚚 Data Supplier Mitra</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                handleSaveSupplier({
                  id_supplier: supplierModal.data?.id_supplier,
                  nama_supplier: fd.get('nama_supplier'),
                  kontak: fd.get('kontak'),
                  alamat: fd.get('alamat')
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Nama Supplier / Usaha:</label>
                <input
                  type="text"
                  name="nama_supplier"
                  required
                  defaultValue={supplierModal.data?.nama_supplier || ''}
                  placeholder="Contoh: CV Pangan Berkah"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Nomor Kontak / WhatsApp:</label>
                <input
                  type="text"
                  name="kontak"
                  required
                  defaultValue={supplierModal.data?.kontak || ''}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Alamat Supplier:</label>
                <textarea
                  name="alamat"
                  rows="2"
                  defaultValue={supplierModal.data?.alamat || ''}
                  placeholder="Alamat kantor atau toko supplier..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                ></textarea>
              </div>
              <div className="flex space-x-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  Simpan Supplier
                </button>
                <button
                  type="button"
                  onClick={() => setSupplierModal({ open: false, data: null })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: RATING & FEEDBACK --- */}
      {feedbackModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl p-5 space-y-4 animate-pop-in shadow-2xl">
            <h3 className="font-bold text-sm text-slate-100">⭐ Berikan Rating & Ulasan</h3>
            
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Pilih Menu:</label>
                <select
                  value={feedbackModal.menuId}
                  onChange={(e) => setFeedbackModal({ ...feedbackModal, menuId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  {menus.map((m) => (
                    <option key={m.id_menu} value={m.id_menu}>{m.nama_menu}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Nama Siswa / Pengulas:</label>
                <select
                  value={feedbackModal.studentId}
                  onChange={(e) => setFeedbackModal({ ...feedbackModal, studentId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                >
                  {students.map((s) => (
                    <option key={s.id_siswa} value={s.id_siswa}>{s.nama} ({s.kelas})</option>
                  ))}
                </select>
              </div>

              {/* Star Rating Selector */}
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Bintang Kepuasan:</label>
                <div className="flex items-center space-x-2 text-2xl cursor-pointer">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      onClick={() => setFeedbackModal({ ...feedbackModal, rating: star })}
                      className={`${star <= feedbackModal.rating ? 'text-amber-400' : 'text-slate-700'} hover:scale-125 transition transform`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Ulasan / Masukan Rasa:</label>
                <textarea
                  rows="3"
                  value={feedbackModal.comment}
                  onChange={(e) => setFeedbackModal({ ...feedbackModal, comment: e.target.value })}
                  placeholder="Kritik, saran, atau pujian rasa makanan..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none"
                ></textarea>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  onClick={handleSaveFeedback}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  Kirim Ulasan
                </button>
                <button
                  onClick={() => setFeedbackModal({ open: false, menuId: '', studentId: '', rating: 5, comment: '' })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-400 text-xs"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: PENGATURAN SUPABASE CLOUD DATABASE --- */}
      {supabaseConfigModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl p-6 space-y-5 animate-pop-in shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xl font-bold">
                  ⚡
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-100 flex items-center space-x-2">
                    <span>Pengaturan Supabase Cloud</span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                      PostgreSQL Cloud
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">Hubungkan aplikasi langsung ke database cloud Supabase</p>
                </div>
              </div>
              <button
                onClick={() => setSupabaseConfigModal({ ...supabaseConfigModal, open: false, testResult: null })}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Status Card */}
            <div className={`p-4 rounded-2xl border text-xs flex items-center justify-between ${
              supabaseStatus === 'connected'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                : supabaseStatus === 'connecting'
                ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                : supabaseStatus === 'error'
                ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}>
              <div className="flex items-center space-x-2.5">
                <span className={`w-3 h-3 rounded-full ${
                  supabaseStatus === 'connected' ? 'bg-emerald-400 shadow-md shadow-emerald-400 animate-pulse' :
                  supabaseStatus === 'connecting' ? 'bg-amber-400 animate-ping' :
                  supabaseStatus === 'error' ? 'bg-rose-400' : 'bg-slate-600'
                }`}></span>
                <div>
                  <div className="font-bold text-slate-200">
                    Status: {supabaseStatus === 'connected' ? '🟢 Terhubung ke Cloud Database' :
                            supabaseStatus === 'connecting' ? '🟡 Menghubungkan...' :
                            supabaseStatus === 'error' ? '🔴 Koneksi Bermasalah' : '⚪ Belum Terhubung'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {supabaseStatus === 'connected' ? 'Seluruh transaksi, stok, menu, dan siswa tersimpan aman di Supabase.' :
                     supabaseStatus === 'error' ? (supabaseErrorMsg || 'Periksa kembali URL & Key Anda.') :
                     'Masukkan kredensial Supabase untuk mengaktifkan sinkronisasi cloud real-time.'}
                  </div>
                </div>
              </div>

              {supabaseStatus === 'connected' && (
                <button
                  onClick={() => loadSupabaseData(true)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 text-xs font-bold transition"
                  title="Tarik data terbaru dari Supabase"
                >
                  🔄 Sync Data
                </button>
              )}
            </div>

            {/* Input Form */}
            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  1. Project URL Supabase <span className="text-rose-400">*</span>:
                </label>
                <input
                  type="url"
                  placeholder="https://your-project-id.supabase.co"
                  value={supabaseConfigModal.url}
                  onChange={(e) => setSupabaseConfigModal({ ...supabaseConfigModal, url: e.target.value, testResult: null })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none font-mono text-xs placeholder:text-slate-600"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Dapat ditemukan di: Dashboard Supabase ➔ Project Settings ➔ API ➔ Project URL
                </span>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  2. Anon / Public API Key <span className="text-rose-400">*</span>:
                </label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={supabaseConfigModal.key}
                  onChange={(e) => setSupabaseConfigModal({ ...supabaseConfigModal, key: e.target.value, testResult: null })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none font-mono text-xs placeholder:text-slate-600"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Dapat ditemukan di: Dashboard Supabase ➔ Project Settings ➔ API ➔ Project API keys (anon / public)
                </span>
              </div>

              {/* Test Connection Result Alert */}
              {supabaseConfigModal.testResult && (
                <div className={`p-3 rounded-xl border text-xs font-semibold ${
                  supabaseConfigModal.testResult.success
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                }`}>
                  <div className="flex items-center space-x-2">
                    <span>{supabaseConfigModal.testResult.success ? '✅' : '❌'}</span>
                    <span>{supabaseConfigModal.testResult.message}</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  disabled={supabaseConfigModal.testing || !supabaseConfigModal.url || !supabaseConfigModal.key}
                  onClick={async () => {
                    setSupabaseConfigModal(prev => ({ ...prev, testing: true, testResult: null }));
                    const res = await window.CanteenSupabase.testSupabaseConnection(supabaseConfigModal.url, supabaseConfigModal.key);
                    setSupabaseConfigModal(prev => ({ ...prev, testing: false, testResult: res }));
                  }}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs disabled:opacity-50 transition flex items-center justify-center space-x-1.5"
                >
                  <span>{supabaseConfigModal.testing ? '⏳ Menguji...' : '🧪 Uji Koneksi'}</span>
                </button>

                <button
                  type="button"
                  disabled={!supabaseConfigModal.url || !supabaseConfigModal.key}
                  onClick={async () => {
                    window.CanteenSupabase.saveSupabaseConfig(supabaseConfigModal.url, supabaseConfigModal.key);
                    showToast('Kredensial Supabase berhasil disimpan!', 'success');
                    await loadSupabaseData(true);
                    setSupabaseConfigModal(prev => ({ ...prev, open: false }));
                  }}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs disabled:opacity-50 transition shadow-lg shadow-emerald-500/20"
                >
                  💾 Simpan & Hubungkan
                </button>
              </div>

              {/* Extra Tools: Seed & Copy SQL */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Bantuan Setup Database Supabase:
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const sqlRes = await fetch('database/supabase_schema.sql');
                        const sqlText = await sqlRes.text();
                        await navigator.clipboard.writeText(sqlText);
                        showToast('Skrip SQL lengkap berhasil disalin ke Clipboard!', 'success');
                      } catch (e) {
                        showToast('Silakan buka file database/supabase_schema.sql untuk menyalin SQL.', 'info');
                      }
                    }}
                    className="py-2 px-3 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-700/50 text-indigo-300 font-bold text-[11px] transition flex items-center justify-center space-x-1.5"
                  >
                    <span>📋 Salin SQL Skema Supabase</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSeedingSupabase || supabaseStatus !== 'connected'}
                    onClick={async () => {
                      if (window.confirm('Upload data awal (Menu, Siswa, Stok) ke database Supabase Anda?')) {
                        setIsSeedingSupabase(true);
                        try {
                          await window.CanteenSupabase.seedInitialDataToSupabase({
                            menus: INITIAL_MENUS,
                            students: INITIAL_STUDENTS,
                            suppliers: INITIAL_SUPPLIERS,
                            transactions: INITIAL_TRANSACTIONS,
                            stockLogs: INITIAL_STOCKS,
                            feedbacks: INITIAL_FEEDBACKS
                          });
                          showToast('Data awal berhasil di-seed ke Supabase!', 'success');
                          await loadSupabaseData(false);
                        } catch (err) {
                          showToast(`Gagal seed: ${err.message}`, 'error');
                        } finally {
                          setIsSeedingSupabase(false);
                        }
                      }
                    }}
                    className="py-2 px-3 rounded-xl bg-amber-950/60 hover:bg-amber-900/60 border border-amber-700/50 text-amber-300 font-bold text-[11px] disabled:opacity-50 transition flex items-center justify-center space-x-1.5"
                  >
                    <span>{isSeedingSupabase ? '⏳ Mengupload...' : '📤 Seed Data Awal ke Cloud'}</span>
                  </button>
                </div>

                {window.CanteenSupabase?.isSupabaseConfigured() && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Yakin ingin memutuskan koneksi Supabase dan kembali ke Local Storage?')) {
                        window.CanteenSupabase.saveSupabaseConfig('', '');
                        setSupabaseStatus('disconnected');
                        setSupabaseConfigModal({ open: false, url: '', key: '', testing: false, testResult: null });
                        showToast('Koneksi Supabase diputuskan.', 'info');
                      }
                    }}
                    className="w-full py-1.5 text-slate-500 hover:text-rose-400 text-[11px] font-semibold transition"
                  >
                    ❌ Putuskan Koneksi & Hapus Kredensial
                  </button>
                )}
              </div>

              {/* Panduan 3 Langkah */}
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2 text-[11px] text-slate-400">
                <div className="font-bold text-slate-200 flex items-center space-x-1.5">
                  <span>📖</span>
                  <span>Panduan Mudah 3 Langkah:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 pl-1 text-slate-400">
                  <li>Buat Project di <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="text-emerald-400 underline font-semibold">supabase.com</a>.</li>
                  <li>Buka menu <b>SQL Editor</b>, klik <b>"Salin SQL Skema Supabase"</b> di atas, paste lalu klik <b>Run</b>.</li>
                  <li>Buka <b>Project Settings ➔ API</b>, salin <b>Project URL</b> dan <b>anon key</b> ke form ini, lalu klik <b>Simpan & Hubungkan</b>.</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: TUTUP KANTIN / CLOSING KASIR & REKONSILIASI KAS --- */}
      {closingModal.open && (() => {
        const { date, cashier, startingCash, denominations, customPhysicalCash, note } = closingModal;
        
        // Calculate system sales for this target date
        const dayTrx = transactions.filter((t) => t.tanggal.startsWith(date));
        const total_tunai_sistem = dayTrx.filter((t) => t.metode_pembayaran === 'Tunai').reduce((s, t) => s + t.total_harga, 0);
        const total_qris_sistem = dayTrx.filter((t) => t.metode_pembayaran === 'QRIS').reduce((s, t) => s + t.total_harga, 0);
        const total_saldo_sistem = dayTrx.filter((t) => t.metode_pembayaran === 'Saldo Siswa').reduce((s, t) => s + t.total_harga, 0);
        const total_omset_sistem = total_tunai_sistem + total_qris_sistem + total_saldo_sistem;

        // Calculate physical cash from denominations or custom input
        const denomTotal = 
          (Number(denominations[100000] || 0) * 100000) +
          (Number(denominations[50000] || 0) * 50000) +
          (Number(denominations[20000] || 0) * 20000) +
          (Number(denominations[10000] || 0) * 10000) +
          (Number(denominations[5000] || 0) * 5000) +
          (Number(denominations[2000] || 0) * 2000) +
          (Number(denominations[1000] || 0) * 1000) +
          Number(denominations.coins || 0);

        const actualPhysicalCash = customPhysicalCash !== '' ? Number(customPhysicalCash) : denomTotal;
        const expectedInDrawer = Number(startingCash || 0) + total_tunai_sistem;
        const selisih = actualPhysicalCash - expectedInDrawer;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl p-6 space-y-5 animate-pop-in shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
              
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 text-xl font-bold">
                    🔴
                  </div>
                  <div>
                    <h3 className="font-black text-base text-slate-100 flex items-center space-x-2">
                      <span>Tutup Kantin Harian (Closing Kasir & Rekonsiliasi)</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Hitung fisik uang di laci kasir dan bandingkan dengan omset sistem untuk mengetahui Lebih / Kurang.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setClosingModal({ ...closingModal, open: false })}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 text-sm"
                >
                  ✕
                </button>
              </div>

              {/* Form Input: Tanggal, Kasir, Modal Awal */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Tanggal Closing:</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setClosingModal({ ...closingModal, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Nama Kasir Bertugas:</label>
                  <input
                    type="text"
                    value={cashier}
                    onChange={(e) => setClosingModal({ ...closingModal, cashier: e.target.value })}
                    placeholder="Nama Kasir..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Modal Awal / Float (Rp):</label>
                  <input
                    type="number"
                    value={startingCash}
                    onChange={(e) => setClosingModal({ ...closingModal, startingCash: Number(e.target.value) })}
                    placeholder="100000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* System Sales Summary for Date */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
                <div className="font-bold text-slate-300 flex items-center justify-between">
                  <span>📊 Ringkasan Penjualan di Sistem ({formatFullDate(date)}):</span>
                  <span className="text-slate-400 font-normal">{dayTrx.length} Transaksi Tercatat</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Tunai (Kas):</span>
                    <span className="font-black text-amber-400 text-xs">{formatRupiah(total_tunai_sistem)}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">QRIS:</span>
                    <span className="font-black text-indigo-400 text-xs">{formatRupiah(total_qris_sistem)}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Saldo Siswa:</span>
                    <span className="font-black text-teal-400 text-xs">{formatRupiah(total_saldo_sistem)}</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Total Omset:</span>
                    <span className="font-black text-emerald-400 text-xs">{formatRupiah(total_omset_sistem)}</span>
                  </div>
                </div>
              </div>

              {/* Physical Cash Breakdown Calculator */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <label className="text-slate-200 font-bold flex items-center space-x-1.5">
                    <span>💵</span>
                    <span>Kalkulator Pecahan Uang Fisik di Laci Kasir:</span>
                  </label>
                  <span className="text-slate-400 text-[11px]">Isi jumlah lembar / koin</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  {[
                    { key: 100000, label: 'Rp 100.000' },
                    { key: 50000, label: 'Rp 50.000' },
                    { key: 20000, label: 'Rp 20.000' },
                    { key: 10000, label: 'Rp 10.000' },
                    { key: 5000, label: 'Rp 5.000' },
                    { key: 2000, label: 'Rp 2.000' },
                    { key: 1000, label: 'Rp 1.000' },
                    { key: 'coins', label: 'Koin Receh (Rp)', isDirectNominal: true }
                  ].map((denom) => (
                    <div key={denom.key} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                      <div className="text-[10px] text-slate-400 font-semibold">{denom.label}</div>
                      <div className="flex items-center space-x-1">
                        {!denom.isDirectNominal && <span className="text-slate-500 text-[10px]">x</span>}
                        <input
                          type="number"
                          min="0"
                          value={denominations[denom.key] || ''}
                          onChange={(e) => {
                            const val = e.target.value === '' ? 0 : Number(e.target.value);
                            setClosingModal({
                              ...closingModal,
                              customPhysicalCash: '', // reset custom if editing breakdown
                              denominations: { ...denominations, [denom.key]: val }
                            });
                          }}
                          placeholder="0"
                          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 font-bold text-xs focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div className="text-right text-[10px] font-mono text-emerald-400/80">
                        {denom.isDirectNominal ? formatRupiah(denominations.coins || 0) : formatRupiah((denominations[denom.key] || 0) * denom.key)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Real-time Calculation & Discrepancy Status Banner */}
              <div className={`p-4 rounded-2xl border text-xs space-y-3 ${
                selisih === 0
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                  : selisih > 0
                  ? 'bg-amber-950/70 border-amber-500/60 text-amber-200'
                  : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
              }`}>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs border-b border-white/10 pb-3">
                  <div>
                    <div className="text-[10px] opacity-75">Uang Fisik Dihitung:</div>
                    <div className="font-extrabold text-base text-white">{formatRupiah(actualPhysicalCash)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] opacity-75">Seharusnya Di Laci:</div>
                    <div className="font-extrabold text-base text-white">
                      {formatRupiah(expectedInDrawer)}
                      <span className="text-[10px] font-normal block text-slate-300">(Modal + Tunai)</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] opacity-75">Selisih Kasir:</div>
                    <div className="font-black text-lg">
                      {selisih === 0 ? 'Rp 0 (PAS)' : selisih > 0 ? `+${formatRupiah(selisih)} (LEBIH)` : `${formatRupiah(selisih)} (KURANG)`}
                    </div>
                  </div>
                </div>

                {/* Status Explanation Text */}
                <div className="flex items-center space-x-2 text-xs font-bold">
                  <span className="text-xl">
                    {selisih === 0 ? '✅' : selisih > 0 ? '⚠️' : '🚨'}
                  </span>
                  <span>
                    {selisih === 0
                      ? 'Uang fisik di laci kasir TEPAT & SESUAI (BALANCE) dengan omset penjualan tunai sistem.'
                      : selisih > 0
                      ? `Terdapat KELEBIHAN uang kas sebesar ${formatRupiah(selisih)}. Pastikan mencatat alasan surplus di bawah.`
                      : `Terdapat KEKURANGAN uang kas sebesar ${formatRupiah(Math.abs(selisih))}. Pastikan memeriksa kekeliruan kembalian.`}
                  </span>
                </div>
              </div>

              {/* Discrepancy Reason / Note */}
              <div className="space-y-1 text-xs">
                <label className="text-slate-300 font-semibold block">
                  Keterangan & Catatan Kasir {selisih !== 0 && <span className="text-rose-400 font-bold">(Wajib jika ada selisih)</span>}:
                </label>
                <textarea
                  rows="2.5"
                  value={note}
                  onChange={(e) => setClosingModal({ ...closingModal, note: e.target.value })}
                  placeholder="Contoh: Selisih pas / Ada kembalian sisa tip Rp 2.000 / Keliru memberi kembalian..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none text-xs"
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    handleSaveClosing({
                      date,
                      cashier,
                      startingCash,
                      physicalCash: actualPhysicalCash,
                      denominations,
                      note
                    });
                  }}
                  className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition flex items-center justify-center space-x-2"
                >
                  <span>💾</span>
                  <span>Simpan & Cetak Berita Acara Closing</span>
                </button>
                <button
                  onClick={() => setClosingModal({ ...closingModal, open: false })}
                  className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                >
                  Batal
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* --- MODAL: BERITA ACARA TUTUP KASIR (PRINT SLIP RESMI) --- */}
      {closingReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-3xl p-5 space-y-4 animate-pop-in shadow-2xl my-6 max-h-[90vh] overflow-y-auto">
            
            {/* Header Dialog */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-800 no-print">
              <div className="flex items-center space-x-2">
                <span className="text-lg">📜</span>
                <span className="font-bold text-sm text-slate-100">Berita Acara Tutup Kasir</span>
              </div>
              <button
                onClick={() => setClosingReceiptModal(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
              >
                ✕
              </button>
            </div>

            {/* Thermal / Printable Receipt Area */}
            <div id="thermal-receipt-area" className="bg-white text-slate-950 p-4 rounded-xl border border-slate-300 receipt-font text-xs space-y-3 shadow-inner">
              <div className="text-center space-y-0.5 border-b border-slate-400 pb-2">
                <div className="font-black text-sm tracking-wider">KANTIN SEKOLAH</div>
                <div className="text-[10px] text-slate-600 font-semibold">BERITA ACARA TUTUP KASIR HARIAN</div>
                <div className="text-[9px] text-slate-500">ID: {closingReceiptModal.id_closing}</div>
              </div>

              <div className="text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span>Tanggal Closing:</span>
                  <span className="font-bold">{formatFullDate(closingReceiptModal.tanggal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir Bertugas:</span>
                  <span>{closingReceiptModal.kasir_nama}</span>
                </div>
                <div className="flex justify-between">
                  <span>Waktu Input:</span>
                  <span>{new Date(closingReceiptModal.created_at || Date.now()).toLocaleTimeString('id-ID')}</span>
                </div>
              </div>

              {/* Rincian Omset Penjualan Sistem */}
              <div className="border-t border-b border-dashed border-slate-400 py-2 space-y-1 text-[11px]">
                <div className="font-bold text-[10px] text-slate-700">RINGKASAN OMSET SISTEM:</div>
                <div className="flex justify-between text-[10px]">
                  <span>• Penjualan Tunai:</span>
                  <span className="font-bold">{formatRupiah(closingReceiptModal.total_tunai_sistem)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>• Penjualan QRIS:</span>
                  <span>{formatRupiah(closingReceiptModal.total_qris_sistem)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>• Penjualan Saldo Siswa:</span>
                  <span>{formatRupiah(closingReceiptModal.total_saldo_sistem)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-[11px] pt-1 border-t border-slate-300">
                  <span>TOTAL OMSET HARI INI:</span>
                  <span>{formatRupiah(closingReceiptModal.total_omset_sistem)}</span>
                </div>
              </div>

              {/* Rekonsiliasi Uang Kas Fisik */}
              <div className="space-y-1 text-[11px]">
                <div className="font-bold text-[10px] text-slate-700">REKONSILIASI KAS LACI:</div>
                <div className="flex justify-between text-[10px]">
                  <span>Modal Awal (Kas Kecil):</span>
                  <span>{formatRupiah(closingReceiptModal.modal_awal)}</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span>Omset Tunai Masuk:</span>
                  <span>{formatRupiah(closingReceiptModal.total_tunai_sistem)}</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold">
                  <span>Seharusnya di Laci:</span>
                  <span>{formatRupiah((closingReceiptModal.modal_awal || 0) + (closingReceiptModal.total_tunai_sistem || 0))}</span>
                </div>
                <div className="flex justify-between text-[11px] font-extrabold text-slate-950 pt-1 border-t border-slate-300">
                  <span>UANG FISIK TERHITUNG:</span>
                  <span>{formatRupiah(closingReceiptModal.total_uang_fisik)}</span>
                </div>
                
                {/* Discrepancy Status */}
                <div className="flex justify-between font-black text-xs pt-1 border-t border-dashed border-slate-400">
                  <span>STATUS SELISIH:</span>
                  <span>
                    {closingReceiptModal.status === 'pas'
                      ? '🟢 PAS (Rp 0)'
                      : closingReceiptModal.status === 'lebih'
                      ? `🟡 LEBIH +${formatRupiah(closingReceiptModal.selisih)}`
                      : `🔴 KURANG ${formatRupiah(closingReceiptModal.selisih)}`}
                  </span>
                </div>
              </div>

              {/* Catatan Kasir */}
              <div className="p-2 rounded bg-slate-100 border border-slate-300 text-[10px]">
                <b>Catatan:</b> {closingReceiptModal.catatan || 'Penutupan kasir selesai.'}
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-4 pt-4 text-center text-[10px] border-t border-dashed border-slate-400">
                <div className="space-y-8">
                  <div>Kasir Bertugas,</div>
                  <div className="font-bold underline">{closingReceiptModal.kasir_nama}</div>
                </div>
                <div className="space-y-8">
                  <div>Penanggung Jawab,</div>
                  <div className="font-bold underline">Kepala Kantin</div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-2 pt-1 no-print">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition shadow-md flex items-center justify-center space-x-1.5"
              >
                <span>🖨️</span>
                <span>Cetak Slip Closing Kasir</span>
              </button>
              <button
                onClick={() => setClosingReceiptModal(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                Tutup
              </button>
            </div>

          </div>
        </div>
      )}


      
      {/* ========================================================== */}
      {/* --- MODAL: BUKA APLIKASI DI HP (QR CODE & URL) --- */}
      {/* ========================================================== */}
      {mobileQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-3xl p-6 text-center space-y-4 animate-pop-in shadow-2xl">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center space-x-2 text-left">
                <span className="text-2xl">📱</span>
                <div>
                  <h3 className="font-black text-sm text-slate-100">Buka Aplikasi di HP</h3>
                  <p className="text-[10px] text-slate-400">Pesan langsung dari smartphone Anda</p>
                </div>
              </div>
              <button
                onClick={() => setMobileQrModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 text-xs"
              >
                ✕
              </button>
            </div>

            {/* QR Code Container */}
            <div className="bg-white p-4 rounded-2xl mx-auto inline-block shadow-xl border-4 border-teal-500/40">
              <img
                src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=http://192.168.1.45:5000"
                alt="QR Code Akses HP"
                className="w-48 h-48 object-contain rounded-lg"
              />
              <div className="text-slate-900 font-mono text-[10px] font-black mt-2">
                SCAN DENGAN KAMERA HP
              </div>
            </div>

            {/* URL Box */}
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] font-bold text-slate-400">Atau ketik alamat ini di browser HP:</label>
              <div className="flex items-center space-x-1.5 p-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <input
                  type="text"
                  readOnly
                  value="http://192.168.1.45:5000"
                  className="bg-transparent text-emerald-400 font-mono font-bold flex-1 focus:outline-none"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText('http://192.168.1.45:5000');
                    showToast('Alamat URL berhasil disalin!', 'success');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold"
                >
                  Salin
                </button>
              </div>
            </div>

            {/* Instructions */}
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300 text-left space-y-1">
              <div className="font-bold text-teal-400 flex items-center space-x-1">
                <span>💡</span>
                <span>Petunjuk Mudah:</span>
              </div>
              <ol className="list-decimal list-inside text-slate-400 space-y-0.5 text-[10.5px]">
                <li>Pastikan HP terhubung ke <b>Wi-Fi yang sama</b> dengan laptop/komputer.</li>
                <li>Buka <b>Kamera HP</b> atau Google Lens, lalu arahkan ke QR Code di atas.</li>
                <li>Atau buka browser HP (Chrome/Safari) dan ketik <b>http://192.168.1.45:5000</b>.</li>
              </ol>
            </div>

            <button
              onClick={() => setMobileQrModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
            >
              Tutup
            </button>

          </div>
        </div>
      )}


      {/* ========================================================== */}
            {/* ========================================================== */}
      {/* --- MODAL: AKUN SAYA (PROFIL SISWA / PEMBELI) --- */}
      {/* ========================================================== */}
      {accountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="glass-modal w-full max-w-md rounded-3xl p-6 space-y-5 animate-pop-in relative border border-slate-700 shadow-2xl">
            <button
              onClick={() => { playSound('click'); setAccountModal(false); }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 flex items-center justify-center text-sm font-bold transition"
            >
              ✕
            </button>

            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20">
                <div className="w-full h-full rounded-2xl bg-slate-900 flex items-center justify-center text-3xl">
                  🎓
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider font-extrabold text-emerald-400">Akun Siswa Terdaftar</div>
                <h3 className="text-lg font-black text-slate-100">{currentUser.nama}</h3>
                <p className="text-xs text-slate-400">{currentUser.nomor_induk} • {currentUser.kelas}</p>
              </div>
            </div>

            {/* Saldo Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 border border-emerald-500/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400">💳 Saldo E-Kantin Anda:</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">Aktif</span>
              </div>
              <div className="text-2xl font-black text-emerald-400">
                {formatRupiah(currentStudentData?.saldo || 0)}
              </div>
              <p className="text-[11px] text-slate-400">
                💡 Isi ulang saldo di Kasir Kantin dengan menyebutkan NISN atau Nama Anda.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                onClick={() => {
                  playSound('click');
                  setAccountModal(false);
                  setCustomerActiveTab('riwayat');
                }}
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center space-x-1.5 transition"
              >
                <span>📜</span>
                <span>Riwayat Pesanan</span>
              </button>

              <button
                onClick={() => {
                  playSound('click');
                  setAccountModal(false);
                  setCustomerActiveTab('kartu');
                }}
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center space-x-1.5 transition"
              >
                <span>💳</span>
                <span>Kartu E-Kantin</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
              <button
                onClick={() => {
                  playSound('click');
                  setAccountModal(false);
                  setLoginTab('login_siswa');
                  setLoginModal(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 transition"
              >
                🔄 Ganti Akun Lain
              </button>

              <button
                onClick={() => {
                  setAccountModal(false);
                  handleLogoutCustomer();
                }}
                className="py-2.5 px-4 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 font-bold text-xs border border-rose-800/60 transition"
              >
                🚪 Keluar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* --- MODAL: MULTI-ROLE LOGIN & ACCOUNT SWITCHER --- */}
      {loginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl p-5 sm:p-6 space-y-4 animate-pop-in shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <span className="text-2xl">🍱</span>
                <div>
                  <h3 className="font-black text-base text-slate-100">Akun Kantin Sekolah</h3>
                  <p className="text-xs text-slate-400">Daftar akun pribadi, login siswa, atau masuk kasir</p>
                </div>
              </div>
              <button
                onClick={() => setLoginModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Tabs Selector */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
              {[
                { id: 'daftar', label: '📝 Buat Akun' },
                { id: 'login_siswa', label: '🔑 Masuk Akun' },
                { id: 'penjual', label: '🔐 Masuk Kasir' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { playSound('click'); setLoginTab(tab.id); }}
                  className={`py-2 rounded-xl transition text-center text-[11px] sm:text-xs ${
                    loginTab === tab.id
                      ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 font-semibold'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: DAFTAR AKUN PEMBELI BARU */}
            {loginTab === 'daftar' && (
              <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-300">
                  <b>✨ Buat Akun Pribadi Anda Sendiri:</b> Akun Anda akan memiliki saldo E-Kantin & riwayat pesanan pribadi yang tersimpan aman.
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Nama Lengkap Anda *</label>
                    <input
                      type="text"
                      placeholder="Contoh: Muhammad Farhan"
                      value={newStudentForm.nama}
                      onChange={(e) => setNewStudentForm({ ...newStudentForm, nama: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">NISN / No. WhatsApp *</label>
                      <input
                        type="text"
                        placeholder="Contoh: 08123456789 atau NIS"
                        value={newStudentForm.nomor_induk}
                        onChange={(e) => setNewStudentForm({ ...newStudentForm, nomor_induk: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Kelas / Kategori</label>
                      <select
                        value={newStudentForm.kelas}
                        onChange={(e) => setNewStudentForm({ ...newStudentForm, kelas: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-xs"
                      >
                        <optgroup label="🎒 SD (Kelas 1 - 6)">
                          <option value="Kelas 1 SD">Kelas 1 SD</option>
                          <option value="Kelas 2 SD">Kelas 2 SD</option>
                          <option value="Kelas 3 SD">Kelas 3 SD</option>
                          <option value="Kelas 4 SD">Kelas 4 SD</option>
                          <option value="Kelas 5 SD">Kelas 5 SD</option>
                          <option value="Kelas 6 SD">Kelas 6 SD</option>
                        </optgroup>
                        <optgroup label="📚 SMP (Kelas 1 - 3)">
                          <option value="Kelas 1 SMP (VII)">Kelas 1 SMP (VII)</option>
                          <option value="Kelas 2 SMP (VIII)">Kelas 2 SMP (VIII)</option>
                          <option value="Kelas 3 SMP (IX)">Kelas 3 SMP (IX)</option>
                        </optgroup>
                        <optgroup label="🎓 SMA (Kelas 1 - 3)">
                          <option value="Kelas X (1 SMA)">Kelas X (1 SMA)</option>
                          <option value="Kelas XI (2 SMA)">Kelas XI (2 SMA)</option>
                          <option value="Kelas XII (3 SMA)">Kelas XII (3 SMA)</option>
                        </optgroup>
                        <optgroup label="👤 Lainnya">
                          <option value="Guru / Staf">Guru / Staf</option>
                          <option value="Tamu">Tamu</option>
                        </optgroup>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-300 font-bold block mb-1">PIN / Password (4-6 Angka)</label>
                      <input
                        type="password"
                        placeholder="Default: 1234"
                        value={newStudentForm.pin || ''}
                        onChange={(e) => setNewStudentForm({ ...newStudentForm, pin: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-xs font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-slate-300 font-bold block mb-1">Saldo Awal E-Kantin</label>
                      <input
                        type="number"
                        min="0"
                        step="5000"
                        value={newStudentForm.saldo}
                        onChange={(e) => setNewStudentForm({ ...newStudentForm, saldo: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 font-bold text-xs focus:border-emerald-500 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block leading-tight">Saldo simulasi. Top-up saldo nyata dapat diisi di kasir kantin.</span>
                    </div>
                  </div>

                  <button
                    disabled={isRegisteringStudent}
                    onClick={() => handleRegisterAndLoginStudent(newStudentForm)}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs transition shadow-lg shadow-emerald-500/25 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isRegisteringStudent && (
                      <span className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin inline-block"></span>
                    )}
                    <span>{isRegisteringStudent ? 'Mendaftarkan Akun ke Database...' : '✨ Buat Akun & Langsung Mulai Pesan'}</span>
                  </button>

                  <div className="text-center pt-1">
                    <span className="text-slate-400 text-[11px]">Sudah pernah buat akun? </span>
                    <button
                      onClick={() => setLoginTab('login_siswa')}
                      className="text-emerald-400 hover:text-emerald-300 font-bold text-[11px] underline"
                    >
                      Masuk di sini
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: LOGIN AKUN SISWA / PEMBELI TERDAFTAR */}
            {loginTab === 'login_siswa' && (
              <div className="space-y-3.5 flex-1 overflow-y-auto pr-1">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs">
                  <div className="font-bold text-slate-200">Masuk dengan Identitas Anda:</div>
                  
                  <div>
                    <label className="text-slate-400 text-[11px] block mb-1">NISN / No. WhatsApp / Nama:</label>
                    <input
                      type="text"
                      placeholder="Masukkan NIS, No. HP, atau Nama..."
                      value={studentLoginCredentials.identifier}
                      onChange={(e) => setStudentLoginCredentials({ ...studentLoginCredentials, identifier: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 text-[11px] block mb-1">PIN / Password (Default: 1234):</label>
                    <input
                      type="password"
                      placeholder="Masukkan PIN akun..."
                      value={studentLoginCredentials.pin}
                      onChange={(e) => setStudentLoginCredentials({ ...studentLoginCredentials, pin: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 focus:border-emerald-500 focus:outline-none text-xs font-mono"
                    />
                  </div>

                  <button
                    onClick={() => handleLoginWithCredentials(studentLoginCredentials.identifier, studentLoginCredentials.pin)}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition shadow-md"
                  >
                    🔑 Masuk ke Akun Saya
                  </button>
                </div>

                {/* Quick select from existing student list (Requires PIN entry) */}
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-slate-400 flex items-center justify-between">
                    <span>Atau pilih akun Anda (wajib masukkan PIN):</span>
                    <span className="text-[10px] text-emerald-400 font-semibold">🔒 Terlindungi</span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {students.map((s) => {
                      const isSelected = studentLoginCredentials.identifier === s.nomor_induk || studentLoginCredentials.identifier === s.nama;
                      return (
                        <div
                          key={s.id_siswa}
                          onClick={() => {
                            playSound('click');
                            setStudentLoginCredentials({ identifier: s.nomor_induk || s.nama, pin: '' });
                            showToast(`Akun "${s.nama}" dipilih. Silakan masukkan PIN akun Anda di atas.`, 'info');
                          }}
                          className={`p-2.5 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                            isSelected
                              ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/50 shadow-md'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="text-base">🎓</span>
                            <div>
                              <div className="font-bold text-slate-100 flex items-center space-x-1.5">
                                <span>{s.nama}</span>
                                {isSelected && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500 text-slate-950 font-black">
                                    ✓ Terpilih
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400">{s.nomor_induk} • {s.kelas}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-black text-emerald-400 text-[11px]">{formatRupiah(s.saldo)}</div>
                            <span className="text-[9px] text-slate-400">Pilih & Isi PIN 🔑</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="text-center pt-1">
                  <button
                    onClick={() => setLoginTab('daftar')}
                    className="text-emerald-400 hover:text-emerald-300 font-bold text-[11px]"
                  >
                    + Belum punya akun? Klik di sini untuk Daftar
                  </button>
                </div>
              </div>
            )}



            {/* TAB 4: MASUK KASIR / PENJUAL (TERLINDUNGI PIN) */}
            {loginTab === 'penjual' && (
              <div className="space-y-4 py-2">
                <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 space-y-1">
                  <div className="font-bold flex items-center space-x-1">
                    <span>🔐</span>
                    <span>Akses Khusus Kasir & Pengelola Kantin</span>
                  </div>
                  <p className="text-amber-300/80 text-[11px]">
                    Halaman kasir terlindungi PIN keamanan. Pembeli tidak dapat membuka dashboard kasir.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Nama Kasir / Petugas:</label>
                    <input
                      type="text"
                      value={sellerNameInput}
                      onChange={(e) => setSellerNameInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-amber-500 focus:outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">PIN Kasir (Default: 1234):</label>
                    <input
                      type="password"
                      placeholder="Masukkan PIN Kasir..."
                      value={sellerPinInput}
                      onChange={(e) => setSellerPinInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-amber-500 focus:outline-none text-xs font-mono"
                    />
                  </div>

                  <button
                    onClick={() => {
                      if (sellerPinInput && sellerPinInput.trim() !== '1234') {
                        showToast('PIN Kasir salah! (PIN Default: 1234)', 'error');
                        return;
                      }
                      handleLoginAsSeller(sellerPinInput, sellerNameInput);
                    }}
                    className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition shadow-lg shadow-amber-500/20"
                  >
                    🔐 Buka Dashboard Kasir POS
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
{/* ========================================================== */}
      {/* --- MODAL: ORDER SUCCESS & QUEUE TICKET --- */}
      {/* ========================================================== */}
      {orderSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-3xl p-6 text-center space-y-4 animate-pop-in shadow-2xl">
            
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-2xl shadow-inner">
              🎉
            </div>

            <div>
              <h3 className="font-black text-lg text-slate-100">Pesanan Berhasil Dibuat!</h3>
              <p className="text-xs text-slate-400">
                Pesanan Anda telah masuk ke sistem antrean kantin sekolah.
              </p>
            </div>

            {/* Big Antrian Ticket Box */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border-2 border-emerald-500/60 shadow-xl space-y-1">
              <div className="text-[10px] font-black text-emerald-300 uppercase tracking-widest">
                NOMOR ANTREAN ANDA
              </div>
              <div className="text-4xl font-black text-emerald-400 tracking-wider font-mono">
                {orderSuccessModal.queueNumber}
              </div>
              <div className="text-[11px] text-slate-300 font-bold pt-1">
                {orderSuccessModal.trx.tipe_pesanan === 'Takeaway' ? '🛍️ BUNGKUS' : '🍽️ MAKAN DI TEMPAT'}
              </div>
            </div>

            {/* Instructions */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 text-left space-y-1">
              <div className="font-bold text-emerald-400 flex items-center space-x-1">
                <span>📢</span>
                <span>Petunjuk Pengambilan:</span>
              </div>
              {orderSuccessModal.trx.metode_pembayaran === 'Tunai' ? (
                <p className="text-slate-400">
                  Tunjukkan nomor antrean ini ke kasir kantin untuk membayar tunai sebesar <b>{formatRupiah(orderSuccessModal.trx.total_harga)}</b>.
                </p>
              ) : (
                <p className="text-slate-400">
                  Pembayaran telah <b>Lunas</b> via {orderSuccessModal.trx.metode_pembayaran}. Silakan tunggu nomor antrean Anda dipanggil di loket kantin.
                </p>
              )}
            </div>

            {/* Buttons */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  playSound('click');
                  setReceiptModalTrx(orderSuccessModal.trx);
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition shadow-md flex items-center justify-center space-x-1.5"
              >
                <span>🧾</span>
                <span>Lihat / Cetak Struk Digital</span>
              </button>

              <button
                onClick={() => {
                  setOrderSuccessModal(null);
                  setCustomerActiveTab('riwayat');
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition"
              >
                📜 Lihat Riwayat Pesanan
              </button>

              <button
                onClick={() => setOrderSuccessModal(null)}
                className="text-xs text-slate-400 hover:text-slate-200 font-semibold"
              >
                Tutup & Pesan Lagi
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================== */}
      {/* --- MODAL: MOBILE SLIDE-UP CART DRAWER --- */}
      {/* ========================================================== */}
      {mobileCartDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border-t border-slate-700 w-full rounded-t-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto animate-slide-up shadow-2xl">
            
            {/* Drawer Handle & Header */}
            <div className="flex flex-col items-center">
              <div className="w-12 h-1.5 rounded-full bg-slate-700 mb-2"></div>
              <div className="w-full flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center space-x-2">
                  <span className="text-xl">🛒</span>
                  <h3 className="font-extrabold text-sm text-slate-100">Keranjang Belanja</h3>
                </div>
                <button
                  onClick={() => setMobileCartDrawerOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-200 text-sm"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Order Type Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Tipe Pesanan
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { playSound('click'); setCustomerOrderType('Dine In'); }}
                  className={`py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center space-x-1.5 border ${
                    customerOrderType === 'Dine In'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <span>🍽️</span>
                  <span>Makan di Tempat</span>
                </button>
                <button
                  type="button"
                  onClick={() => { playSound('click'); setCustomerOrderType('Takeaway'); }}
                  className={`py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center space-x-1.5 border ${
                    customerOrderType === 'Takeaway'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  <span>🛍️</span>
                  <span>Bungkus</span>
                </button>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="text-center py-6 text-slate-500">
                  <div className="text-2xl">🧺</div>
                  <div className="text-xs font-semibold">Keranjang masih kosong</div>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id_menu}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div className="space-y-0.5 flex-1 pr-2">
                      <div className="font-bold text-slate-200">{item.nama_menu}</div>
                      <div className="text-[10px] text-slate-400">{formatRupiah(item.harga)}</div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="flex items-center space-x-1 bg-slate-900 px-1.5 py-0.5 rounded-lg border border-slate-800">
                        <button
                          onClick={() => updateCartQty(item.id_menu, -1)}
                          className="w-5 h-5 rounded text-emerald-400 font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="font-black text-slate-100 text-xs w-4 text-center">
                          {item.jumlah}
                        </span>
                        <button
                          onClick={() => updateCartQty(item.id_menu, 1)}
                          className="w-5 h-5 rounded text-emerald-400 font-bold text-xs"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-extrabold text-emerald-400 w-16 text-right">
                        {formatRupiah(item.harga * item.jumlah)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Order Notes */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300">Catatan Khusus (Opsional)</label>
              <input
                type="text"
                placeholder="Contoh: Es sedikit, jangan pedas..."
                value={customerOrderNote}
                onChange={(e) => setCustomerOrderNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none text-xs text-slate-100 placeholder-slate-500"
              />
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Metode Pembayaran
              </label>
              
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { playSound('click'); setCustomerPaymentMethod('Saldo Siswa'); }}
                  className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                    customerPaymentMethod === 'Saldo Siswa'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-base">💳</span>
                  <span className="text-[10px] font-bold mt-0.5">Saldo Siswa</span>
                </button>

                <button
                  type="button"
                  onClick={() => { playSound('click'); setCustomerPaymentMethod('QRIS'); }}
                  className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                    customerPaymentMethod === 'QRIS'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-base">📱</span>
                  <span className="text-[10px] font-bold mt-0.5">QRIS Scan</span>
                </button>

                <button
                  type="button"
                  onClick={() => { playSound('click'); setCustomerPaymentMethod('Tunai'); }}
                  className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                    customerPaymentMethod === 'Tunai'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-base">💵</span>
                  <span className="text-[10px] font-bold mt-0.5">Bayar Kasir</span>
                </button>
              </div>
            </div>

            {/* Subtotal & Checkout */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400">Total Pembayaran:</span>
                <span className="text-base font-black text-emerald-400">{formatRupiah(cartSubtotal)}</span>
              </div>

              <button
                onClick={handleCustomerCheckout}
                disabled={cart.length === 0}
                className={`w-full py-3.5 rounded-2xl font-black text-sm transition shadow-xl flex items-center justify-center space-x-2 ${
                  cart.length === 0
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/25 active:scale-[0.98]'
                }`}
              >
                <span>🚀</span>
                <span>Konfirmasi & Pesan Sekarang</span>
              </button>
            </div>

          </div>
        </div>
      )}


      {/* --- TOAST NOTIFICATION --- */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-pop-in">
          <div className={`px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2.5 border text-xs font-bold ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-600/80 text-rose-200'
              : toast.type === 'info'
              ? 'bg-slate-900/95 border-slate-700 text-slate-200'
              : 'bg-emerald-950/95 border-emerald-600/80 text-emerald-200'
          }`}>
            <span>{toast.type === 'error' ? '⚠️' : toast.type === 'info' ? 'ℹ️' : '✅'}</span>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* --- FOOTER --- */}
      <footer className="mt-auto border-t border-slate-800/80 py-4 px-4 text-center text-xs text-slate-500">
        <p>🍱 Sistem Kantin Sekolah • Powered by React, Tailwind CSS, Node/Express, PostgreSQL & WatermelonDB</p>
      </footer>

    </div>
  );
}

// Render React App
const rootElement = document.getElementById('root');
const root = ReactDOM.createRoot(rootElement);
root.render(<SchoolCanteenApp />);
