import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ReservationApiClient, ReservationApiError, type ReservationModuleDefinition,
  type ReservationModuleKey, type ReservationModuleSetting, type ReservationResource,
  type ReservationCalendar, type ReservationPolicy, type ReservationModulePolicy,
} from "../api/reservationApi";
import { getPortalAccessToken, type PortalIdentity, type PortalMembership } from "./cognito";

function localDateTimeToUtc(value:string,timeZone:string):string {
  const match=/^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})$/.exec(value);
  if(!match) throw new Error("Podaj prawidłową datę i godzinę rezerwacji.");
  const [year,month,day,hour,minute]=match.slice(1).map(Number);
  const target=Date.UTC(year,month-1,day,hour,minute);
  const date=new Date(target);
  if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day||hour>23||minute>59)
    throw new Error("Podana data lub godzina jest nieprawidłowa.");
  let formatter:Intl.DateTimeFormat;
  try {
    formatter=new Intl.DateTimeFormat("en-GB",{timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  } catch {
    throw new Error("Moduł ma nieprawidłową strefę czasową IANA. Popraw ustawienia przed rezerwacją.");
  }
  const formatKey=(instant:number)=> {
    const parts=formatter.formatToParts(new Date(instant));
    const get=(key:string)=>parts.find(part=>part.type===key)?.value??"";
    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
  };
  const expected=`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}`;
  const candidates=new Set<number>();
  // Collect offsets around the requested wall time, then validate each candidate.
  for(let delta=-36;delta<=36;delta+=0.5){
    const sample=target+delta*3600000;
    const parts=formatter.formatToParts(new Date(sample));
    const get=(key:string)=>Number(parts.find(part=>part.type===key)?.value);
    const localAsUtc=Date.UTC(get("year"),get("month")-1,get("day"),get("hour"),get("minute"));
    const candidate=target-(localAsUtc-sample);
    if(formatKey(candidate)===expected)candidates.add(candidate);
  }
  if(candidates.size===0) throw new Error("Ta godzina nie istnieje w lokalnej strefie czasowej z powodu zmiany czasu. Wybierz inną godzinę.");
  if(candidates.size>1) throw new Error("Ta godzina występuje dwukrotnie podczas zmiany czasu. Wybierz jednoznaczną godzinę.");
  return new Date([...candidates][0]).toISOString();
}

const MODULE_LABELS: Record<ReservationModuleKey,string> = {
  pool:"Pool", gym:"Gym", ev_charger:"EV Charger", guest_parking:"Guest Parking",
  spa_sauna:"Spa & Sauna", courts_fields:"Courts & Fields", community_hall:"Community Hall",
  grill_garden:"Grill & Garden", coworking:"Coworking", work_room:"Work Room",
};

export default function ReservationModulesPanel({ membership, identity }:{membership:PortalMembership;identity:PortalIdentity}) {
  const [catalog,setCatalog]=useState<ReservationModuleDefinition[]>([]);
  const [configured,setConfigured]=useState<ReservationModuleSetting[]>([]);
  const [moduleKey,setModuleKey]=useState<ReservationModuleKey>("pool");
  const [resources,setResources]=useState<ReservationResource[]>([]);
  const [calendar,setCalendar]=useState<ReservationCalendar|null>(null);
  const [from,setFrom]=useState(()=>{const d=new Date();d.setHours(0,0,0,0);return d;});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [message,setMessage]=useState<string|null>(null);
  const [showResource,setShowResource]=useState(false);
  const [editingResourceId,setEditingResourceId]=useState<string|null>(null);
  const [editName,setEditName]=useState("");
  const [editDescription,setEditDescription]=useState("");
  const [editActive,setEditActive]=useState(true);
  const [name,setName]=useState("");
  const [description,setDescription]=useState("");
  const [capacity,setCapacity]=useState("");
  const [timeZone,setTimeZone]=useState("");
  const [slotMinutes,setSlotMinutes]=useState("");
  const [maximumMinutes,setMaximumMinutes]=useState("");
  const [horizonDays,setHorizonDays]=useState("");
  const [leadMinutes,setLeadMinutes]=useState("");
  const [cancellationMinutes,setCancellationMinutes]=useState("");
  const [turnoverMinutes,setTurnoverMinutes]=useState("");
  const [requiresApproval,setRequiresApproval]=useState("");
  const [operatingHours,setOperatingHours]=useState("");
  const [blockResourceId,setBlockResourceId]=useState("");
  const [blockStart,setBlockStart]=useState("");
  const [blockEnd,setBlockEnd]=useState("");
  const [blockReason,setBlockReason]=useState("");
  const [reschedulingId,setReschedulingId]=useState<string|null>(null);
  const [rescheduleStart,setRescheduleStart]=useState("");
  const [rescheduleEnd,setRescheduleEnd]=useState("");
  const [reschedulePartySize,setReschedulePartySize]=useState("1");
  const [rescheduleReason,setRescheduleReason]=useState("");
  const [bookingResourceId,setBookingResourceId]=useState("");
  const [bookingStartsLocal,setBookingStartsLocal]=useState("");
  const [bookingEndsLocal,setBookingEndsLocal]=useState("");
  const [bookingPartySize,setBookingPartySize]=useState("1");
  const [bookingSaving,setBookingSaving]=useState(false);
  const [bookingIdempotencyKey,setBookingIdempotencyKey]=useState(()=>crypto.randomUUID());

  const client=useMemo(()=>new ReservationApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,membership.tenantId,()=>getPortalAccessToken()),[membership.tenantId]);
  const selectedModule=catalog.find(x=>x.key===moduleKey);
  const selectedSetting=configured.find(x=>x.moduleKey===moduleKey);
  const moduleEnabled=selectedSetting?.enabled??false;
  const canManageModules=membership.role==="manager"||membership.role==="board";
  const canManageAvailability=canManageModules||membership.role==="security";
  const canCreateBookings=membership.role==="manager"||membership.role==="board"||membership.role==="resident";
  const load=useCallback(async()=>{
    setLoading(true);setError(null);
    try {
      await client.verifyTenantContext();
      const result=await client.listModules();
      setCatalog(result.modules);setConfigured(result.configured);
      const [resourceResult,calendarResult]=await Promise.allSettled([
        client.listResources(moduleKey),
        client.getAvailability(moduleKey,from,new Date(from.getTime()+7*86400000))
      ]);
      setResources(resourceResult.status==="fulfilled"?resourceResult.value:[]);
      setCalendar(calendarResult.status==="fulfilled"?calendarResult.value:null);
      if(resourceResult.status==="rejected"||calendarResult.status==="rejected"){
        const failure=resourceResult.status==="rejected"?resourceResult.reason:calendarResult.status==="rejected"?calendarResult.reason:null;
        setError(failure instanceof ReservationApiError?failure.message:"Nie udało się pobrać zasobów lub kalendarza.");
      }
    } catch(e) { setError(e instanceof ReservationApiError?e.message:"Nie udało się pobrać modułów rezerwacji."); }
    finally { setLoading(false); }
  },[client,moduleKey,from]);
  useEffect(()=>{void load();},[load]);
  useEffect(()=>{
    if(!selectedSetting)return;
    let hours:unknown=selectedSetting.operatingHours;
    if(typeof hours==="string"){try{hours=JSON.parse(hours);}catch{hours="";}}
    setTimeZone(selectedSetting.timeZoneId??"");
    setHorizonDays(String(selectedSetting.bookingHorizonDays??""));
    setLeadMinutes(String(selectedSetting.minimumLeadTimeMinutes??""));
    setCancellationMinutes(String(selectedSetting.cancellationDeadlineMinutes??""));
    setRequiresApproval(selectedSetting.requiresApproval?"yes":"no");
    setOperatingHours(hours&&typeof hours==="object"?JSON.stringify(hours,null,2):"");
  },[selectedSetting,moduleKey]);



  async function createResource(e:React.FormEvent){
    e.preventDefault();setError(null);setMessage(null);
    if(!name.trim()||!timeZone.trim()||!requiresApproval||!operatingHours.trim()){setError("Podaj nazwę zasobu, strefę czasową, decyzję o zatwierdzaniu i rzeczywiste godziny otwarcia.");return;}
    let hours:ReservationPolicy["operatingHours"];
    try {hours=JSON.parse(operatingHours);if(!hours||typeof hours!=="object"||Array.isArray(hours))throw new Error();}
    catch {setError("Godziny otwarcia muszą być poprawnym obiektem JSON z dniami tygodnia i przedziałami start/end.");return;}
    const cap=Number(capacity),slot=Number(slotMinutes),maximum=Number(maximumMinutes),horizon=Number(horizonDays),lead=Number(leadMinutes),cancel=Number(cancellationMinutes),turnover=Number(turnoverMinutes);
    if([cap,slot,maximum,horizon,lead,cancel,turnover].some(v=>!Number.isInteger(v))||cap<1||slot<1||maximum<slot||horizon<1||lead<0||cancel<0||turnover<0){setError("Uzupełnij wszystkie wartości liczbowe; slot, czas maksymalny i horyzont muszą być dodatnie, a czasy wyprzedzenia i przerwy nieujemne.");return;}
    const policy:ReservationPolicy={timeZoneId:timeZone.trim(),slotDurationMinutes:slot,maximumReservationMinutes:maximum,bookingHorizonDays:horizon,minimumLeadTimeMinutes:lead,cancellationDeadlineMinutes:cancel,capacity:cap,turnoverBufferMinutes:turnover,requiresApproval:requiresApproval==="yes",operatingHours:hours};
    try {
      await client.createResource(moduleKey,{communityId:membership.tenantId,name:name.trim(),description:description.trim()||null,capacity:cap,policy,attributes:{},moduleOptions:{}});
      setName("");setDescription("");setShowResource(false);setMessage("Zasób został zapisany.");
      await load();
    } catch(e) {setError(e instanceof ReservationApiError?e.message:"Nie udało się zapisać zasobu.");}
  }



  async function saveResourceEdit(e:React.FormEvent,resource:ReservationResource){
    e.preventDefault();
    try {
      await client.updateResource(moduleKey,resource.id,{name:editName.trim(),description:editDescription.trim()||null,capacity:resource.capacity,active:editActive});
      setEditingResourceId(null);setMessage("Zapisano zmiany zasobu.");await load();
    } catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się edytować zasobu.");}
  }

  async function saveModuleSettings(enabled=moduleEnabled){
    if(!selectedSetting||!timeZone.trim()||!requiresApproval||!operatingHours.trim()){setError("Uzupełnij wszystkie ustawienia modułu i rzeczywiste godziny otwarcia.");return;}
    let hours:ReservationModulePolicy["operatingHours"];
    try{hours=JSON.parse(operatingHours);if(!hours||typeof hours!=="object"||Array.isArray(hours))throw new Error();}
    catch{setError("Godziny otwarcia muszą być poprawnym obiektem JSON.");return;}
    const horizon=Number(horizonDays),lead=Number(leadMinutes),cancel=Number(cancellationMinutes);
    if(!Number.isInteger(horizon)||horizon<1||!Number.isInteger(lead)||lead<0||!Number.isInteger(cancel)||cancel<0){setError("Horyzont musi być dodatni, a wyprzedzenie i termin anulowania nieujemne liczby całkowite.");return;}
    const policy:ReservationModulePolicy={timeZoneId:timeZone.trim(),bookingHorizonDays:horizon,minimumLeadTimeMinutes:lead,cancellationDeadlineMinutes:cancel,requiresApproval:requiresApproval==="yes",operatingHours:hours};
    try{await client.updateModuleSettings(moduleKey,enabled,policy);setMessage("Zapisano politykę modułu.");await load();}
    catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zapisać ustawień modułu.");}
  }

  async function addBlock(e:React.FormEvent){
    e.preventDefault();if(!blockResourceId||!blockStart||!blockEnd||!blockReason.trim())return;
    try {
      await client.createAvailabilityBlock(moduleKey,{resourceId:blockResourceId,startsAt:new Date(blockStart).toISOString(),endsAt:new Date(blockEnd).toISOString(),reason:blockReason.trim()});
      setBlockStart("");setBlockEnd("");setBlockReason("");setMessage("Blokada dostępności została zapisana.");await load();
    } catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zapisać blokady.");}
  }

  async function saveReschedule(e:React.FormEvent,id:string){
    e.preventDefault();
    if(!rescheduleStart||!rescheduleEnd)return;
    const partySize=Number(reschedulePartySize);
    if(!Number.isInteger(partySize)||partySize<1){setError("Liczba osób musi być dodatnią liczbą całkowitą.");return;}
    try {
      await client.rescheduleReservation(id,new Date(rescheduleStart).toISOString(),new Date(rescheduleEnd).toISOString(),partySize,rescheduleReason.trim()||undefined);
      setReschedulingId(null);setMessage("Zapisano zmianę terminu rezerwacji.");await load();
    } catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zmienić terminu rezerwacji.");}
  }

  async function decide(id:string,action:"approve"|"reject"|"cancel"|"complete"){
    try {await client.decideReservation(id,action);setMessage("Zapisano zmianę statusu rezerwacji.");await load();}
    catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zmienić statusu rezerwacji.");}
  }

  async function createBooking(e:React.FormEvent){
    e.preventDefault();setError(null);setMessage(null);
    if(!selectedSetting?.enabled){setError("Ten moduł nie jest aktywny w wybranej wspólnocie.");return;}
    if(!selectedSetting.timeZoneId){setError("Najpierw skonfiguruj strefę czasową modułu.");return;}
    const resource=resources.find(item=>item.id===bookingResourceId&&item.active);
    if(!resource){setError("Wybierz aktywny zasób.");return;}
    const partySize=Number(bookingPartySize);
    if(!Number.isInteger(partySize)||partySize<1||partySize>10000){setError("Liczba osób musi być liczbą całkowitą większą od zera.");return;}
    try{
      const startsAt=localDateTimeToUtc(bookingStartsLocal,selectedSetting.timeZoneId);
      const endsAt=localDateTimeToUtc(bookingEndsLocal,selectedSetting.timeZoneId);
      if(new Date(endsAt).getTime()<=new Date(startsAt).getTime())throw new Error("Termin zakończenia musi być późniejszy niż rozpoczęcia.");
      setBookingSaving(true);
      const result=await client.createReservation({resourceId:resource.id,startsAt,endsAt,partySize,idempotencyKey:bookingIdempotencyKey});
      setMessage(`Rezerwacja została przyjęta przez API. Status: ${result.status}.`);
      setBookingStartsLocal("");setBookingEndsLocal("");setBookingPartySize("1");setBookingIdempotencyKey(crypto.randomUUID());
      await load();
    }catch(e){setError(e instanceof ReservationApiError?e.message:e instanceof Error?e.message:"Nie udało się utworzyć rezerwacji.");}
    finally{setBookingSaving(false);}
  }

  return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-semibold tracking-wide text-blue-700">MODUŁY REZERWACJI</p><h2 className="mt-1 text-lg font-bold text-slate-900">Obiekty, dostępność i kalendarze</h2><p className="mt-1 text-xs text-slate-500">Dane są pobierane z dedykowanego API Portalu po weryfikacji aktywnego członkostwa Portalu.</p></div>
      <button type="button" onClick={()=>void load()} disabled={loading} className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50">{loading?"Ładowanie…":"Odśwież"}</button>
    </div>
    {error&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {message&&<p role="status" className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{message}</p>}
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {(catalog.length?catalog:Object.keys(MODULE_LABELS).map(key=>({key} as ReservationModuleDefinition))).map(item=><button type="button" key={item.key} onClick={()=>setModuleKey(item.key)} className={`rounded-xl border p-3 text-left text-sm ${moduleKey===item.key?"border-blue-700 bg-blue-50 text-blue-900":"border-slate-200 text-slate-700 hover:border-blue-300"}`}>
        <span className="block font-semibold">{MODULE_LABELS[item.key]??item.key}</span><span className="mt-1 block text-xs text-slate-500">{configured.find(x=>x.moduleKey===item.key)?.enabled?"Aktywny":"Nie skonfigurowany"}</span>
      </button>)}
    </div>
    <div className="mt-4 rounded-xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{MODULE_LABELS[moduleKey]}</h3><p className="text-xs text-slate-500">{selectedModule?.resourceUnit??"Zasoby i rezerwacje"}</p></div><div className="flex gap-2">
        {canManageModules&&selectedSetting&&<button type="button" onClick={()=>void saveModuleSettings(!moduleEnabled)} className="rounded-lg border px-3 py-2 text-xs">{moduleEnabled?"Wyłącz moduł":"Włącz moduł"}</button>}
        {canManageModules&&<button type="button" onClick={()=>setShowResource(v=>!v)} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">{showResource?"Zamknij formularz":"Dodaj zasób"}</button>}
      </div></div>
      {canManageModules&&selectedSetting&&<form onSubmit={e=>{e.preventDefault();void saveModuleSettings(moduleEnabled);}} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
        <b className="text-sm sm:col-span-2">Polityka modułu</b>
        <label className="text-xs">Strefa czasowa IANA<input value={timeZone} onChange={e=>setTimeZone(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs">Horyzont rezerwacji (dni)<input type="number" min="1" value={horizonDays} onChange={e=>setHorizonDays(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs">Minimalne wyprzedzenie (min)<input type="number" min="0" value={leadMinutes} onChange={e=>setLeadMinutes(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs">Termin anulowania (min)<input type="number" min="0" value={cancellationMinutes} onChange={e=>setCancellationMinutes(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs sm:col-span-2">Zatwierdzanie rezerwacji<select value={requiresApproval} onChange={e=>setRequiresApproval(e.target.value)} required className="input mt-1"><option value="">Wybierz ustawienie</option><option value="yes">Wymagaj zatwierdzenia</option><option value="no">Nie wymagaj zatwierdzenia</option></select></label>
        <label className="text-xs sm:col-span-2">Godziny otwarcia — JSON<textarea rows={5} value={operatingHours} onChange={e=>setOperatingHours(e.target.value)} required className="input mt-1 font-mono text-xs"/></label>
        <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white sm:col-span-2">Zapisz politykę modułu</button>
      </form>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map(resource=><article key={resource.id} className="rounded-lg border border-slate-200 p-3 text-sm">
          <div className="flex items-start justify-between gap-2"><b>{resource.name}</b><span className={resource.active?"text-blue-700":"text-slate-500"}>{resource.active?"Aktywny":"Nieaktywny"}</span></div>
          {resource.description&&<p className="mt-1 text-xs text-slate-600">{resource.description}</p>}
          <p className="mt-2 text-xs text-slate-500">Pojemność: {resource.capacity} · Slot: {resource.slotDurationMinutes} min · Maks.: {resource.maximumReservationMinutes} min</p>
          {canManageModules&&<><button type="button" onClick={()=>client.updateResource(moduleKey,resource.id,{name:resource.name,description:resource.description,capacity:resource.capacity,active:!resource.active}).then(load).catch(e=>setError(e instanceof Error?e.message:"Nie udało się zmienić zasobu."))} className="mt-2 text-xs text-blue-700 underline">{resource.active?"Dezaktywuj":"Aktywuj"}</button>
          <button type="button" onClick={()=>{setEditingResourceId(resource.id);setEditName(resource.name);setEditDescription(resource.description??"");setEditActive(resource.active);}} className="ml-3 mt-2 text-xs text-blue-700 underline">Edytuj</button>
          {editingResourceId===resource.id&&<form onSubmit={e=>void saveResourceEdit(e,resource)} className="mt-3 grid gap-2 border-t pt-2">
            <input value={editName} onChange={e=>setEditName(e.target.value)} required maxLength={200} className="input" aria-label="Nazwa zasobu"/>
            <input value={editDescription} onChange={e=>setEditDescription(e.target.value)} maxLength={2000} className="input" aria-label="Opis zasobu"/>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={editActive} onChange={e=>setEditActive(e.target.checked)}/> Zasób aktywny</label>
            <div className="flex gap-2"><button type="submit" className="rounded bg-blue-700 px-3 py-1 text-xs text-white">Zapisz</button><button type="button" onClick={()=>setEditingResourceId(null)} className="rounded border px-3 py-1 text-xs">Anuluj</button></div>
          </form>}</>}
        </article>)}
        {!resources.length&&<p className="text-xs text-slate-500 sm:col-span-2">Brak zasobów skonfigurowanych dla tego modułu.</p>}
      </div>
      {canManageModules&&showResource&&<form onSubmit={createResource} className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
        <b className="text-sm sm:col-span-2">Konfiguracja zasobu i zasad rezerwacji</b>
        <input value={name} onChange={e=>setName(e.target.value)} required maxLength={200} placeholder="Nazwa zasobu" className="input"/>
        <input value={description} onChange={e=>setDescription(e.target.value)} maxLength={2000} placeholder="Opis (opcjonalnie)" className="input"/>
        <label className="text-xs">Pojemność<input type="number" min="1" value={capacity} onChange={e=>setCapacity(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs">Strefa czasowa IANA<input value={timeZone} onChange={e=>setTimeZone(e.target.value)} required placeholder="Europe/Madrid" className="input mt-1"/></label>
        <label className="text-xs">Długość slotu (min)<input type="number" min="1" value={slotMinutes} onChange={e=>setSlotMinutes(e.target.value)} className="input mt-1"/></label>
        <label className="text-xs">Maksymalny czas rezerwacji (min)<input type="number" min="1" value={maximumMinutes} onChange={e=>setMaximumMinutes(e.target.value)} className="input mt-1"/></label>
        <label className="text-xs">Horyzont rezerwacji (dni)<input type="number" min="1" value={horizonDays} onChange={e=>setHorizonDays(e.target.value)} className="input mt-1"/></label>
        <label className="text-xs">Minimalne wyprzedzenie (min)<input type="number" min="0" value={leadMinutes} onChange={e=>setLeadMinutes(e.target.value)} className="input mt-1"/></label>
        <label className="text-xs">Termin anulowania przed rezerwacją (min)<input type="number" min="0" value={cancellationMinutes} onChange={e=>setCancellationMinutes(e.target.value)} className="input mt-1"/></label>
        <label className="text-xs">Przerwa techniczna (min)<input type="number" min="0" value={turnoverMinutes} onChange={e=>setTurnoverMinutes(e.target.value)} className="input mt-1"/></label>
        <label className="text-xs sm:col-span-2">Zatwierdzanie rezerwacji<select value={requiresApproval} onChange={e=>setRequiresApproval(e.target.value)} required className="input mt-1"><option value="">Wybierz ustawienie</option><option value="yes">Wymagaj zatwierdzenia</option><option value="no">Nie wymagaj zatwierdzenia</option></select></label>
        <label className="text-xs sm:col-span-2">Godziny otwarcia — JSON (wprowadź rzeczywiste godziny wspólnoty)<textarea rows={5} value={operatingHours} onChange={e=>setOperatingHours(e.target.value)} className="input mt-1 font-mono text-xs"/></label>
        <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Zapisz zasób i politykę</button>
      </form>}
      {canCreateBookings&&<form onSubmit={createBooking} className="mt-4 grid gap-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3 sm:grid-cols-2">
        <b className="text-sm sm:col-span-2">Nowa rezerwacja</b>
        {!moduleEnabled&&<p className="text-xs text-slate-600 sm:col-span-2">Najpierw aktywuj i skonfiguruj ten moduł.</p>}
        {moduleEnabled&&!selectedSetting?.timeZoneId&&<p className="text-xs text-amber-800 sm:col-span-2">Brak strefy czasowej modułu. Zarządca musi ją skonfigurować przed przyjmowaniem rezerwacji.</p>}
        <label className="text-xs sm:col-span-2">Zasób<select value={bookingResourceId} onChange={e=>setBookingResourceId(e.target.value)} required className="input mt-1"><option value="">Wybierz zasób</option>{resources.filter(resource=>resource.active).map(resource=><option key={resource.id} value={resource.id}>{resource.name}</option>)}</select></label>
        <label className="text-xs">Od — czas wspólnoty<input type="datetime-local" value={bookingStartsLocal} onChange={e=>setBookingStartsLocal(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs">Do — czas wspólnoty<input type="datetime-local" value={bookingEndsLocal} onChange={e=>setBookingEndsLocal(e.target.value)} required className="input mt-1"/></label>
        <label className="text-xs">Liczba osób<input type="number" min="1" max="10000" value={bookingPartySize} onChange={e=>setBookingPartySize(e.target.value)} required className="input mt-1"/></label>
        <p className="self-end text-xs text-slate-500">Strefa czasowa: {selectedSetting?.timeZoneId||"nie skonfigurowano"}</p>
        <button type="submit" disabled={bookingSaving||!moduleEnabled||!selectedSetting?.timeZoneId||!bookingResourceId||!bookingStartsLocal||!bookingEndsLocal} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{bookingSaving?"Wysyłanie…":"Wyślij rezerwację"}</button>
      </form>}
      <div className="mt-4 border-t pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">Kalendarz dostępności — 7 dni</b><div className="flex gap-2"><button type="button" onClick={()=>setFrom(d=>new Date(d.getTime()-7*86400000))} className="rounded border px-2 py-1 text-xs">Poprzedni</button><button type="button" onClick={()=>setFrom(new Date())} className="rounded border px-2 py-1 text-xs">Dzisiaj</button><button type="button" onClick={()=>setFrom(d=>new Date(d.getTime()+7*86400000))} className="rounded border px-2 py-1 text-xs">Następny</button></div></div>
        {calendar&&<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{calendar.reservations.map(item=><article key={item.id} className="rounded-lg border p-3 text-xs">
          <b>{calendar.resources.find(r=>r.id===item.resourceId)?.name??"Zasób"}</b><p className="mt-1">{new Date(item.startsAt).toLocaleString()} – {new Date(item.endsAt).toLocaleTimeString()}</p><p className="mt-1">Status: {item.status} · osób: {item.partySize}</p>
          <div className="mt-2 flex flex-wrap gap-2">{canManageAvailability&&item.status==="requested"&&<><button onClick={()=>void decide(item.id,"approve")} className="text-blue-700 underline">Zatwierdź</button><button onClick={()=>void decide(item.id,"reject")} className="text-red-700 underline">Odrzuć</button></>}{canManageModules&&["requested","confirmed"].includes(item.status)&&<button onClick={()=>void decide(item.id,"cancel")} className="text-red-700 underline">Anuluj</button>}{canManageModules&&item.status==="confirmed"&&<button onClick={()=>void decide(item.id,"complete")} className="text-blue-700 underline">Zakończ</button>}</div>
          {item.status==="requested"&&<><button type="button" onClick={()=>{setReschedulingId(item.id);setRescheduleStart(new Date(item.startsAt).toISOString().slice(0,16));setRescheduleEnd(new Date(item.endsAt).toISOString().slice(0,16));setReschedulePartySize(String(item.partySize));setRescheduleReason("");}} className="mt-2 text-blue-700 underline">Zmień termin</button>
          {reschedulingId===item.id&&<form onSubmit={e=>void saveReschedule(e,item.id)} className="mt-2 grid gap-2 border-t pt-2 sm:grid-cols-2">
            <label>Od<input type="datetime-local" value={rescheduleStart} onChange={e=>setRescheduleStart(e.target.value)} required className="input mt-1"/></label>
            <label>Do<input type="datetime-local" value={rescheduleEnd} onChange={e=>setRescheduleEnd(e.target.value)} required className="input mt-1"/></label>
            <label>Liczba osób<input type="number" min="1" value={reschedulePartySize} onChange={e=>setReschedulePartySize(e.target.value)} required className="input mt-1"/></label>
            <label>Powód<input value={rescheduleReason} onChange={e=>setRescheduleReason(e.target.value)} maxLength={1000} className="input mt-1"/></label>
            <div className="flex gap-2 sm:col-span-2"><button type="submit" className="rounded bg-blue-700 px-3 py-1 text-xs text-white">Zapisz termin</button><button type="button" onClick={()=>setReschedulingId(null)} className="rounded border px-3 py-1 text-xs">Anuluj</button></div>
          </form>}</>}
        </article>)}{!calendar.reservations.length&&<p className="text-xs text-slate-500">Brak rezerwacji w wybranym okresie.</p>}</div>}
        {canManageAvailability&&<form onSubmit={addBlock} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
          <b className="text-xs sm:col-span-2">Blokada dostępności / zamknięcie techniczne</b>
          <select value={blockResourceId} onChange={e=>setBlockResourceId(e.target.value)} required className="input"><option value="">Wybierz zasób</option>{resources.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
          <input value={blockReason} onChange={e=>setBlockReason(e.target.value)} required maxLength={500} placeholder="Powód blokady" className="input"/>
          <label className="text-xs">Od<input type="datetime-local" value={blockStart} onChange={e=>setBlockStart(e.target.value)} required className="input mt-1"/></label>
          <label className="text-xs">Do<input type="datetime-local" value={blockEnd} onChange={e=>setBlockEnd(e.target.value)} required className="input mt-1"/></label>
          <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white sm:col-span-2">Zapisz blokadę</button>
        </form>}
        {calendar?.blocks.map(block=><div key={block.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"><span>{calendar.resources.find(r=>r.id===block.resourceId)?.name??"Zasób"} · {block.reason} · {new Date(block.startsAt).toLocaleString()}</span>{canManageAvailability&&<button type="button" onClick={()=>client.deleteAvailabilityBlock(moduleKey,block.id).then(load).catch(e=>setError(e instanceof Error?e.message:"Nie udało się usunąć blokady."))} className="text-red-700 underline">Usuń blokadę</button>}</div>)}
      </div>
    </div>
  </section>;
}
