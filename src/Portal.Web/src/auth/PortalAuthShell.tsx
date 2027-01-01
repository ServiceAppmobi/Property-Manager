import React, { useEffect, useState } from "react";
import { cognitoConfigurationError, loadPortalIdentity, portalConfirmSignIn, portalSignIn, portalSignOut, type PortalIdentity, type PortalMembership } from "./cognito";
import PortalPreview, { type PortalPreviewSession } from "../PortalPreview";

export default function PortalAuthShell() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [code,setCode]=useState("");
  const [newPassword,setNewPassword]=useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [challenge,setChallenge]=useState(false);
  const [passwordChallenge,setPasswordChallenge]=useState(false);
  const [identity,setIdentity]=useState<PortalIdentity|null>(null);
  const [selected,setSelected]=useState<PortalMembership|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const configError=cognitoConfigurationError();

  async function refreshIdentity() {
    const next=await loadPortalIdentity();
    setIdentity(next);
    setSelected(next.memberships.length===1?next.memberships[0]:null);
  }

  useEffect(()=>{
    if(configError)return;
    void refreshIdentity().catch(()=>{});
  },[]);

  async function submitSignIn(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError(null);
    try {
      const result=await portalSignIn(email,password);
      if(result.isSignedIn) await refreshIdentity();
      else if(["CONFIRM_SIGN_IN_WITH_SMS_CODE","CONFIRM_SIGN_IN_WITH_EMAIL_CODE","CONFIRM_SIGN_IN_WITH_TOTP_CODE"].includes(result.nextStep.signInStep)) setChallenge(true);
      else if(result.nextStep.signInStep==="CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") setPasswordChallenge(true);
      else setError("Konto wymaga dodatkowego kroku weryfikacji, którego ten ekran nie obsługuje.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się zalogować.");}
    finally {setBusy(false);}
  }

  async function submitCode(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError(null);
    try {
      const result=await portalConfirmSignIn(code);
      if(result.isSignedIn){setChallenge(false);await refreshIdentity();}
      else setError("Wymagany jest kolejny etap weryfikacji.");
    } catch(err) {setError(err instanceof Error?err.message:"Nieprawidłowy kod.");}
    finally {setBusy(false);}
  }

  async function submitNewPassword(e:React.FormEvent) {
    e.preventDefault();
    if(newPassword!==confirmPassword){setError("Nowe hasła nie są identyczne.");return;}
    if(newPassword.length<12){setError("Nowe hasło musi mieć co najmniej 12 znaków.");return;}
    setBusy(true);setError(null);
    try {
      const result=await portalConfirmSignIn(newPassword);
      if(result.isSignedIn){setPasswordChallenge(false);await refreshIdentity();}
      else setError("Konto wymaga jeszcze dodatkowego kroku weryfikacji.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się ustawić nowego hasła.");}
    finally {setBusy(false);}
  }

  async function signOut() {
    await portalSignOut();
    setIdentity(null);setSelected(null);setPassword("");setCode("");setChallenge(false);setPasswordChallenge(false);setError(null);
  }

  const session:PortalPreviewSession|null=identity&&selected?{
    accessToken:identity.accessToken,
    tenantId:selected.tenantId,
    tenantName:selected.tenantName,
    role:selected.role,
    username:identity.username
  }:null;

  if(session)return <PortalPreview session={session} onSignOut={()=>void signOut()}/>;

  return <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] px-4 py-10 text-slate-800">
    <main className="w-full max-w-[460px] rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 md:p-9">
      <div className="mb-7 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1768c4] text-lg font-black tracking-tight text-white">SA</div>
        <div><div className="text-sm font-bold tracking-wide text-[#142d4d]">SERVICEAPP</div><div className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#2672d8]">Premium Blue</div></div>
      </div>
      {configError?<div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{configError}</div>:identity&&identity.memberships.length===0?
        <div>
          <h1 className="text-xl font-bold text-[#142d4d]">Witamy w Portalu Zarządcy</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Twoje konto jest aktywne. Brak przypisanej wspólnoty jest normalny dla nowego użytkownika i nie ogranicza dostępu do panelu startowego. Możesz wrócić do tego panelu po zakończeniu rejestracji wspólnoty.</p>
          <section className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
            <h2 className="text-base font-semibold text-[#142d4d]">Zacznij od utworzenia wspólnoty</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Po utworzeniu wspólnoty i powiązaniu Twojego konta z nią w Dynamics CRM pojawi się ona tutaj automatycznie. Nie musisz czekać na zaproszenie ani ręczne przypisanie przez innego administratora.</p>
            <p className="mt-3 text-xs leading-5 text-slate-500">Rejestracja wspólnoty musi zapisywać dane w Dynamics CRM, który pozostaje źródłem prawdy. W aktualnym API nie ma jeszcze bezpiecznego endpointu rejestracji, dlatego nie pokazujemy pozornego formularza, który nie mógłby zapisać danych.</p>
          </section>
          <button onClick={()=>void signOut()} className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Wyloguj</button>
        </div>:
        identity?<div><h1 className="text-xl font-bold text-[#142d4d]">Wybierz wspólnotę</h1><p className="mt-2 text-sm text-slate-500">Wybierz kontekst, w którym chcesz pracować.</p><div className="mt-5 space-y-2">{identity.memberships.map(m=><button key={m.tenantId} onClick={()=>setSelected(m)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-blue-400 hover:bg-blue-50"><span><span className="block text-sm font-semibold text-[#142d4d]">{m.tenantName}</span><span className="text-xs text-slate-500">{m.countryCode} · {m.role}</span></span><span className="text-xs font-semibold text-blue-700">Otwórz</span></button>)}</div><button onClick={()=>void signOut()} className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Wyloguj</button></div>:
        passwordChallenge?<><h1 className="text-xl font-bold text-[#142d4d]">Ustaw nowe hasło</h1><p className="mt-2 text-sm text-slate-500">Ustaw hasło dla zaproszonego konta.</p><form onSubmit={submitNewPassword} className="mt-5 space-y-3"><input type="password" autoComplete="new-password" required minLength={12} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Nowe hasło" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"/><input type="password" autoComplete="new-password" required minLength={12} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Powtórz nowe hasło" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Zapisywanie…":"Zapisz hasło"}</button></form></>:
        challenge?<><h1 className="text-xl font-bold text-[#142d4d]">Potwierdź logowanie</h1><p className="mt-2 text-sm text-slate-500">Wpisz kod weryfikacyjny wysłany do Twojego konta.</p><form onSubmit={submitCode} className="mt-5 space-y-3"><input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={e=>setCode(e.target.value)} placeholder="Kod weryfikacyjny" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Weryfikacja…":"Potwierdź"}</button></form></>:
        <><h1 className="text-xl font-bold text-[#142d4d]">Zaloguj się do Portalu</h1><p className="mt-2 text-sm text-slate-500">Użyj konta przypisanego przez administratora Portalu.</p><form onSubmit={submitSignIn} className="mt-5 space-y-3"><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Adres email" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"/><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Hasło" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50">{busy?"Logowanie…":"Zaloguj się"}</button></form></>}
      {error&&<div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</div>}
      <div className="mt-7 border-t border-slate-100 pt-4 text-[10px] text-slate-400">ServiceApp · Premium Blue · Bezpieczny dostęp do wspólnot</div>
    </main>
  </div>;
}
