import React, { useEffect, useState } from "react";
import { PortalApiClient, type CaseItem, type AnnouncementItem, type ProposalItem, type BookingItem, type VoteItem, type FacilityBlockItem } from "../api/portalApi";
import { cognitoConfigurationError, loadPortalIdentity, portalConfirmSignIn, portalSignIn, portalSignOut, type PortalIdentity, type PortalMembership } from "./cognito";

export default function PortalGate() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [code,setCode]=useState("");
  const [challenge,setChallenge]=useState(false);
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
  async function createProposal(){
    if(!selected||!identity||!proposalTitle.trim()) return;
    const client=new PortalApiClient(import.meta.env.VITE_PORTAL_API_BASE_URL!,()=>({accessToken:identity.accessToken,tenantId:selected.tenantId}));
    try{await client.createProposal({title:proposalTitle.trim()});setProposalTitle("");await loadModules(selected,identity);}
    catch(err){setModuleError(err instanceof Error?err.message:"Nie udało się utworzyć propozycji.");}
  }
  async function logout(){await portalSignOut();setIdentity(null);setSelected(null);setPassword("");setCode("");setChallenge(false);setCases([]);setAnnouncements([]);setProposals([]);setBookings([]);setVotes([]);setBlocks([]);}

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
          <div className="grid gap-2 mt-3">{identity.memberships.map(m=><button key={m.tenantId} onClick={()=>setSelected(m)} className={`text-left border rounded-xl p-4 hover:border-blue-500 ${selected?.tenantId===m.tenantId?"border-blue-600 bg-blue-50":"border-slate-200"}`}>
            <span className="font-semibold block">{m.tenantName}</span><span className="text-xs text-slate-500">{m.countryCode} · {m.role}</span>
          </button>)}</div>}
        {selected && <div className="mt-4 rounded-xl bg-blue-50 p-4 text-sm"><b>Wybrano: {selected.tenantName}</b><p className="mt-1 text-slate-600">Rola nadana przez serwer: {selected.role}. Moduły zostaną udostępnione po zakończeniu migracji ekranów do API.</p></div>}
        <button onClick={logout} className="mt-5 text-sm text-slate-600 underline">Wyloguj</button>
      </div> : challenge ? <form onSubmit={submitCode} className="mt-6 grid gap-3">
        <label className="text-sm font-medium">Kod weryfikacyjny<input autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} className="input mt-1" required /></label>
        <button disabled={busy} className="rounded-xl bg-blue-700 text-white p-3 font-semibold disabled:opacity-50">{busy?"Weryfikuję…":"Potwierdź kod"}</button>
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
