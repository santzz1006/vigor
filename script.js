const CONFIG = {
  googleClientId: "",
  rechargeEndpoint: "",
};

const toast = document.querySelector("#toast");
const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const showToast = (message) => {
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("is-visible"), 3800);
};

const showLoadingAndGo = (url, delay = 4000) => {
  const loading = document.querySelector("#loadingScreen");
  if (loading) {
    loading.classList.add("is-visible");
    loading.setAttribute("aria-hidden", "false");
  }

  window.setTimeout(() => {
    window.location.href = url;
  }, delay);
};

const initRevealAnimations = () => {
  const revealElements = document.querySelectorAll(".reveal");
  if (!revealElements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealElements.forEach((element) => observer.observe(element));
};

const initLogin = () => {
  const form = document.querySelector("#loginForm");
  const googleButton = document.querySelector("#googleLoginButton");
  const card = document.querySelector(".login-card");
  const title = document.querySelector("#login-title");
  const nameInput = document.querySelector("#name");
  const forgotPassword = document.querySelector(".forgot-password");
  const loginButton = document.querySelector(".login-button");
  const authTabs = document.querySelectorAll("[data-auth-mode]");
  const authCopy = document.querySelector("[data-auth-copy]");
  const authToggle = document.querySelector("[data-auth-toggle]");
  let authMode = "login";
  let switchTimeout;

  const setAuthMode = (mode, shouldAnimate = true) => {
    if (mode === authMode && shouldAnimate) return;

    const previousTab = document.querySelector(".auth-tab.is-active");
    const isSignup = mode === "signup";
    authMode = mode;

    window.clearTimeout(switchTimeout);

    if (shouldAnimate) {
      card?.classList.add("is-switching");
      loginButton?.classList.remove("is-button-switching");
      window.requestAnimationFrame(() => loginButton?.classList.add("is-button-switching"));
      previousTab?.classList.add("is-tab-leaving");
    }

    if (title) title.textContent = "Sua conta";
    if (nameInput) {
      nameInput.classList.toggle("is-auth-hidden", !isSignup);
      nameInput.required = isSignup;
      nameInput.disabled = !isSignup;
      nameInput.setAttribute("aria-hidden", String(!isSignup));
    }
    if (forgotPassword) {
      forgotPassword.classList.toggle("is-auth-hidden", isSignup);
      forgotPassword.setAttribute("aria-hidden", String(isSignup));
    }
    if (authCopy) authCopy.textContent = isSignup ? "Ja tem conta?" : "Nao tem conta?";
    if (authToggle) authToggle.textContent = isSignup ? "Acessar" : "Criar conta";

    authTabs.forEach((tab) => {
      const isActive = tab.dataset.authMode === mode;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));

      if (shouldAnimate && isActive) {
        tab.classList.add("is-tab-entering");
      }
    });

    if (shouldAnimate) {
      switchTimeout = window.setTimeout(() => {
        card?.classList.remove("is-switching");
        loginButton?.classList.remove("is-button-switching");
        authTabs.forEach((tab) => tab.classList.remove("is-tab-entering", "is-tab-leaving"));
      }, 460);
    }
  };

  setAuthMode("login", false);

  authTabs.forEach((tab) => {
    tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
  });

  if (authToggle) {
    authToggle.addEventListener("click", () => {
      setAuthMode(authMode === "signup" ? "login" : "signup");
    });
  }

  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      showToast(authMode === "signup" ? "Conta criada com sucesso." : "Acesso confirmado.");
      showLoadingAndGo("recarga.html");
    });
  }

  if (!googleButton) return;

  const finishGoogleLogin = () => {
    showToast("Login com Google confirmado.");
    showLoadingAndGo("recarga.html");
  };

  googleButton.addEventListener("click", () => {
    if (!CONFIG.googleClientId || !window.google?.accounts?.id) {
      showToast("Adicione o Client ID do Google no script.js para ativar o login real.");
      showLoadingAndGo("recarga.html");
      return;
    }

    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        showToast("Nao foi possivel abrir o Google agora.");
      }
    });
  });

  window.addEventListener("load", () => {
    if (!CONFIG.googleClientId || !window.google?.accounts?.id) return;

    window.google.accounts.id.initialize({
      client_id: CONFIG.googleClientId,
      callback: finishGoogleLogin,
    });
  });
};

const getSavedHistory = () => {
  try {
    return JSON.parse(window.localStorage.getItem("vigorHistory") || "[]");
  } catch {
    return [];
  }
};

const saveHistoryItem = (item) => {
  const history = getSavedHistory();
  history.unshift(item);
  window.localStorage.setItem("vigorHistory", JSON.stringify(history.slice(0, 12)));
};

