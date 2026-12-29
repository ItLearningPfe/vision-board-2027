
(() => {
  const YEAR = 2027;
  const KEY = "visionBoard2027Habits";
  const root = document.getElementById("habitApp");

  if (!root) return;

  const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  function habit(title, emoji, category, frequency, target = 1) {
    return {
      id: crypto.randomUUID(),
      title,
      emoji,
      category,
      frequency,
      target,
      days: [1, 2, 3, 4, 5],
      logs: {}
    };
  }

  const defaults = [
    habit("Marche de 30 min", "🚶", "Sport", "weekly", 3),
    habit("Cours de natation", "🏊", "Sport", "weekly"),
    habit("Apprendre le vélo", "🚲", "Sport", "weekly"),
    habit("Danse orientale", "💃", "Sport", "weekly"),
    habit("Routine peau", "🧴", "Beauté", "daily"),
    habit("Soin des cheveux", "🎀", "Beauté", "weekly"),
    habit("Soin des ongles", "💅", "Beauté", "weekly"),
    habit("Moment beauté", "🌸", "Beauté", "monthly"),
    habit("Respecter mon heure de coucher", "🌙", "Repos", "daily"),
    habit("Soirée sans écran", "📵", "Repos", "weekly"),
    habit("Journée sans obligation", "🧘", "Repos", "monthly"),
    habit("Appel vidéo à ma famille", "📞", "Relations", "weekly"),
    habit("Sortie", "☕", "Relations", "monthly", 2),
    habit("Sada9a", "🤍", "Personnel", "monthly"),
    habit("Apprendre l'IA — 1 heure", "💻", "Apprentissage", "weekly", 2)
  ];

  let habits;

  try {
    const saved = window.visionStorage.getItem(KEY);
    habits = saved ? JSON.parse(saved) : defaults;
    if (!Array.isArray(habits)) habits = defaults;
  } catch {
    habits = defaults;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(habits));
    } catch {
      alert("Impossible de sauvegarder les habitudes.");
    }
  }

  function date(y, m, d) {
    return new Date(y, m, d, 12);
  }

  function key(d) {
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  }

  function shift(d, amount) {
    return date(d.getFullYear(), d.getMonth(), d.getDate() + amount);
  }

  function monday(d) {
    return shift(d, -((d.getDay() + 6) % 7));
  }

  function monthStart(d) {
    return date(d.getFullYear(), d.getMonth(), 1);
  }

  function monthEnd(d) {
    return date(d.getFullYear(), d.getMonth() + 1, 0);
  }

  const today = new Date();
  let selected = today.getFullYear() === YEAR
    ? date(YEAR, today.getMonth(), today.getDate())
    : date(YEAR, today.getFullYear() > YEAR ? 11 : 0,
        today.getFullYear() > YEAR ? 31 : 1);

  let month = selected.getMonth();
  let editingId = null;

  root.innerHTML = `
    <div class="section-heading">
      <h2>🌷 Mes habitudes</h2>
      <button id="addHabit" class="primary-button">+ Ajouter</button>
    </div>

    <div class="habit-calendar">
      <div class="habit-month">
        <button id="previousMonth" aria-label="Mois précédent">❮</button>
        <strong id="monthLabel"></strong>
        <button id="nextMonth" aria-label="Mois suivant">❯</button>
      </div>
      <div id="habitCalendar" class="habit-grid"></div>
    </div>

    <h3 id="selectedDay"></h3>
    <p id="habitSummary" class="muted"></p>

    <div class="progression">
      <div id="habitBar"></div>
    </div>

    <div id="habitList"></div>

    <div class="habit-stats">
      <h3>Mes bilans</h3>
      <p id="statsPeriod" class="muted"></p>
      <table>
        <thead>
          <tr>
            <th>Habitude</th>
            <th>Semaine</th>
            <th>Mois</th>
          </tr>
        </thead>
        <tbody id="habitStats"></tbody>
      </table>
    </div>

    <dialog id="habitDialog">
      <form id="habitForm" class="dialog-form">
        <h2 id="habitDialogTitle">Nouvelle habitude</h2>

        <label for="habitTitle">Nom</label>
        <input id="habitTitle" required maxlength="100">

        <label for="habitEmoji">Emoji</label>
        <input id="habitEmoji" maxlength="12" value="🌸">

        <label for="habitCategory">Catégorie</label>
        <input id="habitCategory" required maxlength="60">

        <label for="habitFrequency">Fréquence</label>
        <select id="habitFrequency">
          <option value="daily">Tous les jours</option>
          <option value="weekly">Plusieurs fois par semaine</option>
          <option value="monthly">Plusieurs fois par mois</option>
          <option value="days">Certains jours de la semaine</option>
        </select>

        <div id="habitTargetField" hidden>
          <label for="habitTarget">Nombre de jours souhaités</label>
          <input id="habitTarget" type="number" min="1" value="1">
        </div>

        <div id="habitDaysField" hidden>
          <label>Choisir les jours</label>
          <div class="habit-days-options" id="habitDays"></div>
        </div>

        <div class="dialog-actions">
          <button type="button" id="cancelHabit"
                  class="secondary-button">Annuler</button>
          <button type="submit"
                  class="primary-button">Enregistrer</button>
        </div>
      </form>
    </dialog>
  `;

  const $ = id => document.getElementById(id);

  function element(tag, text, className = "") {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    return el;
  }

  function scheduled(h, d) {
    return h.frequency !== "days" || h.days.includes(d.getDay());
  }

  function frequencyLabel(h) {
    if (h.frequency === "daily") return "Tous les jours";
    if (h.frequency === "weekly") return h.target + " fois / semaine";
    if (h.frequency === "monthly") return h.target + " fois / mois";

    return dayNames.filter((_, i) =>
      h.days.includes((i + 1) % 7)
    ).join(", ");
  }

  function count(h, start, end) {
    let n = 0;

    for (let d = start; d <= end; d = shift(d, 1)) {
      if (d.getFullYear() === YEAR &&
          scheduled(h, d) &&
          h.logs[key(d)]) n++;
    }

    return n;
  }

  function expected(h, start, end) {
    let n = 0;

    for (let d = start; d <= end; d = shift(d, 1)) {
      if (d.getFullYear() === YEAR && scheduled(h, d)) n++;
    }

    return n;
  }

  function result(h, start, end, period) {
    const n = count(h, start, end);

    if (h.frequency === "daily" || h.frequency === "days") {
      return n + " / " + expected(h, start, end);
    }

    if (h.frequency === period) {
      return n + " / " + Math.min(h.target, expected(h, start, end));
    }

    return n + " jour(s)";
  }

  function streak(h, reference) {
    let n = 0;

    if (h.frequency === "daily" || h.frequency === "days") {
      let d = reference;

      // Le jour en cours non terminé ne casse pas encore la série.
      if (scheduled(h, d) && !h.logs[key(d)]) d = shift(d, -1);

      while (d.getFullYear() === YEAR) {
        if (scheduled(h, d)) {
          if (!h.logs[key(d)]) break;
          n++;
        }
        d = shift(d, -1);
      }

      return n + " jour(s) de pratique";
    }

    const weekly = h.frequency === "weekly";

    let start = weekly ? monday(reference) : monthStart(reference);

    const fullEnd = weekly
      ? shift(start, 6)
      : monthEnd(start);

    const target = Math.min(h.target, expected(h, start, fullEnd));

    if (count(h, start, reference) >= target) n++;

    start = weekly
      ? shift(start, -7)
      : date(start.getFullYear(), start.getMonth() - 1, 1);

    while (true) {
      const end = weekly ? shift(start, 6) : monthEnd(start);

      if (end < date(YEAR, 0, 1)) break;

      const required = Math.min(h.target, expected(h, start, end));

      if (!required || count(h, start, end) < required) break;

      n++;

      start = weekly
        ? shift(start, -7)
        : date(start.getFullYear(), start.getMonth() - 1, 1);
    }

    return n + (weekly ? " semaine(s)" : " mois");
  }

  function renderCalendar() {
    const grid = $("habitCalendar");
    grid.replaceChildren();

    $("monthLabel").textContent = date(YEAR, month, 1)
      .toLocaleDateString("fr-FR", {
        month: "long",
        year: "numeric"
      });

    $("previousMonth").disabled = month === 0;
    $("nextMonth").disabled = month === 11;

    dayNames.forEach(name => {
      grid.appendChild(element("small", name));
    });

    const offset = (date(YEAR, month, 1).getDay() + 6) % 7;
    const total = date(YEAR, month + 1, 0).getDate();

    for (let i = 0; i < offset; i++) {
      grid.appendChild(document.createElement("span"));
    }

    for (let day = 1; day <= total; day++) {
      const d = date(YEAR, month, day);

      const completed = habits.filter(h => h.logs[key(d)]).length;

      const button = element("button", String(day), "habit-day");
      button.type = "button";
      button.setAttribute("aria-label", d.toLocaleDateString("fr-FR"));
      button.setAttribute("aria-pressed", String(key(d) === key(selected)));

      if (completed) {
        button.classList.add("has-activity");
        button.appendChild(element("small", completed + " ✓"));
      }

      if (key(d) === key(selected)) {
        button.classList.add("selected");
      }

      button.onclick = () => {
        selected = d;
        render();
      };

      grid.appendChild(button);
    }
  }

  function renderList() {
    const list = $("habitList");
    list.replaceChildren();

    $("selectedDay").textContent = selected.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

    const available = habits.filter(h => scheduled(h, selected));
    const completed = available.filter(h => h.logs[key(selected)]).length;

    $("habitSummary").textContent =
      completed + " habitude(s) cochée(s) sur " + available.length;

    $("habitBar").style.width =
      (available.length ? completed / available.length * 100 : 0) + "%";

    if (!habits.length) {
      list.appendChild(element("p", "Ajoute ta première habitude."));
    }

    habits.forEach(h => {
      const row = element("div", "", "habit-item");

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(h.logs[key(selected)]);
      checkbox.disabled = !scheduled(h, selected);
      checkbox.setAttribute("aria-label", h.title);

      checkbox.onchange = () => {
        if (checkbox.checked) {
          h.logs[key(selected)] = true;
        } else {
          delete h.logs[key(selected)];
        }

        save();
        render();
      };

      const info = element("div", "", "habit-info");

      info.append(
        element("strong", h.emoji + " " + h.title),
        element("small", h.category + " · " + frequencyLabel(h)),
        element("small", "🔥 Série : " + streak(h, selected), "habit-streak")
      );

      if (!scheduled(h, selected)) {
        info.appendChild(element("small", "Non prévue ce jour"));
      }

      const tools = element("div", "", "habit-tools");

      const edit = element("button", "✏️");
      edit.setAttribute("aria-label", "Modifier " + h.title);
      edit.onclick = () => openEditor(h);

      const remove = element("button", "✕");
      remove.setAttribute("aria-label", "Supprimer " + h.title);

      remove.onclick = () => {
        if (!confirm("Supprimer cette habitude et son historique ?")) return;

        habits = habits.filter(item => item.id !== h.id);

        save();
        render();
      };

      tools.append(edit, remove);
      row.append(checkbox, info, tools);
      list.appendChild(row);
    });
  }

  function renderStats() {
    const body = $("habitStats");
    body.replaceChildren();

    const start = monday(selected);
    const end = shift(start, 6);

    $("statsPeriod").textContent =
      "Semaine du " + start.toLocaleDateString("fr-FR") +
      " au " + end.toLocaleDateString("fr-FR") +
      " · " + selected.toLocaleDateString("fr-FR", {month: "long"});

    habits.forEach(h => {
      const tr = document.createElement("tr");

      tr.append(
        element("td", h.emoji + " " + h.title),
        element("td", result(h, start, end, "weekly")),
        element("td", result(h, monthStart(selected), monthEnd(selected), "monthly"))
      );

      body.appendChild(tr);
    });
  }

  function render() {
    renderCalendar();
    renderList();
    renderStats();
  }

  dayNames.forEach((name, i) => {
    const label = document.createElement("label");
    const cb = document.createElement("input");

    cb.type = "checkbox";
    cb.value = (i + 1) % 7;

    label.append(cb, name);
    $("habitDays").appendChild(label);
  });

  function updateFrequency() {
    const frequency = $("habitFrequency").value;
    const quota = frequency === "weekly" || frequency === "monthly";

    $("habitTargetField").hidden = !quota;
    $("habitTarget").disabled = !quota;
    $("habitTarget").max = frequency === "weekly" ? 7 : 31;

    $("habitDaysField").hidden = frequency !== "days";

    if (quota && Number($("habitTarget").value) > Number($("habitTarget").max)) {
      $("habitTarget").value = $("habitTarget").max;
    }
  }

  function openEditor(h = null) {
    editingId = h ? h.id : null;

    $("habitForm").reset();

    $("habitDialogTitle").textContent =
      h ? "Modifier mon habitude" : "Nouvelle habitude";

    $("habitTitle").value = h?.title || "";
    $("habitEmoji").value = h?.emoji || "🌸";
    $("habitCategory").value = h?.category || "";
    $("habitFrequency").value = h?.frequency || "daily";
    $("habitTarget").value = h?.target || 1;

    document.querySelectorAll("#habitDays input").forEach(cb => {
      cb.checked = (h?.days || [1,2,3,4,5]).includes(Number(cb.value));
    });

    updateFrequency();
    $("habitDialog").showModal();
  }

  $("habitFrequency").onchange = updateFrequency;
  $("addHabit").onclick = () => openEditor();
  $("cancelHabit").onclick = () => $("habitDialog").close();

  $("habitForm").onsubmit = event => {
    event.preventDefault();

    const values = {
      title: $("habitTitle").value.trim(),
      emoji: $("habitEmoji").value.trim() || "🌸",
      category: $("habitCategory").value.trim(),
      frequency: $("habitFrequency").value,
      target: Number($("habitTarget").value) || 1,
      days: [...document.querySelectorAll("#habitDays input:checked")]
        .map(cb => Number(cb.value))
    };

    if (!values.title || !values.category) return;

    if (values.frequency === "days" && !values.days.length) {
      alert("Choisis au moins un jour.");
      return;
    }

    if (editingId) {
      const h = habits.find(item => item.id === editingId);
      if (h) Object.assign(h, values);
    } else {
      habits.push({
        id: crypto.randomUUID(),
        ...values,
        logs: {}
      });
    }

    save();
    $("habitDialog").close();
    render();
  };

  function moveMonth(amount) {
    month += amount;
    month = Math.max(0, Math.min(11, month));
    selected = date(YEAR, month, 1);
    render();
  }

  $("previousMonth").onclick = () => moveMonth(-1);
  $("nextMonth").onclick = () => moveMonth(1);

  render();
})();
