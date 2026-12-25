/* 快速通讯系统 · 页面脚本（拆分 app1：常量 / 区号 / 库 / 管理员档案） */

/* ============ 常量 ============ */
const GREEK = "αβγδεζηθικλμνξοπρστυφχψω";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const DIGIT = "0123456789";
const VIRTUAL_SET = DIGIT + UPPER + LOWER + GREEK;
const VALID_DAYS = 10 * 24 * 60 * 60 * 1000;
const ADMIN_KEY = "Adamin 20261224 Adamin Adamin Adamin";
const EXPORT_INTERVAL = 60 * 60 * 1000; // 每小时
const ADMIN_STORE_KEY = "conduct-admin-v1";
const DEFAULT_ADMIN_PWD = "20261224";
const QUICK_ZHIZHANG_CODE = "adamin adamin adamin adamin";
const ZHIZHANG_AUTO_DAYS = 3; // 顶级满 3 天自动升执掌级
const LEVELS = ["初级","中级","高级","职业高层","顶级","执掌级"];
const LV = {"初级":1,"中级":2,"高级":3,"职业高层":4,"顶级":5,"执掌级":6};
const NOTIFY_LEVEL = "职业高层"; // 高于此等级（顶级、执掌级）可收到新管理员申请提醒

/* ============ 全量国家/地区电话区号（E.164 已分配） ============ */
const COUNTRY_CODES = [
  ["1","美国 / 加拿大（NANP）"], ["7","俄罗斯"], ["20","埃及"], ["27","南非"], ["30","希腊"], ["31","荷兰王国"],
  ["32","比利时"], ["33","法国"], ["34","西班牙"], ["36","匈牙利"], ["39","意大利"], ["40","罗马尼亚"],
  ["41","瑞士"], ["43","奥地利"], ["44","格恩西"], ["45","丹麦"], ["46","瑞典"], ["47","布维岛"],
  ["48","波兰"], ["49","德国"], ["51","秘鲁"], ["52","墨西哥"], ["53","古巴"], ["54","阿根廷"],
  ["55","巴西"], ["56","智利"], ["57","哥伦比亚"], ["58","委内瑞拉玻利瓦尔共和国"], ["60","马来西亚"], ["61","澳大利亚"],
  ["62","印度尼西亚"], ["63","菲律宾"], ["64","新西兰"], ["65","新加坡"], ["66","泰国"], ["81","日本"],
  ["82","大韩民国"], ["84","越南"], ["86","中国"], ["90","土耳其"], ["91","印度"], ["92","巴基斯坦"],
  ["93","阿富汗"], ["94","斯里兰卡"], ["95","缅甸"], ["98","伊朗伊斯兰共和国"], ["211","南苏丹"], ["212","摩洛哥"],
  ["213","阿尔及利亚"], ["216","突尼斯"], ["218","利比亚"], ["220","冈比亚"], ["221","塞内加尔"], ["222","毛里塔尼亚"],
  ["223","马里"], ["224","几内亚"], ["225","科特迪瓦"], ["226","布基纳法索"], ["227","尼日尔"], ["228","多哥"],
  ["229","贝宁"], ["230","毛里求斯"], ["231","利比里亚"], ["232","塞拉利昂"], ["233","加纳"], ["234","尼日利亚"],
  ["235","乍得"], ["236","中非共和国"], ["237","喀麦隆"], ["238","佛得角"], ["239","圣多美和普林西比"], ["240","赤道几内亚"],
  ["241","加蓬"], ["242","刚果"], ["243","刚果民主共和国"], ["244","安哥拉"], ["245","几内亚比绍"], ["246","英属印度洋领土"],
  ["247","阿森松岛"], ["248","塞舌尔"], ["249","苏丹"], ["250","卢旺达"], ["251","埃塞俄比亚"], ["252","索马里"],
  ["253","吉布提"], ["254","肯尼亚"], ["255","坦桑尼亚联合共和国"], ["256","乌干达"], ["257","布隆迪"], ["258","莫桑比克"],
  ["260","赞比亚"], ["261","马达加斯加"], ["262","法属南方领地"], ["263","津巴布韦"], ["264","纳米比亚"], ["265","马拉维"],
  ["266","莱索托"], ["267","博茨瓦纳"], ["268","斯威士兰"], ["269","科摩罗"], ["290","圣赫勒拿"], ["291","厄立特里亚"],
  ["297","阿鲁巴"], ["298","法罗群岛"], ["299","格陵兰"], ["350","直布罗陀"], ["351","葡萄牙"], ["352","卢森堡"],
  ["353","爱尔兰"], ["354","冰岛"], ["355","阿尔巴尼亚"], ["356","马耳他"], ["357","塞浦路斯"], ["358","奥兰群岛"],
  ["359","保加利亚"], ["370","立陶宛"], ["371","拉脱维亚"], ["372","爱沙尼亚"], ["373","摩尔多瓦共和国"], ["374","亚美尼亚"],
  ["375","白俄罗斯"], ["376","安道尔"], ["377","摩纳哥"], ["378","圣马力诺"], ["379","梵蒂冈"], ["380","乌克兰"],
  ["381","塞尔维亚"], ["382","黑山"], ["383","科索沃"], ["385","克罗地亚"], ["386","斯洛文尼亚"], ["387","波斯尼亚和黑塞哥维那"],
  ["389","北马其顿"], ["420","捷克"], ["421","斯洛伐克"], ["423","列支敦士登"], ["500","福克兰群岛（马尔维纳斯）"], ["501","伯利兹"],
  ["502","危地马拉"], ["503","萨尔瓦多"], ["504","洪都拉斯"], ["505","尼加拉瓜"], ["506","哥斯达黎加"], ["507","巴拿马"],
  ["508","圣皮埃尔和密克隆"], ["509","海地"], ["590","瓜德罗普"], ["591","多民族玻利维亚国"], ["592","圭亚那"], ["593","厄瓜多尔"],
  ["594","法属圭亚那"], ["595","巴拉圭"], ["596","马提尼克"], ["597","苏里南"], ["598","乌拉圭"], ["599","博纳尔，圣俄斯塔休斯和萨巴"],
  ["670","东帝汶"], ["672","南极洲"], ["673","文莱达鲁萨兰国"], ["674","瑙鲁"], ["675","巴布亚新几内亚"], ["676","汤加"],
  ["677","所罗门群岛"], ["678","瓦努阿图"], ["679","斐济"], ["680","帕劳"], ["681","瓦利斯群岛和富图纳群岛"], ["682","库克群岛"],
  ["683","纽埃"], ["685","萨摩亚"], ["686","基里巴斯"], ["687","新喀里多尼亚"], ["688","图瓦卢"], ["689","法属波利尼西亚"],
  ["690","托克劳"], ["691","密克罗尼西亚联邦"], ["692","马绍尔群岛"], ["850","朝鲜民主主义人民共和国"], ["852","中国香港特别行政区"], ["853","中国澳门特别行政区"],
  ["855","柬埔寨"], ["856","老挝人民民主共和国"], ["870","皮特凯恩"], ["880","孟加拉国"], ["886","台湾"], ["960","马尔代夫"],
  ["961","黎巴嫩"], ["962","约旦"], ["963","阿拉伯叙利亚共和国"], ["964","伊拉克"], ["965","科威特"], ["966","沙特阿拉伯"],
  ["967","也门"], ["968","阿曼"], ["970","巴勒斯坦国"], ["971","阿拉伯联合酋长国"], ["972","以色列"], ["973","巴林"],
  ["974","卡塔尔"], ["975","不丹"], ["976","蒙古"], ["977","尼泊尔"], ["992","塔吉克斯坦"], ["993","土库曼斯坦"],
  ["994","阿塞拜疆"], ["995","格鲁吉亚"], ["996","吉尔吉斯斯坦"], ["998","乌兹别克斯坦"], ["1242","巴哈马"], ["1246","巴巴多斯"],
  ["1264","安圭拉"], ["1268","安提瓜和巴布达"], ["1284","英属维尔京群岛"], ["1340","美属维尔京群岛"], ["1345","开曼群岛"], ["1441","百慕大"],
  ["1473","格林纳达"], ["1649","特克斯和凯科斯群岛"], ["1658","牙买加"], ["1664","蒙特塞拉特"], ["1670","北马里亚纳群岛"], ["1671","关岛"],
  ["1684","美属萨摩亚"], ["1721","圣马丁（荷属）"], ["1758","圣卢西亚"], ["1767","多米尼克"], ["1784","圣文森特和格林纳丁斯"], ["1787","波多黎各"],
  ["1809","多米尼加共和国"], ["1829","多米尼加共和国"], ["1849","多米尼加共和国"], ["1868","特立尼达和多巴哥"], ["1869","圣基茨和尼维斯"], ["1876","牙买加"],
  ["1939","波多黎各"]
];

