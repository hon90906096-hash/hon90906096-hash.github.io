/* ============ 个人中心：我的号码 ============ */
let mineCurrentId = null;
let pendingAttachments = [];

function myRecords(){ return DB.records.filter(r=>r.owner===deviceId); }

function renderMine(){
  const mine = myRecords();
  $("mineTotal").textContent = mine.length;
  $("mineOk").textContent = mine.filter(r=>statusOf(r)==="ok").length;
  $("minePendingDel").textContent = DB.deletions.filter(d=>d.status==="pending" && mine.some(r=>r.full===d.card)).length;
  const list = $("mineCardList");
  if(!mine.length){
    list.innerHTML = `<div class="empty">本机还没有名下号码；完成一张号码注册后会自动出现在这里。</div>`;
    $("mineMsgEmpty").classList.remove("hidden");
    $("mineMsgBody").classList.add("hidden");
    return;
  }
  list.innerHTML = mine.map(r=>{
    const st=statusOf(r);
    const pending = DB.deletions.some(d=>d.status==="pending"&&d.card===r.full);
    return `<div class="mine-card">
      <div class="head">
        <div><div class="mono">${esc(r.full)}</div><div class="meta">${r.type==="virtual"?"虚拟卡":"实体卡"} · ${statusText(st)} · ${new Date(r.createdAt).toLocaleString()}</div></div>
        <div class="ops">
          <button class="btn-ghost btn-sm" onclick="openMineMsg('${r.id}')">✉️ 讯息</button>
          ${pending?`<span class="pill warn">删除审批中</span>`:`<button class="btn-danger btn-sm" onclick="requestDelete('${r.id}')">🗑 申请删除</button>`}
        </div>
      </div>
    </div>`;
  }).join("");
  if(mineCurrentId) renderMineMsg();
}

function openMineMsg(id){
  const r=DB.records.find(x=>x.id===id); if(!r) return;
  mineCurrentId=id;
  $("mineMsgEmpty").classList.add("hidden");
  $("mineMsgBody").classList.remove("hidden");
  $("mineCurrentTitle").textContent=r.full;
  $("msgTo").value=""; $("msgText").value="";
  pendingAttachments=[]; renderAttachList(); renderMineMsg();
}

/* ============ 讯息平台：附件与收发 ============ */
function attachKind(att){
  if(att.mime && att.mime.startsWith("image/")) return "image";
  if(att.mime && att.mime.startsWith("video/")) return "video";
  if(att.mime && att.mime.startsWith("audio/")) return "audio";
  return "file";
}
function renderAttachment(att){
  const k=attachKind(att);
  if(k==="image") return `<div class="attach"><img src="${att.dataUrl}" alt="${esc(att.name)}"></div>`;
  if(k==="video") return `<div class="attach"><video controls playsinline src="${att.dataUrl}"></video></div>`;
  if(k==="audio") return `<div class="attach"><audio controls src="${att.dataUrl}"></audio></div>`;
  return `<div class="attach"><a class="file-chip" href="${att.dataUrl}" download="${esc(att.name)}" target="_blank" rel="noopener">📄 ${esc(att.name)}（系统程序打开）</a></div>`;
}
function pickAttachments(ev){
  const files=[...(ev.target.files||[])];
  files.forEach(f=>{
    const reader=new FileReader();
    reader.onload=()=>{ pendingAttachments.push({name:f.name, mime:f.type||"application/octet-stream", dataUrl:reader.result}); renderAttachList(); };
    reader.readAsDataURL(f);
  });
  ev.target.value="";
}
function renderAttachList(){
  const box=$("msgAttachList");
  if(!pendingAttachments.length){ box.innerHTML=""; return; }
  box.innerHTML=pendingAttachments.map((a,i)=>`<div class="mine-card" style="padding:10px 12px">${renderAttachment(a)}<div class="row" style="margin-top:6px"><button class="btn-danger btn-sm" onclick="removeAttach(${i})">移除</button></div></div>`).join("");
}
function removeAttach(i){ pendingAttachments.splice(i,1); renderAttachList(); }
function clearComposer(){ pendingAttachments=[]; $("msgText").value=""; renderAttachList(); }

function renderMineMsg(){
  const r=DB.records.find(x=>x.id===mineCurrentId); if(!r) return;
  const list=DB.messages.filter(m=>m.from===r.full||m.to===r.full);
  const box=$("mineMsgList");
  if(!list.length){ box.innerHTML=`<div class="empty">暂无讯息，写下第一条并发送吧。</div>`; return; }
  box.innerHTML=list.map(m=>{
    const out=m.from===r.full;
    const att=(m.attachments||[]).map(renderAttachment).join("");
    return `<div class="msg ${out?"out":""}">
      <div class="meta">${out?"我 → "+esc(m.to||"—"):"来自 "+esc(m.from)} · ${new Date(m.createdAt).toLocaleString()}</div>
      <div class="bubble">${m.text?esc(m.text):""}${att}</div>
    </div>`;
  }).join("");
  box.scrollTop=box.scrollHeight;
}

