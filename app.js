/* Canvas364 - inti.js: state, zoom, riwayat, alat, persegi, simpan pola */
const $=id=>document.getElementById(id), NS="http://www.w3.org/2000/svg";
const SKALA=7, ASAL={x:60,y:40};
let titik=[], garis=[], titikDalam=[], garisDalam=[], kupnadTitik={}, kampuhGaris={}, lapisanGaris={}; let seretGaris=null, garisDalamDipilih=-1;
let alat="pilih", garisDipilih=-1, titikDipilih=-1, jenisTitik="garis";
let modeBar=null, acuanBar=null;
let garisDitandai=new Set(), tekanLama=null, seretLengkungDalam=null;
let seret=null, seretLengkung=null, awalDrag=null, seretLayer=null, seretPutar=null, seretPan=null;
const jariAktif=new Map(); let cubitAwal=null, sisaCubit=false;
let layers=[];
let layerAktif=-1;
let zoom=1, pusatView={x:210,y:230};
const overlay=document.createElementNS(NS,"svg");
overlay.setAttribute("viewBox","0 0 420 460");
overlay.style.cssText="position:absolute;left:0;top:0;width:100%;background:none;border:none;z-index:7;pointer-events:none";
document.querySelector(".bungkus").appendChild(overlay);
function terapkanZoom(){
  const w=420/zoom,h=460/zoom;
  const vb=`${pusatView.x-w/2} ${pusatView.y-h/2} ${w} ${h}`;
  $("canvas").setAttribute("viewBox",vb);
  overlay.setAttribute("viewBox",vb);
  $("labelZoom").textContent=Math.round(zoom*100)+"%";}
function aturZoom(faktor){
  zoom=Math.min(5,Math.max(0.5,zoom*faktor));terapkanZoom();}
function resetZoom(){zoom=1;pusatView={x:210,y:230};terapkanZoom();}
let editLayer=-1;
let riwayat=[],riwayatMaju=[];
function snapshot(){return JSON.stringify({titik,garis,titikDalam,garisDalam,kupnadTitik,kampuhGaris,lapisanGaris,layers,layerAktif,editLayer,judul:$("judulPola").value});}
function simpanRiwayat(){riwayat.push(snapshot());if(riwayat.length>60)riwayat.shift();riwayatMaju=[];}
function pulihkan(r){
  titik=r.titik;garis=r.garis;titikDalam=r.titikDalam;garisDalam=r.garisDalam||[];kupnadTitik=r.kupnadTitik;kampuhGaris=r.kampuhGaris||{};lapisanGaris=r.lapisanGaris||{};
  layers=r.layers;layerAktif=r.layerAktif??-1;editLayer=r.editLayer??-1;$("judulPola").value=r.judul;
  garisDipilih=titikDipilih=-1;garisDitandai.clear();tutupBar();tampilLayer();gambar();}
function undo(){
  if(!riwayat.length){keterangan("Tidak ada langkah untuk mundur.");return;}
  riwayatMaju.push(snapshot());pulihkan(JSON.parse(riwayat.pop()));
  keterangan("↩ Mundur satu langkah. ↪ buat maju lagi.");}
function redo(){
  if(!riwayatMaju.length){keterangan("Tidak ada langkah untuk maju.");return;}
  riwayat.push(snapshot());pulihkan(JSON.parse(riwayatMaju.pop()));
  keterangan("↪ Maju satu langkah.");}
function undoLama(){
  if(!riwayat.length){keterangan("Tidak ada langkah untuk di-undo.");return;}
  const r=JSON.parse(riwayat.pop());
  titik=r.titik;garis=r.garis;titikDalam=r.titikDalam;garisDalam=r.garisDalam||[];kupnadTitik=r.kupnadTitik;kampuhGaris=r.kampuhGaris||{};lapisanGaris=r.lapisanGaris||{};
  layers=r.layers;layerAktif=r.layerAktif??-1;editLayer=r.editLayer??-1;$("judulPola").value=r.judul;
  garisDipilih=titikDipilih=-1;tutupBar();tampilLayer();gambar();
  keterangan("↩ Balik satu langkah. Ubah yang salah dari sini.");}
const WARNA=["#f4c9a8","#a8d8c9","#a8c4e8","#e8a8c4","#d8e8a8","#c4a8e8"];

