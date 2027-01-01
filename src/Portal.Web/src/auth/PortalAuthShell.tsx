import React, { useEffect, useState } from "react";
import {
  cognitoConfigurationError,
  createPortalCommunity,
  listPortalOnboardingCountries,
  loadPortalIdentity,
  portalConfirmSignIn,
  portalSignIn,
  portalSignUp,
  portalConfirmSignUp,
  portalResendSignUpCode,
  portalStartPasswordReset,
  portalCompletePasswordReset,
  portalSignOut,
  type PortalIdentity,
  type PortalMembership,
  type PortalOnboardingCountry,
  type CreatePortalCommunityRequest,
} from "./cognito";
import PortalPreview, { type PortalPreviewSession } from "../PortalPreview";

type CommunityForm = CreatePortalCommunityRequest;

const emptyCommunityForm: CommunityForm = {
  countryId: "",
  communityName: "",
  communityAddress: "",
  communityCity: "",
  communityRegion: "",
  communityPostalCode: "",
  managerFirstName: "",
  managerLastName: "",
  managerPhone: "",
  managerAddress: "",
  managerCity: "",
  managerRegion: "",
  managerPostalCode: "",
  managerCompanyName: "",
  managerTaxNumber: "",
  managerRegistryNumber: "",
};

const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-600";

