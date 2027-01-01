/* ServiceApp marketing popup authentication: existing Cognito pool + Portal Amplify v6 storage. */
(() => {
  "use strict";
  const REGION = "eu-west-2";
  const POOL_ID = "eu-west-2_cXU1ZWXEZ";
  const CLIENT_ID = "4qcdcdmov3svcebgldk8ig693v";
  const PREFIX = "CognitoIdentityServiceProvider." + CLIENT_ID;
  const ENDPOINT = "https://cognito-idp." + REGION + ".amazonaws.com/";
  const copy = {
    pl: { busy:"Logowanie…", invalid:"Nieprawidłowy adres e-mail lub hasło.", failed:"Nie udało się zalogować. Spróbuj ponownie.", invite:"Dostęp do Portalu jest dostępny wyłącznie na zaproszenie administratora. Samodzielna rejestracja jest wyłączona.", newpass:"To pierwsze logowanie. Ustaw nowe hasło.", code:"Wpisz kod weryfikacyjny wysłany na Twoje konto.", confirm:"Potwierdź", demo:"Tryb demonstracyjny nie jest skonfigurowany dla kont produkcyjnych." },
    pt: { busy:"Entrando…", invalid:"E-mail ou senha incorretos.", failed:"Não foi possível entrar. Tente novamente.", invite:"O acesso ao Portal está disponível apenas por convite do administrador. O cadastro público está desativado.", newpass:"Este é o primeiro acesso. Defina uma nova senha.", code:"Digite o código de verificação enviado à sua conta.", confirm:"Confirmar", demo:"O modo de demonstração não está habilitado para contas de produção." },
    en: { busy:"Signing in…", invalid:"Incorrect email address or password.", failed:"Sign-in failed. Please try again.", invite:"Portal access is available by administrator invitation only. Public registration is disabled.", newpass:"This is your first sign-in. Set a new password.", code:"Enter the verification code sent to your account.", confirm:"Confirm", demo:"Demo mode is not enabled for production accounts." },
    es: { busy:"Iniciando sesión…", invalid:"Correo electrónico o contraseña incorrectos.", failed:"No se pudo iniciar sesión. Inténtalo de nuevo.", invite:"El acceso al Portal está disponible únicamente mediante invitación del administrador. El registro público está desactivado.", newpass:"Este es tu primer acceso. Establece una nueva contraseña.", code:"Introduce el código de verificación enviado a tu cuenta.", confirm:"Confirmar", demo:"El modo de demostración no está habilitado para cuentas de producción." }
  };
  const lang = (document.documentElement.lang || navigator.language || "pl").slice(0,2).toLowerCase();
  const t = k => (copy[lang] || copy.en)[k];
  let pending = null;

  async function call(action, payload) {
    const r = await fetch(ENDPOINT, { method:"POST", cache:"no-store",
      headers:{"Content-Type":"application/x-amz-json-1.1","X-Amz-Target":"AWSCognitoIdentityProviderService." + action},
      body:JSON.stringify(payload) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(data.message || data.Message || t("failed"));
      e.code = String(data.__type || data.code || "").split("#").pop();
      throw e;
    }
    return data;
  }
  function jwt(token) {
    const p = token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
    return JSON.parse(decodeURIComponent(Array.from(atob(p.padEnd(Math.ceil(p.length/4)*4,"=")))
      .map(c => "%" + c.charCodeAt(0).toString(16).padStart(2,"0")).join("")));
  }
  function saveSession(auth, email) {
    if (!auth || !auth.AccessToken || !auth.IdToken || !auth.RefreshToken) throw new Error("Incomplete Cognito session.");
    const claims = jwt(auth.IdToken);
    const username = claims["cognito:username"] || claims.username || claims.email || email;
    const key = PREFIX + "." + username;
    localStorage.setItem(PREFIX + ".LastAuthUser", username);
    localStorage.setItem(key + ".accessToken", auth.AccessToken);
    localStorage.setItem(key + ".idToken", auth.IdToken);
    localStorage.setItem(key + ".refreshToken", auth.RefreshToken);
    localStorage.setItem(key + ".clockDrift", "0");
    localStorage.setItem(key + ".signInDetails", JSON.stringify({loginId:email}));
  }
  function message(form, text, info) {
    let n = form.querySelector("[data-cognito-status]");
    if (!n) { n=document.createElement("p"); n.dataset.cognitoStatus="1"; n.setAttribute("role","status"); form.appendChild(n); }
    n.className = info ? "mt-4 rounded-xl bg-blue-50 px-3.5 py-3 text-sm font-semibold text-blue-800" : "mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-sm font-bold text-rose-700";
    n.textContent = text;
  }
  function challengePanel(form, c) {
    pending = c;
    let panel=form.querySelector("[data-cognito-challenge]");
    if (!panel) { panel=document.createElement("div"); panel.dataset.cognitoChallenge="1"; panel.className="mt-4 space-y-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4"; form.appendChild(panel); }
    panel.replaceChildren();
    const isPass=c.name==="NEW_PASSWORD_REQUIRED";
    const p=document.createElement("p"); p.className="text-sm font-semibold text-[#142d4d]"; p.textContent=isPass?t("newpass"):t("code");
    const label=document.createElement("label"); label.className="block text-[13px] font-bold text-slate-700"; label.textContent=isPass?"Nowe hasło (min. 12 znaków)":t("code");
    const input=document.createElement("input"); input.dataset.cognitoValue="1"; input.type=isPass?"password":"text"; input.required=true; input.minLength=isPass?12:4; input.autocomplete=isPass?"new-password":"one-time-code";
    input.className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800"; label.appendChild(input);
    const btn=document.createElement("button"); btn.type="submit"; btn.className="w-full rounded-xl bg-[#1768c4] px-4 py-3 text-sm font-semibold text-white"; btn.textContent=t("confirm");
    panel.append(p,label,btn); input.focus();
  }
  function finish(form, result, email) {
    saveSession(result.AuthenticationResult,email);
    pending=null;
    window.location.assign("/portal/");
  }
  async function submitLogin(form) {
    const email=(form.querySelector('input[type="email"]').value || "").trim();
    const password=form.querySelector('input[type="password"]').value || "";
    const button=form.querySelector('button[type="submit"],button:not([type])');
    if (button) button.disabled=true;
    try {
      if (pending && pending.form===form) {
        const value=form.querySelector("[data-cognito-value]")?.value || "";
        const answers={USERNAME:pending.username};
        if (pending.name==="NEW_PASSWORD_REQUIRED") answers.NEW_PASSWORD=value;
        else if (pending.name==="SMS_MFA") answers.SMS_MFA_CODE=value;
        else if (pending.name==="SOFTWARE_TOKEN_MFA") answers.SOFTWARE_TOKEN_MFA_CODE=value;
        else if (pending.name==="EMAIL_OTP") answers.EMAIL_OTP_CODE=value;
        else if (pending.name==="SMS_OTP") answers.SMS_OTP_CODE=value;
        else throw new Error(t("failed"));
        if (!value) throw new Error(t("code"));
        const next=await call("RespondToAuthChallenge",{ClientId:CLIENT_ID,ChallengeName:pending.name,Session:pending.session,ChallengeResponses:answers});
        if (next.AuthenticationResult) return finish(form,next,pending.email);
        if (next.ChallengeName) { pending={...pending,name:next.ChallengeName,session:next.Session}; challengePanel(form,pending); message(form,t("code"),true); return; }
        throw new Error(t("failed"));
      }
      if (!email || !password) throw new Error(t("invalid"));
      const result=await call("InitiateAuth",{AuthFlow:"USER_PASSWORD_AUTH",ClientId:CLIENT_ID,AuthParameters:{USERNAME:email,PASSWORD:password}});
      if (result.AuthenticationResult) return finish(form,result,email);
      if (result.ChallengeName) {
        const allowed=["NEW_PASSWORD_REQUIRED","SMS_MFA","SOFTWARE_TOKEN_MFA","EMAIL_OTP","SMS_OTP"];
        if (!allowed.includes(result.ChallengeName)) throw new Error(t("failed"));
        pending={form,name:result.ChallengeName,session:result.Session,username:result.ChallengeParameters?.USERNAME || result.ChallengeParameters?.USER_ID_FOR_SRP || email,email};
        challengePanel(form,pending); message(form,result.ChallengeName==="NEW_PASSWORD_REQUIRED"?t("newpass"):t("code"),true); return;
      }
      throw new Error(t("failed"));
    } catch(e) {
      message(form,["NotAuthorizedException","UserNotFoundException"].includes(e.code)?t("invalid"):(e.message || t("failed")));
    } finally { if(button) button.disabled=false; }
  }
  document.addEventListener("click", event => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!button || !/demo|demonstra|demostraci/i.test(button.textContent || "")) return;
    const form = button.closest("form");
    if (!form) return;
    event.preventDefault(); event.stopImmediatePropagation(); message(form,t("demo"));
  },true);
  document.addEventListener("submit", event => {
    const form=event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const email=form.querySelector('input[type="email"]');
    const password=form.querySelector('input[type="password"]');
    const challengeForm = Boolean(form.querySelector("[data-cognito-challenge]"));
    const fieldCount = form.querySelectorAll("input,select,textarea").length;
    if (email && password && fieldCount>2 && !challengeForm) {
      event.preventDefault(); event.stopImmediatePropagation(); message(form,t("invite")); return;
    }
    if (email && password && (challengeForm || form.closest('[role="dialog"]'))) {
      event.preventDefault(); event.stopImmediatePropagation(); void submitLogin(form); return;
    }
  },true);
})();