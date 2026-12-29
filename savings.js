
(() => {
  const root = document.getElementById("savingsApp");
  if (!root) return;

  const KEY = "visionBoard2027Savings";

  const defaults = {
    target: 1000000,
    transactions: [],
    plans: [
      "Thermomix",
      "Bague d'alliance",
      "Bracelet en or",
      "Voyage en Égypte",
      "Voyage en Italie",
      "Montgolfière",
      "Aménagement de ma chambre"
    ].map(title => ({
      id: crypto.randomUUID(),
      title,
      budget: 0,
      reserved: 0,
      deadline: ""
    }))
  };

  let state;

  try {
    const saved = localStorage.getItem(KEY);
    state = saved ? JSON.parse(saved) : defaults;

    if (!state || !Array.isArray(state.transactions) ||
        !Array.isArray(state.plans) ||
        !Number.isSafeInteger(state.target) ||
        state.target <= 0) {
      state = defaults;
    }
  } catch {
    state = defaults;
  }

  let editingTransaction = null;
  let editingPlan = null;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      alert("Impossible de sauvegarder la tirelire.");
    }
  }

  function money(cents) {
    return (cents / 100).toLocaleString("fr-FR", {
      style: "currency",
      currency: "EUR"
    });
  }

  function cents(value) {
    return Math.round(Number(value) * 100);
  }

  function today() {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  }

  function formatDate(value) {
    return value
      ? new Date(value + "T12:00:00").toLocaleDateString("fr-FR")
      : "";
  }

  function balance() {
    return state.transactions.reduce((total, item) =>
      total + (item.type === "deposit" ? item.amount : -item.amount),
      0
    );
  }

  root.innerHTML = `
    <div class="section-heading">
      <h2>💰 Ma tirelire</h2>
      <button id="savingsEditTarget" class="secondary-button">
        Modifier l'objectif
      </button>
    </div>

    <div class="savings-hero">
      <p class="eyebrow">MON OBJECTIF D'ÉPARGNE 2027</p>
      <div id="savingsAmount" class="savings-amount"></div>
      <div class="progression">
        <div id="savingsBar"></div>
      </div>
      <strong id="savingsPercent"></strong>
    </div>

    <div class="savings-grid">
      <div class="savings-stat">
        <small>Reste à atteindre</small>
        <strong id="savingsRemaining"></strong>
      </div>

      <div class="savings-stat">
        <small>Objectif mensuel moyen</small>
        <strong id="savingsMonthly"></strong>
      </div>

      <div class="savings-stat">
        <small>Dépenses prévues</small>
        <strong id="savingsPlanned"></strong>
      </div>

      <div class="savings-stat">
        <small>Versements cumulés</small>
        <strong id="savingsDeposits"></strong>
      </div>
    </div>

    <h3>Mes paliers d'épargne</h3>
    <div id="savingsMilestones" class="savings-milestones"></div>

    <div class="savings-buttons">
      <button id="savingsAddDeposit" class="primary-button">
        + Versement
      </button>
      <button id="savingsAddWithdrawal" class="secondary-button">
        − Retrait
      </button>
    </div>

    <div class="savings-subsection">
      <h3>Historique de mes mouvements</h3>
      <div id="savingsHistory"></div>
    </div>

    <div class="savings-subsection">
      <div class="section-heading">
        <h2>🛍️ Mes projets d'achat</h2>
        <button id="savingsAddPlan" class="primary-button">
          + Ajouter
        </button>
      </div>
      <div id="savingsPlans" class="savings-plan-grid"></div>
      <p class="muted">
        Les budgets prévus ne diminuent pas automatiquement
        le solde de ta tirelire.
      </p>
    </div>

    <dialog id="savingsTargetDialog">
      <form id="savingsTargetForm" class="dialog-form">
        <h2>Mon objectif annuel</h2>
        <label for="savingsTargetInput">Montant souhaité (€)</label>
        <input id="savingsTargetInput" type="number"
               min="0.01" step="0.01" max="10000000" required>
        <div class="dialog-actions">
          <button type="button" class="secondary-button"
                  data-close="savingsTargetDialog">Annuler</button>
          <button class="primary-button" type="submit">
            Enregistrer
          </button>
        </div>
      </form>
    </dialog>

    <dialog id="savingsTransactionDialog">
      <form id="savingsTransactionForm" class="dialog-form">
        <h2>Mon mouvement d'argent</h2>

        <label for="savingsType">Type</label>
        <select id="savingsType">
          <option value="deposit">Versement</option>
          <option value="withdrawal">Retrait</option>
        </select>

        <label for="savingsTransactionTitle">Description</label>
        <input id="savingsTransactionTitle" required maxlength="100"
               placeholder="Ex. Épargne de janvier">

        <label for="savingsTransactionAmount">Montant (€)</label>
        <input id="savingsTransactionAmount" type="number"
               min="0.01" step="0.01" max="10000000" required>

        <label for="savingsTransactionDate">Date</label>
        <input id="savingsTransactionDate" type="date" required>

        <div class="dialog-actions">
          <button type="button" class="secondary-button"
                  data-close="savingsTransactionDialog">Annuler</button>
          <button type="submit" class="primary-button">
            Enregistrer
          </button>
        </div>
      </form>
    </dialog>

    <dialog id="savingsPlanDialog">
      <form id="savingsPlanForm" class="dialog-form">
        <h2>Mon projet d'achat</h2>

        <label for="savingsPlanTitle">Nom du projet</label>
        <input id="savingsPlanTitle" maxlength="100" required>

        <label for="savingsPlanBudget">Budget prévu (€)</label>
        <input id="savingsPlanBudget" type="number"
               min="0" step="0.01" max="10000000" required>

        <label for="savingsPlanReserved">Montant déjà réservé (€)</label>
        <input id="savingsPlanReserved" type="number"
               min="0" step="0.01" max="10000000" required>

        <label for="savingsPlanDeadline">Échéance</label>
        <input id="savingsPlanDeadline" type="date">

        <p class="hint">
          Le montant réservé sert au suivi de ce projet.
          Il ne constitue pas un nouveau versement dans la tirelire.
        </p>

        <div class="dialog-actions">
          <button type="button" class="secondary-button"
                  data-close="savingsPlanDialog">Annuler</button>
          <button type="submit" class="primary-button">
            Enregistrer
          </button>
        </div>
      </form>
    </dialog>
  `;

  const $ = id => document.getElementById(id);

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }

  function button(text, action, className = "small-button") {
    const btn = el("button", text, className);
    btn.type = "button";
    btn.onclick = action;
    return btn;
  }

  function renderSummary() {
    const total = balance();
    const percent = total / state.target * 100;

    $("savingsAmount").textContent =
      money(total) + " / " + money(state.target);

    $("savingsBar").style.width =
      Math.max(0, Math.min(percent, 100)) + "%";

    $("savingsPercent").textContent =
      Math.max(0, percent).toLocaleString("fr-FR", {
        maximumFractionDigits: 1
      }) + " %";

    $("savingsRemaining").textContent =
      money(Math.max(0, state.target - total));

    $("savingsMonthly").textContent =
      money(Math.round(state.target / 12));

    $("savingsPlanned").textContent =
      money(state.plans.reduce((sum, p) => sum + p.budget, 0));

    $("savingsDeposits").textContent =
      money(state.transactions
        .filter(t => t.type === "deposit")
        .reduce((sum, t) => sum + t.amount, 0));

    const milestones = $("savingsMilestones");
    milestones.replaceChildren();

    [0.25, 0.5, 0.75, 1].forEach(fraction => {
      const amount = Math.round(state.target * fraction);
      const reached = total >= amount;

      const card = el("div", "",
        "savings-milestone" + (reached ? " reached" : ""));

      card.append(
        el("span", reached ? "✓" : "🔒"),
        el("strong", money(amount)),
        el("small", reached ? " — Atteint" : "")
      );

      milestones.appendChild(card);
    });
  }

  function renderHistory() {
    const history = $("savingsHistory");
    history.replaceChildren();

    if (!state.transactions.length) {
      history.appendChild(el("p", "Aucun mouvement enregistré.", "muted"));
      return;
    }

    [...state.transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .forEach(t => {
        const row = el("div", "", "savings-entry");
        const info = el("div");

        info.append(
          el("strong", t.title),
          el("small", formatDate(t.date)),
          el("strong",
            (t.type === "deposit" ? "+ " : "− ") + money(t.amount),
            t.type === "deposit" ? "savings-positive" : "savings-negative")
        );

        const tools = el("div", "", "carte-actions");

        tools.append(
          button("Modifier", () => openTransaction(t)),
          button("Supprimer", () => {
            if (!confirm("Supprimer ce mouvement ?")) return;

            state.transactions = state.transactions.filter(x => x.id !== t.id);
            save();
            render();
          }, "small-button delete")
        );

        row.append(info, tools);
        history.appendChild(row);
      });
  }

  function renderPlans() {
    const container = $("savingsPlans");
    container.replaceChildren();

    if (!state.plans.length) {
      container.appendChild(el("p", "Aucun projet d'achat.", "muted"));
    }

    state.plans.forEach(p => {
      const card = el("article", "", "savings-plan");

      const percent = p.budget
        ? Math.min(100, Math.round(p.reserved / p.budget * 100))
        : 0;

      card.append(
        el("h3", p.title),
        el("p", "Budget : " + (p.budget ? money(p.budget) : "À définir")),
        el("p", "Mis de côté : " + money(p.reserved)),
        el("p", "Reste : " + Math.max(0, p.budget - p.reserved)
          .toLocaleString("fr-FR", {
            minimumFractionDigits: 0
          }) / 100)
      );

      // Affichage monétaire du reste à financer.
      card.lastChild.textContent =
        "Reste : " + money(Math.max(0, p.budget - p.reserved));

      const bar = el("div", "", "progression");
      const fill = el("div");
      fill.style.width = percent + "%";
      bar.appendChild(fill);

      card.append(bar, el("small", percent + " % financé"));

      if (p.deadline) {
        card.appendChild(el("p", "Échéance : " + formatDate(p.deadline), "muted"));
      }

      const tools = el("div", "", "carte-actions");

      tools.append(
        button("Modifier", () => openPlan(p)),
        button("Supprimer", () => {
          if (!confirm("Supprimer ce projet d'achat ?")) return;

          state.plans = state.plans.filter(item => item.id !== p.id);
          save();
          render();
        }, "small-button delete")
      );

      card.appendChild(tools);
      container.appendChild(card);
    });
  }

  function render() {
    renderSummary();
    renderHistory();
    renderPlans();
  }

  $("savingsEditTarget").onclick = () => {
    $("savingsTargetInput").value = state.target / 100;
    $("savingsTargetDialog").showModal();
  };

  $("savingsTargetForm").onsubmit = event => {
    event.preventDefault();

    state.target = cents($("savingsTargetInput").value);
    save();

    $("savingsTargetDialog").close();
    render();
  };

  function openTransaction(item = null, type = "deposit") {
    editingTransaction = item?.id || null;

    $("savingsTransactionForm").reset();

    $("savingsType").value = item?.type || type;
    $("savingsTransactionTitle").value = item?.title || "";
    $("savingsTransactionAmount").value = item ? item.amount / 100 : "";
    $("savingsTransactionDate").value = item?.date || today();

    $("savingsTransactionDialog").showModal();
  }

  $("savingsAddDeposit").onclick = () => openTransaction();
  $("savingsAddWithdrawal").onclick = () => openTransaction(null, "withdrawal");

  $("savingsTransactionForm").onsubmit = event => {
    event.preventDefault();

    const item = {
      id: editingTransaction || crypto.randomUUID(),
      type: $("savingsType").value,
      title: $("savingsTransactionTitle").value.trim(),
      amount: cents($("savingsTransactionAmount").value),
      date: $("savingsTransactionDate").value
    };

    if (!item.title || item.amount <= 0) return;

    if (editingTransaction) {
      state.transactions = state.transactions.map(t =>
        t.id === editingTransaction ? item : t
      );
    } else {
      state.transactions.push(item);
    }

    save();
    $("savingsTransactionDialog").close();
    render();
  };

  function openPlan(item = null) {
    editingPlan = item?.id || null;

    $("savingsPlanForm").reset();

    $("savingsPlanTitle").value = item?.title || "";
    $("savingsPlanBudget").value = item ? item.budget / 100 : 0;
    $("savingsPlanReserved").value = item ? item.reserved / 100 : 0;
    $("savingsPlanDeadline").value = item?.deadline || "";

    $("savingsPlanDialog").showModal();
  }

  $("savingsAddPlan").onclick = () => openPlan();

  $("savingsPlanForm").onsubmit = event => {
    event.preventDefault();

    const plan = {
      id: editingPlan || crypto.randomUUID(),
      title: $("savingsPlanTitle").value.trim(),
      budget: cents($("savingsPlanBudget").value),
      reserved: cents($("savingsPlanReserved").value),
      deadline: $("savingsPlanDeadline").value
    };

    if (!plan.title) return;

    if (plan.reserved > plan.budget) {
      alert("Le montant réservé ne peut pas dépasser le budget.");
      return;
    }

    if (editingPlan) {
      state.plans = state.plans.map(p =>
        p.id === editingPlan ? plan : p
      );
    } else {
      state.plans.push(plan);
    }

    save();
    $("savingsPlanDialog").close();
    render();
  };

  root.querySelectorAll("[data-close]").forEach(btn => {
    btn.onclick = () => $(btn.dataset.close).close();
  });

  save();
  render();
})();
