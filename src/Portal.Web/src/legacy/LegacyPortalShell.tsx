import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getLegacySelectedAccountId, hasLegacyPortalSessionHint, LegacyPortalApiClient,
  LegacyPortalApiError, setLegacySelectedAccountId, type LegacyCrmAccount, type PortalBillingStatus,
} from "../api/legacyPortalApi";
import PortalVisualModuleScreen from "../components/PortalVisualModuleScreen";

type RecordRow = Record<string, unknown>;
type Workspace = {
  account?: RecordRow; buildings?: RecordRow[]; units?: RecordRow[]; apartments?: RecordRow[];
  basements?: RecordRow[]; garages?: RecordRow[]; parkings?: RecordRow[]; contacts?: RecordRow[];
  cases?: RecordRow[]; announcements?: RecordRow[]; votings?: RecordRow[]; bookings?: RecordRow[];
  payments?: RecordRow[]; advances?: RecordRow[]; settings?: RecordRow | RecordRow[];
};
type ModuleKey = "overview" | "profitability" | "buildings" | "units" | "contacts" | "cases" | "announcements" | "votings" | "calendar" | "files" | "paymentTypes" | "tenantPayments" | "bookings" | "pool" | "gym" | "finance" | "advances" | "information" | "video" | "chat" | "security" | "receptionist" | "services" | "servicePricing" | "signatures" | "mobileSettings" | "evCharger" | "guestParking" | "spaSauna" | "courts" | "communityHall" | "grillGarden" | "coworking" | "workRoom" | "settings" | "pricing";
type ModuleDefinition = {key:ModuleKey;label:string;field?:keyof Workspace;visual?:boolean;enabledKey?:string};
const MODULES: ModuleDefinition[] = [
  {key:"overview",label:"Pulpit"},
  {key:"profitability",label:"Rentowność",visual:true},
  {key:"buildings",label:"Budynki",field:"buildings"},
  {key:"units",label:"Lokale",field:"apartments"},
  {key:"contacts",label:"Kontakty",field:"contacts"},
  {key:"cases",label:"Zgłoszenia",field:"cases"},
  {key:"announcements",label:"Ogłoszenia",field:"announcements"},
  {key:"votings",label:"Głosowania",field:"votings"},
  {key:"calendar",label:"Kalendarz",visual:true},
  {key:"files",label:"Menedżer dokumentów",visual:true},
  {key:"finance",label:"Finanse",field:"payments"},
  {key:"paymentTypes",label:"Typy płatności",visual:true},
  {key:"tenantPayments",label:"Wpłaty mieszkańców",visual:true},
  {key:"advances",label:"Zaliczki",field:"advances"},
  {key:"information",label:"Informacje",visual:true},
  {key:"video",label:"Wideokonferencje",visual:true},
  {key:"pool",label:"Pool",visual:true,enabledKey:"Pool"},
  {key:"gym",label:"Gym",visual:true,enabledKey:"Gym"},
  {key:"bookings",label:"Rezerwacje CRM",field:"bookings"},
  {key:"chat",label:"Centrum komunikacji",visual:true},
  {key:"security",label:"Bezpieczeństwo",visual:true},
  {key:"receptionist",label:"AI Receptionist",visual:true},
  {key:"services",label:"Usługi i zlecenia",visual:true},
  {key:"servicePricing",label:"Cennik usług",visual:true},
  {key:"signatures",label:"Podpisy i dokumenty",visual:true},
  {key:"mobileSettings",label:"Ustawienia aplikacji mobilnej",visual:true},
  {key:"evCharger",label:"EV Charger",visual:true,enabledKey:"EV Charger"},
  {key:"guestParking",label:"Guest Parking",visual:true,enabledKey:"Guest Parking"},
  {key:"spaSauna",label:"Spa & Sauna",visual:true,enabledKey:"Spa & Sauna"},
  {key:"courts",label:"Courts & Fields",visual:true,enabledKey:"Courts & Fields"},
  {key:"communityHall",label:"Community Hall",visual:true,enabledKey:"Community Hall"},
  {key:"grillGarden",label:"Grill & Garden",visual:true,enabledKey:"Grill & Garden"},
  {key:"coworking",label:"Coworking",visual:true,enabledKey:"Coworking"},
  {key:"workRoom",label:"Work Room",visual:true,enabledKey:"Work Room"},
  {key:"settings",label:"Ustawienia CRM",field:"settings"},
  {key:"pricing",label:"Subskrypcja i cennik"},
];
const api = new LegacyPortalApiClient();
const list = (v:unknown):RecordRow[] => Array.isArray(v) ? v.filter((x):x is RecordRow=>!!x&&typeof x==="object") : [];
const str = (v:unknown) => v===null||v===undefined||v==="" ? "—" : typeof v==="object" ? JSON.stringify(v) : String(v);
const field = (r:RecordRow, ...keys:string[]) => { for(const k of keys) if(r[k]!==undefined&&r[k]!==null&&r[k]!=="") return r[k]; return "—"; };
const fmtDate = (v:unknown) => { if(!v)return "—"; const d=new Date(String(v)); return Number.isNaN(d.getTime())?String(v):d.toLocaleString(); };
const formatMoney = (value:unknown,currency:unknown,minor=false) => { if(value===null||value===undefined||value==="")return "—"; const amount=Number(value)/(minor?100:1); if(!Number.isFinite(amount))return String(value); const code=String(currency??"").toUpperCase(); if(!/^[A-Z]{3}$/.test(code))return amount.toFixed(2); try{return new Intl.NumberFormat(undefined,{style:"currency",currency:code}).format(amount);}catch{return amount.toFixed(2)+" "+code;} };
function parseSettings(value:Workspace["settings"]):RecordRow {
  const raw=Array.isArray(value)?(value[0]??{}):(value??{});
  const result={...raw};
  if(typeof result.settingsJson==="string"){try{Object.assign(result,JSON.parse(result.settingsJson));}catch{/* preserve raw CRM data */}}
  return result;
}
function RecordTable({items,columns}:{items:RecordRow[];columns:{label:string;keys:string[]}[]}) {
  if(!items.length)return <p className="text-sm text-slate-500 py-5">Brak rekordów zwróconych przez Dynamics CRM.</p>;
  return <div className="overflow-x-auto mt-3"><table className="w-full text-sm text-left"><thead><tr className="bg-slate-50 text-slate-600">{columns.map(c=><th key={c.label} className="p-3 font-semibold">{c.label}</th>)}</tr></thead><tbody>{items.map((r,i)=><tr key={String(field(r,"id","contactid","incidentid","accountid","new_amenitybookingid","new_glosowanieid")??i)} className="border-t border-slate-100">{columns.map(c=><td key={c.label} className="p-3 align-top text-slate-700">{str(field(r,...c.keys))}</td>)}</tr>)}</tbody></table></div>;
}

