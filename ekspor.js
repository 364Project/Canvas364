/* Canvas364 - ekspor.js v1
   Semua urusan ekspor di file ini: PDF 1:1, DXF, SVG, Print, preview.
   Revisi ekspor cukup edit file ini, index.html tidak perlu disentuh.
   Butuh dari index.html: titik, garis, titikDalam, kupnadTitik, layers,
   editLayer, putarGeser, jalur, kampuhOutline, unduh, keterangan, f1, $ */
const VERSI_EKSPOR="ekspor v1";
if(document.getElementById("versiEkspor"))document.getElementById("versiEkspor").textContent="("+VERSI_EKSPOR+")";

/* ekspor header Canvas364: PDF 1:1, DXF, SVG
   semua ikut: pola, kampuh putus-putus, kupnad, titik dalam, nama layer */
function bentukEkspor(){const h=[];
  if(titik.length)h.push({nama:$("judulPola").value,warna:"#f4c9a8",kampuh:0,
    geser:{x:0,y:0},sudut:0,bentuk:[{titik,garis,titikDalam,kupnadTitik}]});
  layers.filter(L=>!L.sembunyi&&layers.indexOf(L)!=editLayer).forEach(L=>h.push(L));
  return h;}
function segmenBentuk(b,L){ // tiap sisi: garis lurus atau lengkung, sudah diputar/digeser
  return b.titik.map((p,i)=>{const q=b.titik[(i+1)%b.titik.length];
    return{a:putarGeser(p,L),b:putarGeser(q,L),
      k:b.garis[i]&&b.garis[i].kontrol?putarGeser(b.garis[i].kontrol,L):null};});}
function kupnadEkspor(b,L){
  return Object.entries(b.kupnadTitik||{}).map(([i,k])=>{
    const t=b.titik[i];if(!t)return null;
    return[putarGeser({x:t.x-(k.kiri||0),y:t.y},L),
           putarGeser({x:t.x,y:t.y+(k.bawah||0)-(k.atas||0)},L),
           putarGeser({x:t.x+(k.kanan||0),y:t.y},L)];}).filter(Boolean);}
function batasEkspor(ls){
  const pts=ls.flatMap(L=>L.bentuk.flatMap(b=>[
    ...b.titik.map(t=>putarGeser(t,L)),
    ...(L.kampuh?kampuhOutline(b,L.kampuh).map(t=>putarGeser(t,L)):[])]));
  if(!pts.length)return{minX:0,minY:-3,maxX:10,maxY:10};
  return{minX:Math.min(...pts.map(p=>p.x))-1,minY:Math.min(...pts.map(p=>p.y))-3.5,
         maxX:Math.max(...pts.map(p=>p.x))+1,maxY:Math.max(...pts.map(p=>p.y))+1};}
function jalurSegmen(seg,ubah){let d="";
  seg.forEach((s,i)=>{const a=ubah(s.a),b=ubah(s.b);
    if(i==0)d+=`M ${a.x.toFixed(3)},${a.y.toFixed(3)} `;
    if(s.k){const k=ubah(s.k);d+=`Q ${k.x.toFixed(3)},${k.y.toFixed(3)} ${b.x.toFixed(3)},${b.y.toFixed(3)} `;}
    else d+=`L ${b.x.toFixed(3)},${b.y.toFixed(3)} `;});
  return d+"Z";}
