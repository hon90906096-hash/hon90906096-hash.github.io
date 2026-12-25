let currentId = null;
let autoExport = true;
let nextExportAt = Date.now() + EXPORT_INTERVAL;
let failCount = 0;
const FAIL_THRESHOLD = 3;

/* ============ 后台日志（自动采集） ============ */
const LOGS = [];
function logLog(type, msg){
  LOGS.push({ t: Date.now(), type, msg });
  if(LOGS.length > 50) LOGS.shift();
}
function readRecentLogs(n = 5){
  return LOGS.slice(-n).map(x => `[${new Date(x.t).toLocaleTimeString()}] ${x.type}: ${x.msg}`).join("\n");
}
logLog("system", "登记终端已启动，日志监听中。");

/* ============ 校验算法 ============ */
function calcBase(digits13){
  const S = digits13.reduce((sum,d)=>sum+d*2,0);
  const Q = Math.floor(S/5);
  const R = Q - 50;
  const A = Math.abs(R);
  return parseInt(String(A).charAt(0),10);
}
function monthToCode(m){ return m<=9 ? String(m) : ["A","B","C"][m-10]; }
function randomVirtual(len=26){ let o=""; for(let i=0;i<len;i++) o+=VIRTUAL_SET[rand(0,VIRTUAL_SET.length-1)]; return o; }

/* ============ 流水号 ============ */
function takeSeq(){
  const today = todayKey();
  if(DB.seq.date !== today) DB.seq = { date: today, batch: 1, serial: 1 };
  const s = { ...DB.seq };
  DB.seq.serial += 1;
  if(DB.seq.serial > 99){ DB.seq.serial = 1; DB.seq.batch += 1; }
  if(DB.seq.batch > 99) return null;
  return s;
}
function renderSeq(){
  $("seqDate").textContent = DB.seq.date;
  $("seqBatch").textContent = pad(DB.seq.batch,2);
  $("seqSerial").textContent = pad(DB.seq.serial,2);
}

/* ============ 视图切换（后台入口隐蔽 + 二次密码校验） ============ */
let adminUnlocked = false, gatePassed = false, pwdPassed = false;
let titleClicks = 0, adminArmed = false;
function enterAdmin(){
  adminUnlocked = true;
  $("navAdmin").classList.remove("hidden");
  switchView("admin");
}
function hideGateViews(){
  $("viewPortal").classList.add("hidden");
  $("viewAdmin").classList.add("hidden");
  $("viewMine").classList.add("hidden");
  $("adminLock").classList.add("hidden");
  $("adminPwdLock").classList.add("hidden");
}
function switchView(v){
  if(v==="admin" && !adminUnlocked){ openAdmin(); return; }
  $("viewPortal").classList.toggle("hidden", v!=="portal");
  $("viewAdmin").classList.toggle("hidden", v!=="admin");
  $("viewMine").classList.toggle("hidden", v!=="mine");
  $("adminLock").classList.add("hidden");
  $("adminPwdLock").classList.add("hidden");
  $("navPortal").classList.toggle("active", v==="portal");
  $("navMine").classList.toggle("active", v==="mine");
  $("navAdmin").classList.toggle("admin-active", v==="admin");
  if(v==="admin"){ renderAdmin(); }
  if(v==="mine"){ renderMine(); }
}
function openAdmin(){
  if(adminUnlocked){ switchView("admin"); return; }
  hideGateViews();
  $("adminLock").classList.remove("hidden");
  $("lockHint").textContent = "";
  setTimeout(()=>$("adminKeyInput").focus(), 50);
}
function showPwdLock(){
  hideGateViews();
  $("adminPwdLock").classList.remove("hidden");
  $("pwdHint").textContent = "";
  setTimeout(()=>$("adminPwdInput").focus(), 50);
}
function closeLock(){
  $("adminLock").classList.add("hidden");
  gatePassed = false;
  switchView("portal");
}
function closePwdLock(){
  $("adminPwdLock").classList.add("hidden");
  gatePassed = false; pwdPassed = false;
  switchView("portal");
}
function unlockAdmin(){
  const v = $("adminKeyInput").value.trim();
  if(v === ADMIN_KEY){
    $("adminKeyInput").value = "";
    gatePassed = true;
    showPwdLock();
  }else{
    $("lockHint").textContent = "口令不正确，请重新输入。";
  }
}
function unlockAdminPwd(){
  const v = $("adminPwdInput").value.trim();
  if(v === ADB.pwd){
    $("adminPwdInput").value = "";
    pwdPassed = true;
    enterAdmin();
    toast("管理员密码校验通过，已进入后台");
  }else{
    $("pwdHint").textContent = "密码不正确，请重新输入。";
  }
}
/* 隐蔽入口：连点标题累计 5 次，开启口令通道（在邮寄地址栏输入口令） */
function bindTitleSecret(){
  document.querySelectorAll("header h1, .panel h2").forEach(t=>{
    t.style.cursor = "pointer";
    t.addEventListener("click", ()=>{
      if(adminUnlocked || adminArmed) return;
      titleClicks++;
      if(titleClicks >= 5){
        adminArmed = true;
        toast("隐藏通道已开启：请在邮寄地址栏输入口令");
        const addr = $("address"); if(addr) addr.focus();
      }
    });
  });
}

