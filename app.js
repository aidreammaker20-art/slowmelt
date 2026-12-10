"use strict";
/* 清除舊版留在瀏覽器的資料（個資、舊後台密碼） */
try{localStorage.removeItem("sm_orders");localStorage.removeItem("sm_admin_key")}catch(e){}
/* =========================================================
   商店設定 — 價格、品項、運費、匯款帳號都在這裡改
   ========================================================= */
const CONFIG = {
  freeShip: 1500,       // 滿額免運
  shipFee: 160,         // 黑貓冷凍運費
  codFee: 30,           // 貨到付款手續費
  maxBoxes: 6,          // 每筆訂單限購盒數
  bank: { name:'（銀行名稱 / 代碼）', account:'（帳號）', holder:'（戶名）' },
  // 訂單送出的接收網址（例如 Google Apps Script / 表單後端）。留空 = 只在頁面顯示訂單。
  orderEndpoint: 'https://script.google.com/macros/s/AKfycbymLqoJE4_TsSnrx1ULQ7S6nRLt_g6N4f8pxwIEESSJdoEw4Z5PwzBzV8XWT6qQCw/exec',
  // 信用卡 / LINE Pay 串接後，填入金流付款頁網址（綠界、藍新等）。留空 = 顯示「客服將傳送付款連結」。
  payUrl: { card:'', linepay:'' }
};
const PRODUCTS = [
  { id:'original', short:'原味', en:'ORIGINAL', zh:'原味生乳酪慢融塔', img:'p-original.jpg',
    desc:'濃醇奶油乳酪打發成輕盈的生乳酪，水滴尖頂、方形酥塔，最經典的慢融滋味。',
    opts:[['4入',420],['6入',620],['12入',1180]] },
  { id:'brulee', short:'焦糖布蕾', en:'CRÈME BRÛLÉE', zh:'焦糖布蕾慢融塔', img:'p-brulee.jpg',
    desc:'生乳酪表面撒上糖粒現烤炙燒，敲開脆脆的焦糖殼，底下是冰涼綿密的乳酪。',
    opts:[['4入',460],['6入',680],['12入',1300]] },
  { id:'tiramisu', short:'可可提拉米蘇', en:'TIRAMISU', zh:'可可提拉米蘇慢融塔', img:'p-tiramisu.jpg',
    desc:'可可塔殼裡藏著咖啡糖漿夾心，覆上雪白乳酪慕斯與可可粉，微苦微甜。',
    opts:[['4入',460],['6入',680],['12入',1300]] },
  { id:'gift', short:'綜合禮盒', en:'GIFT BOX', zh:'慢融綜合禮盒', img:'giftbox.jpg',
    desc:'原味、焦糖布蕾、可可提拉米蘇綜合 6 入，漸層長型禮盒附棉繩吊卡，送禮首選。',
    opts:[['6入禮盒',980],['6入禮盒×5（企業）',4650]] }
];
const CITIES='臺北市 新北市 基隆市 桃園市 新竹市 新竹縣 苗栗縣 臺中市 彰化縣 南投縣 雲林縣 嘉義市 嘉義縣 臺南市 高雄市 屏東縣 宜蘭縣 花蓮縣 臺東縣'.split(' ');

/* ===== helpers ===== */
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const money=n=>'NT$ '+n.toLocaleString();
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let cart=store.get('sm_cart',[]);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),1800)}

/* ===== render products ===== */
$('#grid').innerHTML=PRODUCTS.filter(p=>p.id!=='gift').concat(PRODUCTS.filter(p=>p.id==='gift')).map(p=>`
  <article class="card reveal">
    <div class="pic"><img src="${p.img.replace('p-','sq-').replace('giftbox','sq-giftbox')}" alt="${p.zh}" loading="lazy"></div>
    <h3>${p.en}</h3><h4>${p.zh}</h4><p>${p.desc}</p>
    <div class="tiers">${p.opts.map((o,i)=>`<div class="tier"><span>${o[0]}　<b>${o[1].toLocaleString()}</b> 元</span><button class="add" data-add="${p.id}" data-opt="${i}">加入購物車</button></div>`).join('')}</div>
    <div class="tax">價格均為含稅價</div>
  </article>`).join('');

