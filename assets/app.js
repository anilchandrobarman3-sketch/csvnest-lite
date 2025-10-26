// App state
let RAW = { rows: [], delimiter: ",", header: [], body: [] };
let UI = { page: 1, pageSize: 50, filter: "", sortKey: null, sortDir: 1, visibleCols: null };

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

// Elements
const fileInput = $("#fileInput");
const dropzone = $("#dropzone");
const controls = $("#controls");
const tableWrap = $("#tableWrap");
const tableContainer = $("#tableContainer");
const delimiterSel = $("#delimiter");
const hasHeaderSel = $("#hasHeader");
const pageSizeSel = $("#pageSize");
const filterInput = $("#filterInput");
const meta = $("#meta");
const prevBtn = $("#prevPage");
const nextBtn = $("#nextPage");
const pageInfo = $("#pageInfo");
const exportCSVBtn = $("#exportCSV");
const exportJSONBtn = $("#exportJSON");
const btnClear = $("#btnClear");
const btnSample = $("#btnSample");
const btnTrim = $("#btnTrim");
const btnDropEmpty = $("#btnDropEmpty");
const btnColumns = $("#btnColumns");
const colDialog = $("#colDialog");
const colList = $("#colList");
const applyCols = $("#applyCols");

// Event wiring
fileInput.addEventListener("change", e => {
  const f = e.target.files[0];
  if(f) readFile(f);
});
dropzone.addEventListener("dragover", e => { e.preventDefault(); dropzone.classList.add("drag"); });
dropzone.addEventListener("dragleave", e => { dropzone.classList.remove("drag"); });
dropzone.addEventListener("drop", e => {
  e.preventDefault(); dropzone.classList.remove("drag");
  const f = e.dataTransfer.files[0];
  if(f) readFile(f);
});

delimiterSel.addEventListener("change", ()=> refresh());
hasHeaderSel.addEventListener("change", ()=> refresh());
pageSizeSel.addEventListener("change", ()=> { UI.pageSize = parseInt(pageSizeSel.value,10); UI.page=1; render(); });
filterInput.addEventListener("input", ()=> { UI.filter = filterInput.value.toLowerCase(); UI.page=1; render(); });
prevBtn.addEventListener("click", ()=> { if(UI.page>1){ UI.page--; render(); } });
nextBtn.addEventListener("click", ()=> { UI.page++; render(); });
exportCSVBtn.addEventListener("click", ()=> doExport("csv"));
exportJSONBtn.addEventListener("click", ()=> doExport("json"));
btnClear.addEventListener("click", clearAll);
btnSample.addEventListener("click", loadSample);
btnTrim.addEventListener("click", ()=> { transformTrim(); render(); });
btnDropEmpty.addEventListener("click", ()=> { transformDropEmpty(); render(true); });
btnColumns.addEventListener("click", openColumnChooser);
applyCols.addEventListener("click", ()=> colDialog.close());

// Read file
function readFile(file){
  const reader = new FileReader();
  reader.onload = () => parseText(reader.result);
  reader.onerror = () => alert("ফাইল পড়া যায়নি।");
  reader.readAsText(file);
}

// Parse text into RAW, then refresh state
function parseText(text){
  const delim = delimiterSel.value;
  const { rows, delimiter } = CSV.parse(text, delim);
  delimiterSel.value = delim === "auto" ? "auto" : (delim==="\\t" ? "\\t" : delimiter);
  RAW.rows = rows;
  UI.visibleCols = null;
  // Decide header
  const hasHeader = hasHeaderSel.value === "yes";
  splitHeaderBody(hasHeader);
  controls.classList.remove("hidden");
  tableWrap.classList.remove("hidden");
  $("#dropzone").classList.add("hidden");
  UI.page = 1;
  render(true);
}

// Split header/body by current setting
function splitHeaderBody(hasHeader){
  if(RAW.rows.length === 0){
    RAW.header = []; RAW.body = [];
    return;
  }
  if(hasHeader){
    RAW.header = RAW.rows[0];
    RAW.body = RAW.rows.slice(1);
  } else {
    const cols = Math.max(...RAW.rows.map(r=>r.length));
    RAW.header = Array.from({length: cols}, (_,i)=>`col_${i+1}`);
    RAW.body = RAW.rows.map(r => {
      const arr = new Array(cols).fill("");
      r.forEach((v,i)=> arr[i]=v);
      return arr;
    });
  }
}

// Recreate derived state from controls
function refresh(){
  splitHeaderBody(hasHeaderSel.value==="yes");
  UI.page=1;
  render(true);
}

// Derived rows after filter/sort
function getWorkingRows(){
  let rows = RAW.body;
  if(UI.filter){
    rows = rows.filter(r => r.some(v => String(v).toLowerCase().includes(UI.filter)));
  }
  // Column subset
  const cols = UI.visibleCols ?? RAW.header.map((_,i)=>i);
  // Map to subset
  rows = rows.map(r => cols.map(i => r[i] ?? ""));

  // Sort
  if(UI.sortKey != null){
    const k = UI.sortKey;
    rows = rows.slice().sort((a,b)=>{
      const av = a[k] ?? ""; const bv = b[k] ?? "";
      const an = +av; const bn = +bv;
      const isNum = !isNaN(an) && !isNaN(bn);
      const cmp = isNum ? (an-bn) : String(av).localeCompare(String(bv));
      return UI.sortDir * cmp;
    });
  }
  return rows;
}

