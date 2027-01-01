import React, { useEffect, useRef, useState } from "react";
import { Amplify } from "aws-amplify";
import { signIn, confirmSignIn, signUp, confirmSignUp, resendSignUpCode, resetPassword, confirmResetPassword, fetchAuthSession } from "aws-amplify/auth";
import {
  Building2, Users, Wrench, ClipboardList, CreditCard, MessageSquare,
  Waves, Vote, FolderLock, BarChart3, ArrowRight, Check, ShieldCheck,
  Menu, X, Sparkles, Clock, Lock, Dumbbell, Star, ChevronRight, ChevronLeft,
  Play, Smartphone, Download, CircleCheck, UserPlus, Send, Settings, Globe,
  HeartHandshake, Search, Camera, UserCheck, BellRing, FileText,
  Languages, Gauge, LayoutDashboard, Wallet, CalendarDays, MessageCircle,
  FolderOpen, UserCog, LogOut, ChevronDown, Plus, Home, CheckCircle2, FilePlus2, ScanLine, Eye, PenLine, Inbox, TrendingUp,
} from "lucide-react";
const cognitoRegion = import.meta.env.VITE_AWS_REGION || "eu-west-2";
const cognitoUserPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID || "eu-west-2_hoZ1Sorrm";
const cognitoClientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID || "5ndb0md7s2ltq8me8v7r96l92e";
Amplify.configure({ Auth: { Cognito: { userPoolId: cognitoUserPoolId, userPoolClientId: cognitoClientId, loginWith: { email: true } } } });

import buildingImg from "./assets/dd2f5ff7bfa71b82-image_20261206_121104.webp";
import phoneImg from "./assets/d7f32ffbb61fce75-image_20261206_121102_1.webp";
import poolImg from "./assets/5f7e30d8e6745a4c-image_20261206_121100.webp";
import gymImg from "./assets/5b0d233129ea1bbb-image_20261206_121101.webp";
import communityImg from "./assets/40265aac8aed4fc1-image_20261206_121102.webp";
import logoImg from "./assets/0e71bb2f37f3dcf5-img-u7535365007225077310-1.jpg";
import extraImg1 from "./assets/26d044e6df043ab8-img-u7535362447876738698-1.png";
import extraImg2 from "./assets/773b80e1c224502a-image_20261206_162031.webp";
import extraImg3 from "./assets/81dcc4c1a4d3e2b1-image_20261206_162030.webp";
import extraImg4 from "./assets/8b451ff118af9f88-image_20261206_163100.webp";
import extraImg5 from "./assets/9cc956cefcb79a36-image_20261206_163101.webp";
import extraImg6 from "./assets/aa311e4eb2489cb5-image_20261206_163055_1.webp";
import extraImg8 from "./assets/affa8a35c4d1b9f0-image_20261206_162026.webp";
import extraImg9 from "./assets/d40f4bc40bcf6cc5-image_20261206_163059.webp";
import extraImg10 from "./assets/d64d54320bac5e58-image_20261206_162024.webp";
import extraImg12 from "./assets/5b1706f549e36667-image_20261206_163101_1.webp";
import brasiliaImg from "./assets/f205313a32c5f862-image_20261206_163101.webp";
import beloImg from "./assets/49a518ad716bc3c4-image_20261206_163055.webp";
import curitibaImg from "./assets/ac9e5847adb79030-image_20261206_163100.webp";

const ADMIN_EMAIL = "";
const ADMIN_NAME = "ServiceApp";
const PHOTO_FALLBACK = [buildingImg, phoneImg, poolImg, gymImg, communityImg, extraImg1, extraImg2, extraImg3, extraImg4, extraImg5, extraImg8, extraImg10];
function photoFor(title: string) {
  // Spread distinct titles across the full photo pool instead of reusing
  // the same 5 images, so repeated sections do not all show one photo.
  const s = (title || "").toLowerCase();
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
  return PHOTO_FALLBACK[h % PHOTO_FALLBACK.length];
}

async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(typeof json.error === "string" ? json.error : `Request failed (${res.status})`);
  return json.data;
}
function uid() { try { return crypto.randomUUID(); } catch { return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`; } }

type Lang = "pl" | "pt" | "en" | "es";
const LANGS: { id: Lang; flag: string; name: string }[] = [
  { id: "pl", flag: "🇵🇱", name: "Polski" },
  { id: "pt", flag: "🇧🇷", name: "Português" },
  { id: "en", flag: "🇬🇧", name: "English" },
  { id: "es", flag: "🇪🇸", name: "Español" },
];
const COUNTRY_NAMES: Record<Lang, string[]> = {
  pl: ["Brazylia", "Polska", "Irlandia", "Argentyna", "Kolumbia", "Peru", "Chile"],
  pt: ["Brasil", "Polônia", "Irlanda", "Argentina", "Colômbia", "Peru", "Chile"],
  en: ["Brazil", "Poland", "Ireland", "Argentina", "Colombia", "Peru", "Chile"],
  es: ["Brasil", "Polonia", "Irlanda", "Argentina", "Colombia", "Perú", "Chile"],
};
// Language = visitor's country/browser language. Supported site languages are
// PL / PT / EN / ES, so German (de) falls back to EN, the closest offered language.
function detectLangFromBrowser(): Lang {
  try {
    const candidates: string[] = [];
    if (typeof navigator !== "undefined") {
      if (Array.isArray((navigator as any).languages)) candidates.push(...(navigator as any).languages);
      if (navigator.language) candidates.push(navigator.language);
      const locale = new Intl.Locale(navigator.language || "en");
      const region = String((locale as any).maximize?.().region || (locale as any).region || "").toUpperCase();
      if (region) candidates.push(`xx-${region}`);
    }
    for (const raw of candidates) {
      const value = String(raw || "").toLowerCase();
      const region = value.split("-")[1]?.toUpperCase() || "";
      if (region === "BR" || region === "PT" || region === "AO" || region === "MZ") return "pt";
      if (region === "PL") return "pl";
      if (["ES", "MX", "AR", "CO", "PE", "CL", "VE", "EC", "BO", "PY", "UY"].includes(region)) return "es";
      if (value.startsWith("pt")) return "pt";
      if (value.startsWith("pl")) return "pl";
      if (value.startsWith("es")) return "es";
    }
  } catch { /* fall through to English */ }
  return "en";
}

const T = {
  pl: {
    navGallery: "Galeria", navFeatures: "Funkcje", navForWhom: "Dla kogo", navPricing: "Cennik",
    login: "Zaloguj do konsoli", startFree: "Wypróbuj za darmo", startFree2: "Rozpocznij za darmo", seeDemo: "Zobacz demo",
    heroBadge: "AI • AUTOMATYZACJA 80-90%", heroNew: "NOWE",
    heroTitle: "AI automatyzuje do 90% rutyny administratora.",
    heroSub: "Powiadomienia, płatności, raporty, rezerwacje. Ty masz czas na to, co wymaga wiedzy.",
    proofItems: ["Powiadomienia 100%", "Przypomnienia o płatności 100%", "Raporty 100%", "Rezerwacje 80%", "Usterki 80%"],
    proofNote: "* na podstawie rutynowych zadań operacyjnych",
    compareLabel: "Bez / Z ServiceApp", compareTitle: "Przestań gasić pożary.", compareSub: "AI robi za Ciebie 80% rutyny. Ty decydujesz.",
    compareWithoutTitle: "BEZ ServiceApp", compareWithTitle: "Z ServiceApp",
    compareWithoutItems: ["5 pracowników odpowiada na telefony", "Excel", "Papierowe boletos", "Ręczne przypomnienia", "Chaos na WhatsApp"],
    compareWithItems: ["1 pracownik nadzoruje, reszta robi AI", "Automatyczne powiadomienia", "Płatności Stripe + PIX", "Raporty same się generują", "Porządek zamiast chaosu"],
    compareCta: "Zobacz jak to działa",
    heroMessages: "wiadomości", heroSms: "SMS", heroPricePer: "/ mieszkanie", rating: "wspólnoty w 7 krajach",
    galleryLabel: "Galeria • Podgląd", galleryTitle: "Zobacz, jak to wygląda", gallerySub: "Kliknij zdjęcie, aby powiększyć.", galleryCta: "Poznaj funkcje", enlarge: "Powiększ",
    galleryItems: [
      { title: "Aplikacja", desc: "Order Service i sprawy budynku w telefonie." },
      { title: "Pool — rezerwacje w 1 klik", desc: "Rezerwacje, limity miejsc i sprzątanie." },
      { title: "Gym — rezerwacje w 1 klik", desc: "Godziny, harmonogram i dostępność." },
      { title: "Wspólnota", desc: "Mieszkańcy, komunikacja i zgłoszenia." },
    ],
    featLabel: "Produkt • Funkcje", featTitle: "Wszystko, czego potrzebuje wspólnota", featSub: "Osiem modułów. Zero arkuszy, zero papieru.",
    featItems: [
      { tag: "Telefon", title: "Order Service", desc: "Zgłoszenie trafia do właściwej osoby. Status widać od razu." },
      { tag: "Płatności", title: "Płatności Stripe + PIX", desc: "Automatyczne przypomnienia i potwierdzenia." },
      { tag: "Czat", title: "Communication Center", desc: "SMS, e-mail i powiadomienia w aplikacji." },
      { tag: "Rezerwacje", title: "Pool", desc: "Rezerwacje i limity miejsc w 30 sekund." },
      { tag: "Rezerwacje", title: "Gym", desc: "Rezerwacje, grafik i dostępność sali." },
      { tag: "PDF", title: "Głosowania", desc: "Głosowanie online + gotowy protokół PDF." },
      { tag: "Dokumenty", title: "File Manager", desc: "Dokumenty, umowy i podpisy w jednym miejscu." },
      { tag: "Raporty", title: "Raporty", desc: "Finanse i raporty gotowe do audytu." },
    ],
    forLabel: "Dla kogo", forTitle: "Dla kogo?", forSub: "Każdy widzi dokładnie to, czego potrzebuje.",
    forCards: [
      { title: "Dla Zarządcy", points: ["Finanse i raporty", "Głosowania + PDF", "Płatności na bieżąco"] },
      { title: "Dla Mieszkańca", points: ["Stripe i PIX w aplikacji", "Zgłoszenia na żywo", "Pool i Gym w 30 sekund"] },
      { title: "Dla Obsługi", points: ["Zadania i checklisty", "Godziny i zmiany", "Bez telefonów i kartek"] },
    ],
    forCta: "Zobacz, jak to działa",
    howLabel: "Jak to działa", howTitle: "Jak to działa?", howSub: "Trzy kroki. Bez papieru.",
    howSteps: [
      { title: "Zarejestruj", desc: "Nazwa, kraj i e-mail. Konsola dopasuje walutę i przepisy." },
      { title: "Zaproś", desc: "Wyślij link. Mieszkańcy pobierają aplikację." },
      { title: "Zarządzaj", desc: "Płatności, zadania i rezerwacje w jednym widoku." },
    ],
    exLabel: "Wymiana usług", exTitle: "Mieszkańcy pomagają sobie nawzajem", exSub: "Mieszkańcy mogą wymieniać się usługami i szukać pomocy w każdej chwili — bez grup na WhatsApp.",
    exCards: [
      { title: "Oferuj usługę", desc: "Hydraulik, sprzątanie, opieka, korepetycje — z ocenami mieszkańców.", chips: ["Oceny", "Profil", "Usługi"] },
      { title: "Znajdź pomoc", desc: "Szukaj po kategorii, odległości i dostępności — wtedy, gdy jej potrzebujesz.", chips: ["Kategoria", "Odległość", "Dostępność"] },
      { title: "Bezpiecznie", desc: "Tylko zweryfikowani mieszkańcy wspólnoty, czat w aplikacji i historia współpracy.", chips: ["Weryfikacja", "Czat", "Historia"] },
    ],
    exExamples: "Przykłady", exList: ["Hydraulik", "Sprzątanie", "Opieka nad dziećmi", "Korepetycje", "Pies", "Naprawy"],
    faultLabel: "Zgłaszanie usterek (Faults Report)", faultTitle: "Zgłoś usterkę w 30 sekund. Śledź naprawę na żywo.",
    faultSteps: [
      { title: "Zgłoś", desc: "Zdjęcie + opis w aplikacji." },
      { title: "Przydziel", desc: "Zarządca przypisuje pracownika / firmę." },
      { title: "Naprawa", desc: "Mieszkaniec widzi status: Przyjęte / W trakcie / Czeka na część." },
      { title: "Gotowe", desc: "Powiadomienie SMS / Email / Push + ocena." },
    ],
    faultExampleLabel: "PRZYKŁADOWA USTERKA", faultExampleStatus: "W trakcie", faultExampleTitle: "Wyciek w garażu — Poziom -2",
    faultStatus: "Status", faultTech: "Technik", faultEta: "ETA", faultProgress: "POSTĘP NAPRAWY", faultNote: "Mieszkaniec widzi każdy etap — bez telefonów do zarządcy.",
    docLabel: "Dokumenty (Digital Archive)", docTitle: "Cyfrowe archiwum. Wysyłka dokumentów za 0 zł.", docSub: "Zbieraj, klasyfikuj i wysyłaj dokumenty do mieszkańców bez limitu — w sekundę, niezależnie od rozmiaru i typu pliku.",
    docCards: [
      { title: "Archiwum cyfrowe", desc: "File Manager, foldery, wyszukiwanie i podpis elektroniczny — wszystko w jednym miejscu.", chips: ["Foldery", "Wyszukiwanie", "Podpis elektroniczny"] },
      { title: "Darmowa wysyłka", desc: "Nielimitowana, 0 R$ za wysyłkę, z potwierdzeniem odczytania.", chips: ["Bez limitu", "0 R$", "Potwierdzenie odczytania"] },
      { title: "Dostęp per rola", desc: "Mieszkaniec widzi tylko swoje dokumenty, zarządca / księgowy / zarząd widzą swoje.", chips: ["Mieszkaniec", "Zarządca", "Księgowy"] },
    ],
    saveLabel: "Save Money", saveTitle: "Oszczędzaj czas i pieniądze. Niech AI pracuje dla Ciebie.",
    saveCards: [
      { title: "Balance Monitoring", desc: "System monitoruje saldo każdego mieszkania 24h i informuje mieszkańca o terminie i zadłużeniu." },
      { title: "System Notification", desc: "Mieszkaniec dostaje info o nowym czynszu, terminie i potwierdzeniu płatności." },
      { title: "Multilanguage Notification", desc: "AI wysyła powiadomienie w języku przypisanym do mieszkańca." },
      { title: "Live access", desc: "Mieszkaniec ma na żywo saldo i powiadomienia w aplikacji." },
    ],
    saveBanner: "Mniej telefonów do zarządcy. Mniej zaległości. Więcej czasu na to, co ważne.",
    agentLabel: "Agent AI",
    providerTitle: "Jesteś usługodawcą?",
    providerText: "Usługodawcy, którzy chcą świadczyć usługi mieszkańcom, proszeni są o pobranie i rejestrację w aplikacji mobilnej.",
    providerSub: "Pobierz aplikację mobilną ServiceApp, zarejestruj się jako usługodawca i otrzymuj zlecenia od mieszkańców.",
    providerButton: "Pobierz aplikację mobilną",
    providerNote: "Otwiera stronę aplikacji mobilnej.",
    agentTitle: "Mieszkaniec prosi ponownie? Agent AI załatwia to za Ciebie.",
    agentSub: "Ponowne wysłanie dokumentu w sekundę, w języku mieszkańca. Widzisz, co Agent chce zrobić, zanim wyśle.",
    agentSafety: "Agent nigdy nie zmienia kwot i nie wystawia nowych należności bez administratora.",
    agentCards: [
      { title: "Mieszkaniec prosi ponownie", desc: "„Proszę ponownie o boleto z marca” — Agent rozpoznaje sprawę z czatu, wiadomości lub e-maila." },
      { title: "Agent generuje i wysyła", desc: "Bierze dokument z systemu, z tą samą treścią co oryginał, i wysyła w języku mieszkańca." },
      { title: "Ty tylko zatwierdzasz (albo wcale)", desc: "Dokumenty finansowe czekają na Twoje zatwierdzenie. Regulamin i ogłoszenia Agent wysyła sam." },
    ],
    agentStrip: "Boleto • Faktura • Regulamin • Potwierdzenie • Protokół — ponownie, w sekundę, w języku mieszkańca.",
    agentQueue: "Kolejka spraw",
    agentDoneTitle: "Co Agent zrobił",
    agentApproveTitle: "Zatwierdź / Cofnij",
    agentModeFinance: "Dokumenty finansowe: Z zatwierdzeniem",
    agentModeDocs: "Regulamin / ogłoszenia: Automatyczny",
    agentModeAuto: "Automatyczny — Agent wysyła sam",
    agentModeApproval: "Z zatwierdzeniem — Agent pyta mnie najpierw",
    agentApproveBtn: "Zatwierdź i wyślij",
    agentEditBtn: "Edytuj",
    agentRejectBtn: "Odrzuć",
    agentViewDoc: "Zobacz dokument",
    agentViewMsg: "Zobacz wysłaną wiadomość",
    agentSettingsTitle: "Ustawienia Agenta",
    agentCanTitle: "Co Agent może sam",
    agentCanItems: ["Ponowne wysłanie boleto", "Ponowne wysłanie faktury", "Ponowne wysłanie regulaminu", "Ponowne wysłanie potwierdzenia płatności", "Ponowne wysłanie protokołu"],
    agentCannotTitle: "Czego NIE może sam",
    agentCannotItems: ["Wystawienie nowego boleto", "Zmiana kwoty", "Umorzenie długu", "Zmiana danych"],
    agentLimitsTitle: "Limity",
    agentLimitsText: "Max 3 ponowne wysłania dziennie na mieszkanie. Po 3 próbach blokada i powiadomienie do administratora.",
    agentAuditTitle: "Historia / Audit Trail",
    agentToday: "spraw załatwionych dziś",
    agentStepsTitle: "Jak działa Agent",
    agentLanguageNote: "Agent odpowiada w języku mieszkańca.",
    agentStatusDone: "Załatwione",
    agentStatusWaiting: "Czeka na zatwierdzenie",
    agentStatusWorking: "Agent AI załatwia",
    agentTasks: [
      { resident: "Mieszkaniec Apto 204", unit: "204", request: "prosi ponownie o boleto z marca", time: "09:42", status: "Czeka na zatwierdzenie", kind: "Boleto — marzec", flag: "🇧🇷", langName: "Português", channel: "Email + SMS + Powiadomienie", doc: "Boleto — marzec — Apto 204 • 2ª via / kopia wygenerowana przez AI" },
      { resident: "Apto 110", unit: "110", request: "prosi ponownie o regulamin", time: "09:18", status: "Agent AI załatwia", kind: "Regulamin", flag: "🇵🇱", langName: "Polski", channel: "Email + Powiadomienie", doc: "Regulamin 2025 • 2ª via / kopia wygenerowana przez AI" },
      { resident: "Apto 45", unit: "45", request: "prosi o 2ª via faktury", time: "08:57", status: "Czeka na zatwierdzenie", kind: "Faktura — 2ª via", flag: "🇬🇧", langName: "English", channel: "Email + SMS", doc: "Faktura — 2ª via — Apto 45 • 2ª via / kopia wygenerowana przez AI" },
      { resident: "Apto 312", unit: "312", request: "prosi o potwierdzenie płatności", time: "08:31", status: "Załatwione", kind: "Potwierdzenie płatności", flag: "🇪🇸", langName: "Español", channel: "Email + SMS + Powiadomienie", doc: "Potwierdzenie płatności — Apto 312 • 2ª via / kopia wygenerowana przez AI" },
    ],
    agentDoneItems: ["Wygenerowałem boleto z marca dla Apto 204", "Wysłałem regulamin na Email + SMS", "Wygenerowałem 2ª via faktury i wysłałem powiadomienie"],
    agentSteps: ["Mieszkaniec pisze w Chats / Message / Email: „proszę ponownie o…”", "Agent rozpoznaje: co? (boleto / faktura / regulamin / potwierdzenie / protokół), za jaki okres? dla którego mieszkania?", "Agent generuje dokument z systemu (nie zmyśla — bierze z File Manager / Finances, z tą samą treścią co oryginał, z dopiskiem „2ª via / kopia wygenerowana przez AI, data”).", "Agent wysyła w języku mieszkańca (flaga per kontakt) przez Email + SMS + Powiadomienie — zgodnie z preferencją mieszkańca.", "Agent zapisuje w historii: co, kiedy, komu, jakim kanałem, i pokazuje administratorowi w logu. Mieszkaniec widzi w aplikacji „Załatwione przez Agent AI”."],
    agentAuditItems: ["09:42 — Apto 204 — boleto z marca — Email + SMS — czeka na zatwierdzenie przez administratora", "09:18 — Apto 110 — regulamin — Email + Powiadomienie — wysłane automatycznie", "08:31 — Apto 312 — potwierdzenie płatności — Email + SMS — załatwione przez Agent AI"],
    priceLabel: "Produkt • Cennik", priceTitle: "Jasny cennik. Bez ukrytych kosztów.", pricePlan: "ServiceApp • Standard",
    priceValue: "R$ 11", pricePer: "/ mieszkanie / miesiąc", priceList: ["Wiadomości bez limitu", "Stripe i PIX", "Głosowania i protokoły", "Pool i Gym", "File Manager", "Raporty"],
    demoTitle: "Wypróbuj demo", demoSub: "Zobacz codzienną pracę zarządcy — bez zakładania konta.", demoNote: "Bez karty • 2 minuty", demoGuarantee: "Bez karty • 2 minuty • R$ 11 / mieszkanie",
    authLabel: "Zacznij dziś", authTitle: "Zacznij dziś. Konsola czeka.", authSub: "Logowanie albo rejestracja wspólnoty w około 2 minuty.",
    loginLabel: "Logowanie", loginTitle: "Zaloguj do konsoli", loginSub: "Wróć do swojej konsoli.", email: "Email", password: "Hasło",
    orContinue: "lub kontynuuj przez", regLabel: "Rejestracja", regTitle: "Utwórz konto za darmo", community: "Nazwa wspólnoty", country: "Kraj", consent: "Akceptuję regulamin i politykę prywatności.", afterReg: "Po potwierdzeniu adresu e-mail zaloguj się i przejdź do Portalu.",
    fillAll: "Uzupełnij wszystkie pola i zaakceptuj zgodę.", checking: "Sprawdzanie…", saving: "Zapisywanie…", needEmailPass: "Wpisz e-mail i hasło.",
    loginNotFound: "Nie znaleziono konta o tym adresie. Utwórz konto obok — zajmie to około 2 minut.", loginFound: "Znaleziono konto. Witaj w konsoli ServiceApp.", loginError: "Nie udało się sprawdzić konta. Spróbuj ponownie.",
    regDone: "Konto utworzone — witaj w ServiceApp! Dane wspólnoty zostały zapisane.", regError: "Nie udało się zapisać konta. Spróbuj ponownie.",
    footerDesc: "Zamówienia, płatności, głosowania, rezerwacje Pool i Gym — wszystko w jednym miejscu.", footerProduct: "Produkt", footerSupport: "Wsparcie", footerLang: "Język", footerSelected: "Wybrany język:", footerContact: "Kontakt", footerHow: "Jak to działa",
    modalTitle: "Zaloguj do konsoli", modalSub: "Wróć do swojej konsoli albo wejdź jako demo.", modalLoginBtn: "Zaloguj", modalNoAccount: "Nie masz konta? Zarejestruj się", modalHasAccount: "Masz już konto? Zaloguj się",
    modalDemo: "Wejdź jako Demo — Zarządca", modalDemoHint: "Wejdź do konsoli swoim loginem.", modalClose: "Zamknij", modalRegisterBtn: "Utwórz konto za darmo",
    console: {
      welcome: "Witaj w konsoli", subtitle: "Wszystkie wspólnoty w jednym miejscu.", back: "Wróć do strony", logout: "Wyloguj",
      dashboard: "Dashboard", comm: "Communication Center", finances: "Finances", residents: "Residents", pool: "Pool / Gym", chats: "Chats", voting: "Voting", files: "File Manager", staff: "Staff", settings: "Settings",
      balance: "Balance", messages: "Wiadomości", sms: "SMS", arrears: "Zaległości", arrearsUnit: "mieszkań", openFaults: "Usterki otwarte", bookingsToday: "Rezerwacje dziś",
      chartTitle: "Wiadomości — ostatnie dni", emailBar: "Email", smsBar: "SMS", pushBar: "Powiadomienia", recentPayments: "Ostatnie płatności", paid: "Opłacone", overdue: "Zaległe", pay: "Zapłać (Stripe + PIX)", payDone: "Płatność zapisana.",
      allComm: "Wszystkie wspólnoty", oneComm: "Jedna wspólnota", newMessage: "Nowa wiadomość", subject: "Temat wiadomości", channel: "Kanał", sendMessage: "Wyślij wiadomość", messageSaved: "Wiadomość zapisana.",
      emailBtn: "Email", smsBtn: "SMS", pushBtn: "Powiadomienie", tableSubject: "Temat", tableChannel: "Kanał", tableCommunity: "Wspólnota", tableStatus: "Status", sent: "Wysłana", draft: "Wersja robocza",
      unit: "Mieszkanie", resident: "Mieszkaniec", balanceCol: "Saldo", status: "Status", action: "Akcja",
      addBooking: "Dodaj rezerwację", bookingSaved: "Rezerwacja zapisana.", place: "Miejsce", time: "Godzina", tasks: "Zadania", done: "Wykonane", planned: "Planowane", procedures: "Procedury",
      addFile: "Dodaj", scan: "Skanuj", open: "Open", sign: "Podpisz", fileSaved: "Dokument zapisany.", fileName: "Nazwa dokumentu", signed: "Podpisano", signDone: "Podpis zapisany.",
      roles: "Role i uprawnienia", board: "Board", security: "Security", accountant: "Accountant", canEdit: "Może edytować", saved: "Zapisano.",
      settingsTitle: "Ustawienia per wspólnota", language: "Język", payments: "Płatności Stripe", lgpd: "LGPD", nbr: "NBR 5674", saveSettings: "Zapisz ustawienia", settingsSaved: "Ustawienia zapisane.",
      residentsTitle: "Mieszkańcy", chatsTitle: "Czaty", chatsSub: "Wybierz czat i napisz wiadomość.", votingTitle: "Głosowania", votingSub: "Głosuj i zobacz protokół.", voteBtn: "Zagłosuj", voted: "Głos zapisany.", voteYes: "Za", voteNo: "Przeciw",
      search: "Szukaj…", all: "Wszystkie", typeMessage: "Napisz wiadomość…",
    },
  },
  pt: {
    navGallery: "Galeria", navFeatures: "Recursos", navForWhom: "Para quem", navPricing: "Preços",
    login: "Entrar no console", startFree: "Teste grátis", startFree2: "Comece grátis", seeDemo: "Ver demonstração",
    heroBadge: "IA • AUTOMAÇÃO 80-90%", heroNew: "NOVO",
    heroTitle: "A IA automatiza até 90% da rotina do administrador.",
    heroSub: "Notificações, pagamentos, relatórios, reservas. Você tem tempo para o que exige conhecimento.",
    proofItems: ["Notificações 100%", "Lembretes de pagamento 100%", "Relatórios 100%", "Reservas 80%", "Ocorrências 80%"],
    proofNote: "* com base em tarefas operacionais rotineiras",
    compareLabel: "Sem / Com ServiceApp", compareTitle: "Pare de apagar incêndios.", compareSub: "A IA faz 80% da rotina por você. Você decide.",
    compareWithoutTitle: "SEM ServiceApp", compareWithTitle: "COM ServiceApp",
    compareWithoutItems: ["5 funcionários atendendo telefones", "Excel", "Boletos em papel", "Lembretes manuais", "Caos no WhatsApp"],
    compareWithItems: ["1 funcionário supervisiona, o resto faz a IA", "Notificações automáticas", "Pagamentos Stripe + PIX", "Relatórios gerados sozinhos", "Ordem em vez de caos"],
    compareCta: "Veja como funciona",
    heroMessages: "mensagens", heroSms: "SMS", heroPricePer: "/ apartamento", rating: "condomínios em 7 países",
    galleryLabel: "Galeria • Prévia", galleryTitle: "Veja como fica", gallerySub: "Clique na foto para ampliar.", galleryCta: "Conheça os recursos", enlarge: "Ampliar",
    galleryItems: [
      { title: "Aplicativo", desc: "Order Service e assuntos do prédio no celular." },
      { title: "Pool — reserva em 1 clique", desc: "Reservas, limite de vagas e limpeza." },
      { title: "Gym — reserva em 1 clique", desc: "Horários, agenda e disponibilidade." },
      { title: "Comunidade", desc: "Moradores, comunicação e chamados." },
    ],
    featLabel: "Produto • Recursos", featTitle: "Tudo que o condomínio precisa", featSub: "Oito módulos. Sem planilhas, sem papel.",
    featItems: [
      { tag: "Celular", title: "Order Service", desc: "O chamado vai para a pessoa certa. O status aparece na hora." },
      { tag: "Pagamentos", title: "Pagamentos Stripe + PIX", desc: "Lembretes e confirmações automáticas." },
      { tag: "Chat", title: "Communication Center", desc: "SMS, e-mail e notificações no app." },
      { tag: "Reservas", title: "Pool", desc: "Reservas e limite de vagas em 30 segundos." },
      { tag: "Reservas", title: "Gym", desc: "Reservas, agenda e disponibilidade da sala." },
      { tag: "PDF", title: "Votações", desc: "Votação online + ata em PDF pronta." },
      { tag: "Documentos", title: "File Manager", desc: "Documentos, contratos e assinaturas em um só lugar." },
      { tag: "Relatórios", title: "Relatórios", desc: "Finanças e relatórios prontos para auditoria." },
    ],
    forLabel: "Para quem", forTitle: "Para quem?", forSub: "Cada um vê exatamente o que precisa.",
    forCards: [
      { title: "Para o Síndico", points: ["Finanças e relatórios", "Votações + PDF", "Pagamentos em dia"] },
      { title: "Para o Morador", points: ["Stripe e PIX no app", "Chamados ao vivo", "Pool e Gym em 30 segundos"] },
      { title: "Para a Equipe", points: ["Tarefas e checklists", "Horários e turnos", "Sem telefonemas e bilhetes"] },
    ],
    forCta: "Veja como funciona",
    howLabel: "Como funciona", howTitle: "Como funciona?", howSub: "Três passos. Sem papel.",
    howSteps: [
      { title: "Cadastre-se", desc: "Nome, país e e-mail. O console ajusta moeda e regras." },
      { title: "Convide", desc: "Envie o link. Os moradores baixam o app." },
      { title: "Gerencie", desc: "Pagamentos, tarefas e reservas em uma única tela." },
    ],
    exLabel: "Troca de serviços", exTitle: "Moradores ajudam uns aos outros", exSub: "Moradores podem trocar serviços e buscar ajuda a qualquer momento — sem grupos de WhatsApp.",
    exCards: [
      { title: "Ofereça um serviço", desc: "Encanador, limpeza, babá, aulas — com avaliações dos moradores.", chips: ["Avaliações", "Perfil", "Serviços"] },
      { title: "Encontre ajuda", desc: "Busque por categoria, distância e disponibilidade — quando precisar.", chips: ["Categoria", "Distância", "Disponibilidade"] },
      { title: "Com segurança", desc: "Apenas moradores verificados, chat no app e histórico de colaboração.", chips: ["Verificação", "Chat", "Histórico"] },
    ],
    exExamples: "Exemplos", exList: ["Encanador", "Limpeza", "Babá", "Aulas particulares", "Cachorro", "Reparos"],
    faultLabel: "Relato de defeitos (Faults Report)", faultTitle: "Reporte um defeito em 30 segundos. Acompanhe o reparo ao vivo.",
    faultSteps: [
      { title: "Reporte", desc: "Foto + descrição no app." },
      { title: "Atribua", desc: "O síndico designa funcionário / empresa." },
      { title: "Reparo", desc: "O morador vê o status: Recebido / Em andamento / Aguardando peça." },
      { title: "Pronto", desc: "Notificação SMS / E-mail / Push + avaliação." },
    ],
    faultExampleLabel: "DEFEITO DE EXEMPLO", faultExampleStatus: "Em andamento", faultExampleTitle: "Vazamento na garagem — Nível -2",
    faultStatus: "Status", faultTech: "Técnico", faultEta: "Previsão", faultProgress: "PROGRESSO DO REPARO", faultNote: "O morador vê cada etapa — sem ligar para o síndico.",
    docLabel: "Documentos (Digital Archive)", docTitle: "Arquivo digital. Envio de documentos por R$ 0.", docSub: "Colete, classifique e envie documentos aos moradores sem limite — em segundos, independente do tamanho e tipo do arquivo.",
    docCards: [
      { title: "Arquivo digital", desc: "File Manager, pastas, busca e assinatura eletrônica — tudo em um só lugar.", chips: ["Pastas", "Busca", "Assinatura eletrônica"] },
      { title: "Envio gratuito", desc: "Ilimitado, R$ 0 por envio, com confirmação de leitura.", chips: ["Sem limite", "R$ 0", "Confirmação de leitura"] },
      { title: "Acesso por função", desc: "O morador vê apenas seus documentos, síndico / contador / conselho veem os seus.", chips: ["Morador", "Síndico", "Contador"] },
    ],
    saveLabel: "Save Money", saveTitle: "Economize tempo e dinheiro. Deixe a IA trabalhar por você.",
    saveCards: [
      { title: "Balance Monitoring", desc: "O sistema monitora o saldo de cada apartamento 24h e informa o morador sobre prazo e dívida." },
      { title: "System Notification", desc: "O morador recebe informações sobre novo boleto, prazo e confirmação de pagamento." },
      { title: "Multilanguage Notification", desc: "A IA envia a notificação no idioma atribuído ao morador." },
      { title: "Live access", desc: "O morador tem saldo e notificações ao vivo no app." },
    ],
    saveBanner: "Menos ligações para o síndico. Menos inadimplência. Mais tempo para o que importa.",
    agentLabel: "Agente IA",
    providerTitle: "Você é prestador de serviços?",
    providerText: "Prestadores de serviços que desejam prestar serviços aos moradores são convidados a baixar e se cadastrar no aplicativo móvel.",
    providerSub: "Baixe o aplicativo móvel ServiceApp, cadastre-se como prestador de serviços e receba pedidos dos moradores.",
    providerButton: "Baixar o aplicativo móvel",
    providerNote: "Abre a página do aplicativo móvel.",
    agentTitle: "Morador pediu de novo? O Agente IA resolve por você.",
    agentSub: "Reenvio de documento em segundos, no idioma do morador. Você vê o que o Agente quer fazer antes de enviar.",
    agentSafety: "O Agente nunca altera valores e nunca emite novas cobranças sem o administrador.",
    agentCards: [
      { title: "Morador pede de novo", desc: "“Por favor, o boleto de março de novo” — o Agente reconhece o pedido no chat, mensagem ou e-mail." },
      { title: "O Agente gera e envia", desc: "Pega o documento no sistema, com o mesmo conteúdo do original, e envia no idioma do morador." },
      { title: "Você só aprova (ou nem isso)", desc: "Documentos financeiros aguardam sua aprovação. Regulamento e avisos o Agente envia sozinho." },
    ],
    agentStrip: "Boleto • Fatura • Regulamento • Confirmação • Ata — de novo, em segundos, no idioma do morador.",
    agentQueue: "Fila de pedidos",
    agentDoneTitle: "O que o Agente fez",
    agentApproveTitle: "Aprovar / Desfazer",
    agentModeFinance: "Documentos financeiros: Com aprovação",
    agentModeDocs: "Regulamento / avisos: Automático",
    agentModeAuto: "Automático — o Agente envia sozinho",
    agentModeApproval: "Com aprovação — o Agente me pergunta primeiro",
    agentApproveBtn: "Aprovar e enviar",
    agentEditBtn: "Editar",
    agentRejectBtn: "Rejeitar",
    agentViewDoc: "Ver documento",
    agentViewMsg: "Ver mensagem enviada",
    agentSettingsTitle: "Configurações do Agente",
    agentCanTitle: "O que o Agente pode sozinho",
    agentCanItems: ["Reenvio de boleto", "Reenvio de fatura", "Reenvio de regulamento", "Reenvio de confirmação de pagamento", "Reenvio de ata"],
    agentCannotTitle: "O que NÃO pode sozinho",
    agentCannotItems: ["Emitir novo boleto", "Alterar valor", "Perdoar dívida", "Alterar dados"],
    agentLimitsTitle: "Limites",
    agentLimitsText: "Máx. 3 reenvios por dia por apartamento. Após 3 tentativas, bloqueio e notificação ao administrador.",
    agentAuditTitle: "Histórico / Audit Trail",
    agentToday: "pedidos resolvidos hoje",
    agentStepsTitle: "Como funciona o Agente",
    agentLanguageNote: "O Agente responde no idioma do morador.",
    agentStatusDone: "Resolvido",
    agentStatusWaiting: "Aguardando aprovação",
    agentStatusWorking: "Agente IA resolvendo",
    agentTasks: [
      { resident: "Morador Apto 204", unit: "204", request: "pede de novo o boleto de março", time: "09:42", status: "Aguardando aprovação", kind: "Boleto — março", flag: "🇧🇷", langName: "Português", channel: "E-mail + SMS + Notificação", doc: "Boleto — março — Apto 204 • 2ª via / cópia gerada por IA" },
      { resident: "Apto 110", unit: "110", request: "pede de novo o regulamento", time: "09:18", status: "Agente IA resolvendo", kind: "Regulamento", flag: "🇵🇱", langName: "Polski", channel: "E-mail + Notificação", doc: "Regulamento 2025 • 2ª via / cópia gerada por IA" },
      { resident: "Apto 45", unit: "45", request: "pede a 2ª via da fatura", time: "08:57", status: "Aguardando aprovação", kind: "Fatura — 2ª via", flag: "🇬🇧", langName: "English", channel: "E-mail + SMS", doc: "Fatura — 2ª via — Apto 45 • 2ª via / cópia gerada por IA" },
      { resident: "Apto 312", unit: "312", request: "pede confirmação de pagamento", time: "08:31", status: "Resolvido", kind: "Confirmação de pagamento", flag: "🇪🇸", langName: "Español", channel: "E-mail + SMS + Notificação", doc: "Confirmação de pagamento — Apto 312 • 2ª via / cópia gerada por IA" },
    ],
    agentDoneItems: ["Gerei o boleto de março para o Apto 204", "Enviei o regulamento por E-mail + SMS", "Gerei a 2ª via da fatura e enviei a notificação"],
    agentSteps: ["O morador escreve em Chats / Message / E-mail: “por favor, de novo…”", "O Agente reconhece: o quê? (boleto / fatura / regulamento / confirmação / ata), de qual período? para qual apartamento?", "O Agente gera o documento do sistema (não inventa — pega do File Manager / Finances, com o mesmo conteúdo do original, com “2ª via / cópia gerada por IA, data”).", "O Agente envia no idioma do morador (bandeira por contato) por E-mail + SMS + Notificação — conforme a preferência do morador.", "O Agente salva no histórico: o quê, quando, para quem, por qual canal, e mostra ao administrador no log. O morador vê no app “Resolvido pelo Agente IA”."],
    agentAuditItems: ["09:42 — Apto 204 — boleto de março — E-mail + SMS — aguardando aprovação do administrador", "09:18 — Apto 110 — regulamento — E-mail + Notificação — enviado automaticamente", "08:31 — Apto 312 — confirmação de pagamento — E-mail + SMS — resolvido pelo Agente IA"],
    priceLabel: "Produto • Preços", priceTitle: "Preço claro. Sem custos ocultos.", pricePlan: "ServiceApp • Standard",
    priceValue: "R$ 11", pricePer: "/ apartamento / mês", priceList: ["Mensagens ilimitadas", "Stripe e PIX", "Votações e atas", "Pool e Gym", "File Manager", "Relatórios"],
    demoTitle: "Teste a demonstração", demoSub: "Veja o dia a dia do síndico — sem criar conta.", demoNote: "Sem cartão • 2 minutos", demoGuarantee: "Sem cartão • 2 minutos • R$ 11 / apartamento",
    authLabel: "Comece hoje", authTitle: "Comece hoje. O console espera.", authSub: "Login ou cadastro do condomínio em cerca de 2 minutos.",
    loginLabel: "Login", loginTitle: "Entrar no console", loginSub: "Volte para o seu console.", email: "E-mail", password: "Senha",
    orContinue: "ou continue com", regLabel: "Cadastro", regTitle: "Crie uma conta grátis", community: "Nome do condomínio", country: "País", consent: "Aceito os termos e a política de privacidade.", afterReg: "Após confirmar o e-mail, entre e continue para o Portal.",
    fillAll: "Preencha todos os campos e aceite o consentimento.", checking: "Verificando…", saving: "Salvando…", needEmailPass: "Digite e-mail e senha.",
    loginNotFound: "Nenhuma conta encontrada com este e-mail. Crie uma conta ao lado — leva cerca de 2 minutos.", loginFound: "Conta encontrada. Bem-vindo ao console ServiceApp.", loginError: "Não foi possível verificar a conta. Tente novamente.",
    regDone: "Conta criada — bem-vindo ao ServiceApp! Os dados do condomínio foram salvos.", regError: "Não foi possível salvar a conta. Tente novamente.",
    footerDesc: "Pedidos, pagamentos, votações, reservas de Pool e Gym — tudo em um só lugar.", footerProduct: "Produto", footerSupport: "Suporte", footerLang: "Idioma", footerSelected: "Idioma selecionado:", footerContact: "Contato", footerHow: "Como funciona",
    modalTitle: "Entrar no console", modalSub: "Volte para o seu console ou entre como demonstração.", modalLoginBtn: "Entrar", modalNoAccount: "Não tem conta? Cadastre-se", modalHasAccount: "Já tem conta? Entre",
    modalDemo: "Entrar como Demo — Síndico", modalDemoHint: "Entre no console com seu login.", modalClose: "Fechar", modalRegisterBtn: "Crie uma conta grátis",
    console: {
      welcome: "Bem-vindo ao console", subtitle: "Todos os condomínios em um só lugar.", back: "Voltar ao site", logout: "Sair",
      dashboard: "Dashboard", comm: "Communication Center", finances: "Finances", residents: "Residents", pool: "Pool / Gym", chats: "Chats", voting: "Voting", files: "File Manager", staff: "Staff", settings: "Settings",
      balance: "Balance", messages: "Mensagens", sms: "SMS", arrears: "Inadimplência", arrearsUnit: "apartamentos", openFaults: "Defeitos abertos", bookingsToday: "Reservas hoje",
      chartTitle: "Mensagens — últimos dias", emailBar: "E-mail", smsBar: "SMS", pushBar: "Notificações", recentPayments: "Pagamentos recentes", paid: "Pago", overdue: "Em atraso", pay: "Pagar (Stripe + PIX)", payDone: "Pagamento salvo.",
      allComm: "Todos os condomínios", oneComm: "Um condomínio", newMessage: "Nova mensagem", subject: "Assunto da mensagem", channel: "Canal", sendMessage: "Enviar mensagem", messageSaved: "Mensagem salva.",
      emailBtn: "E-mail", smsBtn: "SMS", pushBtn: "Notificação", tableSubject: "Assunto", tableChannel: "Canal", tableCommunity: "Condomínio", tableStatus: "Status", sent: "Enviada", draft: "Rascunho",
      unit: "Apartamento", resident: "Morador", balanceCol: "Saldo", status: "Status", action: "Ação",
      addBooking: "Adicionar reserva", bookingSaved: "Reserva salva.", place: "Local", time: "Horário", tasks: "Tarefas", done: "Concluídas", planned: "Planejadas", procedures: "Procedimentos",
      addFile: "Adicionar", scan: "Escanear", open: "Abrir", sign: "Assinar", fileSaved: "Documento salvo.", fileName: "Nome do documento", signed: "Assinado", signDone: "Assinatura salva.",
      roles: "Funções e permissões", board: "Board", security: "Security", accountant: "Accountant", canEdit: "Pode editar", saved: "Salvo.",
      settingsTitle: "Configurações por condomínio", language: "Idioma", payments: "Pagamentos Stripe", lgpd: "LGPD", nbr: "NBR 5674", saveSettings: "Salvar configurações", settingsSaved: "Configurações salvas.",
      residentsTitle: "Moradores", chatsTitle: "Chats", chatsSub: "Escolha um chat e escreva uma mensagem.", votingTitle: "Votações", votingSub: "Vote e veja a ata.", voteBtn: "Votar", voted: "Voto salvo.", voteYes: "A favor", voteNo: "Contra",
      search: "Buscar…", all: "Todas", typeMessage: "Escreva uma mensagem…",
    },
  },
  en: {
    navGallery: "Gallery", navFeatures: "Features", navForWhom: "For whom", navPricing: "Pricing",
    login: "Log in to console", startFree: "Try for free", startFree2: "Start for free", seeDemo: "See demo",
    heroBadge: "AI • 80-90% AUTOMATION", heroNew: "NEW",
    heroTitle: "AI automates up to 90% of the administrator's routine.",
    heroSub: "Notifications, payments, reports, bookings. You have time for what requires expertise.",
    proofItems: ["Notifications 100%", "Payment reminders 100%", "Reports 100%", "Bookings 80%", "Faults 80%"],
    proofNote: "* based on routine operational tasks",
    compareLabel: "Without / With ServiceApp", compareTitle: "Stop firefighting.", compareSub: "AI does 80% of the routine for you. You decide.",
    compareWithoutTitle: "WITHOUT ServiceApp", compareWithTitle: "WITH ServiceApp",
    compareWithoutItems: ["5 staff members answering phones", "Excel", "Paper boletos", "Manual reminders", "WhatsApp chaos"],
    compareWithItems: ["1 staff member supervises, AI does the rest", "Automatic notifications", "Stripe + PIX payments", "Reports generate themselves", "Order instead of chaos"],
    compareCta: "See how it works",
    heroMessages: "messages", heroSms: "SMS", heroPricePer: "/ unit", rating: "communities in 7 countries",
    galleryLabel: "Gallery • Preview", galleryTitle: "See how it looks", gallerySub: "Click a photo to enlarge.", galleryCta: "Explore features", enlarge: "Enlarge",
    galleryItems: [
      { title: "App", desc: "Order Service and building matters on your phone." },
      { title: "Pool — bookings in 1 click", desc: "Bookings, seat limits and cleaning." },
      { title: "Gym — bookings in 1 click", desc: "Hours, schedule and availability." },
      { title: "Community", desc: "Residents, communication and reports." },
    ],
    featLabel: "Product • Features", featTitle: "Everything a community needs", featSub: "Eight modules. No spreadsheets, no paper.",
    featItems: [
      { tag: "Phone", title: "Order Service", desc: "A report reaches the right person. Status is visible at once." },
      { tag: "Payments", title: "Stripe + PIX payments", desc: "Automatic reminders and confirmations." },
      { tag: "Chat", title: "Communication Center", desc: "SMS, email and in-app notifications." },
      { tag: "Bookings", title: "Pool", desc: "Bookings and seat limits in 30 seconds." },
      { tag: "Bookings", title: "Gym", desc: "Bookings, schedule and room availability." },
      { tag: "PDF", title: "Voting", desc: "Online voting + ready-made PDF minutes." },
      { tag: "Documents", title: "File Manager", desc: "Documents, contracts and signatures in one place." },
      { tag: "Reports", title: "Reports", desc: "Finance and reports ready for audit." },
    ],
    forLabel: "For whom", forTitle: "For whom?", forSub: "Everyone sees exactly what they need.",
    forCards: [
      { title: "For the Manager", points: ["Finance and reports", "Voting + PDF", "Payments up to date"] },
      { title: "For the Resident", points: ["Stripe and PIX in the app", "Live reports", "Pool and Gym in 30 seconds"] },
      { title: "For Staff", points: ["Tasks and checklists", "Hours and shifts", "No phone calls or notes"] },
    ],
    forCta: "See how it works",
    howLabel: "How it works", howTitle: "How does it work?", howSub: "Three steps. No paper.",
    howSteps: [
      { title: "Register", desc: "Name, country and email. The console adjusts currency and rules." },
      { title: "Invite", desc: "Send the link. Residents download the app." },
      { title: "Manage", desc: "Payments, tasks and bookings in one view." },
    ],
    exLabel: "Service exchange", exTitle: "Residents help each other", exSub: "Residents can exchange services and find help at any time — without WhatsApp groups.",
    exCards: [
      { title: "Offer a service", desc: "Plumber, cleaning, childcare, tutoring — with resident ratings.", chips: ["Ratings", "Profile", "Services"] },
      { title: "Find help", desc: "Search by category, distance and availability — when you need it.", chips: ["Category", "Distance", "Availability"] },
      { title: "Safely", desc: "Only verified community residents, in-app chat and collaboration history.", chips: ["Verification", "Chat", "History"] },
    ],
    exExamples: "Examples", exList: ["Plumber", "Cleaning", "Childcare", "Tutoring", "Dog", "Repairs"],
    faultLabel: "Faults Report", faultTitle: "Report a fault in 30 seconds. Track the repair live.",
    faultSteps: [
      { title: "Report", desc: "Photo + description in the app." },
      { title: "Assign", desc: "The manager assigns an employee / company." },
      { title: "Repair", desc: "The resident sees status: Received / In progress / Waiting for part." },
      { title: "Done", desc: "SMS / Email / Push notification + rating." },
    ],
    faultExampleLabel: "EXAMPLE FAULT", faultExampleStatus: "In progress", faultExampleTitle: "Leak in the garage — Level -2",
    faultStatus: "Status", faultTech: "Technician", faultEta: "ETA", faultProgress: "REPAIR PROGRESS", faultNote: "The resident sees every step — no calls to the manager.",
    docLabel: "Documents (Digital Archive)", docTitle: "Digital archive. Document delivery for $0.", docSub: "Collect, classify and send documents to residents without limits — in seconds, regardless of file size and type.",
    docCards: [
      { title: "Digital archive", desc: "File Manager, folders, search and e-signature — everything in one place.", chips: ["Folders", "Search", "E-signature"] },
      { title: "Free delivery", desc: "Unlimited, $0 per delivery, with read confirmation.", chips: ["No limit", "$0", "Read confirmation"] },
      { title: "Role-based access", desc: "A resident sees only their documents; manager / accountant / board see theirs.", chips: ["Resident", "Manager", "Accountant"] },
    ],
    saveLabel: "Save Money", saveTitle: "Save time and money. Let AI work for you.",
    saveCards: [
      { title: "Balance Monitoring", desc: "The system monitors each unit’s balance 24h and informs the resident about deadline and debt." },
      { title: "System Notification", desc: "The resident gets info about a new rent, deadline and payment confirmation." },
      { title: "Multilanguage Notification", desc: "AI sends the notification in the language assigned to the resident." },
      { title: "Live access", desc: "The resident has live balance and notifications in the app." },
    ],
    saveBanner: "Fewer calls to the manager. Fewer arrears. More time for what matters.",
    agentLabel: "AI Agent",
    providerTitle: "Are you a service provider?",
    providerText: "Service providers who want to provide services to residents are asked to download and register in the mobile app.",
    providerSub: "Download the ServiceApp mobile app, register as a service provider and receive jobs from residents.",
    providerButton: "Download the mobile app",
    providerNote: "Opens the mobile app page.",
    agentTitle: "Resident asked again? AI Agent handles it for you.",
    agentSub: "A document re-sent in seconds, in the resident’s language. You see what the Agent wants to do before it sends.",
    agentSafety: "The Agent never changes amounts and never issues new charges without the administrator.",
    agentCards: [
      { title: "Resident asks again", desc: "“Please send the March boleto again” — the Agent recognises the request from chat, message or email." },
      { title: "Agent generates and sends", desc: "It takes the document from the system, with the same content as the original, and sends it in the resident’s language." },
      { title: "You only approve (or not at all)", desc: "Financial documents wait for your approval. Rules and notices the Agent sends on its own." },
    ],
    agentStrip: "Boleto • Invoice • Rules • Confirmation • Minutes — again, in seconds, in the resident’s language.",
    agentQueue: "Request queue",
    agentDoneTitle: "What the Agent did",
    agentApproveTitle: "Approve / Undo",
    agentModeFinance: "Financial documents: With approval",
    agentModeDocs: "Rules / notices: Automatic",
    agentModeAuto: "Automatic — Agent sends on its own",
    agentModeApproval: "With approval — Agent asks me first",
    agentApproveBtn: "Approve and send",
    agentEditBtn: "Edit",
    agentRejectBtn: "Reject",
    agentViewDoc: "View document",
    agentViewMsg: "View sent message",
    agentSettingsTitle: "Agent settings",
    agentCanTitle: "What the Agent can do alone",
    agentCanItems: ["Re-send boleto", "Re-send invoice", "Re-send rules", "Re-send payment confirmation", "Re-send minutes"],
    agentCannotTitle: "What it can NOT do alone",
    agentCannotItems: ["Issue a new boleto", "Change an amount", "Forgive a debt", "Change data"],
    agentLimitsTitle: "Limits",
    agentLimitsText: "Max 3 re-sends per day per unit. After 3 attempts, blocked and the administrator is notified.",
    agentAuditTitle: "History / Audit Trail",
    agentToday: "requests handled today",
    agentStepsTitle: "How the Agent works",
    agentLanguageNote: "The Agent replies in the resident’s language.",
    agentStatusDone: "Done",
    agentStatusWaiting: "Waiting for approval",
    agentStatusWorking: "AI Agent handling",
    agentTasks: [
      { resident: "Resident Apt 204", unit: "204", request: "asks again for the March boleto", time: "09:42", status: "Waiting for approval", kind: "Boleto — March", flag: "🇧🇷", langName: "Português", channel: "Email + SMS + Notification", doc: "Boleto — March — Apt 204 • 2ª via / AI-generated copy" },
      { resident: "Apt 110", unit: "110", request: "asks again for the rules", time: "09:18", status: "AI Agent handling", kind: "Rules", flag: "🇵🇱", langName: "Polski", channel: "Email + Notification", doc: "Rules 2025 • 2ª via / AI-generated copy" },
      { resident: "Apt 45", unit: "45", request: "asks for a 2nd copy of the invoice", time: "08:57", status: "Waiting for approval", kind: "Invoice — 2nd copy", flag: "🇬🇧", langName: "English", channel: "Email + SMS", doc: "Invoice — 2nd copy — Apt 45 • 2ª via / AI-generated copy" },
      { resident: "Apt 312", unit: "312", request: "asks for payment confirmation", time: "08:31", status: "Done", kind: "Payment confirmation", flag: "🇪🇸", langName: "Español", channel: "Email + SMS + Notification", doc: "Payment confirmation — Apt 312 • 2ª via / AI-generated copy" },
    ],
    agentDoneItems: ["I generated the March boleto for Apt 204", "I sent the rules by Email + SMS", "I generated a 2nd copy of the invoice and sent a notification"],
    agentSteps: ["The resident writes in Chats / Message / Email: “please send again…”", "The Agent recognises: what? (boleto / invoice / rules / confirmation / minutes), for which period? for which unit?", "The Agent generates the document from the system (it does not invent — it takes it from File Manager / Finances, with the same content as the original, marked “2ª via / AI-generated copy, date”).", "The Agent sends it in the resident’s language (flag per contact) by Email + SMS + Notification — per the resident’s preference.", "The Agent saves to history: what, when, to whom, by which channel, and shows it to the administrator in the log. The resident sees in the app “Handled by AI Agent”."],
    agentAuditItems: ["09:42 — Apt 204 — March boleto — Email + SMS — waiting for administrator approval", "09:18 — Apt 110 — rules — Email + Notification — sent automatically", "08:31 — Apt 312 — payment confirmation — Email + SMS — handled by AI Agent"],
    priceLabel: "Product • Pricing", priceTitle: "Clear pricing. No hidden costs.", pricePlan: "ServiceApp • Standard",
    priceValue: "$ 11", pricePer: "/ unit / month", priceList: ["Unlimited messages", "Stripe and PIX", "Voting and minutes", "Pool and Gym", "File Manager", "Reports"],
    demoTitle: "Try the demo", demoSub: "See a manager’s daily work — without creating an account.", demoNote: "No card • 2 minutes", demoGuarantee: "No card • 2 minutes • $11 / unit",
    authLabel: "Start today", authTitle: "Start today. The console is waiting.", authSub: "Login or community registration in about 2 minutes.",
    loginLabel: "Login", loginTitle: "Log in to console", loginSub: "Return to your console.", email: "Email", password: "Password",
    orContinue: "or continue with", regLabel: "Registration", regTitle: "Create a free account", community: "Community name", country: "Country", consent: "I accept the terms and privacy policy.", afterReg: "After email verification, sign in and continue to the Portal.",
    fillAll: "Fill in all fields and accept consent.", checking: "Checking…", saving: "Saving…", needEmailPass: "Enter email and password.",
    loginNotFound: "No account found for this address. Create an account next to it — it takes about 2 minutes.", loginFound: "Account found. Welcome to the ServiceApp console.", loginError: "Could not check the account. Please try again.",
    regDone: "Account created — welcome to ServiceApp! Community data has been saved.", regError: "Could not save the account. Please try again.",
    footerDesc: "Orders, payments, voting, Pool and Gym bookings — everything in one place.", footerProduct: "Product", footerSupport: "Support", footerLang: "Language", footerSelected: "Selected language:", footerContact: "Contact", footerHow: "How it works",
    modalTitle: "Log in to console", modalSub: "Return to your console or enter as demo.", modalLoginBtn: "Log in", modalNoAccount: "No account? Sign up", modalHasAccount: "Already have an account? Log in",
    modalDemo: "Enter as Demo — Manager", modalDemoHint: "Enter the console with your login.", modalClose: "Close", modalRegisterBtn: "Create a free account",
    console: {
      welcome: "Welcome to the console", subtitle: "All communities in one place.", back: "Back to site", logout: "Log out",
      dashboard: "Dashboard", comm: "Communication Center", finances: "Finances", residents: "Residents", pool: "Pool / Gym", chats: "Chats", voting: "Voting", files: "File Manager", staff: "Staff", settings: "Settings",
      balance: "Balance", messages: "Messages", sms: "SMS", arrears: "Arrears", arrearsUnit: "units", openFaults: "Open faults", bookingsToday: "Bookings today",
      chartTitle: "Messages — last days", emailBar: "Email", smsBar: "SMS", pushBar: "Notifications", recentPayments: "Recent payments", paid: "Paid", overdue: "Overdue", pay: "Pay (Stripe + PIX)", payDone: "Payment saved.",
      allComm: "All communities", oneComm: "One community", newMessage: "New message", subject: "Message subject", channel: "Channel", sendMessage: "Send message", messageSaved: "Message saved.",
      emailBtn: "Email", smsBtn: "SMS", pushBtn: "Notification", tableSubject: "Subject", tableChannel: "Channel", tableCommunity: "Community", tableStatus: "Status", sent: "Sent", draft: "Draft",
      unit: "Unit", resident: "Resident", balanceCol: "Balance", status: "Status", action: "Action",
      addBooking: "Add booking", bookingSaved: "Booking saved.", place: "Place", time: "Time", tasks: "Tasks", done: "Done", planned: "Planned", procedures: "Procedures",
      addFile: "Add", scan: "Scan", open: "Open", sign: "Sign", fileSaved: "Document saved.", fileName: "Document name", signed: "Signed", signDone: "Signature saved.",
      roles: "Roles and permissions", board: "Board", security: "Security", accountant: "Accountant", canEdit: "Can edit", saved: "Saved.",
      settingsTitle: "Settings per community", language: "Language", payments: "Stripe payments", lgpd: "LGPD", nbr: "NBR 5674", saveSettings: "Save settings", settingsSaved: "Settings saved.",
      residentsTitle: "Residents", chatsTitle: "Chats", chatsSub: "Choose a chat and write a message.", votingTitle: "Voting", votingSub: "Vote and see the minutes.", voteBtn: "Vote", voted: "Vote saved.", voteYes: "Yes", voteNo: "No",
      search: "Search…", all: "All", typeMessage: "Write a message…",
    },
  },
  es: {
    navGallery: "Galería", navFeatures: "Funciones", navForWhom: "Para quién", navPricing: "Precios",
    login: "Iniciar sesión", startFree: "Pruébalo gratis", startFree2: "Empieza gratis", seeDemo: "Ver demo",
    heroBadge: "IA • AUTOMATIZACIÓN 80-90%", heroNew: "NUEVO",
    heroTitle: "La IA automatiza hasta el 90% de la rutina del administrador.",
    heroSub: "Notificaciones, pagos, informes, reservas. Tienes tiempo para lo que exige conocimiento.",
    proofItems: ["Notificaciones 100%", "Recordatorios de pago 100%", "Informes 100%", "Reservas 80%", "Averías 80%"],
    proofNote: "* basado en tareas operativas rutinarias",
    compareLabel: "Sin / Con ServiceApp", compareTitle: "Deja de apagar incendios.", compareSub: "La IA hace el 80% de la rutina por ti. Tú decides.",
    compareWithoutTitle: "SIN ServiceApp", compareWithTitle: "CON ServiceApp",
    compareWithoutItems: ["5 empleados contestando teléfonos", "Excel", "Boletos en papel", "Recordatorios manuales", "Caos en WhatsApp"],
    compareWithItems: ["1 empleado supervisa, el resto lo hace la IA", "Notificaciones automáticas", "Pagos Stripe + PIX", "Informes que se generan solos", "Orden en lugar de caos"],
    compareCta: "Ver cómo funciona",
    heroMessages: "mensajes", heroSms: "SMS", heroPricePer: "/ vivienda", rating: "comunidades en 7 países",
    galleryLabel: "Galería • Vista previa", galleryTitle: "Mira cómo se ve", gallerySub: "Haz clic en una foto para ampliarla.", galleryCta: "Conoce las funciones", enlarge: "Ampliar",
    galleryItems: [
      { title: "Aplicación", desc: "Order Service y asuntos del edificio en el móvil." },
      { title: "Pool — reservas en 1 clic", desc: "Reservas, límite de plazas y limpieza." },
      { title: "Gym — reservas en 1 clic", desc: "Horarios, agenda y disponibilidad." },
      { title: "Comunidad", desc: "Residentes, comunicación e incidencias." },
    ],
    featLabel: "Producto • Funciones", featTitle: "Todo lo que necesita la comunidad", featSub: "Ocho módulos. Sin hojas de cálculo, sin papel.",
    featItems: [
      { tag: "Móvil", title: "Order Service", desc: "La incidencia llega a la persona correcta. El estado se ve al instante." },
      { tag: "Pagos", title: "Pagos Stripe + PIX", desc: "Recordatorios y confirmaciones automáticas." },
      { tag: "Chat", title: "Communication Center", desc: "SMS, correo y notificaciones en la app." },
      { tag: "Reservas", title: "Pool", desc: "Reservas y límite de plazas en 30 segundos." },
      { tag: "Reservas", title: "Gym", desc: "Reservas, agenda y disponibilidad de la sala." },
      { tag: "PDF", title: "Votaciones", desc: "Votación online + acta en PDF lista." },
      { tag: "Documentos", title: "File Manager", desc: "Documentos, contratos y firmas en un solo lugar." },
      { tag: "Informes", title: "Informes", desc: "Finanzas e informes listos para auditoría." },
    ],
    forLabel: "Para quién", forTitle: "¿Para quién?", forSub: "Cada uno ve exactamente lo que necesita.",
    forCards: [
      { title: "Para el Administrador", points: ["Finanzas e informes", "Votaciones + PDF", "Pagos al día"] },
      { title: "Para el Residente", points: ["Stripe y PIX en la app", "Incidencias en vivo", "Pool y Gym en 30 segundos"] },
      { title: "Para el Personal", points: ["Tareas y listas", "Horarios y turnos", "Sin llamadas ni notas"] },
    ],
    forCta: "Mira cómo funciona",
    howLabel: "Cómo funciona", howTitle: "¿Cómo funciona?", howSub: "Tres pasos. Sin papel.",
    howSteps: [
      { title: "Regístrate", desc: "Nombre, país y correo. La consola ajusta moneda y normas." },
      { title: "Invita", desc: "Envía el enlace. Los residentes descargan la app." },
      { title: "Gestiona", desc: "Pagos, tareas y reservas en una sola vista." },
    ],
    exLabel: "Intercambio de servicios", exTitle: "Los residentes se ayudan entre sí", exSub: "Los residentes pueden intercambiar servicios y buscar ayuda en cualquier momento — sin grupos de WhatsApp.",
    exCards: [
      { title: "Ofrece un servicio", desc: "Fontanero, limpieza, cuidado, clases — con valoraciones de residentes.", chips: ["Valoraciones", "Perfil", "Servicios"] },
      { title: "Encuentra ayuda", desc: "Busca por categoría, distancia y disponibilidad — cuando la necesites.", chips: ["Categoría", "Distancia", "Disponibilidad"] },
      { title: "Con seguridad", desc: "Solo residentes verificados, chat en la app e historial de colaboración.", chips: ["Verificación", "Chat", "Historial"] },
    ],
    exExamples: "Ejemplos", exList: ["Fontanero", "Limpieza", "Cuidado de niños", "Clases", "Perro", "Reparaciones"],
    faultLabel: "Informe de averías (Faults Report)", faultTitle: "Reporta una avería en 30 segundos. Sigue la reparación en vivo.",
    faultSteps: [
      { title: "Reporta", desc: "Foto + descripción en la app." },
      { title: "Asigna", desc: "El administrador asigna empleado / empresa." },
      { title: "Reparación", desc: "El residente ve el estado: Recibido / En curso / Esperando pieza." },
      { title: "Listo", desc: "Notificación SMS / Correo / Push + valoración." },
    ],
    faultExampleLabel: "AVERÍA DE EJEMPLO", faultExampleStatus: "En curso", faultExampleTitle: "Fuga en el garaje — Nivel -2",
    faultStatus: "Estado", faultTech: "Técnico", faultEta: "ETA", faultProgress: "PROGRESO DE LA REPARACIÓN", faultNote: "El residente ve cada paso — sin llamar al administrador.",
    docLabel: "Documentos (Digital Archive)", docTitle: "Archivo digital. Envío de documentos por $0.", docSub: "Recoge, clasifica y envía documentos a los residentes sin límite — en segundos, sin importar el tamaño ni el tipo de archivo.",
    docCards: [
      { title: "Archivo digital", desc: "File Manager, carpetas, búsqueda y firma electrónica — todo en un solo lugar.", chips: ["Carpetas", "Búsqueda", "Firma electrónica"] },
      { title: "Envío gratuito", desc: "Ilimitado, $0 por envío, con confirmación de lectura.", chips: ["Sin límite", "$0", "Confirmación de lectura"] },
      { title: "Acceso por rol", desc: "El residente ve solo sus documentos; administrador / contable / junta ven los suyos.", chips: ["Residente", "Administrador", "Contable"] },
    ],
    saveLabel: "Save Money", saveTitle: "Ahorra tiempo y dinero. Deja que la IA trabaje por ti.",
    saveCards: [
      { title: "Balance Monitoring", desc: "El sistema controla el saldo de cada vivienda 24h e informa al residente sobre plazo y deuda." },
      { title: "System Notification", desc: "El residente recibe información sobre nuevo alquiler, plazo y confirmación de pago." },
      { title: "Multilanguage Notification", desc: "La IA envía la notificación en el idioma asignado al residente." },
      { title: "Live access", desc: "El residente tiene saldo y notificaciones en vivo en la app." },
    ],
    saveBanner: "Menos llamadas al administrador. Menos morosidad. Más tiempo para lo importante.",
    agentLabel: "Agente IA",
    providerTitle: "¿Eres proveedor de servicios?",
    providerText: "Los proveedores de servicios que quieran prestar servicios a los residentes deben descargar y registrarse en la aplicación móvil.",
    providerSub: "Descarga la aplicación móvil ServiceApp, regístrate como proveedor de servicios y recibe encargos de los residentes.",
    providerButton: "Descargar la aplicación móvil",
    providerNote: "Abre la página de la aplicación móvil.",
    agentTitle: "¿El residente pidió de nuevo? El Agente IA lo resuelve por ti.",
    agentSub: "Reenvío de documento en segundos, en el idioma del residente. Ves lo que el Agente quiere hacer antes de enviar.",
    agentSafety: "El Agente nunca cambia importes y nunca emite nuevos cargos sin el administrador.",
    agentCards: [
      { title: "El residente pide de nuevo", desc: "“Por favor, el boleto de marzo de nuevo” — el Agente reconoce el pedido en el chat, mensaje o correo." },
      { title: "El Agente genera y envía", desc: "Toma el documento del sistema, con el mismo contenido que el original, y lo envía en el idioma del residente." },
      { title: "Tú solo apruebas (o nada)", desc: "Los documentos financieros esperan tu aprobación. El reglamento y los avisos el Agente los envía solo." },
    ],
    agentStrip: "Boleto • Factura • Reglamento • Confirmación • Acta — de nuevo, en segundos, en el idioma del residente.",
    agentQueue: "Cola de solicitudes",
    agentDoneTitle: "Lo que hizo el Agente",
    agentApproveTitle: "Aprobar / Deshacer",
    agentModeFinance: "Documentos financieros: Con aprobación",
    agentModeDocs: "Reglamento / avisos: Automático",
    agentModeAuto: "Automático — el Agente envía solo",
    agentModeApproval: "Con aprobación — el Agente me pregunta primero",
    agentApproveBtn: "Aprobar y enviar",
    agentEditBtn: "Editar",
    agentRejectBtn: "Rechazar",
    agentViewDoc: "Ver documento",
    agentViewMsg: "Ver mensaje enviado",
    agentSettingsTitle: "Ajustes del Agente",
    agentCanTitle: "Lo que el Agente puede solo",
    agentCanItems: ["Reenvío de boleto", "Reenvío de factura", "Reenvío de reglamento", "Reenvío de confirmación de pago", "Reenvío de acta"],
    agentCannotTitle: "Lo que NO puede solo",
    agentCannotItems: ["Emitir un boleto nuevo", "Cambiar un importe", "Condonar una deuda", "Cambiar datos"],
    agentLimitsTitle: "Límites",
    agentLimitsText: "Máx. 3 reenvíos al día por vivienda. Tras 3 intentos, bloqueo y aviso al administrador.",
    agentAuditTitle: "Historial / Audit Trail",
    agentToday: "solicitudes resueltas hoy",
    agentStepsTitle: "Cómo funciona el Agente",
    agentLanguageNote: "El Agente responde en el idioma del residente.",
    agentStatusDone: "Resuelto",
    agentStatusWaiting: "Esperando aprobación",
    agentStatusWorking: "Agente IA resolviendo",
    agentTasks: [
      { resident: "Residente Apto 204", unit: "204", request: "pide de nuevo el boleto de marzo", time: "09:42", status: "Esperando aprobación", kind: "Boleto — marzo", flag: "🇧🇷", langName: "Português", channel: "Correo + SMS + Notificación", doc: "Boleto — marzo — Apto 204 • 2ª via / copia generada por IA" },
      { resident: "Apto 110", unit: "110", request: "pide de nuevo el reglamento", time: "09:18", status: "Agente IA resolviendo", kind: "Reglamento", flag: "🇵🇱", langName: "Polski", channel: "Correo + Notificación", doc: "Reglamento 2025 • 2ª via / copia generada por IA" },
      { resident: "Apto 45", unit: "45", request: "pide la 2ª copia de la factura", time: "08:57", status: "Esperando aprobación", kind: "Factura — 2ª copia", flag: "🇬🇧", langName: "English", channel: "Correo + SMS", doc: "Factura — 2ª copia — Apto 45 • 2ª via / copia generada por IA" },
      { resident: "Apto 312", unit: "312", request: "pide confirmación de pago", time: "08:31", status: "Resuelto", kind: "Confirmación de pago", flag: "🇪🇸", langName: "Español", channel: "Correo + SMS + Notificación", doc: "Confirmación de pago — Apto 312 • 2ª via / copia generada por IA" },
    ],
    agentDoneItems: ["Generé el boleto de marzo para el Apto 204", "Envié el reglamento por correo + SMS", "Generé la 2ª copia de la factura y envié una notificación"],
    agentSteps: ["El residente escribe en Chats / Message / Correo: “por favor, de nuevo…”", "El Agente reconoce: ¿qué? (boleto / factura / reglamento / confirmación / acta), ¿de qué periodo? ¿para qué vivienda?", "El Agente genera el documento del sistema (no inventa — lo toma de File Manager / Finances, con el mismo contenido que el original, con “2ª via / copia generada por IA, fecha”).", "El Agente lo envía en el idioma del residente (bandera por contacto) por Correo + SMS + Notificación — según la preferencia del residente.", "El Agente guarda en el historial: qué, cuándo, a quién, por qué canal, y lo muestra al administrador en el registro. El residente ve en la app “Resuelto por el Agente IA”."],
    agentAuditItems: ["09:42 — Apto 204 — boleto de marzo — Correo + SMS — esperando aprobación del administrador", "09:18 — Apto 110 — reglamento — Correo + Notificación — enviado automáticamente", "08:31 — Apto 312 — confirmación de pago — Correo + SMS — resuelto por el Agente IA"],
    priceLabel: "Producto • Precios", priceTitle: "Precios claros. Sin costes ocultos.", pricePlan: "ServiceApp • Standard",
    priceValue: "$ 11", pricePer: "/ vivienda / mes", priceList: ["Mensajes ilimitados", "Stripe y PIX", "Votaciones y actas", "Pool y Gym", "File Manager", "Informes"],
    demoTitle: "Prueba la demo", demoSub: "Mira el trabajo diario del administrador — sin crear una cuenta.", demoNote: "Sin tarjeta • 2 minutos", demoGuarantee: "Sin tarjeta • 2 minutos • $11 / vivienda",
    authLabel: "Empieza hoy", authTitle: "Empieza hoy. La consola te espera.", authSub: "Inicio de sesión o registro de la comunidad en unos 2 minutos.",
    loginLabel: "Inicio de sesión", loginTitle: "Iniciar sesión", loginSub: "Vuelve a tu consola.", email: "Correo", password: "Contraseña",
    orContinue: "o continúa con", regLabel: "Registro", regTitle: "Crea una cuenta gratis", community: "Nombre de la comunidad", country: "País", consent: "Acepto los términos y la política de privacidad.", afterReg: "Después de verificar el correo, inicia sesión y continúa al Portal.",
    fillAll: "Completa todos los campos y acepta el consentimiento.", checking: "Comprobando…", saving: "Guardando…", needEmailPass: "Escribe correo y contraseña.",
    loginNotFound: "No se encontró ninguna cuenta con esta dirección. Crea una cuenta al lado — tarda unos 2 minutos.", loginFound: "Cuenta encontrada. Bienvenido a la consola de ServiceApp.", loginError: "No se pudo comprobar la cuenta. Inténtalo de nuevo.",
    regDone: "Cuenta creada — ¡bienvenido a ServiceApp! Los datos de la comunidad se guardaron.", regError: "No se pudo guardar la cuenta. Inténtalo de nuevo.",
    footerDesc: "Pedidos, pagos, votaciones, reservas de Pool y Gym — todo en un solo lugar.", footerProduct: "Producto", footerSupport: "Soporte", footerLang: "Idioma", footerSelected: "Idioma seleccionado:", footerContact: "Contacto", footerHow: "Cómo funciona",
    modalTitle: "Iniciar sesión", modalSub: "Vuelve a tu consola o entra como demo.", modalLoginBtn: "Iniciar sesión", modalNoAccount: "¿No tienes cuenta? Regístrate", modalHasAccount: "¿Ya tienes cuenta? Inicia sesión",
    modalDemo: "Entrar como Demo — Administrador", modalDemoHint: "Entra en la consola con tu login.", modalClose: "Cerrar", modalRegisterBtn: "Crea una cuenta gratis",
    console: {
      welcome: "Bienvenido a la consola", subtitle: "Todas las comunidades en un solo lugar.", back: "Volver al sitio", logout: "Cerrar sesión",
      dashboard: "Dashboard", comm: "Communication Center", finances: "Finances", residents: "Residents", pool: "Pool / Gym", chats: "Chats", voting: "Voting", files: "File Manager", staff: "Staff", settings: "Settings",
      balance: "Balance", messages: "Mensajes", sms: "SMS", arrears: "Morosidad", arrearsUnit: "viviendas", openFaults: "Averías abiertas", bookingsToday: "Reservas hoy",
      chartTitle: "Mensajes — últimos días", emailBar: "Correo", smsBar: "SMS", pushBar: "Notificaciones", recentPayments: "Pagos recientes", paid: "Pagado", overdue: "Pendiente", pay: "Pagar (Stripe + PIX)", payDone: "Pago guardado.",
      allComm: "Todas las comunidades", oneComm: "Una comunidad", newMessage: "Nuevo mensaje", subject: "Asunto del mensaje", channel: "Canal", sendMessage: "Enviar mensaje", messageSaved: "Mensaje guardado.",
      emailBtn: "Correo", smsBtn: "SMS", pushBtn: "Notificación", tableSubject: "Asunto", tableChannel: "Canal", tableCommunity: "Comunidad", tableStatus: "Estado", sent: "Enviado", draft: "Borrador",
      unit: "Vivienda", resident: "Residente", balanceCol: "Saldo", status: "Estado", action: "Acción",
      addBooking: "Añadir reserva", bookingSaved: "Reserva guardada.", place: "Lugar", time: "Hora", tasks: "Tareas", done: "Hechas", planned: "Planificadas", procedures: "Procedimientos",
      addFile: "Añadir", scan: "Escanear", open: "Abrir", sign: "Firmar", fileSaved: "Documento guardado.", fileName: "Nombre del documento", signed: "Firmado", signDone: "Firma guardada.",
      roles: "Roles y permisos", board: "Board", security: "Security", accountant: "Accountant", canEdit: "Puede editar", saved: "Guardado.",
      settingsTitle: "Ajustes por comunidad", language: "Idioma", payments: "Pagos Stripe", lgpd: "LGPD", nbr: "NBR 5674", saveSettings: "Guardar ajustes", settingsSaved: "Ajustes guardados.",
      residentsTitle: "Residentes", chatsTitle: "Chats", chatsSub: "Elige un chat y escribe un mensaje.", votingTitle: "Votaciones", votingSub: "Vota y mira el acta.", voteBtn: "Votar", voted: "Voto guardado.", voteYes: "Sí", voteNo: "No",
      search: "Buscar…", all: "Todas", typeMessage: "Escribe un mensaje…",
    },
  },
} as const;

const XT = {
  pl: { reports: "Reports", compliance: "Compliance / LGPD + NBR 5674", migration: "Migration / Import", gym: "Gym", address: "Słoneczna 12, 00-001 Warszawa", income: "Income", expense: "Expense", bills: "Bills", payments: "Payments", invoice: "Dokument faktury", method: "Metoda płatności", savedCard: "Zapisana karta", autoPay: "Płatność automatyczna", limit: "Limit płatności", details: "Szczegóły", expand: "Rozwiń szczegóły", contact: "Kontakt", bulkSend: "Wysyłka masowa", balanceBtn: "Apartment Balance", stats: "Statystyki", block: "Zablokuj termin", blocked: "Zablokowane terminy", tasksDone: "Zadania wykonane", calendar: "Kalendarz rezerwacji", iconSize: "Rozmiar ikon", signaturePos: "Podpis na dokumencie", scanDoc: "Scan Document", addDoc: "Add Document", workHours: "Godziny pracy", access: "Godziny dostępu", audience: "Odbiorca raportu", countryRules: "Przepisy kraju", privacy: "Prywatność: mieszkaniec widzi tylko siebie.", reminders: "Przypomnienia", autoMon: "Automated Monitoring Notification", autoInv: "Automated Invoicing", steps: "Kroki importu", mapping: "Mapowanie", testImport: "Import testowy", runTest: "Uruchom import testowy", newStaff: "Dodaj pracownika", saveStaff: "Zapisz pracownika", staffSaved: "Pracownik zapisany.", testDone: "Import testowy gotowy: 12 rekordów zmapowanych, 0 błędów.", fileSignedAt: "Podpis na dokumencie" },
  pt: { reports: "Reports", compliance: "Compliance / LGPD + NBR 5674", migration: "Migration / Import", gym: "Gym", address: "Rua Słoneczna 12, São Paulo", income: "Income", expense: "Expense", bills: "Bills", payments: "Payments", invoice: "Documento da fatura", method: "Método de pagamento", savedCard: "Cartão salvo", autoPay: "Pagamento automático", limit: "Limite de pagamento", details: "Detalhes", expand: "Expandir detalhes", contact: "Contato", bulkSend: "Envio em massa", balanceBtn: "Apartment Balance", stats: "Estatísticas", block: "Bloquear horário", blocked: "Horários bloqueados", tasksDone: "Tarefas concluídas", calendar: "Calendário de reservas", iconSize: "Tamanho dos ícones", signaturePos: "Assinatura no documento", scanDoc: "Scan Document", addDoc: "Add Document", workHours: "Horário de trabalho", access: "Horário de acesso", audience: "Destinatário do relatório", countryRules: "Regras do país", privacy: "Privacidade: o morador vê apenas a si mesmo.", reminders: "Lembretes", autoMon: "Automated Monitoring Notification", autoInv: "Automated Invoicing", steps: "Etapas da importação", mapping: "Mapeamento", testImport: "Importação de teste", runTest: "Executar importação de teste", newStaff: "Adicionar funcionário", saveStaff: "Salvar funcionário", staffSaved: "Funcionário salvo.", testDone: "Importação de teste pronta: 12 registros mapeados, 0 erros.", fileSignedAt: "Assinatura no documento" },
  en: { reports: "Reports", compliance: "Compliance / LGPD + NBR 5674", migration: "Migration / Import", gym: "Gym", address: "Słoneczna 12, Warsaw", income: "Income", expense: "Expense", bills: "Bills", payments: "Payments", invoice: "Invoice document", method: "Payment method", savedCard: "Saved card", autoPay: "Automatic payment", limit: "Payment limit", details: "Details", expand: "Expand details", contact: "Contact", bulkSend: "Bulk send", balanceBtn: "Apartment Balance", stats: "Statistics", block: "Block slot", blocked: "Blocked slots", tasksDone: "Tasks done", calendar: "Booking calendar", iconSize: "Icon size", signaturePos: "Signature on document", scanDoc: "Scan Document", addDoc: "Add Document", workHours: "Working hours", access: "Access hours", audience: "Report audience", countryRules: "Country rules", privacy: "Privacy: a resident sees only themselves.", reminders: "Reminders", autoMon: "Automated Monitoring Notification", autoInv: "Automated Invoicing", steps: "Import steps", mapping: "Mapping", testImport: "Test import", runTest: "Run test import", newStaff: "Add staff member", saveStaff: "Save staff member", staffSaved: "Staff member saved.", testDone: "Test import ready: 12 records mapped, 0 errors.", fileSignedAt: "Signature on document" },
  es: { reports: "Reports", compliance: "Compliance / LGPD + NBR 5674", migration: "Migration / Import", gym: "Gym", address: "Calle Słoneczna 12, Madrid", income: "Income", expense: "Expense", bills: "Bills", payments: "Payments", invoice: "Documento de factura", method: "Método de pago", savedCard: "Tarjeta guardada", autoPay: "Pago automático", limit: "Límite de pago", details: "Detalles", expand: "Expandir detalles", contact: "Contacto", bulkSend: "Envío masivo", balanceBtn: "Apartment Balance", stats: "Estadísticas", block: "Bloquear horario", blocked: "Horarios bloqueados", tasksDone: "Tareas hechas", calendar: "Calendario de reservas", iconSize: "Tamaño de iconos", signaturePos: "Firma en el documento", scanDoc: "Scan Document", addDoc: "Add Document", workHours: "Horario de trabajo", access: "Horario de acceso", audience: "Destinatario del informe", countryRules: "Normas del país", privacy: "Privacidad: el residente solo se ve a sí mismo.", reminders: "Recordatorios", autoMon: "Automated Monitoring Notification", autoInv: "Automated Invoicing", steps: "Pasos de importación", mapping: "Asignación", testImport: "Importación de prueba", runTest: "Ejecutar importación de prueba", newStaff: "Añadir empleado", saveStaff: "Guardar empleado", staffSaved: "Empleado guardado.", testDone: "Importación de prueba lista: 12 registros asignados, 0 errores.", fileSignedAt: "Firma en el documento" },
} as const;
type GalleryItem = { img: string; title: string; desc: string; target: string; cta: string };
type AgentMode = "auto" | "approval";
type AgentCommunitySettings = { enabled: boolean; modes: { finance: AgentMode; rules: AgentMode; confirmations: AgentMode; announcements: AgentMode }; resend: boolean[]; langMode: "community" | "resident"; channels: { email: boolean; sms: boolean; push: boolean }; quietFrom: string; quietTo: string; limit: number; approver: string };
const AGENT_COMMUNITIES = ["Słoneczna 12", "Parkowa 4", "Edifício Vista Verde", "Condomínio Parque das Flores"];
const DEFAULT_AGENT_COMMUNITY_SETTINGS: AgentCommunitySettings = { enabled: true, modes: { finance: "approval", rules: "auto", confirmations: "approval", announcements: "auto" }, resend: [true, true, true, true, true, true], langMode: "resident", channels: { email: true, sms: true, push: true }, quietFrom: "22:00", quietTo: "08:00", limit: 3, approver: "Zarządca" };
const AGENT_COMMUNITY_STATS: Record<string, { cases: number; hours: number }> = { "Słoneczna 12": { cases: 38, hours: 12 }, "Parkowa 4": { cases: 27, hours: 9 }, "Edifício Vista Verde": { cases: 42, hours: 14 }, "Condomínio Parque das Flores": { cases: 35, hours: 11 } };
const AGENT_COMMUNITY_T = {
  pl: { heroCta: "Poznaj Agenta AI", navAgent: "Agent AI", perTitle: "Agent AI — ustawienia tej wspólnoty", perSub: "Te ustawienia dotyczą TYLKO wybranej wspólnoty. Każda wspólnota ma własnego Agenta.", communityLabel: "Wspólnota:", communityNote: "Ustawienia Agenta AI dotyczą TYLKO tej wspólnoty.", enabled: "Włącz Agenta AI dla tej wspólnoty", enabledOn: "Agent włączony", enabledOff: "Agent wyłączony", modesTitle: "Tryb — osobno dla każdego rodzaju spraw", modeFinance: "Dokumenty finansowe (boleto / faktura)", modeRules: "Regulamin / Protokoły", modeConfirm: "Potwierdzenia płatności", modeAnnounce: "Ogłoszenia", autoLabel: "Automatyczny — wysyła sam", approvalLabel: "Z zatwierdzeniem — pyta administratora", resendTitle: "Co Agent może wysyłać ponownie", resendItems: ["Boleto", "Faktura / 2ª via", "Regulamin", "Potwierdzenie płatności", "Protokół z zebrania", "Zaświadczenie o braku zadłużenia"], neverTitle: "Czego NIGDY nie robi sam", neverItems: ["Zmiana kwoty", "Nowy boleto", "Umorzenie długu", "Zmiana danych mieszkańca"], neverNote: "Te sprawy zawsze trafiają do administratora.", langTitle: "Język Agenta dla tej wspólnoty", langCommunity: "Domyślny język wspólnoty", langResident: "Używaj języka mieszkańca (flaga per kontakt)", channelsTitle: "Kanały dla tej wspólnoty", channelEmail: "Email", channelSms: "SMS", channelPush: "Powiadomienie push", quietLabel: "Godziny ciszy — nie wysyłaj", quietFrom: "od", quietTo: "do", limitTitle: "Limit per wspólnota", limitLabel: "Max ponownych wysłań dziennie na mieszkanie", limitNote: "Po przekroczeniu: powiadom administratora tej wspólnoty.", approverTitle: "Osoba zatwierdzająca dla tej wspólnoty", approverLabel: "Kto zatwierdza w trybie „Z zatwierdzeniem”", previewLabel: "Podgląd", previewCases: "spraw załatwił w tym miesiącu", previewSaved: "zaoszczędził ok.", previewHours: "godzin", saveBtn: "Zapisz ustawienia Agenta dla tej wspólnoty", savedMsg: "Ustawienia Agenta zapisane dla tej wspólnoty.", settingsCardTitle: "Ustawienia per wspólnota", settingsCardDesc: "Każda wspólnota ma własnego Agenta — własne zasady, własny język, własny zatwierdzający.", includedNote: "Agent AI wliczony w cenę R$ 11 / mieszkanie — bez dodatkowych modułów." },
  pt: { heroCta: "Conheça o Agente IA", navAgent: "Agente IA", perTitle: "Agente IA — configurações deste condomínio", perSub: "Estas configurações valem APENAS para o condomínio selecionado. Cada condomínio tem seu próprio Agente.", communityLabel: "Condomínio:", communityNote: "As configurações do Agente IA valem APENAS para este condomínio.", enabled: "Ativar o Agente IA para este condomínio", enabledOn: "Agente ativado", enabledOff: "Agente desativado", modesTitle: "Modo — separado para cada tipo de assunto", modeFinance: "Documentos financeiros (boleto / fatura)", modeRules: "Regulamento / Atas", modeConfirm: "Confirmações de pagamento", modeAnnounce: "Avisos", autoLabel: "Automático — envia sozinho", approvalLabel: "Com aprovação — pergunta ao administrador", resendTitle: "O que o Agente pode reenviar", resendItems: ["Boleto", "Fatura / 2ª via", "Regulamento", "Confirmação de pagamento", "Ata da reunião", "Certidão de ausência de débitos"], neverTitle: "O que NUNCA faz sozinho", neverItems: ["Alterar valor", "Novo boleto", "Perdoar dívida", "Alterar dados do morador"], neverNote: "Esses casos sempre vão para o administrador.", langTitle: "Idioma do Agente para este condomínio", langCommunity: "Idioma padrão do condomínio", langResident: "Usar o idioma do morador (bandeira por contato)", channelsTitle: "Canais para este condomínio", channelEmail: "E-mail", channelSms: "SMS", channelPush: "Notificação push", quietLabel: "Horário de silêncio — não enviar", quietFrom: "de", quietTo: "até", limitTitle: "Limite por condomínio", limitLabel: "Máx. de reenvios por dia por apartamento", limitNote: "Ao exceder: notificar o administrador deste condomínio.", approverTitle: "Aprovador para este condomínio", approverLabel: "Quem aprova no modo „Com aprovação”", previewLabel: "Prévia", previewCases: "casos resolvidos neste mês", previewSaved: "economizou cerca de", previewHours: "horas", saveBtn: "Salvar configurações do Agente para este condomínio", savedMsg: "Configurações do Agente salvas para este condomínio.", settingsCardTitle: "Configurações por condomínio", settingsCardDesc: "Cada condomínio tem seu próprio Agente — regras próprias, idioma próprio, aprovador próprio.", includedNote: "Agente IA incluído no preço R$ 11 / apartamento — sem módulos adicionais." },
  en: { heroCta: "Meet the AI Agent", navAgent: "AI Agent", perTitle: "AI Agent — settings for this community", perSub: "These settings apply ONLY to the selected community. Each community has its own Agent.", communityLabel: "Community:", communityNote: "AI Agent settings apply ONLY to this community.", enabled: "Enable the AI Agent for this community", enabledOn: "Agent enabled", enabledOff: "Agent disabled", modesTitle: "Mode — separately for each type of request", modeFinance: "Financial documents (boleto / invoice)", modeRules: "Rules / Minutes", modeConfirm: "Payment confirmations", modeAnnounce: "Announcements", autoLabel: "Automatic — sends on its own", approvalLabel: "With approval — asks the administrator", resendTitle: "What the Agent may re-send", resendItems: ["Boleto", "Invoice / 2nd copy", "Rules", "Payment confirmation", "Meeting minutes", "Certificate of no outstanding debt"], neverTitle: "What it NEVER does alone", neverItems: ["Change an amount", "New boleto", "Forgive a debt", "Change resident data"], neverNote: "These cases always go to the administrator.", langTitle: "Agent language for this community", langCommunity: "Community default language", langResident: "Use the resident’s language (flag per contact)", channelsTitle: "Channels for this community", channelEmail: "Email", channelSms: "SMS", channelPush: "Push notification", quietLabel: "Quiet hours — do not send", quietFrom: "from", quietTo: "to", limitTitle: "Limit per community", limitLabel: "Max re-sends per day per unit", limitNote: "When exceeded: notify this community’s administrator.", approverTitle: "Approver for this community", approverLabel: "Who approves in “With approval” mode", previewLabel: "Preview", previewCases: "cases handled this month", previewSaved: "saved about", previewHours: "hours", saveBtn: "Save Agent settings for this community", savedMsg: "Agent settings saved for this community.", settingsCardTitle: "Settings per community", settingsCardDesc: "Each community has its own Agent — its own rules, its own language, its own approver.", includedNote: "AI Agent included in the R$ 11 / unit price — no extra modules." },
  es: { heroCta: "Conoce al Agente IA", navAgent: "Agente IA", perTitle: "Agente IA — ajustes de esta comunidad", perSub: "Estos ajustes valen SOLO para la comunidad seleccionada. Cada comunidad tiene su propio Agente.", communityLabel: "Comunidad:", communityNote: "Los ajustes del Agente IA valen SOLO para esta comunidad.", enabled: "Activar el Agente IA para esta comunidad", enabledOn: "Agente activado", enabledOff: "Agente desactivado", modesTitle: "Modo — por separado para cada tipo de asunto", modeFinance: "Documentos financieros (boleto / factura)", modeRules: "Reglamento / Actas", modeConfirm: "Confirmaciones de pago", modeAnnounce: "Anuncios", autoLabel: "Automático — envía solo", approvalLabel: "Con aprobación — pregunta al administrador", resendTitle: "Qué puede reenviar el Agente", resendItems: ["Boleto", "Factura / 2ª copia", "Reglamento", "Confirmación de pago", "Acta de la reunión", "Certificado de no deuda"], neverTitle: "Qué NUNCA hace solo", neverItems: ["Cambiar un importe", "Boleto nuevo", "Condonar una deuda", "Cambiar datos del residente"], neverNote: "Estos casos siempre van al administrador.", langTitle: "Idioma del Agente para esta comunidad", langCommunity: "Idioma predeterminado de la comunidad", langResident: "Usar el idioma del residente (bandera por contacto)", channelsTitle: "Canales para esta comunidad", channelEmail: "Correo", channelSms: "SMS", channelPush: "Notificación push", quietLabel: "Horas de silencio — no enviar", quietFrom: "de", quietTo: "a", limitTitle: "Límite por comunidad", limitLabel: "Máx. reenvíos al día por vivienda", limitNote: "Al superar: avisar al administrador de esta comunidad.", approverTitle: "Aprobador para esta comunidad", approverLabel: "Quién aprueba en modo „Con aprobación”", previewLabel: "Vista previa", previewCases: "casos resueltos este mes", previewSaved: "ahorró unas", previewHours: "horas", saveBtn: "Guardar ajustes del Agente para esta comunidad", savedMsg: "Ajustes del Agente guardados para esta comunidad.", settingsCardTitle: "Ajustes por comunidad", settingsCardDesc: "Cada comunidad tiene su propio Agente — sus propias reglas, su propio idioma, su propio aprobador.", includedNote: "Agente IA incluido en el precio de R$ 11 / vivienda — sin módulos adicionales." },
} as const;

type LegalKey = "terms" | "privacy" | "contact";
const LEGAL = {
  pl: {
    terms: "Regulamin", privacy: "Prywatność", contact: "Kontakt", legal: "Legal", updated: "Ostatnia aktualizacja: grudzień 2026",
    company: "HEXAGON DIGITAL SERVICE DELIVERY LIMITED", address: "Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland",
    email: "office@serviceapp.mobi", phone: "+353 87 788 9225", site: "serviceapp.mobi", hours: "pon.–pt.",
    termsTitle: "Regulamin ServiceApp", termsIntro: "Ten regulamin opisuje zasady korzystania z ServiceApp. Korzystając z aplikacji mieszkańca, portalu zarządcy lub Agenta AI, akceptujesz poniższe zasady. Jeśli czegoś nie rozumiesz, napisz do nas — odpowiemy prostym językiem.",
    termsSections: [
      { h: "1. Kim jesteśmy", ps: ["ServiceApp prowadzi HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Kontakt: office@serviceapp.mobi, tel. +353 87 788 9225, strona: serviceapp.mobi.", "W niniejszym regulaminie „my” oznacza spółkę, „wspólnota” oznacza wspólnotę mieszkaniową korzystającą z usługi, a „użytkownik” oznacza zarządcę, mieszkańca lub osobę obsługi korzystającą z ServiceApp."] },
      { h: "2. Czym jest ServiceApp", ps: ["ServiceApp to aplikacja mieszkańca, portal zarządcy oraz Agent AI. Aplikacja służy do zgłoszeń (Order Service), płatności, rezerwacji Pool i Gym, głosowań, dokumentów i komunikacji. Portal zarządcy służy do zarządzania wspólnotą, finansami, zadaniami i komunikacją.", "Agent AI pomaga w sprawach powtarzalnych, na przykład w ponownym wysłaniu dokumentu. Agent działa według ustawień wspólnoty i zasad opisanych w punkcie 6."] },
      { h: "3. Konto i dostęp", ps: ["Konto zakłada wspólnota lub zarządca. Podawaj prawdziwe dane i nie udostępniaj hasła innym osobom. Za działania wykonane z Twojego konta odpowiada osoba, która ma do niego dostęp.", "Dostęp do poszczególnych funkcji zależy od roli: mieszkaniec widzi tylko swoje sprawy i swoje dokumenty, a zarządca, księgowy i zarząd widzą zakres przypisany do ich roli. Dostęp może zostać ograniczony, gdy konto jest używane niezgodnie z regulaminem."] },
      { h: "4. Zasady korzystania", ps: ["Korzystaj z ServiceApp uczciwie i zgodnie z prawem. Nie wolno nadużywać usługi, omijać zabezpieczeń, zakłócać pracy systemu ani używać ServiceApp do działań niezgodnych z prawem.", "Nie wolno wysyłać treści niezgodnych z prawem, treści obraźliwych, gróźb, spamu ani treści naruszających prawa innych osób. Treści zgłoszone jako niezgodne z prawem możemy usunąć lub ograniczyć ich widoczność, a w poważnych przypadkach ograniczyć dostęp do konta."] },
      { h: "5. Płatności", ps: ["Płatności obsługujemy przez Stripe oraz PIX, a także kartą, Apple Pay i Google Pay, zależnie od kraju i dostępnych metod. Dane płatności przetwarza dostawca płatności; nie przechowujemy pełnych numerów kart w ServiceApp.", "Cena wynosi R$ 11 za mieszkanie miesięcznie, chyba że wspólnota ma inne, wyraźnie uzgodnione warunki. Cena obejmuje dostęp do funkcji opisanych na stronie, w tym Agenta AI. Ewentualne opłaty operatora płatności mogą wynikać z warunków tego operatora."] },
      { h: "6. Agent AI", ps: ["Agent AI może sam ponownie wysyłać dokumenty, które już istnieją w systemie: boleto, fakturę, regulamin, potwierdzenie płatności lub protokół — w języku mieszkańca i kanałami wybranymi dla wspólnoty.", "Agent AI NIGDY sam: nie zmienia kwot, nie wystawia nowych należności, nie umarza długu i nie zmienia danych mieszkańca. Takie sprawy zawsze trafiają do administratora. Agent nie wymyśla treści dokumentu — korzysta z dokumentu z systemu i oznacza ponowne wysłanie jako kopię."] },
      { h: "7. Odpowiedzialność", ps: ["Dokładamy starań, aby ServiceApp działało poprawnie, ale usługa może być chwilowo niedostępna z powodu konserwacji, awarii lub działań operatorów zewnętrznych. Nie odpowiadamy za szkody wynikające z używania ServiceApp niezgodnie z regulaminem.", "Zarządca odpowiada za decyzje podjęte w swojej wspólnocie, w tym za zatwierdzenie dokumentów finansowych i za treści wysyłane do mieszkańców. My odpowiadamy za działanie samej platformy w zakresie przewidzianym prawem."] },
      { h: "8. Zmiany regulaminu", ps: ["Regulamin możemy zmienić, gdy zmieni się prawo, usługa lub sposób jej działania. O istotnej zmianie poinformujemy w aplikacji lub e-mailem z wyprzedzeniem, tak abyś mógł zapoznać się z nową treścią.", "Dalsze korzystanie z ServiceApp po wejściu w życie zmiany oznacza akceptację nowej treści. Jeśli nie akceptujesz zmiany, napisz do nas — pomożemy zamknąć lub przenieść sprawę konta."] },
      { h: "9. Prawo właściwe i kontakt", ps: ["Do regulaminu stosuje się prawo właściwe dla siedziby spółki, z uwzględnieniem obowiązkowych przepisów kraju użytkownika, w tym przepisów konsumenckich, gdy mają zastosowanie.", "Kontakt: HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland, e-mail: office@serviceapp.mobi, tel.: +353 87 788 9225, strona: serviceapp.mobi."] },
    ],
    privacyTitle: "Polityka prywatności ServiceApp", privacyIntro: "Ta polityka wyjaśnia, jakie dane zbieramy, po co je wykorzystujemy i jakie masz prawa. Zbieramy tylko dane potrzebne do działania ServiceApp.",
    privacySections: [
      { h: "1. Administrator danych", ps: ["Administratorem danych jest HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Kontakt w sprawach prywatności: office@serviceapp.mobi.", "Wspólnota, która korzysta z ServiceApp, może występować jako administrator w odniesieniu do danych swoich mieszkańców, a my działamy wtedy jako podmiot przetwarzający na jej polecenie. Zakres ról zależy od umowy i ustawień wspólnoty."] },
      { h: "2. Jakie dane zbieramy", ps: ["Dane konta: imię i nazwisko, adres e-mail, hasło w formie zabezpieczonej, kraj, język oraz nazwa wspólnoty. Dane mieszkania: numer mieszkania, saldo, należności i historia płatności.", "Dane płatności: przetwarzane przez Stripe — my nie przechowujemy pełnych numerów kart. Dane wiadomości: treść wiadomości, kanał, wspólnota i status wysyłki. Logi Agenta AI: co, kiedy, komu i jakim kanałem zostało wysłane oraz czy sprawa czekała na zatwierdzenie."] },
      { h: "3. Po co wykorzystujemy dane", ps: ["Dane wykorzystujemy, aby świadczyć usługę: prowadzić konto, pokazywać saldo i dokumenty, obsługiwać zgłoszenia, rezerwacje i głosowania.", "Dane wykorzystujemy także do powiadomień, obsługi płatności, bezpieczeństwa, wykrywania nadużyć, poprawy działania usługi oraz do odpowiadania na Twoje wiadomości. Nie wykorzystujemy treści Twoich wiadomości do celów niezwiązanych z usługą."] },
      { h: "4. Podstawa prawna / LGPD", ps: ["Dane przetwarzamy, gdy jest to potrzebne do wykonania umowy, do wypełnienia obowiązku prawnego, do ochrony naszych prawnie uzasadnionych interesów, takich jak bezpieczeństwo usługi, albo na podstawie Twojej zgody, gdy zgoda jest wymagana.", "Dla użytkowników w Brazylii stosujemy zasady LGPD, w tym zasady celowości, adekwatności, przejrzystości i bezpieczeństwa. Dla użytkowników w Europie stosujemy zasady RODO / GDPR. W razie wątpliwości napisz do nas: office@serviceapp.mobi."] },
      { h: "5. Udostępnianie", ps: ["Dane udostępniamy wyłącznie podmiotom, które pomagają świadczyć usługę, na przykład Stripe jako procesorowi płatności oraz dostawcom infrastruktury. Podmioty te przetwarzają dane wyłącznie na nasze polecenie i w zakresie potrzebnym do usługi.", "Nie sprzedajemy danych osobowych. Dane możemy ujawnić, gdy wymaga tego prawo lub gdy jest to potrzebne do ochrony bezpieczeństwa użytkowników albo do wyjaśnienia nadużycia."] },
      { h: "6. Przechowywanie i bezpieczeństwo", ps: ["Dane przechowujemy tak długo, jak jest to potrzebne do świadczenia usługi, rozliczeń, spełnienia obowiązków prawnych lub rozpatrzenia reklamacji. Po upływie tego czasu dane usuwamy lub anonimizujemy.", "Stosujemy zabezpieczenia techniczne i organizacyjne, w tym kontrolę dostępu per rola, aby mieszkaniec widział tylko swoje dane. Żadna metoda przesyłu ani przechowywania nie daje pełnej ochrony, dlatego prosimy o dbanie o hasło i nieudostępnianie go innym."] },
      { h: "7. Twoje prawa", ps: ["Masz prawo do dostępu do swoich danych, ich poprawy, usunięcia, ograniczenia przetwarzania, przeniesienia danych oraz sprzeciwu wobec przetwarzania, w zakresie przewidzianym prawem.", "Możesz wycofać zgodę w dowolnym momencie — wycofanie nie wpływa na przetwarzanie sprzed wycofania. Aby skorzystać z praw, napisz na office@serviceapp.mobi. Odpowiemy i poprosimy o potwierdzenie tożsamości, aby nie przekazać danych osobie nieuprawnionej."] },
      { h: "8. Ciasteczka", ps: ["ServiceApp może używać plików cookie i podobnych technologii, aby zapamiętać język, utrzymać sesję i zapewnić bezpieczeństwo. Bez niezbędnych plików usługa może nie działać poprawnie.", "Jeśli w przyszłości dodamy pliki analityczne lub marketingowe, poinformujemy o tym i damy możliwość wyboru. Obecnie nie używamy plików cookie do sprzedaży danych."] },
      { h: "9. Kontakt w sprawach prywatności", ps: ["W sprawach prywatności napisz na office@serviceapp.mobi. Podaj, czego dotyczy sprawa i jaki adres e-mail jest powiązany z kontem, abyśmy mogli ją rozpatrzyć.", "Masz także prawo złożyć skargę do właściwego organu nadzorczego w swoim kraju, jeśli uznasz, że Twoje dane są przetwarzane niezgodnie z prawem."] },
    ],
    contactTitle: "Kontakt", contactIntro: "Napisz do nas — odpowiemy w ciągu 1 dnia roboczego. Formularz zapisuje Twoją wiadomość w bazie aplikacji, abyśmy mogli na nią odpowiedzieć.",
    formName: "Imię i nazwisko", formEmail: "Email", formCommunity: "Wspólnota / Mieszkanie (opcjonalnie)", formTopic: "Temat", formMessage: "Wiadomość", formSend: "Wyślij", formThanks: "Dziękujemy, odpowiemy w ciągu 1 dnia roboczego.", formError: "Nie udało się wysłać wiadomości. Spróbuj ponownie.", formRequired: "Wpisz imię i nazwisko, e-mail oraz wiadomość.",
    topics: ["Płatności", "Agent AI", "Dokumenty", "Błąd", "Inne"],
    emailCard: "Email", phoneCard: "Telefon", addressCard: "Adres", siteCard: "Strona", hoursCard: "Godziny", hoursValue: "pon.–pt.",
    faqTitle: "Częste pytania", faq: [
      { q: "Jak zacząć?", a: "Utwórz konto, podaj nazwę wspólnoty, kraj i e-mail, a następnie zaproś mieszkańców. Konsola dopasuje walutę i podstawowe ustawienia." },
      { q: "Ile kosztuje?", a: "Cena wynosi R$ 11 za mieszkanie miesięcznie. W cenie są wiadomości, płatności, głosowania, rezerwacje, dokumenty oraz Agent AI." },
      { q: "Czy Agent AI zmienia kwoty?", a: "Nie, nigdy. Agent nie zmienia kwot, nie wystawia nowych należności i nie umarza długu. Takie sprawy zawsze trafiają do administratora." },
    ],
    close: "Zamknij", backToSite: "Wróć do strony", savedNote: "Wiadomość została zapisana.",
  },
  pt: {
    terms: "Termos", privacy: "Privacidade", contact: "Contato", legal: "Legal", updated: "Última atualização: dezembro de 2026",
    company: "HEXAGON DIGITAL SERVICE DELIVERY LIMITED", address: "Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland",
    email: "office@serviceapp.mobi", phone: "+353 87 788 9225", site: "serviceapp.mobi", hours: "seg.–sex.",
    termsTitle: "Termos do ServiceApp", termsIntro: "Estes termos descrevem as regras de uso do ServiceApp. Ao usar o app do morador, o portal do síndico ou o Agente IA, você aceita as regras abaixo. Se algo não ficar claro, fale conosco — responderemos em linguagem simples.",
    termsSections: [
      { h: "1. Quem somos", ps: ["O ServiceApp é operado pela HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Contato: office@serviceapp.mobi, tel.: +353 87 788 9225, site: serviceapp.mobi.", "Nestes termos, “nós” é a empresa, “condomínio” é o condomínio que usa o serviço e “usuário” é o síndico, o morador ou o funcionário que usa o ServiceApp."] },
      { h: "2. O que é o ServiceApp", ps: ["O ServiceApp é o app do morador, o portal do síndico e o Agente IA. O app serve para chamados (Order Service), pagamentos, reservas de Pool e Gym, votações, documentos e comunicação. O portal do síndico serve para gerenciar o condomínio, as finanças, as tarefas e a comunicação.", "O Agente IA ajuda em assuntos repetitivos, como reenviar um documento. O Agente segue as configurações do condomínio e as regras do item 6."] },
      { h: "3. Conta e acesso", ps: ["A conta é criada pelo condomínio ou pelo síndico. Informe dados verdadeiros e não compartilhe sua senha. A pessoa com acesso à conta responde pelas ações feitas nela.", "O acesso depende da função: o morador vê apenas seus assuntos e seus documentos; síndico, contador e conselho veem o escopo da sua função. O acesso pode ser limitado quando a conta é usada fora destes termos."] },
      { h: "4. Regras de uso", ps: ["Use o ServiceApp com honestidade e dentro da lei. Não abuse do serviço, não contorne proteções, não atrapalhe o sistema nem use o ServiceApp para atividades ilegais.", "Não envie conteúdo ilegal, ofensivo, ameaças, spam ou conteúdo que viole direitos de outras pessoas. Conteúdo denunciado como ilegal pode ser removido ou ter a visibilidade limitada e, em casos graves, o acesso pode ser limitado."] },
      { h: "5. Pagamentos", ps: ["Os pagamentos passam por Stripe e PIX, além de cartão, Apple Pay e Google Pay, conforme o país e os métodos disponíveis. Os dados de pagamento são processados pelo provedor de pagamento; não guardamos números completos de cartão no ServiceApp.", "O preço é de R$ 11 por apartamento por mês, salvo outras condições claramente acordadas com o condomínio. O preço inclui os recursos descritos no site, incluindo o Agente IA. Taxas do operador de pagamento podem seguir as condições desse operador."] },
      { h: "6. Agente IA", ps: ["O Agente IA pode reenviar sozinho documentos que já existem no sistema: boleto, fatura, regulamento, confirmação de pagamento ou ata — no idioma do morador e pelos canais definidos para o condomínio.", "O Agente IA NUNCA, sozinho: altera valores, emite novas cobranças, perdoa dívidas nem altera dados do morador. Esses casos sempre vão para o administrador. O Agente não inventa o conteúdo do documento — usa o documento do sistema e marca o reenvio como cópia."] },
      { h: "7. Responsabilidade", ps: ["Trabalhamos para que o ServiceApp funcione bem, mas o serviço pode ficar indisponível por manutenção, falha ou ação de operadores externos. Não respondemos por danos do uso do ServiceApp fora destes termos.", "O síndico responde pelas decisões do seu condomínio, incluindo a aprovação de documentos financeiros e os conteúdos enviados aos moradores. Nós respondemos pelo funcionamento da plataforma, nos limites da lei."] },
      { h: "8. Alterações dos termos", ps: ["Podemos alterar os termos quando a lei, o serviço ou o modo de funcionamento mudar. Sobre uma alteração importante, avisaremos no app ou por e-mail com antecedência, para que você leia o novo texto.", "Continuar a usar o ServiceApp após a alteração significa aceitar o novo texto. Se você não aceitar, fale conosco — ajudaremos a encerrar ou encaminhar o caso da conta."] },
      { h: "9. Lei aplicável e contato", ps: ["A estes termos aplica-se a lei da sede da empresa, respeitadas as regras obrigatórias do país do usuário, incluindo regras de consumo quando aplicáveis.", "Contato: HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland, e-mail: office@serviceapp.mobi, tel.: +353 87 788 9225, site: serviceapp.mobi."] },
    ],
    privacyTitle: "Política de Privacidade do ServiceApp", privacyIntro: "Esta política explica quais dados coletamos, para que os usamos e quais são os seus direitos. Coletamos apenas os dados necessários para o ServiceApp funcionar.",
    privacySections: [
      { h: "1. Controlador dos dados", ps: ["O controlador dos dados é a HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Contato sobre privacidade: office@serviceapp.mobi.", "O condomínio que usa o ServiceApp pode atuar como controlador dos dados de seus moradores, e nós atuamos como operador sob suas instruções. Os papéis dependem do contrato e das configurações do condomínio."] },
      { h: "2. Quais dados coletamos", ps: ["Dados da conta: nome, e-mail, senha de forma protegida, país, idioma e nome do condomínio. Dados do apartamento: número, saldo, cobranças e histórico de pagamentos.", "Dados de pagamento: processados pela Stripe — não guardamos números completos de cartão. Dados de mensagens: conteúdo, canal, condomínio e status de envio. Registros do Agente IA: o quê, quando, para quem e por qual canal foi enviado, e se o caso aguardava aprovação."] },
      { h: "3. Para que usamos os dados", ps: ["Usamos os dados para prestar o serviço: manter a conta, mostrar saldo e documentos, atender chamados, reservas e votações.", "Também usamos os dados para notificações, pagamentos, segurança, detecção de abuso, melhoria do serviço e resposta às suas mensagens. Não usamos o conteúdo das suas mensagens para fins alheios ao serviço."] },
      { h: "4. Base legal / LGPD", ps: ["Tratamos dados quando necessário para cumprir o contrato, cumprir uma obrigação legal, proteger nossos interesses legítimos, como a segurança do serviço, ou com o seu consentimento, quando ele for exigido.", "Para usuários no Brasil, seguimos os princípios da LGPD, incluindo finalidade, adequação, transparência e segurança. Para usuários na Europa, seguimos o RGPD / GDPR. Em caso de dúvida, escreva para office@serviceapp.mobi."] },
      { h: "5. Compartilhamento", ps: ["Compartilhamos dados apenas com quem ajuda a prestar o serviço, como a Stripe, como processadora de pagamentos, e provedores de infraestrutura. Eles tratam os dados apenas sob nossas instruções e no necessário para o serviço.", "Não vendemos dados pessoais. Podemos revelar dados quando a lei exigir ou quando for necessário para a segurança dos usuários ou para apurar um abuso."] },
      { h: "6. Armazenamento e segurança", ps: ["Guardamos os dados pelo tempo necessário para prestar o serviço, fazer cobranças, cumprir obrigações legais ou analisar reclamações. Depois desse prazo, excluímos ou anonimizamos os dados.", "Usamos proteções técnicas e organizacionais, incluindo acesso por função, para que o morador veja apenas seus dados. Nenhum método de transmissão ou armazenamento é totalmente seguro; por isso, cuide da sua senha e não a compartilhe."] },
      { h: "7. Seus direitos", ps: ["Você tem direito de acessar seus dados, corrigi-los, excluí-los, limitar o tratamento, portá-los e se opor ao tratamento, nos limites da lei.", "Você pode retirar o consentimento a qualquer momento — a retirada não afeta o tratamento anterior. Para exercer seus direitos, escreva para office@serviceapp.mobi. Responderemos e pediremos confirmação de identidade, para não entregar dados a outra pessoa."] },
      { h: "8. Cookies", ps: ["O ServiceApp pode usar cookies e tecnologias semelhantes para lembrar o idioma, manter a sessão e garantir a segurança. Sem os cookies necessários, o serviço pode não funcionar corretamente.", "Se no futuro adicionarmos cookies analíticos ou de marketing, informaremos e daremos opção de escolha. Atualmente não usamos cookies para vender dados."] },
      { h: "9. Contato sobre privacidade", ps: ["Sobre privacidade, escreva para office@serviceapp.mobi. Informe o assunto e o e-mail ligado à conta, para que possamos analisar o caso.", "Você também tem o direito de apresentar reclamação à autoridade de controle do seu país, se entender que seus dados são tratados fora da lei."] },
    ],
    contactTitle: "Contato", contactIntro: "Fale conosco — responderemos em 1 dia útil. O formulário salva sua mensagem no banco de dados do app, para que possamos respondê-la.",
    formName: "Nome completo", formEmail: "E-mail", formCommunity: "Condomínio / Apartamento (opcional)", formTopic: "Assunto", formMessage: "Mensagem", formSend: "Enviar", formThanks: "Obrigado, responderemos em 1 dia útil.", formError: "Não foi possível enviar a mensagem. Tente novamente.", formRequired: "Informe nome, e-mail e mensagem.",
    topics: ["Pagamentos", "Agente IA", "Documentos", "Erro", "Outros"],
    emailCard: "E-mail", phoneCard: "Telefone", addressCard: "Endereço", siteCard: "Site", hoursCard: "Horário", hoursValue: "seg.–sex.",
    faqTitle: "Perguntas frequentes", faq: [
      { q: "Como começar?", a: "Crie uma conta, informe o nome do condomínio, o país e o e-mail e convide os moradores. O console ajusta a moeda e as configurações básicas." },
      { q: "Quanto custa?", a: "O preço é de R$ 11 por apartamento por mês. Estão incluídos mensagens, pagamentos, votações, reservas, documentos e o Agente IA." },
      { q: "O Agente IA altera valores?", a: "Não, nunca. O Agente não altera valores, não emite novas cobranças e não perdoa dívidas. Esses casos sempre vão para o administrador." },
    ],
    close: "Fechar", backToSite: "Voltar ao site", savedNote: "Mensagem salva.",
  },
  en: {
    terms: "T&C", privacy: "Privacy", contact: "Contact us", legal: "Legal", updated: "Last updated: December 2026",
    company: "HEXAGON DIGITAL SERVICE DELIVERY LIMITED", address: "Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland",
    email: "office@serviceapp.mobi", phone: "+353 87 788 9225", site: "serviceapp.mobi", hours: "Mon–Fri",
    termsTitle: "ServiceApp Terms & Conditions", termsIntro: "These terms describe the rules for using ServiceApp. By using the resident app, the manager portal or the AI Agent, you accept the rules below. If anything is unclear, write to us — we will answer in plain language.",
    termsSections: [
      { h: "1. Who we are", ps: ["ServiceApp is operated by HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Contact: office@serviceapp.mobi, tel. +353 87 788 9225, website: serviceapp.mobi.", "In these terms, “we” means the company, “community” means the housing community using the service, and “user” means a manager, resident or staff member using ServiceApp."] },
      { h: "2. What ServiceApp is", ps: ["ServiceApp is the resident app, the manager portal and the AI Agent. The app is for reports (Order Service), payments, Pool and Gym bookings, voting, documents and communication. The manager portal is for managing the community, finances, tasks and communication.", "The AI Agent helps with repetitive matters, such as re-sending a document. The Agent follows the community’s settings and the rules in section 6."] },
      { h: "3. Account and access", ps: ["An account is created by the community or the manager. Provide true data and do not share your password. The person with access to an account is responsible for actions taken from it.", "Access depends on role: a resident sees only their own matters and documents, while a manager, accountant or board sees the scope assigned to their role. Access may be limited if an account is used against these terms."] },
      { h: "4. Rules of use", ps: ["Use ServiceApp honestly and lawfully. Do not abuse the service, bypass protections, disrupt the system or use ServiceApp for unlawful activity.", "Do not send unlawful content, abusive content, threats, spam or content that violates other people’s rights. Content reported as unlawful may be removed or have its visibility limited, and in serious cases access may be limited."] },
      { h: "5. Payments", ps: ["Payments run through Stripe and PIX, as well as card, Apple Pay and Google Pay, depending on the country and available methods. Payment data is processed by the payment provider; we do not store full card numbers in ServiceApp.", "The price is R$ 11 per unit per month, unless the community has other clearly agreed terms. The price includes the features described on the site, including the AI Agent. Any payment-operator fees may follow that operator’s terms."] },
      { h: "6. AI Agent", ps: ["The AI Agent may re-send documents that already exist in the system on its own: a boleto, invoice, rules, payment confirmation or minutes — in the resident’s language and through the channels chosen for the community.", "The AI Agent NEVER, on its own: changes amounts, issues new charges, forgives a debt or changes resident data. Those matters always go to the administrator. The Agent does not invent document content — it uses the document from the system and marks the re-send as a copy."] },
      { h: "7. Liability", ps: ["We work to keep ServiceApp running well, but the service may be briefly unavailable because of maintenance, failure or external operators. We are not liable for damage from using ServiceApp against these terms.", "The manager is responsible for decisions in their community, including approval of financial documents and content sent to residents. We are responsible for the platform itself, within the limits of the law."] },
      { h: "8. Changes to the terms", ps: ["We may change the terms when the law, the service or how it works changes. For a material change, we will inform you in the app or by email in advance, so you can read the new text.", "Continued use of ServiceApp after a change takes effect means acceptance of the new text. If you do not accept it, write to us — we will help close or route the account matter."] },
      { h: "9. Governing law and contact", ps: ["These terms are governed by the law of the company’s seat, subject to mandatory rules of the user’s country, including consumer rules where they apply.", "Contact: HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland, email: office@serviceapp.mobi, tel.: +353 87 788 9225, website: serviceapp.mobi."] },
    ],
    privacyTitle: "ServiceApp Privacy Policy", privacyIntro: "This policy explains what data we collect, why we use it and what rights you have. We collect only the data needed for ServiceApp to work.",
    privacySections: [
      { h: "1. Data controller", ps: ["The data controller is HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Privacy contact: office@serviceapp.mobi.", "A community using ServiceApp may act as controller for its residents’ data, and we then act as processor on its instructions. The roles depend on the agreement and the community’s settings."] },
      { h: "2. What data we collect", ps: ["Account data: name, email address, password in protected form, country, language and community name. Unit data: unit number, balance, charges and payment history.", "Payment data: processed by Stripe — we do not store full card numbers. Message data: message content, channel, community and sending status. AI Agent logs: what, when, to whom and through which channel was sent, and whether the matter waited for approval."] },
      { h: "3. Why we use data", ps: ["We use data to provide the service: run the account, show balance and documents, handle reports, bookings and voting.", "We also use data for notifications, payments, security, abuse detection, service improvement and answering your messages. We do not use the content of your messages for purposes unrelated to the service."] },
      { h: "4. Legal basis / LGPD", ps: ["We process data when needed to perform the contract, meet a legal duty, protect our legitimate interests, such as service security, or on the basis of your consent, when consent is required.", "For users in Brazil, we follow LGPD principles, including purpose, adequacy, transparency and security. For users in Europe, we follow GDPR principles. If in doubt, write to office@serviceapp.mobi."] },
      { h: "5. Sharing", ps: ["We share data only with parties that help provide the service, for example Stripe as payment processor and infrastructure providers. They process data only on our instructions and as needed for the service.", "We do not sell personal data. We may disclose data when the law requires it, or when needed for user safety or to investigate abuse."] },
      { h: "6. Storage and security", ps: ["We keep data as long as needed to provide the service, settle payments, meet legal duties or handle complaints. After that period, we delete or anonymise the data.", "We use technical and organisational safeguards, including role-based access, so a resident sees only their own data. No transmission or storage method is fully secure, so please keep your password safe and do not share it."] },
      { h: "7. Your rights", ps: ["You have the right to access your data, correct it, delete it, limit processing, port it and object to processing, within the limits of the law.", "You may withdraw consent at any time — withdrawal does not affect processing before withdrawal. To use your rights, write to office@serviceapp.mobi. We will answer and ask for identity confirmation, so we do not hand data to the wrong person."] },
      { h: "8. Cookies", ps: ["ServiceApp may use cookies and similar technologies to remember language, keep the session and keep the service secure. Without necessary cookies, the service may not work correctly.", "If we add analytics or marketing cookies in the future, we will inform you and offer a choice. We currently do not use cookies to sell data."] },
      { h: "9. Privacy contact", ps: ["For privacy matters, write to office@serviceapp.mobi. Tell us what the matter is about and which email address is linked to the account, so we can review it.", "You also have the right to lodge a complaint with the supervisory authority in your country if you believe your data is processed unlawfully."] },
    ],
    contactTitle: "Contact us", contactIntro: "Write to us — we will answer within 1 business day. The form saves your message in the app’s database, so we can answer it.",
    formName: "Full name", formEmail: "Email", formCommunity: "Community / Unit (optional)", formTopic: "Topic", formMessage: "Message", formSend: "Send", formThanks: "Thank you, we will answer within 1 business day.", formError: "Could not send the message. Please try again.", formRequired: "Enter your name, email and message.",
    topics: ["Payments", "AI Agent", "Documents", "Bug", "Other"],
    emailCard: "Email", phoneCard: "Phone", addressCard: "Address", siteCard: "Website", hoursCard: "Hours", hoursValue: "Mon–Fri",
    faqTitle: "Mini FAQ", faq: [
      { q: "How do I start?", a: "Create an account, enter the community name, country and email, then invite residents. The console adjusts currency and basic settings." },
      { q: "How much does it cost?", a: "The price is R$ 11 per unit per month. It includes messages, payments, voting, bookings, documents and the AI Agent." },
      { q: "Does the AI Agent change amounts?", a: "No, never. The Agent does not change amounts, issue new charges or forgive debts. Those matters always go to the administrator." },
    ],
    close: "Close", backToSite: "Back to site", savedNote: "Message saved.",
  },
  es: {
    terms: "Términos", privacy: "Privacidad", contact: "Contacto", legal: "Legal", updated: "Última actualización: diciembre de 2026",
    company: "HEXAGON DIGITAL SERVICE DELIVERY LIMITED", address: "Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland",
    email: "office@serviceapp.mobi", phone: "+353 87 788 9225", site: "serviceapp.mobi", hours: "lun.–vie.",
    termsTitle: "Términos de ServiceApp", termsIntro: "Estos términos describen las reglas de uso de ServiceApp. Al usar la app del residente, el portal del administrador o el Agente IA, aceptas las reglas siguientes. Si algo no queda claro, escríbenos — responderemos en lenguaje sencillo.",
    termsSections: [
      { h: "1. Quiénes somos", ps: ["ServiceApp lo opera HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Contacto: office@serviceapp.mobi, tel.: +353 87 788 9225, sitio: serviceapp.mobi.", "En estos términos, “nosotros” es la empresa, “comunidad” es la comunidad de viviendas que usa el servicio y “usuario” es el administrador, el residente o el personal que usa ServiceApp."] },
      { h: "2. Qué es ServiceApp", ps: ["ServiceApp es la app del residente, el portal del administrador y el Agente IA. La app sirve para incidencias (Order Service), pagos, reservas de Pool y Gym, votaciones, documentos y comunicación. El portal del administrador sirve para gestionar la comunidad, las finanzas, las tareas y la comunicación.", "El Agente IA ayuda en asuntos repetitivos, como reenviar un documento. El Agente sigue la configuración de la comunidad y las reglas del punto 6."] },
      { h: "3. Cuenta y acceso", ps: ["La cuenta la crea la comunidad o el administrador. Indica datos verdaderos y no compartas tu contraseña. La persona con acceso a una cuenta responde por las acciones hechas desde ella.", "El acceso depende del rol: el residente ve solo sus asuntos y sus documentos, mientras que el administrador, el contable y la junta ven el alcance asignado a su rol. El acceso puede limitarse si una cuenta se usa en contra de estos términos."] },
      { h: "4. Reglas de uso", ps: ["Usa ServiceApp con honestidad y dentro de la ley. No abuses del servicio, no eludas protecciones, no perturbes el sistema ni uses ServiceApp para actividades ilegales.", "No envíes contenido ilegal, ofensivo, amenazas, spam ni contenido que viole derechos de otras personas. El contenido denunciado como ilegal puede eliminarse o tener su visibilidad limitada y, en casos graves, el acceso puede limitarse."] },
      { h: "5. Pagos", ps: ["Los pagos se procesan con Stripe y PIX, además de tarjeta, Apple Pay y Google Pay, según el país y los métodos disponibles. Los datos de pago los procesa el proveedor de pago; no guardamos números completos de tarjeta en ServiceApp.", "El precio es de R$ 11 por vivienda al mes, salvo otras condiciones claramente acordadas con la comunidad. El precio incluye las funciones descritas en el sitio, incluido el Agente IA. Las comisiones del operador de pago pueden seguir las condiciones de ese operador."] },
      { h: "6. Agente IA", ps: ["El Agente IA puede reenviar solo documentos que ya existen en el sistema: boleto, factura, reglamento, confirmación de pago o acta — en el idioma del residente y por los canales elegidos para la comunidad.", "El Agente IA NUNCA, solo: cambia importes, emite nuevos cargos, condona una deuda ni cambia datos del residente. Esos casos siempre van al administrador. El Agente no inventa el contenido del documento — usa el documento del sistema y marca el reenvío como copia."] },
      { h: "7. Responsabilidad", ps: ["Trabajamos para que ServiceApp funcione bien, pero el servicio puede no estar disponible por mantenimiento, fallo o acción de operadores externos. No respondemos por daños del uso de ServiceApp en contra de estos términos.", "El administrador responde por las decisiones de su comunidad, incluida la aprobación de documentos financieros y los contenidos enviados a los residentes. Nosotros respondemos por el funcionamiento de la plataforma, dentro de los límites de la ley."] },
      { h: "8. Cambios en los términos", ps: ["Podemos cambiar los términos cuando cambie la ley, el servicio o su funcionamiento. Sobre un cambio importante, avisaremos en la app o por correo con antelación, para que leas el nuevo texto.", "Seguir usando ServiceApp después del cambio significa aceptar el nuevo texto. Si no lo aceptas, escríbenos — ayudaremos a cerrar o derivar el caso de la cuenta."] },
      { h: "9. Ley aplicable y contacto", ps: ["A estos términos se aplica la ley de la sede de la empresa, respetando las normas obligatorias del país del usuario, incluidas las normas de consumo cuando sean aplicables.", "Contacto: HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland, correo: office@serviceapp.mobi, tel.: +353 87 788 9225, sitio: serviceapp.mobi."] },
    ],
    privacyTitle: "Política de privacidad de ServiceApp", privacyIntro: "Esta política explica qué datos recogemos, para qué los usamos y qué derechos tienes. Solo recogemos los datos necesarios para que ServiceApp funcione.",
    privacySections: [
      { h: "1. Responsable de los datos", ps: ["El responsable de los datos es HEXAGON DIGITAL SERVICE DELIVERY LIMITED, Suite 10440, 26/27 Upper Pembroke Street, Dublin 2, D02 X361, Ireland. Contacto sobre privacidad: office@serviceapp.mobi.", "La comunidad que usa ServiceApp puede actuar como responsable de los datos de sus residentes, y nosotros actuamos entonces como encargado siguiendo sus instrucciones. Los roles dependen del contrato y de la configuración de la comunidad."] },
      { h: "2. Qué datos recogemos", ps: ["Datos de la cuenta: nombre, correo, contraseña de forma protegida, país, idioma y nombre de la comunidad. Datos de la vivienda: número, saldo, cargos e historial de pagos.", "Datos de pago: procesados por Stripe — no guardamos números completos de tarjeta. Datos de mensajes: contenido, canal, comunidad y estado de envío. Registros del Agente IA: qué, cuándo, a quién y por qué canal se envió, y si el caso esperaba aprobación."] },
      { h: "3. Para qué usamos los datos", ps: ["Usamos los datos para prestar el servicio: mantener la cuenta, mostrar saldo y documentos, atender incidencias, reservas y votaciones.", "También usamos los datos para notificaciones, pagos, seguridad, detección de abusos, mejora del servicio y respuesta a tus mensajes. No usamos el contenido de tus mensajes para fines ajenos al servicio."] },
      { h: "4. Base legal / LGPD", ps: ["Tratamos datos cuando es necesario para cumplir el contrato, cumplir una obligación legal, proteger nuestros intereses legítimos, como la seguridad del servicio, o con tu consentimiento, cuando se exija.", "Para usuarios en Brasil, seguimos los principios de la LGPD, incluida finalidad, adecuación, transparencia y seguridad. Para usuarios en Europa, seguimos los principios del RGPD / GDPR. En caso de duda, escribe a office@serviceapp.mobi."] },
      { h: "5. Compartir datos", ps: ["Compartimos datos solo con quienes ayudan a prestar el servicio, por ejemplo Stripe como procesador de pagos y proveedores de infraestructura. Solo tratan los datos siguiendo nuestras instrucciones y en lo necesario para el servicio.", "No vendemos datos personales. Podemos revelar datos cuando la ley lo exija o cuando sea necesario para la seguridad de los usuarios o para investigar un abuso."] },
      { h: "6. Conservación y seguridad", ps: ["Guardamos los datos el tiempo necesario para prestar el servicio, liquidar pagos, cumplir obligaciones legales o atender reclamaciones. Después de ese plazo, eliminamos o anonimizamos los datos.", "Usamos protecciones técnicas y organizativas, incluido el acceso por rol, para que el residente vea solo sus datos. Ningún método de transmisión o almacenamiento es totalmente seguro; por eso, cuida tu contraseña y no la compartas."] },
      { h: "7. Tus derechos", ps: ["Tienes derecho a acceder a tus datos, corregirlos, eliminarlos, limitar el tratamiento, portarlos y oponerte al tratamiento, dentro de los límites de la ley.", "Puedes retirar el consentimiento en cualquier momento — la retirada no afecta el tratamiento anterior. Para ejercer tus derechos, escribe a office@serviceapp.mobi. Responderemos y pediremos confirmación de identidad, para no entregar datos a otra persona."] },
      { h: "8. Cookies", ps: ["ServiceApp puede usar cookies y tecnologías similares para recordar el idioma, mantener la sesión y garantizar la seguridad. Sin las cookies necesarias, el servicio puede no funcionar correctamente.", "Si en el futuro añadimos cookies analíticas o de marketing, informaremos y daremos opción de elegir. Actualmente no usamos cookies para vender datos."] },
      { h: "9. Contacto sobre privacidad", ps: ["Sobre privacidad, escribe a office@serviceapp.mobi. Indica de qué trata el caso y qué correo está vinculado a la cuenta, para que podamos revisarlo.", "También tienes derecho a presentar una reclamación ante la autoridad de control de tu país, si consideras que tus datos se tratan fuera de la ley."] },
    ],
    contactTitle: "Contacto", contactIntro: "Escríbenos — responderemos en 1 día laborable. El formulario guarda tu mensaje en la base de datos de la app, para que podamos responderlo.",
    formName: "Nombre completo", formEmail: "Correo", formCommunity: "Comunidad / Vivienda (opcional)", formTopic: "Tema", formMessage: "Mensaje", formSend: "Enviar", formThanks: "Gracias, responderemos en 1 día laborable.", formError: "No se pudo enviar el mensaje. Inténtalo de nuevo.", formRequired: "Escribe tu nombre, correo y mensaje.",
    topics: ["Pagos", "Agente IA", "Documentos", "Error", "Otros"],
    emailCard: "Correo", phoneCard: "Teléfono", addressCard: "Dirección", siteCard: "Sitio", hoursCard: "Horario", hoursValue: "lun.–vie.",
    faqTitle: "Mini FAQ", faq: [
      { q: "¿Cómo empiezo?", a: "Crea una cuenta, indica el nombre de la comunidad, el país y el correo, y luego invita a los residentes. La consola ajusta la moneda y la configuración básica." },
      { q: "¿Cuánto cuesta?", a: "El precio es de R$ 11 por vivienda al mes. Incluye mensajes, pagos, votaciones, reservas, documentos y el Agente IA." },
      { q: "¿El Agente IA cambia importes?", a: "No, nunca. El Agente no cambia importes, no emite nuevos cargos y no condona deudas. Esos casos siempre van al administrador." },
    ],
    close: "Cerrar", backToSite: "Volver al sitio", savedNote: "Mensaje guardado.",
  },
} as const;

type EmailContent = { subject: string; title: string; body: string[]; cta: string; footnote: string };
type EmailTemplate = { id: string; img: "building" | "phone" | "pool" | "gym" | "community"; category: string; content: Record<Lang, EmailContent> };
const EMAIL_UI = {
  pl: { nav: "Szablony emaili", title: "Szablony emaili systemowych", sub: "Szablony w systemie, gotowe do wykorzystania. Podgląd każdego emaila wysyłanego z systemu. Wygląd emaila jest taki sam jak wygląd strony: granat, zdjęcie i jasna stopka.", filterAll: "Wszystkie", preview: "Podgląd", desktop: "Desktop", mobile: "Mobile", viewIn: "Zobacz w języku:", subjectLabel: "Temat:", ctaNote: "Podgląd — ten przycisk nie wysyła emaila.", from: "Od: ServiceApp • office@serviceapp.mobi", detail: "Szczegóły emaila", category: "Kategoria", useTemplate: "Użyj szablonu", templateLoaded: "Szablon wczytany do wiadomości. Nie wysłano — sprawdź treść i wyślij z Communication Center." },
  pt: { nav: "Modelos de e-mail", title: "Modelos de e-mails do sistema", sub: "Modelos no sistema, prontos para uso. Prévia de cada e-mail enviado pelo sistema. A aparência do e-mail é a mesma do site: azul-marinho, foto e rodapé claro.", filterAll: "Todos", preview: "Prévia", desktop: "Desktop", mobile: "Celular", viewIn: "Ver no idioma:", subjectLabel: "Assunto:", ctaNote: "Prévia — este botão não envia e-mail.", from: "De: ServiceApp • office@serviceapp.mobi", detail: "Detalhes do e-mail", category: "Categoria", useTemplate: "Usar modelo", templateLoaded: "Modelo carregado na mensagem. Não enviado — confira o conteúdo e envie pelo Communication Center." },
  en: { nav: "Email templates", title: "System email templates", sub: "Templates in the system, ready to use. Preview of every email sent by the system. The email look matches the site: navy, photo and a light footer.", filterAll: "All", preview: "Preview", desktop: "Desktop", mobile: "Mobile", viewIn: "View in:", subjectLabel: "Subject:", ctaNote: "Preview — this button does not send an email.", from: "From: ServiceApp • office@serviceapp.mobi", detail: "Email details", category: "Category", useTemplate: "Use template", templateLoaded: "Template loaded into the message. Not sent — check the content and send from Communication Center." },
  es: { nav: "Plantillas de correo", title: "Plantillas de correos del sistema", sub: "Plantillas en el sistema, listas para usar. Vista previa de cada correo enviado por el sistema. El correo tiene el mismo estilo del sitio: azul marino, foto y pie claro.", filterAll: "Todos", preview: "Vista previa", desktop: "Escritorio", mobile: "Móvil", viewIn: "Ver en:", subjectLabel: "Asunto:", ctaNote: "Vista previa — este botón no envía el correo.", from: "De: ServiceApp • office@serviceapp.mobi", detail: "Detalles del correo", category: "Categoría", useTemplate: "Usar plantilla", templateLoaded: "Plantilla cargada en el mensaje. No se envió — revisa el contenido y envíalo desde Communication Center." },
} as const;
const LOGIN_T = {
  pl: { invalid: "Nieprawidłowy login lub hasło. Spróbuj ponownie.", attempt: "Próba", of: "z 5", locked: "Za dużo nieudanych prób. Spróbuj za 30 sekund." },
  pt: { invalid: "Login ou senha inválidos. Tente novamente.", attempt: "Tentativa", of: "de 5", locked: "Muitas tentativas falhadas. Tente novamente em 30 segundos." },
  en: { invalid: "Invalid login or password. Please try again.", attempt: "Attempt", of: "of 5", locked: "Too many failed attempts. Try again in 30 seconds." },
  es: { invalid: "Login o contraseña no válidos. Inténtalo de nuevo.", attempt: "Intento", of: "de 5", locked: "Demasiados intentos fallidos. Inténtalo en 30 segundos." },
} as const;
// Yesterday's console is an external app. Its address is not serviceapp.mobi,
// and no other address was supplied with this edit, so the button below
// never links to serviceapp.mobi and never invents a destination.
const YESTERDAY_T = {
  pl: { title: "Konsola Zarządcy Nieruchomości — wersja z wczoraj", same: "To jest ta sama konsola, którą zrobiliśmy wczoraj — nie jest to nowa konsola.", open: "Otwórz Konsolę Zarządcy (wersja z wczoraj)", openNote: "Przycisk ma otwierać wczorajszą konsolę w nowej karcie. Ta strona nie zawiera nowej konsoli i nie prowadzi do serviceapp.mobi.", noUrl: "Adres wczorajszej konsoli nie został podany w tej poprawce, więc przycisk nie prowadzi do serviceapp.mobi ani do żadnego innego adresu.", listTitle: "Co jest w tamtej konsoli:", loggedAs: "Zalogowano jako", back: "Wróć do strony", logout: "Wyloguj", items: ["Dashboard", "Communication Center", "Finanse", "Pool / Gym", "Chats", "Voting", "File Manager", "Staff", "Settings per wspólnota", "Payments per kraj", "Migration", "LGPD / NBR 5674", "Reports", "Video conferences", "Employees", "Agent AI"] },
  pt: { title: "Console do Síndico — versão de ontem", same: "Este é o mesmo console que fizemos ontem — não é um console novo.", open: "Abrir o Console do Síndico (versão de ontem)", openNote: "O botão deve abrir o console de ontem em uma nova aba. Esta página não contém um console novo e não leva ao serviceapp.mobi.", noUrl: "O endereço do console de ontem não foi informado nesta correção, por isso o botão não leva ao serviceapp.mobi nem a outro endereço.", listTitle: "O que está naquele console:", loggedAs: "Conectado como", back: "Voltar ao site", logout: "Sair", items: ["Dashboard", "Communication Center", "Finanças", "Pool / Gym", "Chats", "Voting", "File Manager", "Staff", "Settings por condomínio", "Payments por país", "Migration", "LGPD / NBR 5674", "Reports", "Video conferences", "Employees", "Agent AI"] },
  en: { title: "Property Manager Console — yesterday's version", same: "This is the same console we built yesterday — it is not a new console.", open: "Open Manager Console (yesterday's version)", openNote: "The button should open yesterday's console in a new tab. This page does not contain a new console and does not lead to serviceapp.mobi.", noUrl: "Yesterday's console address was not supplied with this edit, so the button does not lead to serviceapp.mobi or to any other address.", listTitle: "What is in that console:", loggedAs: "Signed in as", back: "Back to site", logout: "Log out", items: ["Dashboard", "Communication Center", "Finances", "Pool / Gym", "Chats", "Voting", "File Manager", "Staff", "Settings per community", "Payments per country", "Migration", "LGPD / NBR 5674", "Reports", "Video conferences", "Employees", "Agent AI"] },
  es: { title: "Consola del Administrador — versión de ayer", same: "Esta es la misma consola que hicimos ayer — no es una consola nueva.", open: "Abrir la Consola del Administrador (versión de ayer)", openNote: "El botón debe abrir la consola de ayer en una pestaña nueva. Esta página no contiene una consola nueva y no lleva a serviceapp.mobi.", noUrl: "La dirección de la consola de ayer no se facilitó en esta corrección, por lo que el botón no lleva a serviceapp.mobi ni a ninguna otra dirección.", listTitle: "Qué hay en esa consola:", loggedAs: "Conectado como", back: "Volver al sitio", logout: "Cerrar sesión", items: ["Dashboard", "Communication Center", "Finanzas", "Pool / Gym", "Chats", "Voting", "File Manager", "Staff", "Settings por comunidad", "Payments por país", "Migration", "LGPD / NBR 5674", "Reports", "Video conferences", "Employees", "Agent AI"] },
} as const;
const REG_POPUP = {
  pl: { title: "W chwili obecnej nie przyjmujemy rejestracji ze względu na przeprowadzane prace modernizacyjne.", sub: "Dziękujemy za zainteresowanie ServiceApp. Zapraszamy wkrótce.", understand: "Rozumiem", close: "Zamknij", contact: "Kontakt: office@serviceapp.mobi" },
  pt: { title: "No momento não estamos aceitando inscrições devido a trabalhos de modernização em andamento.", sub: "Obrigado pelo seu interesse no ServiceApp. Volte em breve.", understand: "Entendi", close: "Fechar", contact: "Contato: office@serviceapp.mobi" },
  en: { title: "We are currently not accepting registrations due to ongoing modernization works.", sub: "Thank you for your interest in ServiceApp. Please come back soon.", understand: "I understand", close: "Close", contact: "Contact: office@serviceapp.mobi" },
  es: { title: "Actualmente no aceptamos registros debido a trabajos de modernización en curso.", sub: "Gracias por tu interés en ServiceApp. Vuelve pronto.", understand: "Entendido", close: "Cerrar", contact: "Contacto: office@serviceapp.mobi" },
} as const;
const EMAIL_TEMPLATES: EmailTemplate[] = [
  { id: "register-confirm", img: "building", category: "Konto", content: {
    pl: { subject: "Potwierdź swoje konto ServiceApp", title: "Potwierdź swoje konto", body: ["Witaj, dziękujemy za rejestrację w ServiceApp.", "Kliknij przycisk poniżej, aby potwierdzić konto i przejść do konsoli. Link jest ważny 24 godziny.", "Jeśli nie zakładałeś konta, zignoruj ten email."], cta: "Potwierdź konto", footnote: "Link ważny 24 h. Jeśli przycisk nie działa, skopiuj link z wiadomości." },
    pt: { subject: "Confirme sua conta ServiceApp", title: "Confirme sua conta", body: ["Olá, obrigado por se cadastrar no ServiceApp.", "Clique no botão abaixo para confirmar sua conta e ir para o console. O link é válido por 24 horas.", "Se você não criou a conta, ignore este e-mail."], cta: "Confirmar conta", footnote: "Link válido por 24 h. Se o botão não funcionar, copie o link da mensagem." },
    en: { subject: "Confirm your ServiceApp account", title: "Confirm your account", body: ["Hello, thank you for registering with ServiceApp.", "Click the button below to confirm your account and go to the console. The link is valid for 24 hours.", "If you did not create the account, ignore this email."], cta: "Confirm account", footnote: "Link valid for 24 h. If the button does not work, copy the link from the message." },
    es: { subject: "Confirma tu cuenta ServiceApp", title: "Confirma tu cuenta", body: ["Hola, gracias por registrarte en ServiceApp.", "Haz clic en el botón de abajo para confirmar tu cuenta e ir a la consola. El enlace es válido 24 horas.", "Si no creaste la cuenta, ignora este correo."], cta: "Confirmar cuenta", footnote: "Enlace válido 24 h. Si el botón no funciona, copia el enlace del mensaje." } } },
  { id: "welcome", img: "community", category: "Konto", content: {
    pl: { subject: "Witaj w ServiceApp — Twoje konto jest aktywne", title: "Witaj w ServiceApp", body: ["Twoje konto zostało potwierdzone i jest aktywne.", "Możesz teraz korzystać z konsoli: płatności, zgłoszenia, rezerwacje Pool i Gym, głosowania i dokumenty.", "Zacznij od zaproszenia mieszkańców do wspólnoty."], cta: "Przejdź do konsoli", footnote: "Ten email został wysłany po potwierdzeniu konta." },
    pt: { subject: "Bem-vindo ao ServiceApp — sua conta está ativa", title: "Bem-vindo ao ServiceApp", body: ["Sua conta foi confirmada e está ativa.", "Agora você pode usar o console: pagamentos, chamados, reservas de Pool e Gym, votações e documentos.", "Comece convidando os moradores do condomínio."], cta: "Ir para o console", footnote: "Este e-mail foi enviado após a confirmação da conta." },
    en: { subject: "Welcome to ServiceApp — your account is active", title: "Welcome to ServiceApp", body: ["Your account has been confirmed and is active.", "You can now use the console: payments, reports, Pool and Gym bookings, voting and documents.", "Start by inviting residents to the community."], cta: "Go to the console", footnote: "This email was sent after account confirmation." },
    es: { subject: "Bienvenido a ServiceApp — tu cuenta está activa", title: "Bienvenido a ServiceApp", body: ["Tu cuenta se ha confirmado y está activa.", "Ahora puedes usar la consola: pagos, incidencias, reservas de Pool y Gym, votaciones y documentos.", "Empieza invitando a los residentes de la comunidad."], cta: "Ir a la consola", footnote: "Este correo se envió tras confirmar la cuenta." } } },
  { id: "password-reset", img: "phone", category: "Konto", content: {
    pl: { subject: "Zresetuj hasło do ServiceApp", title: "Zresetuj hasło", body: ["Otrzymaliśmy prośbę o reset hasła do Twojego konta ServiceApp.", "Kliknij przycisk poniżej i ustaw nowe hasło. Link jest ważny 1 godzinę.", "Jeśli to nie Ty, zignoruj ten email — Twoje hasło pozostanie bez zmian."], cta: "Zresetuj hasło", footnote: "Link ważny 1 h. Nikt z ServiceApp nie prosi o Twoje aktualne hasło." },
    pt: { subject: "Redefina sua senha do ServiceApp", title: "Redefina sua senha", body: ["Recebemos um pedido de redefinição de senha da sua conta ServiceApp.", "Clique no botão abaixo e defina uma nova senha. O link é válido por 1 hora.", "Se não foi você, ignore este e-mail — sua senha continuará a mesma."], cta: "Redefinir senha", footnote: "Link válido por 1 h. Ninguém do ServiceApp pede sua senha atual." },
    en: { subject: "Reset your ServiceApp password", title: "Reset your password", body: ["We received a request to reset the password for your ServiceApp account.", "Click the button below and set a new password. The link is valid for 1 hour.", "If this was not you, ignore this email — your password will stay the same."], cta: "Reset password", footnote: "Link valid for 1 h. Nobody from ServiceApp asks for your current password." },
    es: { subject: "Restablece tu contraseña de ServiceApp", title: "Restablece tu contraseña", body: ["Hemos recibido una solicitud para restablecer la contraseña de tu cuenta ServiceApp.", "Haz clic en el botón de abajo y crea una contraseña nueva. El enlace es válido 1 hora.", "Si no fuiste tú, ignora este correo — tu contraseña seguirá igual."], cta: "Restablecer contraseña", footnote: "Enlace válido 1 h. Nadie de ServiceApp te pedirá tu contraseña actual." } } },
  { id: "password-changed", img: "phone", category: "Konto", content: {
    pl: { subject: "Twoje hasło zostało zmienione", title: "Hasło zmienione", body: ["Twoje hasło do ServiceApp zostało zmienione.", "Jeśli to Ty zmieniłeś hasło, nie musisz nic robić. Przy kolejnym logowaniu użyj nowego hasła.", "Jeśli to nie Ty, skontaktuj się z nami: office@serviceapp.mobi."], cta: "Zaloguj do konsoli", footnote: "Email potwierdzający zmianę hasła — wysłany dla bezpieczeństwa konta." },
    pt: { subject: "Sua senha foi alterada", title: "Senha alterada", body: ["A senha da sua conta ServiceApp foi alterada.", "Se foi você quem alterou a senha, não precisa fazer nada. No próximo login, use a nova senha.", "Se não foi você, fale conosco: office@serviceapp.mobi."], cta: "Entrar no console", footnote: "E-mail de confirmação da alteração de senha — enviado para a segurança da conta." },
    en: { subject: "Your password has been changed", title: "Password changed", body: ["Your ServiceApp password has been changed.", "If you changed the password, you do not need to do anything. Use the new password at your next login.", "If this was not you, contact us: office@serviceapp.mobi."], cta: "Log in to the console", footnote: "Password-change confirmation email — sent for account security." },
    es: { subject: "Tu contraseña se ha cambiado", title: "Contraseña cambiada", body: ["Tu contraseña de ServiceApp se ha cambiado.", "Si fuiste tú quien la cambió, no tienes que hacer nada. En el próximo inicio de sesión usa la contraseña nueva.", "Si no fuiste tú, escríbenos: office@serviceapp.mobi."], cta: "Iniciar sesión", footnote: "Correo de confirmación del cambio de contraseña — enviado por la seguridad de la cuenta." } } },
  { id: "new-payment", img: "building", category: "Płatności", content: {
    pl: { subject: "Nowy boleto do zapłaty — ServiceApp", title: "Nowa płatność do zapłaty", body: ["Wystawiono nową płatność dla Twojego mieszkania: kwota R$ 420, termin 10.06.", "Możesz zapłacić kartą, przez Stripe albo PIX — bezpośrednio w aplikacji.", "Po opłaceniu otrzymasz potwierdzenie płatności w tym samym miejscu."], cta: "Zapłać (Stripe + PIX)", footnote: "Kwota: R$ 420 • Termin: 10.06 • Mieszkanie: 12A • Wspólnota: Słoneczna 12." },
    pt: { subject: "Novo boleto para pagar — ServiceApp", title: "Novo pagamento a pagar", body: ["Foi emitido um novo pagamento para o seu apartamento: valor R$ 420, vencimento 10/06.", "Você pode pagar com cartão, via Stripe ou PIX — direto no app.", "Após o pagamento, você receberá a confirmação no mesmo lugar."], cta: "Pagar (Stripe + PIX)", footnote: "Valor: R$ 420 • Vencimento: 10/06 • Apartamento: 12A • Condomínio: Słoneczna 12." },
    en: { subject: "New boleto to pay — ServiceApp", title: "New payment to pay", body: ["A new payment was issued for your unit: amount $420, due date 10 June.", "You can pay by card, via Stripe or PIX — directly in the app.", "After payment you will receive the payment confirmation in the same place."], cta: "Pay (Stripe + PIX)", footnote: "Amount: $420 • Due: 10 June • Unit: 12A • Community: Słoneczna 12." },
    es: { subject: "Nuevo boleto por pagar — ServiceApp", title: "Nuevo pago pendiente", body: ["Se ha emitido un pago nuevo para tu vivienda: importe $420, vencimiento 10/06.", "Puedes pagar con tarjeta, por Stripe o PIX — directamente en la app.", "Tras el pago recibirás la confirmación en el mismo lugar."], cta: "Pagar (Stripe + PIX)", footnote: "Importe: $420 • Vencimiento: 10/06 • Vivienda: 12A • Comunidad: Słoneczna 12." } } },
  { id: "payment-confirmed", img: "community", category: "Płatności", content: {
    pl: { subject: "Otrzymaliśmy Twoją płatność", title: "Płatność potwierdzona", body: ["Otrzymaliśmy Twoją płatność. Dziękujemy.", "Kwota: R$ 420. Twoje saldo po płatności: R$ 0. Termin: 10.06.", "Potwierdzenie znajdziesz w aplikacji, w zakładce Finanse."], cta: "Zobacz potwierdzenie", footnote: "Kwota: R$ 420 • Saldo: R$ 0 • Mieszkanie: 12A." },
    pt: { subject: "Recebemos o seu pagamento", title: "Pagamento confirmado", body: ["Recebemos o seu pagamento. Obrigado.", "Valor: R$ 420. Seu saldo após o pagamento: R$ 0. Vencimento: 10/06.", "A confirmação está no app, na aba Finanças."], cta: "Ver confirmação", footnote: "Valor: R$ 420 • Saldo: R$ 0 • Apartamento: 12A." },
    en: { subject: "We received your payment", title: "Payment confirmed", body: ["We received your payment. Thank you.", "Amount: $420. Your balance after payment: $0. Due date: 10 June.", "You can find the confirmation in the app, in Finances."], cta: "View confirmation", footnote: "Amount: $420 • Balance: $0 • Unit: 12A." },
    es: { subject: "Hemos recibido tu pago", title: "Pago confirmado", body: ["Hemos recibido tu pago. Gracias.", "Importe: $420. Tu saldo tras el pago: $0. Vencimiento: 10/06.", "La confirmación está en la app, en Finanzas."], cta: "Ver confirmación", footnote: "Importe: $420 • Saldo: $0 • Vivienda: 12A." } } },
  { id: "payment-reminder", img: "building", category: "Płatności", content: {
    pl: { subject: "Przypomnienie o płatności — ServiceApp", title: "Przypomnienie o płatności", body: ["Przypominamy o płatności: kwota R$ 420. Do terminu zostały 3 dni (termin: 10.06).", "Jeśli termin już minął, ureguluj płatność jak najszybciej — saldo mieszkania jest widoczne w aplikacji.", "Jeśli już zapłaciłeś, zignoruj tę wiadomość."], cta: "Zapłać (Stripe + PIX)", footnote: "Przypomnienie wysyłane 3 dni przed terminem oraz po terminie. Kwota: R$ 420." },
    pt: { subject: "Lembrete de pagamento — ServiceApp", title: "Lembrete de pagamento", body: ["Lembramos do pagamento: valor R$ 420. Faltam 3 dias para o vencimento (vencimento: 10/06).", "Se o vencimento já passou, pague o quanto antes — o saldo do apartamento está no app.", "Se você já pagou, ignore esta mensagem."], cta: "Pagar (Stripe + PIX)", footnote: "Lembrete enviado 3 dias antes do vencimento e após o vencimento. Valor: R$ 420." },
    en: { subject: "Payment reminder — ServiceApp", title: "Payment reminder", body: ["Reminder about your payment: amount $420. There are 3 days left until the due date (due date: 10 June).", "If the due date has already passed, please pay as soon as possible — the unit balance is visible in the app.", "If you have already paid, ignore this message."], cta: "Pay (Stripe + PIX)", footnote: "Reminder sent 3 days before the due date and after the due date. Amount: $420." },
    es: { subject: "Recordatorio de pago — ServiceApp", title: "Recordatorio de pago", body: ["Te recordamos el pago: importe $420. Quedan 3 días para el vencimiento (vencimiento: 10/06).", "Si el vencimiento ya pasó, paga cuanto antes — el saldo de la vivienda se ve en la app.", "Si ya pagaste, ignora este mensaje."], cta: "Pagar (Stripe + PIX)", footnote: "Recordatorio enviado 3 días antes del vencimiento y tras el vencimiento. Importe: $420." } } },
  { id: "new-document", img: "phone", category: "Dokumenty", content: {
    pl: { subject: "Nowy dokument do pobrania / do podpisania", title: "Nowy dokument", body: ["Dodano nowy dokument: Regulamin 2025.pdf.", "Dokument jest gotowy do pobrania, a jeśli wymaga podpisu — do podpisania w aplikacji.", "Mieszkaniec widzi tylko swoje dokumenty."], cta: "Zobacz dokument", footnote: "Dokument: Regulamin 2025.pdf • Wspólnota: Słoneczna 12." },
    pt: { subject: "Novo documento para baixar / assinar", title: "Novo documento", body: ["Foi adicionado um novo documento: Regulamento 2025.pdf.", "O documento está pronto para baixar e, se exigir assinatura, para assinar no app.", "O morador vê apenas os seus documentos."], cta: "Ver documento", footnote: "Documento: Regulamento 2025.pdf • Condomínio: Słoneczna 12." },
    en: { subject: "New document to download / to sign", title: "New document", body: ["A new document was added: Rules 2025.pdf.", "The document is ready to download and, if it needs a signature, to sign in the app.", "A resident sees only their own documents."], cta: "View document", footnote: "Document: Rules 2025.pdf • Community: Słoneczna 12." },
    es: { subject: "Nuevo documento para descargar / firmar", title: "Nuevo documento", body: ["Se ha añadido un documento nuevo: Reglamento 2025.pdf.", "El documento está listo para descargar y, si requiere firma, para firmar en la app.", "El residente solo ve sus documentos."], cta: "Ver documento", footnote: "Documento: Reglamento 2025.pdf • Comunidad: Słoneczna 12." } } },
  { id: "invitation", img: "community", category: "Wspólnota", content: {
    pl: { subject: "Zostałeś zaproszony do wspólnoty", title: "Zaproszenie do wspólnoty", body: ["Zostałeś zaproszony do wspólnoty Słoneczna 12.", "Dołącz do aplikacji ServiceApp, aby płacić, zgłaszać usterki i rezerwować Pool oraz Gym.", "Zaproszenie wysłał zarządca wspólnoty."], cta: "Dołącz do wspólnoty", footnote: "Wspólnota: Słoneczna 12 • Jeśli nie znasz tej wspólnoty, zignoruj zaproszenie." },
    pt: { subject: "Você foi convidado para o condomínio", title: "Convite para o condomínio", body: ["Você foi convidado para o condomínio Słoneczna 12.", "Entre no app ServiceApp para pagar, reportar defeitos e reservar Pool e Gym.", "O convite foi enviado pelo síndico do condomínio."], cta: "Entrar no condomínio", footnote: "Condomínio: Słoneczna 12 • Se você não conhece este condomínio, ignore o convite." },
    en: { subject: "You have been invited to the community", title: "Invitation to the community", body: ["You have been invited to the community Słoneczna 12.", "Join the ServiceApp app to pay, report faults and book Pool and Gym.", "The invitation was sent by the community manager."], cta: "Join the community", footnote: "Community: Słoneczna 12 • If you do not know this community, ignore the invitation." },
    es: { subject: "Te han invitado a la comunidad", title: "Invitación a la comunidad", body: ["Te han invitado a la comunidad Słoneczna 12.", "Únete a la app ServiceApp para pagar, reportar averías y reservar Pool y Gym.", "La invitación la envió el administrador de la comunidad."], cta: "Unirme a la comunidad", footnote: "Comunidad: Słoneczna 12 • Si no conoces esta comunidad, ignora la invitación." } } },
  { id: "agent-resent", img: "phone", category: "Agent AI", content: {
    pl: { subject: "Agent AI wysłał Ci ponownie dokument", title: "Agent AI załatwił sprawę", body: ["Agent AI wysłał Ci ponownie dokument: Boleto — marzec — Apto 204.", "To ta sama treść co oryginał, z dopiskiem „2ª via / kopia wygenerowana przez AI”.", "Dokument znajdziesz w aplikacji oraz w załączniku do tej wiadomości."], cta: "Zobacz dokument", footnote: "Wysłano ponownie: Boleto — marzec • Kanał: Email + SMS + Powiadomienie." },
    pt: { subject: "O Agente IA reenviou um documento para você", title: "O Agente IA resolveu o caso", body: ["O Agente IA reenviou um documento para você: Boleto — março — Apto 204.", "É o mesmo conteúdo do original, com a marca “2ª via / cópia gerada por IA”.", "O documento está no app e no anexo desta mensagem."], cta: "Ver documento", footnote: "Reenviado: Boleto — março • Canal: E-mail + SMS + Notificação." },
    en: { subject: "AI Agent re-sent a document to you", title: "AI Agent handled the request", body: ["The AI Agent re-sent a document to you: Boleto — March — Apt 204.", "It is the same content as the original, marked “2ª via / AI-generated copy”.", "You can find the document in the app and in the attachment to this message."], cta: "View document", footnote: "Re-sent: Boleto — March • Channel: Email + SMS + Notification." },
    es: { subject: "El Agente IA te ha reenviado un documento", title: "El Agente IA resolvió el caso", body: ["El Agente IA te ha reenviado un documento: Boleto — marzo — Apto 204.", "Es el mismo contenido que el original, con la marca “2ª via / copia generada por IA”.", "El documento está en la app y en el adjunto de este correo."], cta: "Ver documento", footnote: "Reenviado: Boleto — marzo • Canal: Correo + SMS + Notificación." } } },
  { id: "fault-status", img: "pool", category: "Usterki", content: {
    pl: { subject: "Status usterki zmieniony — ServiceApp", title: "Status usterki zmieniony", body: ["Status Twojego zgłoszenia zmienił się na: W trakcie.", "Zgłoszenie: Wyciek w garażu — Poziom -2. Technik: Hydraulik. Kolejne etapy: Przyjęte / W trakcie / Gotowe.", "Gdy naprawa się zakończy, otrzymasz powiadomienie i prośbę o ocenę."], cta: "Zobacz zgłoszenie", footnote: "Etapy statusu: Przyjęte • W trakcie • Gotowe. Zgłoszenie: garaż, poziom -2." },
    pt: { subject: "Status do defeito alterado — ServiceApp", title: "Status do defeito alterado", body: ["O status do seu chamado mudou para: Em andamento.", "Chamado: Vazamento na garagem — Nível -2. Técnico: Encanador. Próximas etapas: Recebido / Em andamento / Pronto.", "Quando o reparo terminar, você receberá uma notificação e um pedido de avaliação."], cta: "Ver chamado", footnote: "Etapas do status: Recebido • Em andamento • Pronto. Chamado: garagem, nível -2." },
    en: { subject: "Fault status changed — ServiceApp", title: "Fault status changed", body: ["The status of your report changed to: In progress.", "Report: Leak in the garage — Level -2. Technician: Plumber. Next steps: Received / In progress / Done.", "When the repair is finished, you will receive a notification and a rating request."], cta: "View report", footnote: "Status steps: Received • In progress • Done. Report: garage, level -2." },
    es: { subject: "Estado de la avería cambiado — ServiceApp", title: "Estado de la avería cambiado", body: ["El estado de tu incidencia cambió a: En curso.", "Incidencia: Fuga en el garaje — Nivel -2. Técnico: Fontanero. Próximos pasos: Recibido / En curso / Listo.", "Cuando termine la reparación recibirás una notificación y una petición de valoración."], cta: "Ver incidencia", footnote: "Pasos del estado: Recibido • En curso • Listo. Incidencia: garaje, nivel -2." } } },
];
function EmailTemplates({ lang, onLegal, onUseTemplate }: { lang: Lang; onLegal: (k: LegalKey) => void; onUseTemplate?: (tpl: EmailTemplate, content: EmailContent) => void }) {
  const ui = EMAIL_UI[lang];
  const [filter, setFilter] = useState("all");
  const [perLang, setPerLang] = useState<Record<string, Lang>>({});
  const [perView, setPerView] = useState<Record<string, "desktop" | "mobile">>({});
  const [ctaClicked, setCtaClicked] = useState<Record<string, boolean>>({});
  const imgs = { building: buildingImg, phone: phoneImg, pool: poolImg, gym: gymImg, community: communityImg };
  const cats = ["all", ...Array.from(new Set(EMAIL_TEMPLATES.map((e) => e.category)))];
  const shown = EMAIL_TEMPLATES.filter((e) => filter === "all" || e.category === filter);
  return (<div><div className="flex flex-wrap gap-2" role="group" aria-label={ui.filterAll}>{cats.map((c) => (<button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c} className={`rounded-full px-4 py-2.5 text-sm font-bold ${filter === c ? "bg-[var(--navy)] text-white" : "bg-white text-slate-700 shadow-sm"}`}>{c === "all" ? ui.filterAll : c}</button>))}</div><div className="mt-6 grid items-start gap-5 lg:grid-cols-2">{shown.map((tpl) => { const l = perLang[tpl.id] || lang; const c = tpl.content[l]; const v = perView[tpl.id] || "desktop"; return (<article key={tpl.id} className="overflow-hidden rounded-[24px] border border-slate-100 bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)]"><div className="border-b border-slate-100 bg-[#F6F8FB] px-5 py-4"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-slate-500">{ui.preview} • {tpl.category}</p><h3 className="mt-1.5 text-lg font-extrabold leading-snug text-[var(--navy)] [overflow-wrap:anywhere]">{c.title}</h3><p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]"><b>{ui.subjectLabel}</b> {c.subject}</p><p className="mt-1 text-xs font-semibold text-slate-500">{ui.from}</p></div><div className="p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-1.5" role="group" aria-label={ui.viewIn}>{(LANGS as { id: Lang; flag: string; name: string }[]).map((x) => (<button key={x.id} onClick={() => setPerLang((p) => ({ ...p, [tpl.id]: x.id }))} aria-pressed={l === x.id} className={`rounded-lg px-2.5 py-2 text-xs font-bold ${l === x.id ? "bg-[var(--navy)] text-white" : "bg-slate-100 text-slate-700"}`}>{x.flag} {x.id.toUpperCase()}</button>))}</div><div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label={ui.preview}><button onClick={() => setPerView((p) => ({ ...p, [tpl.id]: "desktop" }))} aria-pressed={v === "desktop"} className={`rounded-lg px-3 py-2 text-xs font-bold ${v === "desktop" ? "bg-white shadow" : "text-slate-600"}`}>{ui.desktop}</button><button onClick={() => setPerView((p) => ({ ...p, [tpl.id]: "mobile" }))} aria-pressed={v === "mobile"} className={`rounded-lg px-3 py-2 text-xs font-bold ${v === "mobile" ? "bg-white shadow" : "text-slate-600"}`}>{ui.mobile}</button></div></div><div className={`mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${v === "mobile" ? "mx-auto max-w-[360px]" : "w-full"}`}><div className="bg-[var(--navy)] px-5 py-4 text-white"><p className="flex items-center gap-2 text-xl font-extrabold"><img src={logoImg} alt="ServiceApp" className="h-8 w-8 rounded-lg object-cover" />ServiceApp</p></div><div role="img" aria-label={c.title} className="h-36 w-full bg-cover bg-center sm:h-44" style={{ backgroundImage: `url(${imgs[tpl.img]})`, backgroundPosition: tpl.id.length % 3 === 0 ? "center top" : tpl.id.length % 3 === 1 ? "center" : "center bottom" }} /><div className="px-5 py-5"><h4 className="text-xl font-extrabold leading-snug text-[var(--navy)] [overflow-wrap:anywhere]">{c.title}</h4>{c.body.map((p, i) => (<p key={i} className="mt-2.5 text-[15px] leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{p}</p>))}<button type="button" onClick={() => setCtaClicked((p) => ({ ...p, [tpl.id]: !p[tpl.id] }))} className="mt-4 w-full rounded-xl bg-[var(--navy)] px-5 py-3.5 text-sm font-bold text-white">{c.cta}</button>{onUseTemplate && <button type="button" onClick={() => onUseTemplate(tpl, c)} className="mt-2.5 w-full rounded-xl border-2 border-[var(--blue)] bg-white px-5 py-3.5 text-sm font-bold text-[var(--blue)]">{ui.useTemplate}</button>}{ctaClicked[tpl.id] && <p role="status" className="mt-2.5 rounded-xl bg-[#EFF4FF] px-3 py-2.5 text-xs font-bold text-[var(--navy)]">{ui.ctaNote}</p>}<p className="mt-3 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-xs leading-relaxed text-slate-500 [overflow-wrap:anywhere]">{c.footnote}</p></div><div className="bg-[#F6F8FB] px-5 py-4 text-center text-[11px] leading-relaxed text-slate-500"><p className="font-bold text-slate-600 [overflow-wrap:anywhere]">HEXAGON DIGITAL SERVICE DELIVERY LIMITED • Dublin</p><p className="mt-1 [overflow-wrap:anywhere]">office@serviceapp.mobi • +353 87 788 9225</p><p className="mt-1.5 flex flex-wrap justify-center gap-2 font-bold text-[var(--blue)]"><button onClick={() => onLegal("terms")}>T&amp;C</button><span aria-hidden="true">•</span><button onClick={() => onLegal("privacy")}>Privacy</button><span aria-hidden="true">•</span><button onClick={() => onLegal("contact")}>Contact us</button></p></div></div><p className="mt-3 px-1 text-xs font-bold text-slate-500">{ui.detail}: {ui.viewIn} {l.toUpperCase()} • {v === "mobile" ? ui.mobile : ui.desktop}</p></div></article>); })}</div></div>);
}
function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold: 0.12 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`${className} transition-all duration-700 ease-out ${visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}>{children}</div>;
}
function SectionLabel({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return <p className={`text-[12px] font-extrabold uppercase tracking-[0.22em] ${dark ? "text-sky-300" : "text-[var(--blue)]"}`}>{children}</p>;
}

const CITIES_T = {
  pl: {
    title: "Brazylia / Panoramy",
    nav: "Brazylia / Panoramy",
    register: "Zarejestruj",
    sub: "Te same korzyści ServiceApp — w każdym brazylijskim mieście.",
    prev: "Poprzednie miasto", next: "Następne miasto", slide: "Slajd", gridTitle: "Wszystkie miasta", gridSub: "Te same 6 kart — w mniejszej siatce.",
    cards: [
      { title: "São Paulo", desc: "Mniej rutyny, więcej czasu. AI wysyła boletos, przypomnienia i raporty za Ciebie." },
      { title: "Rio de Janeiro", desc: "Mieszkaniec nie dzwoni - widzi wszystko w aplikacji. Usterka, płatność, rezerwacja." },
      { title: "Brasília", desc: "Porządek w dokumentach. Prestação de Contas gotowa do zatwierdzenia." },
      { title: "Salvador", desc: "Komunikacja bez chaosu. Jeden komunikat do całej wspólnoty, w języku mieszkańca." },
      { title: "Belo Horizonte", desc: "Płatności na czas. PIX, karta i boleto - przypomnienia same, zaległości pod kontrolą." },
      { title: "Curitiba", desc: "Rezerwacje same się układają. Basen, sala i GYM bez telefonów do zarządcy." },
    ],
  },
  pt: {
    title: "Brasil / Panoramas",
    nav: "Brasil / Panoramas",
    register: "Cadastre-se",
    sub: "Os mesmos benefícios do ServiceApp — em cada cidade brasileira.",
    prev: "Cidade anterior", next: "Próxima cidade", slide: "Slide", gridTitle: "Todas as cidades", gridSub: "Os mesmos 6 cartões — em uma grade menor.",
    cards: [
      { title: "São Paulo", desc: "Menos rotina, mais tempo. A IA envia boletos, lembretes e relatórios por você." },
      { title: "Rio de Janeiro", desc: "O morador não liga - vê tudo no app. Ocorrência, pagamento, reserva." },
      { title: "Brasília", desc: "Ordem nos documentos. Prestação de Contas pronta para aprovar." },
      { title: "Salvador", desc: "Comunicação sem caos. Uma mensagem para todo o condomínio, no idioma do morador." },
      { title: "Belo Horizonte", desc: "Pagamentos em dia. PIX, cartão e boleto - lembretes automáticos, inadimplência sob controle." },
      { title: "Curitiba", desc: "Reservas se organizam sozinhas. Piscina, salão e academia sem ligações para o síndico." },
    ],
  },
  en: {
    title: "Brazil / Panoramas",
    nav: "Brazil / Panoramas",
    register: "Register",
    sub: "The same ServiceApp benefits — in every Brazilian city.",
    prev: "Previous city", next: "Next city", slide: "Slide", gridTitle: "All cities", gridSub: "The same 6 cards — in a smaller grid.",
    cards: [
      { title: "São Paulo", desc: "Less routine, more time. AI sends boletos, reminders and reports for you." },
      { title: "Rio de Janeiro", desc: "The resident doesn't call — they see everything in the app. Fault, payment, booking." },
      { title: "Brasília", desc: "Documents in order. Prestação de Contas ready for approval." },
      { title: "Salvador", desc: "Communication without chaos. One message to the whole community, in the resident's language." },
      { title: "Belo Horizonte", desc: "Payments on time. PIX, card and boleto — automatic reminders, arrears under control." },
      { title: "Curitiba", desc: "Bookings organise themselves. Pool, hall and gym without calls to the manager." },
    ],
  },
  es: {
    title: "Brasil / Panoramas",
    nav: "Brasil / Panoramas",
    register: "Regístrate",
    sub: "Los mismos beneficios de ServiceApp — en cada ciudad brasileña.",
    prev: "Ciudad anterior", next: "Ciudad siguiente", slide: "Diapositiva", gridTitle: "Todas las ciudades", gridSub: "Las mismas 6 tarjetas — en una cuadrícula más pequeña.",
    cards: [
      { title: "São Paulo", desc: "Menos rutina, más tiempo. La IA envía boletos, recordatorios e informes por ti." },
      { title: "Rio de Janeiro", desc: "El residente no llama — ve todo en la app. Avería, pago, reserva." },
      { title: "Brasília", desc: "Documentos en orden. Prestação de Contas lista para aprobar." },
      { title: "Salvador", desc: "Comunicación sin caos. Un mensaje para toda la comunidad, en el idioma del residente." },
      { title: "Belo Horizonte", desc: "Pagos a tiempo. PIX, tarjeta y boleto — recordatorios automáticos, morosidad bajo control." },
      { title: "Curitiba", desc: "Reservas que se organizan solas. Piscina, sala y gimnasio sin llamadas al administrador." },
    ],
  },
} as const;


const DEFAULT_MESSAGES = [
  { subject: "Opłata za maj — przypomnienie", channel: "Email", community: "Słoneczna 12", status: "Wysłana" },
  { subject: "Zebranie wspólnoty — 20.06", channel: "SMS", community: "Słoneczna 12", status: "Wysłana" },
  { subject: "Basen zamknięty — sprzątanie", channel: "Powiadomienie", community: "Parkowa 4", status: "Wysłana" },
];
const DEFAULT_PAYMENTS = [
  { unit: "12A", resident: "Anna K.", amount: "R$ 420", status: "Opłacone" },
  { unit: "14B", resident: "Carlos M.", amount: "R$ 420", status: "Zaległe" },
  { unit: "08C", resident: "Maria L.", amount: "R$ 380", status: "Opłacone" },
  { unit: "21A", resident: "João P.", amount: "R$ 420", status: "Zaległe" },
];
const DEFAULT_BOOKINGS = [
  { place: "Pool", time: "10:00 – 11:00", resident: "Anna K.", status: "Potwierdzona" },
  { place: "Gym", time: "17:00 – 18:00", resident: "Carlos M.", status: "Potwierdzona" },
  { place: "Pool", time: "18:00 – 19:00", resident: "Maria L.", status: "Oczekuje" },
];
const DEFAULT_FILES = [
  { name: "Regulamin 2025.pdf", type: "PDF", size: "1.2 MB" },
  { name: "Protokół zebrania.pdf", type: "PDF", size: "840 KB" },
  { name: "Bilans — maj.pdf", type: "PDF", size: "2.1 MB" },
  { name: "Umowa — sprzątanie.pdf", type: "PDF", size: "640 KB" },
];

function Shell({ children }: { children: React.ReactNode }) {
  return <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)", minHeight: "100vh", background: "var(--surface)" }} className="overflow-x-clip">{children}</div>;
}
export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLangFromBrowser());
  const [langId, setLangId] = useState<string | null>(null);
  const [langOpen, setLangOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [toast, setToast] = useState("");
  const [legalPage, setLegalPage] = useState<LegalKey | null>(null);
  const [regPopup, setRegPopup] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactCommunity, setContactCommunity] = useState("");
  const [contactTopic, setContactTopic] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState("");
  const legal = LEGAL[lang];
  function openLegal(page: LegalKey) { setLegalPage(page); setMenu(false); setContactSent(false); setContactError(""); }
  const [view, setView] = useState<string>("site");
  const [loginMode, setLoginMode] = useState<"login" | "register">("login");
  const [userEmail, setUserEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginMsg, setLoginMsg] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginConsent, setLoginConsent] = useState(false);
  const [authStep, setAuthStep] = useState<"credentials" | "confirmSignIn" | "newPassword" | "forgot" | "resetConfirm" | "confirmSignUp">("credentials");
  const [authCode, setAuthCode] = useState("");
  const [authNewPassword, setAuthNewPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [loginLockedUntil, setLoginLockedUntil] = useState(0);
  const [loginLockLeft, setLoginLockLeft] = useState(0);
  const [slide, setSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const PANORAMA_IMGS = [extraImg6, extraImg9, brasiliaImg, extraImg12, beloImg, curitibaImg];
  const citiesT = CITIES_T[lang];
  const goSlide = (n: number) => setSlide(((n % PANORAMA_IMGS.length) + PANORAMA_IMGS.length) % PANORAMA_IMGS.length);
  const [msgBody, setMsgBody] = useState("");
  const isLoginLocked = loginLockedUntil > Date.now();
  const openModernization = () => { setMenu(false); setRegPopup(true); };
  const [community, setCommunity] = useState("");
  const [country, setCountry] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPass, setRegPass] = useState("");
  const [consent, setConsent] = useState(false);
  const [regMsg, setRegMsg] = useState("");
  const [regBusy, setRegBusy] = useState(false);

  const [tab, setTab] = useState("dashboard");
  const [commScope, setCommScope] = useState<"all" | "one">("all");
  const [channelFilter, setChannelFilter] = useState("all");
  const [msgSubject, setMsgSubject] = useState("");
  const [msgChannel, setMsgChannel] = useState("Email");
  const [msgCommunity, setMsgCommunity] = useState("Słoneczna 12");
  const [msgBusy, setMsgBusy] = useState(false);
  const [bookingPlace, setBookingPlace] = useState("Pool");
  const [bookingTime, setBookingTime] = useState("10:00 – 11:00");
  const [bookingName, setBookingName] = useState("");
  const [fileName, setFileName] = useState("");
  const [openedFile, setOpenedFile] = useState("");
  const [signedFiles, setSignedFiles] = useState<string[]>([]);
  const [chatText, setChatText] = useState("");
  const [activeChat, setActiveChat] = useState("Anna K. — 12A");
  const [chatSent, setChatSent] = useState<string[]>([]);
  const [voteChoice, setVoteChoice] = useState("");
  const [permBoard, setPermBoard] = useState(true);
  const [permSecurity, setPermSecurity] = useState(false);
  const [permAccountant, setPermAccountant] = useState(true);
  const [setStripe, setSetStripe] = useState(true);
  const [setLgpd, setSetLgpd] = useState(true);
  const [setNbr, setSetNbr] = useState(true);
  const [consoleBusy, setConsoleBusy] = useState(false);
  const [contact, setContact] = useState("Anna K. — 12A");
  const [bulk, setBulk] = useState(false);
  const [showBalance, setShowBalance] = useState(false);
  const [expandedPay, setExpandedPay] = useState("");
  const [payMethod, setPayMethod] = useState("Stripe + PIX");
  const [savedCard, setSavedCard] = useState(true);
  const [autoPay, setAutoPay] = useState(true);
  const [payLimit, setPayLimit] = useState("R$ 1 000");
  const [blockedSlots, setBlockedSlots] = useState<string[]>(["Pool • 12:00 – 13:00"]);
  const [blockPlace, setBlockPlace] = useState("Pool");
  const [blockTime, setBlockTime] = useState("12:00 – 13:00");
  const [checklist, setChecklist] = useState<Record<string, boolean>>({ "Pool: chlor / pH": true, "Pool: sprzątanie": false, "Gym: sprzęt": true, "Gym: wentylacja": false });
  const [iconSize, setIconSize] = useState(96);
  const [signedPos, setSignedPos] = useState<Record<string, string>>({});
  const [scanName, setScanName] = useState("");
  const [reportAudience, setReportAudience] = useState("Administrator");
  const [reportCountry, setReportCountry] = useState("");
  const [migStep, setMigStep] = useState(1);
  const [migSource, setMigSource] = useState("Superlógica");
  const [migTest, setMigTest] = useState(false);
  const [migResult, setMigResult] = useState("");
  const [staffRole, setStaffRole] = useState("Zarządca");
  const [staffHours, setStaffHours] = useState("08:00 – 16:00");
  const [accessHours, setAccessHours] = useState("07:00 – 22:00");
  const [msgRecords, setMsgRecords] = useState<any[]>([]);
  const [payRecords, setPayRecords] = useState<any[]>([]);
  const [bookRecords, setBookRecords] = useState<any[]>([]);
  const [fileRecords, setFileRecords] = useState<any[]>([]);
  const [agentSelected, setAgentSelected] = useState(0);
  const [agentStatuses, setAgentStatuses] = useState<Record<number, string>>({});
  const [agentAudit, setAgentAudit] = useState<string[]>([]);
  const [agentEditText, setAgentEditText] = useState("");
  const [agentDocOpen, setAgentDocOpen] = useState("");
  const [agentMsgOpen, setAgentMsgOpen] = useState("");
  const [agentModeFinance, setAgentModeFinance] = useState<"approval" | "auto">("approval");
  const [agentModeDocs, setAgentModeDocs] = useState<"approval" | "auto">("auto");
  const [agentAllow, setAgentAllow] = useState<Record<number, boolean>>({ 0: true, 1: true, 2: true, 3: true, 4: true });
  const [agentSettingsSaved, setAgentSettingsSaved] = useState("");
  const [agentCommunity, setAgentCommunity] = useState("Słoneczna 12");
  const [agentCommunitySettings, setAgentCommunitySettings] = useState<Record<string, AgentCommunitySettings>>({});
  const [agentCommunityIds, setAgentCommunityIds] = useState<Record<string, string>>({});
  const [agentCommunityBusy, setAgentCommunityBusy] = useState(false);
  const [agentCommunityMsg, setAgentCommunityMsg] = useState("");
  const acSettings: AgentCommunitySettings = agentCommunitySettings[agentCommunity] || DEFAULT_AGENT_COMMUNITY_SETTINGS;
  const acStatsCurrent = AGENT_COMMUNITY_STATS[agentCommunity] || { cases: 0, hours: 0 };
  function updateAgentCommunity(patch: Partial<AgentCommunitySettings>) {
    setAgentCommunityMsg("");
    setAgentCommunitySettings((prev) => ({ ...prev, [agentCommunity]: { ...(prev[agentCommunity] || DEFAULT_AGENT_COMMUNITY_SETTINGS), ...patch } }));
  }
  async function loadAgentCommunitySettings() {
    try {
      const data = await api("records.list", { collection: "serviceapp_agent_community_settings", limit: 100 });
      const byCommunity: Record<string, AgentCommunitySettings> = {};
      const ids: Record<string, string> = {};
      (data?.records || []).forEach((r: any) => {
        const community = String(r.value?.community || "");
        if (!community || !r.value?.settings) return;
        byCommunity[community] = r.value.settings as AgentCommunitySettings;
        ids[community] = r.id;
      });
      setAgentCommunitySettings(byCommunity);
      setAgentCommunityIds(ids);
    } catch { /* per-community Agent settings stay at defaults until saved */ }
  }
  async function handleSaveAgentCommunity() {
    setAgentCommunityBusy(true); setAgentCommunityMsg("");
    try {
      const value = { community: agentCommunity, settings: acSettings, saved_label: "ServiceApp per-community Agent AI settings" };
      const existingId = agentCommunityIds[agentCommunity];
      if (existingId) await api("records.replace", { collection: "serviceapp_agent_community_settings", id: existingId, value });
      else {
        const created = await api("records.create", { collection: "serviceapp_agent_community_settings", idempotency_key: `serviceapp-agent-community-${agentCommunity}`, value });
        if (created?.id) setAgentCommunityIds((prev) => ({ ...prev, [agentCommunity]: created.id }));
      }
      setAgentCommunityMsg(ac.savedMsg); showToast(ac.savedMsg);
    } catch { setAgentCommunityMsg(t.loginError); }
    setAgentCommunityBusy(false);
  }

  const t = T[lang] as any;
  const ct = t.console;
  const xt: any = (XT as any)[lang];
  const ac = AGENT_COMMUNITY_T[lang];
  const agentWaitingCount = (t as any).agentTasks.filter((task: any, i: number) => (agentStatuses[i] || task.status) === (t as any).agentStatusWaiting).length;

  const currentLang = LANGS.find((l) => l.id === lang)!;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (heroPaused) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % PANORAMA_IMGS.length), 6000);
    return () => window.clearInterval(id);
  }, [heroPaused]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (view !== "site") return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); goSlide(slide - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goSlide(slide + 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, slide]);
  useEffect(() => {
    if (!loginLockedUntil) return;
    const iv = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((loginLockedUntil - Date.now()) / 1000));
      setLoginLockLeft(left);
      if (left <= 0) { setLoginLockedUntil(0); setLoginAttempts(0); window.clearInterval(iv); }
    }, 500);
    return () => window.clearInterval(iv);
  }, [loginLockedUntil]);
  useEffect(() => {
    if (view === "login" && loginMode === "login") { setLoginMsg(""); setAuthStep("credentials"); setAuthCode(""); setLoginConsent(false); }
  }, [view, loginMode]);
  // Email templates live only in yesterday's console, not on this website.
  // No template records are created or shown here.

  // A saved choice wins over country detection; otherwise the detected
  // browser/country language (set as the initial state) stays in place.
  useEffect(() => {
    (async () => {
      try {
        const data = await api("records.list", { collection: "serviceapp_language", limit: 10 });
        const rec = (data?.records || [])[0];
        if (rec?.value?.lang && ["pl", "pt", "en", "es"].includes(rec.value.lang)) {
          setLang(rec.value.lang as Lang);
          setLangId(rec.id);
        }
      } catch { /* detected language stays */ }
    })();
  }, []);

  async function changeLang(next: Lang) {
    setLang(next);
    setLangOpen(false);
    setMenu(false);
    try {
      if (langId) await api("records.replace", { collection: "serviceapp_language", id: langId, value: { lang: next, updated_label: "ServiceApp language" } });
      else {
        const created = await api("records.create", { collection: "serviceapp_language", idempotency_key: "serviceapp-language-v1", value: { lang: next, updated_label: "ServiceApp language" } });
        if (created?.id) setLangId(created.id);
      }
    } catch { /* keep language in this session */ }
  }

  async function reloadConsole() {
    try {
      const [m, p, b, f] = await Promise.all([
        api("records.list", { collection: "serviceapp_messages", limit: 100 }),
        api("records.list", { collection: "serviceapp_payments", limit: 100 }),
        api("records.list", { collection: "serviceapp_bookings", limit: 100 }),
        api("records.list", { collection: "serviceapp_files", limit: 100 }),
      ]);
      setMsgRecords(m?.records || []); setPayRecords(p?.records || []); setBookRecords(b?.records || []); setFileRecords(f?.records || []);
    } catch { /* console keeps built-in rows */ }
  }
  useEffect(() => { if (view === "console") reloadConsole(); }, [view]);
  useEffect(() => { loadAgentCommunitySettings(); }, []);

  function showToast(msg: string) { setToast(msg); window.setTimeout(() => setToast(""), 4200); }
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  function handleUseTemplate(tpl: EmailTemplate, content: EmailContent) {
    setMsgSubject(content.subject);
    setMsgBody(content.body.join("\n\n"));
    setMsgChannel("Email");
    setTab("comm");
    showToast(EMAIL_UI[lang].templateLoaded);
  }
  async function finishCognitoLogin() {
    const session = await fetchAuthSession();
    if (!session.tokens?.accessToken || !session.tokens?.idToken) throw new Error("Cognito nie zwróciło poprawnej sesji logowania.");
    window.location.assign("/portal/?auth=1");
  }
  function handleDemo() { openModernization(); }
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!loginConsent) { setLoginMsg(t.consent); return; }
    setLoginBusy(true); setLoginMsg("");
    try {
      const result = await signIn({ username: loginEmail.trim(), password: loginPass });
      if (result.isSignedIn) await finishCognitoLogin();
      else {
        const step = result.nextStep.signInStep;
        if (step === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") setAuthStep("newPassword");
        else if (["CONFIRM_SIGN_IN_WITH_SMS_CODE", "CONFIRM_SIGN_IN_WITH_EMAIL_CODE", "CONFIRM_SIGN_IN_WITH_TOTP_CODE"].includes(step)) setAuthStep("confirmSignIn");
        else setLoginMsg(`Wymagany dodatkowy etap logowania: ${step}`);
      }
    } catch (err) { setLoginMsg(err instanceof Error ? err.message : "Nie udało się zalogować. Sprawdź dane i spróbuj ponownie."); }
    finally { setLoginBusy(false); }
  }
  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) { setRegMsg(t.fillAll); return; }
    setRegBusy(true); setRegMsg("");
    try {
      const result = await signUp({ username: regEmail.trim(), password: regPass, options: { userAttributes: { email: regEmail.trim() } } });
      if (result.nextStep.signUpStep === "CONFIRM_SIGN_UP") {
        setAuthStep("confirmSignUp"); setAuthCode(""); setLoginMode("login"); setLoginEmail(regEmail.trim());
        setLoginMsg("Konto utworzone. Wpisz kod weryfikacyjny wysłany na adres e-mail.");
      } else {
        setLoginMode("login"); setLoginEmail(regEmail.trim()); setLoginMsg("Konto utworzone. Zaloguj się, aby otworzyć Portal.");
      }
    } catch (err) { setRegMsg(err instanceof Error ? err.message : "Nie udało się utworzyć konta."); }
    finally { setRegBusy(false); }
  }
  async function handleConfirmAuth(e: React.FormEvent) {
    e.preventDefault(); setLoginBusy(true); setLoginMsg("");
    try {
      if (authStep === "confirmSignUp") {
        await confirmSignUp({ username: loginEmail.trim() || regEmail.trim(), confirmationCode: authCode.trim() });
        setAuthStep("credentials"); setLoginPass(""); setLoginMsg("Adres e-mail potwierdzony. Zaloguj się, aby otworzyć Portal.");
      } else {
        const response = await confirmSignIn({ challengeResponse: authStep === "newPassword" ? authNewPassword : authCode.trim() });
        if (response.isSignedIn) await finishCognitoLogin();
        else if (response.nextStep.signInStep === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") setAuthStep("newPassword");
        else setLoginMsg(`Wymagany kolejny etap weryfikacji: ${response.nextStep.signInStep}`);
      }
    } catch (err) { setLoginMsg(err instanceof Error ? err.message : "Nie udało się potwierdzić kodu."); }
    finally { setLoginBusy(false); }
  }
  async function handleStartReset(e: React.FormEvent) {
    e.preventDefault(); setLoginBusy(true); setLoginMsg("");
    try { await resetPassword({ username: resetEmail.trim() || loginEmail.trim() }); setAuthStep("resetConfirm"); setLoginMsg("Wysłaliśmy kod resetowania hasła na adres e-mail."); }
    catch (err) { setLoginMsg(err instanceof Error ? err.message : "Nie udało się rozpocząć resetowania hasła."); }
    finally { setLoginBusy(false); }
  }
  async function handleFinishReset(e: React.FormEvent) {
    e.preventDefault(); setLoginBusy(true); setLoginMsg("");
    try {
      await confirmResetPassword({ username: resetEmail.trim() || loginEmail.trim(), confirmationCode: authCode.trim(), newPassword: authNewPassword });
      setAuthStep("credentials"); setLoginPass(""); setLoginMsg("Hasło zostało zmienione. Zaloguj się ponownie.");
    } catch (err) { setLoginMsg(err instanceof Error ? err.message : "Nie udało się zmienić hasła."); }
    finally { setLoginBusy(false); }
  }
  async function handleResendCode() {
    setLoginBusy(true); setLoginMsg("");
    try { await resendSignUpCode({ username: loginEmail.trim() || regEmail.trim() }); setLoginMsg("Wysłaliśmy nowy kod weryfikacyjny."); }
    catch (err) { setLoginMsg(err instanceof Error ? err.message : "Nie udało się wysłać nowego kodu."); }
    finally { setLoginBusy(false); }
  }

  async function createConsoleRow(collection: string, value: Record<string, unknown>) {
    await api("records.create", { collection, idempotency_key: uid(), value });
  }
  async function handleNewMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgSubject.trim()) return;
    setMsgBusy(true);
    try {
      await createConsoleRow("serviceapp_messages", { subject: msgSubject.trim(), body: msgBody.trim(), channel: msgChannel, community: msgCommunity, status: ct.sent, language: lang });
      await reloadConsole(); setMsgSubject(""); setMsgBody(""); showToast(ct.messageSaved);
    } catch { showToast(t.loginError); }
    setMsgBusy(false);
  }
  async function handlePay(unit: string, resident: string, amount: string) {
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_payments", { unit, resident, amount, status: ct.paid, method: "Stripe + PIX", language: lang });
      await reloadConsole(); showToast(ct.payDone);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function handleBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingName.trim()) return;
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_bookings", { place: bookingPlace, time: bookingTime, resident: bookingName.trim(), status: ct.sent });
      await reloadConsole(); setBookingName(""); showToast(ct.bookingSaved);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function handleFile(e: React.FormEvent) {
    e.preventDefault();
    if (!fileName.trim()) return;
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_files", { name: fileName.trim(), type: "PDF", size: "—", language: lang });
      await reloadConsole(); setFileName(""); showToast(ct.fileSaved);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function handleSign(name: string) {
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_files", { name, type: "SIGNATURE", size: "—", signed: true });
      setSignedFiles((s) => [...s, name]); await reloadConsole(); showToast(ct.signDone);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function handleVote() {
    if (!voteChoice) return;
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_votes", { choice: voteChoice, topic: "Remont klatki", language: lang });
      showToast(ct.voted);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function saveAgentAction(action: string, task: any) {
    try {
      await createConsoleRow("serviceapp_agent_actions", { action, unit: task.unit, resident: task.resident, kind: task.kind, request: task.request, channel: task.channel, language: lang, approved_by: userEmail || "admin" });
    } catch { /* audit stays local */ }
  }
  async function handleAgentApprove(idx: number) {
    const task = (t as any).agentTasks[idx];
    setAgentStatuses((s) => ({ ...s, [idx]: (t as any).agentStatusDone }));
    setAgentAudit((a) => [`${task.time} — Apto ${task.unit} — ${task.kind} — ${task.channel} — ${(t as any).agentApproveBtn} • ${userEmail || "admin"}`, ...a]);
    await saveAgentAction("approve_and_send", task);
    showToast((t as any).agentApproveBtn);
  }
  async function handleAgentReject(idx: number) {
    const task = (t as any).agentTasks[idx];
    setAgentStatuses((s) => ({ ...s, [idx]: (t as any).agentRejectBtn }));
    setAgentAudit((a) => [`${task.time} — Apto ${task.unit} — ${task.kind} — ${(t as any).agentRejectBtn} • ${userEmail || "admin"}`, ...a]);
    await saveAgentAction("reject", task);
    showToast((t as any).agentRejectBtn);
  }
  async function handleAgentSaveSettings() {
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_agent_settings", { modeFinance: agentModeFinance, modeDocs: agentModeDocs, allow: agentAllow, language: lang, approved_by: userEmail || "admin" });
      setAgentSettingsSaved(ct.saved);
      showToast(ct.saved);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setConsoleBusy(true);
    try {
      await createConsoleRow("serviceapp_settings", { language: lang, stripe: setStripe, lgpd: setLgpd, nbr: setNbr, community: "Słoneczna 12" });
      showToast(ct.settingsSaved);
    } catch { showToast(t.loginError); }
    setConsoleBusy(false);
  }
  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) { setContactError(legal.formRequired); return; }
    setContactBusy(true); setContactError("");
    try {
      await api("records.create", { collection: "contact_messages", idempotency_key: uid(), value: { name: contactName.trim(), email: contactEmail.trim().toLowerCase(), community: contactCommunity.trim(), topic: contactTopic || legal.topics[0], message: contactMessage.trim(), language: lang, created_label: "ServiceApp contact message" } });
      setContactSent(true); showToast(legal.formThanks);
    } catch { setContactError(legal.formError); }
    setContactBusy(false);
  }
  async function handlePerm(role: string, next: boolean, setter: (v: boolean) => void) {
    setter(next);
    try { await createConsoleRow("serviceapp_staff_permissions", { role, canEdit: next, language: lang }); showToast(ct.saved); } catch { /* local toggle stays */ }
  }

  const inputCls = "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-[15px] text-[var(--text)] placeholder:text-slate-400 focus:border-[var(--blue)] focus:outline-none focus:ring-2 focus:ring-blue-100";
  const gallery: GalleryItem[] = [
    { img: phoneImg, title: t.galleryItems[0].title, desc: t.galleryItems[0].desc, target: "funkcje", cta: t.galleryCta },
    { img: poolImg, title: t.galleryItems[1].title, desc: t.galleryItems[1].desc, target: "funkcje", cta: t.galleryCta },
    { img: gymImg, title: t.galleryItems[2].title, desc: t.galleryItems[2].desc, target: "funkcje", cta: t.galleryCta },
    { img: communityImg, title: t.galleryItems[3].title, desc: t.galleryItems[3].desc, target: "dla-kogo", cta: t.forCta },
  ];
  const features = t.featItems.map((f: any, i: number) => ({ ...f, icon: [ClipboardList, CreditCard, MessageSquare, Waves, Dumbbell, Vote, FolderLock, BarChart3][i], img: photoFor(f.title) }));
  const allMessages = [
    ...msgRecords.map((r: any) => ({ subject: String(r.value?.subject || ""), channel: String(r.value?.channel || "Email"), community: String(r.value?.community || ""), status: String(r.value?.status || ct.sent) })),
    ...DEFAULT_MESSAGES,
  ].filter((m) => commScope === "all" || m.community === "Słoneczna 12").filter((m) => channelFilter === "all" || m.channel.toLowerCase().includes(channelFilter.toLowerCase()) || (channelFilter === "Email" && m.channel === "Email"));
  const allPayments = [
    ...payRecords.map((r: any) => ({ unit: String(r.value?.unit || ""), resident: String(r.value?.resident || ""), amount: String(r.value?.amount || ""), status: String(r.value?.status || ct.paid) })),
    ...DEFAULT_PAYMENTS,
  ];
  const allBookings = [
    ...bookRecords.map((r: any) => ({ place: String(r.value?.place || ""), time: String(r.value?.time || ""), resident: String(r.value?.resident || ""), status: String(r.value?.status || ct.sent) })),
    ...DEFAULT_BOOKINGS,
  ];
  const allFiles = [
    ...fileRecords.filter((r: any) => r.value?.type !== "SIGNATURE").map((r: any) => ({ name: String(r.value?.name || ""), type: String(r.value?.type || "PDF"), size: String(r.value?.size || "—") })),
    ...DEFAULT_FILES,
  ];
  const balanceText = lang === "en" || lang === "es" ? "$ 84,320" : "R$ 84 320";
  const priceText = lang === "pl" ? "R$ 11" : lang === "pt" ? "R$ 11" : "$ 11";

  function LangPicker({ dark = false }: { dark?: boolean }) {
    return (
      <div className="relative">
        <button onClick={() => setLangOpen(!langOpen)} aria-expanded={langOpen} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition ${dark ? "border-white/20 bg-white/10 text-white hover:bg-white/15" : "border-slate-200 bg-white text-[var(--navy)] hover:border-slate-300"}`}>
          <span aria-hidden="true">{currentLang.flag}</span><span>{currentLang.id.toUpperCase()}</span><ChevronDown size={15} />
        </button>
        {langOpen && (
          <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-[0_20px_45px_rgba(11,29,58,0.18)]">
            {LANGS.map((l) => (
              <button key={l.id} onClick={() => changeLang(l.id)} aria-pressed={lang === l.id} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${lang === l.id ? "bg-[#EFF4FF] text-[var(--blue)]" : "text-[var(--navy)] hover:bg-slate-50"}`}>
                <span aria-hidden="true" className="text-base">{l.flag}</span>{l.name}{lang === l.id && <Check size={16} className="ml-auto" />}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const consoleMenu = [
    { id: "dashboard", label: ct.dashboard, icon: LayoutDashboard },
    { id: "agent", label: (t as any).agentLabel, icon: Sparkles },
    { id: "comm", label: ct.comm, icon: MessageSquare },
    { id: "finances", label: ct.finances, icon: Wallet },
    { id: "residents", label: ct.residents, icon: Users },
    { id: "pool", label: "Pool", icon: Waves },
    { id: "gym", label: xt.gym, icon: Dumbbell },
    { id: "chats", label: ct.chats, icon: MessageCircle },
    { id: "voting", label: ct.voting, icon: Vote },
    { id: "files", label: ct.files, icon: FolderOpen },
    { id: "staff", label: ct.staff, icon: UserCog },
    { id: "reports", label: xt.reports, icon: BarChart3 },
    { id: "compliance", label: xt.compliance, icon: ShieldCheck },
    { id: "migration", label: xt.migration, icon: FolderOpen },
    { id: "settings", label: ct.settings, icon: Settings },
    { id: "emails", label: EMAIL_UI[lang].nav, icon: Inbox },
  ];

  // Yesterday's console is NOT rebuilt here. After login this screen only
  // links out to that external console; the list below is plain text.
  if (view === "console") {
    const y = YESTERDAY_T[lang];
    return (
      <Shell>
        <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className="sticky z-40 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <button onClick={() => { setView("site"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex items-center gap-2.5"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" /><span className="text-[20px] font-extrabold tracking-tight text-[var(--navy)]">ServiceApp</span></button>
            <div className="flex items-center gap-2"><LangPicker /><button onClick={() => setView("site")} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-[var(--navy)]">{y.back}</button><button onClick={() => { setView("site"); setUserEmail(""); }} className="flex items-center gap-1.5 rounded-xl bg-[var(--navy)] px-3.5 py-2.5 text-sm font-bold text-white"><LogOut size={15} />{y.logout}</button></div>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[var(--blue)]">ServiceApp</p>
          <h1 className="mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-tight text-[var(--navy)] [overflow-wrap:anywhere]">{y.title}</h1>
          <p className="mt-3 rounded-2xl bg-[#EFF4FF] px-4 py-3.5 text-[15px] font-bold leading-relaxed text-[var(--navy)]">{y.same}</p>
          <p className="mt-4 text-sm font-semibold text-slate-600 [overflow-wrap:anywhere]">{y.loggedAs} <b className="text-[var(--navy)]">{userEmail || "—"}</b></p>
          <button type="button" onClick={() => showToast(y.noUrl)} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--blue)] px-7 py-5 text-center text-[17px] font-extrabold text-white shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8]">{y.open} <ArrowRight size={19} /></button>
          <p className="mt-3 text-center text-sm font-semibold text-slate-600">{y.openNote}</p>
          <section className="mt-8 rounded-[24px] border border-slate-100 bg-white p-6 shadow-[0_10px_30px_rgba(11,29,58,0.07)] sm:p-7"><h2 className="text-lg font-extrabold text-[var(--navy)]">{y.listTitle}</h2><ul className="mt-4 grid gap-2 sm:grid-cols-2">{y.items.map((item) => (<li key={item} className="flex items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-bold text-slate-700"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[var(--blue)]"><Check size={14} /></span><span className="[overflow-wrap:anywhere]">{item}</span></li>))}</ul></section>
          <div className="mt-6 flex flex-wrap justify-center gap-2">{([["terms", legal.terms], ["privacy", legal.privacy], ["contact", legal.contact]] as const).map(([k, label]) => (<button key={k} onClick={() => { openLegal(k); setView("site"); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[var(--navy)]">{label}</button>))}</div>
        </main>
        {toast && <div role="status" className="fixed bottom-4 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[var(--navy)] px-4 py-3 text-center text-sm font-bold text-white shadow-2xl">{toast}<button onClick={() => setToast("")} className="ml-3 rounded-full bg-white/20 px-2 py-0.5 text-xs" aria-label="Zamknij powiadomienie"><X size={13} /></button></div>}
      </Shell>
    );
  }
  return (
    <Shell>
      {view === "console" ? (
        <>
        <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className="sticky z-40 border-b border-slate-100 bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5"><button onClick={() => { setView("site"); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="ServiceApp — strona główna" className="flex items-center gap-2.5"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" /><span className="text-[20px] font-extrabold tracking-tight text-[var(--navy)]">ServiceApp</span></button><span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700 md:inline">{userEmail || ADMIN_NAME}</span></div>
            <div className="flex items-center gap-2">
              <LangPicker />
              <button onClick={() => setView("site")} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-[var(--navy)] hover:border-slate-300"><span className="hidden sm:inline">{ct.back}</span><Home size={16} className="sm:hidden" /></button>
              <button onClick={() => { setView("site"); setUserEmail(""); }} className="flex items-center gap-1.5 rounded-xl bg-[var(--navy)] px-3.5 py-2.5 text-sm font-bold text-white"><LogOut size={15} />{ct.logout}</button>
            </div>
          </div>
        </header>
        <div className="mx-auto grid max-w-[1400px] gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[240px_1fr]">
          <aside className="h-fit rounded-[20px] border border-slate-100 bg-white p-3 shadow-[0_10px_30px_rgba(11,29,58,0.07)] lg:sticky lg:top-20">
            <p className="px-2 pb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-slate-400">{ct.welcome}</p>
            <nav className="grid gap-1">
              {consoleMenu.map((m) => (
                <button key={m.id} onClick={() => setTab(m.id)} aria-current={tab === m.id ? "page" : undefined} className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold transition ${tab === m.id ? "bg-[var(--navy)] text-white" : "text-slate-600 hover:bg-slate-50"}`}><m.icon size={17} /><span className="flex-1">{m.label}</span>{m.id === "agent" && (<><span className="rounded-full bg-[var(--blue)] px-2 py-0.5 text-[10px] font-extrabold text-white">{(t as any).heroNew}</span><span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">24</span></>)}</button>
              ))}
            </nav>
            <div className="mt-4 border-t border-slate-100 pt-3"><p className="px-2 pb-1 text-xs font-extrabold uppercase tracking-[0.16em] text-slate-400">{legal.legal}</p><nav className="grid gap-1" aria-label={legal.legal}><button onClick={() => openLegal("terms")} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-slate-600 hover:bg-slate-50"><FileText size={17} />{legal.terms}</button><button onClick={() => openLegal("privacy")} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-slate-600 hover:bg-slate-50"><ShieldCheck size={17} />{legal.privacy}</button><button onClick={() => openLegal("contact")} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-slate-600 hover:bg-slate-50"><MessageCircle size={17} />{legal.contact}</button></nav></div>
            <div className="mt-4 rounded-2xl bg-[#F6F8FB] p-3.5"><p className="text-sm font-extrabold text-[var(--navy)]">{ct.balance}</p><p className="mt-1 text-xl font-extrabold text-[var(--navy)]">{balanceText}</p><p className="mt-1 text-xs font-semibold text-slate-500">{ct.subtitle}</p></div>
          </aside>

          <main className="min-w-0">
            <h1 className="text-[clamp(1.7rem,3.5vw,2.4rem)] font-extrabold leading-tight text-[var(--navy)]">{consoleMenu.find((m) => m.id === tab)?.label}</h1>
            <p className="mt-1 text-[15px] text-slate-600">{ct.subtitle} • {currentLang.flag} {currentLang.name}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[20px] border border-blue-100 bg-[#EFF4FF] p-3.5 sm:gap-3"><span className="flex items-center gap-2 text-sm font-extrabold text-[var(--navy)]"><Sparkles size={16} className="text-[var(--blue)]" /> {ac.navAgent} • {agentCommunity}</span><label className="text-sm font-bold text-slate-700">{ac.communityLabel} <select value={agentCommunity} onChange={(e) => setAgentCommunity(e.target.value)} className="ml-1 h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm font-bold">{AGENT_COMMUNITIES.map((c) => <option key={c}>{c}</option>)}</select></label><span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${acSettings.enabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{acSettings.enabled ? ac.enabledOn : ac.enabledOff}</span><span className="text-xs font-bold text-slate-600">{agentWaitingCount} • {(t as any).agentStatusWaiting}</span><button type="button" onClick={() => setTab("agent")} className="rounded-xl bg-[var(--navy)] px-4 py-2.5 text-sm font-bold text-white">{(t as any).agentQueue}</button><button type="button" onClick={() => setTab("settings")} className="rounded-xl border border-[var(--navy)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--navy)]">{ac.perTitle}</button></div>

            {tab === "dashboard" && (
              <div className="mt-6 space-y-5">
                <section className="overflow-hidden rounded-[20px] border border-slate-100 bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)]"><div className="bg-[var(--navy)] p-5 text-white sm:p-6"><p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300"><Sparkles size={15} /> {ac.navAgent} • {agentCommunity}</p><h2 className="mt-2 text-[clamp(1.3rem,3vw,1.8rem)] font-extrabold leading-tight">{(t as any).agentTitle}</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">{(t as any).agentSub}</p></div><div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-3"><div className="rounded-2xl bg-[#F6F8FB] p-4"><p className="text-sm font-bold text-slate-500">{ac.previewLabel}</p><p className="mt-1.5 text-[15px] font-bold leading-snug text-[var(--navy)]">{agentCommunity} — {acStatsCurrent.cases} {ac.previewCases}, {ac.previewSaved} ~{acStatsCurrent.hours} {ac.previewHours}.</p></div><div className="rounded-2xl bg-[#F6F8FB] p-4"><p className="text-sm font-bold text-slate-500">{(t as any).agentQueue}</p><p className="mt-1.5 text-[15px] font-bold leading-snug text-[var(--navy)]">{agentWaitingCount} • {(t as any).agentStatusWaiting} • {acSettings.enabled ? ac.enabledOn : ac.enabledOff}</p><div className="mt-3 flex items-center justify-between gap-2"><span className="text-sm font-bold">{ac.enabled}</span><button type="button" onClick={() => updateAgentCommunity({ enabled: !acSettings.enabled })} aria-pressed={acSettings.enabled} className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${acSettings.enabled ? "bg-emerald-500" : "bg-slate-300"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${acSettings.enabled ? "translate-x-5" : ""}`} /></button></div></div><div className="flex flex-col justify-center gap-2"><button type="button" onClick={() => setTab("agent")} className="rounded-xl bg-[var(--blue)] px-5 py-3 text-sm font-bold text-white">{(t as any).agentQueue} →</button><button type="button" onClick={() => setTab("settings")} className="rounded-xl border border-[var(--navy)] px-5 py-3 text-sm font-bold text-[var(--navy)]">{ac.perTitle}</button></div></div></section>
                <section className="rounded-[20px] bg-[var(--navy)] p-5 text-white sm:p-6"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300">{ct.balance} • {xt.address}</p><p className="mt-2 text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-none">{balanceText}</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-white/10 p-3.5"><p className="text-xs font-bold text-slate-300">{xt.income}</p><p className="mt-1 text-lg font-extrabold text-emerald-300">R$ 96 400</p></div><div className="rounded-2xl bg-white/10 p-3.5"><p className="text-xs font-bold text-slate-300">{xt.expense}</p><p className="mt-1 text-lg font-extrabold text-rose-300">R$ 12 080</p></div><div className="rounded-2xl bg-white/10 p-3.5"><p className="text-xs font-bold text-slate-300">{ct.openFaults}</p><p className="mt-1 text-lg font-extrabold">5</p></div></div></section>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    { label: ct.balance, value: balanceText, icon: Wallet, tint: "bg-[#EFF4FF] text-[var(--blue)]" },
                    { label: ct.messages, value: "3 045", icon: MessageSquare, tint: "bg-emerald-50 text-emerald-700" },
                    { label: ct.sms, value: "1 240", icon: Smartphone, tint: "bg-amber-50 text-amber-700" },
                    { label: ct.arrears, value: `12 ${ct.arrearsUnit}`, icon: TrendingUp, tint: "bg-rose-50 text-rose-700" },
                    { label: ct.openFaults, value: "5", icon: Wrench, tint: "bg-orange-50 text-orange-700" },
                    { label: ct.bookingsToday, value: "8", icon: CalendarDays, tint: "bg-sky-50 text-sky-700" },
                  ].map((c) => (
                    <div key={c.label} className="overflow-hidden rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)]"><img src={photoFor(c.label)} alt={c.label} className="mb-4 h-32 w-full rounded-2xl object-cover" /><div className="flex items-center justify-between"><span className={`grid h-11 w-11 place-items-center rounded-full ${c.tint}`}><c.icon size={20} /></span><span className="text-[26px] font-extrabold text-[var(--navy)]">{c.value}</span></div><p className="mt-3 text-sm font-bold text-slate-600">{c.label}</p></div>
                  ))}
                </div>
                <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
                  <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)] sm:p-6">
                    <img src={communityImg} alt={ct.chartTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{ct.chartTitle}</h2>
                    <div className="mt-5 space-y-4">
                      {[
                        { label: ct.emailBar, v: 82, cls: "bg-[var(--blue)]" },
                        { label: ct.smsBar, v: 54, cls: "bg-emerald-500" },
                        { label: ct.pushBar, v: 68, cls: "bg-amber-400" },
                      ].map((b) => (
                        <div key={b.label}><div className="flex justify-between text-sm font-bold"><span>{b.label}</span><span>{b.v}%</span></div><div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${b.cls}`} style={{ width: `${b.v}%` }} /></div></div>
                      ))}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold text-slate-500"><span className="rounded-full bg-slate-100 px-2.5 py-1">Email 1 240</span><span className="rounded-full bg-slate-100 px-2.5 py-1">SMS 860</span><span className="rounded-full bg-slate-100 px-2.5 py-1">{ct.pushBar} 945</span></div>
                  </section>
                  <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)] sm:p-6">
                    <img src={phoneImg} alt={ct.recentPayments} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{ct.recentPayments}</h2>
                    <ul className="mt-4 space-y-3">{allPayments.slice(0, 4).map((p, i) => (<li key={`${p.unit}-${i}`} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"><span><b className="block text-sm text-[var(--navy)]">{p.resident} • {p.unit}</b><span className="text-xs text-slate-500">{p.status}</span></span><b className="text-sm text-[var(--navy)]">{p.amount}</b></li>))}</ul>
                  </section>
                </div>
              </div>
            )}

            {tab === "comm" && (
              <div className="mt-6 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-xl bg-white p-1 shadow-sm" role="group" aria-label={ct.comm}>
                    <button onClick={() => setCommScope("all")} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${commScope === "all" ? "bg-[var(--navy)] text-white" : "text-slate-600"}`}>{ct.allComm}</button>
                    <button onClick={() => setCommScope("one")} className={`rounded-lg px-4 py-2.5 text-sm font-bold ${commScope === "one" ? "bg-[var(--navy)] text-white" : "text-slate-600"}`}>{ct.oneComm}</button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[{ id: "all", label: ct.all }, { id: "Email", label: ct.emailBtn }, { id: "SMS", label: ct.smsBtn }, { id: "Powiadomienie", label: ct.pushBtn }].map((f) => (
                      <button key={f.id} onClick={() => setChannelFilter(f.id)} className={`rounded-full px-3.5 py-2 text-sm font-bold ${channelFilter === f.id ? "bg-[var(--blue)] text-white" : "bg-white text-slate-600 shadow-sm"}`}>{f.label}</button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 rounded-[20px] border border-slate-100 bg-white p-4 shadow-sm"><label className="text-sm font-bold">{xt.contact}<select value={contact} onChange={(e) => setContact(e.target.value)} className={`${inputCls} mt-1.5 w-auto min-w-[180px]`}><option>Anna K. — 12A</option><option>Carlos M. — 14B</option><option>Maria L. — 08C</option></select></label><span className="rounded-full bg-[#EFF4FF] px-3 py-1.5 text-xs font-bold text-[var(--blue)]">{currentLang.flag} {currentLang.name} • {contact}</span><button type="button" onClick={() => setBulk(!bulk)} aria-pressed={bulk} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${bulk ? "bg-[var(--blue)] text-white" : "bg-slate-100"}`}>{xt.bulkSend}{bulk ? " • ON" : ""}</button><button type="button" onClick={() => setShowBalance(!showBalance)} className="rounded-xl bg-[var(--navy)] px-4 py-2.5 text-sm font-bold text-white">{xt.balanceBtn}</button></div>
                {showBalance && <div className="rounded-[20px] border border-emerald-100 bg-emerald-50 p-4 text-sm"><p className="font-extrabold text-[var(--navy)]">{xt.balanceBtn} — {contact}</p><p className="mt-1 font-semibold text-slate-600">{ct.balance}: R$ 420 • {ct.paid} • {ct.balanceCol}: R$ 0</p></div>}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-blue-100 bg-[#EFF4FF] p-4"><p className="flex items-start gap-2 text-sm font-bold text-[var(--navy)]"><Sparkles size={17} className="mt-0.5 shrink-0 text-[var(--blue)]" /><span>{ac.navAgent} • {agentCommunity} — {acSettings.enabled ? ac.enabledOn : ac.enabledOff} • {agentWaitingCount} • {(t as any).agentStatusWaiting}</span></p><button type="button" onClick={() => setTab("agent")} className="rounded-xl bg-[var(--navy)] px-4 py-2.5 text-sm font-bold text-white">{(t as any).agentQueue} →</button></div>
                <form onSubmit={handleNewMessage} className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                  <img src={communityImg} alt={ct.newMessage} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{ct.newMessage}{bulk ? ` — ${xt.bulkSend}` : ` — ${contact}`}</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <label className="text-sm font-bold text-slate-700">{ct.subject}<input value={msgSubject} onChange={(e) => setMsgSubject(e.target.value)} className={`${inputCls} mt-1.5`} placeholder={ct.subject} /></label>
                    <label className="text-sm font-bold text-slate-700">{ct.channel}<select value={msgChannel} onChange={(e) => setMsgChannel(e.target.value)} className={`${inputCls} mt-1.5`}><option>Email</option><option>SMS</option><option>{ct.pushBtn}</option></select></label>
                    <label className="text-sm font-bold text-slate-700">{ct.tableCommunity}<select value={msgCommunity} onChange={(e) => setMsgCommunity(e.target.value)} className={`${inputCls} mt-1.5`}><option>Słoneczna 12</option><option>Parkowa 4</option></select></label>
                  </div>
                  <label className="mt-3 block text-sm font-bold text-slate-700">{ct.subject}<textarea value={msgBody} onChange={(e) => setMsgBody(e.target.value)} rows={4} className={`${inputCls} mt-1.5 h-auto py-3`} placeholder={ct.subject} /></label>
                  <button disabled={msgBusy} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white disabled:opacity-60"><Send size={16} />{msgBusy ? t.checking : ct.sendMessage}</button>
                </form>
                <div className="overflow-x-auto rounded-[20px] border border-slate-100 bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                  <table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="px-5 py-3.5">{ct.tableSubject}</th><th className="px-5 py-3.5">{ct.tableChannel}</th><th className="px-5 py-3.5">{ct.tableCommunity}</th><th className="px-5 py-3.5">{ct.tableStatus}</th></tr></thead><tbody>{allMessages.map((m, i) => (<tr key={i} className="border-b border-slate-50 last:border-0"><td className="px-5 py-3.5 font-bold text-[var(--navy)] [overflow-wrap:anywhere]">{m.subject}</td><td className="px-5 py-3.5">{m.channel}</td><td className="px-5 py-3.5">{m.community}</td><td className="px-5 py-3.5"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700">{m.status}</span></td></tr>))}</tbody></table>
                </div>
              </div>
            )}

            {tab === "finances" && (
              <div className="mt-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-[20px] bg-[var(--navy)] p-5 text-white"><p className="text-xs font-extrabold uppercase tracking-widest text-sky-300">{ct.balance} • {xt.address}</p><p className="mt-2 text-2xl font-extrabold">{balanceText}</p></div><div className="rounded-[20px] border bg-white p-5"><p className="text-sm font-bold text-slate-500">{xt.bills}</p><p className="mt-1 text-xl font-extrabold">R$ 12 080 • 24 {xt.bills}</p><p className="text-xs text-slate-500">Stripe / PIX • {xt.autoInv}</p></div><div className="rounded-[20px] border bg-white p-5"><p className="text-sm font-bold text-slate-500">{xt.income}</p><p className="mt-1 text-xl font-extrabold text-emerald-600">R$ 96 400</p><p className="text-xs text-slate-500">{xt.expense}: R$ 12 080</p></div></div>
                <section className="overflow-hidden rounded-[20px] border bg-white p-5"><img src={phoneImg} alt={xt.method} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold">{xt.method}</h2><div className="mt-3 flex flex-wrap gap-2">{["Stripe + PIX", "Karta / Card", "Apple Pay", "Google Pay"].map((m) => (<button key={m} onClick={() => setPayMethod(m)} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${payMethod === m ? "bg-[var(--navy)] text-white" : "bg-slate-100"}`}>{m}</button>))}</div><div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold"><label className="flex items-center gap-2"><input type="checkbox" checked={savedCard} onChange={(e) => setSavedCard(e.target.checked)} className="h-4 w-4 accent-[#2563EB]" />{xt.savedCard} •••• 4242</label><label className="flex items-center gap-2"><input type="checkbox" checked={autoPay} onChange={(e) => setAutoPay(e.target.checked)} className="h-4 w-4 accent-[#2563EB]" />{xt.autoPay}</label><label>{xt.limit} <input value={payLimit} onChange={(e) => setPayLimit(e.target.value)} className="ml-2 h-10 w-32 rounded-lg border px-2" /></label><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">{payMethod} • {savedCard ? xt.savedCard : ""} • {autoPay ? xt.autoPay : ""}</span></div></section>
                <div className="overflow-x-auto rounded-[20px] border border-slate-100 bg-white shadow-sm"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="px-5 py-3.5">{ct.unit}</th><th className="px-5 py-3.5">{ct.resident}</th><th className="px-5 py-3.5">{ct.balanceCol}</th><th className="px-5 py-3.5">{ct.status}</th><th className="px-5 py-3.5">{ct.action}</th></tr></thead><tbody>{allPayments.map((p, i) => (<tr key={`${p.unit}-${i}`} className="border-b border-slate-50 last:border-0"><td className="px-5 py-3.5 font-extrabold">{p.unit}</td><td className="px-5 py-3.5">{p.resident}</td><td className="px-5 py-3.5 font-bold">{p.amount}</td><td className="px-5 py-3.5"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700">{p.status}</span></td><td className="px-5 py-3.5"><div className="flex gap-2"><button disabled={consoleBusy} onClick={() => handlePay(p.unit, p.resident, p.amount)} className="rounded-lg bg-[var(--blue)] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-60">{ct.pay}</button><button onClick={() => setExpandedPay(expandedPay === `${p.unit}-${i}` ? "" : `${p.unit}-${i}`)} className="rounded-lg border px-3 py-2 text-xs font-bold">{xt.expand}</button></div>{expandedPay === `${p.unit}-${i}` && <div className="mt-2 rounded-xl bg-[#F6F8FB] p-3 text-xs leading-relaxed"><p className="font-extrabold">{xt.details} • {xt.invoice}</p><p>{ct.balanceCol}: {p.amount} • {xt.method}: {payMethod} • {xt.autoInv} • {xt.address}</p><p className="mt-1 font-semibold text-[var(--blue)]">Faktura / Invoice — {p.unit} — {p.resident}.pdf</p></div>}</td></tr>))}</tbody></table></div>
              </div>
            )}

            {tab === "residents" && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">{allPayments.map((p, i) => (<article key={i} className="overflow-hidden rounded-[20px] border border-slate-100 bg-white shadow-sm"><img src={communityImg} alt={p.resident} className="h-32 w-full object-cover" /><div className="flex items-center gap-3 p-5"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--navy)] font-extrabold text-white">{p.resident.slice(0, 1)}</span><div className="min-w-0"><h2 className="font-extrabold text-[var(--navy)] [overflow-wrap:anywhere]">{p.resident}</h2><p className="text-sm text-slate-500">{ct.unit} {p.unit} • {p.amount} • {p.status}</p></div><span className="ml-auto rounded-full bg-[#EFF4FF] px-2.5 py-1 text-xs font-bold text-[var(--blue)]">{currentLang.flag}</span></div></article>))}</div>
            )}

            {tab === "pool" && (
              <div className="mt-6 space-y-5">
                <section className="overflow-hidden rounded-[20px] border bg-white p-5"><img src={poolImg} alt="Pool" className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold">Pool — {xt.calendar} • {xt.stats}</h2><p className="mt-1 text-sm text-slate-500">Pool: 8 {ct.bookingsToday} • Gym: 6 • {xt.blocked}: {blockedSlots.length}</p><div className="mt-3 flex flex-wrap gap-2"><label className="text-sm font-bold">{ct.place}<select value={blockPlace} onChange={(e) => setBlockPlace(e.target.value)} className={`${inputCls} mt-1 w-auto`}><option>Pool</option><option>Gym</option></select></label><label className="text-sm font-bold">{ct.time}<select value={blockTime} onChange={(e) => setBlockTime(e.target.value)} className={`${inputCls} mt-1 w-auto`}><option>12:00 – 13:00</option><option>10:00 – 11:00</option><option>17:00 – 18:00</option></select></label><button type="button" onClick={() => setBlockedSlots((s) => [...s, `${blockPlace} • ${blockTime}`])} className="self-end rounded-xl bg-[var(--navy)] px-4 py-3 text-sm font-bold text-white">{xt.block}</button></div><ul className="mt-3 flex flex-wrap gap-2">{blockedSlots.map((b, i) => (<li key={i} className="flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">{b}<button onClick={() => setBlockedSlots(blockedSlots.filter((_, j) => j !== i))} aria-label="Usuń blokadę">×</button></li>))}</ul><div className="mt-4 grid gap-2 sm:grid-cols-2">{Object.keys(checklist).map((k) => (<label key={k} className="flex items-center gap-2 rounded-xl bg-[#F6F8FB] px-3 py-2.5 text-sm font-semibold"><input type="checkbox" checked={!!checklist[k]} onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })} className="h-4 w-4 accent-[#2563EB]" />{k} {checklist[k] ? `• ${ct.done}` : `• ${ct.planned}`}</label>))}</div></section>
                <form onSubmit={handleBooking} className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                  <h2 className="font-extrabold text-[var(--navy)]">{ct.addBooking}</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <label className="text-sm font-bold">{ct.place}<select value={bookingPlace} onChange={(e) => setBookingPlace(e.target.value)} className={`${inputCls} mt-1.5`}><option>Pool</option><option>Gym</option></select></label>
                    <label className="text-sm font-bold">{ct.time}<select value={bookingTime} onChange={(e) => setBookingTime(e.target.value)} className={`${inputCls} mt-1.5`}><option>10:00 – 11:00</option><option>17:00 – 18:00</option><option>18:00 – 19:00</option></select></label>
                    <label className="text-sm font-bold">{ct.resident}<input value={bookingName} onChange={(e) => setBookingName(e.target.value)} className={`${inputCls} mt-1.5`} placeholder={ct.resident} /></label>
                  </div>
                  <button disabled={consoleBusy} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white disabled:opacity-60"><Plus size={16} />{ct.addBooking}</button>
                </form>
                <div className="grid gap-4 md:grid-cols-2">
                  <section className="overflow-hidden rounded-[20px] border border-slate-100 bg-white p-5"><img src={poolImg} alt={ct.bookingsToday} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold">{ct.bookingsToday}</h2><ul className="mt-3 space-y-2.5">{allBookings.map((b, i) => (<li key={i} className="flex justify-between gap-3 border-b border-slate-50 pb-2.5 text-sm last:border-0"><span><b>{b.place}</b> • {b.time}</span><span className="text-slate-500">{b.resident}</span></li>))}</ul></section>
                  <section className="rounded-[20px] border border-slate-100 bg-white p-5"><h2 className="font-extrabold">{ct.tasks}</h2><ul className="mt-3 space-y-2.5 text-sm"><li className="flex gap-2"><CheckCircle2 className="text-emerald-600" size={18} /> {ct.done}: {ct.scan} / {ct.open} Pool — 08:00</li><li className="flex gap-2"><Clock className="text-amber-500" size={18} /> {ct.planned}: Gym — 19:00</li></ul><h3 className="mt-5 font-extrabold">{ct.procedures}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">Pool: chlor / pH / sprzątanie. Gym: sprzęt / wentylacja / grafik.</p></section>
                </div>
              </div>
            )}

            {tab === "gym" && (
              <div className="mt-6 space-y-5">
                <section className="overflow-hidden rounded-[20px] border bg-white p-5"><img src={gymImg} alt="Gym" className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold">Gym — {xt.calendar} • {xt.stats}</h2><p className="mt-1 text-sm text-slate-500">Gym: 6 {ct.bookingsToday} • {xt.blocked}: {blockedSlots.filter((b) => b.startsWith("Gym")).length}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setBlockedSlots((s) => [...s, "Gym • 12:00 – 13:00"])} className="rounded-xl bg-[var(--navy)] px-4 py-3 text-sm font-bold text-white">{xt.block} — Gym</button><button type="button" onClick={() => { setBookingPlace("Gym"); setTab("pool"); }} className="rounded-xl border px-4 py-3 text-sm font-bold">Pool / Gym — {ct.addBooking}</button></div></section>
                <form onSubmit={handleBooking} className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{ct.addBooking} — Gym</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-sm font-bold">{ct.time}<select value={bookingTime} onChange={(e) => setBookingTime(e.target.value)} className={`${inputCls} mt-1.5`}><option>10:00 – 11:00</option><option>17:00 – 18:00</option><option>18:00 – 19:00</option></select></label><label className="text-sm font-bold">{ct.resident}<input value={bookingName} onChange={(e) => setBookingName(e.target.value)} className={`${inputCls} mt-1.5`} placeholder={ct.resident} /></label><span className="self-end"><button disabled={consoleBusy} className="rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white disabled:opacity-60"><Plus size={16} className="inline" /> {ct.addBooking}</button></span></div></form>
                <section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{ct.tasks} • {ct.procedures}</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{Object.keys(checklist).filter((k) => k.startsWith("Gym")).map((k) => (<label key={k} className="flex items-center gap-2 rounded-xl bg-[#F6F8FB] px-3 py-2.5 text-sm font-semibold"><input type="checkbox" checked={!!checklist[k]} onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })} className="h-4 w-4 accent-[#2563EB]" />{k} {checklist[k] ? `• ${ct.done}` : `• ${ct.planned}`}</label>))}</div><ul className="mt-3 space-y-2 text-sm">{allBookings.filter((b) => b.place === "Gym").map((b, i) => (<li key={i} className="flex justify-between gap-3 border-b border-slate-50 pb-2"><span><b>Gym</b> • {b.time}</span><span>{b.resident}</span></li>))}</ul></section>
              </div>
            )}
            {tab === "chats" && (
              <div className="mt-6 grid gap-4 lg:grid-cols-[240px_1fr]">
                <div className="rounded-[20px] border border-slate-100 bg-white p-3 shadow-sm">{["Anna K. — 12A", "Carlos M. — 14B", "Maria L. — 08C"].map((c) => (<button key={c} onClick={() => setActiveChat(c)} className={`w-full rounded-xl px-3 py-3 text-left text-sm font-bold ${activeChat === c ? "bg-[#EFF4FF] text-[var(--blue)]" : "text-slate-700 hover:bg-slate-50"}`}>{c}</button>))}</div>
                <section className="overflow-hidden rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm"><img src={communityImg} alt={activeChat} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold">{activeChat}</h2><p className="mt-1 text-sm text-slate-500">{ct.chatsSub}</p><div className="mt-4 space-y-2">{chatSent.map((m, i) => (<p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-[var(--navy)] px-3.5 py-2.5 text-sm font-semibold text-white [overflow-wrap:anywhere]">{m}</p>))}</div><form onSubmit={async (e) => { e.preventDefault(); if (!chatText.trim()) return; const text = chatText.trim(); setChatText(""); setChatSent((s) => [...s, text]); try { await createConsoleRow("serviceapp_messages", { subject: text, channel: "Chat", community: "Słoneczna 12", status: ct.sent }); await reloadConsole(); showToast(ct.messageSaved); } catch { /* chat stays local */ } }} className="mt-4 flex gap-2"><input value={chatText} onChange={(e) => setChatText(e.target.value)} className={inputCls} placeholder={ct.typeMessage} /><button className="shrink-0 rounded-xl bg-[var(--blue)] px-5 font-bold text-white"><Send size={17} /></button></form></section>
              </div>
            )}

            {tab === "voting" && (
              <div className="mt-6 space-y-5"><section className="overflow-hidden rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6"><img src={buildingImg} alt={ct.votingTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold">{ct.votingTitle}</h2><p className="mt-1 text-sm text-slate-600">{ct.votingSub}</p><p className="mt-5 font-bold">Remont klatki — budżet 2025</p><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => setVoteChoice(ct.voteYes)} className={`rounded-xl px-5 py-3 text-sm font-bold ${voteChoice === ct.voteYes ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"}`}>{ct.voteYes}</button><button onClick={() => setVoteChoice(ct.voteNo)} className={`rounded-xl px-5 py-3 text-sm font-bold ${voteChoice === ct.voteNo ? "bg-rose-600 text-white" : "bg-rose-50 text-rose-700"}`}>{ct.voteNo}</button></div><p className="mt-3 text-sm text-slate-500">{voteChoice || ""}</p><button disabled={!voteChoice || consoleBusy} onClick={handleVote} className="mt-3 rounded-xl bg-[var(--navy)] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{ct.voteBtn}</button><div className="mt-5 rounded-2xl bg-[#F6F8FB] p-4 text-sm"><p className="font-extrabold">Protokół / PDF — Za: 68% • Przeciw: 32%</p><p className="mt-1 text-slate-600">Wyniki, lista głosów i gotowy protokół PDF na tym samym ekranie.</p></div></section><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">Głosowania — historia</h2><ul className="mt-3 space-y-2 text-sm"><li className="flex justify-between gap-3 border-b pb-2"><span>Remont klatki — budżet 2025</span><span className="font-bold">Za 68%</span></li><li className="flex justify-between gap-3 border-b pb-2"><span>Basen — godziny otwarcia</span><span className="font-bold">Za 74%</span></li><li className="flex justify-between gap-3"><span>Regulamin — cisza nocna</span><span className="font-bold">Za 91%</span></li></ul></section></div>
            )}

            {tab === "files" && (
              <div className="mt-6 space-y-5">
                <div className="rounded-[20px] border bg-white p-5"><label className="flex flex-wrap items-center gap-3 text-sm font-bold">{xt.iconSize}: {iconSize}px<input type="range" min={64} max={160} value={iconSize} onChange={(e) => setIconSize(Number(e.target.value))} className="w-48 accent-[#2563EB]" /><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{iconSize}px</span></label><form onSubmit={async (e) => { e.preventDefault(); if (!scanName.trim()) return; await handleFile(e as any); setScanName(""); }} className="mt-4 flex flex-wrap gap-2"><input value={scanName} onChange={(e) => { setScanName(e.target.value); setFileName(e.target.value); }} className={`${inputCls} max-w-sm`} placeholder={ct.fileName} /><button type="submit" disabled={consoleBusy} className="inline-flex items-center gap-2 rounded-xl bg-[var(--navy)] px-5 py-3 font-bold text-white disabled:opacity-60"><ScanLine size={17} />{xt.scanDoc} — {ct.scan}</button><span className="self-center text-xs font-semibold text-slate-500">Telefon / kamera • nazwa przy zapisie: {scanName || "—"}</span></form></div>
                <form onSubmit={handleFile} className="flex flex-wrap gap-2 rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm"><input value={fileName} onChange={(e) => setFileName(e.target.value)} className={`${inputCls} max-w-sm`} placeholder={ct.fileName} /><button disabled={consoleBusy} className="inline-flex items-center gap-2 rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white disabled:opacity-60"><FilePlus2 size={17} />{xt.addDoc}</button><button type="button" onClick={() => { setFileName("Skan — dokument.pdf"); showToast(ct.scan); }} className="inline-flex items-center gap-2 rounded-xl border px-5 py-3 font-bold"><ScanLine size={17} />{ct.scan}</button></form>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{allFiles.map((f, i) => (<article key={`${f.name}-${i}`} className="relative overflow-hidden rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm"><img src={photoFor(f.name)} alt={f.name} className="mb-4 h-36 w-full rounded-2xl object-cover" /><div className="flex items-start justify-between gap-2"><span className="grid place-items-center rounded-2xl bg-[#EFF4FF] text-[var(--blue)]" style={{ width: iconSize, height: iconSize }}><FileText size={Math.max(22, iconSize / 3)} /></span><button onClick={() => setOpenedFile(f.name)} className="flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 text-xs font-bold"><Eye size={14} />{ct.open}</button></div><h2 className="mt-3 font-extrabold text-[var(--navy)] [overflow-wrap:anywhere]">{f.name}</h2><p className="text-xs text-slate-500">{f.type} • {f.size} {signedFiles.includes(f.name) ? `• ${ct.signed}` : ""}</p><div className="mt-4 flex flex-wrap items-center gap-2"><button disabled={consoleBusy} onClick={() => handleSign(f.name)} className="flex items-center gap-1 rounded-lg bg-[var(--navy)] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"><PenLine size={14} />{ct.sign}</button><label className="text-xs font-bold">{xt.signaturePos}<select value={signedPos[f.name] || "Dół — prawo"} onChange={(e) => setSignedPos({ ...signedPos, [f.name]: e.target.value })} className="ml-1 h-8 rounded-lg border px-1"><option>Dół — prawo</option><option>Dół — lewo</option><option>Góra — prawo</option></select></label></div>{signedFiles.includes(f.name) && <p className="mt-3 rounded-lg bg-emerald-50 px-2 py-1.5 text-xs font-bold text-emerald-700">✍ {ct.signed} • {xt.signaturePos}: {signedPos[f.name] || "Dół — prawo"}</p>}{openedFile === f.name && <p className="mt-3 rounded-xl bg-[#F6F8FB] p-3 text-xs font-semibold text-slate-600">{f.name} — {ct.open}{signedFiles.includes(f.name) ? ` • ${xt.fileSignedAt}: ${signedPos[f.name] || "Dół — prawo"}` : ""}</p>}</article>))}</div>
              </div>
            )}

            {tab === "staff" && (
              <div className="mt-6 space-y-5"><section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold">{ct.roles}</h2><div className="mt-4 space-y-3">{[{ label: ct.board, v: permBoard, s: setPermBoard }, { label: ct.security, v: permSecurity, s: setPermSecurity }, { label: ct.accountant, v: permAccountant, s: setPermAccountant }].map((r) => (<div key={r.label} className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F8FB] px-4 py-3.5"><span className="font-bold">{r.label} — {ct.canEdit}</span><button onClick={() => handlePerm(r.label, !r.v, r.s)} aria-pressed={r.v} className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${r.v ? "bg-emerald-500" : "bg-slate-300"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${r.v ? "translate-x-5" : ""}`} /></button></div>))}</div><div className="mt-4 flex flex-wrap gap-2">{["Zarządca", "Obsługa Basenu/Siłowni", "Sprzątanie", "Dodatkowy Zarządca"].map((r) => (<span key={r} className="rounded-full bg-[#EFF4FF] px-3 py-1.5 text-xs font-bold text-[var(--blue)]">{r}</span>))}</div></section><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{xt.newStaff}</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-sm font-bold">Rola<select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className={`${inputCls} mt-1.5`}><option>Zarządca</option><option>Board</option><option>Security</option><option>Accountant</option><option>Obsługa Basenu/Siłowni</option><option>Sprzątanie</option><option>Dodatkowy Zarządca</option></select></label><label className="text-sm font-bold">{xt.workHours}<input value={staffHours} onChange={(e) => setStaffHours(e.target.value)} className={`${inputCls} mt-1.5`} /></label><label className="text-sm font-bold">{xt.access}<input value={accessHours} onChange={(e) => setAccessHours(e.target.value)} className={`${inputCls} mt-1.5`} /></label></div><button type="button" onClick={async () => { try { await createConsoleRow("serviceapp_staff_permissions", { role: staffRole, canEdit: true, workHours: staffHours, accessHours, language: lang }); showToast(xt.staffSaved); } catch { showToast(t.loginError); } }} className="mt-4 rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white">{xt.saveStaff}</button><p className="mt-3 text-sm text-slate-600">{staffRole} • {xt.workHours}: {staffHours} • {xt.access}: {accessHours}</p></section></div>
            )}

            {tab === "reports" && (
              <div className="mt-6 space-y-5"><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{xt.reports}</h2><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold">{xt.audience}<select value={reportAudience} onChange={(e) => setReportAudience(e.target.value)} className={`${inputCls} mt-1.5`}><option>Administrator</option><option>Księgowy</option><option>Zarząd</option><option>Mieszkaniec</option></select></label><label className="text-sm font-bold">{xt.countryRules}<select value={reportCountry} onChange={(e) => setReportCountry(e.target.value)} className={`${inputCls} mt-1.5`}><option value="">{xt.countryRules}</option>{COUNTRY_NAMES[lang].map((c) => <option key={c}>{c}</option>)}</select></label></div><p className="mt-3 rounded-xl bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-800">{xt.privacy}</p><button type="button" onClick={async () => { try { await createConsoleRow("serviceapp_settings", { reportAudience, reportCountry, language: lang, type: "report" }); showToast(ct.saved); } catch { showToast(t.loginError); } }} className="mt-4 rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white">{ct.saveSettings}</button></section><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{xt.reports} — {reportAudience} • {reportCountry}</h2>{reportAudience === "Mieszkaniec" ? <p className="mt-3 text-sm leading-relaxed">Anna K. — 12A • {ct.balance}: R$ 420 • {ct.paid} • {xt.privacy}</p> : <ul className="mt-3 space-y-2 text-sm"><li className="flex justify-between gap-3 border-b pb-2"><span>{xt.income}</span><b>R$ 96 400</b></li><li className="flex justify-between gap-3 border-b pb-2"><span>{xt.expense}</span><b>R$ 12 080</b></li><li className="flex justify-between gap-3"><span>{ct.balance}</span><b>{balanceText}</b></li></ul>}</section></div>
            )}
            {tab === "compliance" && (
              <div className="mt-6 space-y-5"><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{xt.compliance}</h2><p className="mt-1 text-sm text-slate-600">{xt.reminders} • LGPD + NBR 5674 • {xt.address}</p><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-2 pr-3">Termin</th><th className="py-2 pr-3">Kanał</th><th className="py-2 pr-3">{xt.autoMon}</th><th className="py-2">{xt.autoInv}</th></tr></thead><tbody><tr className="border-b"><td className="py-3 pr-3 font-bold">Przegląd LGPD — 15.06</td><td className="py-3 pr-3">SMS / Email / {ct.pushBtn}</td><td className="py-3 pr-3 text-emerald-700 font-bold">ON • 24h</td><td className="py-3 font-bold">ON</td></tr><tr className="border-b"><td className="py-3 pr-3 font-bold">NBR 5674 — przegląd basenu</td><td className="py-3 pr-3">Email / {ct.pushBtn}</td><td className="py-3 pr-3 text-emerald-700 font-bold">ON • 24h</td><td className="py-3 font-bold">ON</td></tr><tr><td className="py-3 pr-3 font-bold">Audyt dokumentów</td><td className="py-3 pr-3">SMS</td><td className="py-3 pr-3 text-emerald-700 font-bold">ON</td><td className="py-3 font-bold">ON</td></tr></tbody></table></div><button type="button" onClick={async () => { try { await createConsoleRow("serviceapp_settings", { compliance: "LGPD+NBR5674", language: lang, type: "compliance" }); showToast(ct.saved); } catch { showToast(t.loginError); } }} className="mt-4 rounded-xl bg-[var(--navy)] px-5 py-3 font-bold text-white">{ct.saveSettings}</button></section><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">Kalendarz Compliance</h2><ul className="mt-3 space-y-2 text-sm"><li className="flex justify-between gap-3"><span>15.06 — LGPD</span><span className="font-bold">SMS / Email</span></li><li className="flex justify-between gap-3"><span>22.06 — NBR 5674</span><span className="font-bold">Email</span></li></ul></section></div>
            )}
            {tab === "migration" && (
              <div className="mt-6 space-y-5"><section className="rounded-[20px] border bg-white p-5"><h2 className="font-extrabold">{xt.migration} — {xt.steps}</h2><div className="mt-4 flex flex-wrap gap-2">{[1, 2, 3].map((s) => (<button key={s} onClick={() => setMigStep(s)} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${migStep === s ? "bg-[var(--navy)] text-white" : "bg-slate-100"}`}>Krok {s}</button>))}</div>{migStep === 1 && <div className="mt-4"><label className="text-sm font-bold">Źródło<select value={migSource} onChange={(e) => setMigSource(e.target.value)} className={`${inputCls} mt-1.5 max-w-sm`}><option>Superlógica</option><option>uCondo</option><option>TownSq</option><option>CSV</option></select></label><p className="mt-2 text-sm text-slate-600">Źródło: {migSource} • CSV / Superlógica / uCondo / TownSq</p></div>}{migStep === 2 && <div className="mt-4"><h3 className="font-extrabold">{xt.mapping}</h3><ul className="mt-2 space-y-2 text-sm"><li className="flex justify-between gap-3 rounded-xl bg-[#F6F8FB] px-3 py-2"><span>Mieszkaniec → Resident</span><b>OK</b></li><li className="flex justify-between gap-3 rounded-xl bg-[#F6F8FB] px-3 py-2"><span>Saldo → Balance</span><b>OK</b></li><li className="flex justify-between gap-3 rounded-xl bg-[#F6F8FB] px-3 py-2"><span>Rezerwacja → Booking</span><b>OK</b></li></ul></div>}{migStep === 3 && <div className="mt-4"><h3 className="font-extrabold">{xt.testImport}</h3><label className="mt-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={migTest} onChange={(e) => setMigTest(e.target.checked)} className="h-4 w-4 accent-[#2563EB]" />{xt.testImport}</label><button type="button" onClick={async () => { setMigResult(xt.testDone); try { await createConsoleRow("serviceapp_settings", { migrationSource: migSource, testImport: true, language: lang, type: "migration" }); } catch {} }} className="mt-3 rounded-xl bg-[var(--blue)] px-5 py-3 font-bold text-white">{xt.runTest}</button>{migResult && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-bold text-emerald-800">{migResult}</p>}</div>}</section></div>
            )}
            {tab === "agent" && (
              <div className="mt-6 space-y-5">
                <section className="rounded-[20px] bg-[var(--navy)] p-5 text-white sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300">{(t as any).agentLabel} • {(t as any).heroNew}</p><h2 className="mt-2 max-w-2xl text-[clamp(1.4rem,3vw,2rem)] font-extrabold leading-tight">{(t as any).agentTitle}</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">{(t as any).agentSub}</p></div><div className="rounded-2xl bg-white/10 px-4 py-3 text-center"><p className="text-2xl font-extrabold leading-none">24</p><p className="mt-1 text-xs font-bold text-slate-300">{(t as any).agentToday}</p></div></div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-white/10 p-4"><p className="text-sm font-extrabold">{(t as any).agentModeFinance}</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => setAgentModeFinance("approval")} aria-pressed={agentModeFinance === "approval"} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${agentModeFinance === "approval" ? "bg-white text-[var(--navy)]" : "bg-white/10"}`}>{(t as any).agentModeApproval}</button><button onClick={() => setAgentModeFinance("auto")} aria-pressed={agentModeFinance === "auto"} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${agentModeFinance === "auto" ? "bg-white text-[var(--navy)]" : "bg-white/10"}`}>{(t as any).agentModeAuto}</button></div></div>
                    <div className="rounded-2xl bg-white/10 p-4"><p className="text-sm font-extrabold">{(t as any).agentModeDocs}</p><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => setAgentModeDocs("auto")} aria-pressed={agentModeDocs === "auto"} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${agentModeDocs === "auto" ? "bg-white text-[var(--navy)]" : "bg-white/10"}`}>{(t as any).agentModeAuto}</button><button onClick={() => setAgentModeDocs("approval")} aria-pressed={agentModeDocs === "approval"} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${agentModeDocs === "approval" ? "bg-white text-[var(--navy)]" : "bg-white/10"}`}>{(t as any).agentModeApproval}</button></div></div>
                  </div>
                  <p className="mt-4 flex items-start gap-2 rounded-xl bg-white/10 px-3.5 py-3 text-sm font-semibold text-slate-200"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-300" />{(t as any).agentSafety}</p>
                </section>

                <div className="grid items-start gap-5 lg:grid-cols-3">
                  <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                    <img src={phoneImg} alt={(t as any).agentQueue} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{(t as any).agentQueue}</h2>
                    <ul className="mt-4 space-y-3">{(t as any).agentTasks.map((task: any, i: number) => { const status = agentStatuses[i] || task.status; return (<li key={i}><button onClick={() => { setAgentSelected(i); setAgentEditText(task.doc); }} aria-pressed={agentSelected === i} className={`w-full rounded-2xl border p-4 text-left transition ${agentSelected === i ? "border-[var(--blue)] bg-[#EFF4FF]" : "border-slate-100 bg-white hover:border-slate-200"}`}><span className="flex items-center justify-between gap-2"><b className="text-sm text-[var(--navy)] [overflow-wrap:anywhere]">{task.resident}</b><span className="text-xs font-bold text-slate-500">{task.time}</span></span><span className="mt-1 block text-sm text-slate-600 [overflow-wrap:anywhere]">{task.request}</span><span className="mt-2 flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold">{task.kind}</span><span className="text-xs font-bold">{task.flag} {task.langName}</span><span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${status === (t as any).agentStatusDone ? "bg-emerald-50 text-emerald-700" : status === (t as any).agentStatusWaiting ? "bg-amber-50 text-amber-800" : "bg-sky-50 text-sky-700"}`}>{status}</span></span></button></li>); })}</ul>
                  </section>

                  <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                    <img src={communityImg} alt={(t as any).agentDoneTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{(t as any).agentDoneTitle}</h2>
                    <ul className="mt-4 space-y-3">{(t as any).agentDoneItems.map((x: string, i: number) => (<li key={i} className="rounded-2xl bg-[#F6F8FB] p-3.5 text-sm font-semibold leading-relaxed text-slate-700 [overflow-wrap:anywhere]"><span className="mb-2 flex items-center gap-2 font-extrabold text-[var(--navy)]"><Sparkles size={15} className="text-[var(--blue)]" /> Agent AI</span>{x}</li>))}</ul>
                    <div className="mt-4 grid gap-2"><button onClick={() => setAgentDocOpen((t as any).agentTasks[agentSelected].doc)} className="rounded-xl border px-4 py-3 text-sm font-bold text-[var(--navy)]">{(t as any).agentViewDoc}</button><button onClick={() => setAgentMsgOpen((t as any).agentTasks[agentSelected].channel)} className="rounded-xl bg-[var(--navy)] px-4 py-3 text-sm font-bold text-white">{(t as any).agentViewMsg}</button></div>
                    {agentDocOpen && <p className="mt-3 rounded-xl bg-[#EFF4FF] px-3.5 py-3 text-sm font-semibold text-[var(--navy)] [overflow-wrap:anywhere]">{agentDocOpen} • {(t as any).agentLanguageNote}</p>}
                    {agentMsgOpen && <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm font-semibold text-emerald-800 [overflow-wrap:anywhere]">{(t as any).agentTasks[agentSelected].flag} {(t as any).agentTasks[agentSelected].langName} • {agentMsgOpen} • {(t as any).agentTasks[agentSelected].doc}</p>}
                  </section>

                  <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                    <img src={buildingImg} alt={(t as any).agentApproveTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{(t as any).agentApproveTitle}</h2>
                    {(() => { const task = (t as any).agentTasks[agentSelected]; const status = agentStatuses[agentSelected] || task.status; return (<div className="mt-4"><p className="font-extrabold text-[var(--navy)] [overflow-wrap:anywhere]">{task.resident} — {task.kind}</p><p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">{task.request} • {task.time} • {task.flag} {task.langName}</p><p className="mt-3 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold text-slate-700 [overflow-wrap:anywhere]">{task.doc}</p><label className="mt-3 block text-sm font-bold">{(t as any).agentEditBtn}<textarea value={agentEditText} onChange={(e) => setAgentEditText(e.target.value)} rows={3} className={`${inputCls} mt-1.5 h-auto py-3`} /></label><div className="mt-3 grid gap-2"><button disabled={consoleBusy} onClick={() => handleAgentApprove(agentSelected)} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{(t as any).agentApproveBtn}</button><button onClick={async () => { await saveAgentAction("edit", task); showToast((t as any).agentEditBtn); }} className="rounded-xl border px-4 py-3 text-sm font-bold">{(t as any).agentEditBtn}</button><button onClick={() => handleAgentReject(agentSelected)} className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{(t as any).agentRejectBtn}</button></div><p className="mt-3 text-xs font-bold text-slate-500">{(t as any).agentLanguageNote} • {task.channel}</p><p className="mt-1 text-xs font-bold text-slate-500">{(t as any).agentSafety}</p><p aria-live="polite" className="mt-2 text-sm font-bold text-emerald-700">{status === (t as any).agentStatusDone ? (t as any).agentStatusDone : ""}</p></div>); })()}
                  </section>
                </div>

                <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6"><img src={phoneImg} alt={(t as any).agentStepsTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{(t as any).agentStepsTitle}</h2><ol className="mt-4 space-y-3">{(t as any).agentSteps.map((s: string, i: number) => (<li key={i} className="flex gap-3 rounded-2xl bg-[#F6F8FB] p-4 text-sm leading-relaxed text-slate-700"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--navy)] text-xs font-extrabold text-white">{i + 1}</span><span className="[overflow-wrap:anywhere]">{s}</span></li>))}</ol></section>

                <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6"><img src={phoneImg} alt={(t as any).agentSettingsTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{(t as any).agentSettingsTitle} — Settings / Agent AI</h2><div className="mt-5 grid gap-5 lg:grid-cols-2"><div><h3 className="font-extrabold text-[var(--navy)]">{(t as any).agentCanTitle}</h3><div className="mt-3 space-y-2">{(t as any).agentCanItems.map((x: string, i: number) => (<label key={i} className="flex items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold"><input type="checkbox" checked={!!agentAllow[i]} onChange={(e) => setAgentAllow({ ...agentAllow, [i]: e.target.checked })} className="h-4 w-4 accent-[#2563EB]" /><span className="[overflow-wrap:anywhere]">{x}</span></label>))}</div></div><div><h3 className="font-extrabold text-[var(--navy)]">{(t as any).agentCannotTitle}</h3><ul className="mt-3 space-y-2">{(t as any).agentCannotItems.map((x: string, i: number) => (<li key={i} className="flex items-center gap-2.5 rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-semibold text-rose-800"><Lock size={15} /> <span className="[overflow-wrap:anywhere]">{x} — {(t as any).agentModeApproval}</span></li>))}</ul><h3 className="mt-5 font-extrabold text-[var(--navy)]">{(t as any).agentLimitsTitle}</h3><p className="mt-2 rounded-xl bg-amber-50 px-3.5 py-3 text-sm font-semibold leading-relaxed text-amber-800">{(t as any).agentLimitsText}</p><p className="mt-3 text-sm font-semibold text-slate-600">{(t as any).agentLanguageNote}</p></div></div><button disabled={consoleBusy} onClick={handleAgentSaveSettings} className="mt-5 rounded-xl bg-[var(--blue)] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{ct.saveSettings}</button>{agentSettingsSaved && <p className="mt-3 text-sm font-bold text-emerald-700">{agentSettingsSaved}</p>}</section>

                <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm"><img src={buildingImg} alt={(t as any).agentAuditTitle} className="mb-4 h-40 w-full rounded-2xl object-cover" /><h2 className="font-extrabold text-[var(--navy)]">{(t as any).agentAuditTitle}</h2><p className="mt-1 text-sm text-slate-500">LGPD • {(t as any).agentLanguageNote}</p><ul className="mt-4 space-y-2">{[...agentAudit, ...(t as any).agentAuditItems].map((x: string, i: number) => (<li key={i} className="rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{x}</li>))}</ul></section>
              </div>
            )}
            {tab === "settings" && (
              <div className="mt-6 space-y-5">
              <section className="overflow-hidden rounded-[20px] border border-slate-100 bg-white shadow-sm">
                <div className="bg-[var(--navy)] p-5 text-white sm:p-6"><p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300"><Sparkles size={15} /> {ac.navAgent}</p><img src={phoneImg} alt={ac.perTitle} className="mt-4 h-40 w-full rounded-2xl object-cover" /><h2 className="mt-4 text-[clamp(1.3rem,3vw,1.8rem)] font-extrabold leading-tight">{ac.perTitle}</h2><p className="mt-2 text-sm leading-relaxed text-slate-300">{ac.perSub}</p></div>
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#EFF4FF] p-4"><label className="text-sm font-extrabold text-[var(--navy)]">{ac.communityLabel}<select value={agentCommunity} onChange={(e) => { setAgentCommunity(e.target.value); setAgentCommunityMsg(""); }} className={`${inputCls} mt-1.5 w-auto min-w-[220px]`}>{AGENT_COMMUNITIES.map((c) => <option key={c}>{c}</option>)}</select></label><span className="text-sm font-semibold text-slate-600">{ac.communityNote}</span><span className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${acSettings.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{acSettings.enabled ? ac.enabledOn : ac.enabledOff}</span></div>
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[#F6F8FB] px-4 py-3.5"><span className="font-bold text-[var(--navy)]">{ac.enabled}</span><button type="button" onClick={() => updateAgentCommunity({ enabled: !acSettings.enabled })} aria-pressed={acSettings.enabled} className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${acSettings.enabled ? "bg-emerald-500" : "bg-slate-300"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${acSettings.enabled ? "translate-x-5" : ""}`} /></button></div>
                  <div className="mt-5 grid gap-5 lg:grid-cols-2">
                    <div><h3 className="font-extrabold text-[var(--navy)]">{ac.modesTitle}</h3><div className="mt-3 space-y-3">{([{ key: "finance", label: ac.modeFinance }, { key: "rules", label: ac.modeRules }, { key: "confirmations", label: ac.modeConfirm }, { key: "announcements", label: ac.modeAnnounce }] as const).map((m) => (<div key={m.key} className="rounded-2xl border border-slate-100 p-3.5"><p className="text-sm font-bold text-[var(--navy)] [overflow-wrap:anywhere]">{m.label}</p><div className="mt-2.5 flex flex-wrap gap-2"><button type="button" onClick={() => updateAgentCommunity({ modes: { ...acSettings.modes, [m.key]: "auto" } })} aria-pressed={acSettings.modes[m.key] === "auto"} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${acSettings.modes[m.key] === "auto" ? "bg-[var(--navy)] text-white" : "bg-slate-100"}`}>{ac.autoLabel}</button><button type="button" onClick={() => updateAgentCommunity({ modes: { ...acSettings.modes, [m.key]: "approval" } })} aria-pressed={acSettings.modes[m.key] === "approval"} className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${acSettings.modes[m.key] === "approval" ? "bg-[var(--blue)] text-white" : "bg-slate-100"}`}>{ac.approvalLabel}</button></div></div>))}</div></div>
                    <div><h3 className="font-extrabold text-[var(--navy)]">{ac.resendTitle}</h3><div className="mt-3 space-y-2">{ac.resendItems.map((x, i) => (<label key={x} className="flex items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold"><input type="checkbox" checked={!!acSettings.resend[i]} onChange={(e) => { const next = [...acSettings.resend]; next[i] = e.target.checked; updateAgentCommunity({ resend: next }); }} className="h-4 w-4 accent-[#2563EB]" /><span className="[overflow-wrap:anywhere]">{x}</span></label>))}<div className="mt-4 rounded-2xl bg-rose-50 p-4"><h4 className="font-extrabold text-rose-800">{ac.neverTitle}</h4><ul className="mt-2 space-y-1.5">{ac.neverItems.map((x) => (<li key={x} className="flex items-center gap-2 text-sm font-semibold text-rose-800"><Lock size={14} /> <span className="[overflow-wrap:anywhere]">{x}</span></li>))}</ul><p className="mt-2 text-xs font-semibold text-rose-700">{ac.neverNote}</p></div></div></div>
                  </div>
                  <div className="mt-5 grid gap-5 lg:grid-cols-2">
                    <div><h3 className="font-extrabold text-[var(--navy)]">{ac.langTitle}</h3><div className="mt-3 space-y-2"><label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold"><input type="radio" name="agent-lang" checked={acSettings.langMode === "community"} onChange={() => updateAgentCommunity({ langMode: "community" })} className="h-4 w-4 accent-[#2563EB]" />{ac.langCommunity} • {currentLang.flag} {currentLang.name}</label><label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold"><input type="radio" name="agent-lang" checked={acSettings.langMode === "resident"} onChange={() => updateAgentCommunity({ langMode: "resident" })} className="h-4 w-4 accent-[#2563EB]" />{ac.langResident}</label></div><h3 className="mt-5 font-extrabold text-[var(--navy)]">{ac.approverTitle}</h3><label className="mt-3 block text-sm font-bold">{ac.approverLabel}<select value={acSettings.approver} onChange={(e) => updateAgentCommunity({ approver: e.target.value })} className={`${inputCls} mt-1.5`}><option>Zarządca</option><option>Board</option><option>Accountant</option><option>Board / Zarządca</option></select></label></div>
                    <div><h3 className="font-extrabold text-[var(--navy)]">{ac.channelsTitle}</h3><div className="mt-3 space-y-2">{([{ key: "email", label: ac.channelEmail }, { key: "sms", label: ac.channelSms }, { key: "push", label: ac.channelPush }] as const).map((ch) => (<label key={ch.key} className="flex items-center gap-2.5 rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-sm font-semibold"><input type="checkbox" checked={!!acSettings.channels[ch.key]} onChange={(e) => updateAgentCommunity({ channels: { ...acSettings.channels, [ch.key]: e.target.checked } })} className="h-4 w-4 accent-[#2563EB]" />{ch.label}</label>))}<p className="mt-3 text-sm font-bold">{ac.quietLabel}</p><div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">{ac.quietFrom}<input type="time" value={acSettings.quietFrom} onChange={(e) => updateAgentCommunity({ quietFrom: e.target.value })} className="h-11 rounded-xl border border-slate-200 px-3" />{ac.quietTo}<input type="time" value={acSettings.quietTo} onChange={(e) => updateAgentCommunity({ quietTo: e.target.value })} className="h-11 rounded-xl border border-slate-200 px-3" /></div><h3 className="mt-5 font-extrabold text-[var(--navy)]">{ac.limitTitle}</h3><label className="mt-3 block text-sm font-bold">{ac.limitLabel}<input type="number" min={1} max={10} value={acSettings.limit} onChange={(e) => updateAgentCommunity({ limit: Number(e.target.value) || 3 })} className={`${inputCls} mt-1.5`} /></label><p className="mt-2 text-xs font-semibold text-slate-500">{ac.limitNote}</p></div></div>
                  </div>
                  <div className="mt-5 rounded-2xl bg-[var(--navy)] p-4 text-white sm:p-5"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300">{ac.previewLabel} • {agentCommunity}</p><p className="mt-2 text-[16px] font-bold leading-snug">{agentCommunity} — {ac.navAgent} {acStatsCurrent.cases} {ac.previewCases}, {ac.previewSaved} ~{acStatsCurrent.hours} {ac.previewHours}.</p><p className="mt-2 text-sm text-slate-300">{acSettings.enabled ? ac.enabledOn : ac.enabledOff} • {acSettings.approver} • {acSettings.langMode === "resident" ? ac.langResident : `${ac.langCommunity} — ${currentLang.name}`}</p></div>
                  <button type="button" disabled={agentCommunityBusy} onClick={handleSaveAgentCommunity} className="mt-5 rounded-xl bg-[var(--blue)] px-5 py-3.5 text-sm font-bold text-white disabled:opacity-60">{agentCommunityBusy ? t.checking : ac.saveBtn}</button>
                  {agentCommunityMsg && <p role="status" className="mt-3 text-sm font-bold text-emerald-700">{agentCommunityMsg}</p>}
                </div>
              </section>
              <form onSubmit={handleSaveSettings} className="space-y-4 rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="font-extrabold">{ct.settingsTitle} — {xt.address}</h2>
                <p className="text-sm text-slate-600">Settings PER WSPÓLNOTA / per konto • {ct.payments} per kraj • Stripe • {currentLang.flag} {currentLang.name}</p>
                <label className="block text-sm font-bold">{ct.language}<div className="mt-2 flex flex-wrap gap-2">{LANGS.map((l) => (<button type="button" key={l.id} onClick={() => changeLang(l.id)} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${lang === l.id ? "bg-[var(--navy)] text-white" : "bg-slate-100 text-slate-700"}`}>{l.flag} {l.name}</button>))}</div></label>
                <div className="rounded-2xl border border-blue-100 bg-[#EFF4FF] p-4"><p className="flex items-center gap-2 font-extrabold text-[var(--navy)]"><Sparkles size={17} className="text-[var(--blue)]" /> {(t as any).agentSettingsTitle}</p><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{(t as any).agentModeFinance} • {(t as any).agentModeDocs} • {(t as any).agentLimitsText}</p><button type="button" onClick={() => setTab("agent")} className="mt-3 rounded-xl bg-[var(--navy)] px-4 py-2.5 text-sm font-bold text-white">{(t as any).agentLabel} — {(t as any).agentSettingsTitle}</button></div>
                {[{ label: ct.payments, v: setStripe, s: setSetStripe }, { label: ct.lgpd, v: setLgpd, s: setSetLgpd }, { label: ct.nbr, v: setNbr, s: setSetNbr }].map((r) => (<div key={r.label} className="flex items-center justify-between gap-3 rounded-2xl bg-[#F6F8FB] px-4 py-3.5"><span className="font-bold">{r.label}</span><button type="button" onClick={() => r.s(!r.v)} aria-pressed={r.v} className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${r.v ? "bg-emerald-500" : "bg-slate-300"}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${r.v ? "translate-x-5" : ""}`} /></button></div>))}
                <button disabled={consoleBusy} className="rounded-xl bg-[var(--blue)] px-6 py-3.5 font-bold text-white disabled:opacity-60">{ct.saveSettings}</button>
              </form>
              <section className="rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold text-[var(--navy)]">{EMAIL_UI[lang].nav}</h2><p className="mt-1.5 text-sm leading-relaxed text-slate-600">{EMAIL_UI[lang].sub}</p><button type="button" onClick={() => setTab("emails")} className="mt-4 rounded-xl bg-[var(--navy)] px-5 py-3 text-sm font-bold text-white">{EMAIL_UI[lang].nav} →</button></section>
              </div>
            )}
            {tab === "emails" && (
              <div className="mt-6 space-y-5"><section className="rounded-[20px] bg-[var(--navy)] p-5 text-white sm:p-6"><h2 className="text-[clamp(1.4rem,3vw,2rem)] font-extrabold leading-tight">{EMAIL_UI[lang].title}</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">{EMAIL_UI[lang].sub}</p></section><EmailTemplates lang={lang} onLegal={openLegal} onUseTemplate={handleUseTemplate} /></div>
            )}
          </main>
        </div>
        </>
      ) : (
        <>
      <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className={`sticky z-40 border-b backdrop-blur-xl transition-all duration-300 ${scrolled ? "border-slate-100 bg-white/85 shadow-[0_8px_30px_rgba(11,29,58,0.06)]" : "border-transparent bg-white/70"}`}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <a href="#top" onClick={() => { setView("site"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex items-center gap-2.5" aria-label="ServiceApp — strona główna"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" /><span className="text-[22px] font-extrabold tracking-tight text-[var(--navy)]">ServiceApp</span></a>
          <nav className="hidden items-center gap-5 text-[14px] font-semibold text-slate-600 lg:flex"><a href="#agent-ai" className="font-extrabold text-[var(--blue)] hover:text-[#1D4ED8]">{ac.navAgent}</a><a href="#galeria" className="hover:text-[var(--blue)]">{t.navGallery}</a><a href="#funkcje" className="hover:text-[var(--blue)]">{t.navFeatures}</a><a href="#dla-kogo" className="hover:text-[var(--blue)]">{t.navForWhom}</a><button onClick={() => openLegal("terms")} className="hover:text-[var(--blue)]">{legal.terms}</button><button onClick={() => openLegal("privacy")} className="hover:text-[var(--blue)]">{legal.privacy}</button><button onClick={() => openLegal("contact")} className="hover:text-[var(--blue)]">{legal.contact}</button></nav>
          <div className="flex items-center gap-2">
            <LangPicker />
            <button onClick={() => { setLoginMode("login"); setView("login"); }} className="rounded-xl bg-[var(--blue)] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(37,99,235,0.28)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8] sm:px-5">{t.login}</button>
            <button className="rounded-lg border border-slate-200 p-2 lg:hidden" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
          </div>
        </div>
        {menu && (
          <div className="border-t border-slate-100 bg-white/95 px-4 py-4 backdrop-blur lg:hidden">
            <div className="grid gap-3 font-semibold">
              <a href="#agent-ai" onClick={() => setMenu(false)} className="font-extrabold text-[var(--blue)]">{ac.navAgent}</a><a href="#galeria" onClick={() => setMenu(false)}>{t.navGallery}</a><a href="#funkcje" onClick={() => setMenu(false)}>{t.navFeatures}</a>
              <a href="#dla-kogo" onClick={() => setMenu(false)}>{t.navForWhom}</a>
              <button onClick={() => openLegal("terms")} className="text-left">{legal.terms}</button><button onClick={() => openLegal("privacy")} className="text-left">{legal.privacy}</button><button onClick={() => openLegal("contact")} className="text-left">{legal.contact}</button>
              <button onClick={() => { setMenu(false); setLoginMode("login"); setView("login"); }} className="rounded-xl bg-[var(--blue)] px-4 py-3 text-center font-bold text-white">{t.login}</button>
              <button onClick={() => { setMenu(false); setLoginMode("register"); setView("login"); }} className="rounded-xl border px-4 py-3 text-center">{t.startFree}</button>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        <section id="hero-carousel" aria-roledescription="carousel" aria-label={citiesT.title} className="relative overflow-hidden bg-[var(--navy)]" onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)} onTouchStart={(e) => { setTouchStartX(e.touches[0].clientX); setHeroPaused(true); }} onTouchEnd={(e) => { if (touchStartX !== null) { const dx = e.changedTouches[0].clientX - touchStartX; if (dx > 40) goSlide(slide - 1); else if (dx < -40) goSlide(slide + 1); } setTouchStartX(null); setHeroPaused(false); }}>
          <div className="absolute inset-0"><img key={slide} src={PANORAMA_IMGS[slide]} alt={citiesT.cards[slide].title} className="h-full w-full object-cover" /></div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1D3A] via-[#0B1D3A]/82 to-[#0B1D3A]/28" aria-hidden="true" />
          <button type="button" onClick={() => goSlide(slide - 1)} aria-label={citiesT.prev} className="absolute left-2 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-black/50 sm:left-4 sm:h-12 sm:w-12"><ChevronLeft size={22} /></button>
          <button type="button" onClick={() => goSlide(slide + 1)} aria-label={citiesT.next} className="absolute right-2 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-black/50 sm:right-4 sm:h-12 sm:w-12"><ChevronRight size={22} /></button>
          <div className="relative mx-auto max-w-7xl px-14 pb-20 pt-12 sm:px-20 lg:pb-24 lg:pt-20" aria-live="polite">
            <div className="max-w-3xl text-white">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[12px] font-extrabold uppercase tracking-[0.08em] backdrop-blur-md"><span className="rounded-full bg-[var(--blue)] px-2 py-0.5 text-[10px] tracking-widest">{t.heroNew}</span> {t.heroBadge}</p>
              <p className="mt-6 text-[13px] font-extrabold uppercase tracking-[0.22em] text-sky-300">{citiesT.title} • {slide + 1} / {PANORAMA_IMGS.length}</p>
              <h1 className="mt-3 text-[clamp(2.1rem,6vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.02em] [overflow-wrap:anywhere]">{citiesT.cards[slide].title}</h1>
              <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-slate-200 sm:text-[20px] [overflow-wrap:anywhere]">{citiesT.cards[slide].desc}</p>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-300">{t.heroSub}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <button onClick={() => { setLoginMode("login"); setView("login"); }} className="inline-flex items-center justify-center rounded-xl bg-[var(--blue)] px-7 py-4 font-bold text-white shadow-[0_14px_30px_rgba(37,99,235,0.35)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8]">{t.login}</button>
                <button onClick={() => go("agent-ai")} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-4 font-bold text-white backdrop-blur transition hover:bg-white/15"><Sparkles size={19} className="text-sky-300" /> {ac.heroCta}</button>
                <button onClick={() => { setLoginMode("register"); setView("login"); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-[var(--navy)] shadow-[0_14px_30px_rgba(0,0,0,0.25)] transition hover:-translate-y-0.5">{citiesT.register} <ArrowRight size={18} /></button>
              </div>
              <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/15 pt-6">
                <div><dt className="sr-only">{t.heroMessages}</dt><dd className="text-[22px] font-extrabold leading-none">3 045</dd><dd className="mt-1.5 text-[13px] font-medium text-slate-300">{t.heroMessages}</dd></div>
                <div className="hidden h-10 w-px bg-white/15 sm:block" aria-hidden="true" />
                <div><dt className="sr-only">{t.heroSms}</dt><dd className="text-[22px] font-extrabold leading-none">1 240</dd><dd className="mt-1.5 text-[13px] font-medium text-slate-300">{t.heroSms}</dd></div>
              </dl>
              <p className="mt-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-blue-100"><span className="flex gap-0.5 text-amber-400">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} fill="currentColor" />)}</span><b className="text-white">4,8 / 5</b> • {t.rating}</p>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-5 z-20 flex items-center justify-center gap-2" role="group" aria-label={citiesT.title}>
            {PANORAMA_IMGS.map((_, i) => (<button key={i} type="button" onClick={() => goSlide(i)} aria-label={`${citiesT.slide} ${i + 1} — ${citiesT.cards[i].title}`} aria-current={i === slide ? "true" : undefined} className={`h-2.5 rounded-full transition ${i === slide ? "w-8 bg-white" : "w-2.5 bg-white/50 hover:bg-white/80"}`} />))}
          </div>
        </section>

        <section aria-label="AI automation proof" className="bg-[#F6F8FB]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {t.proofItems.map((item: string, i: number) => {
                const ProofIcon = [MessageSquare, CreditCard, BarChart3, Waves, Wrench][i % 5];
                return (
                  <article key={item} className="overflow-hidden rounded-[20px] bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)]">
                    <img src={photoFor(item)} alt={item} className="h-32 w-full object-cover sm:h-36" />
                    <p className="p-4 text-center text-[15px] font-extrabold leading-snug text-[var(--navy)] [overflow-wrap:anywhere]">{item}</p>
                  </article>
                );
              })}
            </div>
            <p className="mt-4 text-center text-sm font-medium text-slate-500">{t.proofNote}</p>
          </div>
        </section>

        <section id="agent-ai" className="bg-white"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel>{(t as any).agentLabel}</SectionLabel><h2 className="mt-3 max-w-4xl text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.05] text-[var(--navy)]">{(t as any).agentTitle}</h2><p className="mt-4 max-w-2xl text-[19px] leading-relaxed text-slate-600">{(t as any).agentSub}</p><p className="mt-4 flex max-w-2xl items-start gap-2 text-sm font-semibold text-slate-600"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-600" />{(t as any).agentSafety}</p></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{(t as any).agentCards.map((c: any, idx: number) => { const Icon = [MessageCircle, Sparkles, ShieldCheck][idx]; return (<Reveal key={c.title} delay={idx * 80}><article className="flex h-full flex-col overflow-hidden rounded-[24px] border border-slate-100 bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)] transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(11,29,58,0.12)]"><img src={photoFor(c.title)} alt={c.title} className="h-48 w-full object-cover" /><div className="flex flex-1 flex-col p-6"><span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--navy)] text-white"><Icon size={22} /></span><h3 className="mt-5 text-xl font-extrabold text-[var(--navy)]">{c.title}</h3><p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">{c.desc}</p></div></article></Reveal>); })}<Reveal delay={240}><article className="flex h-full flex-col overflow-hidden rounded-[24px] bg-[var(--navy)] text-white shadow-[0_20px_40px_rgba(11,29,58,0.22)]"><img src={buildingImg} alt={ac.settingsCardTitle} className="h-48 w-full object-cover" /><div className="flex flex-1 flex-col p-6"><span className="grid h-12 w-12 place-items-center rounded-full bg-white text-[var(--navy)]"><Settings size={22} /></span><h3 className="mt-5 text-xl font-extrabold">{ac.settingsCardTitle}</h3><p className="mt-2.5 text-[15px] leading-relaxed text-slate-200">{ac.settingsCardDesc}</p><button onClick={openModernization} className="mt-5 inline-flex items-center gap-2 self-start rounded-xl bg-[var(--blue)] px-5 py-3 text-sm font-bold text-white">{t.login} <ArrowRight size={15} /></button></div></article></Reveal></div>
          <Reveal><div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[24px] bg-[var(--navy)] px-6 py-6 text-white sm:px-8 lg:flex-row lg:items-center"><p className="max-w-3xl text-[16px] font-bold leading-snug sm:text-lg">{(t as any).agentStrip}</p><button onClick={() => { setLoginMode("login"); setView("login"); }} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--blue)] px-6 py-3.5 font-bold text-white">{(t as any).seeDemo} <ArrowRight size={17} /></button></div></Reveal>
        </div></section>

        <section id="bez-z-serviceapp" className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
            <Reveal><SectionLabel>{t.compareLabel}</SectionLabel><h2 className="mt-3 max-w-2xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.compareTitle}</h2><p className="mt-3 max-w-xl text-[18px] leading-relaxed text-slate-600">{t.compareSub}</p></Reveal>
            <div className="mt-10 grid gap-5 lg:grid-cols-2 lg:items-stretch">
              <article className="overflow-hidden rounded-[24px] border border-slate-200 bg-[#F6F8FB]">
                <img src={communityImg} alt={t.compareWithoutTitle} className="h-52 w-full object-cover sm:h-60" />
                <div className="p-6 sm:p-7">
                  <h3 className="flex items-center gap-2 text-xl font-extrabold text-slate-700"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" aria-hidden="true" />{t.compareWithoutTitle}</h3>
                  <ul className="mt-5 space-y-3">{t.compareWithoutItems.map((x: string) => (<li key={x} className="flex items-start gap-2.5 text-[15px] font-semibold text-slate-600"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" aria-hidden="true" /><span className="[overflow-wrap:anywhere]">{x}</span></li>))}</ul>
                </div>
              </article>
              <article className="overflow-hidden rounded-[24px] bg-[var(--navy)] text-white shadow-[0_24px_50px_rgba(11,29,58,0.22)]">
                <img src={phoneImg} alt={t.compareWithTitle} className="h-52 w-full object-cover sm:h-60" />
                <div className="p-6 sm:p-7">
                  <h3 className="flex items-center gap-2 text-xl font-extrabold"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />{t.compareWithTitle}</h3>
                  <ul className="mt-5 space-y-3">{t.compareWithItems.map((x: string) => (<li key={x} className="flex items-start gap-2.5 text-[15px] font-semibold text-slate-100"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-300"><Check size={14} /></span><span className="[overflow-wrap:anywhere]">{x}</span></li>))}</ul>
                </div>
              </article>
            </div>
            <Reveal className="mt-10 flex justify-center"><button onClick={() => go("jak")} className="inline-flex items-center gap-2 rounded-xl bg-[var(--blue)] px-7 py-4 font-bold text-white shadow-[0_12px_28px_rgba(37,99,235,0.30)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8]">{t.compareCta} <ArrowRight size={18} /></button></Reveal>
          </div>
        </section>

        <section id="galeria" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><div className="flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><SectionLabel>{t.galleryLabel}</SectionLabel><h2 className="mt-3 text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.galleryTitle}</h2><p className="mt-3 text-[18px] leading-relaxed text-slate-600">{t.gallerySub}</p></div><a href="#funkcje" className="inline-flex items-center gap-2 rounded-xl bg-[var(--navy)] px-5 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#132E52]">{t.galleryCta} <ArrowRight size={16} /></a></div></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((g, i) => (
              <Reveal key={g.title} delay={i * 70}><button onClick={() => setLightbox(g)} className="group relative block w-full overflow-hidden rounded-[22px] text-left shadow-[0_10px_30px_rgba(11,29,58,0.10)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_rgba(11,29,58,0.16)] focus:outline-none"><img src={g.img} alt={g.title} className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.06]" /><span className="absolute inset-0 bg-gradient-to-t from-[#0B1D3A]/90 via-[#0B1D3A]/10 to-transparent" /><span className="absolute inset-x-0 bottom-0 p-5 text-white"><span className="block text-lg font-extrabold leading-tight">{g.title}</span><span className="mt-1.5 block text-sm leading-relaxed text-blue-100">{g.desc}</span><span className="mt-3 inline-flex items-center gap-1 text-sm font-bold">{t.enlarge} <ChevronRight size={16} /></span></span></button></Reveal>
            ))}
          </div>
        </section>

        <section id="funkcje" className="bg-[#F6F8FB]"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel>{t.featLabel}</SectionLabel><h2 className="mt-3 max-w-2xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.featTitle}</h2><p className="mt-3 max-w-xl text-[18px] leading-relaxed text-slate-600">{t.featSub}</p></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{features.map((f: any, i: number) => (<Reveal key={f.title} delay={(i % 4) * 70}><article className="group overflow-hidden rounded-[20px] bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_rgba(11,29,58,0.13)]"><div className="relative overflow-hidden">{f.img ? <img src={f.img} alt={f.title} className="h-44 w-full object-cover transition duration-500 group-hover:scale-[1.06]" /> : <div className="flex h-44 items-center justify-center bg-gradient-to-br from-[#0B1D3A] via-[#132E52] to-[#2563EB]"><f.icon size={60} className="text-white/90" /></div>}<span className="absolute left-3.5 top-3.5 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[var(--navy)] shadow-sm">{f.tag}</span></div><div className="p-5"><div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--navy)] text-white"><f.icon size={19} /></span><div><h3 className="font-extrabold leading-tight text-[var(--navy)]">{f.title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p></div></div></div></article></Reveal>))}</div>
          <Reveal className="mt-10 flex justify-center"><button onClick={() => { setLoginMode("register"); setView("login"); }} className="inline-flex items-center gap-2 rounded-xl bg-[var(--blue)] px-7 py-4 font-bold text-white shadow-[0_12px_28px_rgba(37,99,235,0.30)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8]">{t.startFree2} <ArrowRight size={18} /></button></Reveal>
        </div></section>

        <section id="dla-uslugodawcow" className="bg-[#F6F8FB]"><div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <Reveal><div className="rounded-[24px] bg-white p-6 shadow-[0_10px_30px_rgba(11,29,58,0.07)] sm:p-8 lg:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="max-w-2xl">
                <h2 className="text-[clamp(1.7rem,4vw,2.5rem)] font-extrabold leading-[1.08] text-[var(--blue)] [overflow-wrap:anywhere]">{t.providerTitle}</h2>
                <p className="mt-3 text-[17px] font-semibold leading-relaxed text-[var(--navy)] [overflow-wrap:anywhere]">{t.providerText}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{t.providerSub}</p>
              </div>
              <div className="shrink-0 text-center lg:text-left">
                <a href="https://mobile.serviceapp.mobi" target="_blank" rel="noopener" className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--blue)] px-7 py-4 text-[17px] font-extrabold text-white shadow-[0_12px_28px_rgba(37,99,235,0.30)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8] sm:w-auto"><Smartphone size={20} aria-hidden="true" /><span className="[overflow-wrap:anywhere]">{t.providerButton}</span><Download size={19} aria-hidden="true" /></a>
                <p className="mt-3 text-sm font-semibold text-slate-500 [overflow-wrap:anywhere]">{t.providerNote}</p>
              </div>
            </div>
          </div></Reveal>
        </div></section>

        <section id="dla-kogo" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel>{t.forLabel}</SectionLabel><h2 className="mt-3 text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.forTitle}</h2><p className="mt-3 max-w-xl text-[18px] leading-relaxed text-slate-600">{t.forSub}</p></Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{t.forCards.map((c: any, idx: number) => { const Icon = [Building2, Users, Wrench][idx]; return (<Reveal key={c.title} delay={idx * 80}><article className="overflow-hidden rounded-[24px] border border-slate-100 bg-white shadow-[0_10px_30px_rgba(11,29,58,0.07)] transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(11,29,58,0.12)]"><div className="relative"><img src={photoFor(c.title)} alt={c.title} className="h-48 w-full object-cover" /><span className="absolute bottom-4 left-4 grid h-11 w-11 place-items-center rounded-full bg-white text-[var(--blue)] shadow-lg"><Icon size={21} /></span></div><div className="p-6"><h3 className="text-xl font-extrabold text-[var(--navy)]">{c.title}</h3><ul className="mt-4 space-y-3">{c.points.map((p: string) => (<li key={p} className="flex items-center gap-2.5 text-sm font-semibold text-slate-700"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EFF4FF] text-[var(--blue)]"><Check size={15} /></span><span className="[overflow-wrap:anywhere]">{p}</span></li>))}</ul><button onClick={() => { setLoginMode("login"); setView("login"); }} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--navy)] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#132E52]">{t.forCta} <ArrowRight size={15} /></button></div></article></Reveal>); })}</div>
        </section>

        <section id="jak" className="bg-[var(--navy)] text-white"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel dark>{t.howLabel}</SectionLabel><h2 className="mt-3 text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08]">{t.howTitle}</h2><p className="mt-3 text-[18px] text-slate-300">{t.howSub}</p></Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{t.howSteps.map((s: any, idx: number) => { const Icon = [UserPlus, Send, Settings][idx]; return (<Reveal key={s.title} delay={idx * 80}><div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.06]"><img src={photoFor(s.title)} alt={s.title} className="h-40 w-full object-cover" /><div className="p-6"><span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--blue)] text-lg font-extrabold">{idx + 1}</span><h3 className="mt-4 flex items-center gap-2 text-xl font-extrabold"><Icon size={20} /> {s.title}</h3><p className="mt-2 text-[15px] leading-relaxed text-slate-300">{s.desc}</p></div></div></Reveal>); })}</div>
          <Reveal className="mt-10 flex justify-center"><button onClick={() => { setLoginMode("register"); setView("login"); }} className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-[var(--navy)] shadow-lg transition hover:-translate-y-0.5">{t.startFree2} <ArrowRight size={18} /></button></Reveal>
        </div></section>

        <section id="wymiana-uslug" className="bg-white"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel>{t.exLabel}</SectionLabel><h2 className="mt-3 max-w-3xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.exTitle}</h2><p className="mt-3 max-w-2xl text-[18px] leading-relaxed text-slate-600">{t.exSub}</p></Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{t.exCards.map((c: any, idx: number) => { const Icon = [HeartHandshake, Search, ShieldCheck][idx]; return (<Reveal key={c.title} delay={idx * 80}><article className="h-full overflow-hidden rounded-[24px] border border-slate-100 bg-white p-6 shadow-[0_10px_30px_rgba(11,29,58,0.07)] transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(11,29,58,0.12)] sm:p-7"><img src={photoFor(c.title)} alt={c.title} className="mb-5 h-40 w-full rounded-2xl object-cover" /><span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--navy)] text-white"><Icon size={22} /></span><h3 className="mt-5 text-xl font-extrabold text-[var(--navy)]">{c.title}</h3><p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">{c.desc}</p><div className="mt-5 flex flex-wrap gap-2">{c.chips.map((chip: string) => <span key={chip} className="rounded-full bg-[#F6F8FB] px-3 py-1.5 text-xs font-bold text-slate-600">{chip}</span>)}</div></article></Reveal>); })}</div>
          <Reveal><div className="mt-8 flex flex-wrap items-center gap-2 rounded-[20px] bg-[#F6F8FB] px-5 py-4"><span className="mr-1 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--blue)]"><Sparkles size={15} /> {t.exExamples}</span>{t.exList.map((x: string, i: number) => (<span key={x} className="flex items-center gap-2"><span className="rounded-full bg-white px-3.5 py-2 text-sm font-bold text-[var(--navy)] shadow-sm">{x}</span>{i < 5 && <span className="text-slate-300" aria-hidden="true">•</span>}</span>))}</div></Reveal>
        </div></section>

        <section id="usterki" className="bg-[var(--navy)] text-white"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel dark>{t.faultLabel}</SectionLabel><h2 className="mt-3 max-w-3xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08]">{t.faultTitle}</h2></Reveal>
          <div className="mt-12 grid gap-5 lg:grid-cols-[1.35fr_.85fr] lg:items-start">
            <ol className="relative space-y-0">{t.faultSteps.map((s: any, idx: number) => { const Icon = [Camera, UserCheck, Wrench, BellRing][idx]; return (<li key={s.title} className="relative flex gap-4 pb-8 last:pb-0 sm:gap-5">{idx < 3 && <span aria-hidden="true" className="absolute left-[22px] top-12 h-[calc(100%-3rem)] w-px bg-white/15 sm:left-[27px]" />}<span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--blue)] text-base font-extrabold sm:h-14 sm:w-14">0{idx + 1}</span><div className="min-w-0 overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.06] p-5 sm:p-6"><img src={photoFor(s.title)} alt={s.title} className="mb-4 h-28 w-full rounded-xl object-cover" /><h3 className="flex items-center gap-2 text-lg font-extrabold"><Icon size={19} className="shrink-0 text-[#7DD3FC]" /> <span className="[overflow-wrap:anywhere]">{s.title}</span></h3><p className="mt-1.5 text-[15px] leading-relaxed text-slate-300">{s.desc}</p></div></li>); })}</ol>
            <Reveal delay={120}><article className="overflow-hidden rounded-[24px] bg-white p-6 text-[var(--navy)] shadow-[0_24px_50px_rgba(0,0,0,0.25)] sm:p-7"><img src={buildingImg} alt={t.faultExampleTitle} className="mb-5 h-40 w-full rounded-2xl object-cover" /><div className="flex items-center justify-between gap-3"><span className="rounded-full bg-[#EFF4FF] px-3 py-1.5 text-xs font-extrabold text-[var(--blue)]">{t.faultExampleLabel}</span><span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-800">{t.faultExampleStatus}</span></div><h3 className="mt-5 text-xl font-extrabold leading-snug">{t.faultExampleTitle}</h3><dl className="mt-5 space-y-3 text-sm"><div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3"><dt className="font-semibold text-slate-500">{t.faultStatus}</dt><dd className="font-extrabold">{t.faultExampleStatus}</dd></div><div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3"><dt className="font-semibold text-slate-500">{t.faultTech}</dt><dd className="font-extrabold">Carlos</dd></div><div className="flex items-center justify-between gap-3"><dt className="font-semibold text-slate-500">{t.faultEta}</dt><dd className="font-extrabold">16:00</dd></div></dl><div className="mt-6"><div className="flex items-center justify-between text-xs font-extrabold"><span className="text-slate-500">{t.faultProgress}</span><span>65%</span></div><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={65} aria-valuemin={0} aria-valuemax={100} aria-label="65%"><div className="h-full w-[65%] rounded-full bg-[var(--blue)]" /></div><p className="mt-3 text-sm font-medium text-slate-500">{t.faultNote}</p></div></article></Reveal>
          </div>
        </div></section>

        <section id="dokumenty" className="bg-[#F6F8FB]"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel>{t.docLabel}</SectionLabel><h2 className="mt-3 max-w-3xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.docTitle}</h2><p className="mt-3 max-w-2xl text-[18px] leading-relaxed text-slate-600">{t.docSub}</p></Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{t.docCards.map((c: any, idx: number) => { const Icon = [FolderLock, Send, Lock][idx]; return (<Reveal key={c.title} delay={idx * 80}><article className="h-full overflow-hidden rounded-[24px] bg-white p-6 shadow-[0_10px_30px_rgba(11,29,58,0.07)] transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(11,29,58,0.12)] sm:p-7"><img src={photoFor(c.title)} alt={c.title} className="mb-5 h-40 w-full rounded-2xl object-cover" /><span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--navy)] text-white"><Icon size={22} /></span><h3 className="mt-5 text-xl font-extrabold text-[var(--navy)]">{c.title}</h3><p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">{c.desc}</p><div className="mt-5 flex flex-wrap gap-2">{c.chips.map((chip: string) => <span key={chip} className="rounded-full bg-[#F6F8FB] px-3 py-1.5 text-xs font-bold text-slate-600">{chip}</span>)}</div></article></Reveal>); })}</div>
        </div></section>

        <section id="oszczedzaj" className="bg-white"><div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal><SectionLabel>{t.saveLabel}</SectionLabel><h2 className="mt-3 max-w-3xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.saveTitle}</h2></Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{t.saveCards.map((c: any, idx: number) => { const Icon = [Gauge, BellRing, Languages, Smartphone][idx]; return (<Reveal key={c.title} delay={idx * 70}><article className="flex h-full flex-col overflow-hidden rounded-[24px] border border-slate-100 bg-white p-6 shadow-[0_10px_30px_rgba(11,29,58,0.07)] transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(11,29,58,0.12)] sm:p-7"><img src={photoFor(c.title)} alt={c.title} className="mb-5 h-40 w-full rounded-2xl object-cover" /><div className="flex items-center justify-between"><span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--navy)] text-white"><Icon size={22} /></span><span className="text-[28px] font-extrabold leading-none text-slate-200">0{idx + 1}</span></div><h3 className="mt-5 text-lg font-extrabold leading-tight text-[var(--navy)]">{c.title}</h3><p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">{c.desc}</p></article></Reveal>); })}</div>
          <Reveal><div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-[24px] bg-[var(--navy)] px-6 py-7 text-white sm:px-8 lg:flex-row lg:items-center"><p className="max-w-2xl text-[18px] font-bold leading-snug sm:text-xl">{t.saveBanner}</p><button onClick={() => { setLoginMode("login"); setView("login"); }} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--blue)] px-6 py-3.5 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#1D4ED8]">{t.seeDemo} <ArrowRight size={17} /></button></div></Reveal>
        </div></section>

        <section id="logowanie" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-28">
          <Reveal className="text-center"><SectionLabel>{t.authLabel}</SectionLabel><h2 className="mx-auto mt-3 max-w-2xl text-[clamp(1.9rem,4vw,2.75rem)] font-extrabold leading-[1.08] text-[var(--navy)]">{t.authTitle}</h2><p className="mx-auto mt-3 max-w-xl text-[18px] leading-relaxed text-slate-600">{t.authSub}</p></Reveal>
          <Reveal className="mt-10"><div className="grid overflow-hidden rounded-[24px] border border-slate-100 shadow-[0_20px_50px_rgba(11,29,58,0.10)] lg:grid-cols-[1fr_1.15fr]">
            <form onSubmit={handleLogin} className="bg-white p-6 sm:p-9"><div className="flex items-center gap-2.5"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" /><span className="text-xl font-extrabold text-[var(--navy)]">ServiceApp</span></div><div className="mt-4 flex items-center gap-2 text-[var(--blue)]"><Lock size={18} /><span className="text-[12px] font-extrabold uppercase tracking-[0.18em]">{t.loginLabel}</span></div><h3 className="mt-3 text-2xl font-extrabold tracking-tight">{t.loginTitle}</h3><p className="mt-1.5 text-sm text-slate-500">{t.loginSub}</p><label className="mt-7 block text-[13px] font-bold text-slate-700">{t.email}<input value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} type="email" required autoComplete="email" className={`${inputCls} mt-2`} placeholder="" /></label><label className="mt-4 block text-[13px] font-bold text-slate-700">{t.password}<input value={loginPass} onChange={(e) => setLoginPass(e.target.value)} type="password" required className={`${inputCls} mt-2`} placeholder="••••••••" /></label><button disabled={loginBusy} className="mt-6 w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8] disabled:opacity-60">{loginBusy ? t.checking : t.loginTitle}</button>{loginMsg && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-bold text-rose-700">{loginMsg}</p>}<button type="button" onClick={handleDemo} className="mt-4 w-full rounded-xl border-2 border-dashed border-slate-200 py-3.5 text-sm font-bold text-[var(--navy)] hover:border-[var(--blue)]">{t.modalDemo}</button><p className="mt-2 text-center text-xs font-semibold text-slate-500">{t.modalDemoHint}</p></form>
            <div className="relative overflow-hidden bg-gradient-to-br from-[#0B1D3A] via-[#132E52] to-[#2563EB] text-white"><form onSubmit={handleRegister} className="relative p-6 sm:p-9"><div className="flex items-center gap-2 text-[#7DD3FC]"><Sparkles size={18} /><span className="text-[12px] font-extrabold uppercase tracking-[0.18em]">{t.regLabel}</span></div><h3 className="mt-3 text-2xl font-extrabold tracking-tight">{t.regTitle}</h3><label className="mt-6 block text-[13px] font-bold text-slate-200">{t.community}<input value={community} onChange={(e) => setCommunity(e.target.value)} required className={`${inputCls} mt-2`} placeholder="Słoneczna 12" /></label><label className="mt-4 block text-[13px] font-bold text-slate-200">{t.country}<select value={country} onChange={(e) => setCountry(e.target.value)} className={`${inputCls} mt-2`}><option value="">{t.country}</option>{COUNTRY_NAMES[lang].map((c) => <option key={c}>{c}</option>)}</select></label><label className="mt-4 block text-[13px] font-bold text-slate-200">{t.email}<input value={regEmail} onChange={(e) => setRegEmail(e.target.value)} type="email" required className={`${inputCls} mt-2`} placeholder="email@example.com" /></label><label className="mt-4 block text-[13px] font-bold text-slate-200">{t.password}<input value={regPass} onChange={(e) => setRegPass(e.target.value)} type="password" required className={`${inputCls} mt-2`} placeholder="••••••••" /></label><label className="mt-5 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-slate-200"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#2563EB]" /><span className="[overflow-wrap:anywhere]">{t.consent}</span></label><button disabled={regBusy} className="mt-5 w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white shadow-[0_10px_24px_rgba(37,99,235,0.35)] transition hover:-translate-y-0.5 hover:bg-[#1D4ED8] disabled:opacity-60">{regBusy ? t.saving : t.regTitle}</button>{regMsg && <p role="status" className="mt-4 rounded-xl bg-white/10 px-3.5 py-3 text-sm font-semibold">{regMsg}</p>}<p className="mt-4 flex items-center gap-2 text-sm text-slate-300"><CircleCheck size={17} className="text-emerald-400" /> {t.afterReg}</p></form></div>
          </div></Reveal>
        </section>
      </main>

      <footer className="bg-[var(--navy)] text-slate-300"><div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5">
        <div><button onClick={() => { setView("site"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex items-center gap-2 text-xl font-extrabold text-white" aria-label="ServiceApp — strona główna"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" />ServiceApp</button><p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">{t.footerDesc}</p><p className="mt-5 text-sm font-bold text-white [overflow-wrap:anywhere]">{legal.company}</p><p className="mt-2 text-sm leading-relaxed text-slate-400 [overflow-wrap:anywhere]">{legal.address}</p><p className="mt-3 space-y-1.5 text-sm font-semibold text-slate-300"><a className="block hover:text-white [overflow-wrap:anywhere]" href="mailto:office@serviceapp.mobi">office@serviceapp.mobi</a><a className="block hover:text-white" href="tel:+353877889225">+353 87 788 9225</a><a className="block hover:text-white" href="https://serviceapp.mobi" target="_blank" rel="noopener">serviceapp.mobi</a></p></div>
        <nav aria-label={t.footerProduct}><p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-white">{t.footerProduct}</p><ul className="mt-4 space-y-2.5 text-sm"><li><a className="hover:text-white" href="#funkcje">{t.navFeatures}</a></li><li><a className="hover:text-white" href="#galeria">{t.navGallery}</a></li><li><a className="hover:text-white" href="#dla-kogo">{t.navForWhom}</a></li><li><a className="font-bold text-white hover:text-white" href="#agent-ai">{ac.navAgent}</a></li></ul></nav>
        <nav aria-label={legal.legal}><p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-white">{legal.legal}</p><ul className="mt-4 space-y-2.5 text-sm"><li><button className="hover:text-white" onClick={() => openLegal("terms")}>{legal.terms}</button></li><li><button className="hover:text-white" onClick={() => openLegal("privacy")}>{legal.privacy}</button></li><li><button className="hover:text-white" onClick={() => openLegal("contact")}>{legal.contact}</button></li></ul></nav>
        <nav aria-label={t.footerSupport}><p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-white">{t.footerSupport}</p><ul className="mt-4 space-y-2.5 text-sm"><li><a className="hover:text-white" href="#logowanie">{t.footerContact}</a></li><li><button className="hover:text-white" onClick={() => { setLoginMode("login"); setView("login"); }}>{t.login}</button></li><li><button className="hover:text-white" onClick={() => { setLoginMode("register"); setView("login"); }}>{t.startFree2}</button></li><li><a className="hover:text-white" href="#jak">{t.footerHow}</a></li></ul></nav>
        <div><p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.18em] text-white"><Globe size={14} /> {t.footerLang}</p><div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t.footerLang}>{LANGS.map((l) => (<button key={l.id} onClick={() => changeLang(l.id)} aria-pressed={lang === l.id} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${lang === l.id ? "bg-white text-[var(--navy)]" : "bg-white/10 text-slate-200 hover:bg-white/15"}`}>{l.flag} {l.name}</button>))}</div><p className="mt-4 text-sm text-slate-400">{t.footerSelected} <b className="text-white">{currentLang.flag} {currentLang.name}</b></p></div>
      </div><div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 px-4 py-5 text-center text-xs text-slate-400 sm:px-6"><ShieldCheck size={14} className="text-emerald-400" /> © {new Date().getFullYear()} ServiceApp</div></div></footer>

      {lightbox && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 pt-[max(1rem,var(--safe-area-inset-top))] pb-6" role="dialog" aria-modal="true" aria-label={lightbox.title}><div className="min-h-full flex items-center justify-center px-4"><div className="w-full max-w-3xl overflow-hidden rounded-[24px] bg-white"><img src={lightbox.img} alt={lightbox.title} className="max-h-[calc(100dvh-var(--safe-area-inset-top)-6rem)] w-full object-contain bg-black" /><div className="p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><h2 className="text-2xl font-extrabold text-[var(--navy)]">{lightbox.title}</h2><p className="mt-1 text-slate-600">{lightbox.desc}</p></div><button onClick={() => setLightbox(null)} className="rounded-full border p-2" aria-label="Zamknij"><X /></button></div><button onClick={() => { setLightbox(null); go(lightbox.target); }} className="mt-5 w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white">{lightbox.cta}</button></div></div></div></div>
      )}

      {view === "login" && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t.modalTitle}>
          <div className="min-h-full flex items-center justify-center px-4">
            <div className="w-full max-w-lg overflow-hidden rounded-[24px] bg-white shadow-2xl">
              <div className="flex items-start justify-between gap-4 bg-[var(--navy)] p-6 text-white"><div><button onClick={() => setView("site")} className="flex items-center gap-2.5" aria-label="ServiceApp — strona główna"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" /><span className="text-xl font-extrabold">ServiceApp</span></button><h2 className="mt-3 text-2xl font-extrabold">{loginMode === "login" ? t.modalTitle : t.regTitle}</h2><p className="mt-1 text-sm text-slate-300">{t.modalSub}</p></div><button onClick={() => setView("site")} className="rounded-full bg-white/10 p-2" aria-label={t.modalClose}><X size={18} /></button></div>
              <div className="p-6 sm:p-7">
                <div className="flex rounded-xl bg-slate-100 p-1"><button onClick={() => setLoginMode("login")} className={`flex-1 rounded-lg py-2.5 text-sm font-bold ${loginMode === "login" ? "bg-white shadow" : "text-slate-500"}`}>{t.modalLoginBtn}</button><button onClick={() => { setLoginMode("register"); setAuthStep("credentials"); setLoginMsg(""); }} className={`flex-1 rounded-lg py-2.5 text-sm font-bold ${loginMode === "register" ? "bg-white shadow" : "text-slate-500"}`}>{t.modalRegisterBtn}</button></div>
                {authStep === "confirmSignIn" || authStep === "newPassword" || authStep === "forgot" || authStep === "resetConfirm" || authStep === "confirmSignUp" ? (
                  <form onSubmit={authStep === "forgot" ? handleStartReset : authStep === "resetConfirm" ? handleFinishReset : handleConfirmAuth} className="mt-5 space-y-4">
                    {authStep === "forgot" && <><label className="block text-[13px] font-bold text-slate-700">{t.email}<input value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} type="email" required className={`${inputCls} mt-2`} /></label><button disabled={loginBusy} className="w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">{loginBusy ? t.checking : "Wyślij kod resetowania"}</button></>}
                    {authStep === "confirmSignIn" && <><label className="block text-[13px] font-bold text-slate-700">Kod weryfikacyjny<input value={authCode} onChange={(e) => setAuthCode(e.target.value)} required className={`${inputCls} mt-2`} autoComplete="one-time-code" /></label><button disabled={loginBusy} className="w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">Potwierdź i otwórz Portal</button></>}
                    {authStep === "confirmSignUp" && <><label className="block text-[13px] font-bold text-slate-700">Kod wysłany na {loginEmail || regEmail}<input value={authCode} onChange={(e) => setAuthCode(e.target.value)} required className={`${inputCls} mt-2`} autoComplete="one-time-code" /></label><button disabled={loginBusy} className="w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">Potwierdź adres e-mail</button><button type="button" onClick={handleResendCode} className="w-full text-sm font-bold text-[var(--blue)]">Wyślij kod ponownie</button></>}
                    {(authStep === "newPassword" || authStep === "resetConfirm") && <><label className="block text-[13px] font-bold text-slate-700">{authStep === "resetConfirm" ? "Kod resetowania" : "Nowe hasło tymczasowe"}<input value={authStep === "resetConfirm" ? authCode : authNewPassword} onChange={(e) => authStep === "resetConfirm" ? setAuthCode(e.target.value) : setAuthNewPassword(e.target.value)} required className={`${inputCls} mt-2`} /></label>{authStep === "resetConfirm" && <label className="block text-[13px] font-bold text-slate-700">Nowe hasło<input type="password" value={authNewPassword} onChange={(e) => setAuthNewPassword(e.target.value)} required minLength={12} className={`${inputCls} mt-2`} /></label>}<button disabled={loginBusy} className="w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">{authStep === "resetConfirm" ? "Zapisz nowe hasło" : "Ustaw hasło i otwórz Portal"}</button></>}
                    {loginMsg && <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-bold text-rose-700">{loginMsg}</p>}
                    <button type="button" onClick={() => { setAuthStep("credentials"); setLoginMsg(""); }} className="w-full text-sm font-bold text-[var(--blue)]">Wróć do logowania</button>
                  </form>
                ) : loginMode === "login" ? (
                  <form onSubmit={handleLogin} className="mt-5">
                    <label className="block text-[13px] font-bold text-slate-700">{t.email}<input value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} type="email" required className={`${inputCls} mt-2`} /></label>
                    <label className="mt-4 block text-[13px] font-bold text-slate-700">{t.password}<input value={loginPass} onChange={(e) => setLoginPass(e.target.value)} type="password" required autoComplete="current-password" className={`${inputCls} mt-2`} /></label>
                    <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-slate-700"><input type="checkbox" checked={loginConsent} onChange={(e) => setLoginConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#2563EB]" /><span className="[overflow-wrap:anywhere]">{t.consent}</span></label>
                    <button disabled={loginBusy} className="mt-5 w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">{loginBusy ? t.checking : t.modalLoginBtn}</button>
                    {loginMsg && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-bold text-rose-700">{loginMsg}</p>}
                    <button type="button" onClick={() => { setResetEmail(loginEmail); setAuthStep("forgot"); setLoginMsg(""); }} className="mt-3 w-full text-right text-sm font-bold text-[var(--blue)]">Nie pamiętasz hasła?</button>
                    <button type="button" onClick={handleDemo} className="mt-4 w-full rounded-xl border-2 border-dashed border-slate-200 py-3.5 text-sm font-bold text-[var(--navy)] hover:border-[var(--blue)]">{t.modalDemo}</button>
                    <p className="mt-2 text-center text-xs font-semibold text-slate-500">{t.modalDemoHint}</p>
                    <button type="button" onClick={() => { setLoginMode("register"); setAuthStep("credentials"); setLoginMsg(""); }} className="mt-4 w-full text-center text-sm font-bold text-[var(--blue)]">{t.modalNoAccount}</button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="mt-5">
                    <label className="block text-[13px] font-bold text-slate-700">{t.community}<input value={community} onChange={(e) => setCommunity(e.target.value)} required className={`${inputCls} mt-2`} /></label>
                    <label className="mt-4 block text-[13px] font-bold text-slate-700">{t.country}<select value={country} onChange={(e) => setCountry(e.target.value)} className={`${inputCls} mt-2`}><option value="">{t.country}</option>{COUNTRY_NAMES[lang].map((c) => <option key={c}>{c}</option>)}</select></label>
                    <label className="mt-4 block text-[13px] font-bold text-slate-700">{t.email}<input value={regEmail} onChange={(e) => setRegEmail(e.target.value)} type="email" required className={`${inputCls} mt-2`} /></label>
                    <label className="mt-4 block text-[13px] font-bold text-slate-700">{t.password}<input value={regPass} onChange={(e) => setRegPass(e.target.value)} type="password" required minLength={12} autoComplete="new-password" className={`${inputCls} mt-2`} /></label><p className="mt-1.5 text-xs font-medium text-slate-500">{lang === "pl" ? "Minimum 12 znaków: wielka i mała litera, cyfra oraz symbol." : lang === "pt" ? "Mínimo de 12 caracteres: maiúscula, minúscula, número e símbolo." : lang === "es" ? "Mínimo 12 caracteres: mayúscula, minúscula, número y símbolo." : "At least 12 characters: uppercase, lowercase, number and symbol."}</p>
                    <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-slate-700"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#2563EB]" /><span className="[overflow-wrap:anywhere]">{t.consent}</span></label>
                    <button disabled={regBusy} className="mt-5 w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">{regBusy ? t.saving : t.modalRegisterBtn}</button>
                    {regMsg && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm font-semibold text-emerald-800">{regMsg}</p>}
                    <button type="button" onClick={() => setLoginMode("login")} className="mt-4 w-full text-center text-sm font-bold text-[var(--blue)]">{t.modalHasAccount}</button>
                  </form>
                )}
                <div className="mt-6 flex flex-wrap justify-center gap-2">{LANGS.map((l) => (<button key={l.id} onClick={() => changeLang(l.id)} aria-pressed={lang === l.id} className={`rounded-lg px-3 py-2 text-sm font-bold ${lang === l.id ? "bg-[var(--navy)] text-white" : "bg-slate-100 text-slate-700"}`}>{l.flag} {l.name}</button>))}</div>
              </div>
            </div>
          </div>
        </div>
      )}

        </>
      )}
      {legalPage && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={legalPage === "terms" ? legal.termsTitle : legalPage === "privacy" ? legal.privacyTitle : legal.contactTitle}>
          <div className="min-h-full flex items-center justify-center px-4"><div className="w-full max-w-3xl overflow-hidden rounded-[24px] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 bg-[var(--navy)] p-6 text-white"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-sky-300">{legal.legal} • ServiceApp</p><h2 className="mt-2 text-2xl font-extrabold leading-tight">{legalPage === "terms" ? legal.termsTitle : legalPage === "privacy" ? legal.privacyTitle : legal.contactTitle}</h2><p className="mt-2 text-sm leading-relaxed text-slate-300">{legalPage === "terms" ? legal.termsIntro : legalPage === "privacy" ? legal.privacyIntro : legal.contactIntro}</p></div><button onClick={() => setLegalPage(null)} className="shrink-0 rounded-full bg-white/10 p-2" aria-label={legal.close}><X size={18} /></button></div>
            <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-[#F6F8FB] px-6 py-3">{([["terms", legal.terms], ["privacy", legal.privacy], ["contact", legal.contact]] as const).map(([k, label]) => (<button key={k} onClick={() => openLegal(k)} aria-pressed={legalPage === k} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${legalPage === k ? "bg-[var(--navy)] text-white" : "bg-white text-slate-700 shadow-sm"}`}>{label}</button>))}<span className="ml-auto self-center text-xs font-bold text-slate-500">{legal.updated}</span></div>
            <div className="max-h-[70vh] overflow-y-auto p-6 sm:p-8">
              {legalPage === "terms" && (<div className="space-y-6">{legal.termsSections.map((s) => (<section key={s.h}><img src={photoFor(s.h)} alt={s.h} className="mb-3 h-36 w-full rounded-2xl object-cover" /><h3 className="text-lg font-extrabold text-[var(--navy)]">{s.h}</h3>{s.ps.map((p, i) => (<p key={i} className="mt-2 text-[15px] leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{p}</p>))}</section>))}<p className="rounded-xl bg-[#F6F8FB] px-4 py-3 text-sm font-bold text-slate-600">{legal.updated}</p></div>)}
              {legalPage === "privacy" && (<div className="space-y-6">{legal.privacySections.map((s) => (<section key={s.h}><img src={photoFor(s.h)} alt={s.h} className="mb-3 h-36 w-full rounded-2xl object-cover" /><h3 className="text-lg font-extrabold text-[var(--navy)]">{s.h}</h3>{s.ps.map((p, i) => (<p key={i} className="mt-2 text-[15px] leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{p}</p>))}</section>))}<p className="rounded-xl bg-[#F6F8FB] px-4 py-3 text-sm font-bold text-slate-600">{legal.updated}</p></div>)}
              {legalPage === "contact" && (<div className="space-y-6">
                <div className="grid gap-3 sm:grid-cols-2">{[[legal.emailCard, "office@serviceapp.mobi", "mailto:office@serviceapp.mobi"], [legal.phoneCard, "+353 87 788 9225", "tel:+353877889225"], [legal.addressCard, legal.address, undefined], [legal.siteCard, "serviceapp.mobi", "https://serviceapp.mobi"], [legal.hoursCard, legal.hoursValue, undefined]].map(([label, value, href]) => (<div key={label as string} className="overflow-hidden rounded-2xl bg-[#F6F8FB] p-4"><img src={photoFor(String(label))} alt={String(label)} className="mb-3 h-28 w-full rounded-xl object-cover" /><p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">{label}</p>{href ? <a href={href as string} target={String(href).startsWith("http") ? "_blank" : undefined} rel="noopener" className="mt-1 block text-[15px] font-bold text-[var(--navy)] [overflow-wrap:anywhere]">{value}</a> : <p className="mt-1 text-[15px] font-bold text-[var(--navy)] [overflow-wrap:anywhere]">{value}</p>}</div>))}</div>
                {contactSent ? (<p role="status" className="rounded-2xl bg-emerald-50 px-4 py-4 text-[15px] font-bold text-emerald-800">{legal.formThanks}<br /><span className="text-sm font-semibold">{legal.savedNote}</span></p>) : (<form onSubmit={handleContactSubmit} className="space-y-3"><div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-bold text-slate-700">{legal.formName}<input value={contactName} onChange={(e) => setContactName(e.target.value)} required className={`${inputCls} mt-1.5`} /></label><label className="block text-sm font-bold text-slate-700">{legal.formEmail}<input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} type="email" required className={`${inputCls} mt-1.5`} /></label></div><label className="block text-sm font-bold text-slate-700">{legal.formCommunity}<input value={contactCommunity} onChange={(e) => setContactCommunity(e.target.value)} className={`${inputCls} mt-1.5`} /></label><label className="block text-sm font-bold text-slate-700">{legal.formTopic}<select value={contactTopic || legal.topics[0]} onChange={(e) => setContactTopic(e.target.value)} className={`${inputCls} mt-1.5`}>{legal.topics.map((tp) => (<option key={tp} value={tp}>{tp}</option>))}</select></label><label className="block text-sm font-bold text-slate-700">{legal.formMessage}<textarea value={contactMessage} onChange={(e) => setContactMessage(e.target.value)} required rows={5} className={`${inputCls} mt-1.5 h-auto py-3`} /></label>{contactError && <p role="status" className="rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-bold text-rose-700">{contactError}</p>}<button disabled={contactBusy} className="w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white disabled:opacity-60">{contactBusy ? t.checking : legal.formSend}</button></form>)}
                <section><h3 className="text-lg font-extrabold text-[var(--navy)]">{legal.faqTitle}</h3><div className="mt-3 space-y-3">{legal.faq.map((f) => (<details key={f.q} className="rounded-2xl bg-[#F6F8FB] px-4 py-3.5"><summary className="cursor-pointer text-[15px] font-extrabold text-[var(--navy)]">{f.q}</summary><p className="mt-2 text-[15px] leading-relaxed text-slate-600">{f.a}</p></details>))}</div></section>
                <p className="rounded-xl bg-[#F6F8FB] px-4 py-3 text-sm font-bold text-slate-600">{legal.company} • {legal.address}</p>
              </div>)}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4"><button onClick={() => setLegalPage(null)} className="rounded-xl bg-[var(--navy)] px-5 py-3 text-sm font-bold text-white">{legal.close}</button><button onClick={() => { setLegalPage(null); setView("site"); }} className="rounded-xl border px-5 py-3 text-sm font-bold text-[var(--navy)]">{legal.backToSite}</button></div>
          </div></div>
        </div>
      )}
      {regPopup && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={REG_POPUP[lang].title}>
          <div className="min-h-full flex items-center justify-center px-4"><div className="w-full max-w-lg overflow-hidden rounded-[24px] bg-white shadow-2xl">
            <div className="relative"><div role="img" aria-label="ServiceApp" className="h-44 w-full bg-cover bg-center sm:h-52" style={{ backgroundImage: `url(${buildingImg})` }} /><div className="absolute inset-0 bg-gradient-to-t from-[#0B1D3A] via-[#0B1D3A]/55 to-transparent" /><button onClick={() => setRegPopup(false)} className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-[var(--navy)]" aria-label={REG_POPUP[lang].close}><X size={18} /></button><p className="absolute bottom-4 left-5 flex items-center gap-2 text-xl font-extrabold text-white"><img src={logoImg} alt="ServiceApp" className="h-9 w-9 rounded-xl object-cover" />ServiceApp</p></div>
            <div className="p-6 sm:p-7"><h2 className="text-[clamp(1.35rem,4vw,1.8rem)] font-extrabold leading-tight text-[var(--navy)] [overflow-wrap:anywhere]">{REG_POPUP[lang].title}</h2><p className="mt-3 text-[15px] leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{REG_POPUP[lang].sub}</p><button onClick={() => setRegPopup(false)} className="mt-6 w-full rounded-xl bg-[var(--blue)] py-4 font-bold text-white">{REG_POPUP[lang].understand}</button><a href="mailto:office@serviceapp.mobi" className="mt-4 block text-center text-sm font-bold text-[var(--blue)] [overflow-wrap:anywhere]">{REG_POPUP[lang].contact}</a></div>
          </div></div>
        </div>
      )}
      {toast && <div role="status" className="fixed bottom-4 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[var(--navy)] px-4 py-3 text-center text-sm font-bold text-white shadow-2xl">{toast}<button onClick={() => setToast("")} className="ml-3 rounded-full bg-white/20 px-2 py-0.5 text-xs" aria-label="Zamknij powiadomienie"><X size={13} /></button></div>}
    </Shell>
  );
}
