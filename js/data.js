/* ==========================================================================
   TABURASA — js/data.js
   Satu-satunya tempat untuk mengubah isi toko: harga, ukuran, nomor WA,
   opsi kirim/bayar, jam antar, dan ulasan. File lain hanya membaca dari sini.
   ========================================================================== */

window.TABURASA = {
  brand: {
    nama: "Taburasa",
    produk: "Teri Tabur Medan",
  },

  /* Nomor WhatsApp admin, format internasional tanpa "+" dan tanpa spasi. */
  kontak: {
    whatsapp: "6281312732274",
    sapaan: "Halo Taburasa! Saya mau tanya soal Teri Tabur Medan.",
    mintaUlasan: "Halo Taburasa! Saya mau kirim ulasan setelah coba Teri Tabur Medan:",
  },

  jamOperasional: [
    { hari: "Senin – Sabtu", jam: "10.00 – 20.00", ket: "Antar & COD area Bandung" },
    { hari: "Minggu & tanggal merah", jam: "Libur antar", ket: "Chat tetap dibalas, pesanan diproses hari kerja berikutnya" },
  ],

  /* Perkiraan sekali tabur di atas sepiring nasi (gram).
     Dipakai untuk hitungan "± berapa kali tabur" dan simulasi hemat. */
  gramPerTabur: 10,

  /* Angka pembanding untuk simulasi di Mode Lauk Darurat. */
  simulasi: {
    hargaNasi: 4000,    // sebungkus nasi putih
    hargaWarung: 15000, // sekali makan lengkap di warung
    acuan: "kecil",   // ukuran yang dipakai untuk menghitung harga per tabur
  },

  /* Katalog. `ikon` merujuk ke <symbol> di sprite SVG index.html.
     Paket memakai `isi` — harga normalnya dihitung otomatis dari isi tersebut. */
  produk: [
    {
      id: "saku",
      nama: "Ukuran Saku",
      alias: "Sachet coba rasa",
      ikon: "i-saku",
      berat: 40,
      harga: 15000,
      deskripsi: "Pas buat sekali-dua kali makan, atau coba rasa dulu sebelum nyetok.",
      kemasan: "Sachet food grade + stiker",
    },
    {
      id: "kecil",
      nama: "Ukuran Kecil",
      alias: "Toples 100 g",
      ikon: "i-toples-kecil",
      berat: 100,
      harga: 35000,
      deskripsi: "Stok pribadi buat seminggu. Habis nabur, toples ditutup lagi.",
      kemasan: "Toples food grade + stiker",
    },
    {
      id: "sedang",
      nama: "Ukuran Sedang",
      alias: "Toples 200 g",
      ikon: "i-toples-sedang",
      badge: "Paling pas",
      berat: 200,
      harga: 65000,
      deskripsi: "Pas buat keluarga di rumah, atau dibagi bareng teman kantor.",
      kemasan: "Toples food grade + stiker",
    },
    {
      id: "besar",
      nama: "Ukuran Besar",
      alias: "Toples 300 g",
      ikon: "i-toples-besar",
      berat: 300,
      harga: 90000,
      deskripsi: "Paling hemat per gram. Cocok jadi oleh-oleh khas Medan buat dibawa pulang.",
      kemasan: "Toples food grade + stiker",
    },

    /* PAKET BUNDLING. `isi` = isi paket; harga normal & hematnya dihitung otomatis.
       Ganti `harga` kalau mau mengubah potongan paket. */
    {
      id: "paket-mahasiswa",
      nama: "Paket Mahasiswa",
      alias: "1 Saku + 1 Kecil",
      ikon: "i-paket-mhs",
      isi: [{ id: "saku", jumlah: 1 }, { id: "kecil", jumlah: 1 }],
      berat: 140,
      harga: 45000,
      deskripsi: "Saku buat dibawa ke kampus, toples kecil buat stok di kos. Aman sampai akhir bulan.",
      kemasan: "1 sachet + 1 toples food grade",
    },
    {
      id: "paket-kantor",
      nama: "Paket Pekerja Kantoran",
      alias: "1 Saku + 2 Sedang",
      ikon: "i-paket-kantor",
      isi: [{ id: "saku", jumlah: 1 }, { id: "sedang", jumlah: 2 }],
      berat: 440,
      harga: 135000,
      deskripsi: "Saku di tas kerja, satu toples sedang di laci kantor, satu lagi buat di rumah.",
      kemasan: "1 sachet + 2 toples food grade",
    },
    {
      id: "paket-mudik",
      nama: "Paket Mudik Keluarga",
      alias: "2 Saku + 3 Besar",
      ikon: "i-paket-mudik",
      badge: "Oleh-oleh",
      isi: [{ id: "saku", jumlah: 2 }, { id: "besar", jumlah: 3 }],
      berat: 980,
      harga: 285000,
      deskripsi: "Dua saku buat camilan di perjalanan, tiga toples besar buat keluarga di kampung halaman.",
      kemasan: "2 sachet + 3 toples food grade",
    },
  ],

  /* `biaya` dalam rupiah. 0 = ditampilkan sebagai "Gratis". null = "Dihitung admin" (mis. ekspedisi). */
  pengiriman: [
    { id: "antar-bandung", nama: "Antar / COD Area Bandung", ket: "Diantar ke rumah, kantor, atau kos di Bandung, ongkir dihitung admin", biaya: null },
    { id: "luar-kota", nama: "Kirim Luar Kota", ket: "Lewat ekspedisi, ongkir dihitung admin", biaya: null },
    { id: "ambil", nama: "Ambil di Tempat", ket: "Lokasi dan jam diatur lewat chat", biaya: 0 },
  ],

  pembayaran: [
    { id: "qris", nama: "QRIS", ket: "Scan dari m-banking atau e-wallet apa pun" },
    { id: "ewallet", nama: "E-Wallet", ket: "GoPay / OVO / Dana / ShopeePay" },
    { id: "cod", nama: "COD", ket: "Bayar tunai saat barang diterima (area Bandung)" },
  ],

  /* ULASAN PEMBELI
     ------------------------------------------------------------------------
     Lima entri di bawah masih teks buatan (placeholder), bukan ulasan sungguhan.
     Cap "Contoh" sudah dimatikan atas permintaan pemilik. Sebelum web dipublikasikan,
     ganti `teks`, `siapa`, `detail` dengan ulasan asli dari pembeli. */
  testimoni: [
    {
      sorot: "Rasa",
      teks: "Terinya beneran teri Medan yang kecil-kecil, bukan teri gede yang keras. Gurihnya dapet, pedasnya masih sopan.",
      siapa: "Karyawan swasta",
      detail: "Bandung",
      jam: "12.10",
    },
    {
      sorot: "Praktis",
      teks: "Bekal kantor jadi gampang. Nasi dari rumah, tabur Taburasa, makan siang beres tanpa antre di kantin.",
      siapa: "Pegawai bank",
      detail: "Dago, Bandung",
      jam: "12.45",
    },
    {
      sorot: "Oleh-oleh",
      teks: "Beli dua toples besar buat oleh-oleh pulang ke Jakarta. Sampai rumah masih renyah, keluarga langsung minta lagi.",
      siapa: "Perantau",
      detail: "pulang kampung",
      jam: "20.15",
    },
    {
      sorot: "Kirim",
      teks: "Pesan dari Pekanbaru, ongkirnya dikabari dulu sama admin. Tiga hari sampai, toplesnya aman.",
      siapa: "Ibu rumah tangga",
      detail: "Pekanbaru",
      jam: "09.30",
    },
    {
      sorot: "Hemat",
      teks: "Anak kos wajib punya. Satu toples kecil cukup buat seminggu lauk darurat.",
      siapa: "Mahasiswa",
      detail: "angkatan 2023",
      jam: "21.40",
    },
  ],
};