/* ===== cart ===== */
const find=id=>PRODUCTS.find(p=>p.id===id);
function lines(){return cart.map(c=>{const p=find(c.id),o=p.opts[c.opt];return{...c,p,label:o[0],price:o[1],sub:o[1]*c.q}})}
function totals(ship='home',pay='atm'){
  const sub=lines().reduce((a,l)=>a+l.sub,0);
  const fee=ship==='pickup'||sub===0?0:(sub>=CONFIG.freeShip?0:CONFIG.shipFee);
  const cod=pay==='cod'?CONFIG.codFee:0;
  return{sub,fee,cod,total:sub+fee+cod};
}
function save(){store.set('sm_cart',cart);renderCart()}
function addItem(id,opt){if(cart.reduce((a,c)=>a+c.q,0)>=CONFIG.maxBoxes){toast(`每筆訂單限購 ${CONFIG.maxBoxes} 盒`);return}const f=cart.find(c=>c.id===id&&c.opt===opt);f?f.q++:cart.push({id,opt,q:1});save();toast('已加入購物車：'+find(id).zh+' '+find(id).opts[opt][0])}
function lineHTML(l,edit){return `<div class="ci"><img src="${l.p.img}" alt=""><div><h5>${l.p.zh}</h5><small>${l.label}｜${money(l.price)}</small>
  ${edit?`<div class="qty"><button type="button" data-q="${l.id}|${l.opt}|-1">−</button><span>${l.q}</span><button type="button" data-q="${l.id}|${l.opt}|1">＋</button></div>`:`<small> × ${l.q}</small>`}</div>
  <div class="pr">${money(l.sub)}${edit?`<button class="rm" type="button" data-rm="${l.id}|${l.opt}">移除</button>`:''}</div></div>`}
function renderCart(){
  const n=cart.reduce((a,c)=>a+c.q,0);$('#cartN').textContent=n;
  const L=lines();
  if(!L.length){$('#cartList').innerHTML='<div class="empty">購物車目前是空的<br><br><a class="btn closeCart" href="#products">去逛逛</a></div>';$('#cartFoot').innerHTML='';return}
  $('#cartList').innerHTML=L.map(l=>lineHTML(l,true)).join('');
  const t=totals(),gap=CONFIG.freeShip-t.sub;
  $('#cartFoot').innerHTML=`<div class="row"><span>商品小計</span><span>${money(t.sub)}</span></div>
    <div class="row"><span>冷凍宅配運費</span><span>${t.fee?money(t.fee):'免運'}</span></div>
    <div class="row t"><span>合計</span><span>${money(t.total)}</span></div>
    <div class="free">${gap>0?`再買 ${money(gap)} 即可免運！`:'已達免運門檻 ✓'}</div>
    <button class="btn" id="goCo">前往結帳</button>`;
  $('#goCo').onclick=openCheckout;
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-add]');if(a){addItem(a.dataset.add,+a.dataset.opt);return}
  const q=e.target.closest('[data-q]');if(q){const[id,o,d]=q.dataset.q.split('|');const it=cart.find(c=>c.id===id&&c.opt==+o);if(+d>0&&cart.reduce((a,c)=>a+c.q,0)>=CONFIG.maxBoxes){toast(`每筆訂單限購 ${CONFIG.maxBoxes} 盒`);return}it.q+=+d;if(it.q<1)cart=cart.filter(c=>c!==it);save();renderSum();return}
  const r=e.target.closest('[data-rm]');if(r){const[id,o]=r.dataset.rm.split('|');cart=cart.filter(c=>!(c.id===id&&c.opt==+o));save();return}
});
function openCart(){$('#drawer').classList.add('on');$('#ov').classList.add('on')}
function closeCart(){$('#drawer').classList.remove('on');$('#ov').classList.remove('on')}
$('#cartBtn').onclick=openCart;$('#drawerX').onclick=closeCart;$('#ov').onclick=closeCart;
$('#menuBtn').onclick=()=>$('#menu').classList.add('on');
$('#menuX').onclick=()=>$('#menu').classList.remove('on');
$$('#menu a').forEach(a=>a.onclick=()=>$('#menu').classList.remove('on'));
document.querySelector('a[href="#policy"]').onclick=()=>{$('#policy').open=true};