export default function LegacyPortalShell() {
  const [sessionHint]=useState(hasLegacyPortalSessionHint);
  const [accounts,setAccounts]=useState<LegacyCrmAccount[]>([]);
  const [selectedId,setSelectedId]=useState<string|null>(getLegacySelectedAccountId());
  const [workspace,setWorkspace]=useState<Workspace|null>(null);
  const [active,setActive]=useState<ModuleKey>("overview");
  const [loadingAccounts,setLoadingAccounts]=useState(true);
  const [loadingWorkspace,setLoadingWorkspace]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [success,setSuccess]=useState<string|null>(null);
  const [title,setTitle]=useState(""); const [body,setBody]=useState("");
  const [phone,setPhone]=useState(""); const [email,setEmail]=useState(""); const [role,setRole]=useState("Mieszkaniec");
  const [contactBuildingId,setContactBuildingId]=useState(""); const [contactUnitId,setContactUnitId]=useState(""); const [contactUnitText,setContactUnitText]=useState(""); const [contactNotes,setContactNotes]=useState("");
  const [amenity,setAmenity]=useState("Pool"); const [slot,setSlot]=useState(""); const [resident,setResident]=useState("");
  const [settingsPlan,setSettingsPlan]=useState(""); const [settingsCurrency,setSettingsCurrency]=useState("");
  const [enabledModules,setEnabledModules]=useState<string[]>([]);
  const [billingCatalog,setBillingCatalog]=useState<RecordRow|null>(null);
  const [billingUsage,setBillingUsage]=useState<RecordRow|null>(null);
  const [billingLoading,setBillingLoading]=useState(false);
  const [billingError,setBillingError]=useState<string|null>(null);
  const [billingRefresh,setBillingRefresh]=useState(0);
  const [trialStatus,setTrialStatus]=useState<PortalBillingStatus|null>(null);
  const [trialNoticeDismissed,setTrialNoticeDismissed]=useState(false);
  const [checkoutLoading,setCheckoutLoading]=useState(false);
  const [checkoutError,setCheckoutError]=useState<string|null>(null);
  const billingPriceRows=useMemo(()=>{if(!billingCatalog)return [];const raw=list(billingCatalog.prices).length?list(billingCatalog.prices):list(billingCatalog.plans);return raw.map(p=>{const currency=p.currencyCode??p.currency??billingCatalog.currency??billingCatalog.currencyCode;const unitMinor=p.unitAmountMinor;const minimumMinor=p.minimumAmountMinor;return {...p,unitPriceDisplay:unitMinor!==undefined?formatMoney(unitMinor,currency,true):formatMoney(p.pricePerUnit??p.pricePerUnitBrl??p.unitAmount,currency),minimumPriceDisplay:minimumMinor!==undefined?formatMoney(minimumMinor,currency,true):formatMoney(p.minimumMonthly??p.minimumMonthlyBrl??p.minimumAmount,currency)};});},[billingCatalog]);
  const requestNo=useRef(0);
  const selected=useMemo(()=>accounts.find(a=>a.id===selectedId)??null,[accounts,selectedId]);
  const contactBuildings=useMemo(()=>list(workspace?.buildings).length?list(workspace?.buildings):list(selected?.buildings),[workspace,selected]);
  const contactUnits=useMemo(()=>list(workspace?.units).length?list(workspace?.units):list(workspace?.apartments),[workspace]);
  const activeModule=MODULES.find(m=>m.key===active)!;
  const records=activeModule.field?list(workspace?.[activeModule.field]):[];
  const counts=(k:keyof Workspace)=>list(workspace?.[k]).length;
  const billingOnly=trialStatus?.accessMode==="billing_only";
  const showTrialNotice=!!trialStatus?.mustOfferCardPayment&&(!trialNoticeDismissed||billingOnly);
  const normalizeModuleName=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,"");
  const visibleModules=billingOnly?MODULES.filter(m=>m.key==="pricing"):MODULES.filter(m=>!m.enabledKey||enabledModules.some(v=>normalizeModuleName(v)===normalizeModuleName(m.enabledKey!)));
  useEffect(()=>{if(!visibleModules.some(m=>m.key===active))setActive("overview");},[visibleModules,active]);

  const expireSession=useCallback(()=>{
    try{window.sessionStorage.removeItem("serviceapp_auth");}catch{/* blocked storage */}
    window.location.replace("/?login=1");
  },[]);
  const loadWorkspace=useCallback(async(accountId:string,refresh=false)=>{
    const seq=++requestNo.current;
    setLoadingWorkspace(true);setError(null);setSuccess(null);setWorkspace(null);
    try{
      const data=await api.getAccountWorkspace<Workspace>(accountId,refresh);
      if(seq===requestNo.current){setWorkspace(data??{});const s=parseSettings(data?.settings);setSettingsPlan(String(s.plan??s.purchasedService??data?.account?.purchasedService??data?.account?.new_purchasedservice??""));setSettingsCurrency(String(s.currency??data?.account?.currency??data?.account?.currencycode??data?.account?.transactioncurrencyidname??""));setEnabledModules(Array.isArray(s.enabledModules)?s.enabledModules.map(String):[]);}
    }catch(e){
      if(e instanceof LegacyPortalApiError&&e.status===401){expireSession();return;}
      if(seq===requestNo.current)setError(e instanceof Error?e.message:"Nie udało się pobrać workspace CRM.");
    }finally{if(seq===requestNo.current)setLoadingWorkspace(false);}
  },[expireSession]);

  useEffect(()=>{
    if(!sessionHint){setLoadingAccounts(false);return;}
    let alive=true;
    api.listMyAccounts().then(items=>{
      if(!alive)return;
      setAccounts(items);
      const stored=getLegacySelectedAccountId();
      const id=items.some(a=>a.id===stored)?stored:(items[0]?.id??null);
      if(id){setLegacySelectedAccountId(id);setSelectedId(id);}else{setSelectedId(null);}
    }).catch(e=>{
      if(e instanceof LegacyPortalApiError&&e.status===401){expireSession();return;}
      if(alive)setError(e instanceof Error?e.message:"Nie udało się pobrać przypisanych kont CRM.");
    }).finally(()=>{if(alive)setLoadingAccounts(false);});
    return()=>{alive=false;};
  },[sessionHint,expireSession]);
  useEffect(()=>{if(selectedId)void loadWorkspace(selectedId);else setWorkspace(null);},[selectedId,loadWorkspace]);
  useEffect(()=>{setContactBuildingId("");setContactUnitId("");setContactUnitText("");setContactNotes("");},[selectedId]);

  useEffect(()=>{
    if(active!=="pricing"||!selectedId)return;
    let alive=true;
    setBillingLoading(true);setBillingError(null);setBillingCatalog(null);setBillingUsage(null);
    Promise.allSettled([api.getBillingCatalog<RecordRow>(),api.getBillingUsage<RecordRow>(selectedId)]).then(results=>{
      if(!alive)return;
      const [catalogResult,usageResult]=results;
      const errors:string[]=[];
      if(catalogResult.status==="fulfilled")setBillingCatalog(catalogResult.value??null);
      else if(catalogResult.reason instanceof LegacyPortalApiError&&catalogResult.reason.status===401){expireSession();return;}
      else errors.push(catalogResult.reason instanceof Error?catalogResult.reason.message:"Nie udało się pobrać katalogu cen.");
      if(usageResult.status==="fulfilled"){
        const usage=usageResult.value;
        setBillingUsage(usage&&typeof usage.usage==="object"&&usage.usage!==null?usage.usage as RecordRow:usage??null);
      }else if(usageResult.reason instanceof LegacyPortalApiError&&usageResult.reason.status===401){expireSession();return;}
      else errors.push(usageResult.reason instanceof Error?usageResult.reason.message:"Nie udało się pobrać wykorzystania konta.");
      if(errors.length)setBillingError(errors.join(" "));
    }).finally(()=>{if(alive)setBillingLoading(false);});
    return()=>{alive=false;};
  },[active,selectedId,expireSession,billingRefresh]);


  useEffect(()=>{
    if(!selectedId){setTrialStatus(null);setTrialNoticeDismissed(false);return;}
    let alive=true;
    setTrialStatus(null);setTrialNoticeDismissed(false);setCheckoutError(null);
    api.getBillingStatus(selectedId).then(status=>{
      if(alive)setTrialStatus(status);
    }).catch(e=>{
      if(e instanceof LegacyPortalApiError&&e.status===401){expireSession();return;}
      // Older Portal API deployments do not yet expose billing status. Keep
      // the legacy UI unchanged rather than inventing a trial state client-side.
      if(alive)setTrialStatus(null);
    });
    return()=>{alive=false;};
  },[selectedId,expireSession]);

  useEffect(()=>{
    if(billingOnly)setActive("pricing");
  },[billingOnly]);

  async function beginCardPayment(){
    if(!selectedId)return;
    setCheckoutLoading(true);setCheckoutError(null);
    try{
      const session=await api.createBillingCheckoutSession(selectedId);
      const checkoutUrl=new URL(session.checkoutUrl);
      if(checkoutUrl.protocol!=="https:")throw new Error("Serwer nie zwrócił bezpiecznego adresu płatności HTTPS.");
      window.location.assign(checkoutUrl.toString());
    }catch(e){
      if(e instanceof LegacyPortalApiError&&e.status===401){expireSession();return;}
      setCheckoutError(e instanceof Error?e.message:"Nie udało się rozpocząć płatności kartą.");
    }finally{setCheckoutLoading(false);}
  }

  async function submitModule(module:"contact"|"case"|"announcement"|"booking"|"voting"){
    if(!selectedId)return;const accountId=selectedId;setError(null);setSuccess(null);
    try{
      let payload:RecordRow;
      if(module==="case")payload={title:title.trim(),description:body.trim()};
      else if(module==="announcement")payload={title:title.trim(),body:body.trim()};
      else if(module==="voting")payload={title:title.trim(),question:body.trim()||title.trim()};
      else if(module==="booking")payload={amenity,slot:slot.trim(),resident:resident.trim()||"Mieszkaniec",status:"Confirmed"};
      else {
        const unit=contactUnits.find(x=>String(x.id??x.new_lokalid??x.new_unitid??"")===contactUnitId);
        const unitKind=String(unit?.kind??"");
        const unitName=String(unit?.unit??unit?.name??unit?.new_name??contactUnitText.trim());
        payload={name:title.trim(),phone:phone.trim(),email:email.trim(),role,
          buildingId:contactBuildingId||undefined,
          lokalId:unitKind==="Mieszkanie"?(contactUnitId||undefined):undefined,
          notes:[unitName,contactNotes.trim()].filter(x=>x&&x!=="—").join(" · ")||undefined};
      }
      if(module!=="booking"&&!title.trim())throw new Error("Uzupełnij wymagany tytuł lub nazwę.");
      if(module==="contact"&&(!phone.trim()||!email.trim()))throw new Error("Dla kontaktu CRM wymagane są telefon i e-mail.");
      if(module==="booking"&&!slot.trim())throw new Error("Podaj termin rezerwacji.");
      await api.postCrmModule(module,payload,accountId);
      setTitle("");setBody("");setPhone("");setEmail("");setSlot("");setResident("");setContactBuildingId("");setContactUnitId("");setContactUnitText("");setContactNotes("");
      setSuccess("Serwer CRM potwierdził przyjęcie zapisu. Odświeżam dane…");
      if(selectedId===accountId)await loadWorkspace(accountId,true);
    }catch(e){
      if(e instanceof LegacyPortalApiError&&e.status===401){expireSession();return;}
      setError(e instanceof Error?e.message:"Operacja CRM nie powiodła się.");
    }
  }

  async function logout(){try{await api.logout();}catch{/* continue navigation */}window.location.assign("/");}

  if(!sessionHint)return <main className="portal-shell min-h-screen flex items-center justify-center p-4"><section className="portal-frame w-full max-w-xl bg-white rounded-2xl border p-8"><div className="portal-brandbar"><b className="portal-brand-name">ServiceApp</b><span className="portal-security-chip">Dostęp chroniony</span></div><h1 className="text-2xl font-bold mt-8">Portal Zarządcy</h1><p className="text-sm text-slate-600 mt-3">Zaloguj się przez dotychczasowy ekran ServiceApp. Dostęp do kont i danych jest weryfikowany przez serwer.</p><a className="inline-block mt-6 rounded-xl bg-blue-700 text-white px-5 py-3 font-semibold" href="/?login=1">Przejdź do logowania</a></section></main>;

  return <main className="portal-shell min-h-screen p-4 sm:p-6"><div className="max-w-7xl mx-auto">
    <header className="portal-brandbar mb-6"><div className="portal-brand-lockup"><img src="/api/crm/me/photo" alt="Zdjęcie profilu CRM" className="h-10 w-10 rounded-full border-2 border-blue-200 object-cover" onError={e=>{e.currentTarget.style.display="none";}}/><span className="portal-brand-mark">SA</span><span><b className="portal-brand-name">ServiceApp</b><small className="portal-brand-caption">PORTAL ZARZĄDCY</small></span></div><div className="flex items-center gap-3"><span className="portal-security-chip">Dynamics CRM · sesja serwerowa</span><button onClick={logout} className="text-sm text-blue-800 underline">Wyloguj</button></div></header>
    <section className="portal-frame bg-white rounded-2xl border border-slate-200 p-4 sm:p-6">
      <div className="flex flex-col lg:flex-row gap-4 lg:items-end lg:justify-between"><div><p className="portal-eyebrow">KONTEKST DYNAMICS CRM</p><h1 className="text-2xl font-bold text-slate-900 mt-1">Panel zarządzania wspólnotą</h1><p className="text-sm text-slate-600 mt-1">Dane i operacje są powiązane z wybranym kontem CRM.</p></div><label className="grid gap-1 text-sm font-semibold min-w-0 lg:min-w-[320px]">Aktywna wspólnota / konto CRM<select className="input" value={selectedId??""} disabled={loadingAccounts||!accounts.length} onChange={e=>{const id=e.target.value;setLegacySelectedAccountId(id);setSelectedId(id);}}>{!accounts.length&&<option value="">Brak przypisanych kont</option>}{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label></div>
      {loadingAccounts&&<p className="mt-5 text-sm text-slate-500">Pobieranie przypisanych kont CRM…</p>}
      {showTrialNotice&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="trial-warning-title" className="w-full max-w-lg rounded-2xl border border-blue-200 bg-white p-6 shadow-2xl"><p className="text-xs font-bold tracking-wider text-blue-800">PAKIET BASIC · OKRES TESTOWY</p><h2 id="trial-warning-title" className="mt-2 text-xl font-bold text-slate-950">{billingOnly?"Okres testowy zakończony":"Zbliża się koniec bezpłatnego okresu testowego"}</h2><p className="mt-3 text-sm text-slate-700">{billingOnly?"Funkcje Portalu zostały wstrzymane. Aby przywrócić dostęp, opłać subskrypcję kartą.":"Aby zachować dostęp do wszystkich funkcji Portalu, opłać pakiet kartą przed zakończeniem okresu testowego."}</p><dl className="mt-4 rounded-xl bg-blue-50 p-4 text-sm"><div className="flex justify-between gap-4"><dt className="text-slate-600">Koniec okresu testowego</dt><dd className="font-semibold text-slate-950">{fmtDate(trialStatus?.trialEndsAt)}</dd></div>{!billingOnly&&<div className="mt-2 flex justify-between gap-4"><dt className="text-slate-600">Pozostało</dt><dd className="font-semibold text-slate-950">{trialStatus?.remainingDays===1?"mniej niż 2 dni":`${trialStatus?.remainingDays??0} dni`}</dd></div>}</dl>{checkoutError&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{checkoutError}</p>}<button type="button" onClick={()=>void beginCardPayment()} disabled={checkoutLoading} className="mt-5 w-full rounded-xl bg-blue-800 px-5 py-3 font-semibold text-white hover:bg-blue-900 disabled:opacity-60">{checkoutLoading?"Przygotowuję bezpieczną płatność…":"Opłać usługę kartą"}</button>{!billingOnly&&<button type="button" onClick={()=>setTrialNoticeDismissed(true)} className="mt-3 w-full rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700">Przypomnij później</button>}</section></div>}
      {error&&<div role="alert" className="mt-4 rounded-lg bg-red-50 text-red-800 border border-red-200 p-3 text-sm">{error}</div>}
      {success&&<div role="status" className="mt-4 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 p-3 text-sm">{success}</div>}
      {selected&&!billingOnly&&<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 mt-5">{[["Budynki",counts("buildings")],["Lokale",counts("apartments")],["Kontakty",counts("contacts")],["Zgłoszenia",counts("cases")],["Ogłoszenia",counts("announcements")],["Głosowania",counts("votings")],["Rezerwacje",counts("bookings")],["Wpłaty",counts("payments")]].map(([label,value])=><div key={String(label)} className="rounded-xl bg-blue-50 border border-blue-100 p-3"><p className="text-xs text-blue-800">{label}</p><p className="text-xl font-bold text-slate-900">{value}</p></div>)}</div>}
      <div className="portal-app-layout mt-6"><nav aria-label="Moduły Portalu" className="portal-module-nav" role="navigation">{visibleModules.map(m=><button type="button" key={m.key} onClick={()=>setActive(m.key)} aria-current={active===m.key?"page":undefined} className={`portal-module-nav-item ${active===m.key?"is-active":""}`}><span className="portal-module-nav-indicator" aria-hidden="true"/><span>{m.label}</span>{m.key==="bookings"&&<span className="portal-module-nav-meta">Pool · Gym</span>}</button>)}</nav><div className="portal-app-content">
      {loadingWorkspace&&<p className="py-8 text-sm text-slate-500">Ładowanie danych wybranego konta…</p>}
      {!billingOnly&&!loadingWorkspace&&workspace&&active==="overview"&&<div className="mt-5 space-y-4">
        <div className="rounded-xl border p-4"><h2 className="font-bold mb-3">Dane konta Dynamics CRM</h2><dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">{[["Nazwa",field(workspace.account??{},"name")],["Telefon",field(workspace.account??{},"telephone1")],["E-mail",field(workspace.account??{},"emailaddress1")],["Budynki",counts("buildings")],["Lokale",counts("apartments")],["Kontakty",counts("contacts")],["Wpłaty",counts("payments")],["Zaliczki",counts("advances")],["Rezerwacje",counts("bookings")]].map(([k,v])=><div key={String(k)} className="bg-slate-50 rounded-lg p-3"><dt className="text-slate-500">{k}</dt><dd className="font-semibold mt-1">{str(v)}</dd></div>)}</dl></div>
        <div className="rounded-xl border p-4"><h2 className="font-bold mb-2">Pozostałe zasoby wspólnoty</h2><p className="text-sm text-slate-600">Piwnice: {counts("basements")} · Garaże: {counts("garages")} · Miejsca parkingowe: {counts("parkings")}</p></div>
      </div>}
      {!billingOnly&&!loadingWorkspace&&workspace&&active!=="overview"&&active!=="settings"&&active!=="pricing"&&!activeModule.visual&&<div className="mt-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{activeModule.label} · {records.length}</h2><button onClick={()=>selectedId&&loadWorkspace(selectedId,true)} className="text-sm text-blue-800 underline">Odśwież z CRM</button></div>
        {active==="buildings"&&<RecordTable items={records} columns={[{label:"Budynek",keys:["new_name","new_numerbudynku","name"]},{label:"Adres",keys:["address1_line1","new_adres","address"]},{label:"ID",keys:["new_buildingid","accountid","id"]}]}/>}
        {active==="units"&&<RecordTable items={records} columns={[{label:"Lokal",keys:["new_name","new_numerlokalu","name"]},{label:"Budynek",keys:["new_building","_new_building_value"]},{label:"Status",keys:["statuscode","statecode"]},{label:"ID",keys:["new_apartmentid","new_unitid","id"]}]}/>}
        {active==="contacts"&&<RecordTable items={records} columns={[{label:"Osoba",keys:["fullname","name"]},{label:"Telefon",keys:["mobilephone","telephone1","phone"]},{label:"E-mail",keys:["emailaddress1","email"]},{label:"Rola",keys:["jobtitle","role"]}]}/>}
        {active==="cases"&&<RecordTable items={records} columns={[{label:"Zgłoszenie",keys:["title","ticketnumber"]},{label:"Opis",keys:["description"]},{label:"Status",keys:["statuscode","statecode"]},{label:"Utworzono",keys:["createdon"]}]}/>}
        {active==="announcements"&&<RecordTable items={records} columns={[{label:"Tytuł",keys:["new_name","title"]},{label:"Treść",keys:["new_treogloszenia2","body"]},{label:"Data",keys:["createdon","modifiedon"]}]}/>}
        {active==="votings"&&<RecordTable items={records} columns={[{label:"Głosowanie",keys:["new_name","title"]},{label:"Pytanie",keys:["new_pytanie","question"]},{label:"Za",keys:["new_glosyakceptujce"]},{label:"Przeciw",keys:["new_glosyodrzucajce"]},{label:"Status",keys:["statuscode","statecode"]}]}/>}
        {active==="bookings"&&<RecordTable items={records} columns={[{label:"Obiekt",keys:["new_amenity","amenity"]},{label:"Termin",keys:["new_slot","slot"]},{label:"Mieszkaniec",keys:["new_resident","resident"]},{label:"Status",keys:["new_status","status"]}]}/>}
        {active==="finance"&&<RecordTable items={records} columns={[{label:"Wpłata",keys:["new_name","name"]},{label:"Kwota",keys:["new_kwotawplaty","amount"]},{label:"Data",keys:["new_datauregulowania","createdon"]},{label:"Status",keys:["statuscode","statecode"]}]}/>}
        {active==="advances"&&<RecordTable items={records} columns={[{label:"Zaliczka",keys:["new_name","name"]},{label:"Kwota",keys:["new_kwota","amount"]},{label:"Data",keys:["createdon","new_data"]},{label:"Status",keys:["statuscode","statecode"]}]}/>}
        {["contacts","cases","announcements","votings","bookings"].includes(active)&&<div className="mt-6 border-t pt-4"><h3 className="font-semibold mb-3">Dodaj rekord w Dynamics CRM</h3>
          {active==="bookings"?<div className="grid md:grid-cols-3 gap-2"><select className="input" value={amenity} onChange={e=>setAmenity(e.target.value)}><option value="Pool">Pool</option><option value="Gym">Gym</option></select><input className="input" value={slot} onChange={e=>setSlot(e.target.value)} placeholder="Termin rezerwacji"/><input className="input" value={resident} onChange={e=>setResident(e.target.value)} placeholder="Mieszkaniec / lokal"/></div>:<div className="grid md:grid-cols-2 gap-2"><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder={active==="contacts"?"Imię i nazwisko":"Tytuł"}/>{active!=="contacts"&&<textarea className="input" value={body} onChange={e=>setBody(e.target.value)} placeholder={active==="cases"?"Opis":active==="announcements"?"Treść ogłoszenia":"Pytanie"}/>}{active==="contacts"&&<><input className="input" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Telefon"/><input className="input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="E-mail"/><select className="input" value={role} onChange={e=>setRole(e.target.value)}><option>Mieszkaniec</option><option>Właściciel</option><option>Zarządca</option><option>Dostawca</option></select><select className="input" value={contactBuildingId} onChange={e=>{setContactBuildingId(e.target.value);setContactUnitId("");setContactUnitText("");}}><option value="">Budynek (opcjonalnie)</option>{contactBuildings.map((b,i)=>{const id=String(b.id??b.new_budynekid??b.new_buildingid??"");return <option key={id||i} value={id}>{String(b.name??b.new_name??b.new_numerbudynku??"Budynek")}</option>;})}</select>{contactUnits.length>0?<select className="input" value={contactUnitId} onChange={e=>setContactUnitId(e.target.value)}><option value="">Lokal / piwnica / garaż / parking (opcjonalnie)</option>{contactUnits.map((u,i)=>{const id=String(u.id??u.new_lokalid??u.new_unitid??"");return <option key={id||i} value={id}>{String(u.unit??u.name??u.new_name??"Lokal")} · {String(u.kind??"")}</option>;})}</select>:<input className="input" value={contactUnitText} onChange={e=>setContactUnitText(e.target.value)} placeholder="Lokal / piwnica / garaż (opcjonalnie)"/>}<textarea className="input" value={contactNotes} onChange={e=>setContactNotes(e.target.value)} placeholder="Notatki (opcjonalnie)"/></>}</div>}
          <button onClick={()=>void submitModule(active==="contacts"?"contact":active==="cases"?"case":active==="announcements"?"announcement":active==="votings"?"voting":"booking")} className="mt-3 rounded-lg bg-blue-800 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50">Zapisz w CRM</button>
        </div>}
      </div>}
      {!billingOnly&&!loadingWorkspace&&workspace&&activeModule.visual&&<PortalVisualModuleScreen moduleKey={active} communityName={selected?.name}/>}
      {!billingOnly&&!loadingWorkspace&&workspace&&active==="settings"&&<div className="mt-5 rounded-xl border p-4 space-y-4"><div><h2 className="text-lg font-bold">Ustawienia konta w Dynamics CRM</h2><p className="text-sm text-slate-500 mt-1">Wartości są pobierane z workspace CRM. Nie podstawiam domyślnie pakietu, waluty ani uprawnień modułów.</p></div><dl className="grid md:grid-cols-2 gap-3 text-sm"><div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">Pakiet z CRM</dt><dd className="font-semibold mt-1">{settingsPlan||"Brak wartości w CRM"}</dd></div><div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">Waluta z CRM</dt><dd className="font-semibold mt-1">{settingsCurrency||"Brak wartości w CRM"}</dd></div></dl><div><h3 className="text-sm font-semibold mb-2">Moduły zwrócone przez CRM jako aktywne</h3>{enabledModules.length?<div className="flex flex-wrap gap-2">{enabledModules.map(m=><span key={m} className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-blue-900">{m}</span>)}</div>:<p className="text-sm text-slate-500">CRM nie zwrócił listy aktywnych modułów. Nie pokazuję ani nie włączam domyślnych uprawnień.</p>}</div><p className="text-xs text-slate-500">Edycja uprawnień i pakietów pozostaje wyłączona do czasu podłączenia zweryfikowanej walidacji dostępności kraju i aktywnych cen Stripe.</p></div>}
      {active==="pricing"&&(!loadingWorkspace||billingOnly)&&<div className="mt-5 space-y-4"><div className="rounded-xl border p-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Aktywny katalog cen</h2><button onClick={()=>setBillingRefresh(v=>v+1)} className="text-sm text-blue-800 underline">Odśwież</button></div>{billingLoading&&<p className="py-4 text-sm text-slate-500">Pobieranie danych z istniejącego katalogu…</p>}{billingError&&<p role="alert" className="mt-3 text-sm text-red-700">{billingError}</p>}{!billingLoading&&!billingError&&billingCatalog&&<><p className="text-xs text-slate-500 mt-1">Waluta katalogu: {str(field(billingCatalog,"currency","currencyCode"))}</p><RecordTable items={billingPriceRows} columns={[{label:"Kraj",keys:["countryName","countryCode","country"]},{label:"Pakiet",keys:["name","displayName","id","packageCode"]},{label:"Cena jednostkowa",keys:["unitPriceDisplay"]},{label:"Minimum miesięczne",keys:["minimumPriceDisplay"]},{label:"Waluta",keys:["currency","currencyCode"]},{label:"Dostępność CRM",keys:["isAvailable","available"]}]}/><p className="text-xs text-slate-500 mt-2">Wyświetlane są wyłącznie rekordy zwrócone przez endpoint katalogu. Brak danych nie jest uzupełniany cenami przykładowymi.</p></>}{!billingLoading&&!billingError&&!billingCatalog&&<p className="py-4 text-sm text-slate-500">Endpoint nie zwrócił katalogu.</p>}</div><div className="rounded-xl border p-4"><h2 className="text-lg font-bold mb-3">Wykorzystanie konta</h2>{billingLoading?<p className="text-sm text-slate-500">Pobieranie…</p>:billingUsage?<dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">{Object.entries(billingUsage).map(([k,v])=><div key={k} className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">{k}</dt><dd className="font-semibold mt-1">{str(v)}</dd></div>)}</dl>:<p className="text-sm text-slate-500">Brak danych o wykorzystaniu dla wybranego konta.</p>}</div></div>}
      {!billingOnly&&!loadingWorkspace&&!workspace&&selected&&<p className="py-8 text-sm text-slate-500">Nie udało się załadować workspace. Sprawdź komunikat błędu.</p>}
      {!billingOnly&&!selected&&!loadingAccounts&&<p className="py-8 text-sm text-slate-500">Ta sesja nie ma przypisanych kont CRM.</p>}
      <div className="mt-6 flex justify-end"><button onClick={()=>selectedId&&loadWorkspace(selectedId,true)} className="text-sm text-blue-800 underline">Odśwież wszystkie dane wspólnoty</button></div>
      </div></div>
    </section>
  </div></main>;
}