let countryCode = "86";
function countryLabel(code){ const f=COUNTRY_CODES.find(c=>c[0]===code); return f?`${f[1]} (+${f[0]})`:code; }
function initCountryList(){ if(!$("country").value) $("country").value = countryLabel(countryCode); }
function renderCountryList(){
  const q=($("country").value||"").trim().toLowerCase();
  const list=COUNTRY_CODES.filter(([code,name])=>!q||name.toLowerCase().includes(q)||code.includes(q));
  const dl=$("countryList");
  if(!list.length){ dl.innerHTML=`<div class="select-item empty">无匹配的国家 / 地区</div>`; dl.classList.remove("hidden"); return; }
  dl.innerHTML=list.map(([code,name])=>`<div class="select-item" onmousedown="pickCountry('${code}')"><span class="select-name">${esc(name)}</span><span class="select-code">+${code}</span></div>`).join("");
  dl.classList.remove("hidden");
}
function onCountryInput(){
  const v=($("country").value||"").trim();
  const digits=(v.match(/\d+/)||[])[0]||"";
  const hit=COUNTRY_CODES.find(([code,name])=>v.toLowerCase()===name.toLowerCase()||code===digits);
  if(hit) countryCode=hit[0]; else if(digits) countryCode=digits;
  renderCountryList();
}
function pickCountry(code){ const f=COUNTRY_CODES.find(c=>c[0]===code); countryCode=code; $("country").value=f?countryLabel(code):code; $("countryList").classList.add("hidden"); }
function scheduleCountryClose(){ setTimeout(()=>$("countryList").classList.add("hidden"),150); }
function getCountryCode(){ return countryCode||"86"; }