/* ===== buy block ===== */
const GALLERY=['giftbox.jpg','lineup.jpg','p-original.jpg','p-brulee.jpg','p-tiramisu.jpg','bag.jpg'];
let bp={id:'original',opt:0,q:1};
function renderBuy(){
  const p=find(bp.id);
  $('#bTitle').textContent='SLOW MELT '+p.en;$('#bZh').textContent=p.zh;
  $('#bFlavor').innerHTML=PRODUCTS.map(x=>`<button type="button" class="chip${x.id===bp.id?' on':''}" data-f="${x.id}">${x.short}</button>`).join('');
  $('#bSize').innerHTML=p.opts.map((o,i)=>`<button type="button" class="chip${i===bp.opt?' on':''}" data-s="${i}">${o[0]}</button>`).join('');
  $('#bPrice').innerHTML=`${money(p.opts[bp.opt][1])}<small>（含稅）＋運費　詳情<a href="#tShip">請見下方</a></small>`;
  $('#bQty').textContent=bp.q;
  $('#accSize').textContent=p.opts.map(o=>o[0]).join('／')+'（每顆約 ? g，待補）';
  setMain(p.img);
}
function setMain(src){$('#gMain').src=src;$$('#thumbs button').forEach(b=>b.classList.toggle('on',b.dataset.g===src))}
$('#thumbs').innerHTML=GALLERY.map(g=>`<button type="button" data-g="${g}" aria-label="查看照片"><img src="${g}" alt="" loading="lazy"></button>`).join('');
$('#thumbs').onclick=e=>{const b=e.target.closest('[data-g]');if(b)setMain(b.dataset.g)};
$('#bFlavor').onclick=e=>{const b=e.target.closest('[data-f]');if(b){bp={id:b.dataset.f,opt:0,q:bp.q};renderBuy()}};
$('#bSize').onclick=e=>{const b=e.target.closest('[data-s]');if(b){bp.opt=+b.dataset.s;renderBuy()}};
$('#bMinus').onclick=()=>{bp.q=Math.max(1,bp.q-1);renderBuy()};
$('#bPlus').onclick=()=>{bp.q=Math.min(CONFIG.maxBoxes,bp.q+1);renderBuy()};
function addQty(id,opt,q){
  const total=cart.reduce((a,c)=>a+c.q,0);
  if(total+q>CONFIG.maxBoxes){toast(`每筆訂單限購 ${CONFIG.maxBoxes} 盒`);return false}
  const f=cart.find(c=>c.id===id&&c.opt===opt);f?f.q+=q:cart.push({id,opt,q});save();return true;
}
$('#bAdd').onclick=()=>{if(addQty(bp.id,bp.opt,bp.q)){toast('已加入購物車');openCart()}};
$('#bNow').onclick=()=>{if(addQty(bp.id,bp.opt,bp.q))openCheckout()};
$('#tShip').textContent=`黑貓冷凍宅配全台 NT$${CONFIG.shipFee}，單筆滿 NT$${CONFIG.freeShip.toLocaleString()} 免運；門市自取免運費。`;
renderBuy();