function buat(tag,at,induk){const e=document.createElementNS(NS,tag);
  for(const k in at)e.setAttribute(k,at[k]); if(induk)induk.appendChild(e); return e;}
const px=p=>({x:ASAL.x+p.x*SKALA,y:ASAL.y+p.y*SKALA});
const cm=p=>({x:(p.x-ASAL.x)/SKALA,y:(p.y-ASAL.y)/SKALA});
const jarak=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
function panjangGarisDalam(g){const pts=g.pts||[g.a,g.b];let t=0;
  for(let i=1;i<pts.length;i++)t+=jarak(pts[i-1],pts[i]);return t;}
const f1=n=>n.toFixed(1).replace(".",",");
function keterangan(t){$("keterangan").textContent=t;}
function label(svg,x,y,t){const e=buat("text",{x,y,"font-size":14,"font-weight":"bold",fill:"#b83a2e","text-anchor":"middle"},svg);e.textContent=t;}

/* persegi */
function bukaBarPersegi(){tutupBar();$('barPersegi').hidden=false;}
function buatPersegi(){$('barPersegi').hidden=true;simpanRiwayat();editLayer=-1;layerAktif=-1;const L=+$("lebar").value,P=+$("panjang").value;
  const x0=(210-ASAL.x)/SKALA-L/2, y0=(230-ASAL.y)/SKALA-P/2;
  titik=[{x:x0,y:y0},{x:x0+L,y:y0},{x:x0+L,y:y0+P},{x:x0,y:y0+P}];
  resetZoom();
  garis=titik.map(()=>({})); titikDalam=[]; garisDalam=[]; kupnadTitik={};kampuhGaris={};lapisanGaris={};
  garisDipilih=titikDipilih=-1; tutupBar(); gambar();
  keterangan(`Persegi ${f1(L)} x ${f1(P)} cm. Klik garis untuk keterangan di tengahnya.`);}
function kosongkan(){simpanRiwayat();editLayer=-1;layerAktif=-1;titik=[];garis=[];titikDalam=[];garisDalam=[];kupnadTitik={};kampuhGaris={};lapisanGaris={};
  garisDipilih=titikDipilih=-1; tutupBar(); gambar(); keterangan("Canvas kosong.");}

const petunjuk={
 pilih:"Tanpa bar ukuran. Seret titik, dekatkan titik dalam ke titik lain untuk menyatukannya, drag ✥ memindah layer, drag ↻ memutarnya.",
 titik:"Klik di garis untuk titik di garis, klik di dalam persegi untuk titik bebas. Bar ukurannya mengikuti garisnya.",
 kupnad:"Siapkan titiknya dulu, klik tab ini, lalu klik titik itu. Atur ← → ↑ ↓, arah yang tidak dipakai kosongkan.",
 lengkung:"Tekan di garis lalu langsung drag tanpa lepas jari.",
 kampuh:"Klik garis pola, lalu atur jarak kampuhnya di bar. Garis lurus itu garis pola, garis putus-putus itu kampuhnya. Tiap garis bisa beda jarak.",
 lapisan:"Klik garis pola, lalu atur jarak lapisannya di bar. Kebalikan kampuh: garis putus-putus biru ini masuk ke dalam pola. Tiap garis bisa beda jarak.",
 garis:"Tekan lalu drag untuk membuat garis. Ujungnya nempel ke titik terdekat. Kalau penggaris tampil, arah garis ngikut sisi lurus penggaris."};
function pilihAlat(a){alat=a; tutupBarKampuh(); jariAktif.clear();cubitAwal=null; if(a=="pilih")tutupBar();
  document.querySelectorAll(".alat").forEach(b=>b.classList.toggle("on",b.dataset.alat==a));
  $("petunjuk").textContent=petunjuk[a]; gambar();}

/* layer */
function namaOtomatis(){let n=1;
  while(layers.some(L=>L.nama=="Pola "+n))n++;return "Pola "+n;}
