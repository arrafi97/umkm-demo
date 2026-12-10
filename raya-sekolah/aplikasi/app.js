/* =========================================================
   Raya Sekolah — DEMO (Raya Group)
   Semua data FIKTIF, disimpan di localStorage perangkat ini.
   Tidak ada server, tidak ada login sungguhan, tidak ada AI sungguhan:
   "Draf otomatis" di demo dibuat oleh mesin aturan sederhana.
   Versi lengkap memakai Gemini AI (dipanggil dari server) dengan persetujuan guru.
   ========================================================= */
(function () {
  'use strict';

  var KEY = 'rayaSekolahDemo_v1';
  var KEY_SESI = 'rayaSekolahDemoSesi_v1';
  var KKTP = 75;          // kriteria ketercapaian tujuan pembelajaran (contoh)
  var MAKS_DESK = 250;    // batas aman karakter deskripsi rapor
  var S = null;           // state aplikasi
  var sesi = { peran: null };
  var ui = {};            // state tampilan sementara (tidak disimpan)

  /* ---------- utilitas ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { return 'Rp' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tglKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hariIni() { return tglKey(new Date()); }
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function dariKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function tglIndo(k) { var d = typeof k === 'string' ? dariKey(k) : k; return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
  function tglPendek(k) { var d = typeof k === 'string' ? dariKey(k) : k; return d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); }
  function waktuSekarang() { var d = new Date(); return tglKey(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
  function rata(arr) { var v = arr.filter(function (x) { return typeof x === 'number' && !isNaN(x); }); if (!v.length) return null; return v.reduce(function (a, b) { return a + b; }, 0) / v.length; }
  function persen(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function simpan() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Gagal menyimpan di perangkat: ' + e.message); } }
  function simpanSesi() { try { localStorage.setItem(KEY_SESI, JSON.stringify(sesi)); } catch (e) { /* abaikan */ } }
  var toastT;
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('tampil'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('tampil'); }, 2600); }
  function unduh(nama, isi, tipe) {
    var blob = new Blob(['\ufeff' + isi], { type: tipe || 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csvSel(v) { v = String(v == null ? '' : v); return /[";\n,]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function keCSV(baris) { return baris.map(function (r) { return r.map(csvSel).join(';'); }).join('\r\n'); }
  function bacaCSV(teks) {
    teks = teks.replace(/^\ufeff/, '');
    var barisPertama = teks.split(/\r?\n/)[0] || '';
    var pemisah = (barisPertama.split(';').length >= barisPertama.split(',').length) ? ';' : ',';
    var hasil = [], baris = [], sel = '', kutip = false;
    for (var i = 0; i < teks.length; i++) {
      var c = teks[i];
      if (kutip) {
        if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; }
        else if (c === '"') { kutip = false; }
        else { sel += c; }
      } else if (c === '"') { kutip = true; }
      else if (c === pemisah) { baris.push(sel); sel = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && teks[i + 1] === '\n') i++;
        baris.push(sel); sel = ''; if (baris.join('').trim() !== '') hasil.push(baris); baris = [];
      } else { sel += c; }
    }
    baris.push(sel); if (baris.join('').trim() !== '') hasil.push(baris);
    return hasil;
  }
  function hpKeWa(hp) { var d = String(hp || '').replace(/\D/g, ''); if (!d) return ''; if (d.charAt(0) === '0') d = '62' + d.slice(1); return d; }
  function linkWa(hp, teks) { var n = hpKeWa(hp); return 'https://wa.me/' + n + '?text=' + encodeURIComponent(teks); }

  /* ---------- data contoh ---------- */
  var TP = {
    '1A': {
      'Matematika': ['bilangan sampai 20', 'penjumlahan sampai 20', 'mengenal bangun datar', 'mengukur panjang benda'],
      'Bahasa Indonesia': ['mengenal huruf dan suku kata', 'membaca kalimat sederhana', 'menulis kata dengan rapi']
    },
    '4A': {
      'Matematika': ['bilangan cacah sampai 10.000', 'penjumlahan dan pengurangan bersusun', 'perkalian dan pembagian', 'pecahan sederhana'],
      'Bahasa Indonesia': ['membaca teks dengan lancar', 'menemukan ide pokok paragraf', 'menulis karangan sederhana', 'menyampaikan pendapat secara lisan'],
      'IPAS': ['bagian tumbuhan dan fungsinya', 'siklus air', 'gaya dan gerak', 'keragaman budaya daerah']
    },
    '6A': {
      'Matematika': ['operasi bilangan bulat', 'luas dan volume', 'pengolahan data sederhana', 'skala dan denah'],
      'Bahasa Indonesia': ['membaca teks eksplanasi', 'menulis laporan pengamatan', 'berpidato singkat']
    }
  };
  function mapelKelas(k) { return Object.keys(TP[k] || {}); }
  function tpDari(k, m) { return (TP[k] && TP[k][m]) || []; }

  function buatDataContoh() {
    var rnd = mulberry32(20261211);
    var namaSiswa = {
      '1A': [['Aisyah Putri', 'P'], ['Bima Pratama', 'L'], ['Citra Ayu', 'P'], ['Dafa Ramadhan', 'L'], ['Elsa Nuraini', 'P'], ['Fajar Hidayat', 'L'], ['Gita Maharani', 'P'], ['Hafiz Akbar', 'L']],
      '4A': [['Raka Aditya', 'L'], ['Nabila Zahra', 'P'], ['Kevin Saputra', 'L'], ['Salsa Amelia', 'P'], ['Rizky Maulana', 'L'], ['Tiara Anjani', 'P'], ['Yusuf Habibi', 'L'], ['Zahra Aulia', 'P']],
      '6A': [['Arif Nugraha', 'L'], ['Bunga Lestari', 'P'], ['Dimas Prasetyo', 'L'], ['Intan Permata', 'P'], ['Galih Wicaksono', 'L'], ['Laila Fitri', 'P'], ['Naufal Hakim', 'L'], ['Putri Rahayu', 'P']]
    };
    var siswa = [], n = 1;
    Object.keys(namaSiswa).forEach(function (k) {
      namaSiswa[k].forEach(function (x) {
        siswa.push({ id: 's' + n, nama: x[0], panggilan: x[0].split(' ')[0], kelas: k, jk: x[1], namaOrtu: 'Orang tua ' + x[0].split(' ')[0], hpOrtu: '' });
        n++;
      });
    });
    var d = {
      versi: 1,
      dibuat: waktuSekarang(),
      sekolah: {
        nama: 'MI Contoh Harapan Bangsa', tahunAjaran: '2026/2027', semester: 'Ganjil',
        kepsek: 'Ibu Nur Aini', bendahara: 'Ibu Rina Marlina',
        rekening: '[Nama Bank] · No. rek [diisi sekolah] · a.n. Yayasan Contoh Harapan Bangsa',
        qris: '[Gambar QRIS resmi sekolah — diisi sekolah]',
        jamMasuk: '07.00', jamPulang: '12.30', kontakTU: '[nomor TU sekolah]'
      },
      guru: [
        { id: 'g1', nama: 'Ibu Siti Rahma', tugas: 'Wali Kelas 1A', mapel: 'Tematik' },
        { id: 'g2', nama: 'Bapak Andi Saputra', tugas: 'Wali Kelas 4A', mapel: 'Matematika' },
        { id: 'g3', nama: 'Ibu Dewi Lestari', tugas: 'Wali Kelas 6A', mapel: 'Bahasa Indonesia' },
        { id: 'g4', nama: 'Bapak Rudi Hartono', tugas: 'Guru BK · Tim TPPK', mapel: 'BK' },
        { id: 'g5', nama: 'Ibu Rina Marlina', tugas: 'Bendahara', mapel: '-' }
      ],
      kelas: [
        { id: '1A', nama: 'Kelas 1A', wali: 'g1' },
        { id: '4A', nama: 'Kelas 4A', wali: 'g2' },
        { id: '6A', nama: 'Kelas 6A', wali: 'g3' }
      ],
      siswa: siswa,
      abs: {}, absMeta: {}, waDibuka: {},
      nilai: {}, desk: {},
      tagihan: [], transparansi: [], pengumuman: [], laporan: []
    };

    /* Absensi 12 hari sekolah terakhir (tidak termasuk hari ini, agar guru bisa mencoba mengisi). */
    var hari = [], t = new Date(); t.setHours(0, 0, 0, 0);
    while (hari.length < 12) { t.setDate(t.getDate() - 1); if (t.getDay() !== 0 && t.getDay() !== 6) hari.push(tglKey(t)); }
    hari.forEach(function (h) {
      var dow = dariKey(h).getDay();
      d.kelas.forEach(function (k) {
        var isi = {};
        siswa.filter(function (s) { return s.kelas === k.id; }).forEach(function (s) {
          var r = rnd(), kode = 'H';
          if (s.id === 's13' && dow === 1) kode = 'A';            // pola: sering alpa hari Senin
          else if (r < 0.03) kode = 'A'; else if (r < 0.07) kode = 'S'; else if (r < 0.09) kode = 'I'; else if (r < 0.12) kode = 'T';
          isi[s.id] = kode;
        });
        d.abs[h] = d.abs[h] || {}; d.abs[h][k.id] = isi;
        d.absMeta[h + '|' + k.id] = { oleh: k.wali, waktu: h + ' 07:2' + Math.floor(rnd() * 10) };
      });
    });

    /* Nilai per TP */
    function isiNilai(k, m, lengkap) {
      d.nilai[k] = d.nilai[k] || {}; d.nilai[k][m] = {};
      siswa.filter(function (s) { return s.kelas === k; }).forEach(function (s, i) {
        var dasar = 68 + Math.floor(rnd() * 26);
        d.nilai[k][m][s.id] = tpDari(k, m).map(function (_, j) {
          if (!lengkap && j >= 2) return null;
          return Math.max(55, Math.min(98, dasar + Math.floor(rnd() * 21) - 10));
        });
      });
    }
    isiNilai('4A', 'Matematika', true); isiNilai('4A', 'Bahasa Indonesia', true); isiNilai('4A', 'IPAS', false);
    isiNilai('6A', 'Matematika', true); isiNilai('1A', 'Matematika', false);
    // Kasus jelas untuk peragaan: satu siswa dengan TP rendah
    d.nilai['4A']['Matematika']['s11'] = [88, 80, 72, 64];

    /* Beberapa deskripsi sudah disetujui; satu sengaja tidak konsisten agar pemeriksa bisa diperagakan. */
    ['s9', 's10'].forEach(function (id) {
      d.desk['4A|Matematika|' + id] = { teks: drafDeskripsi(d.nilai['4A']['Matematika'][id], tpDari('4A', 'Matematika')), status: 'disetujui', oleh: 'g2', waktu: hari[0] + ' 19:40', sumber: 'otomatis' };
    });
    d.desk['4A|Matematika|s11'] = { teks: 'Menunjukkan penguasaan sangat baik dalam bilangan cacah sampai 10.000 dan pecahan sederhana.', status: 'draf', oleh: 'g2', waktu: hari[0] + ' 20:05', sumber: 'manual' };

    /* Tagihan SPP: bulan lalu & bulan ini (nominal contoh, bukan harga Raya Group) */
    var now = new Date(), bIni = BULAN[now.getMonth()] + ' ' + now.getFullYear();
    var lalu = new Date(now.getFullYear(), now.getMonth() - 1, 1), bLalu = BULAN[lalu.getMonth()] + ' ' + lalu.getFullYear();
    var noKw = 1;
    siswa.forEach(function (s, i) {
      var lunasLalu = i % 9 !== 4;
      d.tagihan.push({ id: uid('t'), siswaId: s.id, jenis: 'SPP', bulan: bLalu, jumlah: 150000, status: lunasLalu ? 'lunas' : 'belum', tglLapor: lunasLalu ? hari[9] : '', tglLunas: lunasLalu ? hari[8] : '', noKw: lunasLalu ? ('KW-' + lalu.getFullYear() + pad(lalu.getMonth() + 1) + '-' + pad(noKw++)) : '' });
      var st = i % 3 === 0 ? 'lunas' : (i % 3 === 1 ? 'menunggu' : 'belum');
      if (s.id === 's9') st = 'belum';
      d.tagihan.push({ id: uid('t'), siswaId: s.id, jenis: 'SPP', bulan: bIni, jumlah: 150000, status: st, tglLapor: st !== 'belum' ? hari[1] : '', tglLunas: st === 'lunas' ? hari[0] : '', noKw: st === 'lunas' ? ('KW-' + now.getFullYear() + pad(now.getMonth() + 1) + '-' + pad(noKw++)) : '' });
    });

    d.transparansi = [
      { id: 'k1', kegiatan: 'Perbaikan toilet murid', sumber: 'Sumbangan sukarela orang tua', target: 6000000, terkumpul: 4350000,
        keluar: [{ tgl: hari[10], uraian: 'Keramik dan semen', jumlah: 1650000 }, { tgl: hari[6], uraian: 'Ongkos tukang 3 hari', jumlah: 900000 }, { tgl: hari[3], uraian: 'Kran dan pipa', jumlah: 420000 }] },
      { id: 'k2', kegiatan: 'Buku pojok baca', sumber: 'Dana sekolah', target: 2000000, terkumpul: 2000000,
        keluar: [{ tgl: hari[8], uraian: '40 buku cerita anak', jumlah: 1400000 }, { tgl: hari[5], uraian: 'Rak buku kayu', jumlah: 550000 }] }
    ];

    d.pengumuman = [
      { id: 'p1', judul: 'Jadwal Penilaian Akhir Semester', isi: 'Penilaian akhir semester ganjil dilaksanakan sesuai kalender sekolah. Kisi-kisi dibagikan wali kelas. Mohon anak beristirahat cukup.', penulis: 'g2', target: 'semua', status: 'terbit', dibuat: hari[4] + ' 10:00', disetujui: hari[4] + ' 11:15', dibaca: { s1: 1, s2: 1, s4: 1, s10: 1, s12: 1, s14: 1, s15: 1, s17: 1, s18: 1, s20: 1, s22: 1 } },
      { id: 'p2', judul: 'Kegiatan Panen Kebun Kelas 4A', isi: 'Murid kelas 4A memanen kebun sekolah. Mohon anak membawa topi dan botol minum sendiri.', penulis: 'g2', target: '4A', status: 'terbit', dibuat: hari[2] + ' 09:00', disetujui: hari[2] + ' 09:30', dibaca: { s10: 1, s12: 1, s16: 1 } },
      { id: 'p3', judul: 'Pembagian Rapor Semester Ganjil', isi: 'Rapor dibagikan langsung oleh wali kelas kepada orang tua. Rapor tidak ditahan karena alasan apa pun.', penulis: 'g1', target: 'semua', status: 'menunggu', dibuat: hari[0] + ' 14:20', disetujui: '', dibaca: {} }
    ];

    d.laporan = [
      { id: 'l1', kode: 'LP-' + 'H7K2', kategori: 'Ejekan / kata-kata kasar', isi: 'Anak saya bercerita sering diejek beberapa teman saat istirahat di dekat kantin. (contoh laporan)', anonim: true, pelapor: '', waktu: hari[3] + ' 20:12', status: 'ditindaklanjuti',
        catatan: [{ waktu: hari[2] + ' 08:30', teks: 'Laporan diterima TPPK. Wali kelas diminta memantau jam istirahat.' }] }
    ];
    return d;
  }

  /* ---------- mesin draf deskripsi (demo, berbasis aturan) ---------- */
  function gabung(arr) { if (arr.length <= 1) return arr.join(''); var adaDan = arr.some(function (x) { return / dan /.test(x); }); return arr.slice(0, -1).join(', ') + (adaDan ? ', ' : ' dan ') + arr[arr.length - 1]; }
  function drafDeskripsi(nilaiArr, tps) {
    var item = [];
    (nilaiArr || []).forEach(function (v, i) { if (typeof v === 'number' && !isNaN(v) && tps[i]) item.push({ v: v, n: tps[i] }); });
    if (!item.length) return '';
    var tinggi = item.filter(function (o) { return o.v >= 85; }).sort(function (a, b) { return b.v - a.v; });
    var baik = item.filter(function (o) { return o.v >= KKTP && o.v < 85; }).sort(function (a, b) { return b.v - a.v; });
    var rendah = item.filter(function (o) { return o.v < KKTP; }).sort(function (a, b) { return a.v - b.v; });
    var batas = { t: 3, b: 3, r: 3 }, teks = '';
    function susun() {
      var t = tinggi.slice(0, batas.t).map(function (o) { return o.n; });
      var b = baik.slice(0, batas.b).map(function (o) { return o.n; });
      var r = rendah.slice(0, batas.r).map(function (o) { return o.n; });
      var bagian = [];
      if (t.length) bagian.push('penguasaan sangat baik dalam ' + gabung(t));
      if (b.length) bagian.push((t.length ? 'baik dalam ' : 'penguasaan baik dalam ') + gabung(b));
      var kal = '';
      if (bagian.length) {
        kal = 'Menunjukkan ' + bagian.join(', ');
        if (r.length) kal += ', serta perlu bimbingan dalam ' + gabung(r) + '.';
        else kal += '.';
      } else {
        kal = 'Perlu bimbingan dalam ' + gabung(r) + '; terus berlatih dengan pendampingan guru dan orang tua.';
      }
      if (!r.length && kal.length + 29 <= MAKS_DESK) kal += ' Pertahankan semangat belajarnya.';
      return kal;
    }
    teks = susun();
    var urutan = ['b', 't', 'r'], putaran = 0;
    while (teks.length > MAKS_DESK && putaran < 12) {
      var k = urutan[putaran % 3];
      if (batas[k] > 1) batas[k]--;
      teks = susun(); putaran++;
    }
    if (teks.length > MAKS_DESK) teks = teks.slice(0, MAKS_DESK - 1).replace(/\s+\S*$/, '') + '.';
    return teks;
  }

  function cekKonsisten(teks, nilaiArr, tps) {
    var masalah = [];
    teks = String(teks || '');
    if (!teks.trim()) { masalah.push('Deskripsi masih kosong.'); return masalah; }
    if (teks.length > MAKS_DESK) masalah.push('Panjang ' + teks.length + ' karakter (lebih dari ' + MAKS_DESK + ') — berisiko terpotong saat dicetak.');
    var low = teks.toLowerCase();
    var klausa = low.split(/;|\.(?!\d)|,\s*serta|,\s*namun|,\s*tetapi|\bnamun\b|\btetapi\b|,\s*(?=baik dalam)/);
    var reNeg = /perlu|belum|bimbingan|kurang|tingkatkan|berlatih/;
    var rePos = /sangat baik|baik|mahir|menguasai|cakap|hebat|unggul/;
    (nilaiArr || []).forEach(function (v, i) {
      if (typeof v !== 'number' || isNaN(v) || !tps[i]) return;
      var nama = tps[i].toLowerCase();
      var k = klausa.filter(function (c) { return c.indexOf(nama) >= 0; })[0];
      if (k) {
        var neg = reNeg.test(k), pos = !neg && rePos.test(k);
        if (v < KKTP && pos) masalah.push('"' + tps[i] + '" nilainya ' + v + ' (di bawah KKTP ' + KKTP + ') tetapi ditulis sebagai capaian baik.');
        if (v >= 85 && neg) masalah.push('"' + tps[i] + '" nilainya ' + v + ' tetapi ditulis perlu bimbingan.');
      } else if (v < KKTP) {
        masalah.push('"' + tps[i] + '" nilainya ' + v + ' (di bawah KKTP) tetapi tidak disebut perlu bimbingan.');
      }
    });
    var r = rata(nilaiArr || []);
    if (r !== null && r < KKTP && !reNeg.test(low)) masalah.push('Rata-rata ' + Math.round(r) + ' di bawah KKTP, tetapi deskripsi tidak menyebut hal yang perlu ditingkatkan.');
    return masalah;
  }

  /* ---------- peran & menu ---------- */
  var PERAN = {
    admin: { nama: 'Admin / Operator', siapa: 'Operator sekolah (contoh)', ic: 'AD', ket: 'Kelola data siswa & guru, impor/ekspor Excel, rekap.',
      menu: [['beranda', 'Beranda', 'BR'], ['data', 'Data', 'DT'], ['absensi', 'Absensi', 'AB'], ['nilai', 'Nilai', 'NL'], ['pengumuman', 'Info', 'IN'], ['asisten', 'Asisten', 'AS'], ['pengaturan', 'Atur', 'AT']] },
    kepsek: { nama: 'Kepala Sekolah', siapa: 'Ibu Nur Aini (contoh)', ic: 'KS', ket: 'Pantau kehadiran, rapor, keuangan; setujui pengumuman.',
      menu: [['beranda', 'Beranda', 'BR'], ['absensi', 'Absensi', 'AB'], ['nilai', 'Rapor', 'RP'], ['pengumuman', 'Info', 'IN'], ['transparansi', 'Dana', 'DN'], ['asisten', 'Asisten', 'AS']] },
    guru: { nama: 'Guru / Wali Kelas', siapa: 'Bapak Andi Saputra · Wali Kelas 4A (contoh)', ic: 'GR', ket: 'Absensi satu ketuk, nilai per TP, draf deskripsi rapor.',
      menu: [['beranda', 'Beranda', 'BR'], ['absensi', 'Absensi', 'AB'], ['nilai', 'Nilai', 'NL'], ['pengumuman', 'Info', 'IN'], ['lapor', 'Lapor', 'LP'], ['asisten', 'Asisten', 'AS']] },
    bendahara: { nama: 'Bendahara', siapa: 'Ibu Rina Marlina (contoh)', ic: 'BD', ket: 'Tagihan SPP, konfirmasi pembayaran, kuitansi, papan transparansi.',
      menu: [['beranda', 'Beranda', 'BR'], ['tagihan', 'Tagihan', 'TG'], ['transparansi', 'Dana', 'DN'], ['asisten', 'Asisten', 'AS']] },
    ortu: { nama: 'Orang Tua', siapa: 'Orang tua Raka Aditya · Kelas 4A (contoh)', ic: 'OT', ket: 'Lihat kehadiran, nilai, tagihan anak sendiri; baca info; lapor.',
      menu: [['beranda', 'Beranda', 'BR'], ['anak', 'Anak', 'AN'], ['tagihan', 'Tagihan', 'TG'], ['pengumuman', 'Info', 'IN'], ['transparansi', 'Dana', 'DN'], ['lapor', 'Lapor', 'LP'], ['asisten', 'Tanya', 'TY']] },
    tppk: { nama: 'Tim TPPK (Guru BK)', siapa: 'Bapak Rudi Hartono · TPPK (contoh)', ic: 'TP', ket: 'Satu-satunya peran yang bisa membaca laporan perundungan.',
      menu: [['beranda', 'Beranda', 'BR'], ['laporan', 'Laporan', 'LP'], ['asisten', 'Asisten', 'AS']] }
  };
  var GURU_LOGIN = 'g2', KELAS_GURU = '4A', ANAK_ORTU = 's9';
  function bolehRute(r) { return PERAN[sesi.peran] && PERAN[sesi.peran].menu.some(function (m) { return m[0] === r; }); }
  function siswaById(id) { return S.siswa.filter(function (s) { return s.id === id; })[0]; }
  function guruById(id) { return S.guru.filter(function (g) { return g.id === id; })[0] || { nama: '-' }; }
  function siswaKelas(k) { return S.siswa.filter(function (s) { return s.kelas === k; }); }
  function kelasDiizinkan() { return sesi.peran === 'guru' ? S.kelas.filter(function (k) { return k.id === KELAS_GURU; }) : S.kelas; }

  /* ---------- perhitungan ---------- */
  function rekapAbsSiswa(sid, dari) {
    var r = { H: 0, S: 0, I: 0, A: 0, T: 0, hari: 0, alpaHari: {} };
    var s = siswaById(sid); if (!s) return r;
    Object.keys(S.abs).forEach(function (t) {
      if (dari && t < dari) return;
      var k = S.abs[t][s.kelas]; if (!k || !k[sid]) return;
      r[k[sid]]++; r.hari++;
      if (k[sid] === 'A') { var dw = dariKey(t).getDay(); r.alpaHari[dw] = (r.alpaHari[dw] || 0) + 1; }
    });
    return r;
  }
  function kehadiranKelas(kid, tgl) {
    var a = S.abs[tgl] && S.abs[tgl][kid]; if (!a) return null;
    var ids = Object.keys(a), h = ids.filter(function (i) { return a[i] === 'H' || a[i] === 'T'; }).length;
    return { hadir: h, total: ids.length, p: persen(h, ids.length) };
  }
  function awalBulan() { var d = new Date(); return tglKey(new Date(d.getFullYear(), d.getMonth(), 1)); }
  function kehadiranRata(kid, dari) {
    var h = 0, t = 0;
    Object.keys(S.abs).forEach(function (tg) {
      if (dari && tg < dari) return;
      var a = S.abs[tg][kid]; if (!a) return;
      Object.keys(a).forEach(function (i) { t++; if (a[i] === 'H' || a[i] === 'T') h++; });
    });
    return t ? persen(h, t) : null;
  }
  function polaAbsen(kelasList) {
    var hasil = [];
    S.siswa.filter(function (s) { return kelasList.indexOf(s.kelas) >= 0; }).forEach(function (s) {
      var r = rekapAbsSiswa(s.id);
      if (r.A >= 2) {
        var hariSering = Object.keys(r.alpaHari).filter(function (d) { return r.alpaHari[d] >= 2; }).map(function (d) { return HARI[d]; });
        hasil.push({ s: s, A: r.A, hariSering: hariSering });
      }
    });
    return hasil.sort(function (a, b) { return b.A - a.A; });
  }
  function progresDesk(kid) {
    var total = 0, setuju = 0, draf = 0;
    mapelKelas(kid).forEach(function (m) {
      siswaKelas(kid).forEach(function (s) {
        total++;
        var d = S.desk[kid + '|' + m + '|' + s.id];
        if (d && d.status === 'disetujui') setuju++; else if (d) draf++;
      });
    });
    return { total: total, setuju: setuju, draf: draf };
  }
  function ringkasTagihan(filterBulan) {
    var r = { total: 0, lunas: 0, menunggu: 0, belum: 0, nLunas: 0, nMenunggu: 0, nBelum: 0, n: 0 };
    S.tagihan.forEach(function (t) {
      if (filterBulan && t.bulan !== filterBulan) return;
      r.n++; r.total += t.jumlah;
      if (t.status === 'lunas') { r.lunas += t.jumlah; r.nLunas++; } else if (t.status === 'menunggu') { r.menunggu += t.jumlah; r.nMenunggu++; } else { r.belum += t.jumlah; r.nBelum++; }
    });
    return r;
  }
  function bulanIni() { var d = new Date(); return BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
  function pengumumanUntuk(sid) {
    var s = siswaById(sid);
    return S.pengumuman.filter(function (p) { return p.status === 'terbit' && (p.target === 'semua' || p.target === s.kelas); });
  }
  function jumlahPenerima(p) { return p.target === 'semua' ? S.siswa.length : siswaKelas(p.target).length; }

  /* ---------- kerangka tampilan ---------- */
  function stat(angka, lbl, kelas) { return '<div class="stat ' + (kelas || '') + '"><div class="angka">' + angka + '</div><div class="lbl">' + lbl + '</div></div>'; }
  function kosong(t) { return '<div class="pesan p-info">' + t + '</div>'; }

  function render() {
    var app = document.getElementById('app');
    if (!sesi.peran || !PERAN[sesi.peran]) { app.innerHTML = layarLogin(); return; }
    var h = (location.hash || '#/beranda').replace(/^#\/?/, '').split('/');
    var rute = h[0] || 'beranda', arg = h[1];
    var bebas = { rapor: 1, kuitansi: 1 };
    if (!bolehRute(rute) && !bebas[rute]) { rute = 'beranda'; }
    var isi = '';
    try {
      switch (rute) {
        case 'beranda': isi = layarBeranda(); break;
        case 'data': isi = layarData(); break;
        case 'absensi': isi = layarAbsensi(); break;
        case 'nilai': isi = layarNilai(); break;
        case 'rapor': isi = layarRapor(arg); break;
        case 'anak': isi = layarAnak(); break;
        case 'tagihan': isi = layarTagihan(); break;
        case 'kuitansi': isi = layarKuitansi(arg); break;
        case 'transparansi': isi = layarTransparansi(); break;
        case 'pengumuman': isi = layarPengumuman(); break;
        case 'lapor': isi = layarLapor(); break;
        case 'laporan': isi = layarLaporan(); break;
        case 'asisten': isi = layarAsisten(); break;
        case 'pengaturan': isi = layarPengaturan(); break;
        default: isi = layarBeranda();
      }
    } catch (e) { isi = '<div class="pesan p-bahaya">Terjadi kesalahan pada demo: ' + esc(e.message) + '. Coba "Reset data contoh" di menu Atur / layar masuk.</div>'; }
    var p = PERAN[sesi.peran];
    var nav = p.menu.map(function (m) { return '<a href="#/' + m[0] + '" class="' + (m[0] === rute ? 'aktif' : '') + '"' + (m[0] === rute ? ' aria-current="page"' : '') + '><span class="i" aria-hidden="true">' + m[2] + '</span>' + m[1] + '</a>'; }).join('');
    app.innerHTML =
      '<header class="atas"><div class="wrap"><div class="logo"><span class="ic">RS</span>Raya Sekolah</div>' +
      '<div style="display:flex;align-items:center;gap:8px"><div class="peran"><b>' + esc(p.nama) + '</b>' + (navigator.onLine ? 'Data contoh' : 'Offline · tersimpan di HP') + '</div>' +
      '<button data-act="keluar" aria-label="Ganti peran">Ganti peran</button></div></div></header>' +
      '<main class="isi"><div class="wrap">' + isi + '</div></main>' +
      '<nav class="navbawah no-print" aria-label="Menu"><div class="wrap">' + nav + '</div></nav>';
    if (rute === 'asisten') { var c = document.getElementById('chat'); if (c) c.scrollTop = c.scrollHeight; }
  }

  function layarLogin() {
    var tombol = Object.keys(PERAN).map(function (k) {
      var p = PERAN[k];
      return '<button class="peran-btn" data-act="masuk" data-peran="' + k + '"><span class="ic">' + p.ic + '</span><span><b>' + esc(p.nama) + '</b><span class="d">' + esc(p.ket) + '</span></span></button>';
    }).join('');
    return '<div class="login">' +
      '<div class="logo-besar"><span class="ic">RS</span><div><h1>Raya Sekolah</h1><div class="kecil">Demo aplikasi administrasi sekolah · Raya Group</div></div></div>' +
      '<div class="pesan p-warn"><b>Ini demo.</b> Tidak ada login sungguhan. Pilih peran untuk melihat tampilannya. Sekolah "' + esc(S.sekolah.nama) + '" dan semua nama di dalamnya fiktif.</div>' +
      '<h2>Masuk sebagai…</h2>' + tombol +
      '<div class="baris-btn"><button class="btn btn-k" data-act="reset">Reset data contoh</button></div>' +
      '<p class="kecil">Versi sungguhan: setiap orang punya akun sendiri, akses dibatasi sesuai peran, data tersimpan aman di server sekolah, dan fitur AI memakai Gemini dengan persetujuan guru. Aplikasi tidak pernah memegang uang sekolah.</p>' +
      '</div>';
  }

  /* ---------- beranda per peran ---------- */
  function layarBeranda() {
    var p = PERAN[sesi.peran], t = hariIni(), out = '<h1 class="judul">Halo, ' + esc(p.siapa.split(' · ')[0]) + '</h1><p class="ket">' + tglIndo(t) + ' · ' + esc(S.sekolah.nama) + ' · Semester ' + esc(S.sekolah.semester) + ' ' + esc(S.sekolah.tahunAjaran) + '</p>';
    var kelasIds = S.kelas.map(function (k) { return k.id; });
    if (sesi.peran === 'admin' || sesi.peran === 'kepsek') {
      var sudahAbs = S.kelas.filter(function (k) { return S.abs[t] && S.abs[t][k.id]; }).length;
      var hadirHariIni = 0, totalHariIni = 0;
      S.kelas.forEach(function (k) { var x = kehadiranKelas(k.id, t); if (x) { hadirHariIni += x.hadir; totalHariIni += x.total; } });
      var tg = ringkasTagihan(bulanIni());
      out += '<div class="grid g4">' +
        stat(S.siswa.length, 'Siswa') + stat(S.guru.length, 'Guru & staf') +
        stat(sudahAbs + '/' + S.kelas.length, 'Kelas sudah absen hari ini', sudahAbs < S.kelas.length ? 'peringatan' : 'baik') +
        stat(totalHariIni ? persen(hadirHariIni, totalHariIni) + '%' : '—', 'Kehadiran hari ini') + '</div>';
      out += '<h2>Kehadiran bulan ini per kelas</h2><div class="kartu">' + S.kelas.map(function (k) {
        var p2 = kehadiranRata(k.id, awalBulan()); if (p2 === null) p2 = kehadiranRata(k.id);
        return '<div><b>' + esc(k.nama) + '</b> <span class="kecil">· wali: ' + esc(guruById(k.wali).nama) + '</span><div class="bar hijau"><span style="width:' + (p2 || 0) + '%"></span></div><div class="kecil">' + (p2 === null ? 'Belum ada data' : p2 + '% hadir') + '</div></div>';
      }).join('<hr style="border:0;border-top:1px solid var(--garis);margin:8px 0">') + '</div>';
      out += '<h2>Progres deskripsi rapor</h2><div class="kartu">' + S.kelas.map(function (k) {
        var d = progresDesk(k.id);
        return '<div><b>' + esc(k.nama) + '</b><div class="bar"><span style="width:' + persen(d.setuju, d.total) + '%"></span></div><div class="kecil">' + d.setuju + ' dari ' + d.total + ' deskripsi disetujui guru · ' + d.draf + ' masih draf</div></div>';
      }).join('<hr style="border:0;border-top:1px solid var(--garis);margin:8px 0">') + '</div>';
      var menunggu = S.pengumuman.filter(function (x) { return x.status === 'menunggu'; }).length;
      out += '<div class="grid g2">' +
        stat(persen(tg.nLunas, tg.n) + '%', 'Tagihan ' + bulanIni() + ' lunas (' + tg.nLunas + '/' + tg.n + ')') +
        stat(menunggu, 'Pengumuman menunggu persetujuan kepala sekolah', menunggu ? 'peringatan' : '') + '</div>';
      var pola = polaAbsen(kelasIds);
      out += '<h2>Peringatan pola ketidakhadiran <span class="label l-ai">Otomatis</span></h2>' + (pola.length ? '<div class="kartu">' + pola.map(function (x) {
        return '<p><b>' + esc(x.s.nama) + '</b> (' + esc(x.s.kelas) + ') — ' + x.A + ' kali tanpa keterangan' + (x.hariSering.length ? ', sering di hari <b>' + x.hariSering.join(', ') + '</b>' : '') + '.</p>';
      }).join('') + '<p class="kecil">Dihitung dari data absensi. Tindak lanjut oleh wali kelas/BK, bukan sanksi otomatis.</p></div>' : kosong('Tidak ada pola yang perlu diperhatikan.'));
      if (sesi.peran === 'kepsek' && menunggu) out += '<a class="btn btn-u btn-blok" href="#/pengumuman">Tinjau ' + menunggu + ' pengumuman</a>';
      if (sesi.peran === 'admin') out += '<div class="baris-btn"><a class="btn btn-u" href="#/data">Kelola data & impor Excel</a><a class="btn btn-g" href="#/absensi">Rekap absensi</a></div>';
      out += '<p class="kecil" style="margin-top:12px">Semua angka di atas dihitung dari data contoh — tidak ada angka hiasan.</p>';
    }
    else if (sesi.peran === 'guru') {
      var sudah = S.abs[t] && S.abs[t][KELAS_GURU];
      var d = progresDesk(KELAS_GURU), pola2 = polaAbsen([KELAS_GURU]);
      var alpa = sudah ? Object.keys(S.abs[t][KELAS_GURU]).filter(function (i) { return S.abs[t][KELAS_GURU][i] === 'A'; }).length : 0;
      out += sudah ? '<div class="pesan p-ok">Absensi Kelas 4A hari ini sudah diisi.' + (alpa ? ' Ada ' + alpa + ' siswa tanpa keterangan — draf pesan ke orang tua siap ditinjau.' : '') + '</div>'
        : '<a class="btn btn-u btn-blok" href="#/absensi">Isi absensi Kelas 4A hari ini</a>';
      out += '<div class="grid g3" style="margin-top:12px">' + stat(siswaKelas(KELAS_GURU).length, 'Siswa Kelas 4A') + stat(d.setuju + '/' + d.total, 'Deskripsi rapor disetujui') + stat(d.draf, 'Draf menunggu diperiksa', d.draf ? 'peringatan' : '') + '</div>';
      out += '<h2>Perlu perhatian <span class="label l-ai">Otomatis</span></h2>' + (pola2.length ? '<div class="kartu">' + pola2.map(function (x) { return '<p><b>' + esc(x.s.nama) + '</b> — ' + x.A + ' kali alpa' + (x.hariSering.length ? ', sering hari <b>' + x.hariSering.join(', ') + '</b>' : '') + '. Pertimbangkan menghubungi orang tua.</p>'; }).join('') + '</div>' : kosong('Tidak ada pola ketidakhadiran yang menonjol.'));
      out += '<div class="baris-btn"><a class="btn btn-g" href="#/nilai">Nilai & draf rapor</a><a class="btn btn-g" href="#/pengumuman">Buat pengumuman</a></div>';
    }
    else if (sesi.peran === 'bendahara') {
      var r = ringkasTagihan(bulanIni()), semua = ringkasTagihan();
      out += '<div class="grid g4">' + stat(rp(r.lunas), 'Lunas ' + bulanIni(), 'baik') + stat(r.nMenunggu, 'Menunggu konfirmasi', r.nMenunggu ? 'peringatan' : '') + stat(r.nBelum, 'Belum bayar ' + bulanIni()) + stat(rp(semua.belum + semua.menunggu), 'Total belum terkonfirmasi (semua bulan)') + '</div>';
      out += '<div class="pesan p-info">Aplikasi <b>tidak menerima atau menyimpan uang</b>. Orang tua membayar langsung ke rekening/QRIS sekolah; Ibu/Bapak bendahara menandai lunas setelah mengecek mutasi rekening.</div>';
      out += '<div class="baris-btn"><a class="btn btn-u" href="#/tagihan">Konfirmasi pembayaran</a><a class="btn btn-g" href="#/transparansi">Papan transparansi dana</a></div>';
    }
    else if (sesi.peran === 'ortu') {
      var anak = siswaById(ANAK_ORTU), ra = rekapAbsSiswa(ANAK_ORTU, awalBulan());
      if (!ra.hari) ra = rekapAbsSiswa(ANAK_ORTU);
      var tagAnak = S.tagihan.filter(function (x) { return x.siswaId === ANAK_ORTU && x.status !== 'lunas'; });
      var belumBaca = pengumumanUntuk(ANAK_ORTU).filter(function (x) { return !x.dibaca[ANAK_ORTU]; }).length;
      var absHari = S.abs[t] && S.abs[t][anak.kelas] && S.abs[t][anak.kelas][ANAK_ORTU];
      var NAMA_KODE = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Tanpa keterangan', T: 'Terlambat' };
      out += '<div class="kartu"><b>' + esc(anak.nama) + '</b> · Kelas ' + esc(anak.kelas) + ' · Wali kelas ' + esc(guruById('g2').nama) + '<div class="kecil">Hari ini: ' + (absHari ? NAMA_KODE[absHari] : 'absensi belum diisi wali kelas') + '</div></div>';
      out += '<div class="grid g3">' + stat(persen(ra.H + ra.T, ra.hari) + '%', 'Kehadiran (' + ra.hari + ' hari tercatat)', 'baik') + stat(tagAnak.length, 'Tagihan belum lunas', tagAnak.length ? 'peringatan' : '') + stat(belumBaca, 'Pengumuman belum dibaca', belumBaca ? 'peringatan' : '') + '</div>';
      out += '<div class="baris-btn"><a class="btn btn-u" href="#/anak">Lihat nilai & absensi</a><a class="btn btn-g" href="#/tagihan">Tagihan</a><a class="btn btn-g" href="#/pengumuman">Pengumuman</a></div>';
      out += '<div class="pesan p-ok">Rapor dan ijazah <b>tidak ditahan</b> karena tunggakan.</div>';
    }
    else if (sesi.peran === 'tppk') {
      var baru = S.laporan.filter(function (l) { return l.status === 'baru'; }).length, proses = S.laporan.filter(function (l) { return l.status === 'ditindaklanjuti'; }).length;
      out += '<div class="grid g3">' + stat(baru, 'Laporan baru', baru ? 'peringatan' : '') + stat(proses, 'Sedang ditindaklanjuti') + stat(S.laporan.filter(function (l) { return l.status === 'selesai'; }).length, 'Selesai', 'baik') + '</div>';
      out += '<div class="pesan p-info">Laporan perundungan hanya terlihat oleh Tim TPPK. Kepala sekolah, admin, dan guru lain tidak bisa membukanya di aplikasi.</div><a class="btn btn-u btn-blok" href="#/laporan">Buka laporan</a>';
    }
    return out;
  }

  /* ---------- data siswa & guru (impor/ekspor) ---------- */
  function layarData() {
    var tab = ui.tabData || 'siswa';
    var out = '<h1 class="judul">Data Sekolah</h1><p class="ket">Melengkapi Dapodik/EMIS — bukan menggantikan. Impor dari Excel (simpan sebagai CSV), ekspor kembali kapan saja.</p>';
    out += '<div class="baris-btn"><button class="btn btn-k ' + (tab === 'siswa' ? 'btn-u' : '') + '" data-act="tabData" data-tab="siswa">Siswa (' + S.siswa.length + ')</button><button class="btn btn-k ' + (tab === 'guru' ? 'btn-u' : '') + '" data-act="tabData" data-tab="guru">Guru & staf (' + S.guru.length + ')</button></div>';
    if (tab === 'siswa') {
      var filter = ui.filterKelas || 'semua', cari = (ui.cari || '').toLowerCase();
      var daftar = S.siswa.filter(function (s) { return (filter === 'semua' || s.kelas === filter) && (!cari || s.nama.toLowerCase().indexOf(cari) >= 0); });
      out += '<div class="kartu"><h3>Impor siswa dari Excel</h3><p class="kecil">Di Excel: <b>File → Simpan Sebagai → CSV</b>. Kolom wajib: <b>nama</b>, <b>kelas</b>. Kolom opsional: jk (L/P), nama_ortu, hp_ortu. NIK/KK tidak perlu.</p>' +
        '<div class="baris-btn"><label class="btn btn-u" for="fileImpor">Pilih file CSV</label><input id="fileImpor" type="file" accept=".csv,text/csv" hidden data-act="impor">' +
        '<button class="btn btn-g" data-act="unduhFormat">Unduh format contoh</button><button class="btn btn-g" data-act="eksporSiswa">Ekspor siswa (CSV/Excel)</button></div>' +
        (ui.hasilImpor ? '<div class="pesan ' + (ui.hasilImpor.ok ? 'p-ok' : 'p-warn') + '">' + ui.hasilImpor.pesan + '</div>' : '') + '</div>';
      out += '<div class="grid g2"><div><label class="f" for="fKelas">Kelas</label><select id="fKelas" data-act="filterKelas"><option value="semua">Semua kelas</option>' + S.kelas.map(function (k) { return '<option value="' + k.id + '"' + (filter === k.id ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select></div>' +
        '<div><label class="f" for="fCari">Cari nama</label><input id="fCari" type="search" value="' + esc(ui.cari || '') + '" data-act="cari" placeholder="Ketik nama siswa"></div></div>';
      out += '<div class="tabel-wrap" style="margin-top:12px"><table><thead><tr><th>Nama</th><th>Kelas</th><th>L/P</th><th>Orang tua</th><th>HP orang tua</th></tr></thead><tbody>' +
        (daftar.length ? daftar.map(function (s) { return '<tr><td>' + esc(s.nama) + '</td><td>' + esc(s.kelas) + '</td><td>' + esc(s.jk) + '</td><td>' + esc(s.namaOrtu) + '</td><td>' + (s.hpOrtu ? esc(s.hpOrtu) : '<span class="kecil">belum diisi</span>') + '</td></tr>'; }).join('') : '<tr><td colspan="5">Tidak ada siswa yang cocok.</td></tr>') +
        '</tbody></table></div><p class="kecil" style="margin-top:6px">Data contoh. Nomor HP sengaja dikosongkan agar tidak ada nomor sungguhan di demo.</p>';
    } else {
      out += '<div class="baris-btn"><button class="btn btn-g" data-act="eksporGuru">Ekspor guru (CSV/Excel)</button></div>';
      out += '<div class="tabel-wrap"><table><thead><tr><th>Nama</th><th>Tugas</th><th>Mapel</th></tr></thead><tbody>' + S.guru.map(function (g) { return '<tr><td>' + esc(g.nama) + '</td><td>' + esc(g.tugas) + '</td><td>' + esc(g.mapel) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      out += '<div class="pesan p-info">Versi lengkap: setiap guru mendapat akun sendiri (tidak ada akun operator yang dipakai bersama), dan akses otomatis dibatasi ke kelas yang diajar.</div>';
    }
    return out;
  }
  function imporCSV(teks) {
    var rows = bacaCSV(teks);
    if (rows.length < 2) return { ok: false, pesan: 'File kosong atau hanya berisi judul kolom.' };
    var head = rows[0].map(function (h) { return h.trim().toLowerCase().replace(/\s+/g, '_'); });
    var iN = head.indexOf('nama'), iK = head.indexOf('kelas'), iJ = head.indexOf('jk'), iO = head.indexOf('nama_ortu'), iH = head.indexOf('hp_ortu');
    if (iN < 0 || iK < 0) return { ok: false, pesan: 'Kolom <b>nama</b> dan <b>kelas</b> wajib ada di baris pertama. Ditemukan: ' + esc(rows[0].join(', ')) };
    var masuk = 0, lewat = [], kelasBaru = [];
    rows.slice(1).forEach(function (r, i) {
      var nama = (r[iN] || '').trim(), kelas = (r[iK] || '').trim().toUpperCase().replace(/^KELAS\s*/, '');
      if (!nama || !kelas) { lewat.push('baris ' + (i + 2) + ' (nama/kelas kosong)'); return; }
      if (S.siswa.some(function (s) { return s.nama.toLowerCase() === nama.toLowerCase() && s.kelas === kelas; })) { lewat.push('baris ' + (i + 2) + ' (' + esc(nama) + ' sudah ada)'); return; }
      if (!S.kelas.some(function (k) { return k.id === kelas; })) { S.kelas.push({ id: kelas, nama: 'Kelas ' + kelas, wali: '' }); kelasBaru.push(kelas); }
      var jk = iJ >= 0 ? (r[iJ] || '').trim().toUpperCase().charAt(0) : '';
      S.siswa.push({ id: uid('s'), nama: nama, panggilan: nama.split(' ')[0], kelas: kelas, jk: jk === 'L' || jk === 'P' ? jk : '-', namaOrtu: iO >= 0 ? (r[iO] || '').trim() : '', hpOrtu: iH >= 0 ? (r[iH] || '').trim() : '' });
      masuk++;
    });
    simpan();
    return { ok: masuk > 0, pesan: masuk + ' siswa berhasil diimpor.' + (kelasBaru.length ? ' Kelas baru dibuat: ' + esc(kelasBaru.join(', ')) + '.' : '') + (lewat.length ? ' Dilewati: ' + lewat.slice(0, 6).join('; ') + (lewat.length > 6 ? '; …' : '') + '.' : '') };
  }

  /* ---------- absensi ---------- */
  var NAMA_KODE = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa', T: 'Terlambat' };
  function layarAbsensi() {
    var kelasList = kelasDiizinkan();
    var kid = ui.absKelas && kelasList.some(function (k) { return k.id === ui.absKelas; }) ? ui.absKelas : kelasList[0].id;
    ui.absKelas = kid;
    var tgl = ui.absTgl || hariIni(); ui.absTgl = tgl;
    var mode = ui.absMode || (sesi.peran === 'guru' ? 'isi' : 'rekap');
    var out = '<h1 class="judul">Absensi</h1><p class="ket">Satu ketuk per siswa. Tetap bisa diisi saat sinyal hilang — tersimpan di HP.</p>';
    out += '<div class="baris-btn"><button class="btn btn-k ' + (mode === 'isi' ? 'btn-u' : '') + '" data-act="absMode" data-mode="isi">Isi absensi</button><button class="btn btn-k ' + (mode === 'rekap' ? 'btn-u' : '') + '" data-act="absMode" data-mode="rekap">Rekap</button>' + (sesi.peran !== 'kepsek' ? '<button class="btn btn-k ' + (mode === 'wa' ? 'btn-u' : '') + '" data-act="absMode" data-mode="wa">Pesan orang tua</button>' : '') + '</div>';
    out += '<div class="grid g2"><div><label class="f" for="absKelas">Kelas</label><select id="absKelas" data-act="absKelas">' + kelasList.map(function (k) { return '<option value="' + k.id + '"' + (k.id === kid ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select></div>' +
      (mode !== 'rekap' ? '<div><label class="f" for="absTgl">Tanggal</label><input id="absTgl" type="date" value="' + tgl + '" max="' + hariIni() + '" data-act="absTgl"></div>' : '<div></div>') + '</div>';
    var siswa = siswaKelas(kid);
    if (!siswa.length) return out + kosong('Belum ada siswa di kelas ini.');

    if (mode === 'isi') {
      if (sesi.peran === 'kepsek') return out + kosong('Kepala sekolah melihat rekap; pengisian dilakukan wali kelas.');
      var dw = dariKey(tgl).getDay();
      var ada = S.abs[tgl] && S.abs[tgl][kid];
      var isian = ui.absDraf && ui.absDraf.key === tgl + '|' + kid ? ui.absDraf.isi : (ada ? JSON.parse(JSON.stringify(ada)) : null);
      if (!isian) { isian = {}; siswa.forEach(function (s) { isian[s.id] = 'H'; }); }
      ui.absDraf = { key: tgl + '|' + kid, isi: isian };
      out += (dw === 0 || dw === 6) ? '<div class="pesan p-warn">' + tglIndo(tgl) + ' adalah akhir pekan. (Di demo tetap boleh dicoba.)</div>' : '';
      out += ada ? '<div class="pesan p-ok">Sudah tersimpan ' + esc((S.absMeta[tgl + '|' + kid] || {}).waktu || '') + '. Anda bisa mengubahnya.</div>' : '<div class="pesan p-info">Semua siswa awalnya "Hadir". Ketuk kode untuk yang tidak hadir, lalu simpan.</div>';
      out += '<div class="kartu">' + siswa.map(function (s) {
        return '<div class="siswa-abs"><div><div class="nm">' + esc(s.nama) + '</div><div class="kecil">' + NAMA_KODE[isian[s.id] || 'H'] + '</div></div><div class="kode" role="group" aria-label="Kehadiran ' + esc(s.nama) + '">' +
          ['H', 'S', 'I', 'A', 'T'].map(function (k) { return '<button class="' + k + '" data-act="setAbs" data-sid="' + s.id + '" data-kode="' + k + '" aria-pressed="' + ((isian[s.id] || 'H') === k) + '" title="' + NAMA_KODE[k] + '">' + k + '</button>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
      var hit = { H: 0, S: 0, I: 0, A: 0, T: 0 }; Object.keys(isian).forEach(function (i) { hit[isian[i]]++; });
      out += '<p class="kecil">H ' + hit.H + ' · S ' + hit.S + ' · I ' + hit.I + ' · A ' + hit.A + ' · T ' + hit.T + '</p>';
      out += '<div class="baris-btn"><button class="btn btn-g" data-act="semuaHadir">Semua hadir</button><button class="btn btn-u" data-act="simpanAbs" style="flex:1">Simpan absensi</button></div>';
      return out;
    }
    if (mode === 'rekap') {
      var tanggal = Object.keys(S.abs).filter(function (t) { return S.abs[t][kid]; }).sort();
      var dari = tanggal.length ? tanggal[0] : hariIni();
      out += '<p class="kecil">Rekap ' + tanggal.length + ' hari tercatat (' + (tanggal.length ? tglPendek(tanggal[0]) + ' – ' + tglPendek(tanggal[tanggal.length - 1]) : '-') + ').</p>';
      out += '<div class="tabel-wrap"><table><thead><tr><th>Nama</th><th>H</th><th>S</th><th>I</th><th>A</th><th>T</th><th>% hadir</th></tr></thead><tbody>' + siswa.map(function (s) {
        var r = rekapAbsSiswa(s.id, dari);
        return '<tr><td>' + esc(s.nama) + '</td><td class="n">' + r.H + '</td><td class="n">' + r.S + '</td><td class="n">' + r.I + '</td><td class="n"' + (r.A >= 2 ? ' style="color:var(--merah-t);font-weight:800"' : '') + '>' + r.A + '</td><td class="n">' + r.T + '</td><td class="n">' + (r.hari ? persen(r.H + r.T, r.hari) + '%' : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      out += '<div class="baris-btn"><button class="btn btn-g" data-act="eksporAbs" data-kelas="' + kid + '">Ekspor rekap (CSV/Excel)</button></div>';
      return out;
    }
    // mode wa
    var a = S.abs[tgl] && S.abs[tgl][kid];
    if (!a) return out + kosong('Absensi tanggal ini belum diisi.');
    var target = siswa.filter(function (s) { return a[s.id] === 'A'; });
    out += '<div class="pesan p-info">Draf pesan untuk orang tua siswa yang <b>tanpa keterangan</b>. Periksa dan ubah bila perlu, lalu tekan "Buka WhatsApp" — pesan dikirim manual dari HP Anda, bukan bot massal.</div>';
    if (!target.length) return out + kosong('Tidak ada siswa tanpa keterangan pada ' + tglIndo(tgl) + '.');
    out += target.map(function (s) {
      var kunci = tgl + '|' + s.id;
      var teks = (ui.waTeks && ui.waTeks[kunci]) || ('Assalamu\'alaikum, Bapak/Ibu ' + s.namaOrtu + '. Kami dari ' + S.sekolah.nama + ' ingin menginformasikan bahwa ananda ' + s.panggilan + ' tidak hadir tanpa keterangan pada ' + tglIndo(tgl) + '. Mohon kabari kami bila ananda sakit atau ada keperluan. Terima kasih. — Wali Kelas ' + s.kelas);
      var dibuka = S.waDibuka[kunci];
      return '<div class="kartu"><b>' + esc(s.nama) + '</b> <span class="label l-draf">Draf</span>' + (dibuka ? ' <span class="label l-ok">WhatsApp dibuka ' + esc(dibuka) + '</span>' : '') +
        '<label class="f" for="wa-' + s.id + '">Pesan (bisa diubah)</label><textarea id="wa-' + s.id + '" data-act="waTeks" data-kunci="' + kunci + '">' + esc(teks) + '</textarea>' +
        (s.hpOrtu ? '' : '<p class="kecil">Nomor orang tua belum diisi (data contoh) — WhatsApp akan meminta Anda memilih kontak.</p>') +
        '<div class="baris-btn"><a class="btn btn-hijau" target="_blank" rel="noopener" href="' + esc(linkWa(s.hpOrtu, teks)) + '" data-act="bukaWa" data-kunci="' + kunci + '">Buka WhatsApp</a><button class="btn btn-g" data-act="salinTeks" data-target="wa-' + s.id + '">Salin teks</button></div></div>';
    }).join('');
    return out;
  }

  /* ---------- nilai & deskripsi rapor ---------- */
  function layarNilai() {
    var kelasList = kelasDiizinkan();
    var kid = ui.nKelas && kelasList.some(function (k) { return k.id === ui.nKelas; }) ? ui.nKelas : kelasList[0].id; ui.nKelas = kid;
    var mapel = mapelKelas(kid);
    var m = ui.nMapel && mapel.indexOf(ui.nMapel) >= 0 ? ui.nMapel : mapel[0]; ui.nMapel = m;
    var tps = tpDari(kid, m), siswa = siswaKelas(kid);
    var bisaUbah = sesi.peran === 'guru';
    S.nilai[kid] = S.nilai[kid] || {}; S.nilai[kid][m] = S.nilai[kid][m] || {};
    var N = S.nilai[kid][m];
    var out = '<h1 class="judul">' + (bisaUbah ? 'Nilai & Draf Rapor' : 'Rekap Nilai & Rapor') + '</h1><p class="ket">Nilai per Tujuan Pembelajaran (TP). KKTP contoh: ' + KKTP + '. ' + (bisaUbah ? 'Draf deskripsi dibuat otomatis, Anda yang memeriksa dan menyetujui.' : 'Hanya guru yang bisa mengubah nilai.') + '</p>';
    out += '<div class="grid g2"><div><label class="f" for="nKelas">Kelas</label><select id="nKelas" data-act="nKelas">' + kelasList.map(function (k) { return '<option value="' + k.id + '"' + (k.id === kid ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="nMapel">Mata pelajaran</label><select id="nMapel" data-act="nMapel">' + mapel.map(function (x) { return '<option' + (x === m ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div></div>';
    out += '<div class="kartu" style="margin-top:12px"><b>Tujuan Pembelajaran</b><ol style="padding-left:22px;margin-top:4px">' + tps.map(function (t, i) { return '<li>TP' + (i + 1) + ': ' + esc(t) + '</li>'; }).join('') + '</ol></div>';
    // tabel nilai
    out += '<div class="tabel-wrap"><table><thead><tr><th>Nama</th>' + tps.map(function (_, i) { return '<th class="n">TP' + (i + 1) + '</th>'; }).join('') + '<th class="n">Akhir</th><th>Deskripsi</th></tr></thead><tbody>' + siswa.map(function (s) {
      var v = N[s.id] || [], ak = rata(v), d = S.desk[kid + '|' + m + '|' + s.id];
      return '<tr><td>' + esc(s.nama) + '</td>' + tps.map(function (_, i) {
        var x = v[i];
        return '<td class="n">' + (bisaUbah ? '<input type="number" min="0" max="100" inputmode="numeric" value="' + (typeof x === 'number' ? x : '') + '" data-act="setNilai" data-sid="' + s.id + '" data-i="' + i + '" aria-label="Nilai ' + esc(s.nama) + ' TP' + (i + 1) + '"' + (typeof x === 'number' && x < KKTP ? ' style="color:var(--merah-t);font-weight:800"' : '') + '>' : (typeof x === 'number' ? x : '—')) + '</td>';
      }).join('') + '<td class="n"><b>' + (ak === null ? '—' : Math.round(ak)) + '</b></td><td>' + (d ? (d.status === 'disetujui' ? '<span class="label l-ok">Disetujui</span>' : '<span class="label l-draf">Draf</span>') : '<span class="label l-abu">Belum</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    out += '<div class="baris-btn">' + (bisaUbah ? '<button class="btn btn-u" data-act="drafSemua">Buat draf deskripsi untuk yang belum ada</button>' : '') + '<button class="btn btn-g" data-act="eksporNilai">Ekspor nilai + deskripsi (untuk e-Rapor/RDM)</button></div>';
    out += '<p class="kecil">Ekspor berupa CSV yang bisa dibuka Excel; urutan kolom disesuaikan dengan format impor e-Rapor/RDM yang dipakai sekolah.</p>';

    // pemeriksa konsistensi
    var temuan = [];
    siswa.forEach(function (s) {
      var d = S.desk[kid + '|' + m + '|' + s.id]; if (!d) return;
      var mas = cekKonsisten(d.teks, N[s.id], tps);
      if (mas.length) temuan.push({ s: s, m: mas });
    });
    out += '<h2>Pemeriksa konsistensi nilai ↔ deskripsi</h2>' + (temuan.length ? '<div class="pesan p-warn"><b>' + temuan.length + ' deskripsi perlu dicek:</b><ul style="padding-left:20px;margin-top:6px">' + temuan.map(function (x) { return '<li><b>' + esc(x.s.nama) + ':</b> ' + x.m.map(esc).join(' ') + '</li>'; }).join('') + '</ul></div>' : '<div class="pesan p-ok">Tidak ada ketidaksesuaian yang terdeteksi pada deskripsi yang sudah dibuat.</div>');

    // daftar draf per siswa
    out += '<h2>Deskripsi per siswa</h2>';
    out += '<div class="pesan p-info"><span class="label l-ai">Draf otomatis – wajib diperiksa guru</span> Di demo ini draf dibuat oleh aturan sederhana dari nilai dan nama TP. Versi lengkap memakai <b>Gemini AI</b> (tanpa mengirim nama/NISN siswa), dan tetap tidak tersimpan sebagai final sebelum guru menyetujui.</div>';
    out += siswa.map(function (s) {
      var k = kid + '|' + m + '|' + s.id, d = S.desk[k], v = N[s.id] || [];
      var adaNilai = v.some(function (x) { return typeof x === 'number'; });
      var teks = d ? d.teks : '';
      var mas = d ? cekKonsisten(d.teks, v, tps) : [];
      var h = '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(s.nama) + '</b><span>' + (d ? (d.status === 'disetujui' ? '<span class="label l-ok">Disetujui ' + esc(guruById(d.oleh).nama) + ' · ' + esc(d.waktu) + '</span>' : '<span class="label l-draf">Draf · ' + (d.sumber === 'otomatis' ? 'otomatis' : 'ditulis manual') + '</span>') : '<span class="label l-abu">Belum ada deskripsi</span>') + '</span></div>';
      if (!adaNilai) return h + '<p class="kecil">Nilai belum diisi.</p></div>';
      if (bisaUbah) {
        h += '<div class="draf-box"><label class="f" for="d-' + s.id + '" style="margin-top:0">Deskripsi capaian ' + (d && d.sumber === 'otomatis' && d.status !== 'disetujui' ? '<span class="label l-ai">Draf otomatis – wajib diperiksa guru</span>' : '') + '</label>' +
          '<textarea id="d-' + s.id + '" data-act="ketikDesk" data-kunci="' + k + '" maxlength="400">' + esc(teks) + '</textarea>' +
          '<div class="hitung' + (teks.length > MAKS_DESK ? ' lebih' : '') + '" id="h-' + s.id + '">' + teks.length + '/' + MAKS_DESK + ' karakter</div></div>';
        if (mas.length) h += '<div class="pesan p-warn">' + mas.map(esc).join('<br>') + '</div>';
        h += '<div class="baris-btn"><button class="btn btn-k btn-g" data-act="drafSatu" data-sid="' + s.id + '">' + (d ? 'Buat ulang draf' : 'Buat draf') + '</button>' +
          '<button class="btn btn-k btn-hijau" data-act="setujuiDesk" data-sid="' + s.id + '"' + (teks ? '' : ' disabled') + '>' + (d && d.status === 'disetujui' ? 'Simpan perubahan' : 'Periksa & setujui') + '</button>' +
          '<a class="btn btn-k btn-g" href="#/rapor/' + s.id + '">Lihat rapor</a></div>';
      } else {
        h += '<p>' + (teks ? esc(teks) : '<span class="kecil">—</span>') + '</p>' + (mas.length ? '<div class="pesan p-warn">' + mas.map(esc).join('<br>') + '</div>' : '') + '<a class="btn btn-k btn-g" href="#/rapor/' + s.id + '">Lihat rapor</a>';
      }
      return h + '</div>';
    }).join('');
    return out;
  }

  function layarRapor(sid) {
    var s = siswaById(sid);
    if (!s) return kosong('Siswa tidak ditemukan.');
    if (sesi.peran === 'ortu' && sid !== ANAK_ORTU) return kosong('Orang tua hanya bisa melihat rapor anaknya sendiri.');
    if (sesi.peran === 'guru' && s.kelas !== KELAS_GURU) return kosong('Guru hanya bisa melihat rapor kelas yang diampu.');
    if (sesi.peran === 'bendahara' || sesi.peran === 'tppk') return kosong('Peran ini tidak memiliki akses ke nilai siswa.');
    var baris = mapelKelas(s.kelas).map(function (m, i) {
      var v = (S.nilai[s.kelas] && S.nilai[s.kelas][m] && S.nilai[s.kelas][m][s.id]) || [];
      var d = S.desk[s.kelas + '|' + m + '|' + s.id], ak = rata(v);
      var tampil = d && d.status === 'disetujui';
      return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(m) + '</td><td class="n">' + (ak === null ? '—' : Math.round(ak)) + '</td><td>' + (tampil ? esc(d.teks) : '<i class="kecil">Belum dirilis (deskripsi belum disetujui guru)</i>') + '</td></tr>';
    }).join('');
    var ra = rekapAbsSiswa(s.id);
    return '<div class="baris-btn no-print"><button class="btn btn-g btn-k" data-act="kembali">← Kembali</button><button class="btn btn-u btn-k" data-act="cetak">Cetak / Simpan PDF</button></div>' +
      '<div class="rapor"><div class="kop"><b>' + esc(S.sekolah.nama) + '</b><div class="kecil">Laporan Hasil Belajar · Semester ' + esc(S.sekolah.semester) + ' ' + esc(S.sekolah.tahunAjaran) + '</div></div>' +
      '<p><b>Nama:</b> ' + esc(s.nama) + ' &nbsp; <b>Kelas:</b> ' + esc(s.kelas) + '</p>' +
      '<div class="tabel-wrap" style="margin-top:10px"><table><thead><tr><th>No</th><th>Mata Pelajaran</th><th>Nilai Akhir</th><th>Capaian Kompetensi</th></tr></thead><tbody>' + baris + '</tbody></table></div>' +
      '<p style="margin-top:10px"><b>Ketidakhadiran:</b> Sakit ' + ra.S + ' hari · Izin ' + ra.I + ' hari · Tanpa keterangan ' + ra.A + ' hari</p>' +
      '<div class="ttd-area"><div>Wali Kelas<div class="garis-ttd"></div>' + esc(guruById((S.kelas.filter(function (k) { return k.id === s.kelas; })[0] || {}).wali).nama) + '</div></div>' +
      '<p class="cetak-catatan">CONTOH — dicetak dari demo Raya Sekolah dengan data fiktif. Rapor resmi tetap mengikuti e-Rapor/RDM.</p></div>' +
      '<p class="kecil no-print">Hanya deskripsi yang sudah disetujui guru yang tampil di rapor. Format resmi tetap mengikuti e-Rapor/RDM; ini pratinjau.</p>';
  }

  function layarAnak() {
    var s = siswaById(ANAK_ORTU);
    var ra = rekapAbsSiswa(s.id);
    var hariList = Object.keys(S.abs).filter(function (t) { return S.abs[t][s.kelas] && S.abs[t][s.kelas][s.id]; }).sort().reverse().slice(0, 10);
    var out = '<h1 class="judul">' + esc(s.nama) + '</h1><p class="ket">Kelas ' + esc(s.kelas) + ' · hanya data anak Anda sendiri yang terlihat.</p>';
    out += '<div class="grid g4">' + stat(ra.H, 'Hadir', 'baik') + stat(ra.S + ra.I, 'Sakit / izin') + stat(ra.A, 'Tanpa keterangan', ra.A ? 'peringatan' : '') + stat(ra.T, 'Terlambat') + '</div>';
    out += '<h2>Kehadiran terakhir</h2><div class="tabel-wrap"><table><tbody>' + hariList.map(function (t) { return '<tr><td>' + tglIndo(t) + '</td><td>' + NAMA_KODE[S.abs[t][s.kelas][s.id]] + '</td></tr>'; }).join('') + '</tbody></table></div>';
    out += '<h2>Nilai yang sudah dirilis</h2>';
    var ada = false;
    out += mapelKelas(s.kelas).map(function (m) {
      var d = S.desk[s.kelas + '|' + m + '|' + s.id];
      if (!d || d.status !== 'disetujui') return '';
      ada = true;
      var v = S.nilai[s.kelas][m][s.id], ak = rata(v);
      return '<div class="kartu"><b>' + esc(m) + '</b> — nilai akhir ' + Math.round(ak) + '<p>' + esc(d.teks) + '</p></div>';
    }).join('');
    if (!ada) out += kosong('Belum ada nilai yang dirilis wali kelas.');
    out += '<a class="btn btn-g" href="#/rapor/' + s.id + '">Lihat pratinjau rapor</a>';
    return out;
  }

  /* ---------- tagihan & kuitansi ---------- */
  var NAMA_STATUS = { lunas: '<span class="label l-ok">Lunas</span>', menunggu: '<span class="label l-draf">Menunggu konfirmasi</span>', belum: '<span class="label l-merah">Belum bayar</span>' };
  function layarTagihan() {
    var out = '<h1 class="judul">Tagihan</h1>';
    var tetap = '<div class="pesan p-ok"><b>Rapor dan ijazah tidak ditahan karena tunggakan.</b> Aplikasi ini tidak memiliki fitur mengunci rapor.</div>';
    var caraBayar = '<div class="kartu"><h3>Cara membayar</h3><p>Transfer langsung ke rekening resmi sekolah:</p><p><b>' + esc(S.sekolah.rekening) + '</b></p><p>atau QRIS sekolah: <span class="kecil">' + esc(S.sekolah.qris) + '</span></p><p class="kecil">Aplikasi tidak menerima, menyimpan, atau menyalurkan uang. Setelah transfer, tekan "Saya sudah bayar"; bendahara akan mengecek mutasi dan menerbitkan kuitansi.</p></div>';
    if (sesi.peran === 'ortu') {
      var s = siswaById(ANAK_ORTU);
      var list = S.tagihan.filter(function (t) { return t.siswaId === ANAK_ORTU; });
      out += '<p class="ket">Tagihan ' + esc(s.nama) + ' · Kelas ' + esc(s.kelas) + '</p>' + tetap;
      out += list.map(function (t) {
        return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(t.jenis) + ' ' + esc(t.bulan) + '</b>' + NAMA_STATUS[t.status] + '</div><div style="font-size:22px;font-weight:800;margin:4px 0">' + rp(t.jumlah) + '</div>' +
          (t.status === 'belum' ? '<button class="btn btn-u btn-k" data-act="lapor-bayar" data-id="' + t.id + '">Saya sudah bayar</button>' : '') +
          (t.status === 'menunggu' ? '<p class="kecil">Dilaporkan ' + tglPendek(t.tglLapor) + '. Menunggu bendahara mengecek mutasi.</p>' : '') +
          (t.status === 'lunas' ? '<a class="btn btn-g btn-k" href="#/kuitansi/' + t.id + '">Lihat kuitansi ' + esc(t.noKw) + '</a>' : '') + '</div>';
      }).join('');
      return out + caraBayar;
    }
    // bendahara
    var f = ui.tagFilter || 'menunggu', b = ui.tagBulan || bulanIni();
    var bulanList = []; S.tagihan.forEach(function (t) { if (bulanList.indexOf(t.bulan) < 0) bulanList.push(t.bulan); });
    var list2 = S.tagihan.filter(function (t) { return t.bulan === b && (f === 'semua' || t.status === f); });
    var r = ringkasTagihan(b);
    out += '<p class="ket">Pencatatan tagihan & konfirmasi pembayaran. Tandai lunas hanya setelah dana terlihat di mutasi rekening sekolah.</p>' + tetap;
    out += '<div class="grid g3">' + stat(r.nLunas + '/' + r.n, 'Lunas', 'baik') + stat(r.nMenunggu, 'Menunggu konfirmasi', r.nMenunggu ? 'peringatan' : '') + stat(r.nBelum, 'Belum bayar') + '</div>';
    out += '<div class="grid g2" style="margin-top:10px"><div><label class="f" for="tagBulan">Bulan</label><select id="tagBulan" data-act="tagBulan">' + bulanList.map(function (x) { return '<option' + (x === b ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '<div><label class="f" for="tagFilter">Status</label><select id="tagFilter" data-act="tagFilter">' + [['menunggu', 'Menunggu konfirmasi'], ['belum', 'Belum bayar'], ['lunas', 'Lunas'], ['semua', 'Semua']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === f ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div>';
    out += '<div class="tabel-wrap" style="margin-top:12px"><table><thead><tr><th>Siswa</th><th>Kelas</th><th>Jumlah</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + (list2.length ? list2.map(function (t) {
      var s = siswaById(t.siswaId) || { nama: '?', kelas: '?' };
      return '<tr><td>' + esc(s.nama) + '</td><td>' + esc(s.kelas) + '</td><td>' + rp(t.jumlah) + '</td><td>' + NAMA_STATUS[t.status] + '</td><td>' +
        (t.status !== 'lunas' ? '<button class="btn btn-k btn-hijau" data-act="tandaiLunas" data-id="' + t.id + '">Tandai lunas</button>' : '<a class="btn btn-k btn-g" href="#/kuitansi/' + t.id + '">Kuitansi</a>') + '</td></tr>';
    }).join('') : '<tr><td colspan="5">Tidak ada tagihan dengan filter ini.</td></tr>') + '</tbody></table></div>';
    out += '<div class="baris-btn"><button class="btn btn-g" data-act="buatTagihan">Buat tagihan SPP bulan depan (contoh)</button><button class="btn btn-g" data-act="eksporTagihan">Ekspor (CSV/Excel)</button></div>';
    out += '<p class="kecil">Tidak ada tombol "kunci rapor" atau sanksi otomatis. Pengingat ke orang tua dikirim manual dan sopan.</p>';
    return out;
  }
  function terbilang(n) {
    var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    n = Math.floor(n);
    if (n < 12) return s[n];
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh ' + terbilang(n % 10);
    if (n < 200) return 'seratus ' + terbilang(n - 100);
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus ' + terbilang(n % 100);
    if (n < 2000) return 'seribu ' + terbilang(n - 1000);
    if (n < 1000000) return terbilang(Math.floor(n / 1000)) + ' ribu ' + terbilang(n % 1000);
    return terbilang(Math.floor(n / 1000000)) + ' juta ' + terbilang(n % 1000000);
  }
  function layarKuitansi(id) {
    var t = S.tagihan.filter(function (x) { return x.id === id; })[0];
    if (!t || t.status !== 'lunas') return kosong('Kuitansi tidak ditemukan atau tagihan belum lunas.');
    if (sesi.peran === 'ortu' && t.siswaId !== ANAK_ORTU) return kosong('Orang tua hanya bisa melihat kuitansi anaknya sendiri.');
    if (sesi.peran !== 'ortu' && sesi.peran !== 'bendahara') return kosong('Peran ini tidak memiliki akses ke kuitansi.');
    var s = siswaById(t.siswaId);
    return '<div class="baris-btn no-print"><button class="btn btn-g btn-k" data-act="kembali">← Kembali</button><button class="btn btn-u btn-k" data-act="cetak">Cetak / Simpan PDF</button></div>' +
      '<div class="kuitansi"><div class="kop"><b>' + esc(S.sekolah.nama) + '</b><div class="kecil">KUITANSI PEMBAYARAN</div></div>' +
      '<table><tbody><tr><td>No. kuitansi</td><td><b>' + esc(t.noKw) + '</b></td></tr><tr><td>Telah terima dari</td><td>Orang tua/wali ' + esc(s.nama) + ' (Kelas ' + esc(s.kelas) + ')</td></tr>' +
      '<tr><td>Untuk pembayaran</td><td>' + esc(t.jenis) + ' ' + esc(t.bulan) + '</td></tr><tr><td>Jumlah</td><td><b>' + rp(t.jumlah) + '</b></td></tr><tr><td>Terbilang</td><td><i>' + esc((terbilang(t.jumlah).replace(/\s+/g, ' ').trim() + ' rupiah').replace(/^./, function (c) { return c.toUpperCase(); })) + '</i></td></tr>' +
      '<tr><td>Dikonfirmasi</td><td>' + tglIndo(t.tglLunas) + ' (via transfer ke rekening sekolah)</td></tr></tbody></table>' +
      '<div class="ttd-area"><div>Bendahara<div class="garis-ttd"></div>' + esc(S.sekolah.bendahara) + '</div></div>' +
      '<p class="cetak-catatan">CONTOH — kuitansi dari demo Raya Sekolah dengan data fiktif.</p></div>';
  }

  /* ---------- papan transparansi ---------- */
  function layarTransparansi() {
    var bisaUbah = sesi.peran === 'bendahara';
    var out = '<h1 class="judul">Papan Transparansi Dana</h1><p class="ket">Ringkasan penggunaan dana per kegiatan, terbuka untuk orang tua. Tanpa nama penyumbang dan tanpa data pribadi.</p>';
    out += S.transparansi.map(function (k) {
      var pakai = k.keluar.reduce(function (a, b) { return a + b.jumlah; }, 0), sisa = k.terkumpul - pakai;
      return '<div class="kartu"><h3>' + esc(k.kegiatan) + '</h3><p class="kecil">Sumber: ' + esc(k.sumber) + '</p>' +
        '<div class="grid g3" style="margin:8px 0">' + stat(rp(k.terkumpul), 'Terkumpul' + (k.target ? ' (target ' + rp(k.target) + ')' : '')) + stat(rp(pakai), 'Terpakai') + stat(rp(sisa), 'Sisa', sisa < 0 ? 'peringatan' : 'baik') + '</div>' +
        '<div class="bar"><span style="width:' + Math.min(100, persen(pakai, k.terkumpul)) + '%"></span></div>' +
        '<div class="tabel-wrap" style="margin-top:8px"><table><thead><tr><th>Tanggal</th><th>Uraian</th><th>Jumlah</th></tr></thead><tbody>' + k.keluar.map(function (x) { return '<tr><td>' + tglPendek(x.tgl) + '</td><td>' + esc(x.uraian) + '</td><td>' + rp(x.jumlah) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        (bisaUbah ? '<details style="margin-top:10px"><summary>Tambah pengeluaran</summary><label class="f" for="u-' + k.id + '">Uraian</label><input type="text" id="u-' + k.id + '" placeholder="contoh: Cat tembok 2 kaleng"><label class="f" for="j-' + k.id + '">Jumlah (Rp)</label><input type="number" id="j-' + k.id + '" min="0" inputmode="numeric"><div class="baris-btn"><button class="btn btn-u btn-k" data-act="tambahKeluar" data-id="' + k.id + '">Simpan pengeluaran</button></div><p class="kecil">Simpan nota/bukti fisik. Versi lengkap: lampiran foto nota.</p></details>' : '') + '</div>';
    }).join('');
    return out;
  }

  /* ---------- pengumuman ---------- */
  function layarPengumuman() {
    var out = '<h1 class="judul">Pengumuman</h1>';
    if (sesi.peran === 'ortu') {
      var list = pengumumanUntuk(ANAK_ORTU).slice().reverse();
      out += '<p class="ket">Pengumuman resmi sekolah — tidak tenggelam di grup WA.</p>';
      if (!list.length) return out + kosong('Belum ada pengumuman.');
      return out + list.map(function (p) {
        var sudah = p.dibaca[ANAK_ORTU];
        return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(p.judul) + '</b>' + (sudah ? '<span class="label l-ok">Sudah dibaca</span>' : '<span class="label l-merah">Baru</span>') + '</div><p class="kecil">' + tglPendek(p.disetujui.split(' ')[0]) + ' · untuk ' + (p.target === 'semua' ? 'semua orang tua' : 'Kelas ' + esc(p.target)) + '</p><p>' + esc(p.isi) + '</p>' +
          (sudah ? '' : '<button class="btn btn-u btn-k" data-act="tandaiBaca" data-id="' + p.id + '">Tandai sudah dibaca</button>') + '</div>';
      }).join('');
    }
    if (sesi.peran === 'guru' || sesi.peran === 'admin') {
      out += '<details class="kartu" open><summary>Tulis pengumuman baru</summary>' +
        '<label class="f" for="pJudul">Judul</label><input type="text" id="pJudul" maxlength="80" placeholder="contoh: Libur awal Ramadan">' +
        '<label class="f" for="pIsi">Isi</label><textarea id="pIsi" maxlength="600" placeholder="Tulis singkat dan jelas"></textarea>' +
        '<label class="f" for="pTarget">Untuk</label><select id="pTarget"><option value="semua">Semua orang tua</option>' + kelasDiizinkan().map(function (k) { return '<option value="' + k.id + '">Orang tua ' + esc(k.nama) + '</option>'; }).join('') + '</select>' +
        '<div class="baris-btn"><button class="btn btn-u" data-act="kirimPengumuman">Ajukan ke kepala sekolah</button></div><p class="kecil">Pengumuman baru tampil ke orang tua setelah disetujui kepala sekolah.</p></details>';
    }
    out += S.pengumuman.slice().reverse().map(function (p) {
      var n = Object.keys(p.dibaca).length, tot = jumlahPenerima(p);
      var st = p.status === 'terbit' ? '<span class="label l-ok">Terbit</span>' : (p.status === 'menunggu' ? '<span class="label l-draf">Menunggu persetujuan</span>' : '<span class="label l-merah">Dikembalikan</span>');
      return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(p.judul) + '</b>' + st + '</div><p class="kecil">Oleh ' + esc(guruById(p.penulis).nama) + ' · ' + esc(p.dibuat) + ' · untuk ' + (p.target === 'semua' ? 'semua' : 'Kelas ' + esc(p.target)) + '</p><p>' + esc(p.isi) + '</p>' +
        (p.status === 'terbit' ? '<div class="bar hijau"><span style="width:' + persen(n, tot) + '%"></span></div><p class="kecil">Sudah dibaca ' + n + ' dari ' + tot + ' orang tua</p>' : '') +
        (sesi.peran === 'kepsek' && p.status === 'menunggu' ? '<div class="baris-btn"><button class="btn btn-hijau btn-k" data-act="setujuiPengumuman" data-id="' + p.id + '">Setujui & terbitkan</button><button class="btn btn-merah btn-k" data-act="tolakPengumuman" data-id="' + p.id + '">Kembalikan ke penulis</button></div>' : '') + '</div>';
    }).join('');
    return out;
  }

  /* ---------- laporan perundungan ---------- */
  function layarLapor() {
    var out = '<h1 class="judul">Lapor Perundungan / Kekerasan</h1><p class="ket">Laporan langsung masuk ke Tim TPPK sekolah dan <b>hanya bisa dibaca TPPK</b>. Anda boleh melapor tanpa nama.</p>';
    if (ui.kodeBaru) out += '<div class="pesan p-ok">Laporan terkirim. Simpan kode ini untuk mengecek status: <b style="font-size:20px">' + esc(ui.kodeBaru) + '</b></div>';
    out += '<div class="kartu"><label class="f" for="lKat">Jenis kejadian</label><select id="lKat"><option>Ejekan / kata-kata kasar</option><option>Kekerasan fisik</option><option>Dikucilkan / diancam</option><option>Perundungan lewat HP / media sosial</option><option>Lainnya</option></select>' +
      '<label class="f" for="lIsi">Ceritakan singkat (kapan, di mana, apa yang terjadi)</label><textarea id="lIsi" maxlength="1000"></textarea>' +
      '<label style="display:flex;gap:10px;align-items:center;margin:12px 0;font-weight:700"><input type="checkbox" id="lAnonim" checked style="width:22px;height:22px"> Kirim tanpa nama</label>' +
      '<div class="baris-btn"><button class="btn btn-u btn-blok" data-act="kirimLaporan">Kirim laporan ke TPPK</button></div>' +
      '<p class="kecil">Dalam keadaan darurat atau bahaya, segera hubungi pihak sekolah atau layanan darurat setempat.</p></div>';
    out += '<h2>Cek status laporan</h2><div class="kartu"><label class="f" for="lKode">Kode laporan</label><input type="text" id="lKode" placeholder="contoh: LP-H7K2" value="' + esc(ui.cekKode || '') + '"><div class="baris-btn"><button class="btn btn-g" data-act="cekLaporan">Cek status</button></div>';
    if (ui.cekKode) {
      var l = S.laporan.filter(function (x) { return x.kode.toUpperCase() === ui.cekKode.toUpperCase(); })[0];
      out += l ? '<div class="pesan p-info">Status: <b>' + ({ baru: 'Diterima, belum ditinjau', ditindaklanjuti: 'Sedang ditindaklanjuti', selesai: 'Selesai' })[l.status] + '</b>' + (l.catatan.length ? '<br>Catatan terakhir TPPK: ' + esc(l.catatan[l.catatan.length - 1].teks) : '') + '</div>' : '<div class="pesan p-warn">Kode tidak ditemukan.</div>';
    }
    out += '</div>';
    return out;
  }
  function layarLaporan() {
    var out = '<h1 class="judul">Laporan Perundungan</h1><p class="ket">Hanya Tim TPPK yang dapat melihat halaman ini. Jaga kerahasiaan pelapor.</p>';
    if (!S.laporan.length) return out + kosong('Belum ada laporan.');
    return out + S.laporan.slice().reverse().map(function (l) {
      return '<div class="kartu"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(l.kode) + ' · ' + esc(l.kategori) + '</b><span class="label ' + (l.status === 'baru' ? 'l-merah' : l.status === 'selesai' ? 'l-ok' : 'l-draf') + '">' + esc(l.status) + '</span></div>' +
        '<p class="kecil">' + esc(l.waktu) + ' · ' + (l.anonim ? 'Anonim' : esc(l.pelapor)) + '</p><p>' + esc(l.isi) + '</p>' +
        (l.catatan.length ? '<div class="kecil" style="margin-top:6px"><b>Catatan tindak lanjut:</b><br>' + l.catatan.map(function (c) { return esc(c.waktu) + ' — ' + esc(c.teks); }).join('<br>') + '</div>' : '') +
        '<label class="f" for="c-' + l.id + '">Tambah catatan</label><textarea id="c-' + l.id + '" style="min-height:60px"></textarea>' +
        '<div class="baris-btn"><button class="btn btn-k btn-g" data-act="catatLaporan" data-id="' + l.id + '">Simpan catatan</button>' +
        (l.status !== 'ditindaklanjuti' ? '<button class="btn btn-k btn-g" data-act="statusLaporan" data-id="' + l.id + '" data-st="ditindaklanjuti">Tandai ditindaklanjuti</button>' : '') +
        (l.status !== 'selesai' ? '<button class="btn btn-k btn-hijau" data-act="statusLaporan" data-id="' + l.id + '" data-st="selesai">Tandai selesai</button>' : '') + '</div></div>';
    }).join('');
  }

  /* ---------- asisten tanya-jawab (aturan) ---------- */
  function faq() {
    var sk = S.sekolah;
    return [
      { k: ['jam', 'masuk', 'pulang', 'jadwal sekolah'], a: 'Jam belajar (contoh): masuk pukul ' + sk.jamMasuk + ', pulang pukul ' + sk.jamPulang + ', Senin–Jumat.' },
      { k: ['spp', 'bayar', 'transfer', 'rekening', 'qris', 'tagihan'], a: 'Pembayaran langsung ke rekening/QRIS resmi sekolah (lihat menu Tagihan). Setelah transfer, tekan "Saya sudah bayar"; bendahara mengecek mutasi lalu menerbitkan kuitansi. Aplikasi tidak memegang uang.' },
      { k: ['rapor', 'ditahan', 'ijazah', 'tunggak'], a: 'Rapor dan ijazah tidak ditahan karena tunggakan. Bila ada kesulitan biaya, silakan bicara langsung dengan sekolah.' },
      { k: ['izin', 'sakit', 'tidak masuk', 'absen'], a: 'Bila anak sakit atau izin, kabari wali kelas sebelum jam masuk. Di versi lengkap, izin bisa diajukan dari aplikasi.' },
      { k: ['nilai', 'deskripsi', 'hasil belajar'], a: 'Nilai dan deskripsi tampil di menu Anak setelah wali kelas memeriksa dan merilisnya.' },
      { k: ['seragam', 'baju'], a: 'Jadwal seragam (contoh): Senin–Selasa seragam nasional, Rabu–Kamis seragam madrasah, Jumat pramuka/olahraga. Sekolah mengganti dengan aturan sebenarnya.' },
      { k: ['daftar', 'pendaftaran', 'ppdb', 'spmb', 'murid baru'], a: 'Info pendaftaran murid baru ada di website sekolah, termasuk rincian biaya tertulis. Silakan hubungi TU: ' + sk.kontakTU + '.' },
      { k: ['ujian', 'penilaian', 'pas', 'pat', 'sumatif'], a: 'Jadwal penilaian diumumkan di menu Pengumuman setelah disetujui kepala sekolah.' },
      { k: ['wali kelas', 'guru', 'hubungi', 'kontak'], a: 'Wali kelas bisa dihubungi lewat nomor resmi sekolah atau saat jam layanan orang tua. Kontak TU: ' + sk.kontakTU + '.' },
      { k: ['dana', 'sumbangan', 'transparansi', 'pungutan'], a: 'Penggunaan dana per kegiatan bisa dilihat di menu Dana (papan transparansi), tanpa nama penyumbang.' }
    ];
  }
  var SENSITIF = /bully|rundung|dipukul|kekerasan|diancam|pelecehan|bunuh|darurat|luka|diejek/;
  function jawab(tanya) {
    var q = tanya.toLowerCase();
    if (SENSITIF.test(q)) return 'Terima kasih sudah bercerita. Hal ini sebaiknya ditangani langsung oleh manusia: silakan gunakan menu **Lapor** (bisa tanpa nama, hanya dibaca Tim TPPK) atau hubungi wali kelas/sekolah. Bila darurat, segera hubungi sekolah atau layanan darurat setempat.';
    var skor = faq().map(function (f) { var n = 0; f.k.forEach(function (k) { if (q.indexOf(k) >= 0) n += k.length; }); return { f: f, n: n }; }).sort(function (a, b) { return b.n - a.n; });
    if (skor[0].n > 0) return skor[0].f.a;
    return 'Maaf, saya belum menemukan jawabannya di informasi sekolah. Pertanyaan ini sebaiknya ditanyakan ke wali kelas atau TU (' + S.sekolah.kontakTU + ').';
  }
  function layarAsisten() {
    ui.chat = ui.chat || [{ dari: 'bot', t: 'Halo! Saya asisten informasi ' + S.sekolah.nama + '. Tanyakan soal jam sekolah, SPP, rapor, izin, seragam, atau pendaftaran.' }];
    var out = '<h1 class="judul">Asisten Tanya-Jawab</h1><div class="pesan p-info"><span class="label l-ai">Demo</span> Di demo, jawaban dicocokkan dengan daftar tanya-jawab sekolah (berbasis aturan). Versi lengkap memakai <b>Gemini AI</b> yang hanya menjawab dari dokumen resmi sekolah; pertanyaan sensitif selalu dialihkan ke manusia.</div>';
    out += '<div class="kartu"><div class="chat" id="chat">' + ui.chat.map(function (c) { return '<div class="bub ' + (c.dari === 'saya' ? 'saya' : 'bot') + '">' + esc(c.t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</div>'; }).join('') + '</div>' +
      '<div class="saran">' + ['Jam masuk sekolah?', 'Cara bayar SPP?', 'Apakah rapor ditahan?', 'Anak sakit, bagaimana izin?'].map(function (s) { return '<button data-act="saran" data-t="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:8px"><input type="text" id="tanya" placeholder="Ketik pertanyaan…" aria-label="Pertanyaan" style="flex:1"><button class="btn btn-u" data-act="tanya">Kirim</button></div></div>';
    return out;
  }

  /* ---------- pengaturan ---------- */
  function layarPengaturan() {
    return '<h1 class="judul">Pengaturan</h1>' +
      '<div class="kartu"><h3>Identitas sekolah (contoh)</h3><label class="f" for="sNama">Nama sekolah</label><input type="text" id="sNama" value="' + esc(S.sekolah.nama) + '"><label class="f" for="sRek">Info rekening resmi sekolah</label><input type="text" id="sRek" value="' + esc(S.sekolah.rekening) + '"><label class="f" for="sTU">Kontak TU</label><input type="text" id="sTU" value="' + esc(S.sekolah.kontakTU) + '"><div class="baris-btn"><button class="btn btn-u" data-act="simpanSekolah">Simpan</button></div></div>' +
      '<div class="kartu"><h3>Data contoh</h3><p>Kembalikan semua data demo ke kondisi awal. Perubahan yang Anda buat akan hilang.</p><div class="baris-btn"><button class="btn btn-merah" data-act="reset">Reset data contoh</button></div></div>' +
      '<div class="kartu"><h3>Tentang demo ini</h3><p class="kecil">Demo statis: tidak ada server, tidak ada akun, data hanya di browser perangkat ini. Versi lengkap: akun per orang, data terenkripsi di server, akses sesuai peran, persetujuan orang tua untuk data anak (UU PDP No. 27/2022), dan tidak memegang uang sekolah.</p></div>';
  }

  /* ---------- aksi ---------- */
  function nilaiInput(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function kodeLaporan() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'LP-'; for (var i = 0; i < 4; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }

  var AKSI = {
    masuk: function (el) { sesi.peran = el.getAttribute('data-peran'); simpanSesi(); ui = {}; location.hash = '#/beranda'; render(); window.scrollTo(0, 0); },
    keluar: function () { sesi.peran = null; simpanSesi(); ui = {}; location.hash = ''; render(); window.scrollTo(0, 0); },
    reset: function () {
      if (!confirm('Kembalikan semua data contoh ke kondisi awal?')) return;
      S = buatDataContoh(); simpan(); ui = {}; toast('Data contoh dikembalikan ke awal.'); render();
    },
    tabData: function (el) { ui.tabData = el.getAttribute('data-tab'); render(); },
    unduhFormat: function () { unduh('format-impor-siswa.csv', keCSV([['nama', 'kelas', 'jk', 'nama_ortu', 'hp_ortu'], ['Contoh Nama Siswa', '4A', 'L', 'Contoh Nama Orang Tua', ''], ['Contoh Siswi Baru', '1A', 'P', 'Contoh Wali', '']])); },
    eksporSiswa: function () { unduh('data-siswa-' + hariIni() + '.csv', keCSV([['nama', 'kelas', 'jk', 'nama_ortu', 'hp_ortu']].concat(S.siswa.map(function (s) { return [s.nama, s.kelas, s.jk, s.namaOrtu, s.hpOrtu]; })))); toast('File CSV diunduh — bisa dibuka di Excel.'); },
    eksporGuru: function () { unduh('data-guru-' + hariIni() + '.csv', keCSV([['nama', 'tugas', 'mapel']].concat(S.guru.map(function (g) { return [g.nama, g.tugas, g.mapel]; })))); toast('File CSV diunduh.'); },
    absMode: function (el) { ui.absMode = el.getAttribute('data-mode'); render(); },
    setAbs: function (el) { ui.absDraf.isi[el.getAttribute('data-sid')] = el.getAttribute('data-kode'); render(); },
    semuaHadir: function () { Object.keys(ui.absDraf.isi).forEach(function (k) { ui.absDraf.isi[k] = 'H'; }); render(); },
    simpanAbs: function () {
      var p = ui.absDraf.key.split('|');
      S.abs[p[0]] = S.abs[p[0]] || {}; S.abs[p[0]][p[1]] = JSON.parse(JSON.stringify(ui.absDraf.isi));
      S.absMeta[ui.absDraf.key] = { oleh: GURU_LOGIN, waktu: waktuSekarang() };
      simpan();
      var alpa = Object.keys(ui.absDraf.isi).filter(function (k) { return ui.absDraf.isi[k] === 'A'; }).length;
      toast('Absensi tersimpan di perangkat' + (navigator.onLine ? '.' : ' (offline).'));
      if (alpa) { ui.absMode = 'wa'; }
      render();
    },
    eksporAbs: function (el) {
      var kid = el.getAttribute('data-kelas'), tgl = Object.keys(S.abs).filter(function (t) { return S.abs[t][kid]; }).sort();
      var rows = [['nama'].concat(tgl).concat(['H', 'S', 'I', 'A', 'T'])];
      siswaKelas(kid).forEach(function (s) { var r = rekapAbsSiswa(s.id); rows.push([s.nama].concat(tgl.map(function (t) { return S.abs[t][kid][s.id] || ''; })).concat([r.H, r.S, r.I, r.A, r.T])); });
      unduh('rekap-absensi-' + kid + '-' + hariIni() + '.csv', keCSV(rows)); toast('Rekap absensi diunduh.');
    },
    bukaWa: function (el) { S.waDibuka[el.getAttribute('data-kunci')] = waktuSekarang().split(' ')[1]; simpan(); setTimeout(render, 300); return true; },
    salinTeks: function (el) {
      var t = document.getElementById(el.getAttribute('data-target'));
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t.value).then(function () { toast('Teks disalin.'); });
      else { t.select(); try { document.execCommand('copy'); toast('Teks disalin.'); } catch (e) { toast('Salin manual: tekan lama pada teks.'); } }
    },
    drafSatu: function (el) {
      var sid = el.getAttribute('data-sid'), k = ui.nKelas + '|' + ui.nMapel + '|' + sid;
      var teks = drafDeskripsi(S.nilai[ui.nKelas][ui.nMapel][sid], tpDari(ui.nKelas, ui.nMapel));
      S.desk[k] = { teks: teks, status: 'draf', oleh: GURU_LOGIN, waktu: waktuSekarang(), sumber: 'otomatis' }; simpan(); render();
    },
    drafSemua: function () {
      var n = 0;
      siswaKelas(ui.nKelas).forEach(function (s) {
        var k = ui.nKelas + '|' + ui.nMapel + '|' + s.id, v = S.nilai[ui.nKelas][ui.nMapel][s.id];
        if (S.desk[k] || !v || !v.some(function (x) { return typeof x === 'number'; })) return;
        S.desk[k] = { teks: drafDeskripsi(v, tpDari(ui.nKelas, ui.nMapel)), status: 'draf', oleh: GURU_LOGIN, waktu: waktuSekarang(), sumber: 'otomatis' }; n++;
      });
      simpan(); toast(n ? n + ' draf dibuat. Periksa satu per satu sebelum menyetujui.' : 'Semua siswa sudah punya deskripsi.'); render();
    },
    setujuiDesk: function (el) {
      var sid = el.getAttribute('data-sid'), k = ui.nKelas + '|' + ui.nMapel + '|' + sid;
      var teks = nilaiInput('d-' + sid).trim();
      if (!teks) { toast('Deskripsi masih kosong.'); return; }
      if (teks.length > MAKS_DESK) { toast('Lebih dari ' + MAKS_DESK + ' karakter. Persingkat dulu.'); return; }
      var mas = cekKonsisten(teks, S.nilai[ui.nKelas][ui.nMapel][sid], tpDari(ui.nKelas, ui.nMapel));
      if (mas.length && !confirm('Pemeriksa menemukan:\n- ' + mas.join('\n- ') + '\n\nTetap setujui?')) return;
      var lama = S.desk[k];
      S.desk[k] = { teks: teks, status: 'disetujui', oleh: GURU_LOGIN, waktu: waktuSekarang(), sumber: lama && lama.teks === teks ? lama.sumber : 'manual' };
      simpan(); toast('Deskripsi disetujui dan dirilis ke rapor.'); render();
    },
    eksporNilai: function () {
      var tps = tpDari(ui.nKelas, ui.nMapel);
      var rows = [['nama', 'kelas', 'mapel'].concat(tps.map(function (_, i) { return 'TP' + (i + 1); })).concat(['nilai_akhir', 'deskripsi', 'status_deskripsi'])];
      siswaKelas(ui.nKelas).forEach(function (s) {
        var v = (S.nilai[ui.nKelas][ui.nMapel] || {})[s.id] || [], d = S.desk[ui.nKelas + '|' + ui.nMapel + '|' + s.id], ak = rata(v);
        rows.push([s.nama, s.kelas, ui.nMapel].concat(tps.map(function (_, i) { return typeof v[i] === 'number' ? v[i] : ''; })).concat([ak === null ? '' : Math.round(ak), d ? d.teks : '', d ? d.status : 'belum']));
      });
      unduh('nilai-' + ui.nKelas + '-' + ui.nMapel.replace(/\s+/g, '-') + '-' + hariIni() + '.csv', keCSV(rows)); toast('Nilai + deskripsi diunduh (CSV).');
    },
    kembali: function () { history.back(); },
    cetak: function () { window.print(); },
    'lapor-bayar': function (el) {
      var t = S.tagihan.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
      if (!confirm('Konfirmasi: Anda sudah mentransfer ' + rp(t.jumlah) + ' ke rekening/QRIS resmi sekolah?')) return;
      t.status = 'menunggu'; t.tglLapor = hariIni(); simpan(); toast('Terima kasih. Bendahara akan mengecek mutasi rekening.'); render();
    },
    tandaiLunas: function (el) {
      var t = S.tagihan.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
      if (!confirm('Tandai lunas? Pastikan dana ' + rp(t.jumlah) + ' sudah terlihat di mutasi rekening sekolah.')) return;
      var d = new Date(), n = S.tagihan.filter(function (x) { return x.noKw; }).length + 1;
      t.status = 'lunas'; t.tglLunas = hariIni(); if (!t.tglLapor) t.tglLapor = hariIni();
      t.noKw = 'KW-' + d.getFullYear() + pad(d.getMonth() + 1) + '-' + pad(n);
      simpan(); toast('Lunas. Kuitansi ' + t.noKw + ' terbit.'); render();
    },
    buatTagihan: function () {
      var d = new Date(), nx = new Date(d.getFullYear(), d.getMonth() + 1, 1), b = BULAN[nx.getMonth()] + ' ' + nx.getFullYear();
      if (S.tagihan.some(function (t) { return t.bulan === b; })) { toast('Tagihan ' + b + ' sudah dibuat.'); return; }
      S.siswa.forEach(function (s) { S.tagihan.push({ id: uid('t'), siswaId: s.id, jenis: 'SPP', bulan: b, jumlah: 150000, status: 'belum', tglLapor: '', tglLunas: '', noKw: '' }); });
      ui.tagBulan = b; ui.tagFilter = 'semua'; simpan(); toast(S.siswa.length + ' tagihan ' + b + ' dibuat.'); render();
    },
    eksporTagihan: function () {
      unduh('tagihan-' + hariIni() + '.csv', keCSV([['nama', 'kelas', 'jenis', 'bulan', 'jumlah', 'status', 'no_kuitansi', 'tgl_lunas']].concat(S.tagihan.map(function (t) { var s = siswaById(t.siswaId) || {}; return [s.nama, s.kelas, t.jenis, t.bulan, t.jumlah, t.status, t.noKw, t.tglLunas]; }))));
      toast('Data tagihan diunduh.');
    },
    tambahKeluar: function (el) {
      var id = el.getAttribute('data-id'), k = S.transparansi.filter(function (x) { return x.id === id; })[0];
      var u = nilaiInput('u-' + id).trim(), j = Number(nilaiInput('j-' + id));
      if (!u || !(j > 0)) { toast('Isi uraian dan jumlah dengan benar.'); return; }
      k.keluar.push({ tgl: hariIni(), uraian: u, jumlah: j }); simpan(); toast('Pengeluaran dicatat di papan transparansi.'); render();
    },
    tandaiBaca: function (el) { var p = S.pengumuman.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; p.dibaca[ANAK_ORTU] = 1; simpan(); render(); },
    kirimPengumuman: function () {
      var j = nilaiInput('pJudul').trim(), i = nilaiInput('pIsi').trim();
      if (!j || !i) { toast('Isi judul dan isi pengumuman.'); return; }
      S.pengumuman.push({ id: uid('p'), judul: j, isi: i, penulis: sesi.peran === 'guru' ? GURU_LOGIN : 'g1', target: nilaiInput('pTarget'), status: 'menunggu', dibuat: waktuSekarang(), disetujui: '', dibaca: {} });
      simpan(); toast('Diajukan. Tampil ke orang tua setelah disetujui kepala sekolah.'); render();
    },
    setujuiPengumuman: function (el) { var p = S.pengumuman.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; p.status = 'terbit'; p.disetujui = waktuSekarang(); simpan(); toast('Pengumuman terbit.'); render(); },
    tolakPengumuman: function (el) { var p = S.pengumuman.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; p.status = 'ditolak'; simpan(); toast('Dikembalikan ke penulis.'); render(); },
    kirimLaporan: function () {
      var isi = nilaiInput('lIsi').trim();
      if (isi.length < 10) { toast('Ceritakan sedikit lebih lengkap (minimal 10 huruf).'); return; }
      var kode = kodeLaporan(), anon = document.getElementById('lAnonim').checked;
      S.laporan.push({ id: uid('l'), kode: kode, kategori: nilaiInput('lKat'), isi: isi, anonim: anon, pelapor: anon ? '' : (sesi.peran === 'ortu' ? 'Orang tua ' + siswaById(ANAK_ORTU).nama : PERAN[sesi.peran].siapa), waktu: waktuSekarang(), status: 'baru', catatan: [] });
      simpan(); ui.kodeBaru = kode; render(); window.scrollTo(0, 0);
    },
    cekLaporan: function () { ui.cekKode = nilaiInput('lKode').trim(); render(); },
    catatLaporan: function (el) {
      var id = el.getAttribute('data-id'), t = nilaiInput('c-' + id).trim(); if (!t) { toast('Catatan kosong.'); return; }
      var l = S.laporan.filter(function (x) { return x.id === id; })[0]; l.catatan.push({ waktu: waktuSekarang(), teks: t }); if (l.status === 'baru') l.status = 'ditindaklanjuti';
      simpan(); toast('Catatan disimpan.'); render();
    },
    statusLaporan: function (el) { var l = S.laporan.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; l.status = el.getAttribute('data-st'); simpan(); render(); },
    saran: function (el) { tanyaAsisten(el.getAttribute('data-t')); },
    tanya: function () { var t = nilaiInput('tanya').trim(); if (t) tanyaAsisten(t); },
    simpanSekolah: function () {
      var n = nilaiInput('sNama').trim(); if (n) S.sekolah.nama = n;
      S.sekolah.rekening = nilaiInput('sRek').trim() || S.sekolah.rekening; S.sekolah.kontakTU = nilaiInput('sTU').trim() || S.sekolah.kontakTU;
      simpan(); toast('Identitas sekolah disimpan.'); render();
    }
  };
  function tanyaAsisten(t) { ui.chat.push({ dari: 'saya', t: t }); ui.chat.push({ dari: 'bot', t: jawab(t) }); render(); var i = document.getElementById('tanya'); if (i) i.focus(); }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return;
    var a = AKSI[el.getAttribute('data-act')];
    if (!a) return;
    var biarkan = a(el);            // kembalikan true agar tautan (mis. wa.me) tetap terbuka
    if (!biarkan && el.tagName === 'A') e.preventDefault();
  });
  document.addEventListener('change', function (e) {
    var el = e.target, act = el.getAttribute && el.getAttribute('data-act');
    if (!act) return;
    if (act === 'impor') {
      var f = el.files && el.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { ui.hasilImpor = imporCSV(String(r.result)); render(); };
      r.onerror = function () { ui.hasilImpor = { ok: false, pesan: 'File tidak bisa dibaca.' }; render(); };
      r.readAsText(f, 'utf-8'); return;
    }
    var peta = { filterKelas: 'filterKelas', absKelas: 'absKelas', absTgl: 'absTgl', nKelas: 'nKelas', nMapel: 'nMapel', tagFilter: 'tagFilter', tagBulan: 'tagBulan' };
    if (peta[act]) { ui[peta[act]] = el.value; if (act === 'absKelas' || act === 'absTgl') ui.absDraf = null; render(); return; }
    if (act === 'setNilai') {
      var sid = el.getAttribute('data-sid'), i = +el.getAttribute('data-i'), v = el.value === '' ? null : Math.max(0, Math.min(100, Math.round(Number(el.value))));
      var N = S.nilai[ui.nKelas][ui.nMapel]; N[sid] = N[sid] || tpDari(ui.nKelas, ui.nMapel).map(function () { return null; });
      N[sid][i] = (v === null || isNaN(v)) ? null : v;
      simpan(); render();
    }
  });
  document.addEventListener('input', function (e) {
    var el = e.target, act = el.getAttribute && el.getAttribute('data-act');
    if (act === 'cari') { ui.cari = el.value; var pos = el.selectionStart; render(); var n = document.getElementById('fCari'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* abaikan */ } } }
    else if (act === 'waTeks') { ui.waTeks = ui.waTeks || {}; ui.waTeks[el.getAttribute('data-kunci')] = el.value; var a = el.closest('.kartu').querySelector('a[data-act=bukaWa]'); var s = siswaById(el.getAttribute('data-kunci').split('|')[1]); if (a && s) a.href = linkWa(s.hpOrtu, el.value); }
    else if (act === 'ketikDesk') { var sid = el.id.slice(2), h = document.getElementById('h-' + sid); if (h) { h.textContent = el.value.length + '/' + MAKS_DESK + ' karakter'; h.className = 'hitung' + (el.value.length > MAKS_DESK ? ' lebih' : ''); } }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'tanya') { e.preventDefault(); AKSI.tanya(); } });
  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  window.addEventListener('online', render); window.addEventListener('offline', render);

  /* ---------- mulai ---------- */
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || S.versi !== 1) { S = buatDataContoh(); simpan(); }
  try { sesi = JSON.parse(localStorage.getItem(KEY_SESI) || 'null') || { peran: null }; } catch (e) { sesi = { peran: null }; }
  render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* demo tetap jalan tanpa offline */ });
  }

  /* untuk pengujian otomatis */
  window.__rayaDemo = { drafDeskripsi: drafDeskripsi, cekKonsisten: cekKonsisten, bacaCSV: bacaCSV, terbilang: terbilang, state: function () { return S; } };
})();