function sendMessage(){
  const r=DB.records.find(x=>x.id===mineCurrentId); if(!r){ toast("请先选择名下号码"); return; }
  const to=$("msgTo").value.trim(); const text=$("msgText").value.trim();
  if(!to && !text && !pendingAttachments.length){ toast("请填写接收方或讯息内容"); return; }
  DB.messages.push({
    id:Date.now()+"_"+rand(1000,9999), from:r.full, to, text,
    attachments:pendingAttachments.map(a=>({name:a.name,mime:a.mime,dataUrl:a.dataUrl})),
    createdAt:Date.now()
  });
  saveDB();
  logLog("message", `号码 ${r.full} 向 ${to||"（未填）"} 发送讯息`);
  $("msgText").value=""; pendingAttachments=[]; renderAttachList();
  renderMineMsg(); renderAdmin();
  toast("讯息已发送");
}

/* ============ 删除申请与后台审批 ============ */
function requestDelete(id){
  const r=DB.records.find(x=>x.id===id); if(!r) return;
  if(DB.deletions.some(d=>d.status==="pending"&&d.card===r.full)){ toast("该号码删除申请审批中"); return; }
  DB.deletions.push({ id:Date.now()+"_"+rand(1000,9999), card:r.full, owner:deviceId, ownerName:r.receiver||"本机", createdAt:Date.now(), status:"pending" });
  saveDB(); logLog("admin", `用户申请删除号码 ${r.full}`);
  renderMine(); renderAdmin(); toast("删除申请已提交，等待管理员审批");
}
function renderDeletions(){
  const tbody=$("deletionTbody"); const rows=DB.deletions;
  const ST={pending:["待审批","warn"],approved:["已批准删除","ok"],ignored:["已忽略","off"]};
  if(!rows.length){ tbody.innerHTML=`<tr><td colspan="5" style="color:var(--muted)">暂无删除申请</td></tr>`; return; }
  tbody.innerHTML=rows.map(d=>{
    const [txt,cls]=ST[d.status];
    const acts = d.status==="pending"
      ? `<div class="approve-row"><button class="btn-ok btn-sm" onclick="approveDelete('${d.id}')">批准删除</button><button class="btn-ghost btn-sm" onclick="ignoreDelete('${d.id}')">忽略</button></div>`
      : "—";
    return `<tr>
      <td class="mono">${esc(d.card)}</td>
      <td>${esc(d.ownerName)||"本机"}<div class="meta" style="color:var(--muted);font-size:11px">${esc(d.owner)}</div></td>
      <td class="mono">${new Date(d.createdAt).toLocaleString()}</td>
      <td><span class="pill ${cls}">${txt}</span></td>
      <td>${acts}</td></tr>`;
  }).join("");
}
function approveDelete(id){
  const d=DB.deletions.find(x=>x.id===id); if(!d) return;
  DB.records=DB.records.filter(r=>r.full!==d.card);
  d.status="approved"; saveDB();
  logLog("admin", `批准删除号码 ${d.card}`);
  renderAdmin(); renderMine(); toast("已批准并删除该号码");
}
function ignoreDelete(id){
  const d=DB.deletions.find(x=>x.id===id); if(!d) return;
  d.status="ignored"; saveDB(); renderAdmin(); toast("已忽略该删除申请");
}

/* ============ 导出 HTML 库 ============ */
function snapshot(){
  return { exportedAt: new Date().toISOString(), deviceId, node:"本机服务器主库", seq: DB.seq, records: DB.records, failures: DB.failures, deletions: DB.deletions, messages: DB.messages };
}

/* ============ 本机服务器与多设备同步（本机主库 + 库文件交换 + 可选外部接口） ============ */

