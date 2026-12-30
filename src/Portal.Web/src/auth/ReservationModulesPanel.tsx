import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ReservationApiClient, ReservationApiError, type ReservationModuleDefinition,
  type ReservationModuleKey, type ReservationModuleSetting, type ReservationResource,
  type ReservationCalendar, type ReservationPolicy,
} from "../api/reservationApi";
import type { PortalIdentity, PortalMembership } from "./cognito";

const MODULE_LABELS: Record<ReservationModuleKey,string> = {
  pool:"Pool", gym:"Gym", ev_charger:"EV Charger", guest_parking:"Guest Parking",
  spa_sauna:"Spa & Sauna", courts_fields:"Courts & Fields", community_hall:"Community Hall",
  grill_garden:"Grill & Garden", coworking:"Coworking", work_room:"Work Room",
};
const EMPTY_HOURS = '{"Monday":[],"Tuesday":[],"Wednesday":[],"Thursday":[],"Friday":[],"Saturday":[],"Sunday":[]}';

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
  const [name,setName]=useState("");
  const [description,setDescription]=useState("");
  const [capacity,setCapacity]=useState("1");
  const [timeZone,setTimeZone]=useState("");
  const [slotMinutes,setSlotMinutes]=useState("60");
  const [maximumMinutes,setMaximumMinutes]=useState("120");
  const [horizonDays,setHorizonDays]=useState("30");
  const [leadMinutes,setLeadMinutes]=useState("0");
  const [cancellationMinutes,setCancellationMinutes]=useState("0");
  const [turnoverMinutes,setTurnoverMinutes]=useState("0");
  const [maximumPartySize,setMaximumPartySize]=useState("1");
  const [requiresApproval,setRequiresApproval]=useState(true);
  const [operatingHours,setOperatingHours]=useState(EMPTY_HOURS);
  const [blockResourceId,setBlockResourceId]=useState("");
  const [blockStart,setBlockStart]=useState("");
  const [blockEnd,setBlockEnd]=useState("");
  const [blockReason,setBlockReason]=useState("");

  const client=useMemo(()=>new ReservationApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,membership.tenantId,()=>identity.accessToken),[membership.tenantId,identity.accessToken]);
  const selectedModule=catalog.find(x=>x.key===moduleKey);
  const selectedSetting=configured.find(x=>x.moduleKey===moduleKey);
  const load=useCallback(async()=>{
    setLoading(true);setError(null);
    try {
      await client.verifyTenantContext();
      const result=await client.listModules();
      setCatalog(result.modules);setConfigured(result.configured);
      const [nextResources,nextCalendar]=await Promise.all([
        client.listResources(moduleKey).catch(()=>[]),
        client.getAvailability(moduleKey,from,new Date(from.getTime()+7*86400000)).catch(()=>null)
      ]);
      setResources(nextResources);setCalendar(nextCalendar);
    } catch(e) { setError(e instanceof ReservationApiError?e.message:"Nie udało się pobrać modułów rezerwacji."); }
    finally { setLoading(false); }
  },[client,moduleKey,from]);
  useEffect(()=>{void load();},[load]);

  async function createResource(e:React.FormEvent){
    e.preventDefault();setError(null);setMessage(null);
    if(!name.trim()||!timeZone.trim()){setError("Podaj nazwę zasobu i strefę czasową IANA.");return;}
    let hours:ReservationPolicy["operatingHours"];
    try {hours=JSON.parse(operatingHours);if(!hours||typeof hours!=="object"||Array.isArray(hours))throw new Error();}
    catch {setError("Godziny otwarcia muszą być poprawnym obiektem JSON z dniami tygodnia i przedziałami start/end.");return;}
    const cap=Number(capacity),slot=Number(slotMinutes),maximum=Number(maximumMinutes),horizon=Number(horizonDays),lead=Number(leadMinutes),cancel=Number(cancellationMinutes),turnover=Number(turnoverMinutes),party=Number(maximumPartySize);
    if([cap,slot,maximum,horizon,lead,cancel,turnover,party].some(v=>!Number.isInteger(v))){setError("Wszystkie wartości liczbowe muszą być liczbami całkowitymi.");return;}
    const policy:ReservationPolicy={timeZoneId:timeZone.trim(),slotDurationMinutes:slot,maximumReservationMinutes:maximum,bookingHorizonDays:horizon,minimumLeadTimeMinutes:lead,cancellationDeadlineMinutes:cancel,capacity:cap,turnoverBufferMinutes:turnover,requiresApproval,operatingHours:hours};
    try {
      await client.createResource(moduleKey,{communityId:membership.tenantId,name:name.trim(),description:description.trim()||null,capacity:cap,policy,attributes:{},moduleOptions:{}});
      setName("");setDescription("");setShowResource(false);setMessage("Zasób został zapisany.");
      await load();
    } catch(e) {setError(e instanceof ReservationApiError?e.message:"Nie udało się zapisać zasobu.");}
  }

  async function toggleModule(enabled:boolean){
    if(!selectedSetting){setError("Najpierw utwórz pierwszy zasób tego modułu, aby zapisać jego politykę i godziny.");return;}
    let hours:ReservationPolicy["operatingHours"];
    try {hours=typeof selectedSetting.operatingHours==="string"?JSON.parse(selectedSetting.operatingHours):selectedSetting.operatingHours;}
    catch {setError("Zapisane godziny otwarcia mają nieprawidłowy format.");return;}
    const policy:ReservationPolicy={timeZoneId:selectedSetting.timeZoneId,slotDurationMinutes:60,maximumReservationMinutes:60,bookingHorizonDays:selectedSetting.bookingHorizonDays,minimumLeadTimeMinutes:selectedSetting.minimumLeadTimeMinutes,cancellationDeadlineMinutes:selectedSetting.cancellationDeadlineMinutes,capacity:1,turnoverBufferMinutes:0,requiresApproval:selectedSetting.requiresApproval,operatingHours:hours};
    try {await client.updateModuleSettings(moduleKey,enabled,policy);setMessage("Zmieniono status modułu.");await load();}
    catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zmienić statusu modułu.");}
  }

  async function addBlock(e:React.FormEvent){
    e.preventDefault();if(!blockResourceId||!blockStart||!blockEnd||!blockReason.trim())return;
    try {
      await client.createAvailabilityBlock(moduleKey,{resourceId:blockResourceId,startsAt:new Date(blockStart).toISOString(),endsAt:new Date(blockEnd).toISOString(),reason:blockReason.trim()});
      setBlockStart("");setBlockEnd("");setBlockReason("");setMessage("Blokada dostępności została zapisana.");await load();
    } catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zapisać blokady.");}
  }

  async function decide(id:string,action:"approve"|"reject"|"cancel"|"complete"){
    try {await client.decideReservation(id,action);setMessage("Zapisano zmianę statusu rezerwacji.");await load();}
    catch(e){setError(e instanceof ReservationApiError?e.message:"Nie udało się zmienić statusu rezerwacji.");}
  }

  const moduleEnabled=selectedSetting?.enabled??false;
  return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-semibold tracking-wide text-blue-700">MODUŁY REZERWACJI</p><h2 className="mt-1 text-lg font-bold text-slate-900">Obiekty, dostępność i kalendarze</h2><p className="mt-1 text-xs text-slate-500">Dane są pobierane z dedykowanego API Portalu po ponownej weryfikacji członkostwa w CRM.</p></div>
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
        {selectedSetting&&<button type="button" onClick={()=>void toggleModule(!moduleEnabled)} className="rounded-lg border px-3 py-2 text-xs">{moduleEnabled?"Wyłącz moduł":"Włącz moduł"}</button>}
        <button type="button" onClick={()=>setShowResource(v=>!v)} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">{showResource?"Zamknij formularz":"Dodaj zasób"}</button>
      </div></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {resources.map(resource=><article key={resource.id} className="rounded-lg border border-slate-200 p-3 text-sm">
          <div className="flex items-start justify-between gap-2"><b>{resource.name}</b><span className={resource.active?"text-blue-700":"text-slate-500"}>{resource.active?"Aktywny":"Nieaktywny"}</span></div>
          {resource.description&&<p className="mt-1 text-xs text-slate-600">{resource.description}</p>}
          <p className="mt-2 text-xs text-slate-500">Pojemność: {resource.capacity} · Slot: {resource.slotDurationMinutes} min · Maks.: {resource.maximumReservationMinutes} min</p>
          <button type="button" onClick={()=>client.updateResource(moduleKey,resource.id,{name:resource.name,description:resource.description,capacity:resource.capacity,active:!resource.active}).then(load).catch(e=>setError(e instanceof Error?e.message:"Nie udało się zmienić zasobu."))} className="mt-2 text-xs text-blue-700 underline">{resource.active?"Dezaktywuj":"Aktywuj"}</button>
        </article>)}
        {!resources.length&&<p className="text-xs text-slate-500 sm:col-span-2">Brak zasobów skonfigurowanych dla tego modułu.</p>}
      </div>
      {showResource&&<form onSubmit={createResource} className="mt-4 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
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
        <label className="text-xs">Maksymalna liczba osób w rezerwacji<input type="number" min="1" value={maximumPartySize} onChange={e=>setMaximumPartySize(e.target.value)} className="input mt-1"/></label>
        <label className="flex items-center gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={requiresApproval} onChange={e=>setRequiresApproval(e.target.checked)}/> Rezerwacje wymagają zatwierdzenia</label>
        <label className="text-xs sm:col-span-2">Godziny otwarcia — JSON (wprowadź rzeczywiste godziny wspólnoty)<textarea rows={5} value={operatingHours} onChange={e=>setOperatingHours(e.target.value)} className="input mt-1 font-mono text-xs"/></label>
        <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Zapisz zasób i politykę</button>
      </form>}
      <div className="mt-4 border-t pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">Kalendarz dostępności — 7 dni</b><div className="flex gap-2"><button type="button" onClick={()=>setFrom(d=>new Date(d.getTime()-7*86400000))} className="rounded border px-2 py-1 text-xs">Poprzedni</button><button type="button" onClick={()=>setFrom(new Date())} className="rounded border px-2 py-1 text-xs">Dzisiaj</button><button type="button" onClick={()=>setFrom(d=>new Date(d.getTime()+7*86400000))} className="rounded border px-2 py-1 text-xs">Następny</button></div></div>
        {calendar&&<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{calendar.reservations.map(item=><article key={item.id} className="rounded-lg border p-3 text-xs">
          <b>{calendar.resources.find(r=>r.id===item.resourceId)?.name??"Zasób"}</b><p className="mt-1">{new Date(item.startsAt).toLocaleString()} – {new Date(item.endsAt).toLocaleTimeString()}</p><p className="mt-1">Status: {item.status} · osób: {item.partySize}</p>
          <div className="mt-2 flex flex-wrap gap-2">{item.status==="requested"&&<><button onClick={()=>void decide(item.id,"approve")} className="text-blue-700 underline">Zatwierdź</button><button onClick={()=>void decide(item.id,"reject")} className="text-red-700 underline">Odrzuć</button></>}{["requested","confirmed"].includes(item.status)&&<button onClick={()=>void decide(item.id,"cancel")} className="text-red-700 underline">Anuluj</button>}{item.status==="confirmed"&&<button onClick={()=>void decide(item.id,"complete")} className="text-blue-700 underline">Zakończ</button>}</div>
        </article>)}{!calendar.reservations.length&&<p className="text-xs text-slate-500">Brak rezerwacji w wybranym okresie.</p>}</div>}
        <form onSubmit={addBlock} className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
          <b className="text-xs sm:col-span-2">Blokada dostępności / zamknięcie techniczne</b>
          <select value={blockResourceId} onChange={e=>setBlockResourceId(e.target.value)} required className="input"><option value="">Wybierz zasób</option>{resources.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
          <input value={blockReason} onChange={e=>setBlockReason(e.target.value)} required maxLength={500} placeholder="Powód blokady" className="input"/>
          <label className="text-xs">Od<input type="datetime-local" value={blockStart} onChange={e=>setBlockStart(e.target.value)} required className="input mt-1"/></label>
          <label className="text-xs">Do<input type="datetime-local" value={blockEnd} onChange={e=>setBlockEnd(e.target.value)} required className="input mt-1"/></label>
          <button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white sm:col-span-2">Zapisz blokadę</button>
        </form>
        {calendar?.blocks.map(block=><div key={block.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"><span>{calendar.resources.find(r=>r.id===block.resourceId)?.name??"Zasób"} · {block.reason} · {new Date(block.startsAt).toLocaleString()}</span><button type="button" onClick={()=>client.deleteAvailabilityBlock(moduleKey,block.id).then(load).catch(e=>setError(e instanceof Error?e.message:"Nie udało się usunąć blokady."))} className="text-red-700 underline">Usuń blokadę</button></div>)}
      </div>
    </div>
  </section>;
}
