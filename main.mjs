import { createClient } from "@supabase/supabase-js";
const base = location.pathname.startsWith("/residents/") ? "/residents/" : "/";
const client = createClient(location.origin + base + "api", "local-proxy", {
  auth: { storage: sessionStorage, storageKey:"kupa-residents-session", detectSessionInUrl: false },
});
const root = document.querySelector("article"),
  notice = document.querySelector("#notice");
function el(tag, text, parent) {
  const x = document.createElement(tag);
  if (text != null) x.textContent = text;
  parent?.append(x);
  return x;
}
function field(parent, label, value = "", type = "text") {
  const x = el("input", null, el("label", label, parent));
  x.type = type;
  x.value = value ?? "";
  return x;
}
function action(parent, label, fn) {
  const x = el("button", label, parent);
  x.type = "button";
  x.onclick = () => run(fn, x);
  return x;
}
async function run(fn, x) {
  if (x?.disabled) return;
  if (x) x.disabled = true;
  notice.textContent = "";
  try {
    await fn();
  } catch (e) {
    notice.textContent = /[א-ת]/.test(e.message)
      ? e.message
      : "הפעולה נכשלה. בדקו את החיבור וההרשאות ונסו שוב.";
  } finally {
    if (x) x.disabled = false;
  }
}
async function api(op, k = "", v = 0, p = {}) {
  const { data, error } = await client.rpc("foodSupport_api", { op, k, v, p });
  if (error) throw error;
  return data;
}
function table(parent, headers) {
  const t = el("table", null, parent),
    row = t.createTHead().insertRow();
  for (const h of headers) el("th", h, row);
  return t.createTBody();
}

