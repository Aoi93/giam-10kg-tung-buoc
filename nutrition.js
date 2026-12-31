// Hàm tính thuần (có thể kiểm thử), tách khỏi phần giao diện.
const FLOOR={m:1500,f:1200};
const KCAL_PER_KG=7700;
const MET={1:[3.0,0.4],2:[4.0,0.55],3:[5.5,0.65],4:[6.5,0.7],5:[6.0,0.75],6:[8.0,0.55],7:[8.0,0.7],8:[8.5,0.9]};
function calc({sex,age,ht,wt,act,rate}){
 const bmr=10*wt+6.25*ht-5*age+(sex==="m"?5:-161);
 const tdee=bmr*act;
 let deficit=Math.min(rate*KCAL_PER_KG/7,1000);
 let target=tdee-deficit,floored=false;
 if(target<FLOOR[sex]){target=FLOOR[sex];floored=true}
 deficit=tdee-target;
 const kgWeek=deficit*7/KCAL_PER_KG;
 const weeks=kgWeek>0?10/kgWeek:Infinity;
 let protein=Math.min(1.6*wt,0.35*target/4);
 const fat=0.25*target/9;
 const carb=Math.max(0,(target-protein*4-fat*9)/4);
 return{bmr,tdee,target,deficit,floored,kgWeek,weeks,protein,fat,carb};
}
if(typeof module!=="undefined")module.exports={calc,MET,FLOOR};
if(typeof document!=="undefined")(function(){
 const $=id=>document.getElementById(id),R=x=>Math.round(x).toLocaleString("vi-VN");
 const KEY="giam10kg.nutri.v1";
 try{
  const n=JSON.parse(localStorage.getItem(KEY)||"null");
  if(n){for(const k of["sex","age","ht","wt","act","rate"])if(n[k]!=null)$(k).value=n[k]}
  else{const s=JSON.parse(localStorage.getItem("giam10kg.v1")||"null");
   if(s){const w=s.weights&&s.weights.length?s.weights[s.weights.length-1].kg:s.w0;if(w)$("wt").value=w}}
 }catch(e){}
 $("nf").onsubmit=e=>{
  e.preventDefault();
  const v={sex:$("sex").value,age:+$("age").value,ht:+$("ht").value,wt:+$("wt").value,act:+$("act").value,rate:+$("rate").value};
  if(!(v.age>=18&&v.age<=80&&v.ht>=120&&v.ht<=220&&v.wt>=30&&v.wt<=300)){alert("Hãy nhập số liệu hợp lệ. Công cụ này chỉ dành cho người từ 18 tuổi.");return}
  localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(v).map(([k,x])=>[k,String(x)]))));
  const r=calc(v);
  localStorage.setItem("giam10kg.target.v1",JSON.stringify({kcal:Math.round(r.target),bmr:Math.round(r.bmr)}));
  $("out").hidden=false;
  $("rBmr").textContent=R(r.bmr);$("rTdee").textContent=R(r.tdee);$("rTarget").textContent=R(r.target);$("rDef").textContent=R(r.deficit);
  let msg=`Nạp khoảng <strong>${R(r.target)} kcal</strong> mỗi ngày. Với mức này bạn giảm khoảng ${r.kgWeek.toFixed(2).replace(".",",")} kg mỗi tuần, tức khoảng ${Math.ceil(r.weeks)} tuần để giảm 10 kg.`;
  if(r.floored)msg+=` Mức tính ra thấp hơn ngưỡng tối thiểu nên tôi giữ ở ${FLOOR[v.sex]} kcal. Hãy chọn tốc độ chậm hơn hoặc tăng vận động.`;
  if(r.weeks>40)msg+=" Thời gian khá dài, bạn có thể chọn tốc độ nhanh hơn một chút nếu thấy an toàn.";
  $("rMsg").innerHTML=msg;
  $("macro").innerHTML=`<tr><th>Chất</th><th>Gam mỗi ngày</th><th>Calo</th></tr>
  <tr><td>Đạm (protein)</td><td>${R(r.protein)} g</td><td>${R(r.protein*4)}</td></tr>
  <tr><td>Béo (fat)</td><td>${R(r.fat)} g</td><td>${R(r.fat*9)}</td></tr>
  <tr><td>Tinh bột (carb)</td><td>${R(r.carb)} g</td><td>${R(r.carb*4)}</td></tr>`;
  const M=[["Bữa sáng",.25],["Bữa trưa",.35],["Bữa tối",.30],["Bữa phụ",.10]];
  $("meals").innerHTML=`<tr><th>Bữa</th><th>Tỷ lệ</th><th>Calo gợi ý</th></tr>`+M.map(([n,p])=>`<tr><td>${n}</td><td>${p*100}%</td><td>khoảng ${R(r.target*p)} kcal</td></tr>`).join("");
  $("burn").innerHTML=`<tr><th>Cấp độ</th><th>Thời gian</th><th>Calo đốt (ước tính)</th></tr>`+STAGES.map(s=>{const[m,h]=MET[s.id];return`<tr><td>${s.id}. ${s.name}</td><td>${Math.round(h*60)} phút</td><td>khoảng ${R(m*v.wt*h)} kcal</td></tr>`}).join("");
 };
})();
