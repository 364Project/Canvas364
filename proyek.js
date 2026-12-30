/* Canvas364 - simpan.js: proyek, import, autosave, daftar, Firebase, init */
function unduh(nama,isi,tipe){
  if(tahanUnduh){fileTerakhir={nama,isi,tipe};return;}
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([isi],{type:tipe}));a.download=nama;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);}

/* data proyek: autosave browser + file .364 */
function dataProyek(){return{app:"Canvas364",versi:1,
  judul:$("judulPola").value,titik,garis,titikDalam,garisDalam,kupnadTitik,layers,layerAktif};}
function muatData(d){
  titik=d.titik||[];garis=d.garis||[];titikDalam=d.titikDalam||[];garisDalam=d.garisDalam||[];garisDalamDipilih=-1;
  kupnadTitik=d.kupnadTitik||{};layers=d.layers||[];
  layerAktif=d.layerAktif??-1;editLayer=-1;
  $("judulPola").value=d.judul||"Pola Dasar";
  garisDipilih=titikDipilih=-1;tutupBar();tampilLayer();gambar();}
function simpanProyek(){
  unduh(($("judulPola").value||"proyek")+".364",
    JSON.stringify(dataProyek()),"application/json");
  keterangan("File proyek .364 terunduh. Import file ini untuk melanjutkan.");}
function importProyek(input){
  const f=input.files[0];if(!f)return;
  f.text().then(teks=>{try{const d=JSON.parse(teks);
    if(d.app!="Canvas364")throw 0;
    simpanRiwayat();muatData(d);
    keterangan(`Proyek "${d.judul}" dimuat.`);
  }catch(_){keterangan("File itu bukan proyek Canvas364.");}});
  input.value="";}
let autosaveTimer=null;
function autosave(){
  clearTimeout(autosaveTimer);
  autosaveTimer=setTimeout(()=>{try{
    localStorage.setItem("canvas364",JSON.stringify(dataProyek()));}catch(_){}},400);}
const gambarAsli=gambar;
gambar=function(){gambarAsli();autosave();};
try{const tersimpan=localStorage.getItem("canvas364");
  if(tersimpan){const d=JSON.parse(tersimpan);
    if(d.layers&&d.layers.length||d.titik&&d.titik.length){
      muatData(d);keterangan("Data terakhir dimuat dari autosave browser.");}}}catch(_){}

/* panel menu strip 3 */
function bukaMenu(){$("latarMenu").hidden=false;$("panelMenu").hidden=false;
  tampilLogin();tampilDaftarProyek();}
function tutupMenu(){$("latarMenu").hidden=true;$("panelMenu").hidden=true;}
let proyekCloud=null,pengguna=null;
function daftarProyek(){
  if(pengguna&&proyekCloud)return proyekCloud;
  try{return JSON.parse(localStorage.getItem("canvas364-proyek")||"[]");}catch(_){return[];}}
function simpanDaftar(d){localStorage.setItem("canvas364-proyek",JSON.stringify(d));}
async function simpanKeDaftar(){
  const nama=$("judulPola").value.trim()||"Pola Dasar";
  const item={nama,tanggal:new Date().toLocaleDateString("id-ID"),data:dataProyek()};
  if(pengguna){
    try{const fs=await modulFirestore();
      await fs.setDoc(fs.doc(dbCloud,"users",pengguna.uid,"proyek",encodeURIComponent(nama)),
        {nama,tanggal:item.tanggal,isi:JSON.stringify(item.data),diubah:Date.now()});
      await muatProyekCloud();
      keterangan(`Proyek "${nama}" tersimpan di akun Gmail-mu.`);
    }catch(e){keterangan("Gagal simpan ke cloud: "+e.message);}
    return;}
  const d=daftarProyek();
  const i=d.findIndex(p=>p.nama==nama);
  if(i>=0)d[i]=item;else d.unshift(item);
  simpanDaftar(d);tampilDaftarProyek();
  keterangan(`Proyek "${nama}" tersimpan di daftar browser ini. Login Gmail biar ikut akun.`);}