function simpanPola(){
  if(!$("judulPola").value.trim())$("judulPola").value=namaOtomatis();if(titik.length)simpanRiwayat();if(!titik.length){keterangan("Belum ada pola.");return;}
  const bentuk=JSON.parse(JSON.stringify({titik,garis,titikDalam,garisDalam,kupnadTitik,kampuhGaris,lapisanGaris}));
  if(editLayer>=0){
    layers[editLayer].bentuk[0]=bentuk;
    layers[editLayer].nama=$("judulPola").value.trim()||layers[editLayer].nama;
    layerAktif=editLayer;editLayer=-1;
    keterangan("Perubahan layer disimpan. Sekarang layer ini bisa dipindah dan diputar.");
  }else{
    const n=layers.length+1;
    layers.push({nama:$("judulPola").value.trim()||"Pola "+n,
      warna:WARNA[(n-1)%WARNA.length],kunci:false,sembunyi:false,kampuh:1,
      geser:{x:0,y:0},sudut:0,bentuk:[bentuk]});
    layerAktif=layers.length-1;
    keterangan("Layer tersimpan dan terpilih. Drag pegangan tengah untuk memindah, pegangan merah untuk memutar.");
  }
  titik=[];garis=[];titikDalam=[];garisDalam=[];kupnadTitik={};kampuhGaris={};lapisanGaris={};garisDipilih=titikDipilih=-1;tutupBar();
  $("judulPola").value="";tampilLayer();gambar();}

/* Canvas364 - layer.js: panel layer, flip, gabung, muat layer */
function bukaLayer(){$("latarLayer").hidden=false;$("panelLayer").hidden=false;tampilLayer();}
function tutupLayer(){$("latarLayer").hidden=true;$("panelLayer").hidden=true;}
function toggleTandai(btn){const on=btn.dataset.tandai=="1";
  btn.dataset.tandai=on?"":"1";btn.textContent=on?"☐":"☑";btn.classList.toggle("on",!on);}
function layerDitandai(){return [...document.querySelectorAll(".tandaiLayer[data-tandai='1']")].map(b=>+b.dataset.i);}
function hapusTerpilih(){const dipilih=layerDitandai();
  if(!dipilih.length){keterangan("Tandai dulu layer yang mau dihapus.");return;}
  simpanRiwayat();const nama=dipilih.map(i=>layers[i].nama).join(", ");
  layers=layers.filter((_,i)=>!dipilih.includes(i));layerAktif=-1;
  tampilLayer();gambar();keterangan(dipilih.length+" layer dihapus: "+nama+". Undo untuk membatalkan.");}
