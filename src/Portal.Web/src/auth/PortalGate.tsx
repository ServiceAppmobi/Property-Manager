import React, { useEffect, useState } from "react";
import { PortalApiClient, type AnnouncementItem, type BookingItem, type BookingStatusHistoryItem, type CaseItem, type CommonAreaItem, type PortalPricingCatalog, type PortalPricingMarginAudit, type FacilityBlockItem, type ProposalItem, type VoteItem } from "../api/portalApi";
import { cognitoConfigurationError, loadPortalIdentity, portalConfirmSignIn, portalSignIn, portalSignOut, type PortalIdentity, type PortalMembership } from "./cognito";

export default function PortalGate() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [code,setCode]=useState("");
  const [challenge,setChallenge]=useState(false);
  const [newPasswordRequired,setNewPasswordRequired]=useState(false);
  const [newPassword,setNewPassword]=useState("");
  const [confirmNewPassword,setConfirmNewPassword]=useState("");
  const [identity,setIdentity]=useState<PortalIdentity|null>(null);
  const [selected,setSelected]=useState<PortalMembership|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [moduleError,setModuleError]=useState<string|null>(null);
  const [loadingData,setLoadingData]=useState(false);
  const [calendarOffset,setCalendarOffset]=useState(0);
  const [commonAreas,setCommonAreas]=useState<CommonAreaItem[]>([]);
  const [bookings,setBookings]=useState<BookingItem[]>([]);
  const [bookingHistory,setBookingHistory]=useState<Record<string,BookingStatusHistoryItem[]>>({});
  const [historyOpen,setHistoryOpen]=useState<Record<string,boolean>>({});
  const [blocks,setBlocks]=useState<FacilityBlockItem[]>([]);
  const [cases,setCases]=useState<CaseItem[]>([]),[announcements,setAnnouncements]=useState<AnnouncementItem[]>([]),[proposals,setProposals]=useState<ProposalItem[]>([]),[votes,setVotes]=useState<VoteItem[]>([]);
  const [caseTitle,setCaseTitle]=useState(""),[announcementTitle,setAnnouncementTitle]=useState(""),[announcementBody,setAnnouncementBody]=useState(""),[proposalTitle,setProposalTitle]=useState(""),[proposalDescription,setProposalDescription]=useState(""),[voteTitle,setVoteTitle]=useState(""),[voteDescription,setVoteDescription]=useState(""),[voteOptions,setVoteOptions]=useState(["",""]),[voteEndsAt,setVoteEndsAt]=useState("");
  const [bookingFacility,setBookingFacility]=useState("");
  const [bookingStarts,setBookingStarts]=useState("");
  const [bookingEnds,setBookingEnds]=useState("");
  const [bookingPartySize,setBookingPartySize]=useState("1");
  const [blockFacility,setBlockFacility]=useState("");
  const [blockStarts,setBlockStarts]=useState("");
  const [blockEnds,setBlockEnds]=useState("");
  const [blockReason,setBlockReason]=useState("");
  const [commonAreaId,setCommonAreaId]=useState<string|null>(null);
  const [commonAreaName,setCommonAreaName]=useState("");
  const [commonAreaDescription,setCommonAreaDescription]=useState("");
  const [commonAreaCapacity,setCommonAreaCapacity]=useState("");
  const [commonAreaRequireApproval,setCommonAreaRequireApproval]=useState(true);
  const [communityTimeZone,setCommunityTimeZone]=useState("");
  const [timeZoneLoading,setTimeZoneLoading]=useState(false);
  const [pricingCatalog,setPricingCatalog]=useState<PortalPricingCatalog|null>(null);
  const [pricingLoading,setPricingLoading]=useState(false);
  const [pricingError,setPricingError]=useState<string|null>(null);
  const [pricingAudit,setPricingAudit]=useState<PortalPricingMarginAudit|null>(null);
  const configError=cognitoConfigurationError();
  const calendarDays=Array.from({length:7},(_,index)=>{
    const date=new Date();date.setHours(0,0,0,0);date.setDate(date.getDate()+calendarOffset*7+index);
    const dayBookings=bookings.filter(item=>{
      const starts=new Date(item.startsAt);
      return starts.getFullYear()===date.getFullYear()&&starts.getMonth()===date.getMonth()&&starts.getDate()===date.getDate();
    }).sort((a,b)=>new Date(a.startsAt).getTime()-new Date(b.startsAt).getTime());
    return {date,bookings:dayBookings};
  });

  const pricingBundleAudits = (() => {
    if (!pricingAudit) return [] as Array<{packageSize:number;currencyCode:string;currentPrice:number;minimumPriceAtOneSegmentPerMessage:number;status:string}>;
    try {
      return JSON.parse(pricingAudit.bundleEstimatesJson) as Array<{packageSize:number;currencyCode:string;currentPrice:number;minimumPriceAtOneSegmentPerMessage:number;status:string}>;
    } catch {
      return [];
    }
  })();

  async function refreshMemberships(){
    const next=await loadPortalIdentity();
    setIdentity(next);
    setSelected(null);
  }
  useEffect(()=>{ if(!configError) refreshMemberships().catch(()=>{}); },[]);

  async function submitSignIn(e:React.FormEvent){
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const result=await portalSignIn(email,password);
      if(result.isSignedIn) await refreshMemberships();
      else if(result.nextStep.signInStep==="CONFIRM_SIGN_IN_WITH_SMS_CODE" || result.nextStep.signInStep==="CONFIRM_SIGN_IN_WITH_EMAIL_CODE" || result.nextStep.signInStep==="CONFIRM_SIGN_IN_WITH_TOTP_CODE") setChallenge(true);
      else if(result.nextStep.signInStep==="CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") setNewPasswordRequired(true);
      else setError("Konto wymaga dodatkowego kroku weryfikacji, którego ten ekran jeszcze nie obsługuje.");
    } catch(err){setError(err instanceof Error?err.message:"Nie udało się zalogować.");}
    finally{setBusy(false);}
  }
  async function submitCode(e:React.FormEvent){
    e.preventDefault(); setBusy(true); setError(null);
    try {const result=await portalConfirmSignIn(code); if(result.isSignedIn) await refreshMemberships(); else setError("Wymagany jest kolejny etap weryfikacji.");}
    catch(err){setError(err instanceof Error?err.message:"Nieprawidłowy kod.");}
    finally{setBusy(false);}
  }
  async function submitNewPassword(e:React.FormEvent){
    e.preventDefault();
    if(newPassword!==confirmNewPassword){setError("Nowe hasła nie są identyczne.");return;}
    if(newPassword.length<12){setError("Nowe hasło musi mieć co najmniej 12 znaków.");return;}
    setBusy(true);setError(null);
    try {
      const result=await portalConfirmSignIn(newPassword);
      if(result.isSignedIn){setNewPasswordRequired(false);setNewPassword("");setConfirmNewPassword("");await refreshMemberships();}
      else setError("Hasło zostało przyjęte, ale konto wymaga jeszcze dodatkowego kroku weryfikacji.");
    } catch(err){setError(err instanceof Error?err.message:"Nie udało się ustawić nowego hasła.");}
    finally{setBusy(false);}
  }
  async function loadModules(membership:PortalMembership, currentIdentity:PortalIdentity){
    setLoadingData(true); setModuleError(null);
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:currentIdentity.accessToken,tenantId:membership.tenantId}));
    const results=await Promise.allSettled([client.listCommonAreas(),client.listBookings(),client.listFacilityBlocks(),client.listCases(),client.listAnnouncements(),client.listProposals(),client.listVotes()]);
    if(results[0].status==="fulfilled") setCommonAreas(results[0].value);
    else setCommonAreas([]);
    if(results[1].status==="fulfilled") setBookings(results[1].value);
    else setBookings([]);
    if(results[2].status==="fulfilled") setBlocks(results[2].value); else setBlocks([]);
    if(results[3].status==="fulfilled") setCases(results[3].value); else setCases([]);
    if(results[4].status==="fulfilled") setAnnouncements(results[4].value); else setAnnouncements([]);
    if(results[5].status==="fulfilled") setProposals(results[5].value); else setProposals([]);
    if(results[6].status==="fulfilled") setVotes(results[6].value); else setVotes([]);
    const failures:string[]=[];
    if(results[0].status==="rejected") failures.push("części wspólnych");
    if(results[1].status==="rejected") failures.push("rezerwacji");
    if(results[2].status==="rejected") failures.push("blokad obiektów");
    if(results[3].status==="rejected") failures.push("zgłoszeń");
    if(results[4].status==="rejected") failures.push("ogłoszeń");
    if(results[5].status==="rejected") failures.push("propozycji");
    if(results[6].status==="rejected") failures.push("głosowań");
    if(failures.length) setModuleError("Nie udało się pobrać danych Portalu: "+failures.join(", ")+". Sprawdź dostęp API i uprawnienia.");
    setLoadingData(false);
  }
  async function loadTenantTimeZone(membership:PortalMembership,currentIdentity:PortalIdentity){
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:currentIdentity.accessToken,tenantId:membership.tenantId}));
    setTimeZoneLoading(true);
    try{
      const settings=await client.getTenantSettings();
      setCommunityTimeZone(settings.timeZone??"");
    }catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się pobrać strefy czasowej wspólnoty.");}
    finally{setTimeZoneLoading(false);}
  }
  async function saveTenantTimeZone(){
    if(!selected||!identity||!communityTimeZone.trim())return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    setTimeZoneLoading(true);
    try{
      await client.updateTenantTimeZone(communityTimeZone.trim());
      setModuleError(null);
    }catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zapisać strefy czasowej.");}
    finally{setTimeZoneLoading(false);}
  }

  async function saveCommonArea(){
    if(!selected||!identity||!commonAreaName.trim()) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    const capacity=commonAreaCapacity.trim()?Number(commonAreaCapacity):null;
    if(capacity!==null&&(!Number.isInteger(capacity)||capacity<1||capacity>10000)){
      setModuleError("Pojemność musi być liczbą całkowitą od 1 do 10 000.");return;
    }
    try{
      const payload={name:commonAreaName.trim(),description:commonAreaDescription.trim(),capacity,requireApproval:commonAreaRequireApproval};
      if(commonAreaId){
        const current=commonAreas.find(x=>x.id===commonAreaId);
        await client.updateCommonArea(commonAreaId,{...payload,isActive:current?.isActive??true});
      }else await client.createCommonArea(payload);
      setCommonAreaId(null);setCommonAreaName("");setCommonAreaDescription("");setCommonAreaCapacity("");setCommonAreaRequireApproval(true);
      await loadModules(selected,identity);
    }catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zapisać części wspólnej.");}
  }
  async function deactivateCommonArea(id:string){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.deactivateCommonArea(id);await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zarchiwizować części wspólnej.");}
  }
  async function toggleCommonArea(area:CommonAreaItem){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{
      await client.updateCommonArea(area.id,{name:area.name,description:area.description,capacity:area.capacity,requireApproval:area.requireApproval,isActive:!area.isActive});
      await loadModules(selected,identity);
    }catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zmienić statusu części wspólnej.");}
  }
  async function createBooking(){
    if(!selected||!identity||!bookingFacility.trim()||!bookingStarts||!bookingEnds) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.createBooking({facilityKey:bookingFacility.trim(),startsAt:new Date(bookingStarts).toISOString(),endsAt:new Date(bookingEnds).toISOString(),partySize:Number(bookingPartySize)});setBookingFacility("");setBookingStarts("");setBookingEnds("");setBookingPartySize("1");await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zarezerwować obiektu.");}
  }
  async function createFacilityBlock(){
    if(!selected||!identity||!blockFacility.trim()||!blockStarts||!blockEnds||!blockReason.trim()) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.createFacilityBlock({facilityKey:blockFacility.trim(),startsAt:new Date(blockStarts).toISOString(),endsAt:new Date(blockEnds).toISOString(),reason:blockReason.trim()});setBlockFacility("");setBlockStarts("");setBlockEnds("");setBlockReason("");await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zablokować obiektu.");}
  }
  async function deleteFacilityBlock(id:string){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.deleteFacilityBlock(id);await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się usunąć blokady.");}
  }
  async function loadBookingHistory(bookingId:string){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{
      const history=await client.listBookingHistory(bookingId);
      setBookingHistory(current=>({...current,[bookingId]:history}));
      setHistoryOpen(current=>({...current,[bookingId]:true}));
    }catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się pobrać historii rezerwacji.");}
  }
  async function updateBookingStatus(bookingId:string,status:"approved"|"rejected"|"cancelled"){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.updateBookingStatus(bookingId,status);await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zmienić statusu rezerwacji.");}
  }

  async function createCase(){if(!selected||!identity||!caseTitle.trim())return;const c=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));try{await c.createCase({title:caseTitle.trim()});setCaseTitle("");await loadModules(selected,identity);}catch(e){setModuleError(e instanceof Error?e.message:"Błąd zgłoszenia.");}}
  async function changeCaseStatus(id:string,status:"open"|"in_progress"|"resolved"|"closed"){if(!selected||!identity)return;const c=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));try{await c.updateCaseStatus(id,status);await loadModules(selected,identity);}catch(e){setModuleError(e instanceof Error?e.message:"Błąd statusu zgłoszenia.");}}
  async function createAnnouncement(){if(!selected||!identity||!announcementTitle.trim()||!announcementBody.trim())return;const c=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));try{await c.createAnnouncement({title:announcementTitle.trim(),body:announcementBody.trim(),publishImmediately:true});setAnnouncementTitle("");setAnnouncementBody("");await loadModules(selected,identity);}catch(e){setModuleError(e instanceof Error?e.message:"Błąd ogłoszenia.");}}
  async function createProposal(){if(!selected||!identity||!proposalTitle.trim())return;const c=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));try{await c.createProposal({title:proposalTitle.trim(),description:proposalDescription.trim()});setProposalTitle("");setProposalDescription("");await loadModules(selected,identity);}catch(e){setModuleError(e instanceof Error?e.message:"Błąd propozycji.");}}
  async function createVote(){if(!selected||!identity||!voteTitle.trim())return;const options=voteOptions.map(x=>x.trim()).filter(Boolean);if(options.length<2){setModuleError("Wymagane są co najmniej dwie opcje.");return;}const c=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));try{await c.createVote({title:voteTitle.trim(),description:voteDescription.trim(),options,endsAt:voteEndsAt?new Date(voteEndsAt).toISOString():null});setVoteTitle("");setVoteDescription("");setVoteOptions(["",""]);setVoteEndsAt("");await loadModules(selected,identity);}catch(e){setModuleError(e instanceof Error?e.message:"Błąd głosowania.");}}
  async function castVote(voteId:string,optionId:string){if(!selected||!identity)return;const c=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));try{await c.castVote(voteId,optionId);await loadModules(selected,identity);}catch(e){setModuleError(e instanceof Error?e.message:"Nie udało się oddać głosu.");}}

  async function loadPricingCatalog(membership:PortalMembership,currentIdentity:PortalIdentity){
    setPricingLoading(true);setPricingError(null);setPricingCatalog(null);setPricingAudit(null);
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:currentIdentity.accessToken,tenantId:membership.tenantId}));
    try {
      setPricingCatalog(await client.getPricingCatalog());
    } catch (err) {
      setPricingError(err instanceof Error ? err.message : "Nie udało się pobrać cennika dla kraju wspólnoty.");
    }
    // The manager cost audit remains useful even while the Stripe account key is being corrected.
    try {
      setPricingAudit(await client.getPricingMarginAudit());
    } catch {
      setPricingAudit(null);
    } finally {
      setPricingLoading(false);
    }
  }

  async function logout(){await portalSignOut();setIdentity(null);setSelected(null);setPassword("");setCode("");setNewPassword("");setConfirmNewPassword("");setNewPasswordRequired(false);setChallenge(false);setCommonAreas([]);setBookings([]);setBlocks([]);setPricingCatalog(null);setPricingError(null);setPricingAudit(null);}

  return <main className={`min-h-screen bg-[#F2F4F7] ${identity&&selected?"":"flex items-center justify-center p-4"}`}>
    {identity&&selected&&<div className="flex min-h-screen w-full">
      <aside className="hidden lg:block w-[272px] shrink-0 bg-white border-r border-slate-200 p-4 sticky top-0 h-screen overflow-y-auto">
        <div className="flex items-center justify-between px-1"><div className="flex items-center gap-2"><span className="w-8 h-8 rounded-lg bg-[#2A9DF4] text-white grid place-items-center font-black">S</span><b className="text-lg tracking-tight text-[#0F2340]">ServiceApp</b></div><span className="text-slate-300">×</span></div>
        <div className="flex items-center gap-3 mt-5 p-2"><div className="w-11 h-11 rounded-full bg-[#0F2340] text-white grid place-items-center font-bold">{identity.username.slice(0,2).toUpperCase()}</div><div className="min-w-0"><b className="text-sm block [overflow-wrap:anywhere] text-slate-800">{identity.username}</b><span className="text-xs text-slate-500">Portal Zarządcy</span></div></div>
        <div className="flex gap-1 justify-between px-1 mt-2"><span className="p-2 text-slate-400 text-xs">Konto zabezpieczone Cognito</span><button onClick={logout} aria-label="Wyloguj" className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 text-xs font-semibold">Wyloguj</button></div>
        <div className="mt-5 border rounded-xl p-3 bg-white"><b className="text-sm text-[#0F2340] block">{selected.tenantName}</b><span className="block text-xs text-slate-500 mt-1">{selected.countryCode} · {selected.role}</span></div>
        <nav className="mt-5">
          <p className="text-[11px] font-bold tracking-widest text-slate-400 px-2 mb-2">DASHBOARD</p>
          <a href="#workspace" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold bg-[#EAF6FF] text-[#146AB6]"><span className="w-5 text-center">▦</span>Przegląd</a>
          <p className="text-[11px] font-bold tracking-widest text-slate-400 px-2 mt-5 mb-2">WEB APPS</p>
          {[["billing","Cennik i rozliczenia","▤"],["cases","Zgłoszenia","▣"],["announcements","Ogłoszenia","◉"],["proposals","Propozycje mieszkańców","✦"],["votes","Głosowania","✓"]].map(([id,label,icon])=><a key={id} href={`#${id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-[#EAF6FF] hover:text-[#146AB6]"><span className="w-5 text-center text-slate-400">{icon}</span>{label}</a>)}
          <p className="text-[11px] font-bold tracking-widest text-slate-400 px-2 mt-5 mb-2">ZARZĄDZANIE CENTRALNE</p>
          {[["calendar","Rezerwacje i kalendarz","▦"],["facilities","Części wspólne","⌂"]].map(([id,label,icon])=><a key={id} href={`#${id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-[#EAF6FF] hover:text-[#146AB6]"><span className="w-5 text-center text-slate-400">{icon}</span>{label}</a>)}
        </nav>
        <div className="border-t border-slate-100 mt-6 pt-3 text-[11px] text-slate-400">ServiceApp · Portal Zarządcy</div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 bg-[#F2F4F7]/95 backdrop-blur border-b border-slate-200"><div className="px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap gap-3 items-center"><div><p className="text-xs text-slate-500">Aktywna wspólnota</p><p className="font-bold text-[#0F2340]">{selected.tenantName}</p></div><div className="ml-auto flex items-center gap-2"><span className="rounded-full bg-[#0F2340] text-white px-4 py-2 text-xs font-bold">{selected.role}</span><span className="rounded-full border bg-white px-3 py-2 text-xs text-slate-600">{selected.countryCode}</span><button onClick={()=>loadModules(selected,identity)} disabled={loadingData} className="rounded-lg border bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">{loadingData?"Ładowanie…":"Odśwież"}</button></div></div></header>
        <div className="px-4 sm:px-6 lg:px-8 py-5 max-w-[1440px] mx-auto">
    <section className={`w-full ${identity&&selected?"max-w-none":"max-w-xl"} bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8`}>
      <div className="text-xs font-bold tracking-[.18em] text-blue-700 uppercase">Portal Zarządcy</div>
      <h1 className="text-2xl font-bold text-slate-900 mt-2">Bezpieczny dostęp do wspólnoty</h1>
      <p className="text-sm text-slate-600 mt-2">Logowanie jest oddzielone od aplikacji mobilnej ServiceApp. Uprawnienia i dostęp do wspólnot pobierane są z serwera.</p>
      {configError ? <div role="alert" className="mt-6 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">{configError}</div> :
      identity ? <div className="mt-6">
        <p className="text-sm text-slate-600">Zalogowano jako <b>{identity.username}</b>.</p>
        <h2 className="font-semibold mt-5">Twoje wspólnoty</h2>
        {identity.memberships.length===0 ? <section className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
          <h2 className="font-semibold text-slate-900">Witamy w Portalu Zarządcy</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">Twoje konto jest aktywne. Brak przypisanej wspólnoty jest normalny dla nowego użytkownika i nie ogranicza dostępu do panelu startowego.</p>
          <div className="mt-4 rounded-xl border border-blue-100 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">Zacznij od utworzenia wspólnoty</h3>
            <p className="mt-1 text-sm text-slate-600">Po utworzeniu wspólnoty i powiązaniu Twojego konta z nią w Dynamics CRM pojawi się ona automatycznie na tej stronie.</p>
            <p className="mt-3 text-xs text-slate-500">Rejestracja musi zapisywać dane w Dynamics CRM. Aktualne API nie udostępnia jeszcze bezpiecznego endpointu tworzenia wspólnot, więc nie pokazujemy formularza, który nie mógłby zapisać danych.</p>
          </div>
        </section> :
          <div className="grid gap-2 mt-3">{identity.memberships.map(m=><button key={m.tenantId} onClick={()=>{setSelected(m);loadModules(m,identity).catch(()=>setModuleError("Nie udało się pobrać danych."));loadTenantTimeZone(m,identity);loadPricingCatalog(m,identity);}} className={`text-left border rounded-xl p-4 hover:border-blue-500 ${selected?.tenantId===m.tenantId?"border-blue-600 bg-blue-50":"border-slate-200"}`}>
            <span className="font-semibold block">{m.tenantName}</span><span className="text-xs text-slate-500">{m.countryCode} · {m.role}</span>
          </button>)}</div>}
        {selected && <section id="workspace" className="mt-5 border-t pt-5">
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{selected.tenantName}</h2><p className="text-xs text-slate-500 mt-1">Rola serwerowa: {selected.role} · {selected.countryCode}</p></div><button onClick={()=>loadModules(selected,identity)} disabled={loadingData} className="text-sm rounded-lg border px-3 py-2 disabled:opacity-50">{loadingData?"Ładowanie…":"Odśwież dane"}</button></div>
          <section className="mt-4 rounded-xl border p-3">
            <b className="text-sm">Strefa czasowa wspólnoty</b>
            <p className="text-xs text-slate-600 mt-1">Ustaw identyfikator IANA właściwy dla lokalizacji tej wspólnoty (np. America/Sao_Paulo, America/Mexico_City lub Europe/Madrid). Nie jest on wyliczany z kraju.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input aria-label="Strefa czasowa IANA" value={communityTimeZone} onChange={e=>setCommunityTimeZone(e.target.value)} placeholder="America/Sao_Paulo" className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm" disabled={selected.role!=="manager"||timeZoneLoading}/>
              {selected.role==="manager"&&<button type="button" onClick={saveTenantTimeZone} disabled={timeZoneLoading||!communityTimeZone.trim()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white disabled:opacity-50">{timeZoneLoading?"Zapisywanie…":"Zapisz strefę"}</button>}
            </div>
            {selected.role!=="manager"&&<p className="text-xs text-slate-500 mt-1">Zmiana dostępna wyłącznie dla zarządcy.</p>}
            {timeZoneLoading&&<p className="text-xs text-slate-500 mt-1">Ładowanie ustawień…</p>}
          </section>
          <section id="billing" className="mt-4 rounded-xl border border-blue-200 bg-white p-3">
             <div className="flex flex-wrap items-start justify-between gap-2">
               <div>
                 <b className="text-sm text-slate-900">Cennik wspólnoty</b>
                 <p className="mt-1 text-xs text-slate-500">Ceny z centralnego katalogu Stripe. Kraj rozliczeniowy jest pobierany z danych wspólnoty w Dynamics CRM, a nie z lokalizacji IP członka.</p>
               </div>
               {pricingCatalog&&<span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{pricingCatalog.countryName} · {pricingCatalog.currency}</span>}
             </div>
             {pricingLoading&&<p className="mt-3 text-xs text-slate-500">Pobieranie lokalnego cennika…</p>}
             {pricingError&&<p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{pricingError}</p>}
             {pricingCatalog&&!pricingCatalog.pricingAvailable&&<p className="mt-3 text-xs text-slate-500">Nie ma jeszcze opublikowanych cen dla tego kraju.</p>}
             {pricingCatalog&&pricingCatalog.subscriptionPricingAvailable&&<div className="mt-3">
               <p className="text-xs font-semibold text-slate-700">Abonamenty</p>
               <div className="mt-2 grid gap-2 sm:grid-cols-3">
                 {pricingCatalog.plans.map(plan=><div key={plan.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                   <p className="text-sm font-semibold capitalize text-slate-900">{plan.id}</p>
                   <p className="mt-2 text-sm font-semibold tabular-nums text-slate-900">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingCatalog.currency}).format(plan.pricePerUnitBrl)} <span className="text-xs font-normal text-slate-500">/ lokal / miesiąc</span></p>
                   {plan.minimumMonthlyBrl>0&&<p className="mt-1 text-xs text-slate-600">Minimum: {new Intl.NumberFormat(undefined,{style:"currency",currency:pricingCatalog.currency}).format(plan.minimumMonthlyBrl)} / miesiąc</p>}
                 </div>)}
               </div>
             </div>}
             {pricingCatalog&&(pricingCatalog.smsPricingPublishable||pricingCatalog.whatsappPricingPublishable)&&<div className="mt-4">
               <p className="text-xs font-semibold text-slate-700">Opłaty za przekroczenie pakietu</p>
               <div className="mt-2 grid gap-2 sm:grid-cols-2">
                 {pricingCatalog.channelRates.sms&&pricingCatalog.smsPricingPublishable&&<div className="rounded-lg border border-slate-200 p-3 text-sm"><span className="font-medium">SMS</span><p className="mt-1 font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingCatalog.currency,maximumFractionDigits:4}).format(pricingCatalog.channelRates.sms.overageRateBrl)} / wiadomość</p></div>}
                 {pricingCatalog.channelRates.whatsapp&&pricingCatalog.whatsappPricingPublishable&&<div className="rounded-lg border border-slate-200 p-3 text-sm"><span className="font-medium">WhatsApp</span><p className="mt-1 font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingCatalog.currency,maximumFractionDigits:4}).format(pricingCatalog.channelRates.whatsapp.overageRateBrl)} / wiadomość</p></div>}
               </div>
             </div>}
             {pricingCatalog&&!pricingCatalog.smsPricingPublishable&&<p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Ceny SMS są ukryte do czasu potwierdzenia marży, opłat operatorów i liczby segmentów. Szczegóły widzi zarządca w audycie kosztów.</p>}
             {pricingCatalog&&!pricingCatalog.whatsappPricingPublishable&&<p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Ceny WhatsApp pozostają ukryte do czasu weryfikacji opłat Meta według kategorii wiadomości.</p>}
             {pricingCatalog&&pricingCatalog.channelBundles.filter(bundle=>bundle.channel==="sms"?pricingCatalog.smsPricingPublishable:pricingCatalog.whatsappPricingPublishable).length>0&&<div className="mt-4">
               <p className="text-xs font-semibold text-slate-700">Pakiety wiadomości</p>
               <div className="mt-2 divide-y divide-slate-100">
                 {pricingCatalog.channelBundles.filter(bundle=>bundle.channel==="sms"?pricingCatalog.smsPricingPublishable:pricingCatalog.whatsappPricingPublishable).map(bundle=><div key={bundle.priceId} className="flex items-start justify-between gap-3 py-2 text-sm">
                   <div><p className="font-medium capitalize text-slate-800">{bundle.channel} · {bundle.packageSize} / miesiąc</p><p className="text-xs text-slate-500">{bundle.productName}</p></div>
                   <p className="shrink-0 font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:bundle.currencyCode}).format(bundle.priceAmount)}</p>
                 </div>)}
               </div>
             </div>}
           </section>
           {pricingAudit&&<section className="mt-4 rounded-xl border border-blue-200 bg-blue-50/50 p-3">
             <div className="flex flex-wrap items-start justify-between gap-2">
               <b className="text-sm text-slate-900">Kontrola marży SMS · widok zarządcy</b>
               <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pricingAudit.status.startsWith("under_")?"bg-red-100 text-red-800":"bg-amber-100 text-amber-900"}`}>{pricingAudit.status}</span>
             </div>
             <div className="mt-3 grid gap-2 sm:grid-cols-2">
               <div className="rounded-lg border border-slate-200 bg-white p-3">
                 <p className="text-xs text-slate-500">Maksymalny koszt Twilio / segment</p>
                 <p className="mt-1 text-sm font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingAudit.providerCurrency,maximumFractionDigits:4}).format(pricingAudit.maximumOutboundCostPerSegment)}</p>
               </div>
               <div className="rounded-lg border border-slate-200 bg-white p-3">
                 <p className="text-xs text-slate-500">Minimalna cena przy marży 50% / segment</p>
                 <p className="mt-1 text-sm font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingAudit.providerCurrency,maximumFractionDigits:4}).format(pricingAudit.minimumRetailPerSegment)}</p>
               </div>
               {pricingAudit.minimumRetailPerSegmentLocal!==null&&pricingAudit.localCurrencyCode&&<div className="rounded-lg border border-slate-200 bg-white p-3">
                 <p className="text-xs text-slate-500">Minimalna cena lokalna / segment</p>
                 <p className="mt-1 text-sm font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingAudit.localCurrencyCode,maximumFractionDigits:4}).format(pricingAudit.minimumRetailPerSegmentLocal)}</p>
               </div>}
               {pricingAudit.currentOveragePriceLocal!==null&&pricingAudit.localCurrencyCode&&<div className="rounded-lg border border-slate-200 bg-white p-3">
                 <p className="text-xs text-slate-500">Aktualna cena Stripe / wiadomość</p>
                 <p className="mt-1 text-sm font-semibold tabular-nums">{new Intl.NumberFormat(undefined,{style:"currency",currency:pricingAudit.localCurrencyCode,maximumFractionDigits:4}).format(pricingAudit.currentOveragePriceLocal)}</p>
                 {pricingAudit.estimatedGrossMargin!==null&&<p className="mt-1 text-xs text-slate-500">Szacowana marża przy 1 segmencie: {(pricingAudit.estimatedGrossMargin*100).toFixed(1)}%</p>}
               </div>}
             </div>
             {pricingAudit.fxRateDate&&<p className="mt-2 text-xs text-slate-500">Kurs FX: {pricingAudit.fxRate} · data: {pricingAudit.fxRateDate}</p>}
             {pricingBundleAudits.length>0&&<div className="mt-3">
               <p className="text-xs font-semibold text-slate-700">Kontrola pakietów przy 100% wykorzystaniu (1 segment / wiadomość)</p>
               <div className="mt-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white px-3">
                 {pricingBundleAudits.map(bundle=><div key={bundle.packageSize} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                   <span className="font-medium">{bundle.packageSize} SMS / miesiąc</span>
                   <span>Aktualnie: {new Intl.NumberFormat(undefined,{style:"currency",currency:bundle.currencyCode}).format(bundle.currentPrice)}</span>
                   <span>Minimum: {new Intl.NumberFormat(undefined,{style:"currency",currency:bundle.currencyCode}).format(bundle.minimumPriceAtOneSegmentPerMessage)}</span>
                   <span className={bundle.status.startsWith("under_")?"font-semibold text-red-700":"font-semibold text-amber-700"}>{bundle.status}</span>
                 </div>)}
               </div>
             </div>}
             <p className="mt-3 text-xs leading-5 text-slate-600">{pricingAudit.validationNote}</p>
             <p className="mt-2 text-xs font-semibold text-amber-800">{pricingAudit.isPublishable?"Cennik może być publikowany.":"Automatyczna publikacja zablokowana do czasu weryfikacji kosztów operatorów i liczby segmentów."}</p>
           </section>}
           {moduleError&&<p role="alert" className="mt-3 text-sm text-red-700 bg-red-50 rounded-lg p-3">{moduleError}</p>}
          {loadingData&&<p className="text-sm text-slate-500 mt-3">Pobieram dane wspólnoty z odizolowanego API…</p>}
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3">
            <b className="text-sm text-blue-900">Dane zarządzane w Dynamics CRM</b>
            <p className="text-xs text-blue-800 mt-1">Zgłoszenia, ogłoszenia, propozycje, głosowania, mieszkańcy i dokumenty pozostają zarządzane w CRM. Integracja odczytowa CRM nie jest jeszcze podłączona w tej wersji Portalu.</p>
          </div>
          <section className="mt-4 rounded-xl border p-3">

          <section id="cases" className="mt-4 rounded-xl border p-3"><b className="text-sm">Zgłoszenia ({cases.length})</b>
            {cases.map(x=><div key={x.id} className="mt-2 border-b pb-2 text-xs"><b>{x.reference} · {x.title}</b><span className="ml-2 text-slate-500">{x.status}</span>{(selected.role==="manager"||selected.role==="board")&&<div className="mt-1 flex gap-3">{x.status==="open"&&<button type="button" onClick={()=>changeCaseStatus(x.id,"in_progress")} className="text-blue-700 underline">W realizacji</button>}{["open","in_progress"].includes(x.status)&&<button type="button" onClick={()=>changeCaseStatus(x.id,"resolved")} className="text-blue-700 underline">Rozwiąż</button>}{x.status==="resolved"&&<button type="button" onClick={()=>changeCaseStatus(x.id,"closed")} className="text-blue-700 underline">Zamknij</button>}</div>}</div>)}
            {(selected.role==="manager"||selected.role==="board"||selected.role==="resident")&&<form onSubmit={e=>{e.preventDefault();createCase();}} className="mt-2 flex gap-2"><input value={caseTitle} onChange={e=>setCaseTitle(e.target.value)} maxLength={180} required className="input min-w-0 flex-1" placeholder="Temat zgłoszenia"/><button className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white">Dodaj</button></form>}
          </section>
          <section id="announcements" className="mt-4 rounded-xl border p-3"><b className="text-sm">Ogłoszenia ({announcements.length})</b>
            {announcements.map(x=><article key={x.id} className="mt-2 border-b pb-2"><b className="text-sm">{x.title}</b><p className="text-xs text-slate-600 whitespace-pre-wrap">{x.body}</p><p className="text-[11px] text-slate-400">{new Date(x.publishedAt).toLocaleString()}</p></article>)}
            {(selected.role==="manager"||selected.role==="board")&&<form onSubmit={e=>{e.preventDefault();createAnnouncement();}} className="mt-2 grid gap-2"><input value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)} maxLength={180} required className="input" placeholder="Tytuł"/><textarea value={announcementBody} onChange={e=>setAnnouncementBody(e.target.value)} maxLength={12000} required className="input" placeholder="Treść"/><button className="justify-self-start rounded-lg bg-blue-700 px-3 py-2 text-sm text-white">Opublikuj</button></form>}
          </section>
          <section id="proposals" className="mt-4 rounded-xl border p-3"><b className="text-sm">Propozycje mieszkańców ({proposals.length})</b>
            {proposals.map(x=><article key={x.id} className="mt-2 border-b pb-2"><b className="text-sm">{x.title}</b><span className="ml-2 text-xs text-slate-500">{x.status}</span><p className="text-xs text-slate-600">{x.description}</p></article>)}
            {(selected.role==="manager"||selected.role==="board"||selected.role==="resident")&&<form onSubmit={e=>{e.preventDefault();createProposal();}} className="mt-2 grid gap-2"><input value={proposalTitle} onChange={e=>setProposalTitle(e.target.value)} maxLength={180} required className="input" placeholder="Tytuł propozycji"/><textarea value={proposalDescription} onChange={e=>setProposalDescription(e.target.value)} maxLength={5000} className="input" placeholder="Opis"/><button className="justify-self-start rounded-lg bg-blue-700 px-3 py-2 text-sm text-white">Dodaj propozycję</button></form>}
          </section>
          <section id="votes" className="mt-4 rounded-xl border p-3"><b className="text-sm">Głosowania ({votes.length})</b>
            {votes.map(v=><article key={v.id} className="mt-2 border-b pb-2"><b className="text-sm">{v.title}</b><span className="ml-2 text-xs text-slate-500">{v.status}</span><p className="text-xs text-slate-600">{v.description}</p>{v.options.map(o=><div key={o.id} className="mt-1 flex justify-between rounded bg-slate-50 p-2 text-xs"><span>{o.label} · {o.voteCount}</span>{v.status==="open"&&!v.hasVoted?<button type="button" onClick={()=>castVote(v.id,o.id)} className="text-blue-700 underline">Głosuj</button>:o.isMyOption?<span>Twój wybór</span>:null}</div>)}</article>)}
            {(selected.role==="manager"||selected.role==="board")&&<form onSubmit={e=>{e.preventDefault();createVote();}} className="mt-2 grid gap-2"><input value={voteTitle} onChange={e=>setVoteTitle(e.target.value)} maxLength={180} required className="input" placeholder="Temat głosowania"/><textarea value={voteDescription} onChange={e=>setVoteDescription(e.target.value)} maxLength={5000} className="input" placeholder="Opis"/>{voteOptions.map((o,i)=><input key={i} value={o} onChange={e=>setVoteOptions(a=>a.map((v,j)=>i===j?e.target.value:v))} maxLength={180} required className="input" placeholder={"Opcja "+(i+1)}/>)}{voteOptions.length<8&&<button type="button" onClick={()=>setVoteOptions(a=>[...a,""])} className="text-left text-xs text-blue-700 underline">Dodaj opcję</button>}{voteOptions.length>2&&<button type="button" onClick={()=>setVoteOptions(a=>a.slice(0,-1))} className="text-left text-xs underline">Usuń opcję</button>}<label className="text-xs">Termin końcowy (opcjonalnie)<input type="datetime-local" value={voteEndsAt} onChange={e=>setVoteEndsAt(e.target.value)} className="input mt-1"/></label><button className="justify-self-start rounded-lg bg-blue-700 px-3 py-2 text-sm text-white">Utwórz głosowanie</button></form>}
          </section>
            <div className="flex items-center justify-between gap-2"><b className="text-sm">Części wspólne i obiekty ({commonAreas.length})</b><span className="text-xs text-slate-500">Zarządzanie w Portalu</span></div>
            <div className="mt-2 grid sm:grid-cols-2 gap-2">
              {commonAreas.map(area=><article key={area.id} className="rounded-lg border p-2 text-xs">
                <div className="flex items-start justify-between gap-2"><b>{area.name}</b><span className={area.isActive?"text-blue-700":"text-slate-500"}>{area.isActive?"Aktywna":"Nieaktywna"}</span></div>
                {area.description&&<p className="mt-1 text-slate-600">{area.description}</p>}
                {area.capacity!==null&&<p className="mt-1 text-slate-500">Pojemność: {area.capacity} osób</p>}
                {(selected.role==="manager"||selected.role==="board")&&<div className="mt-2 flex flex-wrap gap-3">
                  <button type="button" onClick={()=>{setCommonAreaId(area.id);setCommonAreaName(area.name);setCommonAreaDescription(area.description);setCommonAreaCapacity(area.capacity===null?"":String(area.capacity));setCommonAreaRequireApproval(area.requireApproval);}} className="text-blue-700 underline">Edytuj</button>
                  {area.isActive?<button type="button" onClick={()=>deactivateCommonArea(area.id)} className="text-red-700 underline">Archiwizuj</button>:<button type="button" onClick={()=>toggleCommonArea(area)} className="text-blue-700 underline">Aktywuj</button>}
                  
                </div>}
              </article>)}
              {!commonAreas.length&&<p className="text-xs text-slate-400">Nie dodano jeszcze części wspólnych.</p>}
            </div>
            {(selected.role==="manager"||selected.role==="board")&&<form onSubmit={e=>{e.preventDefault();saveCommonArea();}} className="mt-3 border-t pt-3 grid sm:grid-cols-2 gap-2">
              <b className="text-sm sm:col-span-2">{commonAreaId?"Edytuj część wspólną":"Dodaj część wspólną"}</b>
              <input value={commonAreaName} onChange={e=>setCommonAreaName(e.target.value)} maxLength={120} required className="input" placeholder="Nazwa, np. basen, siłownia, sala"/>
              <input value={commonAreaCapacity} onChange={e=>setCommonAreaCapacity(e.target.value)} type="number" min="1" max="10000" className="input" placeholder="Pojemność (opcjonalnie)"/>
              <textarea value={commonAreaDescription} onChange={e=>setCommonAreaDescription(e.target.value)} maxLength={2000} className="input min-h-16 sm:col-span-2" placeholder="Opis i zasady korzystania"/>
              <label className="flex items-center gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={commonAreaRequireApproval} onChange={e=>setCommonAreaRequireApproval(e.target.checked)}/> Wymagaj zatwierdzenia rezerwacji przez zarządcę / zarząd</label>
              <div className="flex gap-2 sm:col-span-2">
                <button disabled={!commonAreaName.trim()||loadingData} className="rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50">{commonAreaId?"Zapisz zmiany":"Dodaj obiekt"}</button>
                {commonAreaId&&<button type="button" onClick={()=>{setCommonAreaId(null);setCommonAreaName("");setCommonAreaDescription("");setCommonAreaCapacity("");setCommonAreaRequireApproval(true);}} className="rounded-lg border text-sm px-3 py-2">Anuluj</button>}
              </div>
            </form>}
          </section>
          <section id="calendar" className="mt-4 rounded-xl border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">Kalendarz rezerwacji — widok tygodniowy</b><div className="flex items-center gap-2"><button type="button" onClick={()=>setCalendarOffset(value=>value-1)} className="rounded border px-2 py-1 text-xs">Poprzedni</button><button type="button" onClick={()=>setCalendarOffset(0)} className="rounded border px-2 py-1 text-xs">Dzisiaj</button><button type="button" onClick={()=>setCalendarOffset(value=>value+1)} className="rounded border px-2 py-1 text-xs">Następny</button></div></div>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {calendarDays.map(day=><div key={day.date.toISOString().slice(0,10)} className="min-h-24 rounded-lg border p-2">
                <b className="text-xs">{day.date.toLocaleDateString(undefined,{weekday:"short",day:"2-digit",month:"2-digit"})}</b>
                {day.bookings.length?day.bookings.map(item=><div key={item.id} className="mt-2 rounded bg-blue-50 p-1.5 text-[11px] text-blue-900">
                  <div>{new Date(item.startsAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})} · {item.facilityKey}</div>
                  <div className="mt-0.5 text-blue-700">{item.status}</div>
                </div>):<p className="mt-2 text-[11px] text-slate-400">Brak rezerwacji</p>}
              </div>)}
            </div>
          </section>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            <div className="rounded-xl border p-3">
              <b className="text-sm">Rezerwacje ({bookings.length})</b>
              {bookings.slice(0,10).map(x=><div key={x.id} className="mt-2 text-xs text-slate-600">
                <p>{x.facilityKey} · {new Date(x.startsAt).toLocaleString()} · {x.status}</p>
                <button type="button" onClick={()=>historyOpen[x.id]?setHistoryOpen(current=>({...current,[x.id]:false})):loadBookingHistory(x.id)} className="text-blue-700 underline mt-1">Historia zmian</button>
                {historyOpen[x.id]&&<ol className="mt-1 border-l pl-2 text-[11px] text-slate-500">{(bookingHistory[x.id]??[]).map((event,index)=><li key={index}>{event.previousStatus??"Utworzono"} → {event.newStatus} · {new Date(event.changedAt).toLocaleString()} · {event.changedBySub}</li>)}</ol>}
                {(selected.role==="manager"||selected.role==="board"||selected.role==="security")&&x.status==="pending"&&<div className="flex gap-2 mt-1"><button onClick={()=>updateBookingStatus(x.id,"approved")} className="text-blue-700 underline">Zatwierdź</button><button onClick={()=>updateBookingStatus(x.id,"rejected")} className="text-red-700 underline">Odrzuć</button></div>}
                {((selected.role==="manager"||selected.role==="board")||x.residentSub===identity.sub)&&["pending","approved"].includes(x.status)&&<button onClick={()=>updateBookingStatus(x.id,"cancelled")} className="text-red-700 underline mt-1">Anuluj</button>}
              </div>)}
              {!bookings.length&&<p className="text-xs text-slate-400 mt-2">Brak rezerwacji.</p>}
            </div>
            <div className="rounded-xl border p-3">
              <b className="text-sm">Blokady i dostępność obiektów ({blocks.length})</b>
              {blocks.slice(0,10).map(x=><div key={x.id} className="mt-2 flex items-start justify-between gap-2 text-xs text-slate-600"><span>{x.facilityKey} · {x.reason} · {new Date(x.startsAt).toLocaleString()}</span>{(selected.role==="manager"||selected.role==="board"||selected.role==="security")&&<button type="button" onClick={()=>deleteFacilityBlock(x.id)} className="text-red-700 underline">Usuń blokadę</button>}</div>)}
              {!blocks.length&&<p className="text-xs text-slate-400 mt-2">Brak blokad.</p>}
            </div>
          </div>
          {(selected.role==="manager"||selected.role==="board"||selected.role==="resident")&&<div className="mt-4 rounded-xl border p-3">
            <b className="text-sm">Rezerwacja części wspólnej</b>
            <form onSubmit={e=>{e.preventDefault();createBooking();}} className="mt-2 grid sm:grid-cols-2 gap-2">
              <select value={bookingFacility} onChange={e=>setBookingFacility(e.target.value)} required className="input"><option value="">Wybierz część wspólną</option>{commonAreas.filter(x=>x.isActive).map(x=><option key={x.id} value={x.name}>{x.name}</option>)}</select>
              <input type="number" min="1" max="100" value={bookingPartySize} onChange={e=>setBookingPartySize(e.target.value)} required className="input" aria-label="Liczba osób"/>
              <label className="text-xs">Od<input type="datetime-local" value={bookingStarts} onChange={e=>setBookingStarts(e.target.value)} required className="input mt-1"/></label>
              <label className="text-xs">Do<input type="datetime-local" value={bookingEnds} onChange={e=>setBookingEnds(e.target.value)} required className="input mt-1"/></label>
              <button disabled={!bookingFacility.trim()||!bookingStarts||!bookingEnds||loadingData} className="justify-self-start rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50 sm:col-span-2">Utwórz rezerwację</button>
            </form>
          </div>}
          {(selected.role==="manager"||selected.role==="board"||selected.role==="security")&&<form onSubmit={e=>{e.preventDefault();createFacilityBlock();}} className="mt-4 border rounded-xl p-3 grid sm:grid-cols-2 gap-2">
            <b className="text-sm sm:col-span-2">Zarządzanie dostępnością — blokada / zamknięcie</b>
            <select value={blockFacility} onChange={e=>setBlockFacility(e.target.value)} required className="input"><option value="">Wybierz część wspólną</option>{commonAreas.filter(x=>x.isActive).map(x=><option key={x.id} value={x.name}>{x.name}</option>)}</select>
            <input value={blockReason} onChange={e=>setBlockReason(e.target.value)} maxLength={500} required className="input" placeholder="Powód blokady"/>
            <label className="text-xs">Od<input type="datetime-local" value={blockStarts} onChange={e=>setBlockStarts(e.target.value)} required className="input mt-1"/></label>
            <label className="text-xs">Do<input type="datetime-local" value={blockEnds} onChange={e=>setBlockEnds(e.target.value)} required className="input mt-1"/></label>
            <button disabled={!blockFacility.trim()||!blockReason.trim()||!blockStarts||!blockEnds||loadingData} className="justify-self-start rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50 sm:col-span-2">Zapisz blokadę</button>
          </form>}
        </section>}
        <button onClick={logout} className="mt-5 text-sm text-slate-600 underline">Wyloguj</button>
      </div> : challenge ? <form onSubmit={submitCode} className="mt-6 grid gap-3">
        <label className="text-sm font-medium">Kod weryfikacyjny<input autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} className="input mt-1" required /></label>
        <button disabled={busy} className="rounded-xl bg-blue-700 text-white p-3 font-semibold disabled:opacity-50">{busy?"Weryfikuję…":"Potwierdź kod"}</button>
      </form> : newPasswordRequired ? <form onSubmit={submitNewPassword} className="mt-6 grid gap-3">
        <p className="text-sm text-slate-600">Administrator wymaga ustawienia nowego hasła przed pierwszym logowaniem.</p>
        <label className="text-sm font-medium">Nowe hasło<input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={12} className="input mt-1" required /></label>
        <label className="text-sm font-medium">Powtórz nowe hasło<input type="password" autoComplete="new-password" value={confirmNewPassword} onChange={e=>setConfirmNewPassword(e.target.value)} minLength={12} className="input mt-1" required /></label>
        <button disabled={busy} className="rounded-xl bg-blue-700 text-white p-3 font-semibold disabled:opacity-50">{busy?"Zapisuję…":"Ustaw nowe hasło"}</button>
      </form> : <form onSubmit={submitSignIn} className="mt-6 grid gap-3">
        <label className="text-sm font-medium">Adres e-mail<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="input mt-1" required /></label>
        <label className="text-sm font-medium">Hasło<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="input mt-1" required /></label>
        <button disabled={busy} className="rounded-xl bg-blue-700 text-white p-3 font-semibold disabled:opacity-50">{busy?"Loguję…":"Zaloguj się"}</button>
      </form>}
      {error && <p role="alert" className="mt-4 text-sm text-red-700 bg-red-50 rounded-lg p-3">{error}</p>}
      <p className="mt-6 text-xs text-slate-400">Sesja i token dostępu są przechowywane przez SDK Cognito. Nie zapisujemy ich w localStorage.</p>
    </section>
        </div>
      </div>
    </div>}
  </main>;
}