const $ = id => document.getElementById(id);
const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pad = (n,w) => String(n).padStart(w,"0");
const esc = s => String(s??"").replace(/[&<>"']/g, c => ({":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ============ 本地登记库（localStorage 持久化） ============ */
const STORE_KEY = "conduct-card-db-v1";
const DEV_KEY = "conduct-device-id";
function todayKey(){ const d=new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1,2)}-${pad(d.getDate(),2)}`; }
function freshDB(){ return { seq:{date:todayKey(),batch:1,serial:1}, records:[], failures:[], deletions:[], messages:[] }; }
function loadDB(){
  try{ const raw=localStorage.getItem(STORE_KEY); if(raw){ const d=JSON.parse(raw); return Object.assign(freshDB(), d); } }catch(e){}
  return freshDB();
}
let DB = loadDB();
function saveDB(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify({seq:DB.seq,records:DB.records,failures:DB.failures,deletions:DB.deletions,messages:DB.messages})); }
  catch(e){ toast("本地存储空间不足，部分附件可能未保存"); }
}
let deviceId = localStorage.getItem(DEV_KEY) || ("DEV-" + rand(100000,999999));
try{ localStorage.setItem(DEV_KEY, deviceId); }catch(e){}

/* ============ 管理员档案库（本机持久化） ============ */
function freshAdminDB(){ return { pwd: DEFAULT_ADMIN_PWD, admins: [], pending: [] }; }
function loadAdminDB(){
  try{ const raw=localStorage.getItem(ADMIN_STORE_KEY); if(raw){ const d=JSON.parse(raw); return Object.assign(freshAdminDB(), d); } }catch(e){}
  return freshAdminDB();
}
let ADB = loadAdminDB();
function saveAdminDB(){
  try{ localStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(ADB)); }catch(e){ toast("本地存储空间不足"); }
}
function ensureFirstAdmin(){
  if(ADB.admins.length) return;
  const now=Date.now();
  ADB.admins.push({ id:"admin-1", name:"顶腾", level:"执掌级", deviceId, levelAt:now, createdAt:now });
  saveAdminDB();
}
function currentAdmin(){ return ADB.admins.find(a=>a.deviceId===deviceId) || ADB.admins[0] || null; }
function canNotify(a){ return LV[a.level] > LV[NOTIFY_LEVEL]; }

/* ============ 管理员名册 / 定级 / 审批 ============ */
function fillLevelOptions(){
  const sel=$("newAdminLevel");
  if(sel && !sel.options.length){
    LEVELS.filter(l=>l!=="执掌级").forEach(l=>{
      const o=document.createElement("option"); o.value=l; o.textContent=l; sel.appendChild(o);
    });
  }
}
function renderAdmins(){
  const me=currentAdmin();
  fillLevelOptions();
  if(me){
    $("currentAdminName").textContent=me.name;
    $("currentAdminLevel").textContent=me.level;
    if(!$("selfAdminName").value) $("selfAdminName").value=me.name;
  }
  const tb=$("adminListTbody");
  tb.innerHTML=ADB.admins.map(a=>{
    const meRow=me && a.id===me.id;
    const acts=[];
    if(a.level==="顶级") acts.push(`<button class="btn-admin btn-sm" onclick="promoteAdmin('${a.id}')">⬆ 晋执掌级</button>`);
    return `<tr>
      <td class="mono">${esc(a.name)}${meRow?' <span class="pill ok">本机</span>':''}</td>
      <td><span class="pill ${LV[a.level]>=5?'ok':'temp'}">${a.level}</span></td>
      <td class="mono">${new Date(a.levelAt).toLocaleString()}</td>
      <td class="row">${acts.join(' ')||'—'}</td></tr>`;
  }).join("");

  const ptb=$("adminPendingTbody");
  if(me && canNotify(me)){
    ptb.innerHTML=ADB.pending.length? ADB.pending.map(p=>`<tr>
      <td class="mono">${esc(p.name)}</td><td class="mono">${esc(p.deviceId)}</td><td class="mono">${new Date(p.createdAt).toLocaleString()}</td>
      <td><span class="pill warn">待审批</span></td>
      <td class="row"><button class="btn-ok btn-sm" onclick="approvePending('${p.id}')">批准</button><button class="btn-danger btn-sm" onclick="ignorePending('${p.id}')">忽略</button></td></tr>`).join("")
      : `<tr><td colspan="5" style="color:var(--muted)">暂无待审批申请</td></tr>`;
  }else{
    ptb.innerHTML=`<tr><td colspan="5" style="color:var(--muted)">仅顶级 / 执掌级可审批管理员申请</td></tr>`;
  }
}
function saveSelfName(){
  const me=currentAdmin(); if(!me) return;
  const name=$("selfAdminName").value.trim();
  if(!name){ toast("请输入新的身份 / 称呼"); return; }
  me.name=name; saveAdminDB();
  logLog("admin", `管理员身份更新为 ${name}`);
  renderAdmins(); renderAdmin(); toast("本人身份已更新");
}
function appointAdmin(){
  const me=currentAdmin(); if(!me) return;
  const name=$("newAdminName").value.trim();
  const level=$("newAdminLevel").value;
  if(!name){ toast("请填写新管理员姓名 / 身份"); return; }
  if(ADB.admins.some(a=>a.name===name)){ toast("该身份已存在"); return; }
  if(level==="执掌级"){ toast("执掌级只能由顶级晋升产生，不能直接任命"); return; }
  const now=Date.now();
  ADB.admins.push({ id:"admin-"+now, name, level, deviceId:"", levelAt:now, createdAt:now });
  saveAdminDB(); logLog("admin", `任命管理员 ${name}（${level}）`);
  $("newAdminName").value="";
  renderAdmins(); renderAdmin(); toast("已命名并任命");
}
function approvePending(id){
  const p=ADB.pending.find(x=>x.id===id); if(!p) return;
  const now=Date.now();
  ADB.admins.push({ id:"admin-"+now, name:p.name, level:"初级", deviceId:p.deviceId, levelAt:now, createdAt:now });
  ADB.pending=ADB.pending.filter(x=>x.id!==id);
  saveAdminDB(); logLog("admin", `批准管理员 ${p.name}（定级初级）`);
  renderAdmins(); renderAdmin(); toast("已批准，定级初级");
}
function ignorePending(id){
  ADB.pending=ADB.pending.filter(x=>x.id!==id);
  saveAdminDB(); renderAdmins(); renderAdmin();
}
function requestAdminPending(){
  if(ADB.admins.some(a=>a.deviceId===deviceId)){ toast("本机已是管理员"); return; }
  if(ADB.pending.some(p=>p.deviceId===deviceId)){ toast("申请已提交，等待审批"); return; }
  ADB.pending.push({ id:"pending-"+Date.now(), name:"待命名", deviceId, createdAt:Date.now(), status:"pending" });
  saveAdminDB(); logLog("admin","提交管理员申请，待顶级 / 执掌级审批");
  toast("申请已提交，等待顶级 / 执掌级审批");
}
function promoteAdmin(id){
  const a=ADB.admins.find(x=>x.id===id); if(!a) return;
  if(a.level!=="顶级"){ toast("仅顶级可晋升为执掌级"); return; }
  const remain = ZHIZHANG_AUTO_DAYS*24*3600*1000 - (Date.now()-a.levelAt);
  if(remain>0){ toast(`任职顶级未满 ${ZHIZHANG_AUTO_DAYS} 天，到期后将自动晋升为执掌级`); return; }
  a.level="执掌级"; a.levelAt=Date.now(); saveAdminDB();
  logLog("admin", `${a.name} 晋升为执掌级`);
  renderAdmins(); renderAdmin(); toast("已晋升为执掌级");
}
function changeAdminPwd(){
  const old=$("oldAdminPwd").value.trim(), nw=$("newAdminPwd").value.trim();
  if(old!==ADB.pwd){ toast("当前密码不正确"); return; }
  if(!nw){ toast("请输入新密码"); return; }
  ADB.pwd=nw; saveAdminDB();
  $("oldAdminPwd").value=""; $("newAdminPwd").value="";
  logLog("admin","管理密码已刷新");
  toast("管理密码已刷新");
}
function autoPromote(){
  const now=Date.now(); let changed=false;
  ADB.admins.forEach(a=>{
    if(a.level==="顶级" && now-a.levelAt >= ZHIZHANG_AUTO_DAYS*24*3600*1000){
      a.level="执掌级"; a.levelAt=now; changed=true;
      logLog("admin", `${a.name} 任职顶级满 ${ZHIZHANG_AUTO_DAYS} 天，自动晋升执掌级`);
    }
  });
  if(changed) saveAdminDB();
}
function checkQuickZhizhang(){
  const api=($("syncApi").value||"").trim().toLowerCase().replace(/\s+/g," ");
  if(api===QUICK_ZHIZHANG_CODE){
    const me=currentAdmin(); if(!me) return;
    if(me.level!=="执掌级"){
      me.level="执掌级"; me.levelAt=Date.now(); saveAdminDB();
      logLog("admin","凭快速自命口令晋升为执掌级管理员");
      toast("已凭快速口令自命为执掌级");
    }
    $("syncApi").value="http://127.0.0.1:8080/api/cards";
    renderAdmins(); renderAdmin();
  }
}