function tampilLayer(){
  layers.forEach((L,idx)=>{if(idx!==editLayer&&L.bentuk&&L.bentuk.length>1){
    const bekukan=L.bentuk.map(b=>bekukanBentuk(b,L));
    const hasil=gabungSemuaBentuk(bekukan);
    if(hasil.length<bekukan.length){L.bentuk=hasil;L.geser={x:0,y:0};L.sudut=0;}}});
  layers.forEach((L,idx)=>{if(idx!==editLayer&&L.bentuk&&L.bentuk.length===1)
    L.bentuk=[sederhanakanBentuk(L.bentuk[0])];});
  $("daftarLayer").innerHTML=layers.map((L,i)=>`
  <div class="card kartuLayer" data-i="${i}" onclick="pilihLayer(${i},event)" style="margin:6px 0;cursor:pointer;${i==layerAktif?'border:2px solid #b83a2e':''}">
  <div class="pegangLayer" title="Seret buat pindah urutan" onpointerdown="seretLayerMulai(event,${i})">⠿</div>
  <div style="flex:1;min-width:0"><div style="display:flex;gap:6px;align-items:flex-end">
  <label style="flex:1;min-width:0">Nama layer <input value="${L.nama}" onchange="ubahLayer(${i},'nama',this.value)"></label>
  <button class="ikonLayer" style="flex:0 0 52px;height:52px;padding:0;background:#fff" title="Flip Horizontal (kiri-kanan terbalik)" onclick="flipLayer(${i},'h')"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" style="width:24px;height:24px;vertical-align:middle;background:none;border:none;border-radius:0"><path d="M12 3v18" stroke-dasharray="2.5 2.5"/><path d="M9.5 6.5 4 12l5.5 5.5z"/><path d="M14.5 6.5 20 12l-5.5 5.5z"/></svg></button>
  <button class="ikonLayer" style="flex:0 0 52px;height:52px;padding:0;background:#fff" title="Flip Vertikal (atas-bawah terbalik)" onclick="flipLayer(${i},'v')"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" style="width:24px;height:24px;vertical-align:middle;background:none;border:none;border-radius:0"><path d="M3 12h18" stroke-dasharray="2.5 2.5"/><path d="M6.5 9.5 12 4l5.5 5.5z"/><path d="M6.5 14.5 12 20l5.5-5.5z"/></svg></button>
  </div><div class="row" style="flex-wrap:nowrap">
  <button class="ikonLayer tandaiLayer" data-i="${i}" title="Tandai" onclick="toggleTandai(this)">☐</button>
  <button class="ikonLayer ${L.kunci?'on':''}" title="${L.kunci?'Buka kunci':'Kunci posisi'}" onclick="ubahLayer(${i},'kunci',${!L.kunci})">${L.kunci?'🔒':'🔓'}</button>
  <button class="ikonLayer" title="Edit bentuk" onclick="muatLayer(${i});tutupLayer()">✏️</button>
  <button class="ikonLayer ${L.sembunyi?'on':''}" title="${L.sembunyi?'Tampilkan':'Sembunyikan'}" onclick="ubahLayer(${i},'sembunyi',${!L.sembunyi})">${L.sembunyi?'🙈':'👁'}</button>
  <button class="ikonLayer" title="Hapus layer" onclick="hapusLayer(${i})"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:24px;height:24px;vertical-align:middle;background:none;border:none;border-radius:0"><g transform="rotate(-12 12 6)"><rect x="3" y="4.5" width="18" height="3" rx="1.5"/><path d="M9 4.5V3a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 3v1.5"/></g><path d="M5 9h14l-1 11a2 2 0 0 1-2 1.8H8A2 2 0 0 1 6 20L5 9z"/><path d="M9.5 12.5v5M12 12.5v5M14.5 12.5v5" stroke-width="2.2"/></svg></button></div>
  ${i==layerAktif?'<p class="kecil"><b>Layer terpilih</b> — bisa dipindah dan diputar di canvas.</p>':''}
  </div></div>`).join("")
  ||'<p class="kecil">Belum ada layer. Simpan pola dulu.</p>';}
function seretLayerMulai(e,i){e.preventDefault();e.stopPropagation();
  const kartu=e.target.closest(".kartuLayer"),y0=e.clientY,h=kartu.offsetHeight+6;
  kartu.style.position="relative";kartu.style.zIndex=2;kartu.style.opacity=.85;
  const gerak=ev=>{kartu.style.transform=`translateY(${ev.clientY-y0}px)`;};
  const lepas=ev=>{removeEventListener("pointermove",gerak);removeEventListener("pointerup",lepas);
    const langkah=Math.round((ev.clientY-y0)/h);
    const tujuan=Math.max(0,Math.min(layers.length-1,i+langkah));
    if(tujuan!=i){simpanRiwayat();const [L]=layers.splice(i,1);layers.splice(tujuan,0,L);
      if(layerAktif==i)layerAktif=tujuan;
      keterangan(`Layer "${L.nama}" pindah ke urutan ${tujuan+1}.`);}
    tampilLayer();gambar();};
  addEventListener("pointermove",gerak);addEventListener("pointerup",lepas);}
function ubahLayer(i,k,v){simpanRiwayat();layers[i][k]=v;tampilLayer();gambar();}
function pusatLayer(L){const s=L.bentuk.flatMap(b=>b.titik);
  return{x:s.reduce((a,p)=>a+p.x,0)/s.length,y:s.reduce((a,p)=>a+p.y,0)/s.length};}
function putarGeser(t,L){const c=pusatLayer(L),r=(L.sudut||0)*Math.PI/180;
  const dx=t.x-c.x,dy=t.y-c.y;
  return{x:c.x+dx*Math.cos(r)-dy*Math.sin(r)+L.geser.x,
         y:c.y+dx*Math.sin(r)+dy*Math.cos(r)+L.geser.y};}
function pilihLayer(i,e){
  if(e&&e.target.closest("button,input,label"))return;
  if(titik.length){keterangan("Simpan dulu layer yang sedang dibuat/diedit.");return;}
  layerAktif=i;tampilLayer();gambar();
  keterangan(`Layer "${layers[i].nama}" terpilih.`);}
