// Only the embedded classroom requests this view. No device privileges or
// application state are accepted from the parent.
const host = "https://davi-lab-one.vercel.app";
const embedded =
  window.parent !== window &&
  new URLSearchParams(location.search).get("embed") === "davi";
const send = (type, data = {}) => parent.postMessage({ type, ...data }, host);

export function classroom(readTrials) {
  if (!embedded) return;
  const student = !!readTrials;
  const style = document.createElement("style");
  style.textContent = `
    html,body { background:#f4f7fc; color:#102442; font-family:system-ui,"Malgun Gothic",sans-serif; overflow-wrap:anywhere; }
    body {display:flow-root; margin:0}
    .shell {min-height:0}
    .shell .stack{min-width:0}
    body>header, body>div:first-child:not(.shell),.shell>.topbar,.shell>.hero,.shell>.bottom,.shell>footer,
    .switch-row,.panel.calibrate,.axis-check,.axis-check+p,.sensors details.subpanel,.connection>:not(#stop),.manual #sendPose {display:none!important}
    .shell main,body>main {padding:14px;gap:14px;box-sizing:border-box}
    .stack,.layout {gap:14px}
    section.panel,body>main section {border:1px solid #d4e0ee;border-radius:14px;box-shadow:0 3px 9px #10244204;background:#fff;}
    .panel.connection {padding:12px}
    body>main>section:first-child{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px 14px}
    body>main>section:first-child>b {display:none}
    body>main>section:first-child>p {order:2;flex-basis:100%;margin:2px 0;color:#465e7d;font-size:14px}
    body>main>section:first-child label {font-weight:700;margin:0 auto 0 0;flex-wrap:wrap}
    body>main input,body>main select,body>main button {font:inherit;font-size:14px;max-width:100%;min-width:0;min-height:38px}
    body>main button {background:#204ddb;border-radius:9px;font-weight:700;margin:3px 0}
    body>main #record,.davi-analyze {background:#097469}
    body>main button:hover:not(:disabled){background:#143b96}
    body>main .layout {grid-template-columns:minmax(260px,32%) minmax(0,1fr)}
    body>main .layout>* {min-width:0}
    body>main .layout section {padding:14px}
    body>main h2 {font-size:18px;letter-spacing:-.03em}
    body>main input[type=file]{max-width:65%}
    body>main label {flex-wrap:wrap}
    body>main button:disabled{opacity:.56;cursor:default}
    .shell .btn.primary,.shell .view-tab.active {background:#204ddb;color:#fff}
    .shell .kicker{color:#097469}
    .shell .chat-form input {min-width:0}
    .davi-note {font-size:14px;font-weight:600;color:#097469;display:block}
    .shell main {grid-template-columns:minmax(0,1.12fr) minmax(360px,.88fr)}
    body>main #save,body>main #reset,body>main #stopAnim {background:#edf2ff;color:#1646b4;border:1px solid #c8d7fa}
    body>main #student3d {border-radius:10px}
    @media(max-width:940px){
      .shell main{grid-template-columns:minmax(0,1fr)}
      .shell main>.stack {display:contents}
      .shell .lab {order:-3}
      .shell .chat {order:-2}
      .shell .sensors {order:-1}
    }
    @media(max-width:800px){
      body>main .layout>div:last-child{display:contents}
      body>main .layout>div:last-child>section:first-child{order:-1}
      body>main .layout {gap:0}
      body>main .layout {grid-template-columns:minmax(0,1fr)}
      .shell main,body>main{padding:8px}
      body>main>section:first-child label{width:100%}
      body>main #student3d {height:310px}
      body>main .layout section{padding:12px}
      body>main>section:first-child{padding:10px}
    }
    @media(max-width:520px){
      body>main .layout #controls{display:grid;grid-template-columns:minmax(0,1fr)}
      body>main .layout section label {font-size:15px}
    }
  `;
  document.head.append(style);
  if (!student) {
    document.querySelector("#runMode").disabled = true;
    // Keep the original stop control accessible even in simulation mode.
    document.querySelector("#stop").textContent = "시뮬레이션 중지";
  } else {
    const analyze = document.createElement("button"),
      info = document.createElement("span");
    analyze.type = "button";
    analyze.textContent = "DAVI LAB에서 분석";
    analyze.className = "davi-analyze";
    info.className = "davi-note";
    info.setAttribute("role", "status");
    document.querySelector("#csv").after(" ", analyze, info);
    analyze.disabled = true;
    document.querySelector("#record").addEventListener("click", () => {
      const count = readTrials().length;
      analyze.disabled = !count;
      if (count)
        info.textContent =
          count + "회 기록 · 분석할 때 실험값만 이 기기에서 엽니다.";
    });
    analyze.onclick = () => {
      const records = readTrials();
      if (!records.length) return;
      if (records.length > 5000) {
        info.textContent =
          "5,000회를 넘으면 CSV로 저장해 분석실에서 열어 주세요.";
        return;
      }
      // Exclude files, model inputs, chat, photos, and free text.
      const rows = records.map((r) => [
        r.n,
        r.slot,
        r.shape,
        r.camH,
        r.fov,
        r.gripOpeningMm,
        Number(r.distance),
        Number(r.torque),
        r.camera,
        r.IK,
        r.grip,
        r.conditions,
      ]);
      send("davi:trials", { rows });
      info.textContent =
        "분석 화면이 열리지 않으면 CSV를 내려받아 데이터 분석실에서 열어 주세요.";
    };
  }
  const resize = () =>
    send("davi:size", {
      height: Math.ceil(document.body.getBoundingClientRect().height),
    });
  new ResizeObserver(resize).observe(document.body);
  window.addEventListener("message", (e) => {
    if (e.origin !== host || e.source !== parent) return;
    if (e.data?.type === "davi:measure") resize();
    if (student && e.data?.type === "davi:received")
      document.querySelector(".davi-note").textContent =
        "기록을 분석실에서 열었습니다. 새 실험을 추가하면 다시 분석할 수 있습니다.";
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") send("davi:escape");
  });
  resize();
}