function tampilDaftarProyek(){
  const d=daftarProyek();
  $("daftarProyek").innerHTML=d.map((p,i)=>`
    <div class="proyekItem">
      <div><b>${amanTeks(p.nama)}</b><br><span class="kecil">${p.tanggal} · ${(p.data.layers||[]).length} layer</span></div>
      <div><button onclick="bukaProyek(${i})">Buka</button>
      <button onclick="hapusProyek(${i})">Hapus</button></div>
    </div>`).join("")||'<p class="kecil">Belum ada proyek tersimpan.</p>';}
function bukaProyek(i){const p=daftarProyek()[i];if(!p)return;
  simpanRiwayat();muatData(p.data);tutupMenu();
  keterangan(`Proyek "${p.nama}" dibuka.`);}
async function hapusProyek(i){
  const p=daftarProyek()[i];if(!p)return;const nama=p.nama;
  if(pengguna){
    try{const fs=await modulFirestore();
      await fs.deleteDoc(fs.doc(dbCloud,"users",pengguna.uid,"proyek",encodeURIComponent(nama)));
      await muatProyekCloud();
    }catch(e){keterangan("Gagal hapus dari cloud: "+e.message);return;}
  }else{
    const d=daftarProyek();d.splice(i,1);simpanDaftar(d);tampilDaftarProyek();}
  keterangan(`Proyek "${nama}" dihapus dari daftar.`);}
/* login Gmail + Firestore (config Firebase Canvas364) */
const FIREBASE_CONFIG={
  apiKey:"AIzaSyC2CyNt8OYKowCp04gDe51QPThlm7arG7Q",
  authDomain:"canvas364-20.firebaseapp.com",
  projectId:"canvas364-20",
  storageBucket:"canvas364-20.firebasestorage.app",
  messagingSenderId:"652854497041",
  appId:"1:652854497041:web:763c911d17525a0fe806b0",
  measurementId:"G-L6YMKL3VZY"};
let appCloud=null,authCloud=null,dbCloud=null;
async function modulFirebase(){
  if(appCloud)return;
  const {initializeApp}=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
  const fa=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  appCloud=initializeApp(FIREBASE_CONFIG);
  authCloud=fa.getAuth(appCloud);
  fa.onAuthStateChanged(authCloud,async u=>{
    pengguna=u;
    if(u)await muatProyekCloud();else proyekCloud=null;
    tampilLogin();tampilDaftarProyek();});}
async function modulFirestore(){
  await modulFirebase();
  const fs=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  if(!dbCloud)dbCloud=fs.getFirestore(appCloud);
  return fs;}
async function muatProyekCloud(){
  try{const fs=await modulFirestore();
    const snap=await fs.getDocs(fs.collection(dbCloud,"users",pengguna.uid,"proyek"));
    proyekCloud=snap.docs.map(d=>{const v=d.data();
      return{nama:v.nama,tanggal:v.tanggal,data:JSON.parse(v.isi),diubah:v.diubah||0};})
      .sort((a,b)=>b.diubah-a.diubah);
  }catch(e){proyekCloud=[];
    keterangan("Daftar proyek cloud gagal dimuat: "+e.message);}
  tampilDaftarProyek();}
function tampilLogin(){
  const el=$("areaLogin");if(!el)return;
  el.innerHTML=pengguna?
    `<p>👤 <b>${amanTeks(pengguna.displayName||"")}</b><br>
     <span class="kecil">${amanTeks(pengguna.email||"")}</span></p>
     <p class="kecil">Proyek tersimpan di akun ini, bisa dibuka di HP lain.</p>
     <button onclick="logout()">Keluar</button>`:
    `<button class="merah" onclick="loginGmail()">Login dengan Gmail</button>
     <p class="kecil">Login biar proyekmu tersimpan di akun dan bisa dibuka di mana saja.
     Tanpa login, proyek tersimpan di browser ini saja.</p>`;}
async function loginGmail(){
  try{await modulFirebase();
    const fa=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
    const hasil=await fa.signInWithPopup(authCloud,new fa.GoogleAuthProvider());
    keterangan(`Login sebagai ${hasil.user.email}.`);
  }catch(e){
    keterangan(e.code=="auth/unauthorized-domain"
      ?"Domain ini belum diizinkan di Firebase. Tambahkan domain GitHub Pages-mu di Authentication > Settings > Authorized domains."
      :"Login gagal: "+e.message);}}
