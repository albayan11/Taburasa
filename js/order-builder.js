/* ==========================================================================
   TABURASA — js/order-builder.js
   Rakit Pesanan: katalog, opsi kirim/bayar, struk real-time,
   dan pesan WhatsApp yang sudah terformat.
   Semua isi (harga, ukuran, nomor WA) dibaca dari js/data.js.
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.TABURASA;
  if (!DATA) return;

  /* ------------------------------------------------------------- Bantuan */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mqLaci = window.matchMedia("(max-width: 999.98px)");

  const KUNCI_SIMPAN = "taburasa-umum:pesanan:v1";
  const MAKS_PER_ITEM = 20;

  const rupiah = (n) => "Rp" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const dua = (n) => String(n).padStart(2, "0");
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const produkById = Object.fromEntries(DATA.produk.map((p) => [p.id, p]));
  const cari = (daftar, id) => daftar.find((x) => x.id === id) || daftar[0];

  /* Harga bila isi paket dibeli satuan (untuk menghitung hematnya). */
  const hargaNormal = (p) =>
    p.isi ? p.isi.reduce((t, i) => t + produkById[i.id].harga * i.jumlah, 0) : p.harga;

  const kaliTabur = (p) => Math.round(p.berat / DATA.gramPerTabur);

  /* --------------------------------------------------------------- State */
  const state = {
    qty: {},
    kirim: DATA.pengiriman[0].id,
    bayar: DATA.pembayaran[0].id,
    nama: "",
    catatan: "",
  };

  /* Pesanan disimpan di perangkat supaya tidak hilang saat halaman dimuat ulang.
     Penyimpanan bisa tidak tersedia (mode privat, kuota penuh), jadi dibungkus. */
  function muat() {
    try {
      const mentah = JSON.parse(localStorage.getItem(KUNCI_SIMPAN) || "null");
      if (!mentah || typeof mentah !== "object") return;
      DATA.produk.forEach((p) => {
        const n = Number(mentah.qty && mentah.qty[p.id]);
        if (Number.isInteger(n) && n > 0) state.qty[p.id] = Math.min(n, MAKS_PER_ITEM);
      });
      if (DATA.pengiriman.some((x) => x.id === mentah.kirim)) state.kirim = mentah.kirim;
      if (DATA.pembayaran.some((x) => x.id === mentah.bayar)) state.bayar = mentah.bayar;
      if (typeof mentah.nama === "string") state.nama = mentah.nama.slice(0, 40);
      if (typeof mentah.catatan === "string") state.catatan = mentah.catatan.slice(0, 160);
    } catch (e) { /* abaikan: mulai dari keranjang kosong */ }
  }

  function simpan() {
    try { localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(state)); } catch (e) { /* abaikan */ }
  }

  muat(); // sebelum apa pun dirender, supaya isian & pilihan memakai data tersimpan

  /* ------------------------------------------------------------- Elemen */
  const el = {
    katalog: $("[data-katalog]"),
    opsiKirim: $('[data-opsi="kirim"]'),
    opsiBayar: $('[data-opsi="bayar"]'),
    struk: $("[data-struk]"),
    kertas: $("[data-struk-kertas]"),
    item: $("[data-struk-item]"),
    no: $("[data-struk-no]"),
    waktu: $("[data-struk-waktu]"),
    subtotal: $("[data-struk-subtotal]"),
    hematBaris: $("[data-struk-hemat-baris]"),
    hemat: $("[data-struk-hemat]"),
    ongkir: $("[data-struk-ongkir]"),
    grand: $("[data-struk-grand]"),
    kirim: $("[data-struk-kirim]"),
    bayar: $("[data-struk-bayar]"),
    wa: $("[data-wa-pesan]"),
    hint: $("[data-struk-hint]"),
    tutup: $("[data-struk-tutup]"),
    buka: $("[data-struk-buka]"),
    bar: $("[data-orderbar]"),
    barCount: $("[data-bar-count]"),
    barTotal: $("[data-bar-total]"),
    backdrop: $("[data-backdrop]"),
    cartLink: $(".cart-link"),
    count: $("[data-count]"),
    seksi: $("#pesan"),
  };
  if (!el.katalog || !el.struk) return;

  const HINT_KOSONG = "Pilih minimal satu ukuran, lalu isi nama dan alamat. Setelah itu struknya bisa dikirim.";
  /* Ambil sendiri tidak butuh alamat; pilihan lain wajib isi alamat */
  const perluAlamat = () => state.kirim !== "ambil";

  /* Syarat kirim: ada ukuran, nama terisi, alamat terisi (kecuali ambil sendiri) */
  function cekKurang(h) {
    if (h.jumlahItem === 0)
      return { kolom: null, teks: HINT_KOSONG, warn: "Struknya masih kosong. Tambah minimal satu ukuran dari daftar dulu, ya." };
    if (state.nama.trim().length < 2)
      return { kolom: "nama", teks: "Tinggal isi nama, biar admin tahu manggilnya.", warn: "Nama belum diisi. Tulis namamu dulu, ya." };
    if (perluAlamat() && state.catatan.trim().length < 8)
      return { kolom: "catatan", teks: "Tinggal isi alamat lengkap, biar pesanan bisa diantar.", warn: "Alamat belum lengkap. Tulis alamat beserta patokannya, ya." };
    return null;
  }
  const HINT_SIAP = "Tombol di atas membuka WhatsApp dengan pesan yang sudah terisi. Kamu tinggal tekan kirim.";

  /* Nomor struk: TBR-tanggalbulan-jammenit, dibuat sekali per kunjungan. */
  const kini = new Date();
  const nomorStruk = `TBR-${dua(kini.getDate())}${dua(kini.getMonth() + 1)}-${dua(kini.getHours())}${dua(kini.getMinutes())}`;
  const waktuStruk = `${dua(kini.getDate())}/${dua(kini.getMonth() + 1)}/${kini.getFullYear()} ${dua(kini.getHours())}.${dua(kini.getMinutes())}`;

  /* ----------------------------------------------------- Render katalog */
  /* viewBox tiap ikon kemasan, supaya <svg> pembungkus punya rasio yang benar. */
  const VIEWBOX = {
    "i-saku": "0 0 164 226",
    "i-pouch": "0 0 204 284",
    "i-toples": "0 0 224 284",
    "i-toples-kecil": "0 0 212 250",
    "i-toples-sedang": "0 0 212 250",
    "i-toples-besar": "0 0 212 250",
    "i-paket": "0 0 320 300",
    "i-paket-mhs": "0 0 320 160",
    "i-paket-kantor": "0 0 320 160",
    "i-paket-mudik": "0 0 320 160",
  };

  function renderKatalog() {
    el.katalog.innerHTML = DATA.produk
      .map((p, i) => {
        const normal = hargaNormal(p);
        const hemat = normal - p.harga;
        const pemisah =
          p.isi && DATA.produk.findIndex((x) => x.isi) === i
            ? `<li class="katalog__sub" data-reveal><p class="katalog__sub-t">Paket bundling</p><p class="katalog__sub-p">Isi campur sesuai kebutuhan, lebih hemat daripada beli satuan.</p></li>`
            : "";
        return `${pemisah}
        <li class="item${p.isi ? " item--paket" : ""}" data-id="${esc(p.id)}" data-reveal style="--i:${i}">
          ${p.badge ? `<span class="item__badge">★ ${esc(p.badge)}</span>` : ""}
          <div class="item__art" aria-hidden="true"><svg viewBox="${VIEWBOX[p.ikon] || "0 0 200 280"}"><use href="#${esc(p.ikon)}"/></svg></div>
          <div class="item__main">
            <div class="item__head">
              <h4 class="item__name">${esc(p.nama)}</h4>
              <span class="item__leader" aria-hidden="true"></span>
              <p class="item__price">${rupiah(p.harga)}</p>
            </div>
            <ul class="item__meta">
              <li>${p.berat} g</li>
              <li>±${kaliTabur(p)} kali tabur</li>
              <li>${esc(p.alias)}</li>
            </ul>
            ${hemat > 0 ? `<p class="item__hemat"><s>${rupiah(normal)}</s><b>Hemat ${rupiah(hemat)}</b></p>` : ""}
            <p class="item__desc">${esc(p.deskripsi)}</p>
            <div class="item__foot">
              <p class="item__pack">${esc(p.kemasan)}</p>
              <div class="stepper" role="group" aria-label="Jumlah ${esc(p.nama)}">
                <button class="stepper__btn" type="button" data-step="-1" aria-label="Kurangi ${esc(p.nama)}">−</button>
                <output class="stepper__val" data-qty aria-live="off">0</output>
                <button class="stepper__btn" type="button" data-step="1" aria-label="Tambah ${esc(p.nama)}">+</button>
              </div>
            </div>
          </div>
        </li>`;
      })
      .join("");
  }

  function renderOpsi(wadah, daftar, nama) {
    if (!wadah) return;
    wadah.innerHTML = daftar
      .map(
        (o) => `
        <div class="opsi__item">
          <input type="radio" name="${nama}" id="${nama}-${esc(o.id)}" value="${esc(o.id)}"${state[nama] === o.id ? " checked" : ""}>
          <label for="${nama}-${esc(o.id)}"><b>${esc(o.nama)}</b><span>${esc(o.ket)}</span></label>
        </div>`
      )
      .join("");
  }

  /* --------------------------------------------------------- Perhitungan */
  function hitung() {
    const baris = DATA.produk
      .filter((p) => state.qty[p.id] > 0)
      .map((p) => ({ p, jumlah: state.qty[p.id], total: p.harga * state.qty[p.id] }));

    const jumlahItem = baris.reduce((t, b) => t + b.jumlah, 0);
    const subtotal = baris.reduce((t, b) => t + b.total, 0);
    const hemat = baris.reduce((t, b) => t + (hargaNormal(b.p) - b.p.harga) * b.jumlah, 0);
    const kirim = cari(DATA.pengiriman, state.kirim);
    const bayar = cari(DATA.pembayaran, state.bayar);
    const ongkir = jumlahItem > 0 ? kirim.biaya || 0 : 0;

    return { baris, jumlahItem, subtotal, hemat, kirim, bayar, ongkir, total: subtotal + ongkir };
  }

  /* ------------------------------------------------- Angka bergulir */
  function gulir(node, tujuan) {
    if (!node) return;
    const asal = Number(node.dataset.val || 0);
    node.dataset.val = String(tujuan);
    cancelAnimationFrame(node._raf);
    if (reduce || asal === tujuan) {
      node.textContent = rupiah(tujuan);
      return;
    }
    const mulai = performance.now();
    const durasi = 600;
    const langkah = (t) => {
      const p = Math.min((t - mulai) / durasi, 1);
      const halus = 1 - Math.pow(1 - p, 4);
      node.textContent = rupiah(asal + (tujuan - asal) * halus);
      if (p < 1) node._raf = requestAnimationFrame(langkah);
    };
    node._raf = requestAnimationFrame(langkah);
  }

  function ulangAnimasi(node, kelas) {
    if (!node || reduce) return;
    node.classList.remove(kelas);
    void node.offsetWidth; // paksa reflow agar animasi bisa diputar ulang
    node.classList.add(kelas);
  }

  /* -------------------------------------------------------- Pesan WA */
  function susunPesan(h) {
    const baris = h.baris.map((b) => {
      const rincian = b.p.isi
        ? ` (${b.p.isi.map((i) => `${i.jumlah} ${produkById[i.id].nama.replace("Ukuran ", "")}`).join(" + ")})`
        : ` (${b.p.berat} g)`;
      return `• ${b.jumlah}x ${b.p.nama}${rincian} = ${rupiah(b.total)}`;
    });

    const teks = [
      `Halo ${DATA.brand.nama}! Saya mau pesan ${DATA.brand.produk}.`,
      "",
      `*PESANAN ${nomorStruk}*`,
      ...baris,
      "",
      `Subtotal: ${rupiah(h.subtotal)}`,
      `Ongkir: ${h.kirim.biaya === null ? "dihitung admin" : h.ongkir > 0 ? rupiah(h.ongkir) : "Gratis"}`,
      `*Total estimasi: ${rupiah(h.total)}*${h.kirim.biaya === null ? " (belum termasuk ongkir)" : ""}`,
      "",
      `Ambil/antar: ${h.kirim.nama}`,
      `Pembayaran: ${h.bayar.nama}${h.bayar.id === "ewallet" ? ` (${h.bayar.ket})` : ""}`,
    ];
    if (state.nama.trim()) teks.push(`Nama: ${state.nama.trim()}`);
    if (state.catatan.trim()) teks.push(`${perluAlamat() ? "Alamat" : "Catatan"}: ${state.catatan.trim()}`);
    teks.push("", "Mohon konfirmasi stok dan jadwalnya ya. Terima kasih!");

    return teks.join("\n");
  }

  const tautanWA = (pesan) =>
    `https://wa.me/${String(DATA.kontak.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(pesan)}`;

  /* ------------------------------------------------------- Perbarui UI */
  let idTerakhir = new Set();

  /* Label & placeholder kolom kedua ikut pilihan ambil/antar */
  function aturKolomAlamat() {
    const area = $('[data-isian="catatan"]');
    const label = $("[data-label-alamat]");
    if (!area || !label) return;
    const wajib = perluAlamat();
    label.innerHTML = wajib ? 'Alamat <b class="isian__wajib" aria-hidden="true">*</b>' : "Catatan (opsional)";
    area.placeholder = wajib ? area.dataset.phAlamat : area.dataset.phCatatan;
    area.setAttribute("aria-required", String(wajib));
    if (!wajib) area.closest(".isian").classList.remove("is-kurang");
  }

  function perbarui(opsi = {}) {
    const h = hitung();

    /* katalog */
    $$(".item", el.katalog).forEach((li) => {
      const n = state.qty[li.dataset.id] || 0;
      li.classList.toggle("is-picked", n > 0);
      const out = $("[data-qty]", li);
      if (out.textContent !== String(n)) {
        out.textContent = String(n);
        if (opsi.animasi) ulangAnimasi(out, "is-bump");
      }
      $('[data-step="-1"]', li).disabled = n <= 0;
      $('[data-step="1"]', li).disabled = n >= MAKS_PER_ITEM;
    });

    /* baris struk */
    if (h.baris.length === 0) {
      el.item.innerHTML = `<li class="struk__kosong">Struk masih kosong. Tambah ukuran dari daftar untuk mulai merakit.</li>`;
    } else {
      el.item.innerHTML = h.baris
        .map(
          (b) => `
          <li class="${idTerakhir.has(b.p.id) ? "" : "is-baru"}">
            <span>${b.jumlah}x</span>
            <span><b>${esc(b.p.nama)}</b><small>${b.p.berat} g @ ${rupiah(b.p.harga)}</small></span>
            <span>${rupiah(b.total)}</span>
          </li>`
        )
        .join("");
    }
    idTerakhir = new Set(h.baris.map((b) => b.p.id));

    /* total */
    el.subtotal.textContent = rupiah(h.subtotal);
    el.hematBaris.hidden = h.hemat <= 0;
    el.hemat.textContent = rupiah(h.hemat);
    el.ongkir.textContent = h.kirim.biaya === null ? "Dihitung admin" : h.ongkir > 0 ? rupiah(h.ongkir) : "Gratis";
    gulir(el.grand, h.total);
    gulir(el.barTotal, h.total);

    el.kirim.textContent = h.kirim.nama;
    el.bayar.textContent = h.bayar.nama;

    /* tombol WhatsApp */
    const kurang = cekKurang(h);
    const siap = !kurang;
    aturKolomAlamat();
    $$("[data-isian]").forEach((input) => {
      if (input.value.trim()) input.closest(".isian").classList.remove("is-kurang");
    });
    if (siap) {
      el.wa.href = tautanWA(susunPesan(h));
      el.wa.setAttribute("aria-disabled", "false");
    } else {
      el.wa.removeAttribute("href");
      el.wa.setAttribute("aria-disabled", "true");
    }
    el.hint.classList.remove("is-warn");
    el.hint.textContent = siap ? HINT_SIAP : kurang.teks;

    /* penghitung di header & bilah bawah */
    el.count.textContent = String(h.jumlahItem);
    el.cartLink.classList.toggle("has-item", siap);
    el.barCount.textContent = `${h.jumlahItem} item`;
    if (opsi.animasi) {
      ulangAnimasi(el.count, "is-bump");
      ulangAnimasi(el.kertas, "is-cetak");
    }

    aturBar();
    simpan();
  }

  /* ------------------------------------------------- Laci struk (HP) */
  let laciTerbuka = false;
  let seksiTerlihat = false;
  let fokusSebelum = null;

  function aturInert() {
    /* Saat laci tertutup di HP, struk berada di luar layar: jangan bisa difokus. */
    el.struk.inert = mqLaci.matches && !laciTerbuka;
  }

  function aturBar() {
    const adaItem = hitung().jumlahItem > 0;
    el.bar.classList.toggle("is-shown", (seksiTerlihat || adaItem) && !laciTerbuka);
  }

  function setLaci(buka) {
    if (buka && !mqLaci.matches) return;
    laciTerbuka = buka;
    el.struk.classList.toggle("is-open", buka);
    el.backdrop.classList.toggle("is-open", buka);
    document.documentElement.classList.toggle("is-locked", buka);
    el.buka.setAttribute("aria-expanded", String(buka));
    aturInert();
    aturBar();
    if (buka) {
      fokusSebelum = document.activeElement;
      el.struk.scrollTop = 0;
      el.tutup.focus({ preventScroll: true });
    } else if (fokusSebelum && document.contains(fokusSebelum)) {
      fokusSebelum.focus({ preventScroll: true });
      fokusSebelum = null;
    }
  }

  /* -------------------------------------------------------------- Event */
  el.katalog.addEventListener("click", (e) => {
    const tombol = e.target.closest("[data-step]");
    if (!tombol) return;
    const id = tombol.closest(".item").dataset.id;
    const baru = Math.max(0, Math.min(MAKS_PER_ITEM, (state.qty[id] || 0) + Number(tombol.dataset.step)));
    if (baru === 0) delete state.qty[id];
    else state.qty[id] = baru;
    perbarui({ animasi: true });
  });

  [
    [el.opsiKirim, "kirim"],
    [el.opsiBayar, "bayar"],
  ].forEach(([wadah, nama]) => {
    if (!wadah) return;
    wadah.addEventListener("change", (e) => {
      if (e.target.name !== nama) return;
      state[nama] = e.target.value;
      perbarui({ animasi: true });
    });
  });

  $$("[data-isian]").forEach((input) => {
    input.value = state[input.dataset.isian] || "";
    input.addEventListener("input", () => {
      state[input.dataset.isian] = input.value;
      perbarui();
    });
  });

  el.wa.addEventListener("click", (e) => {
    if (el.wa.getAttribute("aria-disabled") !== "true") return;
    e.preventDefault();
    const kurang = cekKurang(hitung());
    if (!kurang) return;
    el.hint.textContent = kurang.warn;
    el.hint.classList.add("is-warn");
    if (kurang.kolom) {
      const input = $(`[data-isian="${kurang.kolom}"]`);
      if (input) {
        input.closest(".isian").classList.add("is-kurang");
        input.focus();
      }
    }
    ulangAnimasi(el.kertas, "is-tolak");
  });
  /* <a role="button"> juga harus bisa ditekan dengan spasi */
  el.wa.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      el.wa.click();
    }
  });

  el.buka.addEventListener("click", () => setLaci(true));
  el.tutup.addEventListener("click", () => setLaci(false));
  el.backdrop.addEventListener("click", () => setLaci(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && laciTerbuka) setLaci(false);
  });

  /* Tautan "Struk" di header: di HP langsung buka laci bila sudah ada isinya. */
  el.cartLink.addEventListener("click", (e) => {
    if (mqLaci.matches && hitung().jumlahItem > 0) {
      e.preventDefault();
      setLaci(true);
    }
  });

  mqLaci.addEventListener("change", () => {
    if (!mqLaci.matches && laciTerbuka) setLaci(false);
    aturInert();
  });

  if ("IntersectionObserver" in window && el.seksi) {
    new IntersectionObserver(
      ([entri]) => {
        seksiTerlihat = entri.isIntersecting;
        aturBar();
      },
      { rootMargin: "-25% 0px -25% 0px" }
    ).observe(el.seksi);
  }

  /* ----------------------------------------------------------------- Mulai */
  renderKatalog();
  renderOpsi(el.opsiKirim, DATA.pengiriman, "kirim");
  renderOpsi(el.opsiBayar, DATA.pembayaran, "bayar");
  el.no.textContent = "No. " + nomorStruk;
  el.waktu.textContent = waktuStruk;
  idTerakhir = new Set(Object.keys(state.qty)); // isi yang dipulihkan tidak perlu animasi "baru"
  aturInert();
  perbarui();

  /* Harga di bagian lain halaman (bento, hero) ikut data.js */
  $$("[data-harga]").forEach((n) => {
    const p = produkById[n.dataset.harga];
    if (p) n.textContent = rupiah(p.harga);
  });
  $$("[data-harga-min]").forEach((n) => {
    n.textContent = rupiah(Math.min(...DATA.produk.map((p) => p.harga)));
  });

  /* Dipakai js/animations.js untuk simulasi di Mode Lauk */
  window.TABURASA_UTIL = { rupiah, produkById, kaliTabur };
})();
