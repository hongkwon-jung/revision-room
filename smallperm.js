import { S, h, toast, errMsg, scheduleRender, keyed, sigOf } from "./core.js?v=15";
import { queueUploads, getFileURL, fileByPath, downloadBlob } from "./files.js?v=15";

/* 자료실 > Small 퍼미션. perm.js(InfoMat)와 같은 모양.
   자료실 파일 경로: Small 퍼미션 자료실/Fig.N(x)_permission.pdf
   Open Access 증빙은 InfoMat 때 올린 퍼미션/OA/ 파일을 그대로 쓴다 (대상 저널과 무관) */
export const SDIR = "Small 퍼미션 자료실/";
const OADIR = "퍼미션/OA/";
const R = (p, ref, paper, pub, no, wait, suf, path) => ({ p, ref, paper, pub, no, wait: wait || "", suf: suf || "", path: path || null });
/* 표의 ref는 InfoMat 원고 번호로 적었다. 최종 Small 원고(12/11 최헌영)는 Yamazaki JJAP를 [27], Ryu Small을 [188]로 넣어
   27–186 → +1, 187 이상 → +2. 화면에는 최종 원고 번호로 보인다 */
const finRef = r => r === "신규" ? 27 : typeof r !== "number" ? r : r <= 26 ? r : r <= 186 ? r + 1 : r + 2;
const ACS_WAIT = "ACS 메일 요청 중 (정홍권)";