export default function PortalAuthShell() {
  const [demoMode,setDemoMode]=useState(()=>new URLSearchParams(window.location.search).get("demo")==="1");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [code,setCode]=useState("");
  const [newPassword,setNewPassword]=useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [challenge,setChallenge]=useState(false);
  const [authMode,setAuthMode]=useState<"login"|"signup"|"confirmSignup"|"forgot"|"confirmReset">("login");
  const [passwordChallenge,setPasswordChallenge]=useState(false);
  const [identity,setIdentity]=useState<PortalIdentity|null>(null);
  const [selected,setSelected]=useState<PortalMembership|null>(null);
  const [returnSelected,setReturnSelected]=useState<PortalMembership|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const [onboarding,setOnboarding]=useState(false);
  const [countries,setCountries]=useState<PortalOnboardingCountry[]>([]);
  const [countriesLoading,setCountriesLoading]=useState(false);
  const [countriesLoaded,setCountriesLoaded]=useState(false);
  const [communityForm,setCommunityForm]=useState<CommunityForm>(emptyCommunityForm);
  const [registrationComplete,setRegistrationComplete]=useState<string|null>(null);
  const configError=cognitoConfigurationError();

  async function refreshIdentity() {
    const next=await loadPortalIdentity();
    setIdentity(next);
    setSelected(next.memberships.length===1?next.memberships[0]:null);
  }

  useEffect(()=>{
    if(configError || demoMode)return;
    void refreshIdentity().catch(()=>{});
  },[demoMode]);

  useEffect(()=>{
    if(!onboarding || countriesLoaded || countriesLoading)return;
    setCountriesLoading(true);
    listPortalOnboardingCountries()
      .then(setCountries)
      .catch(err=>setError(err instanceof Error?err.message:"Nie udało się pobrać krajów."))
      .finally(()=>{setCountriesLoading(false);setCountriesLoaded(true);});
  },[onboarding,countriesLoaded,countriesLoading]);

  async function submitSignIn(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError(null);
    try {
      const result=await portalSignIn(email,password);
      if(result.isSignedIn) await refreshIdentity();
      else if(["CONFIRM_SIGN_IN_WITH_SMS_CODE","CONFIRM_SIGN_IN_WITH_EMAIL_CODE","CONFIRM_SIGN_IN_WITH_TOTP_CODE"].includes(result.nextStep.signInStep)) setChallenge(true);
      else if(result.nextStep.signInStep==="CONFIRM_SIGN_UP") setAuthMode("confirmSignup");
      else if(result.nextStep.signInStep==="CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") setPasswordChallenge(true);
      else setError("Konto wymaga dodatkowego kroku weryfikacji, którego ten ekran nie obsługuje.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się zalogować.");}
    finally {setBusy(false);}
  }

  async function submitSignUp(e:React.FormEvent) {
    e.preventDefault();
    if(password.length<12){setError("Hasło musi mieć co najmniej 12 znaków.");return;}
    setBusy(true);setError(null);
    try {
      const result=await portalSignUp(email,password);
      if(result.nextStep.signUpStep==="CONFIRM_SIGN_UP") setAuthMode("confirmSignup");
      else setError("Rejestracja została rozpoczęta. Sprawdź pocztę i zaloguj się.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się utworzyć konta.");}
    finally {setBusy(false);}
  }

  async function submitSignUpCode(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError(null);
    try {
      await portalConfirmSignUp(email,code);
      setCode("");setPassword("");setAuthMode("login");
      setError("Adres e-mail potwierdzony. Możesz się teraz zalogować.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się potwierdzić adresu e-mail.");}
    finally {setBusy(false);}
  }

  async function resendSignUpCode() {
    setBusy(true);setError(null);
    try { await portalResendSignUpCode(email); setError("Wysłaliśmy nowy kod na podany adres e-mail."); }
    catch(err) {setError(err instanceof Error?err.message:"Nie udało się wysłać nowego kodu.");}
    finally {setBusy(false);}
  }

  async function submitPasswordReset(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError(null);
    try {
      const result=await portalStartPasswordReset(email);
      if(result.nextStep.resetPasswordStep==="CONFIRM_RESET_PASSWORD_WITH_CODE") setAuthMode("confirmReset");
      else setError("Sprawdź instrukcje wysłane na adres e-mail.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się rozpocząć odzyskiwania hasła.");}
    finally {setBusy(false);}
  }

  async function submitPasswordResetCode(e:React.FormEvent) {
    e.preventDefault();
    if(newPassword!==confirmPassword){setError("Nowe hasła nie są identyczne.");return;}
    if(newPassword.length<12){setError("Nowe hasło musi mieć co najmniej 12 znaków.");return;}
    setBusy(true);setError(null);
    try {
      await portalCompletePasswordReset(email,code,newPassword);
      setCode("");setPassword("");setNewPassword("");setConfirmPassword("");setAuthMode("login");
      setError("Hasło zostało zmienione. Zaloguj się nowym hasłem.");
    } catch(err) {setError(err instanceof Error?err.message:"Nie udało się zmienić hasła.");}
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
    setIdentity(null);setSelected(null);setReturnSelected(null);setPassword("");setCode("");setChallenge(false);setPasswordChallenge(false);setOnboarding(false);setError(null);setRegistrationComplete(null);
  }

  function updateCommunityField<K extends keyof CommunityForm>(key:K,value:CommunityForm[K]) {
    setCommunityForm(current=>({...current,[key]:value}));
  }

  function cancelCommunityCreation() {
    setOnboarding(false);
    setError(null);
    setSelected(returnSelected);
    setReturnSelected(null);
  }

  async function submitCommunity(e:React.FormEvent) {
    e.preventDefault();
    setBusy(true);setError(null);setRegistrationComplete(null);
    try {
      const result=await createPortalCommunity(communityForm);
      setRegistrationComplete(result.community.communityName);
      setIdentity(current=>current?{...current,memberships:result.memberships}:current);
      setSelected(result.memberships.find(m=>m.tenantId===result.community.communityId)??result.memberships[0]??null);
      setReturnSelected(null);
      setOnboarding(false);
      setCommunityForm(emptyCommunityForm);
    } catch(err) {
      setError(err instanceof Error?err.message:"Nie udało się zarejestrować wspólnoty.");
    } finally {setBusy(false);}
  }

  const session:PortalPreviewSession|null=identity&&selected?{
    accessToken:identity.accessToken,
    tenantId:selected.tenantId,
    tenantName:selected.tenantName,
    role:selected.role,
    username:identity.username,
    memberships:identity.memberships
  }:null;

  const demoSession:PortalPreviewSession={accessToken:"demo-session",tenantId:"demo-community",tenantName:"Przykładowa wspólnota (DEMO)",role:"manager",username:"Gość demonstracyjny",memberships:[{tenantId:"demo-community",tenantName:"Przykładowa wspólnota (DEMO)",countryCode:"ES",role:"manager"}]};

  if(demoMode)return <PortalPreview session={demoSession} demoMode onSignOut={()=>setDemoMode(false)} onCreateCommunity={()=>setError("Rejestracja wspólnoty jest dostępna po zalogowaniu.")} onSelectCommunity={()=>{}}/>;

  if(session)return <PortalPreview
    session={session}
    onSignOut={()=>void signOut()}
    onCreateCommunity={()=>{
      setReturnSelected(selected);
      setSelected(null);
      setOnboarding(true);
      setError(null);
    }}
    onSelectCommunity={tenantId=>setSelected(identity?.memberships.find(m=>m.tenantId===tenantId)??null)}
  />;

  const selectedCountry=countries.find(country=>country.countryId===communityForm.countryId);

  return <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] px-4 py-10 text-slate-800">
    <main className={`w-full ${onboarding?"max-w-[760px]":"max-w-[460px]"} rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 md:p-9`}>
      <div className="mb-7 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1768c4] text-lg font-black tracking-tight text-white">SA</div>
        <div><div className="text-sm font-bold tracking-wide text-[#142d4d]">SERVICEAPP</div><div className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#2672d8]">Premium Blue</div></div>
      </div>
      {configError?<div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{configError}</div>:identity&&(onboarding||identity.memberships.length===0)?
        onboarding?
        <div>
          <button type="button" onClick={cancelCommunityCreation} className="mb-4 text-xs font-semibold text-blue-700 hover:text-blue-900">← Wróć do panelu startowego</button>
          <h1 className="text-xl font-bold text-[#142d4d]">Rejestracja nowej wspólnoty</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Wprowadź dane wspólnoty i zarządcy. Po zatwierdzeniu Portal zapisze je w systemie firmowym i automatycznie przypisze wspólnotę do Twojego konta.</p><div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">Konto Portalu: <span className="font-semibold text-[#142d4d]">{identity?.username}</span><span className="ml-1 text-slate-400">— to konto zostanie przypisane jako zarządca wspólnoty.</span></div>
          <form onSubmit={submitCommunity} className="mt-6 space-y-6">
            <section>
              <h2 className="mb-3 text-sm font-bold text-[#142d4d]">1. Dane wspólnoty</h2>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="md:col-span-2"><span className={labelClass}>Nazwa wspólnoty *</span><input required maxLength={200} value={communityForm.communityName} onChange={e=>updateCommunityField("communityName",e.target.value)} className={fieldClass} placeholder="Nazwa wspólnoty lub osiedla"/></label>
                <label className="md:col-span-2"><span className={labelClass}>Kraj *</span><select required value={communityForm.countryId} onChange={e=>updateCommunityField("countryId",e.target.value)} className={fieldClass}><option value="">Wybierz kraj</option>{countries.map(country=>{const available=country.basicAvailable||country.proAvailable||country.enterpriseAvailable;return <option key={country.countryId} value={country.countryId} disabled={!available}>{country.name}{available?"":" — brak aktywnego planu"}</option>;})}</select>{countriesLoading&&<span className="mt-1 block text-xs text-slate-400">Pobieranie listy krajów…</span>}{countriesLoaded&&countries.length===0&&<button type="button" onClick={()=>{setCountriesLoaded(false);setError(null);}} className="mt-1 text-xs font-semibold text-blue-700">Ponów pobieranie listy krajów</button>}</label>
                <label className="md:col-span-2"><span className={labelClass}>Ulica i numer *</span><input required maxLength={250} value={communityForm.communityAddress} onChange={e=>updateCommunityField("communityAddress",e.target.value)} className={fieldClass} placeholder="Adres wspólnoty"/></label>
                <label><span className={labelClass}>Miasto *</span><input required maxLength={100} value={communityForm.communityCity} onChange={e=>updateCommunityField("communityCity",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Region / województwo *</span><input required maxLength={100} value={communityForm.communityRegion} onChange={e=>updateCommunityField("communityRegion",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Kod pocztowy *</span><input required maxLength={30} value={communityForm.communityPostalCode} onChange={e=>updateCommunityField("communityPostalCode",e.target.value)} className={fieldClass}/></label>
              </div>
            </section>
            <section className="border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-sm font-bold text-[#142d4d]">2. Dane osoby zarządzającej</h2>
              <div className="grid gap-3 md:grid-cols-2">
                <label><span className={labelClass}>Imię *</span><input required maxLength={100} autoComplete="given-name" value={communityForm.managerFirstName} onChange={e=>updateCommunityField("managerFirstName",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Nazwisko *</span><input required maxLength={100} autoComplete="family-name" value={communityForm.managerLastName} onChange={e=>updateCommunityField("managerLastName",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Telefon komórkowy *</span><input required type="tel" maxLength={50} autoComplete="tel" value={communityForm.managerPhone} onChange={e=>updateCommunityField("managerPhone",e.target.value)} className={fieldClass} placeholder={selectedCountry?.dialingPrefix||"+…"}/></label>
                <label><span className={labelClass}>Firma zarządzająca</span><input maxLength={200} value={communityForm.managerCompanyName||""} onChange={e=>updateCommunityField("managerCompanyName",e.target.value)} className={fieldClass}/></label>
              </div>
            </section>
            <section className="border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-sm font-bold text-[#142d4d]">3. Adres zarządcy lub firmy</h2>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="md:col-span-2"><span className={labelClass}>Ulica i numer *</span><input required maxLength={250} value={communityForm.managerAddress} onChange={e=>updateCommunityField("managerAddress",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Miasto *</span><input required maxLength={100} value={communityForm.managerCity} onChange={e=>updateCommunityField("managerCity",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Region / województwo *</span><input required maxLength={100} value={communityForm.managerRegion} onChange={e=>updateCommunityField("managerRegion",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Kod pocztowy *</span><input required maxLength={30} value={communityForm.managerPostalCode} onChange={e=>updateCommunityField("managerPostalCode",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Numer podatkowy</span><input maxLength={50} value={communityForm.managerTaxNumber||""} onChange={e=>updateCommunityField("managerTaxNumber",e.target.value)} className={fieldClass}/></label>
                <label><span className={labelClass}>Numer rejestrowy firmy</span><input maxLength={50} value={communityForm.managerRegistryNumber||""} onChange={e=>updateCommunityField("managerRegistryNumber",e.target.value)} className={fieldClass}/></label>
              </div>
            </section>
            {selectedCountry&&<div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-5 text-slate-600"><div className="font-semibold text-[#142d4d]">Dostępność planów w kraju: {selectedCountry.name}</div><div className="mt-1 flex flex-wrap gap-x-4 gap-y-1"><span>Basic: {selectedCountry.basicAvailable?"dostępny":"niedostępny"}</span><span>Pro: {selectedCountry.proAvailable?"dostępny":"niedostępny"}</span><span>Enterprise: {selectedCountry.enterpriseAvailable?"dostępny":"niedostępny"}</span></div><p className="mt-2">Nowy profil zarządcy otrzymuje 30 dni bezpłatnego planu Basic. Przy istniejącym profilu Portal zachowuje bieżący plan i datę końca okresu próbnego — dodanie kolejnej wspólnoty nie uruchamia nowego okresu. Po zakończeniu próby wymagana będzie płatna subskrypcja.</p></div>}
            {error&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</div>}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={cancelCommunityCreation} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600">Anuluj</button>
              <button disabled={busy||countriesLoading||countries.length===0} className="rounded-xl bg-[#1768c4] px-6 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50">{busy?"Rejestrowanie wspólnoty…":"Utwórz wspólnotę"}</button>
            </div>
          </form>
        </div>:
        <div>
          <h1 className="text-xl font-bold text-[#142d4d]">Witamy w Portalu Zarządcy</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Twoje konto jest aktywne. Możesz utworzyć pierwszą wspólnotę bezpośrednio w Portalu. Nie potrzebujesz dostępu do żadnego dodatkowego systemu.</p>
          <section className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
            <h2 className="text-base font-semibold text-[#142d4d]">Rozpocznij pracę</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Wprowadź dane wspólnoty i swoje dane jako zarządcy. Po rejestracji wspólnota zostanie automatycznie przypisana do Twojego konta.</p>
            <button type="button" onClick={()=>{setOnboarding(true);setError(null);}} className="mt-4 w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1259a9]">Utwórz pierwszą wspólnotę</button>
          </section>
          <button onClick={()=>void signOut()} className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Wyloguj</button>
        </div>:
        identity?<div><h1 className="text-xl font-bold text-[#142d4d]">Wybierz wspólnotę</h1><p className="mt-2 text-sm text-slate-500">Wybierz kontekst, w którym chcesz pracować.</p><div className="mt-5 space-y-2">{identity.memberships.map(m=><button key={m.tenantId} onClick={()=>setSelected(m)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left hover:border-blue-400 hover:bg-blue-50"><span><span className="block text-sm font-semibold text-[#142d4d]">{m.tenantName}</span><span className="text-xs text-slate-500">{m.countryCode} · {m.role}</span></span><span className="text-xs font-semibold text-blue-700">Otwórz</span></button>)}</div><button onClick={()=>void signOut()} className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Wyloguj</button></div>:
        passwordChallenge?<><h1 className="text-xl font-bold text-[#142d4d]">Ustaw nowe hasło</h1><p className="mt-2 text-sm text-slate-500">Ustaw hasło dla zaproszonego konta.</p><form onSubmit={submitNewPassword} className="mt-5 space-y-3"><input type="password" autoComplete="new-password" required minLength={12} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Nowe hasło" className={fieldClass}/><input type="password" autoComplete="new-password" required minLength={12} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Powtórz nowe hasło" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Zapisywanie…":"Zapisz hasło"}</button></form></>:
        challenge?<><h1 className="text-xl font-bold text-[#142d4d]">Potwierdź logowanie</h1><p className="mt-2 text-sm text-slate-500">Wpisz kod weryfikacyjny wysłany do Twojego konta.</p><form onSubmit={submitCode} className="mt-5 space-y-3"><input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={e=>setCode(e.target.value)} placeholder="Kod weryfikacyjny" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Weryfikacja…":"Potwierdź"}</button></form></>:
        authMode==="confirmSignup"?<><h1 className="text-xl font-bold text-[#142d4d]">Potwierdź adres e-mail</h1><p className="mt-2 text-sm text-slate-500">Wpisz kod wysłany na {email}.</p><form onSubmit={submitSignUpCode} className="mt-5 space-y-3"><input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={e=>setCode(e.target.value)} placeholder="Kod e-mail" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white">{busy?"Potwierdzanie…":"Potwierdź e-mail"}</button></form><button type="button" onClick={()=>void resendSignUpCode()} disabled={busy} className="mt-3 text-sm font-semibold text-blue-700">Wyślij kod ponownie</button><button type="button" onClick={()=>{setAuthMode("login");setCode("");setError(null);}} className="ml-4 text-sm text-slate-500">Wróć do logowania</button></>:
        authMode==="forgot"?<><h1 className="text-xl font-bold text-[#142d4d]">Odzyskaj hasło</h1><p className="mt-2 text-sm text-slate-500">Wyślemy kod resetowania na Twój adres e-mail.</p><form onSubmit={submitPasswordReset} className="mt-5 space-y-3"><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Adres e-mail" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white">{busy?"Wysyłanie…":"Wyślij kod"}</button></form><button type="button" onClick={()=>setAuthMode("login")} className="mt-3 text-sm text-blue-700">Wróć do logowania</button></>:
        authMode==="confirmReset"?<><h1 className="text-xl font-bold text-[#142d4d]">Ustaw nowe hasło</h1><p className="mt-2 text-sm text-slate-500">Wpisz kod otrzymany na {email} i nowe hasło.</p><form onSubmit={submitPasswordResetCode} className="mt-5 space-y-3"><input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={e=>setCode(e.target.value)} placeholder="Kod resetowania" className={fieldClass}/><input type="password" autoComplete="new-password" required minLength={12} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Nowe hasło" className={fieldClass}/><input type="password" autoComplete="new-password" required minLength={12} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Powtórz nowe hasło" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white">{busy?"Zapisywanie…":"Zmień hasło"}</button></form></>:
        authMode==="signup"?<><h1 className="text-xl font-bold text-[#142d4d]">Utwórz konto Portalu</h1><p className="mt-2 text-sm text-slate-500">Użyj adresu e-mail. Potwierdzenie będzie wysłane na tę skrzynkę.</p><form onSubmit={submitSignUp} className="mt-5 space-y-3"><input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Adres e-mail" className={fieldClass}/><input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Hasło (min. 12 znaków)" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white">{busy?"Tworzenie konta…":"Zarejestruj się"}</button></form><button type="button" onClick={()=>setAuthMode("login")} className="mt-3 text-sm text-blue-700">Mam już konto — zaloguj się</button></>:
        <><h1 className="text-xl font-bold text-[#142d4d]">Zaloguj się do Portalu</h1><p className="mt-2 text-sm text-slate-500">Zaloguj się adresem e-mail.</p><form onSubmit={submitSignIn} className="mt-5 space-y-3"><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Adres email" className={fieldClass}/><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Hasło" className={fieldClass}/><button disabled={busy} className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-50">{busy?"Logowanie…":"Zaloguj się"}</button></form><div className="mt-3 flex flex-wrap justify-between gap-3 text-sm"><button type="button" onClick={()=>setAuthMode("forgot")} className="text-blue-700">Nie pamiętam hasła</button><button type="button" onClick={()=>setAuthMode("signup")} className="font-semibold text-blue-700">Utwórz konto</button></div></>}
      {registrationComplete&&<div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">Wspólnota „{registrationComplete}” została zarejestrowana. Ładuję przypisany panel…</div>}
      {error&&!onboarding&&<div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</div>}
      <div className="mt-7 border-t border-slate-100 pt-4 text-[10px] text-slate-400">ServiceApp · Premium Blue · Bezpieczny dostęp do wspólnot</div>
    </main>
  </div>;
}
