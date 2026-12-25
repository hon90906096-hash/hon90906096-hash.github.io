/* 后台静态外壳（拆分生成，init 前注入 #viewAdmin） */
document.getElementById('viewAdmin').innerHTML = `
    <section class="panel">
      <h2><span class="num admin">A</span> 注册概览</h2>
      <div class="note" style="margin-bottom:16px">隐私保护：各号码的讯息内容仅由号码本人在「我的号码 · 讯息平台」查看；管理员后台不展示、也无法调取任何用户讯息。</div>
      <div class="grid-4">
        <div class="stat-card"><div class="k">累计登记</div><div class="v admin" id="statTotal">0</div></div>
        <div class="stat-card"><div class="k">已永久注册</div><div class="v ok" id="statOk">0</div></div>
        <div class="stat-card"><div class="k">临时待注册</div><div class="v warn" id="statTemp">0</div></div>
        <div class="stat-card"><div class="k">已过期</div><div class="v" id="statOff">0</div></div>
        <div class="stat-card"><div class="k">待处理失败</div><div class="v warn" id="statFail">0</div></div>
        <div class="stat-card"><div class="k">待审批删除</div><div class="v admin" id="statDelPending">0</div></div>
        <div class="stat-card"><div class="k">外来设备登记</div><div class="v warn" id="statForeign">0</div></div>
      </div>
      <div class="grid" style="margin-top:16px">
        <div class="progress">
          <div class="meta"><span>当日批次进度</span><span id="batchMeta">01 / 99</span></div>
          <div class="bar"><div class="fill" id="batchFill" style="width:0%"></div></div>
        </div>
        <div class="progress">
          <div class="meta"><span>批内序号进度</span><span id="serialMeta">01 / 99</span></div>
          <div class="bar"><div class="fill" id="serialFill" style="width:0%"></div></div>
        </div>
      </div>
      <div class="seq-bar">
        <div class="seq-item"><span class="k">当前流水</span><span class="v" id="adminSeq">—</span></div>
        <div class="seq-item"><span class="k">最近更新</span><span class="v" id="adminUpdated">—</span></div>
        <div class="seq-item"><span class="k">下次自动导出</span><span class="v" id="nextExport">—</span></div>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">B</span> 注册记录（实时同步）</h2>
      <div class="row" style="margin-bottom:14px">
        <input id="searchBox" placeholder="🔍 搜索卡号 / 收件人 / 地址" oninput="renderTable()">
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>卡号</th><th>类型</th><th>来源设备</th><th>收件人</th><th>地址 / 驿站</th><th>状态</th><th>有效期</th><th>操作</th></tr></thead>
          <tbody id="recordTbody"></tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">C</span> 失败工单（用户反馈 · 自动日志）</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>卡号</th><th>自动采集原因（后台日志）</th><th>用户描述</th><th>提交时间</th><th>状态</th><th>管理员处理结论</th><th>操作</th></tr></thead>
          <tbody id="failTbody"></tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">D</span> 手动添加注册</h2>
      <div class="grid">
        <div><label>卡号（完整，含前缀）</label><input id="addFull" placeholder="+86 5344 3885 1628 531"></div>
        <div>
          <label>卡片类型</label>
          <select id="addType"><option value="physical">实体卡</option><option value="virtual">虚拟卡</option></select>
        </div>
        <div><label>收件人</label><input id="addReceiver" placeholder="收件人姓名"></div>
        <div><label>邮寄地址 / 驿站</label><input id="addAddress" placeholder="地址或驿站"></div>
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn-admin" onclick="addManual()">＋ 添加并写入登记库</button>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">E</span> 库导出与更新</h2>
      <div class="export-box">
        <div class="stat-card">
          <div class="k">手动导出库文件（JSON）</div>
          <div class="note" style="margin-top:8px">导出包含全部登记记录、失败工单与流水进度的 JSON 库文件，可用于更新离线库或跨设备交换。</div>
          <div class="row" style="margin-top:12px"><button class="btn-primary" onclick="exportJSON(false)">⬇ 立即导出库文件（JSON）</button></div>
        </div>
        <div class="stat-card">
          <div class="k">自动导出（每小时覆盖一次）</div>
          <div class="note" style="margin-top:8px">每 1 小时自动生成一次库快照并覆盖更新；下次倒计时见概览区。</div>
          <div class="row" style="margin-top:12px">
            <button class="btn-ghost" id="autoExportToggle" onclick="toggleAutoExport()">⏸ 暂停自动导出</button>
            <span class="loc-status" id="autoState">已开启</span>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">F</span> 本机服务器与多设备同步</h2>
      <div class="note">默认把本机电脑作为<b>服务器主机</b>：本机保存主登记库，即本机服务器；其它设备作为客户端，通过导出 / 导入 JSON 库文件与本机主库交换记录，按卡号 / 工单 ID 自动去重。如需对接外部常驻服务端，可在下方填写外部接口地址。</div>
      <div class="grid" style="margin-top:16px">
        <div><label>本机设备标识（服务器节点）</label><input id="deviceId" placeholder="自动生成，可自定义"></div>
        <div><label>本机服务器地址（默认本机回环，可改为外部接口）</label><input id="syncApi" placeholder="http://127.0.0.1:8080/api/cards" oninput="checkQuickZhizhang()"></div>
      </div>
      <div class="seq-bar" style="margin-top:16px">
        <div class="seq-item"><span class="k">本机节点角色</span><span class="v" style="font-size:15px">本机服务器（主库）</span></div>
        <div class="seq-item"><span class="k">主库记录数</span><span class="v" id="serverRecCount">0</span></div>
        <div class="seq-item"><span class="k">接入设备数</span><span class="v" id="deviceCount">0</span></div>
        <div class="seq-item"><span class="k">最近同步</span><span class="v" id="lastSync" style="font-size:15px">—</span></div>
      </div>
      <div class="stat-card" style="margin-top:14px">
        <div class="k">接入设备清单（本机主库统一登记，含外来客户端）</div>
        <div class="table-wrap" style="margin-top:10px">
          <table>
            <thead><tr><th>设备标识</th><th>角色</th><th>登记记录数</th><th>归属</th></tr></thead>
            <tbody id="deviceTbody"></tbody>
          </table>
        </div>
      </div>
      <div class="export-box" style="margin-top:16px">
        <div class="stat-card">
          <div class="k">本机主库（服务器）· 库文件交换</div>
          <div class="note" style="margin-top:8px">本机即主服务器：导出 JSON 快照给其它客户端，或把其它设备的库文件导入本机主库合并；按卡号 / 工单 ID 自动去重。</div>
          <div class="row" style="margin-top:12px">
            <button class="btn-ghost" onclick="exportJSON()">⬇ 导出本机主库 JSON</button>
            <button class="btn-ghost" onclick="document.getElementById('importFile').click()">📂 导入客户端库文件</button>
            <input type="file" id="importFile" accept="application/json" class="hidden" onchange="importJSON(event)">
          </div>
        </div>
        <div class="stat-card">
          <div class="k">外部服务端实时同步（可选）</div>
          <div class="note" style="margin-top:8px">接口留空或为本机回环时，直接读写本机主库；填写外部常驻地址后，可向其推送 / 拉取登记库。</div>
          <div class="row" style="margin-top:12px">
            <button class="btn-admin" onclick="pushSync()">⇪ 推送登记库</button>
            <button class="btn-admin" onclick="pullSync()">⇩ 拉取登记库</button>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">G</span> 删除审批通知（用户申请 · 待管理员处理）</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>卡号</th><th>申请人 / 设备</th><th>申请时间</th><th>状态</th><th>操作</th></tr></thead>
          <tbody id="deletionTbody"></tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <h2><span class="num admin">I</span> 管理员与权限</h2>
      <div class="note" style="margin-bottom:16px">当前登录管理员：<b id="currentAdminName">—</b> · 等级：<b id="currentAdminLevel">—</b>。等级由低到高：初级 → 中级 → 高级 → 职业高层 → 顶级 → 执掌级。执掌级只能由顶级满 3 天自动晋升，或经快速自命口令产生；顶级可管理其他等级。</div>
      <div class="grid" style="margin-bottom:16px">
        <div><label>修改本人身份 / 命名</label><input id="selfAdminName" placeholder="当前管理员称呼"></div>
        <div class="row" style="align-items:end"><button class="btn-ghost btn-sm" onclick="saveSelfName()">💾 保存本人身份</button></div>
      </div>

      <div class="stat-card" style="margin-bottom:16px">
        <div class="k">管理员名册</div>
        <div class="table-wrap" style="margin-top:10px">
          <table>
            <thead><tr><th>姓名 / 身份</th><th>等级</th><th>任职时间</th><th>操作</th></tr></thead>
            <tbody id="adminListTbody"></tbody>
          </table>
        </div>
      </div>

      <div class="grid" style="margin-top:16px">
        <div class="stat-card">
          <div class="k">任命新管理员（命名 + 定级）</div>
          <div class="grid" style="margin-top:10px">
            <div><label>姓名 / 身份</label><input id="newAdminName" placeholder="如新管理员称呼"></div>
            <div><label>等级</label><select id="newAdminLevel"></select></div>
          </div>
          <div class="row" style="margin-top:12px">
            <button class="btn-admin btn-sm" onclick="appointAdmin()">＋ 命名并任命</button>
          </div>
        </div>
        <div class="stat-card">
          <div class="k">修改管理密码（二次校验密码）</div>
          <div class="grid" style="margin-top:10px">
            <div><label>当前密码</label><input id="oldAdminPwd" type="password" placeholder="当前管理员密码"></div>
            <div><label>新密码</label><input id="newAdminPwd" type="password" placeholder="新密码"></div>
          </div>
          <div class="row" style="margin-top:12px">
            <button class="btn-ghost btn-sm" onclick="changeAdminPwd()">🔄 刷新密码</button>
          </div>
        </div>
      </div>

      <div class="stat-card" style="margin-top:16px">
        <div class="k">待审批管理员申请（仅顶级 / 执掌级可见）</div>
        <div class="table-wrap" style="margin-top:10px">
          <table>
            <thead><tr><th>申请人</th><th>设备</th><th>申请时间</th><th>状态</th><th>操作</th></tr></thead>
            <tbody id="adminPendingTbody"></tbody>
          </table>
        </div>
      </div>
    </section>
`;