function hapusLayer(i){simpanRiwayat();
  const nama=layers[i].nama;layers.splice(i,1);
  if(layerAktif==i)layerAktif=-1;else if(layerAktif>i)layerAktif--;
  tampilLayer();gambar();keterangan(`Layer "${nama}" dihapus. Undo untuk membatalkan.`);}
function flipLayer(i,arah){ // arah "h": kiri-kanan terbalik, "v": atas-bawah terbalik
  const L=layers[i];if(!L)return;
  if(L.kunci){keterangan(`Layer "${L.nama}" lagi dikunci, buka kuncinya dulu buat flip.`);return;}
  if(editLayer==i&&titik.length){keterangan("Simpan dulu pola yang sedang diedit, baru flip layernya.");return;}
  simpanRiwayat();
  const semua=L.bentuk.flatMap(b=>b.titik.map(t=>putarGeser(t,L)));
  const xs=semua.map(t=>t.x),ys=semua.map(t=>t.y);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const balik=t=>{const p=putarGeser(t,L);
    return arah=="h"?{x:2*cx-p.x,y:p.y}:{x:p.x,y:2*cy-p.y};};
  L.bentuk=L.bentuk.map(b=>({
    ...b,
    titik:b.titik.map(balik),
    garis:(b.garis||[]).map(g=>g.kontrol?{kontrol:balik(g.kontrol)}:{}),
    titikDalam:(b.titikDalam||[]).map(balik),
    garisDalam:(b.garisDalam||[]).map(g=>({...g,
      ...(g.a?{a:balik(g.a)}:{}),...(g.b?{b:balik(g.b)}:{}),
      ...(g.pts?{pts:g.pts.map(balik)}:{})})),
    kupnadTitik:Object.fromEntries(Object.entries(b.kupnadTitik||{}).map(([k,v])=>[k,
      arah=="h"?{...v,kiri:v.kanan,kanan:v.kiri}:{...v,atas:v.bawah,bawah:v.atas}])),
    kampuhGaris:b.kampuhGaris||{},lapisanGaris:b.lapisanGaris||{}}));
  L.geser={x:0,y:0};L.sudut=0; // posisi tampil tetap, cuma cerminannya yang berubah
  layerAktif=i;tampilLayer();gambar();
  keterangan(`Layer "${L.nama}" di-flip ${arah=="h"?"horizontal (kiri-kanan)":"vertikal (atas-bawah)"}. Undo buat balikin.`);}


/* gabung beneran: dua bentuk yang nempel jadi satu outline,
   garis bersama hilang, titik bekas sambungan tetap ada */
function geserBentuk(b,dx,dy){
  const g=t=>({x:t.x+dx,y:t.y+dy});
  return{...b,titik:b.titik.map(g),
    garis:b.garis.map(x=>x.kontrol?{kontrol:g(x.kontrol)}:{}),
    titikDalam:(b.titikDalam||[]).map(g),
    garisDalam:(b.garisDalam||[]).map(x=>({...x,
      ...(x.a?{a:g(x.a)}:{}),...(x.b?{b:g(x.b)}:{}),
      ...(x.pts?{pts:x.pts.map(g)}:{})}))};}
function sederhanakanBentuk(b){ // buang titik di tengah garis lurus (sisa sambungan gabung)
  let titik=b.titik.map(t=>({...t})),garis=b.garis.map(g=>g.kontrol?{kontrol:{...g.kontrol}}:{});
  let kampuh={...(b.kampuhGaris||{})},lapisan={...(b.lapisanGaris||{})},kupnad={...(b.kupnadTitik||{})};
  let berubah=true;
  while(berubah&&titik.length>3){berubah=false;
    for(let i=0;i<titik.length;i++){
      const n=titik.length,prev=titik[(i-1+n)%n],kini=titik[i],next=titik[(i+1)%n];
      if(garis[(i-1+n)%n].kontrol||garis[i].kontrol)continue;
      if(kupnad[i])continue;
      const dx1=kini.x-prev.x,dy1=kini.y-prev.y,dx2=next.x-kini.x,dy2=next.y-kini.y;
      const silang=Math.abs(dx1*dy2-dy1*dx2),dot=dx1*dx2+dy1*dy2;
      if(silang>0.01||dot<=0)continue;
      // kampuh/lapisan dua sisi harus sama, kalau beda titiknya dipertahankan
      const sama=(m)=>JSON.stringify(m[(i-1+n)%n]||null)===JSON.stringify(m[i]||null);
      if(!sama(kampuh)||!sama(lapisan))continue;
      const geser=(m)=>{const h={};Object.entries(m).forEach(([k,v])=>{k=+k;
        if(k===i)return;h[k>i?k-1:k]=v;});return h;};
      // sisi sebelum titik yang dibuang sekarang menyambung ke next, nilainya tetap
      titik.splice(i,1);garis.splice(i,1);
      kampuh=geser(kampuh);lapisan=geser(lapisan);kupnad=geser(kupnad);
      berubah=true;break;}}
  return{...b,titik,garis,kampuhGaris:kampuh,lapisanGaris:lapisan,kupnadTitik:kupnad};}
