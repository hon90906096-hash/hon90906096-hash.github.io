/* ============ 后台渲染 ============ */
function renderAdmin(){
  const recs = DB.records;
  const ok = recs.filter(r=>statusOf(r)==="ok").length;
  const temp = recs.filter(r=>statusOf(r)==="temp").length;
  const off = recs.filter(r=>statusOf(r)==="off").length;
  $("statTotal").textContent = recs.length;
  $("statOk").textContent = ok;
  $("statTemp").textContent = temp;
  $("statOff").textContent = off;
  $("statFail").textContent = DB.failures.filter(f=>f.status==="pending").length;
  $("statDelPending").textContent = DB.deletions.filter(d=>d.status==="pending").length;
  $("statForeign").textContent = recs.filter(r=>!isMine(r)).length;
  $("serverRecCount").textContent = recs.length;
  renderFailures();
  renderDeletions();
  renderAdmins();
  renderDevices();

  $("batchMeta").textContent = `${pad(DB.seq.batch,2)} / 99`;
  $("serialMeta").textContent = `${pad(DB.seq.serial,2)} / 99`;
  $("batchFill").style.width = Math.min(100, DB.seq.batch/99*100)+"%";
  $("serialFill").style.width = Math.min(100, DB.seq.serial/99*100)+"%";
  $("adminSeq").textContent = `${DB.seq.date} · 批次 ${pad(DB.seq.batch,2)} · 序号 ${pad(DB.seq.serial,2)}`;
  const last = recs.length ? Math.max(...recs.map(r=>r.createdAt)) : Date.now();
  $("adminUpdated").textContent = new Date(last).toLocaleString();
  renderTable();
}

function renderDevices(){
  const tb=$("deviceTbody"); if(!tb) return;
  const agg=new Map();
  DB.records.forEach(r=>{ const o=r.owner||deviceId; agg.set(o,(agg.get(o)||0)+1); });
  const rows=[...agg].sort((a,b)=>b[1]-a[1]);
  $("deviceCount").textContent=rows.length;
  if(!rows.length){ tb.innerHTML=`<tr><td colspan="4" style="color:var(--muted)">暂无接入设备</td></tr>`; return; }
  tb.innerHTML=rows.map(([o,n])=>{
    const mine=o===deviceId;
    return `<tr><td class="mono">${mine?"本机":esc(o)}</td><td><span class="pill ${mine?"ok":"temp"}">${mine?"服务器主库":"外来客户端"}</span></td><td class="mono">${n}</td><td>${mine?"本机":"外来设备"}</td></tr>`;
  }).join("");
}
function isMine(r){ return !r.owner || r.owner===deviceId; }
function deviceLabel(r){ return isMine(r) ? "本机" : String(r.owner||"外来设备"); }
function renderTable(){
  const q = ($("searchBox").value||"").trim().toLowerCase();
  const rows = DB.records.filter(r => !q || [r.full,r.receiver,r.address,r.virtual,r.owner].some(x=>String(x||"").toLowerCase().includes(q)));
  const tbody = $("recordTbody");
  if(!rows.length){ tbody.innerHTML = `<tr><td colspan="8" style="color:var(--muted)">暂无登记记录</td></tr>`; return; }
  tbody.innerHTML = rows.map(r=>{
    const st = statusOf(r);
    const remain = Math.max(0, r.createdAt + VALID_DAYS - Date.now());
    const exp = r.registered ? "永久" : (statusOf(r)==="off" ? "已过期" : `${Math.floor(remain/86400000)} 天`);
    const mine=isMine(r);
    return `<tr>
      <td class="mono">${esc(r.full)}</td>
      <td>${r.type==="virtual"?"虚拟卡":"实体卡"}</td>
      <td class="mono"><span class="pill ${mine?"ok":"temp"}">${mine?"本机":"外来 · "+esc(deviceLabel(r))}</span></td>
      <td>${esc(r.receiver)||"—"}</td>
      <td class="addr">${esc(r.address)||"—"}</td>
      <td><span class="pill ${st}">${statusText(st)}</span></td>
      <td class="mono">${exp}</td>
      <td class="row">
        ${st!=="ok" ? `<button class="btn-ghost btn-sm" onclick="markOk('${r.id}')">管理员登记为永久</button>` : ""}
        <button class="btn-danger btn-sm" onclick="delRec('${r.id}')">删除</button>
      </td></tr>`;
  }).join("");
}

