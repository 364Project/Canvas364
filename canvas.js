/* Canvas364 - gambar.js: jalur, kampuh, lapisan, snap, render canvas */
function kontrol(i,a,b){return garis[i].kontrol||{x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
function diKurva(a,k,b,t){const u=1-t;return{x:u*u*a.x+2*u*t*k.x+t*t*b.x,y:u*u*a.y+2*u*t*k.y+t*t*b.y};}
function panjangLengkung(i){const a=titik[i],b=titik[(i+1)%titik.length];
  if(!garis[i].kontrol)return jarak(a,b);
  let tot=0,prev=a;const k=kontrol(i,a,b);
  for(let t=.02;t<=1.001;t+=.02){const s=diKurva(a,k,b,Math.min(t,1));tot+=jarak(prev,s);prev=s;}
  return tot;}
function jalur(titikB,garisB,ubah){let d="";
  titikB.forEach((p,i)=>{const q=titikB[(i+1)%titikB.length];
    const a=ubah(p),b=ubah(q); if(i==0)d+=`M ${a.x},${a.y} `;
    if(garisB[i]&&garisB[i].kontrol){const k=ubah(garisB[i].kontrol);
      d+=`Q ${k.x},${k.y} ${b.x},${b.y} `;}else d+=`L ${b.x},${b.y} `;});
  return d+"Z";}

/* gambar */
function titikOutline(b){ // outline dipecah jadi titik-titik, lengkung ikut
  const hasil=[];
  b.titik.forEach((p,i)=>{const q=b.titik[(i+1)%b.titik.length];
    if(b.garis[i]&&b.garis[i].kontrol){
      for(let t=0;t<1;t+=0.1)hasil.push(diKurva(p,b.garis[i].kontrol,q,t));
    }else hasil.push(p);});
  return hasil;}
function kampuhOutline(b,jarakKampuh){
  const pts=titikOutline(b), n=pts.length;
  let luas=0; pts.forEach((p,i)=>{const q=pts[(i+1)%n];luas+=p.x*q.y-q.x*p.y;});
  const arah=luas>0?1:-1; // tanda luar mengikuti arah putaran pola
  const garisOffset=pts.map((p,i)=>{const q=pts[(i+1)%n];
    const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1;
    const nx=arah*dy/L,ny=-arah*dx/L; // tegak lurus sisi, ke luar
    return{a:{x:p.x+nx*jarakKampuh,y:p.y+ny*jarakKampuh},
           b:{x:q.x+nx*jarakKampuh,y:q.y+ny*jarakKampuh}};});
  // sudut kampuh = pertemuan dua garis offset yang bersebelahan
  return pts.map((_,i)=>{
    const s1=garisOffset[(i-1+n)%n],s2=garisOffset[i];
    const d1={x:s1.b.x-s1.a.x,y:s1.b.y-s1.a.y},d2={x:s2.b.x-s2.a.x,y:s2.b.y-s2.a.y};
    const den=d1.x*d2.y-d1.y*d2.x;
    if(Math.abs(den)<1e-6)return s2.a;
    const t=((s2.a.x-s1.a.x)*d2.y-(s2.a.y-s1.a.y)*d2.x)/den;
    return{x:s1.a.x+d1.x*t,y:s1.a.y+d1.y*t};});}
function titikOffsetSisi(b,i,jarakK,semuaK){
  const n=b.titik.length,p=b.titik[i],q=b.titik[(i+1)%n];
  let luas=0;b.titik.forEach((a,j)=>{const c=b.titik[(j+1)%n];luas+=a.x*c.y-c.x*a.y;});
  const arah=luas>0?1:-1,pts=[];
  const k=b.garis[i]&&b.garis[i].kontrol;
  const langkah=k?20:1;
  for(let sI=0;sI<=langkah;sI++){const t=sI/langkah;let pos,tan;
    if(k){pos=diKurva(p,k,q,t);
      tan={x:2*(1-t)*(k.x-p.x)+2*t*(q.x-k.x),y:2*(1-t)*(k.y-p.y)+2*t*(q.y-k.y)};}
    else{pos={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};tan={x:q.x-p.x,y:q.y-p.y};}
    const L=Math.hypot(tan.x,tan.y)||1;
    pts.push({x:pos.x+arah*tan.y/L*jarakK,y:pos.y-arah*tan.x/L*jarakK});}
  // ujung kampuh dipanjangkan sampai ketemu garis kampuh sisi sebelahnya,
  // jadi nyambung siku-siku di pojok, bukan berhenti miring di ujung garis
  const garisSisi=(j,jarakJ)=>{ // garis lurus tak hingga: titik + arah sisi j yang sudah di-offset
    const a=b.titik[j],c=b.titik[(j+1)%n];
    const dx=c.x-a.x,dy=c.y-a.y,L=Math.hypot(dx,dy)||1;
    return{t:{x:a.x+arah*dy/L*jarakJ,y:a.y-arah*dx/L*jarakJ},d:{x:dx/L,y:dy/L}};};
  const potong=(g1,g2)=>{const den=g1.d.x*g2.d.y-g1.d.y*g2.d.x;
    if(Math.abs(den)<1e-9)return null;
    const t=((g2.t.x-g1.t.x)*g2.d.y-(g2.t.y-g1.t.y)*g2.d.x)/den;
    return{x:g1.t.x+g1.d.x*t,y:g1.t.y+g1.d.y*t};};
  const jarakTetangga=j=>{const kg=semuaK&&semuaK[j];return kg&&kg.jarak?kg.jarak:0;};
  const gIni=garisSisi(i,jarakK);
  const awal=potong(gIni,garisSisi((i-1+n)%n,jarakTetangga((i-1+n)%n)));
  const akhir=potong(gIni,garisSisi((i+1)%n,jarakTetangga((i+1)%n)));
  if(awal)pts[0]=awal;
  if(akhir)pts[pts.length-1]=akhir;
  return pts;}
let kampuhTarget=null;
function bukaBarKampuh(obj,i,gaya,nama){
  nama=nama||"Kampuh";
  kampuhTarget={obj,i,gaya,nama};
  const ada=obj[i];
  $("judulBarKampuh").textContent=(nama=="Lapisan"?"┆┃ ":"┃┆ ")+nama+" garis "+(i+1);
  $("catatanBarKampuh").textContent="0 = hapus "+nama.toLowerCase()+" garis ini.";
  $("jarakKampuh").value=ada?ada.jarak:1;
  $("barKampuh").hidden=false;
  terapkanBarKampuh();}
function terapkanBarKampuh(){
  if(!kampuhTarget)return;
  const v=parseFloat($("jarakKampuh").value);
  if(!v||v<=0)delete kampuhTarget.obj[kampuhTarget.i];
  else kampuhTarget.obj[kampuhTarget.i]={jarak:v,gaya:kampuhTarget.gaya};
  gambar();}
function tutupBarKampuh(){const e=$("barKampuh");if(e)e.hidden=true;kampuhTarget=null;}
function gambarKampuh(svg,b,ubah){
  Object.entries(b.kampuhGaris||{}).forEach(([i,kg])=>{
    if(!b.titik[i]||!kg.jarak)return;
    const pts=titikOffsetSisi(b,+i,kg.jarak,b.kampuhGaris).map(ubah);
    buat("path",{d:"M"+pts.map(q=>q.x+","+q.y).join(" L"),fill:"none",
      stroke:"#b83a2e","stroke-width":1.8,"stroke-dasharray":"7 5"},svg);});}
function gambarLapisan(svg,b,ubah){
  const tanda={};Object.entries(b.lapisanGaris||{}).forEach(([i,kg])=>{
    if(kg.jarak)tanda[i]={jarak:-kg.jarak};});
  Object.entries(tanda).forEach(([i,kg])=>{
    if(!b.titik[i])return;
    const pts=titikOffsetSisi(b,+i,kg.jarak,tanda).map(ubah);
    buat("path",{d:"M"+pts.map(q=>q.x+","+q.y).join(" L"),fill:"none",
      stroke:"#2563eb","stroke-width":1.8,"stroke-dasharray":"7 5"},svg);});}

/* snap antar garis beda layer: jarak < 1 cm langsung menyatu */
function segmenTampil(L){ // semua sisi layer dalam koordinat tampil, lengkung dipecah
  const hasil=[];
  L.bentuk.forEach(b=>b.titik.forEach((t,i)=>{
    const q=b.titik[(i+1)%b.titik.length];
    const k=b.garis[i]&&b.garis[i].kontrol;
    let prev=putarGeser(t,L);
    const langkah=k?10:1;
    for(let n=1;n<=langkah;n++){
      const pos=k?diKurva(t,k,q,n/langkah):{x:t.x+(q.x-t.x)*n/langkah,y:t.y+(q.y-t.y)*n/langkah};
      const cur=putarGeser(pos,L);
      hasil.push({a:prev,b:cur});prev=cur;}}));
  return hasil;}
function koreksiSnapLayer(li){
  const L=layers[li],mine=segmenTampil(L);
  let best=null; // {d,dx,dy}
  const coba=(d,dx,dy)=>{if(d<1&&(!best||d<best.d))best={d,dx,dy};};
  layers.forEach((M,mi)=>{
    if(mi==li||M.sembunyi||mi==editLayer)return;
    const lain=segmenTampil(M);
    // titik sudut ke titik sudut
    mine.forEach(sg=>lain.forEach(sg2=>{
      [sg.a].forEach(a=>[sg2.a].forEach(b=>{
        const d=jarak(a,b);if(d>0.001)coba(d,b.x-a.x,b.y-a.y);}));}));
    // garis sejajar yang tumpang tindih: rapatkan tegak lurusnya
    mine.forEach(sg=>{
      const dx=sg.b.x-sg.a.x,dy=sg.b.y-sg.a.y,lm=Math.hypot(dx,dy);
      if(lm<0.3)return;
      const ux=dx/lm,uy=dy/lm;
      lain.forEach(sg2=>{
        const ex=sg2.b.x-sg2.a.x,ey=sg2.b.y-sg2.a.y,ln=Math.hypot(ex,ey);
        if(ln<0.3)return;
        if(Math.abs(ux*ey/ln-uy*ex/ln)>0.26)return; // tidak sejajar
        const t1=(sg2.a.x-sg.a.x)*ux+(sg2.a.y-sg.a.y)*uy;
        const t2=(sg2.b.x-sg.a.x)*ux+(sg2.b.y-sg.a.y)*uy;
        const tumpang=Math.min(lm,Math.max(t1,t2))-Math.max(0,Math.min(t1,t2));
        if(tumpang<0.5)return;
        const d=(sg2.a.x-sg.a.x)*(-uy)+(sg2.a.y-sg.a.y)*ux; // jarak tegak lurus bertanda
        if(Math.abs(d)>0.001&&Math.abs(d)<1)coba(Math.abs(d),-uy*d,ux*d);});});});
  return best;}
function titikSnapGarisLain(p){ // titik yang diseret nempel ke garis layer lain < 1 cm
  let best=null;
  layers.forEach((M,mi)=>{
    if(M.sembunyi||mi==editLayer)return;
    segmenTampil(M).forEach(sg=>{
      const dx=sg.b.x-sg.a.x,dy=sg.b.y-sg.a.y,L2=dx*dx+dy*dy||1;
      let t=((p.x-sg.a.x)*dx+(p.y-sg.a.y)*dy)/L2;t=Math.max(0,Math.min(1,t));
      const q={x:sg.a.x+dx*t,y:sg.a.y+dy*t},d=jarak(p,q);
      if(d<1&&(!best||d<best.d))best={d,q};});});
  return best?best.q:null;}
function gambar(){const svg=$("canvas");svg.innerHTML="";
  layers.forEach((L,li)=>{if(L.sembunyi)return;
    if(li==editLayer){ // potongan lain tetap kelihatan samar pas potongan pertama diedit
      L.bentuk.slice(1).forEach(b=>{
        buat("path",{d:jalur(b.titik,b.garis,t=>px(putarGeser(t,L))),fill:L.warna,
          stroke:"#b83a2e","stroke-width":1.4,"stroke-dasharray":"6 4",opacity:.35},svg);});
      return;}
    L.bentuk.forEach((b,bi)=>{
      gambarKampuh(svg,b,t=>px(putarGeser(t,L)));gambarLapisan(svg,b,t=>px(putarGeser(t,L)));
      buat("path",{d:jalur(b.titik,b.garis,t=>px(putarGeser(t,L))),fill:L.warna,
        stroke:"#22304a","stroke-width":1.6,opacity:.55,"data-layer":li,
        style:L.kunci?"default":"cursor:move"},svg);
      if(alat=="kampuh"||alat=="lapisan")b.titik.forEach((p,i)=>{
        const q=b.titik[(i+1)%b.titik.length];
        const d=jalur([p,q],[b.garis[i]],t=>px(putarGeser(t,L))).replace("Z","");
        buat("path",{d,fill:"none",stroke:"transparent","stroke-width":26,
          "data-kampuh":li+","+bi+","+i},svg);});
      (b.titikDalam||[]).forEach(t=>{const a=px(putarGeser(t,L));
        buat("circle",{cx:a.x,cy:a.y,r:5,fill:"#1f6f6b"},svg);});
      (b.garisDalam||[]).forEach(g=>{const pts=(g.pts||[g.a,g.b]).map(q=>px(putarGeser(q,L)));
        buat("path",{d:"M"+pts.map(q=>q.x+","+q.y).join(" L"),fill:"none",stroke:"#1f6f6b","stroke-width":2},svg);});
      Object.entries(b.kupnadTitik||{}).forEach(([i,k])=>{const t=b.titik[i];if(!t)return;
        const a=px(putarGeser({x:t.x-(k.kiri||0),y:t.y},L));
        const c=px(putarGeser({x:t.x+(k.kanan||0),y:t.y},L));
        const u=px(putarGeser({x:t.x,y:t.y+(k.bawah||0)-(k.atas||0)},L));
        buat("path",{d:`M ${a.x},${a.y} L ${u.x},${u.y} L ${c.x},${c.y} Z`,
          fill:"#fffaf0",stroke:"#b83a2e","stroke-width":2},svg);
        [a,c].forEach(q=>buat("line",{x1:q.x,y1:q.y-9,x2:q.x,y2:q.y+9,
          stroke:"#b83a2e","stroke-width":2.5},svg));});});
    const t0=px(putarGeser(L.bentuk[0].titik[0],L));
    label(svg,t0.x+34,t0.y-8,L.nama+(L.kunci?" 🔒":""));
    if(alat=="pilih"&&!titik.length&&li==layerAktif&&!L.kunci){
      const pusat=pusatLayer(L),c=px(putarGeser(pusat,L));
      const radius=Math.max(...L.bentuk.flatMap(b=>b.titik.map(q=>jarak(pusat,q))))+2.5;
      const hp=px(putarGeser({x:pusat.x,y:pusat.y-radius},L));
      buat("line",{x1:c.x,y1:c.y,x2:hp.x,y2:hp.y,stroke:"#22304a","stroke-dasharray":"4 4"},svg);
      buat("circle",{cx:hp.x,cy:hp.y,r:30,fill:"transparent","data-putar":li},svg);
      buat("circle",{cx:hp.x,cy:hp.y,r:15,fill:"#b83a2e",stroke:"#fff","stroke-width":2,"data-putar":li},svg);
      const tp=buat("text",{x:hp.x,y:hp.y+6,"font-size":16,fill:"#fff","text-anchor":"middle","data-putar":li},svg);
      tp.textContent="↻";
      buat("circle",{cx:c.x,cy:c.y,r:30,fill:"transparent","data-layer":li},svg);
      buat("circle",{cx:c.x,cy:c.y,r:14,fill:"#22304a",stroke:"#fff","stroke-width":2,"data-layer":li},svg);
      const t=buat("text",{x:c.x,y:c.y+6,"font-size":15,fill:"#fff","text-anchor":"middle","data-layer":li},svg);
      t.textContent="✥";}});
  if(!titik.length)return;
  const semua=[...titik,...titikDalam];
  const xs=semua.map(t=>t.x),ys=semua.map(t=>t.y);
  semua.forEach(t=>{ // garis bantu vertikal & horisontal
    let a=px({x:t.x,y:Math.min(...ys)}),b=px({x:t.x,y:Math.max(...ys)});
    buat("line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:"#b8a77e","stroke-dasharray":"5 5",opacity:.6},svg);
    a=px({x:Math.min(...xs),y:t.y});b=px({x:Math.max(...xs),y:t.y});
    buat("line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:"#b8a77e","stroke-dasharray":"5 5",opacity:.6},svg);});
  buat("path",{d:jalur(titik,garis,px),fill:"#f4c9a8",stroke:"none","fill-opacity":.55},svg);
  titik.forEach((p,i)=>{const q=titik[(i+1)%titik.length];
    const d=jalur([p,q],[garis[i]],px).replace("Z","");
    buat("path",{d,fill:"none",stroke:i==garisDipilih?"#b83a2e":"#22304a",
      "stroke-width":i==garisDipilih?3:1.6,"data-garis":i},svg);
    buat("path",{d,fill:"none",stroke:"transparent","stroke-width":24,"data-garis":i},svg);});
  gambarKampuh(svg,{titik,garis,kampuhGaris},px);gambarLapisan(svg,{titik,garis,lapisanGaris},px);
  Object.entries(kupnadTitik).forEach(([i,k])=>{const t=titik[i];if(!t)return;
    const a=px({x:t.x-(k.kiri||0),y:t.y}),b=px({x:t.x+(k.kanan||0),y:t.y});
    const u=px({x:t.x,y:t.y+(k.bawah||0)-(k.atas||0)});
    buat("path",{d:`M ${a.x},${a.y} L ${u.x},${u.y} L ${b.x},${b.y} Z`,
      fill:"#fffaf0",stroke:"#b83a2e","stroke-width":2},svg);
    [a,b].forEach(q=>buat("line",{x1:q.x,y1:q.y-9,x2:q.x,y2:q.y+9,stroke:"#b83a2e","stroke-width":2.5},svg));});
  if(garisDipilih>=0){const i=garisDipilih,a=titik[i],b=titik[(i+1)%titik.length];
    const k=kontrol(i,a,b),tengah=px(diKurva(a,k,b,.5));
    label(svg,tengah.x,tengah.y-14,f1(panjangLengkung(i))+" cm");
    if(alat=="lengkung"){const kp=px(k);
      buat("line",{x1:px(a).x,y1:px(a).y,x2:kp.x,y2:kp.y,stroke:"#1f6f6b","stroke-dasharray":"4 4"},svg);
      buat("line",{x1:kp.x,y1:kp.y,x2:px(b).x,y2:px(b).y,stroke:"#1f6f6b","stroke-dasharray":"4 4"},svg);
      if(awalDrag){const aw=px(awalDrag);
        buat("circle",{cx:aw.x,cy:aw.y,r:5,fill:"none",stroke:"#5b6577","stroke-width":2},svg);
        label(svg,(aw.x+kp.x)/2,(aw.y+kp.y)/2-10,"drag "+f1(jarak(awalDrag,k))+" cm");}
      buat("circle",{cx:kp.x,cy:kp.y,r:26,fill:"transparent","data-lengkung":i},svg);
      buat("circle",{cx:kp.x,cy:kp.y,r:13,fill:"#1f6f6b",stroke:"#fff","stroke-width":2,"data-lengkung":i},svg);}}
  if(titikDipilih>=0&&jenisTitik=="garis"){const n=titik.length,i=titikDipilih;
    const kiri=titik[(i-1+n)%n],kanan=titik[(i+1)%n];
    label(svg,px({x:(kiri.x+titik[i].x)/2,y:(kiri.y+titik[i].y)/2}).x,
      px({x:0,y:(kiri.y+titik[i].y)/2}).y-12,f1(jarak(kiri,titik[i])));
    label(svg,px({x:(titik[i].x+kanan.x)/2,y:0}).x,
      px({x:0,y:(titik[i].y+kanan.y)/2}).y-12,f1(jarak(titik[i],kanan)));}
  garisDalam.forEach((g,i)=>{const pts=(g.pts||[g.a,g.b]).map(px);
    const d="M"+pts.map(q=>q.x+","+q.y).join(" L");
    buat("path",{d,fill:"none",stroke:garisDitandai.has(i)?"#e07b1f":i==garisDalamDipilih?"#b83a2e":"#1f6f6b",
      "stroke-width":garisDitandai.has(i)||i==garisDalamDipilih?4.5:2.5,"data-garisdalam":i},svg);
    buat("path",{d,fill:"none",stroke:"transparent","stroke-width":26,"data-garisdalam":i},svg);
    const m=pts[Math.floor(pts.length/2)];
    label(svg,m.x,m.y-8,(garisDitandai.has(i)?"✓ ":"")+f1(panjangGarisDalam(g))+" cm");});
  titik.forEach((p,i)=>{const a=px(p);
    buat("circle",{cx:a.x,cy:a.y,r:jenisTitik=="garis"&&i==titikDipilih?9:7,
      fill:jenisTitik=="garis"&&i==titikDipilih?"#b83a2e":"#fff",
      stroke:"#b83a2e","stroke-width":2,"data-titik":i},svg);});
  if(alat=="pilih"&&!titik.length)layers.forEach((L,li)=>{if(L.sembunyi||L.kunci||li!=layerAktif)return;
    const c=px(putarGeser(pusatLayer(L),L));
    buat("circle",{cx:c.x,cy:c.y,r:26,fill:"transparent","data-layer":li},svg);
    buat("circle",{cx:c.x,cy:c.y,r:12,fill:"#22304a",stroke:"#fff","stroke-width":2,"data-layer":li},svg);
    const t=buat("text",{x:c.x,y:c.y+5,"font-size":13,fill:"#fff","text-anchor":"middle","data-layer":li},svg);
    t.textContent="✥";
    const pusat=pusatLayer(L);
    const radius=Math.max(...L.bentuk.flatMap(b=>b.titik.map(q=>jarak(pusat,q))))+2.5;
    const hp=px(putarGeser({x:pusat.x,y:pusat.y-radius},L));
    buat("line",{x1:c.x,y1:c.y,x2:hp.x,y2:hp.y,stroke:"#22304a","stroke-dasharray":"4 4"},svg);
    buat("circle",{cx:hp.x,cy:hp.y,r:26,fill:"transparent","data-putar":li},svg);
    buat("circle",{cx:hp.x,cy:hp.y,r:13,fill:"#b83a2e",stroke:"#fff","stroke-width":2,"data-putar":li},svg);
    const tp=buat("text",{x:hp.x,y:hp.y+5,"font-size":14,fill:"#fff","text-anchor":"middle","data-putar":li},svg);
    tp.textContent="↻";});
  titikDalam.forEach((p,i)=>{const a=px(p);
    buat("circle",{cx:a.x,cy:a.y,r:jenisTitik=="dalam"&&i==titikDipilih?9:7,
      fill:"#1f6f6b",stroke:"#fff","stroke-width":2,"data-dalam":i},svg);});
  // garis + titik berjalan tampil di atas penggaris
  overlay.innerHTML="";
  garisDalam.forEach((g,i)=>{const pts=(g.pts||[g.a,g.b]).map(px);
    buat("path",{d:"M"+pts.map(q=>q.x+","+q.y).join(" L"),fill:"none",
      stroke:garisDitandai.has(i)?"#e07b1f":i==garisDalamDipilih?"#b83a2e":"#1f6f6b",
      "stroke-width":garisDitandai.has(i)||i==garisDalamDipilih?4:2.5},overlay);});
  if(seretGaris){const a=px(seretGaris.a),b=px(seretGaris.b);
    buat("circle",{cx:a.x,cy:a.y,r:4.5,fill:"#b83a2e",stroke:"#fff","stroke-width":1.5},overlay);
    buat("circle",{cx:b.x,cy:b.y,r:4.5,fill:"#1f6f6b",stroke:"#fff","stroke-width":1.5},overlay);}}

/* bar */

/* Canvas364 - sentuh.js: bar titik/garis, pointer canvas, kupnad, hapus titik */
function bukaBar(mode){modeBar=mode;$("barPersegi").hidden=true;$("bar").hidden=false;
  ["barKiri","barKanan","barAtas","barBawah"].forEach(id=>$(id).value="");
  if(mode=="kupnad"){$("judulBar").textContent="Kupnad Titik "+(titikDipilih+1);
    $("keteranganBar").textContent="← → lebar dari titik, ↑ ↓ panjangnya. Satu arah saja? Yang lain kosongkan.";
    const k=kupnadTitik[titikDipilih];
    if(k){$("barKiri").value=k.kiri||"";$("barKanan").value=k.kanan||"";
      $("barAtas").value=k.atas||"";$("barBawah").value=k.bawah||"";}return;}
  $("judulBar").textContent="Titik "+(titikDipilih+1);
  const t=(jenisTitik=="dalam"?titikDalam:titik)[titikDipilih];
  const xs=titik.map(p=>p.x),ys=titik.map(p=>p.y);
  acuanBar={minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys),
    atas:t.y-Math.min(...ys),bawah:Math.max(...ys)-t.y};
  if(jenisTitik=="garis"){const n=titik.length;
    acuanBar.prev={...titik[(titikDipilih-1+n)%n]};
    acuanBar.next={...titik[(titikDipilih+1)%n]};
    acuanBar.kiri=jarak(acuanBar.prev,t);acuanBar.kanan=jarak(t,acuanBar.next);
    $("keteranganBar").textContent="← ke titik sebelumnya, → ke sesudahnya, diukur mengikuti garisnya termasuk garis miring. ↑ ↓ ke titik paling atas/bawah.";
  }else{acuanBar.kiri=t.x-acuanBar.minX;acuanBar.kanan=acuanBar.maxX-t.x;
    $("keteranganBar").textContent="Ukuran ke titik paling kiri, kanan, atas, bawah. Ubah yang diinginkan.";}
  $("barKiri").value=acuanBar.kiri.toFixed(1);$("barKanan").value=acuanBar.kanan.toFixed(1);
  $("barAtas").value=acuanBar.atas.toFixed(1);$("barBawah").value=acuanBar.bawah.toFixed(1);}
function tutupBar(){$("bar").hidden=true;modeBar=null;}
const nilai=id=>$(id).value===""?0:+$(id).value;
function terapkanBar(){if(titikDipilih>=0)simpanRiwayat();if(titikDipilih<0){tutupBar();return;}
  const kiri=nilai("barKiri"),kanan=nilai("barKanan"),atas=nilai("barAtas"),bawah=nilai("barBawah");
  if(modeBar=="kupnad"){kupnadTitik[titikDipilih]={kiri,kanan,atas,bawah};
    keterangan(`Kupnad: ← ${f1(kiri)} → ${f1(kanan)} ↑ ${f1(atas)} ↓ ${f1(bawah)} cm.`);}
  else{const t=(jenisTitik=="dalam"?titikDalam:titik)[titikDipilih];
    if(jenisTitik=="garis"&&Math.abs(kiri-acuanBar.kiri)>.001){
      const a={x:t.x-acuanBar.prev.x,y:t.y-acuanBar.prev.y},L=Math.hypot(a.x,a.y)||1;
      t.x=acuanBar.prev.x+a.x/L*kiri;t.y=acuanBar.prev.y+a.y/L*kiri;}
    else if(jenisTitik=="garis"&&Math.abs(kanan-acuanBar.kanan)>.001){
      const a={x:t.x-acuanBar.next.x,y:t.y-acuanBar.next.y},L=Math.hypot(a.x,a.y)||1;
      t.x=acuanBar.next.x+a.x/L*kanan;t.y=acuanBar.next.y+a.y/L*kanan;}
    else if(jenisTitik=="dalam"){
      if(Math.abs(kiri-acuanBar.kiri)>.001)t.x=acuanBar.minX+kiri;
      else if(Math.abs(kanan-acuanBar.kanan)>.001)t.x=acuanBar.maxX-kanan;}
    if(Math.abs(atas-acuanBar.atas)>.001)t.y=acuanBar.minY+atas;
    else if(Math.abs(bawah-acuanBar.bawah)>.001)t.y=acuanBar.maxY-bawah;
    keterangan("Titik diatur.");}
  tutupBar();gambar();}

/* klik & drag */
function posisi(e){const r=$("canvas").getBoundingClientRect();
  return{x:pusatView.x-210/zoom+(e.clientX-r.left)/r.width*420/zoom,
         y:pusatView.y-230/zoom+(e.clientY-r.top)/r.height*460/zoom};}
function titikDiGaris(p,i){const a=titik[i],b=titik[(i+1)%titik.length];
  const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy||1;
  let t=Math.min(.95,Math.max(.05,((p.x-a.x)*dx+(p.y-a.y)*dy)/L2));
  return{x:a.x+dx*t,y:a.y+dy*t};}
function proyeksiTepi(e,p){ // titik terdekat di tepi + jarak busur s dari ujung tepi
  let best={jarak:1e9,s:0,titik:e[0]},s=0;
  for(let i=1;i<e.length;i++){const a=e[i-1],b=e[i],dx=b.x-a.x,dy=b.y-a.y;
    const L=Math.hypot(dx,dy),t=L?Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy)/(L*L))):0;
    const q={x:a.x+dx*t,y:a.y+dy*t},d=jarak(p,q);
    if(d<best.jarak)best={jarak:d,s:s+L*t,titik:q}; s+=L;}
  return best;}
function potongTepi(e,s0,s1){ // ambil potongan tepi dari s0 ke s1
  if(s0>s1)[s0,s1]=[s1,s0];
  const pts=[];let s=0;
  for(let i=1;i<e.length;i++){const a=e[i-1],b=e[i],L=jarak(a,b);
    if(s+L>=s0&&s<=s1){
      const t0=Math.min(1,Math.max(0,(s0-s)/L)),t1=Math.min(1,Math.max(0,(s1-s)/L));
      if(!pts.length)pts.push({x:a.x+(b.x-a.x)*t0,y:a.y+(b.y-a.y)*t0});
      pts.push({x:a.x+(b.x-a.x)*t1,y:a.y+(b.y-a.y)*t1});}
    s+=L;}
  return pts.length>1?pts:[e[0],e[0]];}
$("canvas").addEventListener("pointerdown",e=>{
  if(sisaCubit&&jariAktif.size==0)sisaCubit=false;
  jariAktif.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(sisaCubit)return;
  if(jariAktif.size==2){
    const [a,b]=[...jariAktif.values()];
    cubitAwal={jarak:Math.hypot(b.x-a.x,b.y-a.y),zoom}; sisaCubit=true; seretGaris=null;
    seret=seretLayer=seretPutar=seretLengkung=seretPan=null;
    if(riwayat.length&&riwayat[riwayat.length-1]===snapshot())riwayat.pop();
    return;}
  if(alat!="kupnad")simpanRiwayat();
  try{$("canvas").setPointerCapture(e.pointerId);}catch(_){}
  const p=cm(posisi(e));
  if(alat=="garis"){
    const snap=q=>{const d=[...titik,...titikDalam].find(t=>jarak(t,q)<1.5);return d?{...d}:q;};
    const tepi=window.__tepiPenggaris&&window.__tepiPenggaris();
    if(tepi&&tepi.length){
      // pilih tepi paling dekat dari titik usap, sejauh apa pun usapnya
      let best=null;
      tepi.forEach(e=>{const pr=proyeksiTepi(e,p);
        if(!best||pr.jarak<best.pr.jarak)best={e,pr};});
      seretGaris={tepi:best.e,s0:best.pr.s,a:best.pr.titik,b:best.pr.titik,pts:[best.pr.titik]};
      keterangan("Nempel tepi penggaris. Drag sepanjang tepinya, lepas untuk jadi.");
    }else{
      seretGaris={a:snap(p),b:snap(p),snap};}
    garisDalam.push(seretGaris);gambar();return;}
  const elGD=e.target.closest("[data-garisdalam]");
  if(elGD&&(alat=="pilih"||alat=="lengkung")){
    const gi=+elGD.dataset.garisdalam;garisDalamDipilih=gi;
    titikDipilih=garisDipilih=-1;
    tekanLama={i:gi,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
      if(garisDitandai.has(gi))garisDitandai.delete(gi);else garisDitandai.add(gi);
      tekanLama=null;gambar();
      keterangan(garisDitandai.size+" garis ditandai. Tekan lama lagi buat lepas tanda, ✂ Cut buat potong semuanya sekaligus.");
    },500)};
    keterangan(alat=="lengkung"
      ?"Drag garis ini buat melengkungkannya. Tekan lama buat menandai."
      :"Garis dipilih: "+f1(panjangGarisDalam(garisDalam[gi]))+" cm. Tekan lama buat menandai, ✂ Cut buat memotong.");
    gambar();return;}
  const elPutar=e.target.closest("[data-putar]");
  if(elPutar){const li=+elPutar.dataset.putar,L=layers[li];
    const c=putarGeser(pusatLayer(L),L);
    seretPutar={i:li,pusat:c,sudutAwal:L.sudut||0,arahAwal:Math.atan2(p.y-c.y,p.x-c.x)};
    keterangan(`Memutar layer "${L.nama}": ${Math.round(L.sudut||0)}°`);return;}
  const elL=e.target.closest("[data-lengkung]");
  if(elL){seretLengkung=+elL.dataset.lengkung;
    awalDrag={...kontrol(seretLengkung,titik[seretLengkung],titik[(seretLengkung+1)%titik.length])};
    gambar();return;}
  const elD=e.target.closest("[data-dalam]");
  if(elD){garisDalamDipilih=-1;jenisTitik="dalam";titikDipilih=+elD.dataset.dalam;garisDipilih=-1;seret=titikDipilih;
    if(alat=="pilih")tutupBar();else bukaBar("titik");gambar();return;}
  const elT=e.target.closest("[data-titik]");
  if(elT){garisDalamDipilih=-1;jenisTitik="garis";titikDipilih=+elT.dataset.titik;garisDipilih=-1;
    if(alat=="kupnad")bukaBar("kupnad");
    else{seret=titikDipilih; if(alat=="pilih")tutupBar();else bukaBar("titik");}
    gambar();return;}
  const elK=e.target.closest("[data-kampuh]");
  if(elK&&(alat=="kampuh"||alat=="lapisan")){
    const [li,bi,i]=elK.dataset.kampuh.split(",").map(Number);
    const b=layers[li].bentuk[bi];
    const nama=alat=="lapisan"?"Lapisan":"Kampuh";
    if(alat=="lapisan")b.lapisanGaris=b.lapisanGaris||{};else b.kampuhGaris=b.kampuhGaris||{};
    garisDipilih=-1;
    bukaBarKampuh(alat=="lapisan"?b.lapisanGaris:b.kampuhGaris,i,"putus",nama);
    keterangan("Atur jarak "+nama.toLowerCase()+" garis ini di bar kanan atas.");return;}
  const elLayer=e.target.closest("[data-layer]");
  if(elLayer&&alat=="pilih"&&!titik.length){const li=+elLayer.dataset.layer;
    if(layers[li].kunci){keterangan(`Layer "${layers[li].nama}" terkunci.`);return;}
    seretLayer={i:li,awal:p,geserAwal:{...layers[li].geser}};
    keterangan(`Layer "${layers[li].nama}" — drag untuk memindah.`);return;}
  if(alat=="pilih"&&!titik.length){
    for(let li=layers.length-1;li>=0;li--){const L=layers[li];
      if(li!=layerAktif)continue;
      if(L.sembunyi)continue;
      const kena=L.bentuk.some(b=>{const pts=b.titik.map(t=>putarGeser(t,L));
        let dalam=false;
        pts.forEach((a,i)=>{const c=pts[(i+1)%pts.length];
          if((a.y>p.y)!==(c.y>p.y)&&p.x<(c.x-a.x)*(p.y-a.y)/(c.y-a.y)+a.x)dalam=!dalam;});
        return dalam;});
      if(kena){if(L.kunci){keterangan(`Layer "${L.nama}" terkunci.`);return;}
        seretLayer={i:li,awal:p,geserAwal:{...L.geser}};
        keterangan(`Layer "${L.nama}" — drag untuk memindah.`);return;}}}
  const elG=e.target.closest("[data-garis]");
  if(elG){garisDalamDipilih=-1;const i=+elG.dataset.garis;
    if(alat=="titik"){jenisTitik="garis";geserKunciKupnad(i+1,1);titik.splice(i+1,0,titikDiGaris(p,i));
      garis.splice(i+1,0,{});titikDipilih=i+1;garisDipilih=-1;bukaBar("titik");}
    else if(alat=="kampuh"||alat=="lapisan"){garisDipilih=i;titikDipilih=-1;
      const nama=alat=="lapisan"?"Lapisan":"Kampuh";
      bukaBarKampuh(alat=="lapisan"?lapisanGaris:kampuhGaris,i,"putus",nama);
      keterangan("Atur jarak "+nama.toLowerCase()+" garis ini di bar kanan atas.");}
    else{garisDipilih=i;titikDipilih=-1;awalDrag=null;
      if(alat=="lengkung"){awalDrag={...kontrol(i,titik[i],titik[(i+1)%titik.length])};
        garis[i].kontrol={...p};seretLengkung=i;}
      keterangan(`Garis ${i+1}: ${f1(panjangLengkung(i))} cm.`);}
    gambar();return;}
  if(alat=="pilih"&&zoom>1){
    seretPan={x:e.clientX,y:e.clientY,pusat:{...pusatView}};return;}
  if(alat=="titik"&&titik.length){titikDalam.push({...p});jenisTitik="dalam";
    titikDipilih=titikDalam.length-1;garisDipilih=-1;bukaBar("titik");
    keterangan("Titik di dalam pola.");gambar();}});