/* ============ 定位 ============ */
function regionFromLat(lat){
  if(lat>40) return "1";
  if(lat>32) return "3";
  if(lat>28) return "4";
  if(lat>22) return "5";
  return "5";
}
function applyCoord(lat, lon, source){
  const region = regionFromLat(lat);
  $("d1").value = region;
  const regionName = ($("d1").selectedOptions[0] || {}).textContent || region;
  $("locStatus").innerHTML = `${source}坐标：<b>${lat.toFixed(4)}, ${lon.toFixed(4)}</b>，已归属大区：<b>${regionName}</b>（请核对）。`;
}
function applyManualCoord(){
  const lat = parseFloat($("manualLat").value);
  const lon = parseFloat($("manualLon").value);
  if(isNaN(lat) || isNaN(lon)){ $("locStatus").innerHTML="请先填写有效的纬度和经度，再点击归属。"; return; }
  applyCoord(lat, lon, "手动");
}
$("applyCoord").onclick = applyManualCoord;

$("locateBtn").onclick = () => {
  const status = $("locStatus");
  const manualHint = "可在下方「归类区域码」直接选择，或填写经纬度后点「按经纬度归属大区」。";
  if(!navigator.geolocation){
    status.innerHTML="当前浏览器不支持自动定位。"+manualHint;
    return;
  }
  if(location.protocol === "file:"){
    status.innerHTML="当前为双击本地文件打开（file://），浏览器不会弹出定位授权，无法自动获取位置。"+manualHint;
    return;
  }
  if(!window.isSecureContext){
    status.innerHTML="当前为普通 http 非安全环境，浏览器不会弹出定位授权。"+manualHint;
    return;
  }
  status.innerHTML="定位中…，若浏览器弹出授权请求，请选择「允许」。";
  navigator.geolocation.getCurrentPosition(
    p => applyCoord(p.coords.latitude, p.coords.longitude, "已获取"),
    err => {
      let msg="自动定位失败。"+manualHint;
      if(err && err.code===1) msg="定位权限已被拒绝。可在浏览器站点设置里重新允许定位，或手动选择区域 / 填写经纬度。";
      else if(err && err.code===2) msg="暂时无法获取位置信息（定位信号不可用）。可手动选择区域或填写经纬度。";
      else if(err && err.code===3) msg="定位超时。可稍后重试，或手动选择区域 / 填写经纬度。";
      status.innerHTML=msg;
    },
    { enableHighAccuracy:false, timeout:10000, maximumAge:60000 }
  );
};

/* ============ 类型切换 ============ */
function switchType(){
  const v = document.querySelector('input[name="cardType"]:checked').value;
  $("physicalBox").classList.toggle("hidden", v!=="physical");
  $("virtualBox").classList.toggle("hidden", v!=="virtual");
  $("tabPhysical").classList.toggle("active", v==="physical");
  $("tabVirtual").classList.toggle("active", v==="virtual");
  $("copyVirtual").classList.toggle("hidden", v!=="virtual");
}