function markOk(id){
  const r = DB.records.find(x=>x.id===id); if(!r) return;
  r.registered = true; r.code = "";
  saveDB(); renderAdmin(); if(currentId===id) renderResult(r);
  toast("已标记为永久注册");
}
function delRec(id){
  DB.records = DB.records.filter(x=>x.id!==id);
  if(currentId===id) currentId=null;
  saveDB(); renderAdmin(); toast("记录已删除");
}
function addManual(){
  const full = $("addFull").value.trim();
  if(!full){ toast("请填写卡号"); return; }
  const rec = {
    id: Date.now()+"_"+rand(1000,9999),
    full, body: full.replace(/\s/g,""),
    type: $("addType").value,
    virtual: "", code: randomVirtual(12),
    createdAt: Date.now(), registered: false,
    owner: deviceId,
    receiver: $("addReceiver").value, address: $("addAddress").value, mailWay: "address"
  };
  DB.records.push(rec);
  saveDB();
  logLog("admin", `后台手动添加卡号 ${full}`);
  $("addFull").value=""; $("addReceiver").value=""; $("addAddress").value="";
  renderAdmin(); toast("已写入登记库");
}

/* ============ 失败工单（用户反馈 · 自动日志） ============ */
const FAIL_STATUS = { pending:["待处理","warn"], ignored:["已忽略","off"], resolved:["已处理","ok"] };

function submitFailure(){
  const card = $("failCard").value.trim() || (currentRec()?.full || "");
  const desc = $("failDesc").value.trim();
  if(!card){ toast("请先生成或填写失败卡号"); return; }
  const matched = DB.records.find(r=>r.full===card);
  if(matched && matched.registered){ toast("该号码已完成永久注册，无需提交工单"); return; }
  const autoLog = readRecentLogs(6);
  DB.failures.push({
    id: Date.now()+"_"+rand(1000,9999),
    card, desc, autoLog,
    status: "pending", note: "", createdAt: Date.now()
  });
  saveDB();
  failCount++;
  $("failCountText").textContent = failCount;
  $("failCountText").parentElement.style.color = failCount>=FAIL_THRESHOLD ? "var(--danger)" : "";
  $("failResult").classList.remove("hidden");
  $("failAutoLog").textContent = autoLog || "（日志中暂无更多记录）";
  logLog("failure", `提交失败工单：${card}；现象：${desc||"未填写"}`);
  $("failDesc").value = "";
  renderAdmin();
  toast("失败工单已提交，已推送至管理员控制台");
}

let editingFailureId = null;
function renderFailures(){
  const tbody = $("failTbody");
  const rows = DB.failures;
  if(!rows.length){ tbody.innerHTML = `<tr><td colspan="7" style="color:var(--muted)">暂无失败工单</td></tr>`; return; }
  tbody.innerHTML = rows.map(f=>{
    const [txt, cls] = FAIL_STATUS[f.status];
    const time = new Date(f.createdAt).toLocaleString();
    const editing = f.id===editingFailureId;
    const noteCell = editing
      ? `<input id="failNoteInput" value="${esc(f.note||"")}" placeholder="填入处理结论 / 原因" style="margin-bottom:8px">
         <div class="row">
           <button class="btn-ok btn-sm" onclick="saveResolve('${f.id}')">保存结论</button>
           <button class="btn-ghost btn-sm" onclick="cancelResolve()">取消</button>
         </div>`
      : (f.note?esc(f.note):"—");
    return `<tr>
      <td class="mono">${esc(f.card)}</td>
      <td class="addr"><div class="virtual-code" style="padding:8px;font-size:12px">${esc(f.autoLog)}</div></td>
      <td class="addr">${esc(f.desc)||"—"}</td>
      <td class="mono">${time}</td>
      <td><span class="pill ${cls}">${txt}</span></td>
      <td class="addr">${noteCell}</td>
      <td class="row">
        ${!editing && f.status!=="ignored"&&f.status!=="resolved"?`<button class="btn-ghost btn-sm" onclick="ignoreFailure('${f.id}')">忽略</button>`:""}
        ${!editing && f.status!=="resolved"?`<button class="btn-ok btn-sm" onclick="startResolve('${f.id}')">填结论</button>`:""}
        <button class="btn-danger btn-sm" onclick="delFailure('${f.id}')">删除</button>
      </td></tr>`;
  }).join("");
}
function ignoreFailure(id){
  const f = DB.failures.find(x=>x.id===id); if(!f) return;
  f.status="ignored"; saveDB(); logLog("admin", `忽略失败工单 ${f.card}`);
  renderAdmin(); toast("已忽略该工单");
}
function startResolve(id){ editingFailureId = id; renderAdmin(); }
function cancelResolve(){ editingFailureId = null; renderAdmin(); }
function saveResolve(id){
  const f = DB.failures.find(x=>x.id===id); if(!f){ editingFailureId=null; return; }
  const v = document.getElementById("failNoteInput");
  f.note = (v?v.value:"").trim();
  f.status="resolved";
  editingFailureId = null;
  saveDB(); logLog("admin", `处理失败工单 ${f.card}：${f.note||"标记已处理"}`);
  renderAdmin(); toast("工单已标记为已处理");
}
function delFailure(id){
  DB.failures = DB.failures.filter(x=>x.id!==id);
  if(editingFailureId===id) editingFailureId=null;
  saveDB(); renderAdmin(); toast("工单已删除");
}