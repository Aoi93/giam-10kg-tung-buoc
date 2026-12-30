(function(){
const KEY="giam10kg.v1";
const DAY=86400000;
const $=id=>document.getElementById(id);
let S=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}}
function save(){localStorage.setItem(KEY,JSON.stringify(S))}
function ymd(d){const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")}
function dayNum(s){const[a,b,c]=s.split("-").map(Number);return Math.floor(Date.UTC(a,b-1,c)/DAY)}
const todayStr=()=>ymd(Date.now());
function fmtDate(s){const[a,b,c]=s.split("-");return c+"/"+b+"/"+a}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}

// Tính ngày mở khoá từng cấp (theo số ngày tính từ epoch)
function unlockDays(){
 const u=[dayNum(S.start)];
 for(let i=1;i<STAGES.length;i++){
  const prev=STAGES[i-1];
  const ds=S.sessions.filter(x=>x.stage===prev.id).map(x=>dayNum(x.date)).sort((a,b)=>a-b);
  if(ds.length<prev.need){u.push(null);continue}
  if(u[i-1]===null){u.push(null);continue}
  u.push(Math.max(u[i-1]+prev.days,ds[prev.need-1]));
 }
 return u;
}
function render(){
 if(!S){$("setup").hidden=false;$("dash").hidden=true;return}
 $("setup").hidden=true;$("dash").hidden=false;
 renderWeight();renderStages();
}
function renderWeight(){
 const w=S.weights,start=S.w0,goal=+(start-10).toFixed(1);
 const now=w.length?w[w.length-1].kg:start,lost=+(start-now).toFixed(1);
 $("sStart").textContent=start+" kg";$("sNow").textContent=now+" kg";$("sGoal").textContent=goal+" kg";$("sLost").textContent=lost+" kg";
 $("bar").style.width=Math.max(0,Math.min(100,lost/10*100))+"%";
 const pts=[{date:S.start,kg:start}].concat(w);
 if(pts.length<2){$("chart").innerHTML="";return}
 const W=600,H=180,p=28;
 const xs=pts.map(q=>dayNum(q.date)),x0=Math.min(...xs),x1=Math.max(...xs,x0+1);
 const ys=pts.map(q=>q.kg).concat([goal]),y0=Math.min(...ys)-1,y1=Math.max(...ys)+1;
 const X=d=>p+(d-x0)/(x1-x0)*(W-2*p),Y=k=>H-p-(k-y0)/(y1-y0)*(H-2*p);
 const path=pts.map((q,i)=>(i?"L":"M")+X(dayNum(q.date)).toFixed(1)+","+Y(q.kg).toFixed(1)).join(" ");
 $("chart").innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ cân nặng"><line x1="${p}" x2="${W-p}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="#e8a23a" stroke-dasharray="4 4"/><text x="${W-p}" y="${Y(goal)-4}" text-anchor="end" font-size="11" fill="#e8a23a">Mục tiêu ${goal} kg</text><path d="${path}" fill="none" stroke="#2e9e6b" stroke-width="2.5"/>${pts.map(q=>`<circle cx="${X(dayNum(q.date))}" cy="${Y(q.kg)}" r="3.5" fill="#2e9e6b"/>`).join("")}</svg>`;
}
function renderStages(){
 const u=unlockDays(),t=dayNum(todayStr());
 const doneToday=S.sessions.some(x=>x.date===todayStr());
 $("today").textContent=doneToday?"Hôm nay bạn đã ghi nhận một buổi tập. Mỗi ngày tính tối đa một buổi.":"Hôm nay bạn chưa ghi nhận buổi tập nào.";
 $("stages").innerHTML=STAGES.map((st,i)=>{
  const open=u[i]!==null&&t>=u[i];
  const cnt=S.sessions.filter(x=>x.stage===st.id).length;
  if(!open){
   const prev=STAGES[i-1];
   const pc=S.sessions.filter(x=>x.stage===prev.id).length;
   let why;
   if(u[i]===null){
    why=pc<prev.need?`Cần thêm ${prev.need-pc} buổi ở cấp ${prev.id}.`:`Cần hoàn thành các cấp trước.`;
   }else{
    why=`Đủ số buổi nhưng cần chờ đến ${fmtDate(ymd(u[i]*DAY))} (còn ${u[i]-t} ngày).`;
   }
   return `<div class="stage locked"><h3><span>🔒 Cấp ${st.id}. ${esc(st.name)}</span><span class="tag">Chưa mở</span></h3><div>${esc(why)}</div></div>`;
  }
  const pct=Math.min(100,cnt/st.need*100);
  const nextPart=i<STAGES.length-1?`Mở cấp ${st.id+1}: cần ${st.need} buổi và ${st.days} ngày kể từ khi mở cấp này.`:"Cấp cuối cùng.";
  return `<div class="stage"><h3><span>Cấp ${st.id}. ${esc(st.name)}</span><span class="tag">${esc(st.duration)}</span></h3>
  <div class="hint">${esc(st.focus)}</div>
  <details><summary>Xem bài tập</summary><ul>${st.items.map(x=>`<li>${esc(x)}${figKeys(x).map(figureHtml).join("")}</li>`).join("")}</ul><p class="hint">Hình minh hoạ là hình người que chuyển động đơn giản. Hãy xem thêm video hướng dẫn nếu bạn chưa quen động tác.</p></details>
  <div class="prog"><div style="width:${pct}%"></div></div>
  <div class="hint">${cnt}/${st.need} buổi. ${esc(nextPart)}</div>
  <button data-log="${st.id}" ${doneToday?"disabled":""}>Ghi nhận buổi tập hôm nay</button></div>`;
 }).join("");
}
$("stages").addEventListener("click",e=>{
 const b=e.target.closest("[data-log]");if(!b)return;
 const id=+b.dataset.log;
 if(S.sessions.some(x=>x.date===todayStr()))return;
 S.sessions.push({date:todayStr(),stage:id});save();render();
});
$("startBtn").onclick=()=>{
 const v=parseFloat($("w0").value);
 if(!(v>=30&&v<=300)){alert("Hãy nhập cân nặng hợp lệ (30–300 kg).");return}
 S={start:todayStr(),w0:v,weights:[],sessions:[]};save();render();
};
$("wForm").onsubmit=e=>{
 e.preventDefault();
 const v=parseFloat($("wIn").value);
 if(!(v>=30&&v<=300))return;
 const t=todayStr();
 S.weights=S.weights.filter(x=>x.date!==t);S.weights.push({date:t,kg:v});
 S.weights.sort((a,b)=>a.date<b.date?-1:1);
 save();$("wIn").value="";render();
};
$("resetBtn").onclick=()=>{if(confirm("Xoá toàn bộ dữ liệu trên trình duyệt này?")){localStorage.removeItem(KEY);S=null;render()}};
render();
})();
