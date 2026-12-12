/* PanelKu – DEMO. Semua data di file ini adalah DATA CONTOH. Tidak ada API, pembayaran, atau transaksi sungguhan. */
const CATS = [
  {id:'otp', name:'Nomor Virtual OTP', short:'OTP', ic:'i1', desc:'Nomor virtual untuk aktivasi email & aplikasi'},
  {id:'pulsa', name:'Pulsa & Paket Data', short:'PD', ic:'i2', desc:'Semua operator, proses otomatis'},
  {id:'game', name:'Voucher Game', short:'VG', ic:'i3', desc:'Diamond, UC, voucher game populer'},
  {id:'ewallet', name:'Top-up E-Wallet', short:'EW', ic:'i4', desc:'Isi saldo dompet digital'},
  {id:'premium', name:'Aplikasi Premium', short:'AP', ic:'i5', desc:'Lisensi resmi dari distributor'}
];
const PRODUCTS = [
  {id:'OTP-GML',cat:'otp',name:'OTP Aktivasi Email (Server ID)',modal:2800,member:3500,reseller:3150,target:'Pilih layanan di langkah berikut',stok:'Tersedia'},
  {id:'OTP-WA',cat:'otp',name:'OTP Aktivasi Aplikasi Chat',modal:3900,member:4900,reseller:4400,target:'Nomor dikirim setelah bayar',stok:'Tersedia'},
  {id:'OTP-TG',cat:'otp',name:'OTP Aktivasi Telegram',modal:4600,member:5800,reseller:5200,target:'Nomor dikirim setelah bayar',stok:'Tersedia'},
  {id:'OTP-MP',cat:'otp',name:'OTP Aktivasi Marketplace',modal:2400,member:3000,reseller:2700,target:'Nomor dikirim setelah bayar',stok:'Terbatas'},
  {id:'PLS-T10',cat:'pulsa',name:'Pulsa Telkomsel 10.000',modal:10150,member:10900,reseller:10450,target:'Nomor HP',stok:'Tersedia'},
  {id:'PLS-I25',cat:'pulsa',name:'Pulsa Indosat 25.000',modal:24800,member:25900,reseller:25300,target:'Nomor HP',stok:'Tersedia'},
  {id:'PLS-X50',cat:'pulsa',name:'Pulsa XL 50.000',modal:49300,member:50800,reseller:49950,target:'Nomor HP',stok:'Tersedia'},
  {id:'DAT-T15',cat:'pulsa',name:'Data Telkomsel 15GB / 30 hari',modal:58500,member:62000,reseller:60200,target:'Nomor HP',stok:'Tersedia'},
  {id:'DAT-T3',cat:'pulsa',name:'Data Tri 10GB / 30 hari',modal:31000,member:34000,reseller:32500,target:'Nomor HP',stok:'Tersedia'},
  {id:'GM-ML86',cat:'game',name:'Mobile Legends 86 Diamond',modal:19800,member:22000,reseller:20800,target:'User ID + Zone ID',stok:'Tersedia'},
  {id:'GM-FF140',cat:'game',name:'Free Fire 140 Diamond',modal:18200,member:20500,reseller:19300,target:'Player ID',stok:'Tersedia'},
  {id:'GM-PB60',cat:'game',name:'PUBG Mobile 60 UC',modal:14300,member:16000,reseller:15100,target:'Player ID',stok:'Tersedia'},
  {id:'GM-GI60',cat:'game',name:'Genshin Impact 60 Genesis',modal:14900,member:16900,reseller:15800,target:'UID + Server',stok:'Tersedia'},
  {id:'GM-STM',cat:'game',name:'Voucher Steam Wallet 60.000',modal:59500,member:63500,reseller:61500,target:'Email penerima kode',stok:'Tersedia'},
  {id:'EW-DN50',cat:'ewallet',name:'Top-up DANA 50.000',modal:50300,member:51500,reseller:50900,target:'Nomor DANA',stok:'Tersedia'},
  {id:'EW-OV100',cat:'ewallet',name:'Top-up OVO 100.000',modal:100600,member:102000,reseller:101200,target:'Nomor OVO',stok:'Tersedia'},
  {id:'EW-GP50',cat:'ewallet',name:'Top-up GoPay 50.000',modal:50400,member:51600,reseller:51000,target:'Nomor GoPay',stok:'Tersedia'},
  {id:'EW-SP25',cat:'ewallet',name:'Top-up ShopeePay 25.000',modal:25300,member:26200,reseller:25700,target:'Nomor ShopeePay',stok:'Tersedia'},
  {id:'AP-CNV',cat:'premium',name:'Lisensi Desain Pro 1 Bulan (resmi)',modal:38000,member:45000,reseller:41500,target:'Email akun',stok:'Tersedia'},
  {id:'AP-MSC',cat:'premium',name:'Langganan Musik Premium 1 Bulan (resmi)',modal:47000,member:54900,reseller:51000,target:'Email akun',stok:'Tersedia'},
  {id:'AP-OFC',cat:'premium',name:'Lisensi Office 365 Personal 1 Tahun (resmi)',modal:610000,member:689000,reseller:649000,target:'Email akun',stok:'Terbatas'},
  {id:'AP-VPN',cat:'premium',name:'VPN Premium 1 Bulan (resmi)',modal:42000,member:49000,reseller:45500,target:'Email akun',stok:'Tersedia'}
];
const PAYMENTS = [
  {id:'qris',name:'QRIS',info:'Semua e-wallet & m-banking',fee:0.007,feeFlat:0},
  {id:'va-bca',name:'VA BCA',info:'Virtual Account',fee:0,feeFlat:4000},
  {id:'va-bri',name:'VA BRI',info:'Virtual Account',fee:0,feeFlat:3500},
  {id:'va-mandiri',name:'VA Mandiri',info:'Virtual Account',fee:0,feeFlat:3500},
  {id:'dana',name:'DANA',info:'E-wallet',fee:0.015,feeFlat:0},
  {id:'saldo',name:'Saldo Akun',info:'Tanpa biaya',fee:0,feeFlat:0}
];
const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
const $ = (s,el=document) => el.querySelector(s);
const $$ = (s,el=document) => [...el.querySelectorAll(s)];
const catName = id => (CATS.find(c=>c.id===id)||{}).name||id;
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
function invId(){return 'INV' + (Date.now()%100000000).toString().padStart(8,'0')}

