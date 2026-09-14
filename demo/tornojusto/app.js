(() => {
  const logEl = document.getElementById("chat-log");
  const chipsEl = document.getElementById("chat-chips");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const chat = document.getElementById("chat");
  const pay = document.getElementById("pay");
  const payJob = document.getElementById("pay-job");

  const state = {
    step: "idle",
    job: "",
    material: "",
    urgency: "",
    note: "",
  };

  const chips = {
    idle: ["Horario", "Ubicación", "Cotizar pieza", "Servicio en terreno"],
    job: ["Tornería", "CNC láser", "Soldadura", "Fresadora", "Terreno"],
    material: ["Acero", "Aluminio", "Bronce", "No sé / mixto"],
    urgency: ["Hoy / planta parada", "Esta semana", "Sin apuro"],
    after: ["Pagar abono demo", "Horario", "Otra cotización"],
  };

  function openChat() {
    chat.hidden = false;
    if (!logEl.childElementCount) greet();
    input.focus();
  }

  function closeChat() {
    chat.hidden = true;
  }

  function addMsg(text, who) {
    const el = document.createElement("div");
    el.className = `msg ${who}`;
    el.textContent = text;
    logEl.appendChild(el);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function setChips(keys) {
    chipsEl.innerHTML = "";
    keys.forEach((label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = label;
      b.addEventListener("click", () => handleUser(label));
      chipsEl.appendChild(b);
    });
  }

  function greet() {
    state.step = "idle";
    addMsg(
      "Hola. Soy el bot de cotización de Torno Justo (demo). Puedo decirte horario, dónde está el taller o armar una cotización si mandai foto o plano de la pieza.",
      "bot"
    );
    setChips(chips.idle);
  }

  function summarize() {
    return `${state.job} · ${state.material} · ${state.urgency}`;
  }

  function handleUser(raw) {
    const text = String(raw || "").trim();
    if (!text) return;
    addMsg(text, "me");
    const low = text.toLowerCase();

    if (low.includes("horario") || low.includes("hora") || low.includes("abierto")) {
      addMsg(
        "Lunes a viernes 9:00 a 18:00. Sábado 10:00 a 14:00. Domingo cerrado. Aunque escribas de noche, igual queda la cotización y el taller la ve al otro día.",
        "bot"
      );
      setChips(state.step === "idle" ? chips.idle : chips.after);
      return;
    }

    if (low.includes("ubic") || low.includes("dónde") || low.includes("donde") || low.includes("dirección") || low.includes("mapa")) {
      addMsg(
        "Taller en Ruta V-505, Puerto Montt, frente a la pasarela de ingreso a La Vara. WhatsApp real del taller: +56 9 9841 4999.",
        "bot"
      );
      setChips(chips.idle);
      return;
    }

    if (state.step === "idle" && (low.includes("cotiz") || low.includes("pieza") || low.includes("terreno") || low.includes("soldad") || low.includes("cnc") || low.includes("torno") || low.includes("fresa"))) {
      startQuote(text);
      return;
    }

    if (state.step === "job") {
      state.job = text;
      state.step = "material";
      addMsg("¿De qué material es (o debería ser) la pieza? Si no cachái, dilo: cotizamos igual.", "bot");
      setChips(chips.material);
      return;
    }

    if (state.step === "material") {
      state.material = text;
      state.step = "urgency";
      addMsg("¿Para cuándo la necesitai? Si la planta está parada, lo marcamos urgente.", "bot");
      setChips(chips.urgency);
      return;
    }

    if (state.step === "urgency") {
      state.urgency = text;
      state.step = "note";
      addMsg(
        "Mandai una foto o el plano (PDF/DXF) por WhatsApp al +56 9 9841 4999. Acá en el demo no subimos archivos. ¿Algún dato más? Medidas, cantidad, si es reparación o pieza nueva.",
        "bot"
      );
      setChips(["Sin más datos", "Es reparación", "Pieza nueva · 1 unidad"]);
      return;
    }

    if (state.step === "note") {
      state.note = text;
      state.step = "ready";
      addMsg(
        `Listo. Resumen: ${summarize()}. ${state.note}. En el taller real esto llega a ventas. Para no perder el cupo se pide un abono al partir. ¿Simulamos el cobro? (no se cobra plata).`,
        "bot"
      );
      setChips(chips.after);
      return;
    }

    if (low.includes("pagar") || low.includes("abono") || low.includes("mercadopago") || low.includes("transfer")) {
      openPay();
      return;
    }

    if (low.includes("otra")) {
      state.step = "idle";
      state.job = state.material = state.urgency = state.note = "";
      addMsg("Dale. ¿Qué trabajo es ahora?", "bot");
      setChips(chips.job);
      state.step = "job";
      return;
    }

    addMsg(
      "No te seguí. Tocá Horario, Ubicación o Cotizar pieza. Si es un trabajo, decime tornería, CNC, soldadura, fresadora o terreno.",
      "bot"
    );
    setChips(chips.idle);
  }

  function startQuote(seed) {
    const low = String(seed || "").toLowerCase();
    const hit = chips.job.find((j) => low.includes(j.toLowerCase().split(" ")[0]));
    if (low.includes("terreno")) {
      state.job = "Servicio en terreno";
      state.step = "material";
      addMsg("Anoté servicio en terreno. ¿Qué material o equipo está fallando?", "bot");
      setChips(chips.material);
      return;
    }
    if (hit && !low.includes("cotizar")) {
      state.job = hit;
      state.step = "material";
      addMsg("¿De qué material es (o debería ser) la pieza? Si no cachái, dilo: cotizamos igual.", "bot");
      setChips(chips.material);
      return;
    }
    state.step = "job";
    addMsg(
      "Para cotizar necesito: 1) qué hay que hacer, 2) material, 3) urgencia, 4) foto o plano. Empecemos: ¿qué servicio es?",
      "bot"
    );
    setChips(chips.job);
  }

  function openPay() {
    payJob.textContent = summarize() || "Cotización demo";
    pay.hidden = false;
  }

  function finishPay(method) {
    pay.hidden = true;
    addMsg(
      method === "mp"
        ? "DEMO: pago Mercado Pago simulado. En producción el taller recibiría $80.000 y el trabajo quedaría con seña."
        : "DEMO: transferencia simulada. En producción te pasaríamos RUT y cuenta de Torno Justo SPA.",
      "bot"
    );
    addMsg("Si esto les sirve, Miespacio lo deja vivo en 7 días con su WhatsApp y su cobro real.", "bot");
    setChips(["Horario", "Otra cotización"]);
    state.step = "idle";
  }

  document.querySelectorAll("[data-open-chat]").forEach((el) => {
    el.addEventListener("click", openChat);
  });
  document.querySelectorAll("[data-close-chat]").forEach((el) => {
    el.addEventListener("click", closeChat);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    handleUser(v);
  });

  document.getElementById("pay-mp").addEventListener("click", () => finishPay("mp"));
  document.getElementById("pay-tr").addEventListener("click", () => finishPay("tr"));
  document.getElementById("pay-cancel").addEventListener("click", () => {
    pay.hidden = true;
    addMsg("Cancelaste el abono demo. La cotización igual queda anotada.", "bot");
  });

  document.querySelector(".fab").addEventListener("click", () => {
    if (!chat.hidden) closeChat();
    else openChat();
  });
})();