$("canvas").addEventListener("pointermove",e=>{
  if(jariAktif.has(e.pointerId))jariAktif.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(cubitAwal&&jariAktif.size==2){
    const [a,b]=[...jariAktif.values()];
    zoom=Math.min(5,Math.max(0.5,
      cubitAwal.zoom*Math.hypot(b.x-a.x,b.y-a.y)/cubitAwal.jarak));
    terapkanZoom();return;}
  const p=cm(posisi(e));
  if(seretGaris){
    if(seretGaris.tepi){
      const pr=proyeksiTepi(seretGaris.tepi,p);
      seretGaris.pts=potongTepi(seretGaris.tepi,seretGaris.s0,pr.s);
      seretGaris.a=seretGaris.pts[0];seretGaris.b=seretGaris.pts[seretGaris.pts.length-1];
    }else seretGaris.b=seretGaris.snap(p);
    keterangan("Garis "+f1(panjangGarisDalam(seretGaris))+" cm. Lepas jari untuk jadi.");gambar();return;}
  if(seretPan){const r=$("canvas").getBoundingClientRect();
    pusatView={x:seretPan.pusat.x-(e.clientX-seretPan.x)/r.width*420/zoom,
               y:seretPan.pusat.y-(e.clientY-seretPan.y)/r.height*460/zoom};
    terapkanZoom();return;}
  if(seretPutar){const L=layers[seretPutar.i];
    const arah=Math.atan2(p.y-seretPutar.pusat.y,p.x-seretPutar.pusat.x);
    L.sudut=Math.round(seretPutar.sudutAwal+(arah-seretPutar.arahAwal)*180/Math.PI);
    keterangan(`Memutar layer "${L.nama}": ${L.sudut}°`);gambar();return;}
  if(tekanLama&&Math.hypot(e.clientX-tekanLama.x,e.clientY-tekanLama.y)>9){
    clearTimeout(tekanLama.timer);
    if(alat=="lengkung"){const g=garisDalam[tekanLama.i],q=g.pts||[g.a,g.b];
      seretLengkungDalam={i:tekanLama.i,a:{...q[0]},b:{...q[q.length-1]}};}
    tekanLama=null;}
  if(seretLengkungDalam){const {i,a,b}=seretLengkungDalam;
    const k={x:2*p.x-(a.x+b.x)/2,y:2*p.y-(a.y+b.y)/2};
    garisDalam[i].pts=Array.from({length:17},(_,n)=>{const t=n/16;
      return{x:(1-t)*(1-t)*a.x+2*(1-t)*t*k.x+t*t*b.x,
             y:(1-t)*(1-t)*a.y+2*(1-t)*t*k.y+t*t*b.y};});
    garisDalam[i].a=a;garisDalam[i].b=b;
    keterangan("Garis dilengkungkan: "+f1(panjangGarisDalam(garisDalam[i]))+" cm.");
    gambar();return;}
  if(seretLengkung!==null){garis[seretLengkung].kontrol=p;
    keterangan(`Garis lengkung ${f1(panjangLengkung(seretLengkung))} cm, drag ${f1(jarak(awalDrag,p))} cm dari titik awal.`);
    gambar();return;}
  if(seretLayer){const L=layers[seretLayer.i];
    L.geser={x:seretLayer.geserAwal.x+p.x-seretLayer.awal.x,
             y:seretLayer.geserAwal.y+p.y-seretLayer.awal.y};
    const k=koreksiSnapLayer(seretLayer.i);
    if(k){L.geser.x+=k.dx;L.geser.y+=k.dy;
      keterangan("Nempel ke garis layer sebelah. Tarik lebih dari 1 cm buat lepas.");}
    gambar();return;}
  if(seret===null)return;
  const semua=[...titik.map((t,i)=>({t,jenis:"garis",i})),
               ...titikDalam.map((t,i)=>({t,jenis:"dalam",i}))]
    .filter(x=>!(x.jenis==jenisTitik&&x.i==seret));
  const dekat=semua.find(x=>jarak(x.t,p)<1.2);
  const snapGaris=dekat?null:titikSnapGarisLain(p);
  (jenisTitik=="dalam"?titikDalam:titik)[seret]=dekat?{...dekat.t}:(snapGaris||p);
  if(dekat)keterangan("Nempel ke titik itu. Lepas jari, jadi satu titik.");
  else if(snapGaris)keterangan("Nempel ke garis layer sebelah.");
  gambar();});