function gabungBentuk(b1,b2){
  const EPS=0.02;
  // rapatkan dulu: garis sejajar berjarak < 1 cm ditarik nempel persis,
  // jadi gabung tetap jalan walau snap-nya meleset sepersekian cm
  {
    const sisiB=b=>b.titik.map((t,i)=>({a:t,b:b.titik[(i+1)%b.titik.length]}));
    let best=null;
    sisiB(b1).forEach(sg=>{
      const dx=sg.b.x-sg.a.x,dy=sg.b.y-sg.a.y,lm=Math.hypot(dx,dy);
      if(lm<0.3)return;
      const ux=dx/lm,uy=dy/lm;
      sisiB(b2).forEach(sg2=>{
        const ex=sg2.b.x-sg2.a.x,ey=sg2.b.y-sg2.a.y,ln=Math.hypot(ex,ey);
        if(ln<0.3||Math.abs(ux*ey/ln-uy*ex/ln)>0.26)return;
        const t1=(sg2.a.x-sg.a.x)*ux+(sg2.a.y-sg.a.y)*uy;
        const t2=(sg2.b.x-sg.a.x)*ux+(sg2.b.y-sg.a.y)*uy;
        if(Math.min(lm,Math.max(t1,t2))-Math.max(0,Math.min(t1,t2))<0.5)return;
        const d=(sg.a.x-sg2.a.x)*(-uy)+(sg.a.y-sg2.a.y)*ux;
        if(Math.abs(d)>0.001&&Math.abs(d)<1&&(!best||Math.abs(d)<best.d))
          best={d:Math.abs(d),dx:-uy*d,dy:ux*d};});});
    if(best)b2=geserBentuk(b2,best.dx,best.dy);
  }
  const kunci=t=>Math.round(t.x*50)+","+Math.round(t.y*50);
  const sisiDari=b=>b.titik.map((t,i)=>({a:t,b:b.titik[(i+1)%b.titik.length],
    k:b.garis[i]&&b.garis[i].kontrol?b.garis[i].kontrol:null,src:b,idx:i}));
  let sisi=[...sisiDari(b1),...sisiDari(b2)];
  const semuaTitik=[...b1.titik,...b2.titik];
  // pecah sisi lurus di titik yang menempel di tengahnya (sambungan T / tumpang sebagian)
  const pecah=[];
  sisi.forEach(sg=>{
    if(sg.k){pecah.push(sg);return;}
    const dx=sg.b.x-sg.a.x,dy=sg.b.y-sg.a.y,L2=dx*dx+dy*dy;
    if(L2<1e-9)return;
    const potong=[{t:0,p:sg.a},{t:1,p:sg.b}];
    semuaTitik.forEach(t=>{
      const u=((t.x-sg.a.x)*dx+(t.y-sg.a.y)*dy)/L2;
      if(u<=0.001||u>=0.999)return;
      const q={x:sg.a.x+dx*u,y:sg.a.y+dy*u};
      if(jarak(t,q)<EPS)potong.push({t:u,p:t});});
    potong.sort((m,n)=>m.t-n.t);
    for(let i=0;i<potong.length-1;i++){
      if(jarak(potong[i].p,potong[i+1].p)<0.001)continue;
      pecah.push({a:potong[i].p,b:potong[i+1].p,k:null,src:sg.src,idx:sg.idx});}});
  // buang sisi yang dobel persis (itu garis bersamanya)
  const peta=new Map(),dibuang=[];
  pecah.forEach(sg=>{
    const ka=kunci(sg.a),kb=kunci(sg.b);
    const id=ka<kb?ka+"|"+kb:kb+"|"+ka;
    if(peta.has(id)){dibuang.push(sg);peta.delete(id);}else peta.set(id,sg);});
  const sisa=[...peta.values()];
  if(sisa.length<3)return null;
  if(sisa.length===pecah.length)return null; // tidak ada garis bersama, belum nempel
  // rangkai sisa sisi jadi satu lingkaran
  const tetangga=new Map();
  sisa.forEach((sg,i)=>{
    [kunci(sg.a),kunci(sg.b)].forEach(k=>{
      if(!tetangga.has(k))tetangga.set(k,[]);
      tetangga.get(k).push(i);});});
  for(const daftar of tetangga.values())if(daftar.length!==2)return null;
  const titikBaru=[],garisBaru=[],kampuhBaru={},lapisanBaru={};
  let sisiKini=0,dariKunci=kunci(sisa[0].a);
  const terpakai=new Set();
  while(!terpakai.has(sisiKini)){
    terpakai.add(sisiKini);
    const sg=sisa[sisiKini];
    const maju=kunci(sg.a)===dariKunci;
    const awal=maju?sg.a:sg.b,akhir=maju?sg.b:sg.a;
    titikBaru.push({x:awal.x,y:awal.y});
    garisBaru.push(sg.k?{kontrol:{x:sg.k.x,y:sg.k.y}}:{});
    const kg=sg.src.kampuhGaris&&sg.src.kampuhGaris[sg.idx];
    if(kg)kampuhBaru[titikBaru.length-1]={...kg};
    const lg=sg.src.lapisanGaris&&sg.src.lapisanGaris[sg.idx];
    if(lg)lapisanBaru[titikBaru.length-1]={...lg};
    dariKunci=kunci(akhir);
    const lanjut=tetangga.get(dariKunci).find(i=>i!==sisiKini);
    if(lanjut===undefined)break;
    sisiKini=lanjut;}
  if(terpakai.size!==sisa.length||titikBaru.length<3)return null;
  // kupnad ikut titiknya kalau titiknya masih ada di outline baru
  const kupnadBaru={};
  [b1,b2].forEach(b=>Object.entries(b.kupnadTitik||{}).forEach(([i,k])=>{
    const t=b.titik[i];if(!t)return;
    const j=titikBaru.findIndex(q=>jarak(t,q)<EPS);
    if(j>=0)kupnadBaru[j]={...k};}));
  const garisDalamBaru=[...(b1.garisDalam||[]),...(b2.garisDalam||[])]
    .filter(g=>!(g.a&&g.b&&dibuang.some(d=>
      (jarak(g.a,d.a)<EPS&&jarak(g.b,d.b)<EPS)||
      (jarak(g.a,d.b)<EPS&&jarak(g.b,d.a)<EPS))));
  return sederhanakanBentuk({titik:titikBaru,garis:garisBaru,
    titikDalam:[...(b1.titikDalam||[]),...(b2.titikDalam||[])],
    garisDalam:garisDalamBaru,
    kupnadTitik:kupnadBaru,kampuhGaris:kampuhBaru,lapisanGaris:lapisanBaru});}
