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
  let searchRevision=0, beneficiaryMode=false, editRevision=0;
  const heading=el("strong","כלל התושבים",bar);
  const inactive=el("input",null,el("label","כולל שיוכים שהופסקו",bar));inactive.type="checkbox";inactive.parentElement.hidden=true;
  inactive.onchange=()=>run(search);
  async function search() {
    const revision=++searchRevision;
    const term=q.value.trim();
    const compact=term.replace(/[\s()-]/g,"");
    const key=/^\+?\d{8,12}$/.test(compact)?compact.replace(/^\+972/,"0"):term;
    const list=await api(beneficiaryMode?"beneficiary_list":"search",key,0,{include_inactive:inactive.checked});
    if(revision!==searchRevision||q.value.trim()!==term)return;
    result.replaceChildren();
    el(
      "h2",
      list.length === 80
        ? "80 תוצאות ראשונות · ניתן לדייק את החיפוש"
        : list.length + " תוצאות",
      result,
    );
    if(!list.length)el("p","לא נמצאו תושבים לחיפוש זה.",result);
    const missing=list.filter(r=>!r.tel||!r.email||!r.address||!r.id).length;
    el("small","בתוצאות המוצגות: "+missing+" עם פרטים חסרים או מזהה שאינו ודאי. זהו סיכום תוצאות החיפוש בלבד.",result);
    const t = table(result, ["שם", "כתובת", "טלפון", "דוא״ל", "פרטים חסרים", ""]);
    for (const r of list) {
      const row = t.insertRow();
      for (const val of [
        r.full || [r.first, r.last].join(" "),
        r.address || [r.street, r.building, r.city].join(" "),
        r.tel,
        r.email,
      ])
        row.insertCell().textContent = val || "—";
      const gaps=[!r.tel&&"טלפון",!r.email&&"דוא״ל",!r.address&&"כתובת",!r.id&&"מזהה ודאי"].filter(Boolean);
      row.insertCell().textContent=gaps.join(", ")||"—";
      action(row.insertCell(), "פרטים ועריכה", () => edit(r));
    }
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
    el("p", "טלפונים קיימים · " + (r.tel || "אין"), editor);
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
      el("p",active?"משויך כנתמך":"אינו משויך כנתמך",association);
      action(association,active?"הפסקת שיוך":"שיוך כנתמך",async()=>{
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
  action(bar,"כלל התושבים",()=>{beneficiaryMode=false;heading.textContent="כלל התושבים";inactive.parentElement.hidden=true;return search();});
  action(bar,"מאגר נתמכים",()=>{beneficiaryMode=true;heading.textContent="מאגר נתמכים";inactive.parentElement.hidden=false;return search();});
  action(bar, "הוספת תושב", () => edit());
  await search();
}
run(start);
