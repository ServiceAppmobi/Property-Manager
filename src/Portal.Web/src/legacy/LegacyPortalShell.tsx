import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getLegacySelectedAccountId,
  hasLegacyPortalSessionHint,
  LegacyPortalApiClient,
  LegacyPortalApiError,
  setLegacySelectedAccountId,
  type LegacyCrmAccount,
} from "../api/legacyPortalApi";

type Workspace = {
  account?: Record<string, unknown>;
  buildings?: unknown[];
  units?: unknown[];
  apartments?: unknown[];
  contacts?: unknown[];
  cases?: unknown[];
  announcements?: unknown[];
  votings?: unknown[];
  bookings?: unknown[];
  payments?: unknown[];
  advances?: unknown[];
  settings?: Record<string, unknown> | unknown[];
  parkings?: unknown[];
  garages?: unknown[];
  basements?: unknown[];
};
type ModuleKey = "overview" | "contacts" | "cases" | "announcements" | "votings" | "bookings" | "finance" | "settings";
const MODULES: { key: ModuleKey; label: string; field?: keyof Workspace }[] = [
  { key: "overview", label: "Przegląd" },
  { key: "contacts", label: "Kontakty", field: "contacts" },
  { key: "cases", label: "Zgłoszenia", field: "cases" },
  { key: "announcements", label: "Ogłoszenia", field: "announcements" },
  { key: "votings", label: "Głosowania", field: "votings" },
  { key: "bookings", label: "Basen / siłownia", field: "bookings" },
  { key: "finance", label: "Finanse", field: "payments" },
  { key: "settings", label: "Ustawienia konta", field: "settings" },
];
const api = new LegacyPortalApiClient();
const rows = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : [];
const display = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
};