async function logout(){
  try{await modulFirebase();
    const fa=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
    await fa.signOut(authCloud);
    keterangan("Sudah keluar. Daftar proyek balik ke yang di browser ini.");
  }catch(e){pengguna=null;proyekCloud=null;tampilLogin();tampilDaftarProyek();}}
modulFirebase().catch(()=>{});

tampilLayer();pilihAlat("pilih");terapkanZoom();gambar();

/* Canvas364 - fitur.js v2: penggaris serbaguna + Cut pecah pola
   Penggaris satu: sisi atas lurus, sisi bawah lengkung cekung, ujung lengkung.
   Drag badan = pindah, tombol Flip = balik, handle ↻ = putar.
   Usap strip di luar sisi lurus = garis muncul tepat di bawah sisi penggaris. */
(function(){
const bR=document.getElementById('btnPenggaris');
const bC=document.getElementById('btnCut');
if(bR)bR.removeAttribute('onclick');bC.removeAttribute('onclick');
let ruler=null,flip=1,sudutR=0,skalaR=1,posR={x:30,y:30},modeCut=false,titikCut=[];
window.__penggaris=()=>ruler?{sudut:sudutR}:null;
window.__tepiPenggaris=()=>{
  if(!ruler)return null;
  const wrap=document.querySelector('.bungkus').getBoundingClientRect();
  const r=sudutR*Math.PI/180,cos=Math.cos(r),sin=Math.sin(r);
  const keCm=(x,y)=>{let dx=(x-150)*flip*skalaR,dy=(y-150)*skalaR;
    return cm(posisi({clientX:wrap.left+posR.x+150+dx*cos-dy*sin,
                      clientY:wrap.top+posR.y+150+dx*sin+dy*cos}));};
  const kubik=(p0,p1,p2,p3,n=20)=>{const a=[];
    for(let i=0;i<=n;i++){const t=i/n,u=1-t;
      a.push(keCm(u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],
                  u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]));}return a;};
  // rantai dalam: ujung lengan panjang -> lengkung kerung besar -> atas kaki pendek
  const dalam=[keCm(57,8),
    ...kubik([57,8],[58,55],[60,115],[70,168]).slice(1),
    ...kubik([70,168],[92,214],[135,236],[185,240]).slice(1),
    keCm(185,262)];
  // rantai luar: ujung lengan -> sisi luar lengan -> sudut siku -> bawah kaki
  const luar2=[keCm(57,8),
    ...kubik([57,8],[48,14],[40,22],[36,32]).slice(1),
    keCm(36,262),keCm(185,262),keCm(185,240)];
  return [dalam,luar2];};