const initDockNavigation = () => {
  const dock = document.querySelector(".bottom-nav");
  if (!dock) return;

  const items = Array.from(dock.querySelectorAll(".bottom-item"));
  const baseSize = 50;
  const magnification = 70;
  const distance = 200;

  const setItemSize = (item, size) => {
    item.style.setProperty("--dock-size", `${size.toFixed(1)}px`);
  };

  const resetDock = () => {
    dock.classList.remove("is-dock-hovered");
    items.forEach((item) => setItemSize(item, baseSize));
  };

  dock.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;

    dock.classList.add("is-dock-hovered");

    items.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const distanceFromMouse = Math.abs(event.clientX - center);
      const strength = Math.max(0, 1 - distanceFromMouse / distance);
      const size = baseSize + (magnification - baseSize) * strength;
      setItemSize(item, size);
    });
  });

  dock.addEventListener("pointerleave", resetDock);
  dock.addEventListener("blur", resetDock, true);
  resetDock();
};

const initRecharge = () => {
  const form = document.querySelector("#rechargeForm");
  if (!form) return;

  const quoteStep = document.querySelector("#quoteStep");
  const detailsStep = document.querySelector('[data-step="details"]');
  const checkoutStep = document.querySelector("#checkoutStep");
  const continueButton = document.querySelector("#continueToDetails");
  const backButton = document.querySelector("#backToQuote");
  const backToDetailsButton = document.querySelector("#backToDetails");
  const payButton = document.querySelector("#payRechargeButton");
  const paymentSuccess = document.querySelector("#paymentSuccess");
  const vigorId = document.querySelector("#vigorId");
  const vigorEmail = document.querySelector("#vigorEmail");
  const amount = document.querySelector("#amount");
  const terms = document.querySelector("#terms");
  const amountButtons = document.querySelectorAll(".amount-option");
  const submitButton = form.querySelector(".submit-recharge-button");
  const pixAmount = document.querySelector("#pixAmount");
  const receiveAmount = document.querySelector("#receiveAmount");
  const summaryId = document.querySelector("#summaryId");
  const summaryEmail = document.querySelector("#summaryEmail");
  const summaryAmount = document.querySelector("#summaryAmount");
  const summaryCny = document.querySelector("#summaryCny");
  const statusBox = document.querySelector("#statusBox");
  const checkoutAccount = document.querySelector("#checkoutAccount");
  const checkoutEmail = document.querySelector("#checkoutEmail");
  const checkoutBrl = document.querySelector("#checkoutBrl");
  const checkoutCny = document.querySelector("#checkoutCny");
  const checkoutPixAmount = document.querySelector("#checkoutPixAmount");
  const exchangeRate = 0.813;

  const normalizeAmount = () => Number(String(amount.value).replace(",", "."));
  const getCnyAmount = () => Number((Math.round(normalizeAmount() * exchangeRate * 100) / 100).toFixed(2));

  const formatCny = (value) =>
    new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const setError = (field, message) => {
    const error = document.querySelector(`[data-error-for="${field}"]`);
    if (error) error.textContent = message;
  };

  const clearErrors = () => {
    ["vigorId", "vigorEmail", "amount", "terms"].forEach((field) => setError(field, ""));
  };

  const updateSummary = () => {
    const brlValue = normalizeAmount();
    const cnyValue = getCnyAmount();

    summaryId.textContent = vigorId.value.trim() || "Aguardando";
    summaryAmount.textContent = Number.isFinite(brlValue) && brlValue > 0 ? currency.format(brlValue) : "R$ 0,00";
    summaryCny.textContent = Number.isFinite(cnyValue) && cnyValue > 0 ? `¥ ${formatCny(cnyValue)}` : "¥ 0,00";
    pixAmount.textContent = summaryAmount.textContent;
    receiveAmount.textContent = summaryCny.textContent;
    summaryEmail.textContent = vigorEmail.value.trim() || "Aguardando";
    checkoutAccount.textContent = summaryId.textContent;
    checkoutEmail.textContent = summaryEmail.textContent;
    checkoutBrl.textContent = summaryAmount.textContent;
    checkoutCny.textContent = summaryCny.textContent;
    checkoutPixAmount.textContent = summaryAmount.textContent;
  };

  const validateQuote = () => {
    const amountValue = normalizeAmount();

    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      showToast("Informe um valor maior que zero para ver a cotacao.");
      return false;
    }

    return true;
  };

  const validateForm = () => {
    clearErrors();
    let isValid = true;

    if (vigorId.value.trim().length < 4) {
      setError("vigorId", "Informe o ID VigorBuy do usuario.");
      isValid = false;
    }

    if (!vigorEmail.validity.valid || vigorEmail.value.trim().length < 6) {
      setError("vigorEmail", "Informe o e-mail da conta VigorBuy.");
      isValid = false;
    }

    if (!Number.isFinite(normalizeAmount()) || normalizeAmount() <= 0) {
      setError("amount", "Informe um valor maior que zero.");
      isValid = false;
    }

    if (!terms.checked) {
      setError("terms", "Confirme os dados antes de enviar.");
      isValid = false;
    }

    return isValid;
  };

  amountButtons.forEach((button) => {
    button.addEventListener("click", () => {
      amountButtons.forEach((item) => item.classList.remove("is-active"));
      button.classList.add("is-active");
      amount.value = button.dataset.amount;
      updateSummary();
    });
  });

  [vigorId, vigorEmail, amount].forEach((input) => {
    input.addEventListener("input", () => {
      if (input === amount) {
        amountButtons.forEach((button) => {
          button.classList.toggle("is-active", Number(button.dataset.amount) === normalizeAmount());
        });
      }

      updateSummary();
    });
  });

  continueButton.addEventListener("click", () => {
    if (!validateQuote()) return;

    quoteStep.classList.remove("is-active");
    detailsStep.classList.add("is-active");
    checkoutStep.classList.remove("is-active");
    detailsStep.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => vigorId.focus({ preventScroll: true }), 260);
    updateSummary();
  });

  backButton.addEventListener("click", () => {
    detailsStep.classList.remove("is-active");
    checkoutStep.classList.remove("is-active");
    quoteStep.classList.add("is-active");
    quoteStep.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => amount.focus({ preventScroll: true }), 260);
  });

  backToDetailsButton.addEventListener("click", () => {
    checkoutStep.classList.remove("is-active");
    detailsStep.classList.add("is-active");
    detailsStep.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => vigorEmail.focus({ preventScroll: true }), 260);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!validateForm()) {
      showToast("Revise os campos antes de continuar.");
      return;
    }

    submitButton.classList.add("is-loading");
    statusBox.textContent = "Pronto para pagamento.";

    await new Promise((resolve) => window.setTimeout(resolve, 450));

    submitButton.classList.remove("is-loading");
    detailsStep.classList.remove("is-active");
    checkoutStep.classList.add("is-active");
    checkoutStep.scrollIntoView({ behavior: "smooth", block: "start" });
    updateSummary();
  });

  payButton.addEventListener("click", async () => {
    payButton.classList.add("is-loading");
    showToast("Processando pagamento...");

    await new Promise((resolve) => window.setTimeout(resolve, 1200));

    const protocol = `RVBR-${Date.now().toString().slice(-6)}`;
    const brlValue = normalizeAmount();
    const cnyValue = getCnyAmount();
    const payload = {
      toVigourbuyId: vigorId.value.trim(),
      vigorEmail: vigorEmail.value.trim(),
      amount: cnyValue,
    };

    saveHistoryItem({
      protocol,
      id: payload.toVigourbuyId,
      email: payload.vigorEmail,
      amount: brlValue,
      cnyAmount: payload.amount,
      date: new Date().toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      status: "Paga",
    });

    payButton.classList.remove("is-loading");
    paymentSuccess.classList.add("is-visible");
    paymentSuccess.setAttribute("aria-hidden", "false");
    showToast(`Pagamento aprovado. Protocolo ${protocol}.`);

    window.setTimeout(() => {
      paymentSuccess.classList.remove("is-visible");
      paymentSuccess.setAttribute("aria-hidden", "true");
    }, 5200);
  });

  updateSummary();
};

const initHistory = () => {
  const list = document.querySelector(".history-list");
  if (!list) return;

  const savedHistory = getSavedHistory();
  if (!savedHistory.length) return;

  const savedMarkup = savedHistory
    .map(
      (item) => `
        <article class="history-row">
          <span class="status status-pending">${item.status}</span>
          <div>
            <strong>Recarga ${currency.format(item.amount)}</strong>
            <p>ID ${item.id} · ${item.date}</p>
          </div>
          <span>${item.protocol}</span>
        </article>
      `
    )
    .join("");

  list.insertAdjacentHTML("afterbegin", savedMarkup);
};

const initSupport = () => {
  const form = document.querySelector("#supportForm");
  if (!form) return;

  const button = form.querySelector(".submit-button");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.classList.add("is-loading");
    await new Promise((resolve) => window.setTimeout(resolve, 800));
    button.classList.remove("is-loading");
    form.reset();
    showToast("Mensagem enviada para o suporte.");
  });
};

initRevealAnimations();
initLogin();
initDockNavigation();
initRecharge();
initHistory();
initSupport();