/* ============ 生成并登记 ============ */
$("genBtn").onclick = () => {
  const addr = $("address").value.trim();
  if(addr === ADMIN_KEY){
    if(!adminArmed){ toast("隐藏通道尚未开启"); return; }
    enterAdmin(); toast("管理员身份校验通过，已进入后台"); return;
  }

  const type = document.querySelector('input[name="cardType"]:checked').value;
  const s = takeSeq();
  if(!s){ toast("当日批次已达上限 99"); return; }

  const country = getCountryCode();
  const d1 = +$("d1").value, d2 = +$("d2").value;
  let city = $("cityCode").value.replace(/\D/g,"");
  city = pad(parseInt(city||rand(1,99),10)%100,2);
  let district = $("districtCode").value.replace(/\D/g,"");
  district = pad(parseInt(district||0,10)%10000,4);
  const trace = $("traceNo").value.trim() || monthToCode(new Date().getMonth()+1);

  const infoStr = `${d1}${d2}${city}${district}${pad(s.batch,2)}${pad(s.serial,2)}`;
  const digits13 = infoStr.split("").map(c=>parseInt(c,10)||1);
  const base = calcBase(digits13);
  const check2 = (base*2)%10;
  const body = infoStr + trace + pad(base,1) + pad(check2,1);
  const full = `+${country} ${body.slice(0,4)} ${body.slice(4,8)} ${body.slice(8,12)} ${body.slice(12,15)}`;

  const rec = {
    id: Date.now() + "_" + rand(1000,9999),
    full, body, type,
    virtual: type==="virtual" ? randomVirtual(26) : "",
    code: randomVirtual(12),
    createdAt: Date.now(),
    registered: false,
    owner: deviceId,
    receiver: $("receiver").value,
    address: addr,
    mailWay: document.querySelector('input[name="mailWay"]:checked').value
  };
  DB.records.push(rec);
  saveDB();
  currentId = rec.id;
  logLog("register", `生成并登记卡号 ${full}（${type==="virtual"?"虚拟卡":"实体卡"}）`);
  renderSeq();
  renderResult(rec);
  if(!$("failCard").value) $("failCard").value = full;
  toast("注册号已生成并写入登记库");
};

/* ============ 前台渲染 ============ */
function currentRec(){ return DB.records.find(r=>r.id===currentId) || null; }

function renderResult(rec){
  $("resultBox").classList.add("show");
  $("fullNumber").innerHTML = formatFull(rec.full);
  const b = rec.body;
  const segs = [
    {pos:"第 1 位",val:b[0],desc:"归类区域码",cls:"s1"},
    {pos:"第 2 位",val:b[1],desc:"一级行政区号",cls:"s2"},
    {pos:"第 3–4 位",val:b.slice(2,4),desc:"市编号",cls:"s3"},
    {pos:"第 5–8 位",val:b.slice(4,8),desc:"区政号",cls:"s4"},
    {pos:"第 9–12 位",val:b.slice(8,12),desc:"批次 / 序号",cls:"s5"},
    {pos:"第 13 位",val:b[12],desc:"溯源时间号",cls:"s6"},
    {pos:"第 14–15 位",val:b.slice(13,15),desc:"校验码",cls:"s7"}
  ];
  $("segGrid").innerHTML = segs.map(x=>`
    <div class="seg-card"><div class="pos">${x.pos}</div><div class="val ${x.cls}">${x.val}</div><div class="desc">${x.desc}</div></div>`).join("");
  $("virtualBoxResult").classList.toggle("hidden", rec.type!=="virtual");
  if(rec.type==="virtual") $("virtualVal").textContent = rec.virtual;
  $("copyVirtual").classList.toggle("hidden", rec.type!=="virtual");
  updateExpire(rec);
}

function formatFull(full){
  const parts = full.split(" ");
  const prefix = parts[0], bodyParts = parts.slice(1);
  const colors = ["s1","s2","s3","s4","s5","s6","s7"];
  let html = `<span class="prefix">${prefix}</span> `;
  bodyParts.forEach((p,i)=>{ html += `<span class="seg ${colors[i]||"s7"}">${p}</span>`; if(i<bodyParts.length-1) html+=" "; });
  return html;
}

function statusOf(rec){
  if(rec.registered) return "ok";
  if(rec.createdAt + VALID_DAYS < Date.now()) return "off";
  return "temp";
}
function statusText(s){ return s==="ok"?"永久有效":s==="off"?"已过期":"临时待注册"; }

function updateExpire(rec){
  const st = statusOf(rec);
  if(st==="ok"){
    $("countdown").textContent="已永久有效";
    $("statusPill").textContent="永久"; $("statusPill").className="pill ok";
    $("regHint").textContent="已由管理员登记确认，验证码自动删除，卡号永久有效。"; return;
  }
  if(st==="off"){ $("countdown").textContent="已过期，验证码已清空"; $("statusPill").textContent="已过期"; $("statusPill").className="pill off"; return; }
  const remain = rec.createdAt + VALID_DAYS - Date.now();
  const d=Math.floor(remain/86400000), h=Math.floor(remain%86400000/3600000), m=Math.floor(remain%3600000/60000);
  $("countdown").textContent=`${d} 天 ${h} 时 ${m} 分`;
  $("statusPill").textContent="临时凭证"; $("statusPill").className="pill temp";
}