function gambarRuler(){
  if(!ruler)return;
  ruler.style.transform=`translate(${posR.x}px,${posR.y}px) rotate(${sudutR}deg) scale(${flip*skalaR},${skalaR})`;
}
if(bR)bR.onclick=()=>{
  if(ruler){ruler.remove();ruler=null;keterangan('Penggaris disembunyikan.');return;}
  const wrap=document.querySelector('.bungkus');
  ruler=document.createElement('div');
  ruler.style.cssText='position:absolute;left:0;top:0;width:300px;height:300px;z-index:6;touch-action:none;transform-origin:center;pointer-events:none';
  ruler.innerHTML=`<svg width="300" height="300" viewBox="0 0 300 300" style="background:none;border:none">
    <path id="badanRuler" fill-rule="evenodd"
      d="M57,8 C48,14 40,22 36,32 L36,262 L185,262 L185,240 C135,236 92,214 70,168 C60,115 58,55 57,8 Z"
      fill="rgba(245,197,66,.30)" stroke="#b8860b" stroke-width="2.5"/>
    </svg>
    <button id="geserRuler" style="position:absolute;left:22px;top:120px;padding:8px 10px;border-radius:50%;pointer-events:auto">✥</button>
    <button id="kecilRuler" style="position:absolute;left:96px;top:264px;padding:6px 12px;pointer-events:auto">－</button>
    <button id="besarRuler" style="position:absolute;left:132px;top:264px;padding:6px 12px;pointer-events:auto">＋</button>
    <button id="flipRuler" style="position:absolute;left:170px;top:264px;padding:6px 10px;pointer-events:auto">Flip</button>
    <button id="putarRuler" style="position:absolute;left:58px;top:-6px;padding:6px 10px;border-radius:50%;pointer-events:auto">↻</button>`;
  wrap.appendChild(ruler);gambarRuler();
  keterangan('Penggaris siku muncul. Drag ✥ buat pindah, Flip buat balik, ↻ tahan-geser buat putar, ＋－ buat besar-kecil penggarisnya. Buka tab Garis lalu usap di mana aja, garisnya lahir persis di tepi penggaris yang paling dekat.');
  ruler.querySelector('#besarRuler').onclick=e=>{e.stopPropagation();
    skalaR=Math.min(2.5,skalaR*1.15);gambarRuler();
    keterangan('Penggaris '+Math.round(skalaR*100)+'%.');};
  ruler.querySelector('#kecilRuler').onclick=e=>{e.stopPropagation();
    skalaR=Math.max(0.35,skalaR/1.15);gambarRuler();
    keterangan('Penggaris '+Math.round(skalaR*100)+'%.');};
  ruler.querySelector('#flipRuler').onclick=e=>{e.stopPropagation();flip*=-1;gambarRuler();};
  let drag=null;
  ruler.addEventListener('pointerdown',e=>{
    const id=e.target.id;
    drag={id,x:e.clientX,y:e.clientY,pos:{...posR},sudut:sudutR,awalCm:cm(posisi(e))};
    ruler.setPointerCapture(e.pointerId);
    if(id==='stripUsap')ruler.querySelector('#garisUsap').hidden=false;
  });
  ruler.addEventListener('pointermove',e=>{
    if(!drag)return; drag.akhirCm=cm(posisi(e));
    if(drag.id==='putarRuler'){sudutR=drag.sudut+(e.clientX-drag.x)*0.7;}
    else if(drag.id==='geserRuler'){
      posR={x:drag.pos.x+e.clientX-drag.x,y:drag.pos.y+e.clientY-drag.y};}
    gambarRuler();
  });
  ruler.addEventListener('pointerup',()=>{
    if(drag&&drag.id==='stripUsap'&&drag.akhirCm){
      const r=sudutR*Math.PI/180,dx=Math.cos(r),dy=Math.sin(r);
      const t=(drag.akhirCm.x-drag.awalCm.x)*dx+(drag.akhirCm.y-drag.awalCm.y)*dy;
      if(Math.abs(t)>0.5){simpanRiwayat();
        garisDalam.push({a:drag.awalCm,b:{x:drag.awalCm.x+dx*t,y:drag.awalCm.y+dy*t}});
        gambar();keterangan('Garis jadi nempel arah sisi penggaris: '+f1(Math.abs(t))+' cm.');}
      else keterangan('Usap lebih jauh di strip hijau buat bikin garis.');}
    drag=null;
  });
};
/* Cut: klik 2 titik di garis pola, pola terpisah jadi 2 layer */
bC.onclick=()=>{
  if(titik.length<4){keterangan('Cut butuh pola aktif minimal 4 titik.');return;}
  if(garisDitandai.size){
    const daftar=[...garisDitandai].sort((a,b)=>a-b).map(i=>garisDalam[i]).filter(Boolean);
    garisDitandai.clear();potongBanyak(daftar);return;}
  if(garisDalamDipilih>=0&&garisDalam[garisDalamDipilih]){
    potongDiGaris(garisDalam[garisDalamDipilih]);return;}
  modeCut=true;titikCut=[];
  keterangan('Mode Cut: klik titik pertama di garis pola, lalu titik kedua. Atau pilih garis yang sudah dibuat dulu, lalu tekan Cut.');
};
function potongDiGaris(g){
  const pts=g.pts||[g.a,g.b],ujung=[pts[0],pts[pts.length-1]];
  // tempel kedua ujung garis ke titik terdekat di garis luar pola
  const tempel=ujung.map(u=>{let best=null;
    titik.forEach((a,i)=>{const b=titik[(i+1)%titik.length];
      const pr=proyeksiTepi([a,b],u);
      if(!best||pr.jarak<best.jarak)best={i,...pr};});
    return best;});
  if(tempel[0].i==tempel[1].i&&Math.abs(tempel[0].s-tempel[1].s)<0.5){
    keterangan('Kedua ujung garis nempel di sisi yang sama, pola tidak terbelah.');return;}
  simpanRiwayat();
  // sisipkan titik potong ke urutan titik pola
  const sisip=tempel.map((t,k)=>({i:t.i,s:t.s,p:t.titik,k}))
    .sort((a,b)=>a.i-b.i||a.s-b.s);
  const urut=[];const idxPotong=[];
  titik.forEach((p,i)=>{urut.push(p);
    sisip.filter(x=>x.i==i).forEach(x=>{idxPotong[x.k]=urut.length;urut.push(x.p);});});
  const ia=idxPotong[0],ib=idxPotong[1];
  const jalan=(dari,ke)=>{const a=[];let i=dari;
    while(true){a.push({...urut[i]});if(i==ke)break;i=(i+1)%urut.length;}return a;};
  // lengkungan disederhanakan: cukup beberapa titik, antar titik jadi garis lengkung
  const sampelLengkung=(balik)=>{
    const q=balik?[...pts].reverse():pts;
    const total=panjangGarisDalam({pts:q});
    const n=Math.max(2,Math.min(6,Math.round(total/6)));
    const diJarak=d=>{let s=0;
      for(let i=1;i<q.length;i++){const L=jarak(q[i-1],q[i]);
        if(s+L>=d){const t=L?(d-s)/L:0;
          return{x:q[i-1].x+(q[i].x-q[i-1].x)*t,y:q[i-1].y+(q[i].y-q[i-1].y)*t};}s+=L;}
      return{...q[q.length-1]};};
    const titikS=[],garisS=[];
    for(let i=0;i<=n;i++)titikS.push(diJarak(total*i/n));
    for(let i=0;i<n;i++){const a=titikS[i],b=titikS[i+1],m=diJarak(total*(i+0.5)/n);
      garisS.push({kontrol:{x:2*m.x-(a.x+b.x)/2,y:2*m.y-(a.y+b.y)/2}});}
    return{titikS,garisS};};
  const buatPoli=(dari,ke,balik)=>{
    const luar=jalan(dari,ke),{titikS,garisS}=sampelLengkung(balik);
    const poli=[...luar,...titikS.slice(1,-1)];
    const gr=poli.map(()=>({}));
    gr[luar.length-1]=garisS[0];
    for(let i=1;i<garisS.length;i++)gr[luar.length-1+i]=garisS[i];
    return{titik:poli,garis:gr};};
  const judul=$('judulPola').value.trim();
  [buatPoli(ia,ib,true),buatPoli(ib,ia,false)].forEach((poli,n)=>{
    layers.push({nama:judul?judul+' '+(n+1):namaOtomatis(),warna:WARNA[(layers.length)%WARNA.length],
      kunci:false,sembunyi:false,kampuh:1,geser:{x:0,y:0},sudut:0,
      bentuk:[{titik:poli.titik,garis:poli.garis,
        titikDalam:[],garisDalam:[],kupnadTitik:{}}]});});
  titik=[];garis=[];titikDalam=[];garisDalam=[];garisDalamDipilih=-1;
  kupnadTitik={};kampuhGaris={};lapisanGaris={};garisDipilih=titikDipilih=-1;
  layerAktif=layers.length-1;tutupBar();tampilLayer();gambar();
  keterangan('Pola terpotong jadi 2 layer: '+layers[layers.length-2].nama+' dan '+layers[layers.length-1].nama+'.');
}
function potongBanyak(daftar){
  let berhasil=0;
  daftar.forEach(g=>{
    if(titik.length>=4){potongDiGaris(g);berhasil++;return;}
    const q=g.pts||[g.a,g.b],tengah=q[Math.floor(q.length/2)];
    const diDalam=(poli,t)=>{let c=false;
      for(let i=0,j=poli.length-1;i<poli.length;j=i++){
        if(((poli[i].y>t.y)!==(poli[j].y>t.y))&&
           t.x<(poli[j].x-poli[i].x)*(t.y-poli[i].y)/(poli[j].y-poli[i].y)+poli[i].x)c=!c;}
      return c;};
    const ujung=[q[0],q[q.length-1]];
    let li=-1,skorTerbaik=1e9;
    layers.forEach((L,idx)=>{const b=L.bentuk[0];
      const poli=b.titik.map(t=>putarGeser(t,L));
      const skor=Math.max(...ujung.map(u=>Math.min(...poli.map((a,k)=>
        proyeksiTepi([a,poli[(k+1)%poli.length]],u).jarak))));
      const tengahDiDalam=diDalam(poli,tengah)?0:5;
      if(skor+tengahDiDalam<skorTerbaik){skorTerbaik=skor+tengahDiDalam;li=idx;}});
    if(li<0)return;
    const L=layers[li],b=L.bentuk[0];
    titik=b.titik;garis=b.garis;titikDalam=b.titikDalam||[];
    garisDalam=[];kupnadTitik=b.kupnadTitik||{};
    $('judulPola').value=L.nama;layers.splice(li,1);
    potongDiGaris(g);berhasil++;});
  tampilLayer();gambar();
  keterangan(berhasil+" garis kepotong sekaligus. Hasilnya "+layers.length+" layer.");}