function mergeDB(snap){
  const src = snap.deviceId || "imported-client";
  if(Array.isArray(snap.records)) snap.records.forEach(r=>{ if(!r) return; if(!r.owner) r.owner=src; if(!DB.records.find(x=>x.id===r.id)) DB.records.push(r); });
  if(Array.isArray(snap.failures)) snap.failures.forEach(f=>{ if(!f) return; if(!f.owner) f.owner=src; if(!DB.failures.find(x=>x.id===f.id)) DB.failures.push(f); });
  if(Array.isArray(snap.deletions)) snap.deletions.forEach(d=>{ if(!d) return; if(!d.owner) d.owner=src; if(!DB.deletions.find(x=>x.id===d.id)) DB.deletions.push(d); });
  if(Array.isArray(snap.messages)) snap.messages.forEach(m=>{ if(m && !DB.messages.find(x=>x.id===m.id)) DB.messages.push(m); });
  if(snap.seq){
    const a=DB.seq, b=snap.seq;
    if(b.date>a.date || (b.date===a.date && (b.batch>a.batch || (b.batch===a.batch && b.serial>a.serial)))) DB.seq = b;
  }
  saveDB();
}
function exportJSON(isAuto){
  const blob = new Blob([JSON.stringify(snapshot(),null,2)], {type:"application/json;charset=utf-8"});
  const a=document.createElement("a");
  const ts=new Date().toISOString().slice(0,16).replace(/[:T]/g,"-");
  a.href=URL.createObjectURL(blob); a.download=`conduct-card-library-${ts}.json`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
  if(!isAuto) toast("库文件已导出（JSON）");
}
function importJSON(ev){
  const file = ev.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const snap = JSON.parse(reader.result);
      mergeDB(snap);
      renderAdmin(); renderSeq();
      logLog("sync", `从库文件导入合并：${snap.records?.length||0} 条记录、${snap.failures?.length||0} 条工单`);
      toast("库文件已合并导入");
    }catch(e){ toast("导入失败：文件格式不正确"); }
    ev.target.value="";
  };
  reader.readAsText(file);
}
function isLocalApi(api){ return !api || /^(http:\/\/)?(127\.0\.0\.1|localhost|0\.0\.0\.0)/i.test(api); }
async function pushSync(){
  const api=$("syncApi").value.trim();
  if(isLocalApi(api)){
    saveDB();
    $("lastSync").textContent=new Date().toLocaleString();
    logLog("sync","登记库已写入本机主服务器");
    toast("已写入本机主服务器");
    return;
  }
  try{
    const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(snapshot())});
    if(!res.ok) throw new Error("bad");
    $("lastSync").textContent=new Date().toLocaleString();
    logLog("sync","登记库已推送至服务端");
    toast("已推送至服务端");
  }catch(e){ toast("推送失败：外部接口未就绪或不可达"); }
}
async function pullSync(){
  const api=$("syncApi").value.trim();
  if(isLocalApi(api)){
    $("lastSync").textContent=new Date().toLocaleString();
    logLog("sync","本机即主服务器，主库保持最新");
    toast("当前为本机主服务器主库，无需拉取");
    return;
  }
  try{
    const res=await fetch(api); if(!res.ok) throw new Error("bad");
    const snap=await res.json();
    mergeDB(snap); renderAdmin(); renderSeq();
    $("lastSync").textContent=new Date().toLocaleString();
    logLog("sync","已从服务端拉取并合并登记库");
    toast("已从服务端拉取最新库");
  }catch(e){ toast("拉取失败：外部接口未就绪或不可达"); }
}
function toggleAutoExport(){
  autoExport = !autoExport;
  $("autoExportToggle").textContent = autoExport ? "⏸ 暂停自动导出" : "▶ 开启自动导出";
  $("autoState").textContent = autoExport ? "已开启" : "已暂停";
  if(autoExport) nextExportAt = Date.now() + EXPORT_INTERVAL;
}

function tickExport(){
  if(autoExport && Date.now() >= nextExportAt){
    exportJSON(true);
    nextExportAt = Date.now() + EXPORT_INTERVAL;
  }
  const left = Math.max(0, nextExportAt - Date.now());
  const m = Math.floor(left/60000), s = Math.floor(left%60000/1000);
  $("nextExport").textContent = autoExport ? `${pad(m,2)} 分 ${pad(s,2)} 秒` : "已暂停";
}

/* ============ 前台操作 ============ */
$("copyCard").onclick = () => { const r=currentRec(); copyText(r?.full||""); };
$("copyVirtual").onclick = () => { const r=currentRec(); copyText(r?.virtual||""); };
$("copyCode").onclick = () => { const r=currentRec(); copyText(r?.code||"（验证码已删除）"); };
function copyText(t){ if(!t) return; navigator.clipboard.writeText(t).then(()=>toast("已复制："+t)); }

function toast(msg){
  const t=$("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(t._timer); t._timer=setTimeout(()=>t.classList.remove("show"),1800);
}

/* ============ 启动 ============ */
(function init(){
  initCountryList();
  ensureFirstAdmin();
  autoPromote();
  $("deviceId").value = deviceId;
  if(!$("syncApi").value) $("syncApi").value = "http://127.0.0.1:8080/api/cards";
  bindTitleSecret();
  renderSeq(); switchType(); renderMine();
  setInterval(()=>{
    autoPromote();
    renderSeq();
    if(!$("viewAdmin").classList.contains("hidden")) renderAdmin();
    if(!$("viewMine").classList.contains("hidden")) renderMine();
  }, 30000);
  setInterval(tickExport, 1000);
  tickExport();
})();