function gabungSemuaBentuk(daftar){ // union sebisanya, sisa yang belum nempel tetap potongan
  const hasil=[];
  daftar.forEach(b=>{
    let masuk=false;
    for(let i=0;i<hasil.length;i++){
      const u=gabungBentuk(hasil[i],b);
      if(u){hasil[i]=u;masuk=true;break;}}
    if(!masuk)hasil.push(b);});
  // coba lagi antar hasil, siapa tahu urutannya yang bikin belum nyambung
  let berubah=true;
  while(berubah&&hasil.length>1){berubah=false;
    for(let i=0;i<hasil.length&&!berubah;i++)
      for(let j=i+1;j<hasil.length;j++){
        const u=gabungBentuk(hasil[i],hasil[j]);
        if(u){hasil[i]=u;hasil.splice(j,1);berubah=true;break;}}}
  return hasil;}
function gabungTerpilih(){
  const dipilih=layerDitandai();
  if(dipilih.length<2){keterangan("Tandai minimal 2 layer untuk digabungkan.");return;}
  simpanRiwayat();
  const tujuan=layers[dipilih[0]];
  const beku=L=>L.bentuk.map(b=>bekukanBentuk(b,L));
  const semua=[...beku(tujuan),
    ...dipilih.slice(1).flatMap(i=>beku(layers[i]))];
  tujuan.bentuk=gabungSemuaBentuk(semua);
  tujuan.geser={x:0,y:0};tujuan.sudut=0; // posisi tampil tidak berubah
  layers=layers.filter((_,i)=>i==dipilih[0]||!dipilih.includes(i));
  layerAktif=layers.indexOf(tujuan);
  tampilLayer();gambar();
  keterangan(tujuan.bentuk.length<semua.length
    ?`${dipilih.length} layer digabung beneran ke "${tujuan.nama}", garis dan titik tengahnya hilang.`
    :`${dipilih.length} layer digabung ke "${tujuan.nama}", tapi belum ada garis yang nempel persis, jadi masih ${tujuan.bentuk.length} potongan. Dekatkan sampai snap, lalu gabung lagi.`);}
