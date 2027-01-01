import React, { useEffect, useMemo, useState } from "react";
import { PortalApiClient, type CommonAreaItem, type BookingItem, type FacilityBlockItem, type PortalRole } from "./api/portalApi";
import type { PortalMembership } from "./auth/cognito";
import { getPortalAccessToken } from "./auth/cognito";
import {
  LayoutDashboard, Wallet, Building2, Users, CalendarDays, ClipboardList, CreditCard,
  MessageSquare, Megaphone, Vote, FileText, Settings, Waves, Dumbbell,
  Zap, CarFront, Sparkles, Trophy, UsersRound, Flame, BriefcaseBusiness,
  DoorOpen, Search, Bell, ChevronDown, Plus, ArrowUpRight, Clock3,
  CheckCircle2, CircleHelp, ShieldCheck, Menu, X, Home, Package, Send, Activity, UserCog
} from "lucide-react";

type ModuleItem = { id:string; label:string; group:string; icon:React.ElementType; description:string };
const modules:ModuleItem[] = [
  {id:"pool",label:"Pool",group:"Rezerwacje",icon:Waves,description:"Basen i strefa wodna"},
  {id:"gym",label:"Gym",group:"Rezerwacje",icon:Dumbbell,description:"Siłownia i fitness"},
  {id:"ev",label:"EV Charger",group:"Rezerwacje",icon:Zap,description:"Ładowarki samochodów elektrycznych"},
  {id:"parking",label:"Guest Parking",group:"Rezerwacje",icon:CarFront,description:"Miejsca parkingowe dla gości"},
  {id:"spa",label:"Spa & Sauna",group:"Rezerwacje",icon:Sparkles,description:"Spa, sauna i strefa wellness"},
  {id:"courts",label:"Courts & Fields",group:"Rezerwacje",icon:Trophy,description:"Korty i boiska sportowe"},
  {id:"hall",label:"Community Hall",group:"Rezerwacje",icon:UsersRound,description:"Sala wspólnotowa i wydarzenia"},
  {id:"grill",label:"Grill & Garden",group:"Rezerwacje",icon:Flame,description:"Grill, ogród i strefy zewnętrzne"},
  {id:"cowork",label:"Coworking",group:"Rezerwacje",icon:BriefcaseBusiness,description:"Przestrzeń coworkingowa"},
  {id:"workroom",label:"Work Room",group:"Rezerwacje",icon:DoorOpen,description:"Pokój do pracy i spotkań"}
];
const navigation = [
  {id:"dashboard",label:"Pulpit",icon:LayoutDashboard},
  {id:"profitability",label:"Rentowność",icon:Wallet},
  {id:"communities",label:"Wspólnoty / Accounts",icon:Building2},
  {id:"apartments",label:"Apartamenty",icon:Home},
  {id:"board",label:"Zarządzanie zarządem",icon:UserCog},
  {id:"residents",label:"Mieszkańcy / Contacts",icon:Users},
  {id:"calendar",label:"Kalendarze i rezerwacje",icon:CalendarDays},
  {id:"cases",label:"Zgłoszenia / Case Management",icon:ClipboardList},
  {id:"files",label:"File Manager",icon:FileText},
  {id:"finances",label:"Finanse i rozliczenia",icon:Wallet},
  {id:"payment-types",label:"Rodzaje wpłat",icon:CreditCard},
  {id:"tenant-payments",label:"Płatności mieszkańców",icon:CreditCard},
  {id:"advance-pay",label:"Zaliczki",icon:Zap},
  {id:"messages",label:"Wiadomości / Chat",icon:MessageSquare},
  {id:"announcements",label:"Ogłoszenia",icon:Megaphone},
  {id:"information",label:"Informacje",icon:CircleHelp},
  {id:"voting",label:"Głosowania",icon:Vote},
  {id:"security",label:"Security",icon:ShieldCheck},
  {id:"guest-management",label:"Goście QR i paczki",icon:Package},
  {id:"communications",label:"Komunikacja automatyczna",icon:Send},
  {id:"monitoring",label:"Monitoring automatyczny",icon:Activity},
  {id:"ai-reception",label:"Recepcjonistka AI",icon:Sparkles},
  {id:"services",label:"Usługi / Order Service",icon:BriefcaseBusiness},
  {id:"signatures",label:"Podpisy / Dokumenty",icon:FileText},
  {id:"video",label:"Wideokonferencje",icon:UsersRound},
  {id:"pricing",label:"Pricing",icon:Wallet},
  {id:"audit",label:"Audit Trail",icon:ClipboardList},
];
const money = new Intl.NumberFormat("pl-PL",{style:"currency",currency:"EUR",maximumFractionDigits:0});
export interface PortalPreviewSession { accessToken:string; tenantId:string; tenantName:string; role:PortalRole; username:string; memberships:PortalMembership[]; }
export default function PortalPreview({session,onSignOut,onCreateCommunity,onSelectCommunity,demoMode=false}:{session:PortalPreviewSession;onSignOut:()=>void;onCreateCommunity:()=>void;onSelectCommunity:(tenantId:string)=>void;demoMode?:boolean}){
  const [active,setActive]=useState("dashboard");
  const [activeModule,setActiveModule]=useState("pool");
  const [search,setSearch]=useState("");
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [enabled,setEnabled]=useState<Record<string,boolean>>({});
  const [commonAreas,setCommonAreas]=useState<CommonAreaItem[]>([]);
  const [bookings,setBookings]=useState<BookingItem[]>([]);
  const [facilityBlocks,setFacilityBlocks]=useState<FacilityBlockItem[]>([]);
  const [apiLoading,setApiLoading]=useState(true);
  const [apiError,setApiError]=useState<string|null>(null);
  const [bookingFacility,setBookingFacility]=useState("");
  const [bookingStarts,setBookingStarts]=useState("");
  const [bookingEnds,setBookingEnds]=useState("");
  const [bookingPartySize,setBookingPartySize]=useState("1");
  const [bookingBusy,setBookingBusy]=useState(false);
  const [commonAreaName,setCommonAreaName]=useState("");
  const [commonAreaDescription,setCommonAreaDescription]=useState("");
  const [commonAreaCapacity,setCommonAreaCapacity]=useState("");
  const [commonAreaRequireApproval,setCommonAreaRequireApproval]=useState(true);
  const [commonAreaBusy,setCommonAreaBusy]=useState(false);
  const api=useMemo(()=>new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,async()=>({accessToken:await getPortalAccessToken(),tenantId:session.tenantId})),[session.accessToken,session.tenantId]);
  async function refreshPortalData(){
    if(demoMode){setApiLoading(false);setCommonAreas([]);setBookings([]);setFacilityBlocks([]);setApiError(null);return;}
    setApiLoading(true);setApiError(null);
    const results=await Promise.allSettled([api.listCommonAreas(),api.listBookings(),api.listFacilityBlocks()]);
    if(results[0].status==="fulfilled")setCommonAreas(results[0].value);
    if(results[1].status==="fulfilled")setBookings(results[1].value);
    if(results[2].status==="fulfilled")setFacilityBlocks(results[2].value);
    const failed=results.flatMap((x,i)=>x.status==="rejected"?[["części wspólnych","rezerwacji","blokad"][i]]:[]);
    if(failed.length)setApiError("Nie udało się pobrać danych: "+failed.join(", ")+". Sprawdź swoje uprawnienia lub spróbuj ponownie.");
    setApiLoading(false);
  }
  useEffect(()=>{void refreshPortalData();},[api,demoMode]);
  async function createPortalBooking(e:React.FormEvent){
    e.preventDefault();
    if(demoMode){setApiError("Tryb demonstracyjny: zapisywanie danych jest wyłączone.");return;}
    if(!bookingFacility||!bookingStarts||!bookingEnds)return;
    setBookingBusy(true);setApiError(null);
    try{
      await api.createBooking({facilityKey:bookingFacility,startsAt:new Date(bookingStarts).toISOString(),endsAt:new Date(bookingEnds).toISOString(),partySize:Number(bookingPartySize)});
      setBookingStarts("");setBookingEnds("");setBookingPartySize("1");
      await refreshPortalData();
    }catch(err){setApiError(err instanceof Error?err.message:"Nie udało się utworzyć rezerwacji.");}
    finally{setBookingBusy(false);}
  }
  async function createPortalCommonArea(e:React.FormEvent){
    e.preventDefault();
    if(demoMode){setApiError("Tryb demonstracyjny: zapisywanie danych jest wyłączone.");return;}
    if(!commonAreaName.trim())return;
    setCommonAreaBusy(true);setApiError(null);
    try{
      const created=await api.createCommonArea({name:commonAreaName.trim(),description:commonAreaDescription.trim(),capacity:commonAreaCapacity?Number(commonAreaCapacity):null,requireApproval:commonAreaRequireApproval});
      setCommonAreaName("");setCommonAreaDescription("");setCommonAreaCapacity("");setBookingFacility(created.name);
      await refreshPortalData();
    }catch(err){setApiError(err instanceof Error?err.message:"Nie udało się dodać zasobu.");}
    finally{setCommonAreaBusy(false);}
  }
  async function togglePortalCommonArea(area:CommonAreaItem){
    if(demoMode){setApiError("Tryb demonstracyjny: zmiany są wyłączone.");return;}
    setApiError(null);
    try{await api.updateCommonArea(area.id,{name:area.name,description:area.description,capacity:area.capacity,requireApproval:area.requireApproval,isActive:!area.isActive});await refreshPortalData();}
    catch(err){setApiError(err instanceof Error?err.message:"Nie udało się zmienić zasobu.");}
  }
  async function changePortalBookingStatus(id:string,status:"approved"|"rejected"|"cancelled"){
    if(demoMode){setApiError("Tryb demonstracyjny: zmiany są wyłączone.");return;}
    setApiError(null);
    try{await api.updateBookingStatus(id,status);await refreshPortalData();}
    catch(err){setApiError(err instanceof Error?err.message:"Nie udało się zmienić statusu rezerwacji.");}
  }
  const activeNav=navigation.find(x=>x.id===active);
  const filtered=useMemo(()=>modules.filter(m=>(m.label+" "+m.description).toLowerCase().includes(search.toLowerCase())),[search]);
  const enabledCount=modules.filter(m=>enabled[m.id]===true).length;
  const visibleModules=modules.filter(m=>enabled[m.id]===true);
  const title=activeNav?.label??modules.find(m=>m.id===activeModule)?.label??"Pulpit";
  const operationalViews:Record<string,{intro:string;sections:{name:string;detail:string}[]}> = {
    apartments:{intro:"Ewidencja lokali, przypisania do budynków oraz powiązania właścicieli i mieszkańców.",sections:[{name:"Lokale i budynki",detail:"Struktura budynków, pięter i lokali — lista zostanie pobrana z systemu firmowego."},{name:"Właściciele i najemcy",detail:"Powiązania kontaktów z lokalami na podstawie powiązań w systemie firmowym."},{name:"Status lokalu",detail:"Status zamieszkania i historia zmian po podłączeniu źródła danych."}]},
    board:{intro:"Skład zarządu wspólnoty, role, zakres odpowiedzialności i uprawnienia.",sections:[{name:"Członkowie zarządu",detail:"Kontakty i członkostwa pobrane z centralnego systemu firmowego."},{name:"Role i uprawnienia",detail:"Dostęp nadawany według przypisanych ról i uprawnień."},{name:"Kadencje i decyzje",detail:"Historia kadencji, uchwał i przypisanych odpowiedzialności."}]},
    "guest-management":{intro:"Obsługa zaproszeń QR, kontroli wizyt oraz rejestru przesyłek dla mieszkańców.",sections:[{name:"Zaproszenia QR",detail:"Generowanie i weryfikacja kodów po aktywowaniu odpowiednich funkcji w Portalu."},{name:"Rejestr wejść",detail:"Zdarzenia wejścia i wyjścia z datą, statusem i źródłem weryfikacji."},{name:"Paczki i przesyłki",detail:"Przyjęcie przesyłki, powiadomienie mieszkańca i potwierdzenie odbioru."}]},
    communications:{intro:"Reguły komunikacji z mieszkańcami z użyciem zatwierdzonych kanałów.",sections:[{name:"SMS i WhatsApp",detail:"Wysyłka przez istniejące konto Twilio i skonfigurowane szablony."},{name:"Email",detail:"Wysyłka przez Microsoft 365 Exchange Online."},{name:"Reguły i harmonogramy",detail:"Zdarzenia, zgody, język odbiorcy, harmonogram i historia dostarczenia."}]},
    monitoring:{intro:"Automatyczne monitorowanie terminów, zaległości i zdarzeń operacyjnych.",sections:[{name:"Przypomnienia i terminy",detail:"Konfigurowalne progi i harmonogramy dla zatwierdzonych procesów."},{name:"Alerty operacyjne",detail:"Alerty o awariach, przekroczonych terminach i zdarzeniach wymagających reakcji."},{name:"Historia wykonania",detail:"Rejestr uruchomień, wyników, błędów i ponowień."}]}
  };
  return <div className="min-h-screen bg-[#f3f6fb] text-slate-800">
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col bg-[#102747] text-white shadow-xl transition-transform lg:static lg:translate-x-0 ${sidebarOpen?"translate-x-0":"-translate-x-full"}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2672d8] font-black tracking-tight">SA</div>
          <div><div className="text-[15px] font-bold tracking-wide">SERVICEAPP</div><div className="text-[10px] uppercase tracking-[.22em] text-blue-200">Premium Blue</div></div>
          <button className="ml-auto rounded-lg p-2 text-blue-100 lg:hidden" onClick={()=>setSidebarOpen(false)} aria-label="Zamknij menu"><X size={18}/></button>
        </div>
        <div className="px-4 pb-2 pt-5"><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><div className="text-[10px] font-semibold uppercase tracking-[.16em] text-blue-200">Wspólnota</div><div className="mt-1 text-sm font-semibold">{session.tenantName}</div><div className="mt-1 text-xs text-blue-100/70">Dostęp: {session.role}</div></div></div>
        <nav className="flex-1 overflow-y-auto px-3 py-3">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.18em] text-blue-200/70">Zarządzanie</div>
          {navigation.map(item=>{const Icon=item.icon;return <button key={item.id} onClick={()=>{setActive(item.id);setSidebarOpen(false)}} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${active===item.id?"bg-[#2672d8] font-semibold text-white shadow-lg shadow-blue-950/20":"text-blue-50/80 hover:bg-white/10 hover:text-white"}`}><Icon size={17}/><span>{item.label}</span>{item.id==="cases"&&<span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[10px]">4</span>}</button>})}
          <div className="mb-2 mt-6 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-blue-200/70">Moduły i zasoby</div>
          {visibleModules.map(item=>{const Icon=item.icon;return <button key={item.id} onClick={()=>{setActive("module");setActiveModule(item.id);setSidebarOpen(false)}} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[12px] transition ${active==="module"&&activeModule===item.id?"bg-white/15 text-white":"text-blue-50/70 hover:bg-white/10 hover:text-white"}`}><Icon size={16}/><span>{item.label}</span><span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-300"/></button>})}
        </nav>
        <div className="border-t border-white/10 p-3"><button onClick={()=>setActive("settings")} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-blue-50/80 hover:bg-white/10"><Settings size={17}/>Ustawienia portalu</button><div className="px-3 pb-2 pt-1 text-[10px] text-blue-200/50">ServiceApp · Premium Blue</div></div>
      </aside>
      {sidebarOpen&&<button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={()=>setSidebarOpen(false)} aria-label="Zamknij menu"/>}
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3"><button onClick={()=>setSidebarOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Otwórz menu"><Menu size={20}/></button><div><div className="text-[11px] font-medium text-slate-400">ServiceApp / {title}</div><h1 className="text-lg font-bold tracking-tight text-[#142d4d]">{title}</h1></div></div>
          <div className="flex items-center gap-2 md:gap-4"><div className="hidden max-w-[260px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 sm:flex"><Building2 size={15}/><span className="truncate">{session.tenantName}</span></div><button className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100" aria-label="Powiadomienia"><Bell size={18}/><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white"/></button><div className="flex items-center gap-2 border-l border-slate-200 pl-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">SA</div><div className="hidden sm:block"><div className="text-xs font-semibold text-slate-700">{session.username}</div><div className="text-[10px] text-slate-400">{session.role}</div></div><button onClick={onSignOut} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-700">{demoMode?"Zaloguj się":"Wyloguj"}</button></div></div>
        </header>
        <div className="mx-auto max-w-[1500px] space-y-6 p-4 md:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><div className="text-xs font-semibold uppercase tracking-[.15em] text-[#2672d8]">Premium Blue · Console</div><h2 className="mt-1 text-2xl font-bold tracking-tight text-[#142d4d]">{active==="dashboard"?"Dzień dobry. Oto przegląd Twoich wspólnot.":title}</h2><p className="mt-1 text-sm text-slate-500">{active==="dashboard"?"Zarządzaj nieruchomościami, mieszkańcami, usługami i rezerwacjami w jednym miejscu.":"Przegląd modułu i dostępnych funkcji portalu."}</p></div><div className="flex flex-wrap gap-2"><button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:border-blue-300"><Clock3 size={15}/> Ostatnie 30 dni</button>{!demoMode&&session.role==="manager"&&<button onClick={onCreateCommunity} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#1768c4] shadow-sm hover:border-blue-400"><Plus size={15}/> Dodaj wspólnotę</button>}<button className="inline-flex items-center gap-2 rounded-xl bg-[#1768c4] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1258a8]"><Plus size={15}/> Nowa operacja</button></div></div>
          {demoMode?<div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900"><div className="flex items-start gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0"/><div><b>Publiczny podgląd demonstracyjny.</b> Dane są przykładowe. Dostęp do rzeczywistych wspólnot i operacji wymaga zalogowania.</div></div></div>:<div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900"><div className="flex items-start gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0"/><div><b>Połączenie z systemem operacyjnym aktywne.</b> Kalendarze, zasoby i rezerwacje są obsługiwane bezpośrednio w Portalu. Dane wspólnot i uprawnień pozostają synchronizowane z systemem firmowym.</div></div></div>}
          {active==="dashboard"||active==="profitability"?<>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[{label:"Aktywne zasoby",value:apiLoading?"…":String(commonAreas.filter(x=>x.isActive).length),sub:"Dane operacyjne Portalu",icon:Building2},{label:"Rezerwacje",value:apiLoading?"…":String(bookings.length),sub:"Wybrana wspólnota",icon:CalendarDays},{label:"Blokady",value:apiLoading?"…":String(facilityBlocks.length),sub:"Dostępność zasobów",icon:Clock3},{label:"Rola dostępu",value:session.role,sub:"Uprawnienia konta",icon:ShieldCheck}].map((k,i)=>{const Icon=k.icon;return <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{k.label}</span><span className="rounded-xl bg-blue-50 p-2.5 text-[#1768c4]"><Icon size={18}/></span></div><div className="mt-4 text-3xl font-bold tracking-tight text-[#142d4d]">{k.value}</div><div className="mt-1 text-xs text-slate-400">{k.sub}</div></div>})}
            </div>            {active==="profitability"?<section className="rounded-2xl border border-slate-200 bg-white p-6"><h3 className="text-lg font-bold text-[#142d4d]">Rentowność wspólnot</h3><p className="mt-2 text-sm text-slate-500">Ten moduł wymaga bezpiecznego odczytu danych finansowych z systemu firmowego. Portal nie tworzy lokalnych kopii rozliczeń ani nie pokazuje przykładowych kwot.</p><div className="mt-5 rounded-xl border border-dashed border-blue-200 bg-blue-50/60 p-5"><div className="text-sm font-semibold text-[#142d4d]">Oczekiwanie na integrację danych finansowych</div><p className="mt-1 text-xs leading-5 text-slate-600">Po aktywowaniu bezpiecznego odczytu danych finansowych z systemu firmowego pojawią się rzeczywiste przychody, koszty i wyniki wspólnoty.</p></div></section>:<>
              <div className="grid gap-4 xl:grid-cols-3"><section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2"><div className="flex items-center justify-between"><div><h3 className="font-bold text-[#142d4d]">Ostatnie rezerwacje</h3><p className="mt-1 text-xs text-slate-400">Rzeczywiste zdarzenia w Portalu</p></div><button onClick={()=>setActive("calendar")} className="text-xs font-semibold text-[#1768c4]">Otwórz kalendarz <ArrowUpRight size={13} className="inline"/></button></div>{apiLoading?<div className="py-6 text-sm text-slate-500">Pobieranie…</div>:bookings.length===0?<div className="mt-4 rounded-xl border border-dashed border-slate-200 p-5 text-xs text-slate-500">Brak rezerwacji w tej wspólnocie.</div>:bookings.slice().sort((a,b)=>b.startsAt.localeCompare(a.startsAt)).slice(0,4).map(b=><div key={b.id} className="flex items-center gap-3 border-b border-slate-100 py-4 last:border-0"><span className="rounded-xl bg-blue-50 p-2.5 text-[#1768c4]"><CalendarDays size={17}/></span><div className="min-w-0 flex-1"><div className="text-sm font-semibold text-slate-700">{b.facilityKey}</div><div className="mt-1 text-xs text-slate-400">{new Date(b.startsAt).toLocaleString("pl-PL")} · {b.partySize} osób</div></div><div className="text-right text-[11px] font-semibold text-blue-700">{b.status}</div></div>)}</section><section className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold text-[#142d4d]">Szybki dostęp</h3><p className="mt-1 text-xs text-slate-400">Najczęściej używane obszary</p><div className="mt-4 grid grid-cols-2 gap-2">{[{l:"Kalendarz",i:CalendarDays,id:"calendar"},{l:"Zgłoszenia",i:ClipboardList,id:"cases"},{l:"Mieszkańcy",i:Users,id:"residents"},{l:"Dokumenty",i:FileText,id:"files"}].map(x=>{const Icon=x.i;return <button key={x.id} onClick={()=>setActive(x.id)} className="rounded-xl border border-slate-200 p-3 text-left hover:border-blue-300 hover:bg-blue-50"><Icon size={18} className="text-[#1768c4]"/><div className="mt-3 text-xs font-semibold">{x.l}</div></button>})}</div></section></div>
              <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h3 className="font-bold text-[#142d4d]">Moduły rezerwacyjne i zasoby</h3><p className="mt-1 text-xs text-slate-400">Moduły aktywowane w ustawieniach wybranej wspólnoty</p></div><div className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">{enabledCount} / 10 aktywnych</div></div><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{visibleModules.map(m=>{const Icon=m.icon;return <button key={m.id} onClick={()=>{setActive("module");setActiveModule(m.id)}} className="group rounded-xl border border-slate-200 p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"><div className="flex items-center justify-between"><span className="rounded-xl bg-blue-50 p-2.5 text-[#1768c4]"><Icon size={19}/></span><ArrowUpRight size={15} className="text-slate-300 group-hover:text-blue-600"/></div><div className="mt-3 text-sm font-bold text-[#142d4d]">{m.label}</div><div className="mt-1 min-h-8 text-[11px] leading-4 text-slate-400">{m.description}</div></button>})}</div></section>
            </>}
          </>:active==="communities"?<section className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div><h3 className="text-lg font-bold text-[#142d4d]">Wspólnoty przypisane do konta ({session.memberships.length})</h3><p className="mt-1 text-sm text-slate-500">Lista wspólnot i role są pobierane z centralnego systemu firmowego. Wszystkie operacje zarządcy wykonujesz w Portalu.</p></div>
                {session.role==="manager"&&<button onClick={onCreateCommunity} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1768c4] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1258a8]"><Plus size={15}/> Dodaj wspólnotę</button>}
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {session.memberships.map(m=><article key={m.tenantId} className={`rounded-xl border p-4 ${m.tenantId===session.tenantId?"border-blue-200 bg-blue-50/50":"border-slate-200 bg-white"}`}>
                  <div className="flex items-start justify-between gap-3"><span className="rounded-xl bg-blue-50 p-2.5 text-[#1768c4]"><Building2 size={18}/></span>{m.tenantId===session.tenantId&&<span className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-semibold text-blue-800">Aktualnie otwarta</span>}</div>
                  <h4 className="mt-3 text-sm font-bold text-[#142d4d]">{m.tenantName}</h4>
                  <p className="mt-1 text-xs text-slate-500">{m.countryCode} · Rola: {m.role}</p>
                  <button disabled={m.tenantId===session.tenantId} onClick={()=>onSelectCommunity(m.tenantId)} className="mt-4 w-full rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-default disabled:border-slate-200 disabled:text-slate-400">{m.tenantId===session.tenantId?"Otwarta wspólnota":"Otwórz wspólnotę"}</button>
                </article>)}
              </div>
            </div>
          </section>:active==="settings"?<section className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-lg font-bold text-[#142d4d]">Konfiguracja wspólnoty</h3>
              <p className="mt-1 text-sm text-slate-500">Widoczność modułów jest kontrolowana przez konfigurację wspólnoty w centralnym systemie firmowym. Do czasu podłączenia tej konfiguracji ustawienia pozostają zablokowane.</p>
              <div className="mt-5 divide-y divide-slate-100">{modules.map(m=><label key={m.id} className="flex items-center justify-between gap-4 py-4">
                <span className="flex min-w-0 items-center gap-3"><span className="rounded-xl bg-blue-50 p-2.5 text-[#1768c4]">{React.createElement(m.icon,{size:18})}</span><span><span className="block text-sm font-semibold text-[#142d4d]">{m.label}</span><span className="block text-xs text-slate-400">{m.description}</span></span></span>
                <input type="checkbox" className="h-5 w-5 accent-[#1768c4]" checked={false} disabled aria-label={"Aktywuj moduł "+m.label}/>
              </label>)}</div>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-blue-900">Lokalne nadawanie dostępu jest wyłączone. Moduły będą widoczne wyłącznie na podstawie konfiguracji wspólnoty.</div>
          </section>:active==="module"?<section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex flex-col gap-5 md:flex-row md:items-start"><div className="rounded-2xl bg-blue-50 p-4 text-[#1768c4]">{React.createElement(modules.find(m=>m.id===activeModule)?.icon??Waves,{size:30})}</div><div className="flex-1"><div className="text-xs font-semibold uppercase tracking-wider text-blue-600">Moduł rezerwacyjny</div><h3 className="mt-1 text-xl font-bold text-[#142d4d]">{modules.find(m=>m.id===activeModule)?.label}</h3><p className="mt-2 text-sm text-slate-500">{modules.find(m=>m.id===activeModule)?.description}. Moduł będzie korzystał ze wspólnego kalendarza, reguł dostępności, limitów i historii operacji.</p><div className="mt-5 grid gap-3 sm:grid-cols-3">{[{l:"Zasoby",v:"Konfiguracja"},{l:"Rezerwacje",v:"Kalendarz i lista"},{l:"Reguły",v:"Dostępność i limity"}].map(x=><div key={x.l} className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">{x.l}</div><div className="mt-1 text-sm font-semibold text-slate-700">{x.v}</div></div>)}</div></div><div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs text-blue-900 md:max-w-[230px]"><ShieldCheck size={18}/><b className="mt-2 block">Sterowanie przez wspólnotę</b><p className="mt-1 leading-5">Moduł powinien być widoczny mieszkańcom wyłącznie po aktywowaniu go przez administratora wspólnoty.</p></div></div></section>:active==="calendar"?<section className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-[#142d4d]">Kalendarz i rezerwacje</h3><p className="mt-1 text-sm text-slate-500">Rzeczywiste terminy i zasoby obsługiwane bezpośrednio w Portalu.</p></div><button onClick={()=>void refreshPortalData()} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-300">Odśwież dane</button></div>
              {apiError&&<div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{apiError}</div>}
              {apiLoading?<div className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">Pobieranie danych Portalu…</div>:<>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-blue-50 p-4"><div className="text-xs text-blue-700">Aktywne zasoby</div><div className="mt-1 text-2xl font-bold text-[#142d4d]">{commonAreas.filter(x=>x.isActive).length}</div></div>
                  <div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-500">Rezerwacje</div><div className="mt-1 text-2xl font-bold text-[#142d4d]">{bookings.length}</div></div>
                  <div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-500">Blokady terminów</div><div className="mt-1 text-2xl font-bold text-[#142d4d]">{facilityBlocks.length}</div></div>
                </div>
                {(session.role==="manager"||session.role==="board")&&<div className="mt-5 rounded-xl border border-slate-200 p-4">
                  <h4 className="text-sm font-bold text-[#142d4d]">Zarządzanie zasobami wspólnymi</h4>
                  <form onSubmit={createPortalCommonArea} className="mt-3 grid gap-3 md:grid-cols-5">
                    <label className="text-xs text-slate-500 md:col-span-1">Nazwa zasobu<input required maxLength={120} value={commonAreaName} onChange={e=>setCommonAreaName(e.target.value)} placeholder="np. Basen" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"/></label>
                    <label className="text-xs text-slate-500 md:col-span-2">Opis<input maxLength={500} value={commonAreaDescription} onChange={e=>setCommonAreaDescription(e.target.value)} placeholder="Opis i zasady korzystania" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"/></label>
                    <label className="text-xs text-slate-500">Limit osób<input type="number" min="1" max="10000" value={commonAreaCapacity} onChange={e=>setCommonAreaCapacity(e.target.value)} placeholder="Bez limitu" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"/></label>
                    <label className="flex items-center gap-2 self-end pb-2 text-xs text-slate-600"><input type="checkbox" checked={commonAreaRequireApproval} onChange={e=>setCommonAreaRequireApproval(e.target.checked)} className="h-4 w-4 accent-[#1768c4]"/>Wymaga zatwierdzenia</label>
                    <div className="md:col-span-5 flex justify-end"><button disabled={commonAreaBusy} className="rounded-xl bg-[#1768c4] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{commonAreaBusy?"Zapisywanie…":"Dodaj zasób"}</button></div>
                  </form>
                  <div className="mt-4 space-y-2">{commonAreas.length===0?<div className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">Nie dodano jeszcze zasobów.</div>:commonAreas.map(area=><div key={area.id} className="flex flex-col gap-2 rounded-xl border border-slate-100 p-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="text-sm font-semibold text-[#142d4d]">{area.name}</div><div className="mt-1 text-xs text-slate-500">{area.description||"Brak opisu"} · {area.capacity?"Limit: "+area.capacity:"Bez limitu"} · {area.requireApproval?"Wymaga zatwierdzenia":"Automatyczna rezerwacja"}</div></div><button onClick={()=>void togglePortalCommonArea(area)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-300">{area.isActive?"Dezaktywuj":"Aktywuj"}</button></div>)}</div>
                </div>}
                <form onSubmit={createPortalBooking} className="mt-5 rounded-xl border border-slate-200 p-4">
                  <h4 className="text-sm font-bold text-[#142d4d]">Nowa rezerwacja</h4>
                  <div className="mt-3 grid gap-3 md:grid-cols-4">
                    <label className="text-xs text-slate-500 md:col-span-1">Zasób<select required value={bookingFacility} onChange={e=>setBookingFacility(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"><option value="">Wybierz zasób</option>{commonAreas.filter(x=>x.isActive).map(x=><option key={x.id} value={x.name}>{x.name}</option>)}</select></label>
                    <label className="text-xs text-slate-500">Początek<input required type="datetime-local" value={bookingStarts} onChange={e=>setBookingStarts(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"/></label>
                    <label className="text-xs text-slate-500">Koniec<input required type="datetime-local" value={bookingEnds} onChange={e=>setBookingEnds(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"/></label>
                    <label className="text-xs text-slate-500">Liczba osób<input required type="number" min="1" max="10000" value={bookingPartySize} onChange={e=>setBookingPartySize(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"/></label>
                  </div>
                  <div className="mt-3 flex justify-end"><button disabled={bookingBusy||!commonAreas.some(x=>x.isActive)} className="rounded-xl bg-[#1768c4] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{bookingBusy?"Zapisywanie…":"Utwórz rezerwację"}</button></div>
                </form>
                <div className="mt-5"><h4 className="text-sm font-bold text-[#142d4d]">Nadchodzące rezerwacje</h4><div className="mt-3 space-y-2">{bookings.length===0?<div className="rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">Brak rezerwacji w tej wspólnocie.</div>:bookings.slice().sort((a,b)=>a.startsAt.localeCompare(b.startsAt)).map(b=><div key={b.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"><div><div className="text-sm font-semibold text-[#142d4d]">{b.facilityKey}</div><div className="mt-1 text-xs text-slate-500">{new Date(b.startsAt).toLocaleString("pl-PL")} – {new Date(b.endsAt).toLocaleString("pl-PL")} · {b.partySize} osób</div><div className="mt-1 text-xs text-slate-500">Status: {b.status}</div></div><div className="flex flex-wrap gap-2">{session.role==="manager"||session.role==="board"?<><button onClick={()=>void changePortalBookingStatus(b.id,"approved")} className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700">Zatwierdź</button><button onClick={()=>void changePortalBookingStatus(b.id,"rejected")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Odrzuć</button></>:null}{b.status!=="cancelled"&&<button onClick={()=>void changePortalBookingStatus(b.id,"cancelled")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Anuluj</button>}</div></div>)}</div></div>
                <div className="mt-5"><h4 className="text-sm font-bold text-[#142d4d]">Blokady dostępności</h4><div className="mt-3 space-y-2">{facilityBlocks.length===0?<div className="rounded-xl border border-dashed border-slate-200 p-5 text-sm text-slate-500">Brak aktywnych blokad.</div>:facilityBlocks.map(b=><div key={b.id} className="rounded-xl border border-slate-200 p-4"><div className="text-sm font-semibold text-[#142d4d]">{b.facilityKey}</div><div className="mt-1 text-xs text-slate-500">{new Date(b.startsAt).toLocaleString("pl-PL")} – {new Date(b.endsAt).toLocaleString("pl-PL")}</div><div className="mt-1 text-xs text-slate-500">{b.reason}</div></div>)}</div></div>
              </>}
            </div>
          </section>:operationalViews[active]?<section className="space-y-4"><div className="rounded-2xl border border-slate-200 bg-white p-6"><h3 className="text-lg font-bold text-[#142d4d]">{title}</h3><p className="mt-2 text-sm text-slate-500">{operationalViews[active].intro}</p><div className="mt-5 grid gap-3 md:grid-cols-3">{operationalViews[active].sections.map((s,i)=><article key={s.name} className="rounded-xl border border-slate-200 p-4"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1768c4]">{i===0?<CircleHelp size={18}/>:i===1?<ShieldCheck size={18}/>:<ClipboardList size={18}/>}</div><h4 className="mt-3 text-sm font-semibold text-[#142d4d]">{s.name}</h4><p className="mt-2 text-xs leading-5 text-slate-500">{s.detail}</p></article>)}</div><div className="mt-4 rounded-xl border border-dashed border-blue-200 bg-blue-50/60 p-5"><div className="text-sm font-semibold text-[#142d4d]">Oczekiwanie na źródło danych</div><p className="mt-1 text-xs leading-5 text-slate-600">Ten ekran nie wyświetla fikcyjnych rekordów. Po podłączeniu źródeł danych i uprawnień pokaże rzeczywiste dane i operacje z odpowiednimi uprawnieniami.</p></div></div></section>:<section className="rounded-2xl border border-slate-200 bg-white p-6"><h3 className="text-lg font-bold text-[#142d4d]">{title}</h3><p className="mt-2 text-sm text-slate-500">Obszar interfejsu Premium Blue. Podłączenie danych i operacji zostanie wykonane przez właściwą integrację — bez przykładowych zapisów do systemów produkcyjnych.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[{t:"Widok listy",d:"Filtrowanie, wyszukiwanie i sortowanie rekordów."},{t:"Szczegóły",d:"Pełna karta elementu z historią i uprawnieniami."},{t:"Raporty",d:"Zestawienia i eksport po podłączeniu źródła danych."}].map(x=><div key={x.t} className="rounded-xl border border-slate-200 p-4"><CheckCircle2 size={18} className="text-blue-600"/><div className="mt-3 text-sm font-semibold">{x.t}</div><p className="mt-1 text-xs leading-5 text-slate-400">{x.d}</p></div>)}</div></section>}
          <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400 sm:flex-row"><span>© ServiceApp · Premium Blue · Portal Zarządcy</span><span>Operacje Portalu aktywne · Dane wspólnot i uprawnień są synchronizowane z systemem firmowym</span></footer>
        </div>
      </main>
    </div>
  </div>;
}