// Render table & pager
function render(resetPager=false){
  const cols = UI.visibleCols ?? RAW.header.map((_,i)=>i);
  const headers = cols.map(i => RAW.header[i] ?? `col_${i+1}`);

  const rows = getWorkingRows();
  const total = rows.length;
  const pageSize = UI.pageSize;
  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  if(UI.page > maxPage) UI.page = maxPage;
  const start = (UI.page-1)*pageSize;
  const pageRows = rows.slice(start, start+pageSize);

  // Build table
  const ths = headers.map((h,i)=>{
    const idx = i;
    const arrow = UI.sortKey===idx ? (UI.sortDir>0 ? " ▲" : " ▼") : "";
    return `<th data-idx="${idx}" title="Sort by ${h}">${escapeHtml(h)}${arrow}</th>`;
  }).join("");
  const trs = pageRows.map(r => `<tr>${r.map(c=>`<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("");

  tableContainer.innerHTML = `<table class="table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;

  // Bind header sort
  $$("#tableContainer th").forEach(th => {
    th.addEventListener("click", () => {
      const idx = +th.dataset.idx;
      if(UI.sortKey===idx){ UI.sortDir*=-1; } else { UI.sortKey=idx; UI.sortDir=1; }
      render();
    });
  });

  // Pager & meta
  pageInfo.textContent = `Page ${UI.page} / ${maxPage} • Rows ${start+1}-${Math.min(start+pageSize,total)} of ${total}`;
  prevBtn.disabled = UI.page<=1;
  nextBtn.disabled = UI.page>=maxPage;

  meta.textContent = `Columns: ${headers.length} • Rows: ${RAW.body.length}`;
}

// Export functions
function doExport(kind){
  const cols = UI.visibleCols ?? RAW.header.map((_,i)=>i);
  const headers = cols.map(i => RAW.header[i] ?? `col_${i+1}`);
  const rows = getWorkingRows();
  const withHeader = hasHeaderSel.value==="yes" ? [headers, ...rows] : rows;
  if(kind==="csv"){
    const data = CSV.toCSV(withHeader, delimiterSel.value==="\\t" ? "\\t" : (delimiterSel.value==="auto" ? RAW.delimiter || "," : delimiterSel.value));
    downloadText(data, "export.csv", "text/csv");
  } else {
    const arr = rows.map(r => {
      const obj = {};
      headers.forEach((h,i)=> obj[h]=r[i] ?? "");
      return obj;
    });
    downloadText(JSON.stringify(arr, null, 2), "export.json", "application/json");
  }
}

function downloadText(text, filename, mime){
  const blob = new Blob([text], {type: mime || "text/plain"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  URL.revokeObjectURL(url);
  a.remove();
}

// Simple transforms
function transformTrim(){
  RAW.body = RAW.body.map(r => r.map(v => (v==null ? "" : String(v).trim())));
}
function transformDropEmpty(){
  RAW.body = RAW.body.filter(r => r.some(v => String(v).trim() !== ""));
}

// Column chooser
function openColumnChooser(){
  colList.innerHTML = "";
  const cols = RAW.header.map((h,i)=>({ label: h || `col_${i+1}`, idx: i }));
  const selected = new Set(UI.visibleCols ?? cols.map(c=>c.idx));
  cols.forEach(c => {
    const id = `col_${c.idx}`;
    const wrap = document.createElement("label");
    wrap.innerHTML = `<input type="checkbox" id="${id}" ${selected.has(c.idx) ? "checked":""}> <span>${escapeHtml(c.label)}</span>`;
    colList.appendChild(wrap);
  });
  colDialog.showModal();
  applyCols.onclick = (e)=>{
    // collect
    const picked = [];
    cols.forEach(c => {
      const el = document.getElementById(`col_${c.idx}`);
      if(el && el.checked) picked.push(c.idx);
    });
    if(picked.length===0){ alert("কমপক্ষে ১টি কলাম নির্বাচন করুন।"); e.preventDefault(); return; }
    UI.visibleCols = picked;
    render(true);
  };
}

// Helpers
function escapeHtml(s){
  return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

// Clear state
function clearAll(){
  RAW = { rows:[], delimiter:",", header:[], body:[] };
  UI = { page:1, pageSize:50, filter:"", sortKey:null, sortDir:1, visibleCols:null };
  controls.classList.add("hidden");
  tableWrap.classList.add("hidden");
  $("#dropzone").classList.remove("hidden");
  fileInput.value = "";
}

// Demo sample
function loadSample(){
  const sample = `name,dept,salary
Alice,Engineering,95000
Bob,Sales,78000
Chika,Operations,82000
Dipu,Engineering,99000
Esha,HR,72000
Farid,Sales,76000
Gita,Engineering,101000
Himel,Operations,80000`;
  parseText(sample);
}

// Expose RAW.delimiter after parse
const _origParse = CSV.parse;
CSV.parse = (text, d) => {
  const out = _origParse(text, d);
  RAW.delimiter = out.delimiter;
  return out;
};
