// 太陽能智慧節能小屋：統整儀表板（由 smarthome 的 web_server 以 js_include 提供）
// 原始 ESPHome 頁面：網址後面加 #raw（需要網路才會顯示）
(function () {
  if (location.hash === "#raw") return;

  // ---------- 版面 ----------
  const css = `
  :root{--bg:#f4f6f8;--card:#fff;--ink:#1f2933;--mute:#6b7785;--line:#e3e8ee;
        --ok:#1f9d55;--warn:#d97706;--bad:#d64545;--info:#2b6cb0;--acc:#0f766e}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);
       font-family:"Microsoft JhengHei","PingFang TC","Noto Sans TC",system-ui,sans-serif}
  esp-app{display:none!important}
  header{background:#12343b;color:#fff;padding:14px 20px;display:flex;flex-wrap:wrap;
         align-items:center;gap:10px 18px}
  header h1{font-size:20px;margin:0;font-weight:700;letter-spacing:.5px}
  .chips{display:flex;gap:8px;flex-wrap:wrap}
  .chip{font-size:13px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.12)}
  .chip i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:#9aa5b1}
  .chip.on i{background:#34d399}.chip.off i{background:#f87171}
  #banner{display:none;padding:12px 20px;font-weight:700;color:#fff;background:var(--bad)}
  #banner.show{display:block}
  #banner.sim{background:var(--warn)}
  main{max-width:1180px;margin:0 auto;padding:16px;display:grid;gap:16px;
       grid-template-columns:repeat(auto-fit,minmax(340px,1fr))}
  section{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}
  section h2{font-size:16px;margin:0 0 4px}
  section .sub{font-size:12.5px;color:var(--mute);margin:0 0 12px}
  .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
  .kpi{border:1px solid var(--line);border-radius:10px;padding:10px 12px}
  .kpi .l{font-size:12.5px;color:var(--mute)}
  .kpi .v{font-size:26px;font-weight:700;margin-top:2px;font-variant-numeric:tabular-nums}
  .kpi .v small{font-size:14px;font-weight:500;color:var(--mute);margin-left:3px}
  .kpi canvas{width:100%;height:34px;display:block;margin-top:6px}
  .row{display:flex;align-items:center;justify-content:space-between;gap:10px;
       padding:9px 0;border-top:1px solid var(--line)}
  .row:first-of-type{border-top:0}
  .row .name{font-size:14.5px}
  .row .hint{font-size:12px;color:var(--mute)}
  .pill{font-size:13px;font-weight:700;padding:3px 10px;border-radius:999px;background:#edf2f7;color:var(--mute)}
  .pill.ok{background:#e6f6ec;color:var(--ok)}.pill.bad{background:#fde8e8;color:var(--bad)}
  .pill.warn{background:#fef3c7;color:var(--warn)}.pill.info{background:#e6eefa;color:var(--info)}
  .sw{position:relative;width:46px;height:26px;flex:none;cursor:pointer}
  .sw input{display:none}
  .sw span{position:absolute;inset:0;border-radius:999px;background:#cbd2d9;transition:.2s}
  .sw span:before{content:"";position:absolute;width:20px;height:20px;left:3px;top:3px;
       border-radius:50%;background:#fff;transition:.2s}
  .sw input:checked+span{background:var(--acc)}
  .sw input:checked+span:before{transform:translateX(20px)}
  .num{display:flex;align-items:center;gap:8px}
  .num input[type=range]{width:140px}
  .num b{min-width:62px;text-align:right;font-variant-numeric:tabular-nums}
  .num input[type=number]{width:76px;font-size:15px;padding:3px 6px;border:1px solid #cbd2d9;border-radius:6px;
       text-align:right;font-variant-numeric:tabular-nums}
  .num .u{font-size:13px;color:var(--mute);min-width:26px}
  .tree{display:flex;gap:12px;align-items:center}
  .tree i{width:22px;height:22px;border-radius:50%;opacity:.15;display:inline-block}
  .tree i.r{background:#e53e3e}.tree i.y{background:#ecc94b}.tree i.g{background:#38a169}
  .rgb{width:22px;height:22px;border-radius:50%;border:1px solid var(--line);display:inline-block}
  .gauge{position:relative;height:12px;border-radius:6px;margin:8px 0 2px;
         background:linear-gradient(90deg,#f56565 0%,#f6ad55 40%,#68d391 70%,#48bb78 100%)}
  .gauge .needle{position:absolute;top:-4px;width:4px;height:20px;background:#1a202c;border-radius:2px}
  .gauge .th{position:absolute;top:-6px;width:2px;height:24px;background:#1a202c;opacity:.45}
  .gscale{display:flex;justify-content:space-between;font-size:11px;color:var(--mute)}
  button.btn{border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 12px;cursor:pointer}
  footer{text-align:center;font-size:12px;color:var(--mute);padding:6px 0 18px}
  @keyframes blinkA{0%,49%{opacity:1}50%,100%{opacity:.15}}
  `;
  document.head.insertAdjacentHTML("beforeend",
    '<meta name="viewport" content="width=device-width,initial-scale=1"><style>' + css + "</style>");
  document.title = "太陽能智慧節能小屋";

  const html = `
  <header>
    <h1>☀️ 太陽能智慧節能小屋</h1>
    <div class="chips">
      <span class="chip" id="chip-self"><i></i>應用板 smarthome</span>
      <span class="chip" id="chip-C1"><i></i>照度板 lightcontroller</span>
      <span class="chip" id="chip-C2"><i></i>電池板 vtsmartsolar</span>
    </div>
  </header>
  <div id="banner"></div>
  <main>
    <section>
      <h2>🔋 太陽能系統</h2>
      <p class="sub">由另外兩塊板子量測，透過 Wi-Fi 傳到這裡</p>
      <div class="kpis">
        <div class="kpi"><div class="l">電池電壓</div><div class="v" data-v="C4" data-d="2">--<small>V</small></div><canvas id="sp-C4"></canvas></div>
        <div class="kpi"><div class="l">太陽能板功率</div><div class="v" data-v="C5" data-d="0">--<small>W</small></div><canvas id="sp-C5"></canvas></div>
        <div class="kpi"><div class="l">照度</div><div class="v" data-v="C3" data-d="0">--<small>lux</small></div><canvas id="sp-C3"></canvas></div>
      </div>
      <div style="margin-top:14px">
        <div class="row" style="border:0;padding-bottom:0"><span class="name">電池電量（判斷用）</span><b id="bused">-- V</b></div>
        <div class="gauge" id="gauge"><div class="th" id="g-th"></div><div class="needle" id="g-n"></div></div>
        <div class="gscale"><span>10.5V</span><span>11.5</span><span>12.0</span><span>12.5</span><span>13.0V</span></div>
      </div>
      <div class="row" style="margin-top:8px"><div><div class="name">電量燈（RGB）</div><div class="hint">黃呼吸＝低電量｜藍呼吸＝中電量｜綠＝高電量｜紅閃＝有人</div></div>
        <span class="rgb" id="rgbDot"></span></div>
      <div class="row"><div><div class="name">發電紅綠燈</div><div class="hint">紅＝不發電｜黃＝微弱發電｜綠＝發電充足</div></div>
        <span class="tree" id="tree"><i class="r"></i><i class="y"></i><i class="g"></i></span></div>
      <div class="row"><span class="hint" id="treeText">--</span></div>
    </section>

    <section>
      <h2>🏠 房間環境</h2>
      <p class="sub">應用板上的感測器</p>
      <div class="kpis">
        <div class="kpi"><div class="l">溫度</div><div class="v" data-v="B1" data-d="0">--<small>°C</small></div></div>
        <div class="kpi"><div class="l">濕度</div><div class="v" data-v="B2" data-d="0">--<small>%</small></div></div>
        <div class="kpi"><div class="l">光敏電壓</div><div class="v" data-v="A3" data-d="2">--<small>V</small></div></div>
      </div>
      <div style="margin-top:10px">
        <div class="row"><span class="name">有人（PIR）</span><span class="pill" id="pill-A1">--</span></div>
        <div class="row"><span class="name">室內亮暗（光敏）</span><span class="pill" id="pill-A2">--</span></div>
      </div>
    </section>

    <section>
      <h2>💡 負載控制</h2>
      <p class="sub">打開「自動」由系統控制；關掉「自動」才能手動開關</p>
      <div class="row"><div><div class="name">照明燈</div><div class="hint" id="lightHint">自動：天暗才亮、白天關（節能），低電量時關</div></div>
        <span class="pill" id="pill-A5">--</span></div>
      <div class="row"><span class="name">　照明自動</span><label class="sw"><input type="checkbox" data-sw="A0"><span></span></label></div>
      <div class="row"><span class="name">　手動開關照明</span><label class="sw"><input type="checkbox" data-light="A5"><span></span></label></div>

      <div class="row"><div><div class="name">風扇</div><div class="hint" id="fanHint">自動：依溫度調速</div></div>
        <span class="pill" id="pill-B5">--</span></div>
      <div class="row"><span class="name">　風扇自動</span><label class="sw"><input type="checkbox" data-sw="B4"><span></span></label></div>
      <div class="row"><span class="name">　手動風速</span><div class="num">
        <input type="range" min="0" max="100" step="5" id="fanRange"><b id="fanVal">--</b></div></div>
      <div class="row"><span class="name">　起轉溫度</span><div class="num" data-num="B3"></div></div>
      <div class="row"><span class="name">　全速溫度</span><div class="num" data-num="B6"></div></div>
    </section>

    <section>
      <h2>⚠️ 低電量保護（展示用）</h2>
      <p class="sub">電池低於門檻 → 關閉風扇、照明、聖誕樹；回升到門檻 +0.5V 才恢復</p>
      <div class="row"><span class="name">低電量警示</span><span class="pill" id="pill-C9">--</span></div>
      <div class="row"><span class="name">低電量門檻</span><div class="num" data-num="C12"></div></div>
      <div class="row"><div><div class="name">高電量門檻</div><div class="hint">電量燈：以上＝綠，低電量門檻～這裡＝藍</div></div><div class="num" data-num="C15"></div></div>
      <div class="row"><div><div class="name">模擬模式</div><div class="hint">開啟後改用下面的模擬電壓判斷</div></div>
        <label class="sw"><input type="checkbox" data-sw="C13"><span></span></label></div>
      <div class="row"><span class="name">模擬電池電壓</span><div class="num" data-num="C14"></div></div>
    </section>

    <section>
      <h2>⚙️ 設定</h2>
      <p class="sub">調整後會自動儲存</p>
      <div class="row"><span class="name">發電門檻（低於＝不發電）</span><div class="num" data-num="C10"></div></div>
      <div class="row"><span class="name">發電充足門檻</span><div class="num" data-num="C11"></div></div>
      <div class="row"><span class="name">天暗門檻（光敏電壓）</span><div class="num" data-num="A4"></div></div>
      <div class="row"><span class="name">電量燈（RGB）</span><label class="sw"><input type="checkbox" data-sw="A7"><span></span></label></div>
      <div class="row"><span class="name">有人時紅色警示</span><label class="sw"><input type="checkbox" data-sw="A8"><span></span></label></div>
      <div class="row"><span class="name">應用板重新開機</span><button class="btn" id="btnRestart">重新開機</button></div>
    </section>
  </main>
  <footer>資料每 2 秒更新｜原始 ESPHome 頁面：網址後加 <code>#raw</code> 並重新整理（需要網路）</footer>`;
  document.body.innerHTML = html;

  // ---------- 資料 ----------
  const ent = {};      // 代號（A1、C3…）→ {key, domain, oid, data}
  const keyToCode = {};
  const hist = { C3: [], C4: [], C5: [] };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  function codeOf(name) {
    if (name === "重新開機") return "RESTART";
    const m = /^([A-C]\d+)\s/.exec(name || "");
    return m ? m[1] : null;
  }
  function post(code, action, params) {
    const e = ent[code]; if (!e) return;
    let url = "/" + e.domain + "/" + e.oid + "/" + action;
    if (params) url += "?" + new URLSearchParams(params).toString();
    fetch(url, { method: "POST" });
  }
  const st = (c) => (ent[c] ? ent[c].data : {});
  const val = (c) => { const d = st(c); return typeof d.value === "number" ? d.value : NaN; };
  const isOn = (c) => { const d = st(c); return d.value === true || d.state === "ON"; };

  // ---------- 控制項 ----------
  $$("[data-sw]").forEach((el) => el.addEventListener("change", () =>
    post(el.dataset.sw, el.checked ? "turn_on" : "turn_off")));
  $$("[data-light]").forEach((el) => el.addEventListener("change", () =>
    post(el.dataset.light, el.checked ? "turn_on" : "turn_off")));
  const fanRange = $("#fanRange");
  fanRange.addEventListener("input", () => { $("#fanVal").textContent = fanRange.value + "%"; });
  fanRange.addEventListener("change", () => {
    const v = +fanRange.value;
    if (isOn("B4")) post("B4", "turn_off");   // 手動調速時自動關閉風扇自動模式
    if (v <= 0) post("B5", "turn_off"); else post("B5", "turn_on", { speed_level: v });
  });
  $("#btnRestart").addEventListener("click", () => {
    if (confirm("確定要讓應用板重新開機嗎？")) post("RESTART", "turn_on");
  });

  function buildNum(box) {
    const c = box.dataset.num, d = st(c);
    if (box.dataset.built || d.min_value === undefined) return;
    box.dataset.built = 1;
    const uom = d.uom || "";
    const lim = `min="${d.min_value}" max="${d.max_value}" step="${d.step}"`;
    box.innerHTML = `<input type="range" ${lim}><input type="number" ${lim}><span class="u">${uom}</span>`;
    const [r, n] = box.querySelectorAll("input");
    const dec = (String(d.step).split(".")[1] || "").length;
    const send = (v) => {                       // 限制在範圍內、對齊間距後送出
      v = Math.min(d.max_value, Math.max(d.min_value, +v));
      v = Math.round(v / d.step) * d.step;
      r.value = v; n.value = v.toFixed(dec);
      post(c, "set", { value: v.toFixed(dec) });
      setTimeout(() => delete box.dataset.busy, 1500);
    };
    r.addEventListener("input", () => { n.value = (+r.value).toFixed(dec); box.dataset.busy = 1; });
    r.addEventListener("change", () => send(r.value));
    n.addEventListener("focus", () => { box.dataset.busy = 1; });
    n.addEventListener("change", () => { if (n.value !== "" && !isNaN(+n.value)) send(n.value); });
    n.addEventListener("keydown", (e) => { if (e.key === "Enter") n.blur(); });
    n.addEventListener("blur", () => setTimeout(() => delete box.dataset.busy, 1500));
    box._r = r; box._n = n; box._dec = dec;
  }

  // ---------- 小型折線圖 ----------
  function spark(code) {
    const cv = document.getElementById("sp-" + code); if (!cv) return;
    const pts = hist[code]; const w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * 2; cv.height = h * 2; const g = cv.getContext("2d"); g.scale(2, 2);
    g.clearRect(0, 0, w, h); if (pts.length < 2) return;
    const vs = pts.map((p) => p[1]); let lo = Math.min(...vs), hi = Math.max(...vs);
    if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
    const t0 = Date.now() - 600000;
    g.strokeStyle = "#0f766e"; g.lineWidth = 1.5; g.beginPath();
    pts.forEach((p, i) => { const x = (p[0] - t0) / 600000 * w, y = h - 2 - (p[1] - lo) / (hi - lo) * (h - 4);
      i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
  }

  // ---------- 畫面更新 ----------
  function pill(id, text, cls) { const el = $(id); if (!el) return; el.textContent = text; el.className = "pill " + (cls || ""); }

  function render() {
    $$("[data-v]").forEach((el) => {
      const v = val(el.dataset.v), u = el.querySelector("small").outerHTML;
      el.innerHTML = (isNaN(v) ? "--" : v.toFixed(+el.dataset.d)) + u;
    });
    // 連線
    $("#chip-self").className = "chip " + (alive ? "on" : "off");
    ["C1", "C2"].forEach((c) => { $("#chip-" + c).className = "chip " + (ent[c] ? (isOn(c) ? "on" : "off") : ""); });
    // 低電量橫幅
    const low = isOn("C9"), sim = isOn("C13");
    const bn = $("#banner");
    const c8 = st("C8").state || "", warn8 = c8 !== "" && !c8.startsWith("正常") && !low && !sim;
    bn.className = (low || sim || warn8 ? "show " : "") + (!low && (sim || warn8) ? "sim" : "");
    bn.textContent = low ? "⚠️ 電池低電量：已自動關閉風扇、照明、紅綠燈" + (sim ? "（模擬模式）" : "")
                   : sim ? "🧪 模擬模式中：低電量判斷使用模擬電壓"
                   : warn8 ? "⚠️ " + c8 : "";
    // 電量條
    const bu = val("C6"), th = val("C12");
    $("#bused").textContent = isNaN(bu) ? "-- V" : bu.toFixed(2) + " V" + (sim ? "（模擬）" : "");
    const pos = (v) => Math.max(0, Math.min(100, (v - 10.5) / 2.5 * 100));
    $("#g-n").style.left = isNaN(bu) ? "-10px" : "calc(" + pos(bu) + "% - 2px)";
    $("#g-th").style.left = isNaN(th) ? "-10px" : pos(th) + "%";
    // 聖誕樹（依 C7 文字模擬）
    const t7 = (st("C7").state || ""); $("#treeText").textContent = t7 || "--";
    const lamps = $$("#tree i");
    const lit = t7.startsWith("紅燈") ? 0 : t7.startsWith("黃燈") ? 1 : t7.startsWith("綠燈") ? 2 : -1;
    lamps.forEach((l, i) => { l.style.opacity = (i === lit) ? 1 : 0.15; });
    // 房間
    pill("#pill-A1", ent.A1 ? (isOn("A1") ? "有人" : "沒人") : "--", isOn("A1") ? "bad" : "");
    pill("#pill-A2", ent.A2 ? (isOn("A2") ? "暗" : "亮") : "--", isOn("A2") ? "info" : "ok");
    // 照明燈：顯示目前開／關的原因
    $("#lightHint").textContent = !isOn("A0") ? "手動模式：用下面的開關控制"
      : isOn("C9") ? "低電量 → 關燈（保護電池）"
      : isOn("A2") ? "室內暗 → 開燈" : "室內亮 → 關燈（節能）";
    const a6 = st("A6"), col = a6.color || {};
    $("#rgbDot").style.background = a6.state === "ON" ? `rgb(${col.r || 0},${col.g || 0},${col.b || 0})` : "#fff";
    $("#rgbDot").title = a6.effect || "";
    // 負載
    pill("#pill-A5", ent.A5 ? (st("A5").state === "ON" ? "亮" : "關") : "--", st("A5").state === "ON" ? "ok" : "");
    const fanOn = st("B5").state === "ON", lvl = st("B5").speed_level;
    pill("#pill-B5", ent.B5 ? (fanOn ? "轉動 " + (lvl || "") + "%" : "停止") : "--", fanOn ? "ok" : "");
    $$("[data-sw]").forEach((el) => { if (ent[el.dataset.sw]) el.checked = isOn(el.dataset.sw); });
    $$("[data-light]").forEach((el) => { if (ent[el.dataset.light]) el.checked = st(el.dataset.light).state === "ON"; });
    if (document.activeElement !== fanRange) { fanRange.value = fanOn ? (lvl || 0) : 0; $("#fanVal").textContent = fanRange.value + "%"; }
    pill("#pill-C9", ent.C9 ? (low ? "觸發" : "正常") : "--", low ? "bad" : "ok");
    // 數值滑桿
    $$("[data-num]").forEach((box) => {
      buildNum(box); if (!box._r || box.dataset.busy) return;
      const v = val(box.dataset.num); if (isNaN(v)) return;
      box._r.value = v; if (document.activeElement !== box._n) box._n.value = v.toFixed(box._dec);
    });
    ["C3", "C4", "C5"].forEach(spark);
  }

  // ---------- 即時資料（Server-Sent Events）----------
  let alive = false, lastMsg = 0;
  function connect() {
    const es = new EventSource("/events");
    es.addEventListener("state", (ev) => {
      let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
      lastMsg = Date.now(); alive = true;
      let code = keyToCode[d.id];
      if (!code && d.name) { code = codeOf(d.name); if (code) keyToCode[d.id] = code; }
      if (!code) return;
      const dash = d.id.indexOf("-");
      const e = ent[code] || (ent[code] = { domain: d.id.slice(0, dash), oid: d.id.slice(dash + 1), data: {} });
      Object.assign(e.data, d);
      if (hist[code] && typeof d.value === "number" && !isNaN(d.value)) {
        const h = hist[code]; h.push([Date.now(), d.value]);
        while (h.length && h[0][0] < Date.now() - 600000) h.shift();
      }
    });
    es.addEventListener("ping", () => { lastMsg = Date.now(); alive = true; });
    es.onerror = () => { alive = false; };
  }
  connect();
  setInterval(() => { if (Date.now() - lastMsg > 15000) alive = false; render(); }, 100);
})();