/* 제출용 퍼미션 (그림 순서). wait가 있으면 아직 Small용 허락이 없는 것 */
const SUB = [
  R(["1(c)", "1(d)"], "신규", "Yamazaki 2014, Jpn J Appl Phys", "JSAP (IOP)", "1858338-2 + 저자 동의 요청 메일 2026-12-11 (회신 대기, 김병지)", "", "_JJAP"),
  R(["1(e)", "1(f)"], 27, "Lespiaux 2022, Mater Sci Semicond Process", "Elsevier", "6404751495546"),
  R(["2(a)"], 65, "Fujii 2024, IEEE IEDM", "IEEE", "6322850705895 (기존 결제 라이선스 유지, 12/9 결정)", "", "", "퍼미션/Fig.2(a)_permission.pdf"),
  R(["2(b)", "12(e)", "12(f)"], 77, "Lee 2026, Adv Mater Technol", "Wiley", "1856612-2"),
  R(["2(c)"], 78, "Kim 2026, J Semicond", "J Semicond 편집부", "", "편집부 메일 회신 대기 (12/9 발송, 정홍권)"),
  R(["2(d)", "2(e)"], 71, "Liao 2025, Nat Commun", "Springer Nature", "6404761476460"),
  R(["2(f)", "2(g)", "13(c)"], 79, "Li 2025, Sci Adv", "AAAS", "1856612-16"),
  R(["3(a)", "12(g)"], 5, "Hirose 2024, IEEE J Electron Devices Soc", "저자(SEL)", "이메일 허락 2026-12-11 (Small)"),
  R(["4(a)"], 10, "Nomura 2004, Nature", "Springer Nature", "6404761288083"),
  R(["4(b)"], 9, "Lee 2011, Appl Phys Lett", "AIP", "1856612-14"),
  R(["4(e)"], 76, "Ryu 2024, Nano Lett", "ACS", "1856612-6"),
  R(["4(f)"], 113, "Zhang 2020, J Appl Phys", "AIP", "1856612-15"),
  R(["4(g)"], 114, "Yoo 2024, Nano Lett", "ACS", "1856612-7"),
  R(["5(a)", "5(b)", "5(c)", "5(d)", "5(e)"], 38, "Kim 2024, Appl Surf Sci", "Elsevier", "6404760409734"),
  R(["5(f)", "5(g)", "5(h)"], 124, "Jeong 2022, ACS Appl Electron Mater", "ACS", "", ACS_WAIT),
  R(["6(f)", "6(g)", "6(h)"], 90, "Kim 2025, ACS Appl Electron Mater", "ACS", "", ACS_WAIT),
  R(["7(a)", "7(b)", "7(c)", "7(g)", "7(h)", "7(i)"], 120, "Kim 2024, ACS Appl Mater Interfaces", "ACS", "", ACS_WAIT),
  R(["7(d)", "7(e)", "7(f)"], 35, "Hong 2023, Chem Mater", "ACS", "1856612-8"),
  R(["8(a)", "8(b)", "8(c)", "8(d)", "8(e)"], 119, "Choi 2024, Nano Lett", "ACS", "", ACS_WAIT),
  R(["8(f)"], 128, "Yoo 2024, Appl Surf Sci", "Elsevier", "6404760775025"),
  R(["9(c)", "9(d)"], 132, "Ryu 2024, Appl Surf Sci", "Elsevier", "6404760948636"),
  R(["10(a)", "10(b)", "10(c)"], 129, "Kim 2023, ACS Appl Mater Interfaces", "ACS", "1856612-9"),
  R(["10(d)", "10(e)", "10(f)"], 131, "Hong 2021, ACS Appl Mater Interfaces", "ACS", "1856612-10"),
  R(["10(g)", "10(h)", "10(i)"], 148, "Sheng 2016, ACS Appl Mater Interfaces", "ACS", "1856612-11"),
  R(["11(c)"], 189, "Noh 2024, Nanoscale", "RSC", "1856612-3"),
  R(["12(c)"], 193, "Yoon 2024, Semicond Sci Technol", "IOP", "1856612-4 + 저자 동의 2026-12-10"),
  R(["12(i)"], 2, "Hur 2024, Nanoscale Horiz", "RSC", "1858338-1", "", "_v2"),
  R(["13(a)"], 196, "Lee 2025, Phys Status Solidi RRL", "Wiley", "6404770186267"),
  R(["13(d)"], 197, "Yan 2025, Sci China Inf Sci", "Science China Press", "1856612-5"),
  R(["14(a)"], 42, "Kim 2025, ACS Appl Mater Interfaces", "ACS", "1856612-12"),
  R(["14(b)"], 41, "Kruv 2025, ACS Appl Electron Mater", "ACS", "1856612-13")
];
const OA = [
  R(["1(a)"], 25, "Mao 2024, Natl Sci Rev", "CC BY 4.0"),
  R(["1(b)"], 26, "Yamazaki 2024, Commun Mater", "CC BY 4.0"),
  R(["1(g)", "6(a)", "6(b)", "6(c)", "6(d)", "6(e)"], 28, "Ryu 2025, Adv Electron Mater", "CC BY"),
  R(["4(c)"], 17, "Kim 2023, Int J Extrem Manuf", "CC BY 4.0"),
  R(["4(d)"], 112, "Hong 2023, Adv Electron Mater", "CC BY 4.0"),
  R(["4(h)"], 115, "Woo 2023, Adv Mater Interfaces", "CC BY"),
  R(["9(a)"], 15, "Li 2023, Int J Extrem Manuf", "CC BY 4.0"),
  R(["9(b)"], 130, "Becker 2019, Materials", "CC BY 4.0"),
  R(["11(a)"], 188, "Hwang 2025, Nano Converg", "CC BY 4.0"),
  R(["11(b)", "11(d)"], 91, "Kirtania 2025, IEEE Trans Electron Devices", "CC BY 4.0"),
  R(["12(a)", "12(b)"], 31, "Lee 2026, Appl Phys Lett", "CC BY 4.0"),
  R(["13(b)"], 75, "Kim 2025, Adv Electron Mater", "CC BY"),
  R(["14(c)"], 109, "Pan 2025, Nano Lett", "CC BY 4.0"),
  R(["14(d)"], 199, "Park 2025, IEEE Access", "CC BY 4.0")
];