function duplikatTerpilih(){
  let dipilih=layerDitandai();
  if(!dipilih.length&&layerAktif>=0)dipilih=[layerAktif];
  if(!dipilih.length){keterangan("Tandai dulu layer yang mau diduplikat.");return;}
  simpanRiwayat();
  dipilih.slice().sort((a,b)=>b-a).forEach(i=>{
    const salin=JSON.parse(JSON.stringify(layers[i]));
    salin.nama=layers[i].nama+" salinan";
    salin.geser={x:(salin.geser.x||0)+2,y:(salin.geser.y||0)+2};
    layers.splice(i+1,0,salin);});
  layerAktif=dipilih[0]+1;
  tampilLayer();gambar();
  keterangan(dipilih.length+" layer diduplikat, geser dikit biar kelihatan.");}
function bekukanBentuk(b,L){ // posisi tampil (geser+putar) dibakar ke koordinat, semua isi ikut
  const ubah=t=>putarGeser(t,L);
  return{titik:b.titik.map(ubah),
    garis:b.garis.map(g=>g.kontrol?{kontrol:ubah(g.kontrol)}:{}),
    titikDalam:(b.titikDalam||[]).map(ubah),
    garisDalam:(b.garisDalam||[]).map(g=>{const h={a:ubah(g.a),b:ubah(g.b)};
      if(g.pts)h.pts=g.pts.map(ubah);return h;}),
    kupnadTitik:JSON.parse(JSON.stringify(b.kupnadTitik||{})),
    kampuhGaris:b.kampuhGaris||{},lapisanGaris:b.lapisanGaris||{}};}
function muatLayer(i){
  if(titik.length&&editLayer!=i){keterangan("Simpan dulu pola yang sedang dibuat/diedit.");return;}
  simpanRiwayat();const L=layers[i];
  // SEMUA potongan dibekukan dulu sebelum geser/sudut di-nol-kan,
  // kalau cuma potongan pertama, potongan lain (facing dll) loncat balik ke posisi lama
  L.bentuk=L.bentuk.map(b=>bekukanBentuk(b,L));
  L.geser={x:0,y:0};L.sudut=0;
  // gabung + bersihkan titik sisa DULU, baru dimuat, biar yang diedit hasil gabungannya
  if(L.bentuk.length>1)L.bentuk=gabungSemuaBentuk(L.bentuk);
  if(L.bentuk.length===1)L.bentuk=[sederhanakanBentuk(L.bentuk[0])];
  const b=JSON.parse(JSON.stringify(L.bentuk[0]));
  titik=b.titik;garis=b.garis;titikDalam=b.titikDalam||[];
  garisDalam=b.garisDalam||[];
  kupnadTitik=b.kupnadTitik||{};kampuhGaris=b.kampuhGaris||{};lapisanGaris=b.lapisanGaris||{};
  editLayer=i;layerAktif=i;
  $("judulPola").value=L.nama;garisDipilih=titikDipilih=-1;
  tampilLayer();gambar();
  keterangan(`Mengedit bentuk layer "${L.nama}". Tekan Simpan Pola untuk menyimpan balik ke layer ini.`);}

/* kurva */