/* ===== checkout ===== */
const form=$('#coForm');
form.city.innerHTML='<option value="">縣市</option>'+CITIES.map(c=>`<option>${c}</option>`).join('');
(()=>{const d=new Date();d.setDate(d.getDate()+4);$('#dateIn').min=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`})();
$('#shipP').textContent='NT$ '+CONFIG.shipFee;$('#codP').textContent='+NT$ '+CONFIG.codFee;
let coupon=null;
const shipVal=()=>form.ship.value, payVal=()=>form.pay.value;
function calc(){
  const t=totals(shipVal(),payVal());
  const disc=coupon?Math.round(t.sub*(1-coupon.rate)):0;
  return{...t,disc,total:t.total-disc};
}
function sumHTML(){
  const t=calc();
  return lines().map(l=>`<div class="oi"><div class="th"><img src="${l.p.img}" alt=""><em>${l.q}</em></div><div>${l.p.zh}<small>${l.label}</small></div><div class="pr">${money(l.sub)}</div></div>`).join('')
  +(doneOrder?'':`<div class="coupon"><label class="fld"><input class="cpIn" placeholder="折扣碼" value="${coupon?coupon.code:''}"></label><button type="button" class="cpBtn">${coupon?'移除':'套用'}</button></div><div class="cmsg cpMsg">${coupon?'已套用 '+coupon.code:''}</div>`)
  +`<div class="trow"><span>小計</span><span>${money(t.sub)}</span></div>
  ${t.disc?`<div class="trow g"><span>折扣（${coupon.code}）</span><span>−${money(t.disc)}</span></div>`:''}
  <div class="trow"><span>運費</span><span>${shipVal()==='pickup'?'門市自取 免費':(t.fee?money(t.fee):'免運')}</span></div>
  ${t.cod?`<div class="trow"><span>貨到付款手續費</span><span>${money(t.cod)}</span></div>`:''}
  <div class="trow tt"><span>總計</span><span><small>TWD</small>${money(t.total)}</span></div>
  ${!doneOrder&&shipVal()==='home'&&t.sub<CONFIG.freeShip?`<div class="cmsg" style="margin:8px 0 0">再買 ${money(CONFIG.freeShip-t.sub)} 即可免運</div>`:''}`;
}
let doneOrder=null;
function renderSum(){
  if(!$('#co').classList.contains('on'))return;
  const html=sumHTML();$('#sumBox').innerHTML=html;$('#msumBox').innerHTML=html;$('#msumTotal').textContent=money(calc().total);
  const pick=shipVal()==='pickup';
  $('#addrBox').style.display=pick?'none':'';
  const cod=form.querySelector('[value=cod]');cod.disabled=pick;
  if(pick&&payVal()==='cod')form.querySelector('[value=card]').checked=true;
  $('#payBtn').textContent=payVal()==='atm'||payVal()==='cod'?'確認下單':'立即付款';
}
async function applyCoupon(box){
  if(coupon){coupon=null;renderSum();return}
  const code=(box.querySelector('.cpIn').value||'').trim().toUpperCase().slice(0,30),msg=box.querySelector('.cpMsg');
  if(!code)return;
  msg.textContent='確認中…';
  try{const u=new URL(CONFIG.orderEndpoint);u.searchParams.set('action','coupon');u.searchParams.set('code',code);
    const j=await (await fetch(u)).json();
    if(j.ok){coupon={code:j.code,rate:j.rate};renderSum()}else msg.textContent=j.error||'折扣碼無效或已過期';
  }catch(x){msg.textContent='暫時無法驗證折扣碼，請稍後再試'}
}
document.addEventListener('click',e=>{if(e.target.classList.contains('cpBtn'))applyCoupon(e.target.closest('#sumBox,#msumBox'))});
document.addEventListener('keydown',e=>{if(e.target.classList&&e.target.classList.contains('cpIn')&&e.key==='Enter'){e.preventDefault();applyCoupon(e.target.closest('#sumBox,#msumBox'))}});
form.addEventListener('change',renderSum);
$('#invSel').onchange=()=>{const v=$('#invSel').value,x=$('#invX');x.style.display=v==='cloud'?'none':'';x.querySelector('input').placeholder=v==='carrier'?'手機條碼（/ 開頭 8 碼）':'統一編號（8 碼）＋ 公司抬頭'};
$('#msumBtn').onclick=()=>{const b=$('#msumBox');b.style.display=b.style.display==='none'?'block':'none'};
let openedAt=Date.now();
function openCheckout(){
  openedAt=Date.now();closeCart();doneOrder=null;$('#co').classList.add('on');document.body.style.overflow='hidden';
  form.style.display='';$('#doneBox').style.display='none';$('#crumb').innerHTML='購物車 › <b>資訊與付款</b> › 完成訂購';
  renderSum();$('#co').scrollTop=0;
}
$('#coX').onclick=()=>{$('#co').classList.remove('on');document.body.style.overflow='';if(!doneOrder)openCart()};
document.addEventListener('click',e=>{
  if(e.target.closest('.closeCo')){$('#co').classList.remove('on');document.body.style.overflow='';if(e.target.closest('a[href="#policy"]'))$('#policy').open=true}
  if(e.target.closest('.closeCart'))closeCart();
});

form.addEventListener('submit',async e=>{
  e.preventDefault();const err=$('#err');err.style.display='none';$$('.fld.bad').forEach(f=>f.classList.remove('bad'));
  const fail=(k,msg)=>{err.textContent=msg;err.style.display='block';if(k){form[k].closest('.fld').classList.add('bad');form[k].focus()}};
  if(!cart.length)return fail(null,'購物車是空的');
  if(!form.email.checkValidity()||!form.email.value.trim())return fail('email','請輸入正確的電子郵件');
  if(!form.name.value.trim())return fail('name','請輸入收件人姓名');
  if(!/^09\d{8}$/.test(form.phone.value.trim()))return fail('phone','手機號碼格式為 09 開頭共 10 碼');
  if(shipVal()==='home'){if(!form.city.value)return fail('city','請選擇縣市');if(!form.addr.value.trim())return fail('addr','請輸入地址')}
  if(form.inv.value!=='cloud'&&!form.invno.value.trim())return fail('invno','請填寫發票資訊');
  if(!form.agree.checked)return fail(null,'請勾選同意退換貨與隱私權政策');
  const fd=Object.fromEntries(new FormData(form));fd.ship=shipVal();fd.pay=payVal();
  const hp=fd.website||'';delete fd.website;delete fd.agree;delete fd.news;
  const btn=$('#payBtn');if(btn.disabled)return;btn.disabled=true;const label=btn.textContent;btn.textContent='送出中…';
  const payload={customer:fd,coupon:coupon&&coupon.code,items:cart.map(c=>({id:c.id,opt:c.opt,qty:c.q})),hp,t:Date.now()-openedAt};
  let res;
  try{res=await (await fetch(CONFIG.orderEndpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)})).json()}
  catch(x){res={ok:false,error:'網路連線失敗，訂單尚未成立，請稍後再試'}}
  btn.disabled=false;btn.textContent=label;
  if(!res.ok)return fail(null,res.error||'訂單送出失敗，請稍後再試');
  showDone({no:res.no,total:res.total,customer:fd});
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function showDone(o){
  doneOrder=o;renderSum();cart=[];coupon=null;save();
  form.style.display='none';$('#crumb').innerHTML='購物車 › 資訊與付款 › <b>完成訂購</b>';
  const c=o.customer,pay=c.pay,url=CONFIG.payUrl[pay],T=o.total;
  const payName={card:'信用卡',linepay:'LINE Pay',atm:'ATM／網路銀行轉帳',cod:'貨到付款'}[pay];
  let next='';
  if(pay==='atm')next=`<div class="bank"><b>請於 3 日內轉帳</b><br>銀行：${esc(CONFIG.bank.name)}<br>帳號：${esc(CONFIG.bank.account)}<br>戶名：${esc(CONFIG.bank.holder)}<br>金額：<b>${money(T)}</b><br><small>轉帳後請回覆帳號後五碼與訂單編號給客服。</small></div>`;
  else if(pay==='cod')next=`<div class="bank">收貨時請支付 <b>${money(T)}</b> 給物流人員。</div>`;
  else next=url?`<a class="paybtn" style="display:grid;place-items:center;margin-top:14px" href="${esc(url)}?order=${encodeURIComponent(o.no)}&amount=${T}">前往${payName}付款</a>`:`<div class="bank">客服將於 1 個工作天內，以簡訊／Email 傳送${payName}付款連結給您，完成付款後即安排出貨。</div>`;
  $('#doneBox').innerHTML=`<div class="done-h"><div class="ck">✓</div><div><small>訂單編號 ${esc(o.no)}</small><h2>謝謝您，${esc(c.name)}！</h2></div></div>
   <div class="dbox"><h4>您的訂單已成立</h4>訂單確認信將寄至 ${esc(c.email)}。${next}</div>
   <div class="dbox"><h4>訂單資訊</h4><div class="g2">
     <div><b>聯絡資訊</b>${esc(c.email)}<br>${esc(c.phone)}</div>
     <div><b>付款方式</b>${payName}・${money(T)}</div>
     <div><b>${c.ship==='pickup'?'取貨方式':'收件地址'}</b>${c.ship==='pickup'?'門市自取':esc(c.name)+'<br>'+esc(c.zip)+' '+esc(c.city)+esc(c.addr)}</div>
     <div><b>配送方式</b>${c.ship==='pickup'?'門市自取':'黑貓冷凍宅配'}${c.date?'<br>希望到貨：'+esc(c.date):''}</div>
   </div></div>
   <button class="paybtn closeCo" type="button" style="background:var(--ink);color:#fff;box-shadow:none">繼續購物</button>`;
  $('#doneBox').style.display='block';$('#co').scrollTop=0;
}

/* ===== reveal ===== */
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.15});
$$('.reveal').forEach(el=>io.observe(el));
renderCart();