/* Simpan state demo hanya di sessionStorage browser pengunjung (hilang saat tab ditutup). */
const S = {
  get(k,d){try{const v=sessionStorage.getItem('pk_'+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{sessionStorage.setItem('pk_'+k,JSON.stringify(v))}catch(e){}}
};
const SEED_TX = [
  {inv:'INV20481102',time:'13 Des 2026 09:12',prod:'Mobile Legends 86 Diamond',target:'1234567 (2011)',total:20800,status:'Sukses'},
  {inv:'INV20481088',time:'13 Des 2026 08:47',prod:'Pulsa Telkomsel 10.000',target:'0812xxxx0001',total:10450,status:'Sukses'},
  {inv:'INV20481051',time:'12 Des 2026 22:30',prod:'Top-up DANA 50.000',target:'0857xxxx0002',total:50900,status:'Sukses'},
  {inv:'INV20481019',time:'12 Des 2026 21:05',prod:'OTP Aktivasi Email (Server ID)',target:'Layanan email',total:3150,status:'Refund'},
  {inv:'INV20480990',time:'12 Des 2026 19:44',prod:'Data Telkomsel 15GB / 30 hari',target:'0813xxxx0003',total:60200,status:'Pending'}
];
function txList(){return S.get('tx',SEED_TX)}
function saldo(){return S.get('saldo',250000)}
function statusBadge(s){const m={Sukses:'b-ok',Pending:'b-wait',Proses:'b-blue',Gagal:'b-err',Refund:'b-err',Dibayar:'b-ok','Menunggu Bayar':'b-wait'};return `<span class="badge ${m[s]||'b-blue'}">${s}</span>`}

function layout(active){
  const nav = [['index.html','Beranda'],['katalog.html','Katalog'],['order.html','Order'],['dashboard.html','Dashboard'],['docs.html','Dokumentasi API'],['admin.html','Admin']];
  const h = document.createElement('div');
  h.innerHTML = `<div class="demo-bar">DEMO – data contoh. Tidak ada transaksi atau pembayaran sungguhan. Nama &amp; logo "PanelKu" bisa diganti.</div>
  <header class="nav"><div class="wrap">
    <a class="logo" href="index.html"><div class="mark">PK</div><div>PanelKu<small>nama &amp; logo bisa diganti</small></div></a>
    <nav class="menu" id="menu">${nav.map(([u,t])=>`<a href="${u}" class="${active===u?'active':''}">${t}</a>`).join('')}</nav>
    <button class="burger" aria-label="Menu" onclick="document.getElementById('menu').classList.toggle('open')">Menu</button>
  </div></header>`;
  document.body.prepend(h);
  const f = document.createElement('footer');
  f.innerHTML = `<div class="wrap">PanelKu (nama contoh) · Demo website panel reseller &amp; payment gateway · Semua harga, saldo, dan transaksi adalah data contoh.<br><span class="note">Versi asli memakai API provider pilihan pemilik dan akun payment gateway atas nama pemilik usaha.</span></div>`;
  document.body.appendChild(f);
}