export default function LegacyPortalShell() {
  const [sessionHint] = useState(hasLegacyPortalSessionHint);
  const [accounts, setAccounts] = useState<LegacyCrmAccount[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(getLegacySelectedAccountId());
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [active, setActive] = useState<ModuleKey>("overview");
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Mieszkaniec");
  const [bookingAmenity, setBookingAmenity] = useState("Pool");
  const [bookingSlot, setBookingSlot] = useState("");
  const [bookingResident, setBookingResident] = useState("");

  const selected = useMemo(() => accounts.find((a) => a.id === selectedId) ?? null, [accounts, selectedId]);

  const loadWorkspace = useCallback(async (accountId: string, refresh = false) => {
    setLoadingWorkspace(true);
    setError(null);
    setSuccess(null);
    setWorkspace(null);
    try {
      const data = await api.getAccountWorkspace<Workspace>(accountId, refresh);
      setWorkspace(data ?? {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nie udało się pobrać danych wspólnoty.");
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionHint) {
      setLoadingAccounts(false);
      return;
    }
    let alive = true;
    api.listMyAccounts().then((items) => {
      if (!alive) return;
      setAccounts(items);
      const stored = getLegacySelectedAccountId();
      const nextId = items.some((x) => x.id === stored) ? stored : (items[0]?.id ?? null);
      if (nextId) {
        setLegacySelectedAccountId(nextId);
        setSelectedId(nextId);
      } else {
        setSelectedId(null);
      }
    }).catch((e) => {
      if (alive) setError(e instanceof Error ? e.message : "Nie udało się pobrać przypisanych kont CRM.");
    }).finally(() => { if (alive) setLoadingAccounts(false); });
    return () => { alive = false; };
  }, [sessionHint]);

  useEffect(() => {
    if (selectedId) void loadWorkspace(selectedId);
    else setWorkspace(null);
  }, [selectedId, loadWorkspace]);

  async function submitModule(module: "contact" | "case" | "announcement" | "booking" | "voting") {
    if (!selectedId) return;
    setError(null); setSuccess(null);
    try {
      let payload: Record<string, unknown>;
      if (module === "case") payload = { title: title.trim(), description: body.trim() };
      else if (module === "announcement") payload = { title: title.trim(), body: body.trim() };
      else if (module === "voting") payload = { title: title.trim(), question: body.trim() || title.trim() };
      else if (module === "booking") payload = { amenity: bookingAmenity, slot: bookingSlot.trim(), resident: bookingResident.trim() || "Mieszkaniec", status: "Confirmed" };
      else payload = { name: title.trim(), phone: phone.trim(), email: email.trim(), role };
      if (!title.trim() && module !== "booking") throw new Error("Uzupełnij wymagane pole.");
      if (module === "booking" && !bookingSlot.trim()) throw new Error("Podaj termin rezerwacji.");
      await api.postCrmModule(module, payload);
      setTitle(""); setBody(""); setPhone(""); setEmail(""); setBookingSlot(""); setBookingResident("");
      setSuccess("Żądanie przyjęte przez endpoint CRM. Odświeżam dane konta…");
      await loadWorkspace(selectedId, true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operacja CRM nie powiodła się.");
    }
  }

  async function logout() {
    try { await api.logout(); } catch { /* redirect still clears the client hint */ }
    window.location.assign("/");
  }

  if (!sessionHint) return (
    <main className="portal-shell min-h-screen flex items-center justify-center p-4">
      <section className="portal-frame w-full max-w-xl bg-white rounded-2xl border p-8">
        <div className="portal-brandbar"><b className="portal-brand-name">ServiceApp</b><span className="portal-security-chip">Dostęp chroniony</span></div>
        <h1 className="text-2xl font-bold mt-8">Portal Zarządcy</h1>
        <p className="text-sm text-slate-600 mt-3">Zaloguj się przez dotychczasowy ekran logowania ServiceApp. Portal użyje istniejącej sesji serwerowej i przypisanych kont CRM.</p>
        <a className="inline-block mt-6 rounded-xl bg-blue-700 text-white px-5 py-3 font-semibold" href="/?login=1">Przejdź do logowania</a>
      </section>
    </main>
  );

  const activeModule = MODULES.find((m) => m.key === active)!;
  const records = activeModule.field ? rows(workspace?.[activeModule.field]) : [];
  const count = (field: keyof Workspace) => rows(workspace?.[field]).length;

  return (
    <main className="portal-shell min-h-screen p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <header className="portal-brandbar mb-6">
          <div className="portal-brand-lockup"><span className="portal-brand-mark">SA</span><span><b className="portal-brand-name">ServiceApp</b><small className="portal-brand-caption">PORTAL ZARZĄDCY</small></span></div>
          <div className="flex items-center gap-3"><span className="portal-security-chip">Sesja serwerowa CRM</span><button onClick={logout} className="text-sm text-blue-800 underline">Wyloguj</button></div>
        </header>
        <section className="portal-frame bg-white rounded-2xl border border-slate-200 p-4 sm:p-6">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-end lg:justify-between">
            <div><p className="portal-eyebrow">KONTEKST DYNAMICS CRM</p><h1 className="text-2xl font-bold text-slate-900 mt-1">Panel zarządzania wspólnotą</h1><p className="text-sm text-slate-600 mt-1">Lista kont i dane modułów są pobierane z istniejącego CRM.</p></div>
            <label className="grid gap-1 text-sm font-semibold min-w-0 lg:min-w-[320px]">Aktywna wspólnota / konto CRM
              <select className="input" value={selectedId ?? ""} disabled={loadingAccounts || !accounts.length} onChange={(e) => { const id=e.target.value; setLegacySelectedAccountId(id); setSelectedId(id); }}>
                {!accounts.length && <option value="">Brak przypisanych kont</option>}
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </label>
          </div>
          {loadingAccounts && <p className="mt-5 text-sm text-slate-500">Pobieranie przypisanych kont CRM…</p>}
          {error && <div role="alert" className="mt-4 rounded-lg bg-red-50 text-red-800 border border-red-200 p-3 text-sm">{error}</div>}
          {success && <div role="status" className="mt-4 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 p-3 text-sm">{success}</div>}
          {selected && <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mt-5">
            {[["Budynki",count("buildings")],["Lokale",count("units")],["Kontakty",count("contacts")],["Zgłoszenia",count("cases")],["Ogłoszenia",count("announcements")],["Głosowania",count("votings")],["Rezerwacje",count("bookings")]].map(([label,value]) => <div key={String(label)} className="rounded-xl bg-blue-50 border border-blue-100 p-3"><p className="text-xs text-blue-800">{label}</p><p className="text-xl font-bold text-slate-900">{value}</p></div>)}
          </div>}
          <nav className="flex flex-wrap gap-2 mt-6 border-b pb-3">{MODULES.map((m) => <button key={m.key} onClick={() => setActive(m.key)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${active===m.key?"bg-blue-800 text-white":"bg-slate-100 text-slate-700"}`}>{m.label}</button>)}</nav>
          {loadingWorkspace && <p className="py-8 text-sm text-slate-500">Ładowanie danych wybranego konta…</p>}
          {!loadingWorkspace && workspace && active === "overview" && <div className="grid md:grid-cols-2 gap-3 mt-5">
            {["account","settings"].map((key) => <div key={key} className="rounded-xl border p-4"><h2 className="font-bold mb-2">{key==="account"?"Dane konta CRM":"Ustawienia CRM"}</h2><pre className="text-xs text-slate-600 whitespace-pre-wrap break-words">{JSON.stringify(workspace[key as keyof Workspace] ?? {},null,2)}</pre></div>)}
            <div className="rounded-xl border p-4 md:col-span-2"><h2 className="font-bold mb-2">Zakres danych pobranych z CRM</h2><p className="text-sm text-slate-600">Budynki: {count("buildings")} · Lokale: {count("units")} · Miejsca parkingowe: {count("parkings")} · Garaże: {count("garages")} · Piwnice: {count("basements")} · Zaliczki: {count("advances")}</p></div>
          </div>}
          {!loadingWorkspace && workspace && active !== "overview" && <div className="mt-5">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{activeModule.label} · {records.length}</h2><button onClick={() => selectedId && loadWorkspace(selectedId,true)} className="text-sm text-blue-800 underline">Odśwież z CRM</button></div>
            {records.length ? <div className="grid md:grid-cols-2 gap-3 mt-3">{records.slice(0,40).map((record,index) => <article key={String(record.id ?? record.contactid ?? record.incidentid ?? record.new_amenitybookingid ?? index)} className="rounded-xl border p-3"><pre className="text-xs text-slate-700 whitespace-pre-wrap break-words">{JSON.stringify(record,null,2)}</pre></article>)}</div> : <p className="text-sm text-slate-500 mt-3">CRM nie zwrócił rekordów dla tego modułu.</p>}
            {["contacts","cases","announcements","votings","bookings"].includes(active) && <div className="mt-6 border-t pt-4">
              <h3 className="font-semibold mb-3">Dodaj rekord przez rzeczywisty endpoint CRM</h3>
              {active === "bookings" ? <div className="grid md:grid-cols-3 gap-2"><select className="input" value={bookingAmenity} onChange={e=>setBookingAmenity(e.target.value)}><option>Pool</option><option>Gym</option></select><input className="input" value={bookingSlot} onChange={e=>setBookingSlot(e.target.value)} placeholder="Termin rezerwacji"/><input className="input" value={bookingResident} onChange={e=>setBookingResident(e.target.value)} placeholder="Mieszkaniec"/></div> : <div className="grid md:grid-cols-2 gap-2"><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder={active==="contacts"?"Imię i nazwisko": "Tytuł"}/>{active!=="contacts" && <textarea className="input" value={body} onChange={e=>setBody(e.target.value)} placeholder={active==="cases"?"Opis":active==="announcements"?"Treść ogłoszenia":"Pytanie"} />}{active==="contacts" && <><input className="input" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Telefon"/><input className="input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="E-mail"/><select className="input" value={role} onChange={e=>setRole(e.target.value)}><option>Mieszkaniec</option><option>Właściciel</option><option>Zarządca</option><option>Dostawca</option></select></>}</div>}
              <button onClick={()=>void submitModule(active==="contacts"?"contact":active==="cases"?"case":active==="announcements"?"announcement":active==="votings"?"voting":"booking")} className="mt-3 rounded-lg bg-blue-800 text-white px-4 py-2 text-sm font-semibold">Zapisz w CRM</button>
              <p className="text-xs text-slate-500 mt-2">Zapis jest potwierdzany wyłącznie odpowiedzią HTTP endpointu. Odświeżenie listy następuje po powodzeniu.</p>
            </div>}
          </div>}
          {!loadingWorkspace && !workspace && selected && <p className="py-8 text-sm text-slate-500">Nie udało się załadować workspace. Sprawdź komunikat błędu.</p>}
          {!selected && !loadingAccounts && <p className="py-8 text-sm text-slate-500">Ta sesja nie ma przypisanych kont CRM.</p>}
        </section>
      </div>
    </main>
  );
}