const pathOf = (panel, oa, suf, fixed) => fixed ? fixed : oa ? `${OADIR}Fig.${panel}_OA.pdf` : `${SDIR}Fig.${panel}_permission${suf || ""}.pdf`;
const rowPath = (r, x, oa) => pathOf(x, oa, r.suf, r.path);
const SUB_PATHS = SUB.filter(r => !r.wait).flatMap(r => r.p.map(x => rowPath(r, x, false)));
const OA_PATHS = OA.flatMap(r => r.p.map(x => rowPath(r, x, true)));
/* 대비용 기록: 저자·편집부와 주고받은 메일 PDF. Small 퍼미션 자료실/에 "저자연락메일" 또는 "저자동의메일"이 들어간 이름으로 올린다 */
const isRecord = f => f.complete && f.path.startsWith(SDIR) && !f.path.slice(SDIR.length).includes("/") && /저자(연락|동의)메일|편집부메일/.test(f.name);
const recordFiles = () => S.files.filter(isRecord).sort((a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }));
/* Small 퍼미션 전체를 OneDrive Small 제출자료/Permission 구조로: 제출용 / 대비용(메일 기록) / 대비용/Open Access.
   library.js 교수님 제출용 통합 폴더와 아래 "Permission 전체 내려받기"가 같이 쓴다. 아직 자료실에 없는 파일은 빠진다 */
export function smallPermPlan() {
  const out = [];
  for (const p of SUB_PATHS) { const f = fileByPath(p); if (f && f.complete) out.push({ out: "Permission/제출용/" + p.split("/").pop(), f }); }
  for (const f of recordFiles()) out.push({ out: "Permission/대비용/" + f.name, f });
  for (const p of OA_PATHS) { const f = fileByPath(p); if (f && f.complete) out.push({ out: "Permission/대비용/Open Access/" + p.split("/").pop(), f }); }
  return out;
}
const zipState = { busy: "", done: 0, total: 0 };
const KINDS = { all: { label: "Small 퍼미션 전체", zip: "Small_Permission_전체.zip" } };

