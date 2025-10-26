/* Minimal CSV utilities: delimiter auto-detect, robust parsing with quotes */
const CSV = (()=>{
  // Heuristics to guess the delimiter by sampling lines
  function sniffDelimiter(text){
    const candidates = [",",";","\t","|"];
    const lines = text.split(/\r?\n/).slice(0, 10).filter(Boolean);
    if(lines.length === 0) return ",";
    let best = ","; let bestScore = -Infinity;
    for(const d of candidates){
      const counts = lines.map(l => splitWithQuotes(l, d).length);
      const variance = counts.reduce((a,c)=>a+c,0)/counts.length - Math.min(...counts);
      // Prefer higher column counts with low spread
      const unique = new Set(counts).size;
      const score = (Math.max(...counts)) - unique - variance;
      if(score > bestScore){ bestScore = score; best = d; }
    }
    return best;
  }

  // Split a single line by delimiter respecting quotes
  function splitWithQuotes(line, delimiter){
    const out = []; let cur = ""; let q = false;
    for(let i=0;i<line.length;i++){
      const ch = line[i];
      if(ch === '"'){
        if(q && line[i+1] === '"'){ cur+='"'; i++; } // escaped quote
        else q = !q;
      } else if(ch === delimiter && !q){
        out.push(cur); cur="";
      } else {
        cur+=ch;
      }
    }
    out.push(cur);
    return out;
  }

  // Parse CSV/TSV text into rows (array of arrays)
  function parse(text, delimiter="auto"){
    const norm = text.replace(/\r\n/g,"\n").replace(/\r/g,"\n");
    const d = delimiter==="auto" ? sniffDelimiter(norm) : (delimiter==="\\t" ? "\t" : delimiter);
    const rows = [];
    let row = []; let cell = ""; let q = false;
    for(let i=0;i<norm.length;i++){
      const ch = norm[i];
      if(ch === '"'){
        if(q && norm[i+1] === '"'){ cell+='"'; i++; }
        else q = !q;
      } else if(ch === '\n' && !q){
        row.push(cell); rows.push(row); row=[]; cell="";
      } else if(ch === d && !q){
        row.push(cell); cell="";
      } else {
        cell += ch;
      }
    }
    row.push(cell); rows.push(row);
    // Trim possible trailing empty line
    if(rows.length && rows[rows.length-1].length===1 && rows[rows.length-1][0]==="") rows.pop();
    return {rows, delimiter: d};
  }

  function toCSV(rows, delimiter=","){
    const d = delimiter;
    const esc = (v)=>{
      const s = v==null ? "" : String(v);
      const needs = s.includes(d) || s.includes('"') || s.includes("\n");
      const v2 = s.replace(/"/g,'""');
      return needs ? `"${v2}"` : v2;
    };
    return rows.map(r=>r.map(esc).join(d)).join("\n");
  }

  return { parse, toCSV, splitWithQuotes, sniffDelimiter };
})();
