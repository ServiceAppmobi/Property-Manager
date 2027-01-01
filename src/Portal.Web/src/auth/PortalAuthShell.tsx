import React, { useEffect, useState } from "react";
import {
  cognitoConfigurationError,
  createPortalCommunity,
  listPortalOnboardingCountries,
  loadPortalIdentity,
  portalConfirmSignIn,
  portalSignIn,
  portalSignOut,
  type PortalIdentity,
  type PortalMembership,
  type PortalOnboardingCountry,
} from "./cognito";
import PortalPreview, { type PortalPreviewSession } from "../PortalPreview";

type CommunityForm = {
  countryId: string;
  communityName: string;
  communityAddress: string;
  communityCity: string;
  communityRegion: string;
  communityPostalCode: string;
  managerFirstName: string;
  managerLastName: string;
  managerPhone: string;
  managerAddress: string;
  managerCity: string;
  managerRegion: string;
  managerPostalCode: string;
  managerCompanyName: string;
  managerTaxNumber: string;
  managerRegistryNumber: string;
};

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
  const [countries,setCountries]=useState<PortalOnboardingCountry[]>([]);
  const [countriesLoading,setCountriesLoading]=useState(false);
  const [registrationBusy,setRegistrationBusy]=useState(false);
  const [registrationError,setRegistrationError]=useState<string|null>(null);
  const [form,setForm]=useState<CommunityForm>(emptyCommunityForm);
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

  useEffect(()=>{
    if(!identity || identity.memberships.length!==0)return;
    let active=true;
    setCountriesLoading(true);
    listPortalOnboardingCountries()
      .then(items=>{if(active)setCountries(items);})
      .catch(err=>{if(active)setRegistrationError(err instanceof Error?err.message:"Nie udało się pobrać krajów.");})
      .finally(()=>{if(active)setCountriesLoading(false);});
    return ()=>{active=false;};
  },[identity?.sub,identity?.memberships.length]);

  function updateField<K extends keyof CommunityForm>(key:K,value:CommunityForm[K]) {
    setForm(current=>({...current,[key]:value}));
  }

  async function submitCommunity(e:React.FormEvent) {
    e.preventDefault();
    setRegistrationBusy(true);
    setRegistrationError(null);
    try {
      const result=await createPortalCommunity({
        countryId:form.countryId,
        communityName:form.communityName.trim(),
        communityAddress:form.communityAddress.trim(),
        communityCity:form.communityCity.trim(),
        communityRegion:form.communityRegion.trim(),
        communityPostalCode:form.communityPostalCode.trim(),
        managerFirstName:form.managerFirstName.trim(),
        managerLastName:form.managerLastName.trim(),
        managerPhone:form.managerPhone.trim(),
        managerAddress:form.managerAddress.trim(),
        managerCity:form.managerCity.trim(),
        managerRegion:form.managerRegion.trim(),
        managerPostalCode:form.managerPostalCode.trim(),
        managerCompanyName:form.managerCompanyName.trim()||null,
        managerTaxNumber:form.managerTaxNumber.trim()||null,
        managerRegistryNumber:form.managerRegistryNumber.trim()||null,
      });
      if(!result.memberships.some(m=>m.tenantId===result.community.communityId&&m.role==="manager")) {
        throw new Error("Wspólnota została zapisana, ale nie udało się potwierdzić uprawnień zarządcy. Odśwież panel przed ponowną rejestracją.");
      }
      await refreshIdentity();
    } catch(err) {
      setRegistrationError(err instanceof Error?err.message:"Nie udało się utworzyć wspólnoty.");
    } finally {
      setRegistrationBusy(false);
    }
  }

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
    setIdentity(null);setSelected(null);setPassword("");setCode("");setChallenge(false);setPasswordChallenge(false);
    setError(null);setRegistrationError(null);setCountries([]);setForm(emptyCommunityForm);
  }

  const session:PortalPreviewSession|null=identity&&selected?{
    accessToken:identity.accessToken,
    tenantId:selected.tenantId,
    tenantName:selected.tenantName,
    role:selected.role,
    username:identity.username
  }:null;

  if(session)return <PortalPreview session={session} onSignOut={()=>void signOut()}/>;

  const onboarding=!!identity&&identity.memberships.length===0;
  const basicCountries=countries.filter(country=>country.basicAvailable);

  return <div className="flex min-h-screen items-center justify-center bg-[#f3f6fb] px-4 py-10 text-slate-800">
    <main className={`w-full ${onboarding?"max-w-4xl":"max-w-[460px]"} rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 md:p-9`}>
      <div className="mb-7 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1768c4] text-lg font-black tracking-tight text-white">SA</div>
        <div><div className="text-sm font-bold tracking-wide text-[#142d4d]">SERVICEAPP</div><div className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#2672d8]">Premium Blue</div></div>
      </div>
      {configError?<div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{configError}</div>:onboarding?
        <div>
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-xl font-bold text-[#142d4d]">Witamy w Portalu Zarządcy</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Utwórz profil zarządcy i zarejestruj pierwszą wspólnotę. Wszystkie dane wprowadzasz tutaj — Dynamics CRM jest aktualizowany automatycznie w tle.</p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-semibold text-[#1768c4]">30 dni bezpłatnego planu Basic</div>
          </div>

          <form onSubmit={submitCommunity} className="mt-6 space-y-6">
            <section className="rounded-2xl border border-slate-200 p-5">
              <div className="mb-4">
                <h2 className="text-sm font-bold text-[#142d4d]">Dane zarządcy lub firmy zarządzającej</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">Dane profilu zarządcy powiążemy z Twoim zalogowanym kontem.</p>
              </div>
              <div className="mb-4 rounded-xl bg-slate-50 px-3.5 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Konto Portalu</div>
                <div className="mt-1 text-sm font-semibold text-[#142d4d]">{identity?.username}</div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div><label className={labelClass}>Imię *</label><input required maxLength={100} value={form.managerFirstName} onChange={e=>updateField("managerFirstName",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Nazwisko *</label><input required maxLength={100} value={form.managerLastName} onChange={e=>updateField("managerLastName",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Telefon komórkowy *</label><input required type="tel" maxLength={50} value={form.managerPhone} onChange={e=>updateField("managerPhone",e.target.value)} placeholder="+34 600 000 000" className={fieldClass}/></div>
                <div><label className={labelClass}>Nazwa firmy</label><input maxLength={200} value={form.managerCompanyName} onChange={e=>updateField("managerCompanyName",e.target.value)} className={fieldClass}/></div>
                <div className="md:col-span-2"><label className={labelClass}>Adres zarządcy lub firmy *</label><input required maxLength={250} value={form.managerAddress} onChange={e=>updateField("managerAddress",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Miasto *</label><input required maxLength={100} value={form.managerCity} onChange={e=>updateField("managerCity",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Region / województwo *</label><input required maxLength={100} value={form.managerRegion} onChange={e=>updateField("managerRegion",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Kod pocztowy *</label><input required maxLength={30} value={form.managerPostalCode} onChange={e=>updateField("managerPostalCode",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>NIP / numer podatkowy</label><input maxLength={50} value={form.managerTaxNumber} onChange={e=>updateField("managerTaxNumber",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Numer rejestrowy firmy</label><input maxLength={50} value={form.managerRegistryNumber} onChange={e=>updateField("managerRegistryNumber",e.target.value)} className={fieldClass}/></div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 p-5">
              <div className="mb-4">
                <h2 className="text-sm font-bold text-[#142d4d]">Dane pierwszej wspólnoty</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">Wybór kraju określa dostępność planu i właściwy cennik CRM.</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className={labelClass}>Kraj wspólnoty *</label>
                  <select required value={form.countryId} onChange={e=>updateField("countryId",e.target.value)} className={fieldClass}>
                    <option value="">{countriesLoading?"Pobieranie krajów…":"Wybierz kraj"}</option>
                    {basicCountries.map(country=><option key={country.countryId} value={country.countryId}>{country.name} ({country.countryCode})</option>)}
                  </select>
                  {!countriesLoading&&countries.length>0&&basicCountries.length===0&&<p className="mt-2 text-xs text-amber-700">Plan Basic nie jest obecnie aktywowany w żadnym kraju. Konfigurację może zmienić wyłącznie pracownik Hexagon lub ServiceApp.</p>}
                </div>
                <div className="md:col-span-2"><label className={labelClass}>Nazwa wspólnoty *</label><input required maxLength={200} value={form.communityName} onChange={e=>updateField("communityName",e.target.value)} className={fieldClass}/></div>
                <div className="md:col-span-2"><label className={labelClass}>Adres wspólnoty *</label><input required maxLength={250} value={form.communityAddress} onChange={e=>updateField("communityAddress",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Miasto *</label><input required maxLength={100} value={form.communityCity} onChange={e=>updateField("communityCity",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Region / województwo *</label><input required maxLength={100} value={form.communityRegion} onChange={e=>updateField("communityRegion",e.target.value)} className={fieldClass}/></div>
                <div><label className={labelClass}>Kod pocztowy *</label><input required maxLength={30} value={form.communityPostalCode} onChange={e=>updateField("communityPostalCode",e.target.value)} className={fieldClass}/></div>
              </div>
            </section>

            <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
              <h2 className="text-sm font-bold text-[#142d4d]">Plan i okres próbny</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Pierwsza wspólnota rozpocznie 30-dniowy bezpłatny okres próbny planu Basic. Po jego zakończeniu do dalszego korzystania będzie wymagana płatna subskrypcja. Okres próbny jest przypisany do profilu zarządcy i nie rozpoczyna się ponownie przy dodawaniu kolejnych wspólnot.</p>
            </section>

            {registrationError&&<div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-5 text-red-700">{registrationError}</div>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={()=>void signOut()} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Wyloguj</button>
              <button type="submit" disabled={registrationBusy||countriesLoading||basicCountries.length===0} className="rounded-xl bg-[#1768c4] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1259aa] disabled:cursor-not-allowed disabled:opacity-50">{registrationBusy?"Tworzenie wspólnoty…":"Utwórz wspólnotę i otwórz Portal"}</button>
            </div>
          </form>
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