async function openPath(path) {
  const w = window.open("", "_blank");
  if (w) w.document.write("<p style='font-family:sans-serif'>불러오는 중…</p>");
  try {
    const url = await getFileURL(path);
    if (!url) throw new Error("자료실에 파일이 없습니다");
    if (w) w.location.href = url; else window.open(url, "_blank");
  } catch (e) { if (w) w.close(); toast("열기 실패: " + errMsg(e)); }
}
function loadJSZip() {
  if (window.JSZip) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = new URL("jszip.min.js", import.meta.url).href;
    s.onload = () => window.JSZip ? res() : rej(new Error("JSZip을 불러오지 못했습니다."));
    s.onerror = () => rej(new Error("JSZip을 불러오지 못했습니다."));
    document.head.append(s);
  });
}
async function downloadZip(kind) {
  if (zipState.busy) return;
  const K = KINDS[kind];
  const plan = smallPermPlan();
  if (!plan.length) { toast(`자료실에 올라간 ${K.label} 파일이 없습니다.`); return; }
  Object.assign(zipState, { busy: kind, done: 0, total: plan.length });
  scheduleRender();
  try {
    await loadJSZip();
    const zip = new window.JSZip();
    for (const it of plan) {
      zip.file(it.out, await downloadBlob(it.f));
      zipState.done++;
      scheduleRender();
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const a = h("a", { href: URL.createObjectURL(blob), download: K.zip });
    document.body.append(a); a.click(); a.remove();
    const missing = SUB_PATHS.length + OA_PATHS.length - plan.filter(it => !it.out.startsWith("Permission/대비용/") || it.out.startsWith("Permission/대비용/Open Access/")).length;
    toast(`${K.zip}을 만들었습니다. 파일 ${plan.length}개${missing ? ` · 표의 파일 중 ${missing}개는 아직 자료실에 없어 빠졌습니다` : ""}`, 6000);
  } catch (e) { toast("내려받기 실패: " + errMsg(e)); }
  finally { zipState.busy = ""; scheduleRender(); }
}
function zipButton(kind) {
  const K = KINDS[kind], busy = zipState.busy === kind;
  return h("button", { class: "small", disabled: zipState.busy ? true : null,
    title: "Permission 폴더 하나에 제출용 · 대비용(메일 기록) · 대비용/Open Access를 OneDrive Small 제출자료와 같은 구조로 묶은 zip을 내려받습니다.",
    onclick: () => downloadZip(kind), text: busy ? `압축 중 ${zipState.done}/${zipState.total}` : "Permission 전체 내려받기 (zip)" });
}
function fileButtons(r, oa) {
  if (!oa && r.wait) return [h("span", { class: "chip", text: "대기" })];
  return r.p.map(x => {
    const path = rowPath(r, x, oa), has = !!fileByPath(path);
    return h("button", { class: "small", text: x, disabled: has ? null : true, title: has ? path : "아직 올리지 않음", onclick: () => openPath(path) });
  });
}
function table(key, title, rows, oa, cols) {
  const sig = sigOf([key, rows.map(r => r.p.map(x => !!fileByPath(rowPath(r, x, oa)))), zipState]);
  return keyed(h("div", { class: "folder" }, h("table", { class: "t files" },
    h("thead", null,
      h("tr", null, h("th", { colspan: cols.length + 1 }, h("div", { class: "bar" }, h("span", { text: title }), h("span", { class: "grow" }), key === "sub" ? zipButton("all") : null))),
      h("tr", null, cols.map(c => h("th", { text: c[0] })), h("th", { text: "파일" }))),
    h("tbody", null, rows.map(r => h("tr", { style: !oa && r.wait ? "background:#fff7ed" : null },
      cols.map(c => h("td", { class: c[2] || "", text: String(c[1](r)) })),
      h("td", { class: "nowrap" }, fileButtons(r, oa))))))), "sp:" + key, sig);
}

/* 제출용 폴더(Figure N 하위 폴더 포함)를 고르면 Fig.N(x)_permission.pdf만 골라 Small 퍼미션 자료실/ 아래에 올린다 */
function onPick(fileList) {
  const list = [];
  let skipped = 0;
  for (const f of fileList) {
    if (/^Fig\.\d+\([a-z]\)_permission(_[A-Za-z0-9]+)?\.pdf$/.test(f.name) || (/^Fig\..+\.pdf$/.test(f.name) && /저자(연락|동의)메일|편집부메일/.test(f.name))) list.push({ file: f, path: SDIR + f.name });
    else skipped++;
  }
  if (list.length) queueUploads(list);
  toast(`Small 퍼미션 파일 ${list.length}개를 올립니다. 해당 없는 파일 ${skipped}개는 건너뜁니다.`, 5000);
}

export function renderSmallPerm() {
  const have = SUB_PATHS.filter(p => fileByPath(p)).length;
  const ups = S.uploads.filter(u => u.path.startsWith(SDIR));
  const upDone = ups.filter(u => u.state === "완료" || u.state === "건너뜀").length;
  const upFail = ups.filter(u => u.state.startsWith("실패")).length;
  const nAll = SUB.reduce((a, r) => a + r.p.length, 0), nWait = SUB.filter(r => r.wait).reduce((a, r) => a + r.p.length, 0);
  const nOA = OA.reduce((a, r) => a + r.p.length, 0);
  const waits = SUB.filter(r => r.wait);
  const head = h("div", { class: "card" },
    h("div", { class: "bar" }, h("strong", { text: "Small 투고용 그림 퍼미션" })),
    h("div", { class: "meta", text: `제3자 패널 ${nAll}개 중 Small용 허락 ${nAll - nWait}개 완료, ${nWait}개 대기 · Open Access ${nOA}개는 InfoMat 때 올린 증빙을 그대로 씁니다. CCC 주문 1856612(16건, 0.00 USD; 1856612-1은 1858338로 대체) + 1858338(2건, 0.00 USD) · RightsLink 7건 · 2(a)는 기존 결제 라이선스. ref 번호는 최종 Small 원고(12/11 최헌영, 212편) 기준입니다.` }),
    h("div", { class: "meta", text: "대기: " + waits.map(r => `${r.p.join(", ")} (${r.wait})`).join(" · ") + "" }),
    h("div", { class: "meta", text: "모으는 방법: 허락 PDF는 Fig.N(x)_permission.pdf, 저자·편집부 메일 기록은 Fig.N(x)_..._저자연락메일(또는 저자동의메일)_날짜.pdf 이름으로 이 탭에 올립니다. 위 표의 'Permission 전체 내려받기'를 누르면 제출용 · 대비용(메일 기록) · 대비용/Open Access가 OneDrive Small 제출자료/Permission과 같은 구조로 한 번에 묶입니다. 교수님 제출용 통합 폴더에도 같은 구성으로 들어갑니다." }),
    h("div", { class: "bar" },
      h("span", { class: "count", text: `자료실에 올라간 Small 파일 ${have}/${SUB_PATHS.length}개` }),
      ups.length ? h("span", { class: "muted", text: ` · 올리기 ${upDone}/${ups.length}${upFail ? ` · 실패 ${upFail}` : ""}` }) : null,
      h("span", { class: "grow" }),
      h("label", { class: "btn", title: "Small 제출자료 > Permission > 제출용 폴더를 고르면 Fig.N(x)_permission*.pdf 파일만 올립니다." },
        "폴더 올리기", h("input", { type: "file", multiple: true, webkitdirectory: true, hidden: true, onchange: e => { onPick(e.target.files); e.target.value = ""; } }))));
  const nodes = [keyed(head, "sp:head", sigOf([have, ups.map(u => [u.path, u.state])]))];
  const cols = [["그림 패널", r => r.p.join(", ")], ["ref", r => finRef(r.ref)], ["논문", r => r.paper]];
  nodes.push(table("sub", "Small 제출용 퍼미션", SUB, false,
    [...cols, ["출판사", r => r.pub], ["라이선스 번호", r => r.no || r.wait]]));
  nodes.push(table("oa", "Open Access (퍼미션 불필요)", OA, true,
    [...cols, ["라이선스", r => r.pub]]));
  const recs = recordFiles();
  nodes.push(keyed(h("div", { class: "folder" }, h("table", { class: "t files" },
    h("thead", null, h("tr", null, h("th", { colspan: 2, text: "대비용 기록 (저자·편집부 메일 PDF, 제출 패키지의 Permission/대비용/에 들어감)" }))),
    h("tbody", null, recs.length ? recs.map(f => h("tr", null, h("td", { class: "fname", text: f.name }),
      h("td", { class: "nowrap" }, h("button", { class: "small", text: "열기", onclick: () => openPath(f.path) }))))
      : h("tr", null, h("td", { colspan: 2, class: "muted", text: "아직 없습니다." }))))), "sp:rec", sigOf(recs.map(f => f.id))));
  const extra = S.files.filter(f => f.complete && f.path.startsWith(SDIR) && !SUB_PATHS.includes(f.path) && !isRecord(f)).sort((a, b) => a.name.localeCompare(b.name, "ko"));
  if (extra.length) nodes.push(keyed(h("div", { class: "folder" }, h("table", { class: "t files" },
    h("thead", null, h("tr", null, h("th", { colspan: 2, text: "기타 (현황 정리, 이전 라이선스 등, 제출 패키지에는 안 들어감)" }))),
    h("tbody", null, extra.map(f => h("tr", null, h("td", { class: "fname", text: f.name }),
      h("td", { class: "nowrap" }, h("button", { class: "small", text: "열기", onclick: () => openPath(f.path) }))))))), "sp:extra", sigOf(extra.map(f => f.id))));
  return nodes;
}
