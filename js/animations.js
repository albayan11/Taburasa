/* ==========================================================================
   TABURASA — js/animations.js
   Koreografi halaman dengan IntersectionObserver + requestAnimationFrame
   (tanpa pustaka luar, jadi tetap jalan saat dibuka offline dari file).
   Isi:
     1. Preloader & tirai            6. Hover-tilt kartu bento
     2. Hero: parallax kursor        7. Ulasan (render dari data.js)
        + putaran saat scroll        8. FAQ accordion
     3. Marquee                      9. Footer: wordmark geser, tautan WA,
     4. Scroll reveal                   jam operasional
     5. Dual-mode switcher
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.TABURASA || {};
  const UTIL = window.TABURASA_UTIL || {};
  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kursorHalus = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const rupiah = UTIL.rupiah || ((n) => "Rp" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."));
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ------------------------------------------------ 1. Preloader & tirai */
  function jalankanPreloader() {
    return new Promise((selesai) => {
      const el = $(".preloader");
      const angka = $("[data-preloader-num]");
      if (!el || !angka || reduce) {
        if (el) el.remove();
        return selesai();
      }

      const durasi = 1500;
      const mulai = performance.now();
      let tuntas = false;

      const tutup = () => {
        if (tuntas) return;
        tuntas = true;
        angka.textContent = "100";
        el.classList.add("is-done");
        setTimeout(selesai, 380);          // hero mulai saat tirai setengah naik
        setTimeout(() => el.remove(), 1200);
      };

      const hitung = (t) => {
        if (tuntas) return;
        const p = Math.min((t - mulai) / durasi, 1);
        const halus = 1 - Math.pow(1 - p, 3);
        angka.textContent = String(Math.round(halus * 100)).padStart(3, "0");
        if (p < 1) requestAnimationFrame(hitung);
        else tutup();
      };
      requestAnimationFrame(hitung);

      /* Pengaman: kalau tab di latar belakang (rAF berhenti), tirai tetap terbuka. */
      setTimeout(tutup, 3500);
    });
  }

  /* ------------------------- 2. Hero: parallax kursor + putaran scroll */
  function initHero() {
    const art = $("[data-hero-art]");
    if (!art || reduce) return;

    let targetX = 0, targetY = 0, x = 0, y = 0;
    let terlihat = true;
    let raf = 0;

    const gambar = () => {
      raf = 0;
      x += (targetX - x) * 0.085;
      y += (targetY - y) * 0.085;
      art.style.setProperty("--mx", x.toFixed(4));
      art.style.setProperty("--my", y.toFixed(4));
      art.style.setProperty("--spin", (window.scrollY * 0.14).toFixed(2));
      if (Math.abs(targetX - x) > 0.002 || Math.abs(targetY - y) > 0.002) minta();
    };
    const minta = () => {
      if (!raf && terlihat) raf = requestAnimationFrame(gambar);
    };

    if (kursorHalus) {
      window.addEventListener(
        "pointermove",
        (e) => {
          targetX = (e.clientX / window.innerWidth - 0.5) * 2;
          targetY = (e.clientY / window.innerHeight - 0.5) * 2;
          minta();
        },
        { passive: true }
      );
    }
    window.addEventListener("scroll", minta, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entri]) => {
        terlihat = entri.isIntersecting;
        minta();
      }).observe(art);
    }
  }

  /* Header mendapat latar setelah halaman digulir */
  function initHeader() {
    const header = $("[data-header]");
    if (!header) return;
    let raf = 0;
    const cek = () => {
      raf = 0;
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(cek); }, { passive: true });
    cek();
  }

  /* ----------------------------------------------------------- 3. Marquee */
  function initMarquee() {
    $$("[data-marquee]").forEach((track) => {
      const grup = track.firstElementChild;
      if (!grup) return;
      /* Gandakan grup sampai satu putaran lebih lebar dari layar, lalu duplikat sekali
         lagi supaya geser -50% tersambung mulus. */
      const perlu = Math.max(1, Math.ceil(window.innerWidth / grup.offsetWidth));
      for (let i = 1; i < perlu * 2; i++) track.appendChild(grup.cloneNode(true));
      track.classList.add("is-ready");
    });
  }

  /* ------------------------------------------------------ 4. Scroll reveal */
  function initReveal() {
    const target = $$("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      target.forEach((n) => n.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entri) => {
        entri.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );
    target.forEach((n) => io.observe(n));
  }

  /* -------------------------------------------------- 5. Dual-mode switcher */
  function initMode() {
    const seksi = $("#mode");
    const sakelar = $("[data-switch]");
    if (!seksi || !sakelar) return;

    const tab = $$('[role="tab"]', sakelar);
    const panel = $$('[role="tabpanel"]', seksi);
    const stopwatch = $("[data-stopwatch]", seksi);

    /* Titik asal "malam" = tengah tombol Camilan, supaya warna menyebar dari tuas */
    const aturAsal = () => {
      const tujuan = tab[tab.length - 1].getBoundingClientRect();
      const kotak = seksi.getBoundingClientRect();
      seksi.style.setProperty("--wx", `${tujuan.left + tujuan.width / 2 - kotak.left}px`);
      seksi.style.setProperty("--wy", `${tujuan.top + tujuan.height / 2 - kotak.top}px`);
    };

    const putarStopwatch = () => {
      if (!stopwatch) return;
      if (reduce) { stopwatch.textContent = "5,0"; return; }
      const mulai = performance.now();
      const langkah = (t) => {
        const p = Math.min((t - mulai) / 1100, 1);
        stopwatch.textContent = (p * 5).toFixed(1).replace(".", ",");
        if (p < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    };

    const pilih = (mode, opsi = {}) => {
      if (seksi.dataset.mode === mode && !opsi.paksa) return;
      aturAsal();
      seksi.dataset.mode = mode;

      tab.forEach((t) => {
        const aktif = t.dataset.mode === mode;
        t.setAttribute("aria-selected", String(aktif));
        t.tabIndex = aktif ? 0 : -1;
        if (aktif && opsi.fokus) t.focus();
      });

      panel.forEach((p) => {
        const aktif = p.dataset.mode === mode;
        p.hidden = !aktif;
        p.classList.remove("is-enter");
        if (aktif) {
          void p.offsetWidth; // putar ulang animasi masuk
          p.classList.add("is-enter");
        }
      });

      if (mode === "lauk") putarStopwatch();
    };

    tab.forEach((t, i) => {
      t.addEventListener("click", () => pilih(t.dataset.mode));
      t.addEventListener("keydown", (e) => {
        let ke = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") ke = (i + 1) % tab.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") ke = (i - 1 + tab.length) % tab.length;
        else if (e.key === "Home") ke = 0;
        else if (e.key === "End") ke = tab.length - 1;
        if (ke < 0) return;
        e.preventDefault();
        pilih(tab[ke].dataset.mode, { fokus: true });
      });
    });

    window.addEventListener("resize", aturAsal, { passive: true });
    aturAsal();

    /* Stopwatch berputar pertama kali saat bagian ini masuk layar */
    if (stopwatch && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(([entri]) => {
        if (!entri.isIntersecting) return;
        if (seksi.dataset.mode === "lauk") putarStopwatch();
        io.disconnect();
      }, { threshold: 0.6 });
      io.observe(stopwatch);
    }

    isiSimulasi(seksi);
  }

  /* Hitung-hitungan Mode Lauk & Camilan mengikuti harga di data.js */
  function isiSimulasi(seksi) {
    const sim = DATA.simulasi;
    const produk = DATA.produk || [];
    if (!sim || !produk.length) return;

    const acuan = produk.find((p) => p.id === sim.acuan) || produk[0];
    const gram = DATA.gramPerTabur || 10;
    /* dibulatkan ke Rp100 terdekat supaya angkanya wajar dibaca */
    const perTabur = Math.round(((acuan.harga / acuan.berat) * gram) / 100) * 100;
    const sekaliMakan = sim.hargaNasi + perTabur;
    const isi = {
      nasi: rupiah(sim.hargaNasi),
      gram: `(±${gram} g)`,
      "gram-polos": `±${gram} g`,
      tabur: rupiah(perTabur),
      makan: rupiah(sekaliMakan),
      warung: "±" + rupiah(sim.hargaWarung),
      selisih: rupiah(Math.max(0, sim.hargaWarung - sekaliMakan)),
      acuan: acuan.nama,
      kali: `±${Math.round(acuan.berat / gram)} kali ngemil`,
    };
    $$("[data-sim]", seksi).forEach((n) => {
      if (isi[n.dataset.sim] !== undefined) n.textContent = isi[n.dataset.sim];
    });
  }

  /* ---------------------------------------------- 6. Hover-tilt kartu bento */
  function initTilt() {
    if (!kursorHalus || reduce) return;
    const MAKS = 5; // derajat

    $$("[data-tilt]").forEach((kartu) => {
      let raf = 0;
      let rx = 0, ry = 0;

      const terapkan = () => {
        raf = 0;
        kartu.style.setProperty("--rx", rx.toFixed(2) + "deg");
        kartu.style.setProperty("--ry", ry.toFixed(2) + "deg");
      };

      kartu.addEventListener("pointermove", (e) => {
        const k = kartu.getBoundingClientRect();
        const px = (e.clientX - k.left) / k.width - 0.5;
        const py = (e.clientY - k.top) / k.height - 0.5;
        rx = -py * MAKS * 2;
        ry = px * MAKS * 2;
        kartu.classList.add("is-tilting");
        if (!raf) raf = requestAnimationFrame(terapkan);
      });

      kartu.addEventListener("pointerleave", () => {
        kartu.classList.remove("is-tilting");
        rx = 0;
        ry = 0;
        if (!raf) raf = requestAnimationFrame(terapkan);
      });
    });
  }

  /* -------------------------------------------------------------- 7. Ulasan */
  function renderUlasan() {
    const wadah = $("[data-ulasan]");
    const daftar = DATA.testimoni || [];
    if (!wadah || !daftar.length) return;

    wadah.innerHTML = daftar
      .map(
        (u, i) => `
        <li class="chat" data-reveal style="--i:${i % 3}">
          <figure>
            <div class="chat__kepala">
              <span class="chat__avatar" aria-hidden="true">${esc((u.siapa || "?").trim().charAt(0).toUpperCase())}</span>
              <figcaption><b>${esc(u.siapa)}</b>${esc(u.detail)}</figcaption>
              ${u.contoh ? `<span class="chat__cap">Contoh</span>` : ""}
            </div>
            <blockquote class="chat__bubble">
              <svg class="chat__ekor" viewBox="0 0 12 12" aria-hidden="true"><path class="isi" d="M12 0H1.2Q0 0 .8 1L12 12Z"/><path class="garis" d="M12 0H1.2Q0 0 .8 1L12 12"/></svg>
              <p>${esc(u.teks)}</p>
              <span class="chat__kaki">
                <span class="chat__topik">${esc(u.sorot)}</span>
                <span class="chat__jam">${esc(u.jam)}<svg class="chat__centang" viewBox="0 0 18 11" aria-label="terkirim"><path d="M1 6l3 3 6-8M7 8l1 1 6-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              </span>
            </blockquote>
          </figure>
        </li>`
      )
      .join("");

    /* Selama masih ada entri contoh, pengunjung diberi tahu terang-terangan. */
    const lead = $("[data-ulasan-lead]");
    if (lead && daftar.some((u) => u.contoh)) {
      lead.textContent =
        "Ulasan pembeli pertama segera tampil di sini. Kartu bercap “Contoh” hanya memperlihatkan bentuknya.";
    }
  }

  /* ------------------------------------------------------- 8. FAQ accordion */
  function initFaq() {
    $$("[data-faq] .faq__q").forEach((tombol) => {
      const jawaban = document.getElementById(tombol.getAttribute("aria-controls"));
      if (!jawaban) return;
      tombol.addEventListener("click", () => {
        const buka = tombol.getAttribute("aria-expanded") !== "true";
        tombol.setAttribute("aria-expanded", String(buka));
        jawaban.classList.toggle("is-open", buka);
      });
    });
  }

  /* --------------------------------------------- 9. Footer & tautan kontak */
  function initWordmark() {
    const teks = $("[data-wordmark]");
    if (!teks || reduce || !("IntersectionObserver" in window)) return;
    const wadah = teks.parentElement;
    let terlihat = false;
    let raf = 0;

    const gambar = () => {
      raf = 0;
      const k = wadah.getBoundingClientRect();
      const progres = 1 - (k.top + k.height) / (window.innerHeight + k.height); // 0 → 1 saat melintas layar
      teks.style.setProperty("--wm", `${(-progres * 0.28 * teks.offsetWidth).toFixed(1)}px`);
    };
    const minta = () => { if (terlihat && !raf) raf = requestAnimationFrame(gambar); };

    new IntersectionObserver(([entri]) => {
      terlihat = entri.isIntersecting;
      minta();
    }).observe(wadah);
    window.addEventListener("scroll", minta, { passive: true });
  }

  function isiKontak() {
    const kontak = DATA.kontak;
    if (kontak && kontak.whatsapp) {
      const nomor = String(kontak.whatsapp).replace(/\D/g, "");
      const tautan = (pesan) => `https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`;
      $$("[data-wa-chat]").forEach((a) => { a.href = tautan(kontak.sapaan || ""); });
      $$("[data-wa-ulasan]").forEach((a) => { a.href = tautan(kontak.mintaUlasan || ""); });
      /* 6281312732274 → +62 813-1273-2274 */
      const cantik = nomor.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, "+$1 $2-$3-$4");
      $$("[data-wa-nomor]").forEach((n) => { n.textContent = cantik; });
    }

    const jam = $("[data-jam]");
    if (jam && Array.isArray(DATA.jamOperasional)) {
      jam.innerHTML = DATA.jamOperasional
        .map((j) => `<div><dt>${esc(j.hari)}</dt><dd>${esc(j.jam)}${j.ket ? `<small>${esc(j.ket)}</small>` : ""}</dd></div>`)
        .join("");
    }

    $$("[data-tahun]").forEach((n) => { n.textContent = String(new Date().getFullYear()); });
  }

  /* ------------------------------------------------------------------ Mulai */
  function mulai() {
    renderUlasan();   // sebelum initReveal supaya kartunya ikut diamati
    isiKontak();
    initHeader();
    initMarquee();
    initMode();
    initTilt();
    initFaq();
    initWordmark();
    initReveal();
    initHero();

    jalankanPreloader().then(() => root.classList.add("is-loaded"));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulai);
  else mulai();
})();