const neighborhoodStreets=["באר שבע","הרב מנחם פרוש","הרב שלמה זלמן אוירבך","הרב שלמה לורנץ","חברון","יבנה","נחל אוריה","נחל הירקון","נחל זוהר","נחל זויתן","נחל לכיש","נחל מיכה","נחל משמר","נחל נועם","נחל נחשון","נחל ניצנים","נחל עין גדי","נחל ערוגות","נחל צאלים","נחל קטלב","נחל קישון","נחל רביבים","נחל שורק","נחל שחם","ערבות הנחל","צפת"];
const streetAliases={"חצרות ערבות הנחל":"ערבות הנחל","ערבות הלחל":"ערבות הנחל","קישון":"נחל קישון","צאלים":"נחל צאלים","שורק":"נחל שורק","רחוב יבנה":"יבנה"};
const canonicalStreet=s=>streetAliases[s]||s||"";
function xml(s){return String(s??"").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function downloadXlsx(title,headers,rows){
 const enc=new TextEncoder(), bytes=s=>enc.encode(s);
 const files={
 "[Content_Types].xml":'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 "_rels/.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 "xl/workbook.xml":'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="דוח" sheetId="1" r:id="rId1"/></sheets></workbook>',
 "xl/_rels/workbook.xml.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 "xl/worksheets/sheet1.xml":'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+headers.length+'" width="28" customWidth="1"/></cols><sheetData>'+[headers,...rows].map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join("")+'</row>').join("")+'</sheetData></worksheet>'
 };
 const parts=[],central=[];let offset=0,csize=0;
 function crc(data){let c=0xffffffff;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
 function header(size,values){const b=new Uint8Array(size),v=new DataView(b.buffer);for(const [i,n,w] of values)w===2?v.setUint16(i,n,true):v.setUint32(i,n,true);return b;}
 for(const [name,content] of Object.entries(files)){const n=bytes(name),b=bytes(content),c=crc(b);const h=header(30,[[0,0x04034b50,4],[4,20,2],[14,c,4],[18,b.length,4],[22,b.length,4],[26,n.length,2]]);parts.push(h,n,b);const j=header(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[16,c,4],[20,b.length,4],[24,b.length,4],[28,n.length,2],[42,offset,4]]);central.push(j,n);csize+=j.length+n.length;offset+=h.length+n.length+b.length;}
 const end=header(22,[[0,0x06054b50,4],[8,Object.keys(files).length,2],[10,Object.keys(files).length,2],[12,csize,4],[16,offset,4]]);
 const blob=new Blob([...parts,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=title+" "+new Date().toISOString().slice(0,10)+".xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function printReport(w,title,headers,rows,book=false){
 const doc=w.document;doc.open();doc.write('<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>'+xml(title)+'</title><style>body{font:14px Arial,sans-serif;color:#172b29;margin:18px}h1{text-align:center}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #bbb;padding:5px;text-align:right;vertical-align:top;white-space:pre-line}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4;margin:12mm}.book td{font-size:12px;padding:3px}.book th{background:#ecece6}button{padding:8px}@media print{button{display:none}}</style></head><body><button onclick="window.print()">הדפסה / שמירה כ-PDF</button><h1>'+xml(title)+'</h1><p>קופה של צדקה משכנות יעקב · '+new Date().toLocaleDateString("he-IL")+' · '+rows.length+' רשומות</p><table class="'+(book?"book":"")+'"><thead><tr>'+headers.map(h=>'<th>'+xml(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+xml(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></body></html>');doc.close();w.focus();
}

function login() {
  root.replaceChildren();
  const f = el("form", null, root);
  el("h1", title, f);
  el("small", "כניסה לצוות מורשה בלבד", f);

  const user = field(f, "שם משתמש");
  user.required = true;
  user.autocomplete = "username";
  user.setAttribute("list","kupa-users");
  const names=el("datalist",null,f); names.id="kupa-users";
  for(const name of ["יעקב","שמעון","אסתר","פרוש","דוד","אורח"]) el("option",name,names).value=name;
  const password = field(f, "סיסמה אישית", "", "password");
  password.required = true;
  password.autocomplete = "current-password";
  const details = el("details", null, f); details.hidden=true; user.addEventListener("input",()=>{details.hidden=user.value.trim()!=="ברטלר"});
  el("summary", "כניסה ראשונה", details);
  el(
    "small",
    "בחרו סיסמה אישית בת 8 תווים לפחות בשדה הסיסמה והזינו כאן את קוד ההפעלה.",
    details,
  );
  const code = field(details, "קוד הפעלה אישי", "", "password");
  code.autocomplete = "one-time-code";
  const b = el("button", "כניסה", f);
  const brand = el("div", null, f);
  brand.style.cssText = "text-align:center;margin-top:18px";
  const brandLink = el("a", null, brand);
  brandLink.href = "https://kupa-support.pages.dev/systems.html";
  brandLink.style.cssText = "display:inline-block;color:#006b62;text-decoration:none";
  const brandImg = el("img", null, brandLink);
  brandImg.src = "/kupa-logo.webp";
  brandImg.alt = "לוגו קופה של צדקה";
  brandImg.width = 104;
  brandImg.height = 104;
  brandImg.style.cssText = "display:block;width:104px;height:104px;object-fit:contain;margin:0 auto 6px";
  el("span", "כל מערכות הקופה", brandLink);
  f.onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await fetch(base + "api/functions/v1/kupa-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.value.trim(),
          password: password.value,
          code: code.value.trim(),
        }),
      });
      if (!res.ok)
        throw Error(
          "לא ניתן להיכנס. יש לבדוק את השם, הסיסמה וקוד ההפעלה בכניסה הראשונה.",
        );
      const result = await res.json();
      if(result.guest){root.innerHTML="<section class=\"stat\" style=\"max-width:640px;margin:8vh auto;padding:24px;border:1px solid #dce5e6;border-radius:12px;background:white\"><h1>מצב אורח — הדגמה</h1><p>נתונים לדוגמה בלבד. אין גישה לנתונים אמיתיים או אפשרות לשנותם.</p><ul><li>משפחת דוגמה א׳</li><li>רחוב הדגמה 1</li><li>משפחת דוגמה ב׳</li><li>רחוב הדגמה 2</li></ul><button type=\"button\" id=\"guest-exit\">חזרה לכניסה</button></section>";document.querySelector("#guest-exit").onclick=()=>login();return;}
      const { error } = await client.auth.setSession(result);
      if (error) throw error;
      await start();
    }, b);
  };
}
async function start() {
  document.title = title;
  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session) return login();
  client.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      root.replaceChildren();
      location.replace(base);
    }
  });
  action(document.querySelector("header"), "יציאה", async () => {
    root.replaceChildren();
    await client.auth.signOut({ scope: "local" });
    location.replace(base);
  });
  root.replaceChildren();
  const { data: role, error } = await client.rpc("kupa_access");
  if (error || !allowed.includes(role))
    throw Error("אין לחשבון הרשאה למסך זה. יש לפנות להנהלה.");
  el("h1", title, root);
  await screen(role);
}
const title = "מאגר תושבי השכונה",
  allowed = ["office"];
