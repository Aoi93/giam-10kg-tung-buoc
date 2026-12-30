// Hình người que đơn giản. Mỗi tư thế: h=đầu, n=cổ, p=hông, e/w=khuỷu/tay, k/f=gối/chân.
// Chi thứ hai (e2,w2,k2,f2) vẽ nhạt hơn, đóng vai chi phía xa.
const P={
 stand:{h:[50,14],n:[50,25],p:[50,56],e:[50,40],w:[50,55],k:[50,76],f:[53,95]},
 plank:{h:[18,46],n:[28,52],p:[58,68],e:[28,68],w:[28,84],k:[73,76],f:[88,84],g:86},
 kneeUp:{h:[18,46],n:[28,52],p:[50,68],e:[28,68],w:[28,84],k:[72,84],f:[90,76],g:86},
 squatDown:{h:[56,28],n:[52,40],p:[32,68],e:[66,40],w:[80,40],k:[62,70],f:[54,95]},
 air:{h:[50,12],n:[50,23],p:[50,50],e:[40,12],w:[38,2],e2:[60,12],w2:[62,2],k:[50,68],f:[50,86]},
};
const EX={
 walk:{name:"Đi bộ",cue:"Lưng thẳng, vai thả lỏng, bước đều, đánh tay tự nhiên.",frames:[{h:[50,14],n:[50,25],p:[50,56],e:[58,42],w:[64,54],k:[58,76],f:[66,94],e2:[42,42],w2:[36,54],k2:[44,76],f2:[34,94]}]},
 run:{name:"Chạy",cue:"Thân hơi nghiêng về trước, tiếp đất nhẹ dưới trọng tâm, thở đều.",frames:[{h:[56,14],n:[53,26],p:[48,56],e:[62,44],w:[70,34],k:[64,66],f:[56,82],e2:[40,42],w2:[32,52],k2:[40,76],f2:[22,84]}]},
 highknees:{name:"Nâng cao gối",cue:"Nâng gối cao ngang hông, đánh tay nhịp nhàng, chạm đất bằng mũi bàn chân.",frames:[{h:[50,14],n:[50,25],p:[50,56],e:[58,42],w:[66,36],k:[50,76],f:[50,95],e2:[42,42],w2:[36,34],k2:[64,52],f2:[62,72]}]},
 squat:{name:"Squat",cue:"Đẩy hông ra sau như ngồi xuống ghế, lưng thẳng, đầu gối cùng hướng mũi chân, gót chân chạm đất.",frames:[P.stand,P.squatDown]},
 jumpsquat:{name:"Squat nhảy",cue:"Xuống squat rồi bật lên, tiếp đất nhẹ bằng mũi chân và xuống ngay squat tiếp theo.",frames:[P.squatDown,P.air]},
 lunge:{name:"Lunge",cue:"Bước một chân ra trước, hạ thấp đến khi gối trước gần vuông góc, thân thẳng đứng.",frames:[P.stand,{h:[50,22],n:[50,33],p:[50,62],e:[44,46],w:[54,54],k:[72,62],f:[72,92],k2:[38,84],f2:[24,92]}]},
 wallpush:{name:"Chống đẩy vào tường",cue:"Hai tay đặt ngang vai trên tường, người thẳng như tấm ván, gập khuỷu rồi đẩy ra.",
  frames:[{h:[68,24],n:[64,34],p:[46,68],e:[78,42],w:[90,36],k:[39,82],f:[32,96],bg:'<line x1="90" y1="8" x2="90" y2="96" stroke="#b9a98f" stroke-width="5"/>'},
          {h:[80,30],n:[76,40],p:[57,70],e:[84,46],w:[90,38],k:[48,84],f:[40,96],bg:'<line x1="90" y1="8" x2="90" y2="96" stroke="#b9a98f" stroke-width="5"/>'}]},
 incline:{name:"Chống đẩy nghiêng",cue:"Hai tay đặt trên mặt bàn vững, người thẳng một đường, hạ ngực gần mép bàn.",
  frames:[{h:[12,36],n:[22,40],p:[56,63],e:[22,49],w:[22,58],k:[73,75],f:[90,86],g:88,bg:'<rect x="6" y="58" width="30" height="6" fill="#c9b79c"/><line x1="12" y1="64" x2="12" y2="88" stroke="#c9b79c" stroke-width="4"/><line x1="30" y1="64" x2="30" y2="88" stroke="#c9b79c" stroke-width="4"/>'},
          {h:[16,50],n:[26,52],p:[58,69],e:[38,50],w:[22,58],k:[74,78],f:[90,86],g:88,bg:'<rect x="6" y="58" width="30" height="6" fill="#c9b79c"/><line x1="12" y1="64" x2="12" y2="88" stroke="#c9b79c" stroke-width="4"/><line x1="30" y1="64" x2="30" y2="88" stroke="#c9b79c" stroke-width="4"/>'}]},
 pushup:{name:"Chống đẩy",cue:"Người thẳng từ đầu đến gót, siết bụng, hạ ngực gần sát sàn, khuỷu tay chếch khoảng 45 độ.",frames:[P.plank,{h:[16,66],n:[28,70],p:[58,78],e:[42,76],w:[28,84],k:[73,82],f:[88,84],g:86}]},
 kneepush:{name:"Chống đẩy quỳ gối",cue:"Quỳ gối, người thẳng từ đầu đến gối, hạ ngực xuống rồi đẩy lên.",frames:[P.kneeUp,{h:[16,66],n:[28,70],p:[50,78],e:[42,76],w:[28,84],k:[72,84],f:[90,76],g:86}]},
 plank:{name:"Plank",cue:"Tay thẳng dưới vai, siết bụng và mông, không để hông võng hoặc nhô cao.",frames:[P.plank]},
 kneeplank:{name:"Plank quỳ gối",cue:"Giống plank nhưng đầu gối chạm sàn, giữ lưng thẳng, siết bụng.",frames:[P.kneeUp]},
 glute:{name:"Glute bridge",cue:"Nằm ngửa gập gối, đẩy hông lên đến khi vai, hông, gối thẳng hàng, siết mông rồi hạ xuống chậm.",
  frames:[{h:[8,82],n:[18,84],p:[46,84],e:[30,84],w:[42,84],k:[66,60],f:[76,84],g:86},{h:[8,82],n:[18,84],p:[44,66],e:[30,84],w:[42,84],k:[68,58],f:[76,84],g:86}]},
 birddog:{name:"Bird-dog",cue:"Quỳ chống bốn điểm, duỗi tay phải và chân trái cùng lúc rồi đổi bên, giữ lưng phẳng.",
  frames:[{h:[18,44],n:[30,52],p:[60,52],e:[30,68],w:[30,84],k:[60,84],f:[78,84],g:86},{h:[18,42],n:[30,52],p:[60,52],e:[30,68],w:[30,84],k:[60,84],f:[78,84],e2:[16,52],w2:[3,52],k2:[84,54],f2:[98,54],g:86}]},
 mountain:{name:"Mountain climber",cue:"Ở tư thế plank, kéo từng gối về phía ngực luân phiên, giữ hông thấp.",frames:[P.plank,{h:[18,46],n:[28,52],p:[58,68],e:[28,68],w:[28,84],k:[73,76],f:[88,84],k2:[44,62],f2:[56,76],g:86}]},
 jack:{name:"Jumping jack",cue:"Nhảy hai chân ra, hai tay giơ lên cao, rồi nhảy về tư thế đứng.",
  frames:[{h:[50,14],n:[50,25],p:[50,56],e:[43,40],w:[43,54],k:[46,76],f:[46,95],e2:[57,40],w2:[57,54],k2:[54,76],f2:[54,95]},
          {h:[50,14],n:[50,25],p:[50,56],e:[38,14],w:[30,3],k:[40,76],f:[32,95],e2:[62,14],w2:[70,3],k2:[60,76],f2:[68,95]}]},
 burpee:{name:"Burpee",cue:"Từ đứng hạ xuống chống tay, đưa chân ra sau thành plank, rồi thu chân về và đứng dậy (bật nhảy nếu sức cho phép).",frames:[P.stand,P.plank,P.air]},
};
// Thứ tự quan trọng: quy tắc cụ thể đặt trước.
const RULES=[
 [/Jump squat, burpee/i,["jumpsquat","burpee","highknees","mountain"]],
 [/Circuit 5 lượt/i,["burpee","jumpsquat","pushup","lunge","plank"]],
 [/Plank nghiêng/i,[]],
 [/Plank quỳ/i,["kneeplank"]],
 [/Plank/i,["plank"]],
 [/Chống đẩy vào tường/i,["wallpush"]],
 [/Chống đẩy nghiêng/i,["incline"]],
 [/Chống đẩy chuẩn/i,["pushup"]],
 [/Chống đẩy quỳ/i,["kneepush"]],
 [/Chống đẩy/i,["pushup"]],
 [/Squat nhảy|Jump squat/i,["jumpsquat"]],
 [/Squat/i,["squat"]],
 [/Lunge/i,["lunge"]],
 [/Glute bridge/i,["glute"]],
 [/Bird-dog/i,["birddog"]],
 [/Mountain climber/i,["mountain"]],
 [/Jumping jack/i,["jack"]],
 [/Burpee/i,["burpee"]],
 [/chạy/i,["run"]],
 [/đi bộ/i,["walk"]],
];
function figKeys(text){for(const[re,k]of RULES)if(re.test(text))return k;return[]}
function svgFrame(f){
 const L=(a,b,c)=>`<path d="M${a} L${b} L${c}" fill="none"/>`;
 const g=f.g||96;
 const far=(f.e2?L(f.n,f.e2,f.w2):"")+(f.k2?L(f.p,f.k2,f.f2):"");
 const near=`<line x1="${f.n[0]}" y1="${f.n[1]}" x2="${f.p[0]}" y2="${f.p[1]}"/>`+L(f.n,f.e,f.w)+L(f.p,f.k,f.f);
 return `<svg viewBox="0 0 100 100" width="92" height="92" aria-hidden="true"><line x1="2" y1="${g}" x2="98" y2="${g}" stroke="#cfd8d3" stroke-width="2"/>${f.bg||""}`+
  (far?`<g stroke="#8fb5a3" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${far}</g>`:"")+
  `<g stroke="#1f2d27" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${near}</g><circle cx="${f.h[0]}" cy="${f.h[1]}" r="7" fill="#fff" stroke="#1f2d27" stroke-width="3.5"/></svg>`;
}
const MS={walk:450,run:300,highknees:350,jack:450,mountain:350,jumpsquat:550,burpee:700};
const reduce=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function full(f){return{h:f.h,n:f.n,p:f.p,e:f.e,w:f.w,k:f.k,f:f.f,e2:f.e2||f.e,w2:f.w2||f.w,k2:f.k2||f.k,f2:f.f2||f.f,g:f.g||96,bg:f.bg||""}}
function swapLimbs(f){return{h:f.h,n:f.n,p:f.p,e:f.e2,w:f.w2,k:f.k2,f:f.f2,e2:f.e,w2:f.w,k2:f.k,f2:f.f,g:f.g,bg:f.bg}}
function animFrames(key){
 const x=EX[key],fr=x.frames.map(full);
 if(fr.length===1){const o=x.frames[0];if(o.e2||o.k2)fr.push(swapLimbs(fr[0]));}
 return fr;
}
const pd=(a,b,c)=>`M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]}`;
function animSvg(f){
 return `<svg viewBox="0 0 100 100" width="110" height="110" aria-hidden="true"><line class="gl" x1="2" x2="98" y1="${f.g}" y2="${f.g}" stroke="#cfd8d3" stroke-width="2"/>${f.bg}`+
 `<g stroke="#8fb5a3" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"><path class="fe"/><path class="fl"/></g>`+
 `<g stroke="#1f2d27" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"><line class="tr"/><path class="ne"/><path class="nl"/></g>`+
 `<circle class="hd" r="7" fill="#fff" stroke="#1f2d27" stroke-width="3.5"/></svg>`;
}
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function pose(A,B,t){const o={};for(const j of["h","n","p","e","w","k","f","e2","w2","k2","f2"])o[j]=lerp(A[j],B[j],t);o.g=A.g+(B.g-A.g)*t;return o}
function paint(el,q){
 const S=c=>el.querySelector(c);
 S(".gl").setAttribute("y1",q.g);S(".gl").setAttribute("y2",q.g);
 S(".fe").setAttribute("d",pd(q.n,q.e2,q.w2));S(".fl").setAttribute("d",pd(q.p,q.k2,q.f2));
 S(".ne").setAttribute("d",pd(q.n,q.e,q.w));S(".nl").setAttribute("d",pd(q.p,q.k,q.f));
 const t=S(".tr");t.setAttribute("x1",q.n[0]);t.setAttribute("y1",q.n[1]);t.setAttribute("x2",q.p[0]);t.setAttribute("y2",q.p[1]);
 const h=S(".hd");h.setAttribute("cx",q.h[0]);h.setAttribute("cy",q.h[1]);
}
function tick(now){
 document.querySelectorAll("[data-anim]").forEach(el=>{
  if(!el.offsetParent)return;
  let a=el._a;
  if(!a){const fr=animFrames(el.dataset.anim);a=el._a={fr,ms:MS[el.dataset.anim]||800,svg:el.querySelector("svg")}}
  const n=a.fr.length,hold=120,seg=a.ms+hold,t=now%(n*seg),i=Math.floor(t/seg),u=t-i*seg;
  let p=u<hold?0:(u-hold)/a.ms;p=p*p*(3-2*p);
  paint(a.svg,pose(a.fr[i],a.fr[(i+1)%n],p));
 });
 requestAnimationFrame(tick);
}
if(typeof requestAnimationFrame==="function"&&!reduce)requestAnimationFrame(tick);
function figureHtml(key){
 const x=EX[key];if(!x)return"";
 const fr=reduce?[]:animFrames(key);
 if(fr.length>1){
  return `<figure class="fig"><div class="frames" data-anim="${key}">${animSvg(fr[0])}</div><figcaption><b>${x.name}.</b> ${x.cue}</figcaption></figure>`;
 }
 const frames=x.frames.map(svgFrame).join('<span class="arr">→</span>');
 return `<figure class="fig"><div class="frames">${frames}</div><figcaption><b>${x.name}.</b> ${x.cue}</figcaption></figure>`;
}