const amanTeks=t=>String(t).replace(/[<>&"]/g,"");
function svgEkspor(){const ls=bentukEkspor(),bt=batasEkspor(ls);
  let isi=`<text x="${bt.minX+1}" y="${bt.minY+1.6}" font-size="1.6" font-weight="bold" font-family="sans-serif">Canvas364</text>`+
          `<text x="${bt.minX+1}" y="${bt.minY+2.8}" font-size="1.1" font-family="sans-serif">${amanTeks($("judulPola").value)}</text>`;
  ls.forEach(L=>{isi+=`<g id="${amanTeks(L.nama)}">`;
    L.bentuk.forEach(b=>{
      if(L.kampuh>0)isi+=`<path d="${jalur(kampuhOutline(b,L.kampuh),kampuhOutline(b,L.kampuh).map(()=>({})),t=>putarGeser(t,L))}" fill="none" stroke="#b83a2e" stroke-width="0.05" stroke-dasharray="0.6 0.4"/>`;
      isi+=`<path d="${jalurSegmen(segmenBentuk(b,L),t=>t)}" fill="${L.warna}" stroke="black" stroke-width="0.05"/>`;
      kupnadEkspor(b,L).forEach(k=>{
        isi+=`<path d="M ${k[0].x},${k[0].y} L ${k[1].x},${k[1].y} L ${k[2].x},${k[2].y}" fill="none" stroke="#b83a2e" stroke-width="0.05"/>`;});
      (b.titikDalam||[]).forEach(t=>{const q=putarGeser(t,L);
        isi+=`<circle cx="${q.x}" cy="${q.y}" r="0.25" fill="#1f6f6b"/>`;});});
    const t0=putarGeser(L.bentuk[0].titik[0],L);
    isi+=`<text x="${t0.x}" y="${t0.y-0.4}" font-size="1" font-family="sans-serif">${amanTeks(L.nama)}</text></g>`;});
  const lebar=bt.maxX-bt.minX,tinggi=bt.maxY-bt.minY;
  return{svg:`<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${lebar.toFixed(2)}cm" height="${tinggi.toFixed(2)}cm" viewBox="${bt.minX} ${bt.minY} ${lebar} ${tinggi}">${isi}</svg>`,
    lebar,tinggi};}
function unduhSVG(){unduh(($("judulPola").value||"pola")+".svg",svgEkspor().svg,"image/svg+xml");
  keterangan("SVG terunduh, ukuran cm asli termasuk kampuh dan kupnad.");}
function titikSampel(seg){const pts=[];
  seg.forEach(s=>{if(s.k){for(let t=0;t<1;t+=0.05)pts.push(diKurva(s.a,s.k,s.b,t));}
    else pts.push(s.a);});
  return pts;}
function unduhDXF(){const ls=bentukEkspor();
  let d="0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1015\n9\n$INSUNITS\n70\n5\n0\nENDSEC\n"+
        "0\nSECTION\n2\nENTITIES\n"+
        `0\nTEXT\n8\nCanvas364\n10\n0\n20\n3\n40\n1.6\n1\nCanvas364 - ${amanTeks($("judulPola").value)}\n`;
  const poly=(pts,layer)=>{d+=`0\nLWPOLYLINE\n8\n${layer}\n90\n${pts.length}\n70\n1\n`;
    pts.forEach(q=>{d+=`10\n${q.x.toFixed(3)}\n20\n${(-q.y).toFixed(3)}\n`;});};
  ls.forEach(L=>L.bentuk.forEach(b=>{
    poly(titikSampel(segmenBentuk(b,L)),amanTeks(L.nama)||"Pola");
    if(L.kampuh>0)poly(kampuhOutline(b,L.kampuh).map(t=>putarGeser(t,L)),
      (amanTeks(L.nama)||"Pola")+"_Kampuh");
    kupnadEkspor(b,L).forEach(k=>poly(k,(amanTeks(L.nama)||"Pola")+"_Kupnad"));
    (b.titikDalam||[]).forEach(t=>{const q=putarGeser(t,L);
      d+=`0\nPOINT\n8\n${amanTeks(L.nama)}_Titik\n10\n${q.x.toFixed(3)}\n20\n${(-q.y).toFixed(3)}\n`;});}));
  d+="0\nENDSEC\n0\nEOF\n";
  unduh(($("judulPola").value||"pola")+".dxf",d,"application/dxf");
  keterangan("DXF terunduh, satuan cm, lengkung dan kampuh ikut, tiap pola layer sendiri.");}
function unduhPDF(){const ls=bentukEkspor(),bt=batasEkspor(ls);
  const CM=28.3465; // 1 cm dalam point PDF, ini yang bikin 1:1
  const W=(bt.maxX-bt.minX)*CM,H=(bt.maxY-bt.minY)*CM;
  const X=x=>((x-bt.minX)*CM).toFixed(2), Y=y=>((bt.maxY-y)*CM).toFixed(2);
  let c="1.4 w 0 0 0 RG\n";
  const teks=(x,y,ukuran,isi,bold)=>{
    c+=`BT /${bold?"F2":"F1"} ${ukuran} Tf 0 0 0 rg ${X(x)} ${Y(y)} Td (${isi.replace(/[()\\]/g,"")}) Tj ET\n`;};
  teks(bt.minX+1,bt.minY+1.6,42,"Canvas364",true);
  teks(bt.minX+1,bt.minY+2.8,28,amanTeks($("judulPola").value),false);
  const jalurPDF=(seg,putus)=>{
    c+=putus?"0.72 0.23 0.18 RG [17 11] 0 d\n":"0 0 0 RG [] 0 d\n";
    seg.forEach((s,i)=>{if(i==0)c+=`${X(s.a.x)} ${Y(s.a.y)} m\n`;
      if(s.k){ // lengkung kuadrat jadi kubik PDF
        const c1={x:s.a.x+2/3*(s.k.x-s.a.x),y:s.a.y+2/3*(s.k.y-s.a.y)};
        const c2={x:s.b.x+2/3*(s.k.x-s.b.x),y:s.b.y+2/3*(s.k.y-s.b.y)};
        c+=`${X(c1.x)} ${Y(c1.y)} ${X(c2.x)} ${Y(c2.y)} ${X(s.b.x)} ${Y(s.b.y)} c\n`;}
      else c+=`${X(s.b.x)} ${Y(s.b.y)} l\n`;});
    c+="h S\n";};
  ls.forEach(L=>L.bentuk.forEach(b=>{
    if(L.kampuh>0){const ko=kampuhOutline(b,L.kampuh).map(t=>putarGeser(t,L));
      jalurPDF(ko.map((q,i)=>({a:q,b:ko[(i+1)%ko.length],k:null})),true);}
    jalurPDF(segmenBentuk(b,L),false);
    kupnadEkspor(b,L).forEach(k=>{
      c+=`0.72 0.23 0.18 RG [] 0 d ${X(k[0].x)} ${Y(k[0].y)} m ${X(k[1].x)} ${Y(k[1].y)} l ${X(k[2].x)} ${Y(k[2].y)} l S\n`;});
    const t0=putarGeser(b.titik[0],L);teks(t0.x,t0.y-0.4,26,amanTeks(L.nama),false);}));
  // kotak cek skala 10 x 10 cm di pojok kiri bawah
  const sx=bt.minX+1,sy=bt.maxY-11;
  c+=`0 0 0 RG [] 0 d ${X(sx)} ${Y(sy)} m ${X(sx+10)} ${Y(sy)} l ${X(sx+10)} ${Y(sy+10)} l ${X(sx)} ${Y(sy+10)} l h S\n`;
  teks(sx,sy+10.7,22,"Cek skala: kotak ini 10 x 10 cm",false);
  const objek=[
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
    `<< /Length ${c.length} >>\nstream\n${c}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"];
  let pdf="%PDF-1.4\n";const offset=[];
  objek.forEach((o,i)=>{offset.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});
  const xref=pdf.length;
  pdf+=`xref\n0 ${objek.length+1}\n0000000000 65535 f \n`+
    offset.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+
    `trailer\n<< /Size ${objek.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  unduh(($("judulPola").value||"pola")+"_1-1.pdf",pdf,"application/pdf");
  keterangan(`PDF 1:1 terunduh, ukuran halaman ${f1(bt.maxX-bt.minX)} x ${f1(bt.maxY-bt.minY)} cm. Print skala 100%, cek kotak 10 cm-nya.`);}
function printSatuSatu(){const e=svgEkspor(),w=window.open("","_blank");
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Canvas364 - ${amanTeks($("judulPola").value)}</title><style>@page{margin:0}body{margin:0}svg{display:block}</style></head><body>`+e.svg+`<script>onload=()=>print()<\/script></body></html>`);w.document.close();
  keterangan(`Print 1:1 ukuran ${f1(e.lebar)} x ${f1(e.tinggi)} cm, pilih skala 100%.`);}

/* preview ekspor di halaman baru */
function previewEkspor(jenis){
  tahanUnduh=true;({pdf:unduhPDF,dxf:unduhDXF,svg:unduhSVG})[jenis]();tahanUnduh=false;
  if(!fileTerakhir)return;
  const url=URL.createObjectURL(new Blob([fileTerakhir.isi],{type:fileTerakhir.tipe}));
  const e=svgEkspor();
  const svgPreview=e.svg.replace(/width="[^"]*"/,'style="width:100%;height:auto;display:block;background:#fff"').replace(/height="[^"]*"/,'');
  const w=window.open("","_blank");
  if(!w){keterangan("Preview diblokir browser. Izinkan pop-up untuk halaman ini.");return;}
  w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview ${jenis.toUpperCase()} - Canvas364</title><style>*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0;background:#f4ecd9;color:#22304a}main{max-width:900px;width:100%;margin:auto;padding:10px}.card{background:#fffaf0;border:1px solid #d8c9a3;border-radius:12px;padding:12px}a.tombol{display:block;text-align:center;background:#b83a2e;color:#fff;font-weight:700;padding:15px;border-radius:10px;text-decoration:none;font-size:17px;margin:10px 0}button{width:100%;padding:14px;border:1px solid #b8a77e;border-radius:10px;background:#fff;font-size:16px}.bingkai{border:1px solid #d8c9a3;border-radius:12px;overflow:hidden;background:#fff}</style></head><body><main><div class="card"><h3>Preview ${jenis.toUpperCase()} - ${amanTeks($("judulPola").value)}</h3><p>Ukuran pola ${f1(e.lebar)} x ${f1(e.tinggi)} cm${jenis=="pdf"?" - PDF 1:1, print skala 100%, cek kotak 10 cm":""}. Kampuh putus-putus dan kupnad ikut.</p><div class="bingkai">${svgPreview}</div><a class="tombol" href="${url}" download="${fileTerakhir.nama}">Unduh ${fileTerakhir.nama}</a><button onclick="window.close()">Kembali ke Canvas</button></div></main></body></html>`);
  w.document.close();keterangan(`Preview ${jenis.toUpperCase()} dibuka di halaman baru.`);
}