function lepasJari(e){
  jariAktif.delete(e.pointerId);
  if(jariAktif.size==0)sisaCubit=false;
  if(jariAktif.size<2)cubitAwal=null;
  seretPan=null;
  if(seretGaris){if(panjangGarisDalam(seretGaris)<0.5){garisDalam.pop();keterangan("Garisnya kependekan, drag lebih jauh.");}
    else keterangan("Garis jadi: "+f1(panjangGarisDalam(seretGaris))+" cm.");
    delete seretGaris.snap;delete seretGaris.tepi;delete seretGaris.s0;seretGaris=null;
    garisDalamDipilih=garisDalam.length-1;gambar();}
  if(riwayat.length&&riwayat[riwayat.length-1]===snapshot())riwayat.pop();
  if(alat=="pilih"&&jenisTitik=="garis"&&seret!==null&&titik[seret]){
    const t=titik[seret];
    const iDalam=titikDalam.findIndex(q=>jarak(t,q)<0.01);
    const iLain=titik.findIndex((q,i)=>i!=seret&&jarak(t,q)<0.01);
    if(iDalam>=0){titikDalam.splice(iDalam,1);
      keterangan("Jadi satu titik.");gambar();}
    else if(iLain>=0&&titik.length>3){
      geserKunciKupnad(seret,-1);titik.splice(seret,1);garis.splice(seret,1);
      titikDipilih=-1;keterangan("Jadi satu titik.");gambar();}}
  if(alat=="pilih"&&jenisTitik=="dalam"&&seret!==null&&titikDalam[seret]){
    const t=titikDalam[seret];
    const dekat=[...titik,...titikDalam.filter((_,i)=>i!=seret)].find(q=>jarak(t,q)<0.8);
    if(dekat){titikDalam.splice(seret,1);titikDipilih=-1;
      keterangan("Titik dalam menyatu dengan titik itu.");gambar();}}
  if(seretPutar)tampilLayer();if(tekanLama){clearTimeout(tekanLama.timer);tekanLama=null;} seretLengkungDalam=null;
  seret=null;seretLengkung=null;seretLayer=null;seretPutar=null;}
addEventListener("pointerup",lepasJari);
addEventListener("pointercancel",lepasJari);
function geserKunciKupnad(mulai, delta){
  const baru={};
  Object.entries(kupnadTitik).forEach(([i,k])=>{
    i=+i; if(delta<0 && i==mulai) return; // titiknya dihapus, kupnadnya ikut
    baru[i>=mulai?i+delta:i]=k;});
  kupnadTitik=baru;}
function hapusTitik(){simpanRiwayat();
  if(garisDalamDipilih>=0&&garisDalam[garisDalamDipilih]){
    garisDalam.splice(garisDalamDipilih,1);garisDitandai.clear();garisDalamDipilih=-1;
    tutupBar();gambar();keterangan("Garis dihapus.");return;}
  if(jenisTitik=="dalam"&&titikDipilih>=0){titikDalam.splice(titikDipilih,1);}
  else if(titikDipilih>=0&&titik.length>3){geserKunciKupnad(titikDipilih,-1);titik.splice(titikDipilih,1);garis.splice(titikDipilih,1);}
  else{keterangan("Klik titik atau garisnya dulu.");return;}
  titikDipilih=-1;tutupBar();gambar();keterangan("Titik dihapus.");}

let tahanUnduh=false,fileTerakhir=null;