document.getElementById('canvas').addEventListener('pointerdown',e=>{
  if(!modeCut)return;
  const i=e.target.dataset&&e.target.dataset.titik;
  if(i===undefined)return;
  e.stopPropagation();e.preventDefault();
  titikCut.push(+i);
  if(titikCut.length<2){keterangan('Titik cut pertama dipilih. Klik titik kedua.');return;}
  modeCut=false;
  let[a,b]=titikCut.sort((x,y)=>x-y);
  if(b-a<1||titik.length-(b-a)<2){keterangan('Dua titik itu terlalu dekat, pola tidak bisa dipecah.');return;}
  simpanRiwayat();
  const potong=(idx)=>({titik:idx.map(i=>({...titik[i]})),
    garis:idx.map(i=>JSON.parse(JSON.stringify(garis[i]||{}))),
    titikDalam:[],kupnadTitik:{}});
  const idx1=[],idx2=[];
  for(let i=a;i<=b;i++)idx1.push(i);
  for(let i=b;i<titik.length;i++)idx2.push(i);
  for(let i=0;i<=a;i++)idx2.push(i);
  const judul=$('judulPola').value.trim()||'Pola';
  [idx1,idx2].forEach((idx,n)=>{
    layers.push({nama:judul+' '+(n+1),warna:WARNA[(layers.length)%WARNA.length],
      kunci:false,sembunyi:false,kampuh:1,geser:{x:0,y:0},sudut:0,bentuk:[potong(idx)]});
  });
  titik=[];garis=[];titikDalam=[];garisDalam=[];kupnadTitik={};kampuhGaris={};lapisanGaris={};garisDipilih=titikDipilih=-1;
  layerAktif=layers.length-1;tutupBar();tampilLayer();gambar();
  keterangan('Pola terpotong jadi 2 layer: '+judul+' 1 dan '+judul+' 2. Geser salah satu buat misahin.');
},true);
})();

/* logo header + PWA */
(function(){
 const sp=document.getElementById('splash');
 function tutupSplash(){sp.classList.add('hilang');setTimeout(()=>sp.remove(),700);}
 if(sessionStorage.getItem('canvas364-splash')){sp.remove();}
 else{
  sessionStorage.setItem('canvas364-splash','1');
  const mulai=()=>{sp.classList.add('lg-main');setTimeout(tutupSplash,10200);};
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(mulai);}else{mulai();}
  sp.addEventListener('click',tutupSplash);
 }
 let promptInstall=null;const btn=document.getElementById('tombolInstall');
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;btn.hidden=false;});
 btn.addEventListener('click',async()=>{if(!promptInstall)return;promptInstall.prompt();await promptInstall.userChoice;promptInstall=null;btn.hidden=true;});
 window.addEventListener('appinstalled',()=>{btn.hidden=true;});
 if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));}
})();