async function screen() {
  const bar = el("section", null, root),
    q = field(bar, "חיפוש לפי שם, טלפון, כתובת או מזהה");
  const result = el("section", null, root),
    editor = el("section", null, root);
  editor.hidden = true;
  let searchRevision=0, beneficiaryMode=false, editRevision=0, offset=0;
  const heading=el("strong","כלל התושבים",bar);
  const inactive=el("input",null,el("label","כולל שיוכים שהופסקו",bar));inactive.type="checkbox";inactive.parentElement.hidden=true;
  const typeSelect=el("select",null,el("label","סוג תמיכה",bar));typeSelect.parentElement.hidden=true;
  el("option","כל סוגי התמיכה",typeSelect).value="";
  inactive.onchange=()=>run(search);typeSelect.onchange=()=>run(search);
  const phonePriority=p=>p.labels?.includes("מכירה – עדיפות גבוהה")?2:p.labels?.includes("ספר טלפונים תשפ״ו – מקור ישן")?0:1;
  const phoneRows=r=>Array.isArray(r.phone_rows)?[...r.phone_rows].sort((a,b)=>phonePriority(b)-phonePriority(a)):[];
  const supportRows=r=>Array.isArray(r.support_types)?r.support_types:[];
  function renderPhones(parent,r){
    for(const ph of phoneRows(r)){const line=el("div",ph.phone,parent);line.dir="ltr";line.style.textAlign="right";if(Array.isArray(ph.labels)&&ph.labels.length)el("small",ph.labels.join(" / "),parent);}
    if(!phoneRows(r).length)el("span","—",parent);
  }
  function renderTypes(parent,r){
    for(const item of supportRows(r))el("div",item.name+(item.period==="5787-04"?" (טבת תשפ״ז)":item.period?" ("+item.period+")":""),parent);
    if(r.manual_active)el("div","שיוך ידני",parent);
    if(!supportRows(r).length&&!r.manual_active)el("span","—",parent);
  }

  async function allRows(book=false){
    const term=book?"":q.value.trim(),compact=term.replace(/[\s()-]/g,""),key=/^\+?\d{8,12}$/.test(compact)?compact.replace(/^\+972/,"0"):term;
    const opts=book?{beneficiary:false,include_inactive:false,support_type:""}:{beneficiary:beneficiaryMode,include_inactive:inactive.checked,support_type:beneficiaryMode?typeSelect.value:""};
    let rows=[],total=0;
    do{const p=await api("residents_page",key,rows.length,opts);total=Number(p.total||0);const page=p.rows||[];if(!page.length&&rows.length<total)throw Error("לא ניתן לטעון את כל תוצאות הדוח");rows.push(...page);}while(rows.length<total);
    return rows;
  }
  const reportHeaders=["שם","כתובת","טלפונים","דוא״ל","סוגי תמיכה","פרטים חסרים"];
  const reportRow=r=>[r.full||[r.first,r.last].join(" "),r.address||[r.street,r.building,r.city].filter(Boolean).join(" "),phoneRows(r).map(x=>x.phone).join("\n"),r.email||"",supportRows(r).map(x=>x.name).concat(r.manual_active?["שיוך ידני"]:[]).join("\n"),[!phoneRows(r).length&&"טלפון",!r.email&&"דוא״ל",!r.address&&"כתובת",!r.id&&"מזהה ודאי"].filter(Boolean).join(", ")];
  function exportTitle(){return heading.textContent+(q.value.trim()?" – "+q.value.trim():"")+(beneficiaryMode&&typeSelect.value?" – "+typeSelect.selectedOptions[0].textContent:"");}
  action(bar,"ייצוא Excel",async()=>{const title=exportTitle();downloadXlsx(title,reportHeaders,(await allRows()).map(reportRow));});
  action(bar,"ייצוא PDF",async()=>{const w=window.open("","_blank");if(!w)throw Error("יש לאפשר חלונות קופצים להפקת דוח");try{const title=exportTitle();printReport(w,title,reportHeaders,(await allRows()).map(reportRow));}catch(e){w.close();throw e;}});
  const bookbar=el("section",null,root);root.insertBefore(bookbar,result);
  const streetInfo=el("details",null,bookbar);el("summary","רחובות השכונה לפי חוברת תשפ״ו ("+neighborhoodStreets.length+")",streetInfo);el("p",neighborhoodStreets.join(" · "),streetInfo);
  const year=field(bookbar,"שנת ספר הטלפונים","תשפ״ז");
  const sort=el("select",null,el("label","מיון ספר טלפונים",bookbar));el("option","לפי א״ב",sort).value="alpha";el("option","לפי רחובות",sort).value="street";
  const bookHeaders=["שם משפחה","שם פרטי","רחוב","בית / דירה","טלפונים"];
  async function bookRows(){
    const mode=sort.value,all=await allRows(true),list=all.filter(r=>neighborhoodStreets.includes(canonicalStreet(r.street)));
    const cmp=(a,b)=>String(a||"").localeCompare(String(b||""),"he",{numeric:true});
    list.sort((a,b)=>(mode==="street"?cmp(canonicalStreet(a.street),canonicalStreet(b.street))||cmp(a.building,b.building)||cmp(a.apt,b.apt):0)||cmp(a.last,b.last)||cmp(a.first,b.first));
    notice.textContent="הופק ספר עם "+list.length+" רשומות מרחובות החוברת; "+(all.length-list.length)+" מחוץ לרשימת הרחובות או חסרי רחוב – לא נכללו. יש לעבור על התצוגה לפני הפצה.";
    return list.map(r=>[r.last,r.first,canonicalStreet(r.street),[r.building,r.apt].filter(v=>v!=null&&v!=="").join("/"),phoneRows(r).map(x=>x.phone).join(" · ")]);
  }
  action(bookbar,"הנפקת ספר טלפונים",async()=>{
    const w=window.open("","_blank");if(!w)throw Error("יש לאפשר חלונות קופצים להפקה");
    try{printReport(w,"ספר הטלפונים – משכנות יעקב "+year.value,bookHeaders,await bookRows(),true);}catch(e){w.close();throw e;}
  });
  action(bookbar,"ספר טלפונים Excel",async()=>downloadXlsx("ספר טלפונים "+year.value,bookHeaders,await bookRows()));
  async function search(reset=true) {
    if(reset)offset=0;
    const revision=++searchRevision, term=q.value.trim();
    const compact=term.replace(/[\s()-]/g,"");
    const key=/^\+?\d{8,12}$/.test(compact)?compact.replace(/^\+972/,"0"):term;
    const payload=await api("residents_page",key,offset,{beneficiary:beneficiaryMode,include_inactive:inactive.checked,support_type:beneficiaryMode?typeSelect.value:""});
    if(revision!==searchRevision||q.value.trim()!==term)return;
    const list=payload.rows||[],total=Number(payload.total||0);
    const selected=typeSelect.value;typeSelect.replaceChildren();el("option","כל סוגי התמיכה",typeSelect).value="";
    for(const t of payload.types||[])el("option",t.name+" ("+t.count+")",typeSelect).value=t.id;
    typeSelect.value=selected;
    result.replaceChildren();
    el("h2",total.toLocaleString("he-IL")+" תוצאות",result);
    if(total)el("small","מוצגות "+(offset+1)+"–"+(offset+list.length)+" מתוך "+total.toLocaleString("he-IL"),result);
    if(beneficiaryMode&&payload.pending_support)action(result,"רשומות תמיכה הממתינות לשיוך ("+payload.pending_support+")",async()=>{
      const conflicts=await api("support_conflicts");
      result.replaceChildren();el("h2","רשומות תמיכה לבדיקה",result);
      el("p","לא נוצר שיוך אוטומטי לתושב כאשר הזיהוי לא היה ודאי.",result);
      action(result,"חזרה לרשימה",()=>search());
      const headers=["שם במקור","מקור","שורה","סיבה"], rows=conflicts.map(c=>[c.name,c.source,c.row,c.reason]);
      action(result,"ייצוא Excel של רשומות לבדיקה",()=>downloadXlsx("רשומות תמיכה לבדיקה",headers,rows));
      action(result,"ייצוא PDF של רשומות לבדיקה",()=>{const w=window.open("","_blank");if(!w)throw Error("יש לאפשר חלונות קופצים");printReport(w,"רשומות תמיכה לבדיקה",headers,rows);});
      const t=table(result,headers);
      for(const c of conflicts){const row=t.insertRow();for(const v of [c.name,c.source,c.row,c.reason])row.insertCell().textContent=v||"—";}
    });
    if(!list.length)el("p","לא נמצאו תושבים לחיפוש זה.",result);
    const missing=list.filter(r=>!phoneRows(r).length||!r.email||!r.address||!r.id).length;
    el("small","בעמוד זה: "+missing+" עם פרטים חסרים או מזהה שאינו ודאי.",result);
    const t=table(result,["שם","כתובת","טלפונים","דוא״ל","סוגי תמיכה","פרטים חסרים",""]);
    for(const r of list){
      const row=t.insertRow();
      row.insertCell().textContent=r.full||[r.first,r.last].join(" ");
      row.insertCell().textContent=r.address||[r.street,r.building,r.city].filter(Boolean).join(" ")||"—";
      renderPhones(row.insertCell(),r);
      row.insertCell().textContent=r.email||"—";
      renderTypes(row.insertCell(),r);
      const gaps=[!phoneRows(r).length&&"טלפון",!r.email&&"דוא״ל",!r.address&&"כתובת",!r.id&&"מזהה ודאי"].filter(Boolean);
      row.insertCell().textContent=gaps.join(", ")||"—";
      action(row.insertCell(),"פרטים ועריכה",()=>edit(r));
    }
    const nav=el("div",null,result);
    const prev=action(nav,"הקודם",()=>{offset=Math.max(0,offset-60);return search(false);});prev.disabled=offset===0;
    const next=action(nav,"הבא",()=>{offset+=60;return search(false);});next.disabled=offset+list.length>=total;
  }
  async function edit(r = {}) {
    const revision=++editRevision;
    editor.hidden = false;
    editor.replaceChildren();
    el("h2", r.key ? "עריכת תושב" : "הוספת תושב", editor);
    const fields = {};
    for (const [key, label] of Object.entries({
      first: "שם פרטי",
      last: "שם משפחה",
      address: "כתובת",
      city: "עיר",
      email: "דוא״ל",
    }))
      fields[key] = field(editor, label, r[key]);
    el("h3","טלפונים קיימים",editor);renderPhones(editor,r);el("h3","סוגי תמיכה",editor);renderTypes(editor,r);
    const phone = field(editor, "הוספת טלפון להודעות", "", "tel");
    action(editor, "שמירה", async () => {
      const x = { key: r.key || crypto.randomUUID() };
      for (const [k, f] of Object.entries(fields)) {
        if (r[k] && !f.value.trim())
          throw Error("מחיקת פרטים קיימים אינה נתמכת");
        if (f.value.trim()) x[k] = f.value.trim();
      }
      if (!x.first || !x.last) throw Error("נדרש שם מלא");
      if (!r.key || r.first !== x.first || r.last !== x.last)
        x.full = [x.first, r.middle, x.last].filter(Boolean).join(" ");
      if (phone.value) {
        const n = phone.value.replace(/[ -]/g, "");
        if (!/^0\d{8,9}$/.test(n)) throw Error("מספר טלפון לא תקין");
        x.phones = { [n]: ["הודעות"] };
      }
      await api("import", "", 0, [x]);
      editor.hidden = true;
      q.value = x.last;
      await search();
      notice.textContent = "פרטי התושב נשמרו";
    });
    action(editor, "ביטול", () => (editor.hidden = true));
    editor.scrollIntoView?.();
    if(r.key){
      const association=el("section",null,editor);
      el("h3","שיוך למאגר נתמכים",association);
      const status=await api("beneficiary_status",r.key);
      if(revision!==editRevision||editor.hidden)return;
      const active=status?.active===true;
      el("p",active?"משויך ידנית כנתמך":"אין שיוך ידני (שיוכים מקרנות מוצגים בנפרד)",association);
      action(association,active?"הפסקת שיוך ידני":"שיוך ידני כנתמך",async()=>{
        if(!confirm(active?"להפסיק שיוך זה? התושב וההיסטוריה נשמרים.":"לשייך תושב זה לרשימת הנתמכים? פעולה אינה קובעת סכום או מבצעת חלוקה."))return;
        await api("beneficiary_set",r.key,0,{active:!active});
        await edit(r);await search();
        notice.textContent="השיוך נשמר";
      });
    }
  }
  const find = action(bar, "חיפוש", search);
  q.onkeydown = (e) => {
    if (e.key === "Enter") find.click();
  };
  action(bar,"כלל התושבים",()=>{beneficiaryMode=false;heading.textContent="כלל התושבים";inactive.parentElement.hidden=true;typeSelect.parentElement.hidden=true;typeSelect.value="";return search();});
  action(bar,"מאגר נתמכים",()=>{beneficiaryMode=true;heading.textContent="מאגר נתמכים";inactive.parentElement.hidden=false;typeSelect.parentElement.hidden=false;return search();});
  action(bar, "הוספת תושב", () => edit());
  await search();
}
run(start);
