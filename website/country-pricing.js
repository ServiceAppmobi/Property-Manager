(() => {
  "use strict";

  const API_BASE = "https://portal-api.serviceapp.mobi";
  const COUNTRY_KEY = "serviceapp.country";
  const countries = [
    ["AG","Antigua and Barbuda","XCD"],["AR","Argentina","ARS"],["BB","Barbados","BBD"],
    ["BO","Bolivia","BOB"],["BR","Brazil","BRL"],["BS","Bahamas","BSD"],["BZ","Belize","BZD"],
    ["CA","Canada","CAD"],["CL","Chile","CLP"],["CO","Colombia","COP"],["CR","Costa Rica","CRC"],
    ["DM","Dominica","XCD"],["DO","Dominican Republic","DOP"],["EC","Ecuador","USD"],
    ["GD","Grenada","XCD"],["GT","Guatemala","GTQ"],["GY","Guyana","GYD"],["HK","Hong Kong","HKD"],
    ["HN","Honduras","HNL"],["HT","Haiti","HTG"],["ID","Indonesia","IDR"],["IE","Ireland","EUR"],
    ["JM","Jamaica","JMD"],["KN","Saint Kitts and Nevis","XCD"],["LC","Saint Lucia","XCD"],
    ["MX","Mexico","MXN"],["NI","Nicaragua","NIO"],["PA","Panama","USD"],["PE","Peru","PEN"],
    ["PH","Philippines","PHP"],["PL","Poland","PLN"],["PT","Portugal","EUR"],["PY","Paraguay","PYG"],
    ["SG","Singapore","SGD"],["SR","Suriname","SRD"],["TT","Trinidad and Tobago","TTD"],
    ["US","United States","USD"],["UY","Uruguay","UYU"],["VC","Saint Vincent and the Grenadines","XCD"],
    ["VE","Venezuela","VES"],["VN","Vietnam","VND"],["ES","Spain","EUR"],["GB","United Kingdom","GBP"]
  ];
  const byCode = new Map(countries.map(country => [country[0], country]));
  const locale = navigator.language || "pt-BR";
  const language = locale.toLowerCase().startsWith("es") ? "es" :
    locale.toLowerCase().startsWith("en") ? "en" : "pt";
  const copy = {
    pt: {
      country: "País e moeda", select: "Selecione o país", prices: "Preços locais",
      perUnit: "por unidade / mês", minimum: "Mínimo mensal", calculator: "Calcule o valor mensal",
      units: "Número de unidades", messages: "Mensagens e pacotes", overage: "Excedente por mensagem",
      package: "Pacote pré-pago", unavailable: "Ainda não existe uma tabela de preços publicada para este país.",
      error: "Não foi possível carregar os preços locais. Tente novamente mais tarde.",
      noPlans: "Não há planos de assinatura publicados para este país.",
      noMessages: "Não há preços de mensagens publicados para este país.",
      pendingSms: "Preços SMS ocultos até à validação dos custos dos operadores e dos segmentos.",
      pendingWhatsApp: "Preços WhatsApp pendentes da validação das tarifas Meta por categoria."
    },
    es: {
      country: "País y moneda", select: "Seleccione el país", prices: "Precios locales",
      perUnit: "por unidad / mes", minimum: "Mínimo mensual", calculator: "Calcule el precio mensual",
      units: "Número de unidades", messages: "Mensajes y paquetes", overage: "Exceso por mensaje",
      package: "Paquete prepago", unavailable: "Todavía no hay una tarifa publicada para este país.",
      error: "No se pudieron cargar los precios locales. Inténtelo más tarde.",
      noPlans: "No hay planes de suscripción publicados para este país.",
      noMessages: "No hay precios de mensajería publicados para este país.",
      pendingSms: "Los precios SMS están ocultos hasta validar los costes de operadores y segmentos.",
      pendingWhatsApp: "Los precios de WhatsApp están pendientes de validar las tarifas de Meta por categoría."
    },
    en: {
      country: "Country and currency", select: "Select country", prices: "Local pricing",
      perUnit: "per unit / month", minimum: "Monthly minimum", calculator: "Calculate monthly price",
      units: "Number of units", messages: "Messaging and bundles", overage: "Overage per message",
      package: "Prepaid bundle", unavailable: "No price list has been published for this country yet.",
      error: "Local prices could not be loaded. Please try again later.",
      noPlans: "No subscription plans are published for this country.",
      noMessages: "No messaging prices are published for this country.",
      pendingSms: "SMS prices are hidden until carrier costs and segment counts are validated.",
      pendingWhatsApp: "WhatsApp prices are pending validation of Meta fees by message category."
    }
  }[language];

  function money(amount, currency) {
    return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 4 }).format(amount);
  }

  function savedCountry() {
    try {
      const code = localStorage.getItem(COUNTRY_KEY);
      return code && byCode.has(code) ? code : null;
    } catch (_) { return null; }
  }

  async function detectCountry() {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const response = await fetch("https://ipapi.co/country/", { cache: "no-store", signal: controller.signal });
      clearTimeout(timer);
      if (response.ok) {
        const code = (await response.text()).trim().toUpperCase();
        if (byCode.has(code)) return code;
      }
    } catch (_) {}
    try {
      const region = new Intl.Locale(locale).maximize().region;
      if (region && byCode.has(region.toUpperCase())) return region.toUpperCase();
    } catch (_) {}
    return null;
  }

  async function getCatalog(countryCode) {
    const response = await fetch(
      API_BASE + "/api/public/pricing/catalog?countryCode=" + encodeURIComponent(countryCode),
      { mode: "cors", cache: "no-store", headers: { "Accept": "application/json" } }
    );
    if (!response.ok) throw new Error("Pricing API returned " + response.status);
    return response.json();
  }

  function waitForPricingRoot() {
    const existing = document.querySelector("#planos");
    if (existing) return Promise.resolve(existing);
    return new Promise(resolve => {
      const observer = new MutationObserver(() => {
        const root = document.querySelector("#planos");
        if (root) { observer.disconnect(); resolve(root); }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(() => { observer.disconnect(); resolve(null); }, 10000);
    });
  }

  function makeCard(title, value, note) {
    const card = document.createElement("article");
    card.className = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
    const heading = document.createElement("h3");
    heading.className = "text-lg font-semibold capitalize text-slate-900";
    heading.textContent = title;
    const amount = document.createElement("p");
    amount.className = "mt-3 text-2xl font-bold tabular-nums text-blue-800";
    amount.textContent = value;
    card.appendChild(heading);
    card.appendChild(amount);
    if (note) {
      const description = document.createElement("p");
      description.className = "mt-2 text-sm text-slate-500";
      description.textContent = note;
      card.appendChild(description);
    }
    return card;
  }

  function makePanel(id, title, className) {
    const panel = document.createElement("section");
    panel.id = id;
    panel.className = className || "mx-auto mt-6 max-w-6xl";
    const heading = document.createElement("h3");
    heading.className = "mb-4 text-xl font-bold text-slate-900";
    heading.textContent = title;
    panel.appendChild(heading);
    return panel;
  }

  function hideLegacyPrices() {
    document.querySelectorAll("#planos p, #comunicacao p").forEach(node => {
      if (/R\$|BRL|MX\$|€|£|\bUSD\b|\bEUR\b/i.test(node.textContent || "")) node.hidden = true;
    });
    const oldCalculator = document.querySelector("#calculadora");
    if (oldCalculator) oldCalculator.hidden = true;
  }

  function addCountrySelector(root, selectedCode) {
    if (document.querySelector("#serviceapp-country-pricing")) return;
    const panel = document.createElement("div");
    panel.id = "serviceapp-country-pricing";
    panel.className = "mx-auto mt-5 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-white px-4 py-3 shadow-sm";
    const label = document.createElement("label");
    label.className = "text-sm font-semibold text-slate-900";
    label.textContent = copy.country;
    const select = document.createElement("select");
    select.id = "serviceapp-country-select";
    select.className = "min-w-56 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = copy.select;
    select.appendChild(placeholder);
    for (const [code, name, currency] of countries) {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = name + " (" + currency + ")";
      select.appendChild(option);
    }
    select.value = selectedCode || "";
    select.addEventListener("change", () => {
      if (!select.value) return;
      try { localStorage.setItem(COUNTRY_KEY, select.value); } catch (_) {}
      window.location.reload();
    });
    label.appendChild(select);
    panel.appendChild(label);
    root.insertAdjacentElement("afterbegin", panel);
  }

  function renderPlans(root, catalog) {
    const plans = Array.isArray(catalog.plans) ? catalog.plans : [];
    if (!catalog.subscriptionPricingAvailable || plans.length === 0) {
      const note = document.createElement("p");
      note.className = "mx-auto mt-4 max-w-6xl rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900";
      note.textContent = copy.noPlans;
      root.appendChild(note);
      return;
    }

    const panel = makePanel("serviceapp-local-plans", copy.prices,
      "mx-auto mt-6 grid max-w-6xl gap-4 md:grid-cols-3");
    for (const plan of plans) {
      const title = plan.id.charAt(0).toUpperCase() + plan.id.slice(1);
      const card = makeCard(title, money(plan.pricePerUnitBrl, catalog.currency), copy.perUnit);
      if (plan.minimumMonthlyBrl > 0) {
        const minimum = document.createElement("p");
        minimum.className = "mt-2 text-xs text-slate-500";
        minimum.textContent = copy.minimum + ": " + money(plan.minimumMonthlyBrl, catalog.currency);
        card.appendChild(minimum);
      }
      panel.appendChild(card);
    }
    root.appendChild(panel);
  }

  function renderCalculator(root, catalog) {
    if (!catalog.subscriptionPricingAvailable || !catalog.plans?.length) return;
    const panel = makePanel("serviceapp-local-calculator", copy.calculator,
      "mx-auto mt-6 max-w-6xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm");
    const label = document.createElement("label");
    label.className = "block text-sm font-medium text-slate-700";
    label.textContent = copy.units;
    const input = document.createElement("input");
    input.type = "number";
    input.min = "1";
    input.max = "10000";
    input.value = "100";
    input.className = "mt-2 w-full max-w-xs rounded-xl border border-slate-300 px-3 py-2 text-sm";
    const results = document.createElement("div");
    results.className = "mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
    const update = () => {
      const units = Math.max(1, Math.min(10000, Number(input.value) || 1));
      results.replaceChildren();
      for (const plan of catalog.plans) {
        const amount = Math.max(plan.minimumMonthlyBrl || 0, plan.pricePerUnitBrl * units);
        results.appendChild(makeCard(plan.id, money(amount, catalog.currency), units + " " + copy.units.toLowerCase()));
      }
    };
    input.addEventListener("input", update);
    label.appendChild(input);
    panel.append(label, results);
    root.appendChild(panel);
    update();
  }

  function renderMessaging(catalog) {
    const section = document.querySelector("#comunicacao") || document.querySelector("#planos");
    if (!section) return;
    const panel = makePanel("serviceapp-local-messaging", copy.messages,
      "mx-auto mt-6 grid max-w-6xl gap-4 md:grid-cols-2");
    const rates = catalog.channelRates || {};
    let count = 0;
    if (catalog.smsPricingPublishable === true && rates.sms) {
      panel.appendChild(makeCard("SMS", money(rates.sms.overageRateBrl, catalog.currency), copy.overage));
      count++;
    } else {
      const note = document.createElement("p");
      note.className = "rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900";
      note.textContent = copy.pendingSms;
      panel.appendChild(note);
    }
    if (catalog.whatsappPricingPublishable === true && rates.whatsapp) {
      panel.appendChild(makeCard("WhatsApp", money(rates.whatsapp.overageRateBrl, catalog.currency), copy.overage));
      count++;
    } else {
      const note = document.createElement("p");
      note.className = "rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900";
      note.textContent = copy.pendingWhatsApp;
      panel.appendChild(note);
    }
    for (const bundle of catalog.channelBundles || []) {
      const isSms = bundle.channel === "sms";
      const publishable = isSms ? catalog.smsPricingPublishable === true : catalog.whatsappPricingPublishable === true;
      if (!publishable) continue;
      panel.appendChild(makeCard(
        bundle.channel + " · " + bundle.packageSize + " / mês",
        money(bundle.priceAmount, bundle.currencyCode),
        copy.package + " · " + bundle.productName
      ));
      count++;
    }
    if (count === 0 && !catalog.smsPricingPublishable && !catalog.whatsappPricingPublishable) {
      panel.setAttribute("data-pricing-pending", "true");
    }
    section.appendChild(panel);
  }

  function showUnavailable(root, message) {
    const note = document.createElement("p");
    note.id = "serviceapp-pricing-error";
    note.className = "mx-auto mt-4 max-w-6xl rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900";
    note.textContent = message;
    root.appendChild(note);
  }

  async function start() {
    const root = await waitForPricingRoot();
    if (!root) return;

    hideLegacyPrices();
    let countryCode = savedCountry();
    if (!countryCode) {
      countryCode = await detectCountry();
      if (countryCode) {
        try { localStorage.setItem(COUNTRY_KEY, countryCode); } catch (_) {}
      }
    }

    addCountrySelector(root, countryCode);
    if (!countryCode) {
      showUnavailable(root, copy.unavailable);
      return;
    }

    try {
      const catalog = await getCatalog(countryCode);
      if (!catalog.pricingAvailable) {
        showUnavailable(root, copy.unavailable);
        return;
      }
      renderPlans(root, catalog);
      renderCalculator(root, catalog);
      renderMessaging(catalog);
    } catch (_) {
      showUnavailable(root, copy.error);
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => { void start(); }, { once: true });
  else
    void start();
})();
