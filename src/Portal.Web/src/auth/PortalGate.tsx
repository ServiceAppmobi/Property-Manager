import React, { useEffect, useState } from "react";
import { PortalApiClient, type CaseItem, type AnnouncementItem, type ProposalItem, type BookingItem, type VoteItem, type FacilityBlockItem, type CaseStatus } from "../api/portalApi";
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
  const [cases,setCases]=useState<CaseItem[]>([]);
  const [announcements,setAnnouncements]=useState<AnnouncementItem[]>([]);
  const [proposals,setProposals]=useState<ProposalItem[]>([]);
  const [bookings,setBookings]=useState<BookingItem[]>([]);
  const [votes,setVotes]=useState<VoteItem[]>([]);
  const [blocks,setBlocks]=useState<FacilityBlockItem[]>([]);
  const [caseTitle,setCaseTitle]=useState("");
  const [proposalTitle,setProposalTitle]=useState("");
  const [announcementTitle,setAnnouncementTitle]=useState("");
  const [announcementBody,setAnnouncementBody]=useState("");
  const [publishAnnouncement,setPublishAnnouncement]=useState(true);
  const [bookingFacility,setBookingFacility]=useState("");
  const [bookingStarts,setBookingStarts]=useState("");
  const [bookingEnds,setBookingEnds]=useState("");
  const [bookingPartySize,setBookingPartySize]=useState("1");
  const [blockFacility,setBlockFacility]=useState("");
  const [blockStarts,setBlockStarts]=useState("");
  const [blockEnds,setBlockEnds]=useState("");
  const [blockReason,setBlockReason]=useState("");
  const [voteTitle,setVoteTitle]=useState("");
  const [voteDescription,setVoteDescription]=useState("");
  const [voteOptions,setVoteOptions]=useState("Tak, Nie");
  const [voteEndsAt,setVoteEndsAt]=useState("");
  const configError=cognitoConfigurationError();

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
    const results=await Promise.allSettled([client.listCases(),client.listAnnouncements(),client.listProposals(),client.listBookings(),client.listVotes(),client.listFacilityBlocks()]);
    const setters=[setCases,setAnnouncements,setProposals,setBookings,setVotes,setBlocks] as const;
    const labels=["zgłoszeń","ogłoszeń","propozycji","rezerwacji","głosowań","blokad obiektów"];
    const failures:string[]=[];
    results.forEach((result,index)=>{if(result.status==="fulfilled") setters[index](result.value as never); else failures.push(labels[index]);});
    if(failures.length) setModuleError("Nie udało się pobrać: "+failures.join(", ")+". Sprawdź dostęp API i uprawnienia.");
    setLoadingData(false);
  }
  async function createCase(){
    if(!selected||!identity||!caseTitle.trim()) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.createCase({title:caseTitle.trim()});setCaseTitle("");await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się utworzyć zgłoszenia.");}
  }
  async function updateCaseStatus(caseId:string,status:CaseStatus){
    if(!selected||!identity||(selected.role!=="manager"&&selected.role!=="board")) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.updateCaseStatus(caseId,status);await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zmienić statusu zgłoszenia.");}
  }
  async function createProposal(){
    if(!selected||!identity||!proposalTitle.trim()) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.createProposal({title:proposalTitle.trim()});setProposalTitle("");await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się utworzyć propozycji.");}
  }
  async function createAnnouncement(){
    if(!selected||!identity||!announcementTitle.trim()||!announcementBody.trim()) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.createAnnouncement({title:announcementTitle.trim(),body:announcementBody.trim(),publishImmediately:publishAnnouncement});setAnnouncementTitle("");setAnnouncementBody("");await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się utworzyć ogłoszenia.");}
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
  async function updateBookingStatus(bookingId:string,status:"approved"|"rejected"|"cancelled"){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.updateBookingStatus(bookingId,status);await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się zmienić statusu rezerwacji.");}
  }
  async function createVote(){
    if(!selected||!identity||!voteTitle.trim()) return;
    const options=voteOptions.split(/[,\r\n]+/).map(value=>value.trim()).filter(Boolean);
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{
      await client.createVote({title:voteTitle.trim(),description:voteDescription.trim(),options,endsAt:voteEndsAt?new Date(voteEndsAt).toISOString():null});
      setVoteTitle("");setVoteDescription("");setVoteOptions("Tak, Nie");setVoteEndsAt("");
      await loadModules(selected,identity);
    } catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się utworzyć głosowania.");}
  }
  async function castVote(voteId:string,optionId:string){
    if(!selected||!identity) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.castVote(voteId,optionId);await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się oddać głosu.");}
  }
  async function logout(){await portalSignOut();setIdentity(null);setSelected(null);setPassword("");setCode("");setNewPassword("");setConfirmNewPassword("");setNewPasswordRequired(false);setChallenge(false);setCases([]);setAnnouncements([]);setProposals([]);setBookings([]);setVotes([]);setBlocks([]);}

  return <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
    <section className="w-full max-w-xl bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
      <div className="text-xs font-bold tracking-[.18em] text-blue-700 uppercase">Portal Zarządcy</div>
      <h1 className="text-2xl font-bold text-slate-900 mt-2">Bezpieczny dostęp do wspólnoty</h1>
      <p className="text-sm text-slate-600 mt-2">Logowanie jest oddzielone od aplikacji mobilnej ServiceApp. Uprawnienia i dostęp do wspólnot pobierane są z serwera.</p>
      {configError ? <div role="alert" className="mt-6 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">{configError}</div> :
      identity ? <div className="mt-6">
        <p className="text-sm text-slate-600">Zalogowano jako <b>{identity.username}</b>.</p>
        <h2 className="font-semibold mt-5">Twoje wspólnoty</h2>
        {identity.memberships.length===0 ? <p className="text-sm text-amber-800 bg-amber-50 p-3 rounded-lg mt-2">Konto nie ma jeszcze aktywnego członkostwa. Administrator musi nadać dostęp.</p> :
          <div className="grid gap-2 mt-3">{identity.memberships.map(m=><button key={m.tenantId} onClick={()=>{setSelected(m);loadModules(m,identity).catch(()=>setModuleError("Nie udało się pobrać danych."));}} className={`text-left border rounded-xl p-4 hover:border-blue-500 ${selected?.tenantId===m.tenantId?"border-blue-600 bg-blue-50":"border-slate-200"}`}>
            <span className="font-semibold block">{m.tenantName}</span><span className="text-xs text-slate-500">{m.countryCode} · {m.role}</span>
          </button>)}</div>}
        {selected && <section className="mt-5 border-t pt-5">
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{selected.tenantName}</h2><p className="text-xs text-slate-500 mt-1">Rola serwerowa: {selected.role} · {selected.countryCode}</p></div><button onClick={()=>loadModules(selected,identity)} disabled={loadingData} className="text-sm rounded-lg border px-3 py-2 disabled:opacity-50">{loadingData?"Ładowanie…":"Odśwież dane"}</button></div>
          {moduleError&&<p role="alert" className="mt-3 text-sm text-red-700 bg-red-50 rounded-lg p-3">{moduleError}</p>}
          {loadingData&&<p className="text-sm text-slate-500 mt-3">Pobieram dane wspólnoty z odizolowanego API…</p>}
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            <div className="rounded-xl border p-3"><b className="text-sm">Zgłoszenia ({cases.length})</b>{cases.slice(0,5).map(x=><div key={x.id} className="mt-2 text-xs text-slate-600"><p>{x.reference} · {x.title} · {({open:"Otwarte",in_progress:"W realizacji",resolved:"Rozwiązane",closed:"Zamknięte"} as Record<string,string>)[x.status]??x.status}</p>{(selected.role==="manager"||selected.role==="board")&&x.status!=="closed"&&<div className="flex flex-wrap gap-2 mt-1">{x.status!=="in_progress"&&<button onClick={()=>updateCaseStatus(x.id,"in_progress")} className="text-blue-700 underline">W realizacji</button>}{x.status!=="resolved"&&<button onClick={()=>updateCaseStatus(x.id,"resolved")} className="text-blue-700 underline">Rozwiąż</button>}{x.status==="resolved"&&<button onClick={()=>updateCaseStatus(x.id,"closed")} className="text-slate-700 underline">Zamknij</button>}{x.status!=="open"&&<button onClick={()=>updateCaseStatus(x.id,"open")} className="text-slate-700 underline">Otwórz ponownie</button>}</div>}</div>)}{!cases.length&&<p className="text-xs text-slate-400 mt-2">Brak zgłoszeń.</p>}</div>
            <div className="rounded-xl border p-3"><b className="text-sm">Ogłoszenia ({announcements.length})</b>{announcements.slice(0,5).map(x=><p key={x.id} className="text-xs mt-2 text-slate-600">{x.title}</p>)}{!announcements.length&&<p className="text-xs text-slate-400 mt-2">Brak opublikowanych ogłoszeń.</p>}</div>
            <div className="rounded-xl border p-3"><b className="text-sm">Propozycje ({proposals.length})</b>{proposals.slice(0,5).map(x=><p key={x.id} className="text-xs mt-2 text-slate-600">{x.title} · {x.status}</p>)}{!proposals.length&&<p className="text-xs text-slate-400 mt-2">Brak propozycji.</p>}</div>
            <div className="rounded-xl border p-3"><b className="text-sm">Rezerwacje ({bookings.length})</b>{bookings.slice(0,5).map(x=><div key={x.id} className="mt-2 text-xs text-slate-600"><p>{x.facilityKey} · {new Date(x.startsAt).toLocaleString()} · {x.status}</p>{(selected.role==="manager"||selected.role==="board"||selected.role==="security")&&x.status==="pending"&&<div className="flex gap-2 mt-1"><button onClick={()=>updateBookingStatus(x.id,"approved")} className="text-blue-700 underline">Zatwierdź</button><button onClick={()=>updateBookingStatus(x.id,"rejected")} className="text-red-700 underline">Odrzuć</button></div>}{x.residentSub===identity.sub&&["pending","approved"].includes(x.status)&&<button onClick={()=>updateBookingStatus(x.id,"cancelled")} className="text-red-700 underline mt-1">Anuluj</button>}</div>)}{!bookings.length&&<p className="text-xs text-slate-400 mt-2">Brak rezerwacji.</p>}</div>
            <div className="rounded-xl border p-3"><b className="text-sm">Głosowania ({votes.length})</b>{votes.slice(0,5).map(x=><div key={x.id} className="mt-2"><p className="text-xs text-slate-700">{x.title} · {x.status}</p>{x.options.map(option=><div key={option.id} className="mt-1 flex items-center justify-between gap-2 text-xs"><span className={option.isMyOption?"font-semibold text-blue-700":""}>{option.label}{option.isMyOption?" · Twój wybór":""}</span><span className="text-slate-500 tabular-nums">{option.voteCount} głosów</span></div>)}{x.status==="open"&&!x.hasVoted&&(!x.endsAt||new Date(x.endsAt).getTime()>Date.now())&&<div className="flex flex-wrap gap-2 mt-2">{x.options.map(option=><button key={option.id} onClick={()=>castVote(x.id,option.id)} className="text-xs rounded-lg border px-2 py-1 hover:border-blue-500">{option.label}</button>)}</div>}{x.hasVoted&&<p className="text-xs text-blue-700 mt-1">Oddano już głos w tym głosowaniu.</p>}{x.endsAt&&new Date(x.endsAt).getTime()<=Date.now()&&<p className="text-xs text-slate-500 mt-1">Głosowanie zakończone.</p>}</div>)}{!votes.length&&<p className="text-xs text-slate-400 mt-2">Brak głosowań.</p>}</div>
            <div className="rounded-xl border p-3"><b className="text-sm">Blokady obiektów ({blocks.length})</b>{blocks.slice(0,5).map(x=><p key={x.id} className="text-xs mt-2 text-slate-600">{x.facilityKey} · {x.reason}</p>)}{!blocks.length&&<p className="text-xs text-slate-400 mt-2">Brak blokad.</p>}</div>
          </div>
          {(selected.role==="manager"||selected.role==="board"||selected.role==="resident") && <div className="grid sm:grid-cols-2 gap-3 mt-4">
            <form onSubmit={e=>{e.preventDefault();createCase();}} className="border rounded-xl p-3"><label className="text-sm font-semibold">Nowe zgłoszenie<input value={caseTitle} onChange={e=>setCaseTitle(e.target.value)} maxLength={180} required className="input mt-2" placeholder="Krótki opis problemu"/></label><button disabled={!caseTitle.trim()} className="mt-2 rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50">Wyślij zgłoszenie</button></form>
            <form onSubmit={e=>{e.preventDefault();createProposal();}} className="border rounded-xl p-3"><label className="text-sm font-semibold">Nowa propozycja<input value={proposalTitle} onChange={e=>setProposalTitle(e.target.value)} maxLength={180} required className="input mt-2" placeholder="Tytuł propozycji"/></label><button disabled={!proposalTitle.trim()} className="mt-2 rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50">Wyślij propozycję</button></form>
          </div>}
          {(selected.role==="manager"||selected.role==="board")&&<form onSubmit={e=>{e.preventDefault();createVote();}} className="mt-4 border rounded-xl p-3 grid gap-2">
            <b className="text-sm">Utwórz głosowanie</b>
            <input value={voteTitle} onChange={e=>setVoteTitle(e.target.value)} maxLength={180} required className="input" placeholder="Pytanie / tytuł głosowania"/>
            <textarea value={voteDescription} onChange={e=>setVoteDescription(e.target.value)} maxLength={5000} className="input min-h-16" placeholder="Opis (opcjonalnie)"/>
            <label className="text-xs">Opcje — każda w osobnym wierszu<textarea value={voteOptions} onChange={e=>setVoteOptions(e.target.value)} required className="input min-h-20 mt-1" placeholder={"Tak\\nNie"}/></label>
            <label className="text-xs">Termin zakończenia (opcjonalnie)<input type="datetime-local" value={voteEndsAt} onChange={e=>setVoteEndsAt(e.target.value)} className="input mt-1"/></label>
            <button disabled={!voteTitle.trim()||voteOptions.split(/[,\r\n]+/).filter(x=>x.trim()).length<2||loadingData} className="justify-self-start rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50">Opublikuj głosowanie</button>
          </form>}
          {(selected.role==="manager"||selected.role==="board")&&<form onSubmit={e=>{e.preventDefault();createAnnouncement();}} className="mt-4 border rounded-xl p-3 grid gap-2">
            <b className="text-sm">Nowe ogłoszenie</b>
            <input value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)} maxLength={180} required className="input" placeholder="Tytuł ogłoszenia"/>
            <textarea value={announcementBody} onChange={e=>setAnnouncementBody(e.target.value)} maxLength={12000} required className="input min-h-24" placeholder="Treść ogłoszenia"/>
            <label className="text-xs flex items-center gap-2"><input type="checkbox" checked={publishAnnouncement} onChange={e=>setPublishAnnouncement(e.target.checked)}/> Opublikuj od razu (odznacz, aby zapisać szkic)</label>
            <button disabled={!announcementTitle.trim()||!announcementBody.trim()||loadingData} className="justify-self-start rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50">Zapisz ogłoszenie</button>
          </form>}
          {(selected.role==="manager"||selected.role==="board"||selected.role==="resident")&&<form onSubmit={e=>{e.preventDefault();createBooking();}} className="mt-4 border rounded-xl p-3 grid sm:grid-cols-2 gap-2">
            <b className="text-sm sm:col-span-2">Rezerwacja obiektu</b>
            <input value={bookingFacility} onChange={e=>setBookingFacility(e.target.value)} maxLength={80} required className="input" placeholder="Obiekt, np. sala"/>
            <input type="number" min="1" max="100" value={bookingPartySize} onChange={e=>setBookingPartySize(e.target.value)} required className="input" aria-label="Liczba osób"/>
            <label className="text-xs">Od<input type="datetime-local" value={bookingStarts} onChange={e=>setBookingStarts(e.target.value)} required className="input mt-1"/></label>
            <label className="text-xs">Do<input type="datetime-local" value={bookingEnds} onChange={e=>setBookingEnds(e.target.value)} required className="input mt-1"/></label>
            <button disabled={!bookingFacility.trim()||!bookingStarts||!bookingEnds||loadingData} className="justify-self-start rounded-lg bg-blue-700 text-white text-sm px-3 py-2 disabled:opacity-50 sm:col-span-2">Wyślij rezerwację</button>
          </form>}
          {(selected.role==="manager"||selected.role==="security")&&<form onSubmit={e=>{e.preventDefault();createFacilityBlock();}} className="mt-4 border rounded-xl p-3 grid sm:grid-cols-2 gap-2">
            <b className="text-sm sm:col-span-2">Blokada obiektu / zamknięcie</b>
            <input value={blockFacility} onChange={e=>setBlockFacility(e.target.value)} maxLength={80} required className="input" placeholder="Obiekt"/>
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
  </main>;
}
