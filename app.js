
const STORAGE_KEY = "visionBoard2027Goals";

const images = {
  "Sport et mouvement": "https://images.unsplash.com/photo-1530549387789-4c1017266635?w=800",
  "Voyages et expériences": "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800",
  "Relations": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800",
  "Moi": "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800",
  "Argent et achats": "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800",
  "Apprentissage": "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800",
  "Maison": "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800"
};

const makeSteps = (names) => names.map((title, i) => ({
  id: crypto.randomUUID(),
  title,
  deadline: "",
  done: false
}));

function makeGoal(title, category, names, progressive = false) {
  return {
    id: crypto.randomUUID(),
    title,
    category,
    deadline: "",
    image: "",
    progressive,
    steps: makeSteps(names)
  };
}

const initialGoals = [
  makeGoal("Apprendre à nager", "Sport et mouvement", [
    "Trouver une piscine et des cours pour adultes débutants",
    "Être à l'aise dans l'eau",
    "Mettre la tête sous l'eau",
    "Apprendre à flotter",
    "Faire des battements",
    "Apprendre la brasse",
    "Nager 25 m sans aide"
  ], true),

  makeGoal("Apprendre à faire du vélo", "Sport et mouvement", [
    "Trouver un vélo et un casque",
    "Tenir en équilibre",
    "Apprendre à démarrer et freiner",
    "Pédaler en ligne droite",
    "Apprendre à tourner",
    "Faire une première balade sur une voie sécurisée"
  ], true),

  makeGoal("Apprendre la danse orientale", "Sport et mouvement", [
    "Trouver un cours débutant",
    "Apprendre la posture",
    "Apprendre les mouvements de hanches",
    "Apprendre les ondulations",
    "Apprendre les mouvements des bras",
    "Apprendre une chorégraphie complète"
  ], true),

  makeGoal("Marche", "Sport et mouvement", [
    "Faire une première marche de 30 minutes",
    "Faire une deuxième marche de 30 minutes",
    "Faire une troisième marche de 30 minutes"
  ]),

  makeGoal("Voyage en Égypte", "Voyages et expériences", [
    "Définir le budget",
    "Choisir les dates",
    "Vérifier passeport et visa",
    "Réserver les billets",
    "Réserver l'hébergement",
    "Préparer les activités",
    "Préparer la valise"
  ]),

  makeGoal("Voyage en Italie", "Voyages et expériences", [
    "Définir le budget",
    "Choisir les dates",
    "Vérifier les documents nécessaires",
    "Réserver les billets",
    "Réserver l'hébergement",
    "Préparer les activités",
    "Préparer la valise"
  ]),

  makeGoal("Vol en montgolfière", "Voyages et expériences", [
    "Choisir le lieu",
    "Définir le budget",
    "Réserver le vol",
    "Vivre cette expérience"
  ]),

  makeGoal("Famille", "Relations", [
    "Faire un appel vidéo chaque semaine"
  ]),

  makeGoal("Sociabiliser", "Relations", [
    "Faire deux sorties par mois",
    "Rejoindre une activité",
    "Proposer un café"
  ]),

  makeGoal("High maintenance girl", "Moi", [
    "Mettre en place une routine peau",
    "Mettre en place une routine cheveux",
    "Prendre soin de mes ongles",
    "Améliorer ma garde-robe",
    "M'offrir un moment beauté par mois"
  ]),

  makeGoal("Repos", "Moi", [
    "Fixer une heure de coucher",
    "Prévoir une soirée sans écran chaque semaine",
    "M'offrir une journée sans obligation chaque mois"
  ]),

  makeGoal("Sada9a", "Moi", [
    "Faire un don ou une bonne action chaque mois"
  ]),

  makeGoal("Économiser 10 000 €", "Argent et achats", [
    "Atteindre 2 500 €",
    "Atteindre 5 000 €",
    "Atteindre 7 500 €",
    "Atteindre 10 000 €"
  ]),

  makeGoal("Acheter un Thermomix", "Argent et achats", [
    "Comparer les prix",
    "Fixer le budget",
    "Épargner",
    "Acheter"
  ]),

  makeGoal("Acheter une bague d'alliance", "Argent et achats", [
    "Comparer les modèles et les prix",
    "Fixer le budget",
    "Épargner",
    "Acheter"
  ]),

  makeGoal("Acheter un bracelet en or", "Argent et achats", [
    "Comparer les modèles et les prix",
    "Fixer le budget",
    "Épargner",
    "Acheter"
  ]),

  makeGoal("Apprendre l'intelligence artificielle", "Apprentissage", [
    "Consacrer 2 heures par semaine à l'IA",
    "Suivre un cours",
    "Réaliser un premier petit projet",
    "Réaliser un deuxième petit projet",
    "Réaliser un troisième petit projet"
  ]),

  makeGoal("Aménager ma chambre", "Maison", [
    "Créer un moodboard",
    "Choisir une palette de couleurs",
    "Définir le budget",
    "Créer une liste d'achats",
    "Réaliser les travaux",
    "Prendre des photos avant/après"
  ])
];

function loadGoals() {
  try {
    const saved = window.visionStorage.getItem(STORAGE_KEY);
    if (!saved) return initialGoals;

    const data = JSON.parse(saved);
    if (!Array.isArray(data)) return initialGoals;

    return data.filter(g =>
      g && typeof g.id === "string" &&
      typeof g.title === "string" &&
      Array.isArray(g.steps)
    );
  } catch {
    return initialGoals;
  }
}

let goals = loadGoals();
let editingGoalId = null;
let editingStepId = null;

const goalList = document.getElementById("goalList");
const goalDialog = document.getElementById("goalDialog");
const stepDialog = document.getElementById("stepDialog");

function saveGoals() {
  window.visionStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function formatDate(date) {
  if (!date) return "";
  return new Date(date + "T12:00:00").toLocaleDateString("fr-FR");
}

function getProgress(goal) {
  const total = goal.steps.length;
  const completed = goal.steps.filter(s => s.done).length;

  return {
    total,
    completed,
    percent: total ? Math.round(completed / total * 100) : 0
  };
}

function updateGlobalProgress() {
  const allSteps = goals.flatMap(g => g.steps);
  const completed = allSteps.filter(s => s.done).length;
  const total = allSteps.length;
  const percent = total ? Math.round(completed / total * 100) : 0;

  document.getElementById("globalPercent").textContent =
    percent + " %";

  document.getElementById("globalCount").textContent =
    `${completed} / ${total} étapes terminées`;

  document.getElementById("globalBar").style.width =
    percent + "%";
}

function renderGoals() {
  goalList.replaceChildren();

  const filter = document.getElementById("categoryFilter").value;

  const visibleGoals = goals.filter(g =>
    filter === "Toutes" || g.category === filter
  );

  document.getElementById("emptyMessage").hidden =
    visibleGoals.length !== 0;

  visibleGoals.forEach(goal => {
    const progress = getProgress(goal);
    const card = createElement("article", "carte");

    const image = createElement("img", "carte-image");
    image.src = goal.image || images[goal.category] || images.Maison;
    image.alt = goal.title;
    image.loading = "lazy";
    image.onerror = () => {
      image.style.display = "none";
    };
    card.appendChild(image);

    const content = createElement("div", "carte-contenu");

    content.appendChild(createElement("h3", "", goal.title));
    content.appendChild(createElement("p", "carte-meta", goal.category));

    if (goal.deadline) {
      content.appendChild(createElement(
        "p", "carte-meta",
        "Échéance : " + formatDate(goal.deadline)
      ));
    }

    const summary = createElement(
      "p", "carte-meta",
      `${progress.completed} / ${progress.total} étapes · ${progress.percent} %`
    );
    content.appendChild(summary);

    const bar = createElement("div", "progression");
    const fill = createElement("div");
    fill.style.width = progress.percent + "%";
    bar.appendChild(fill);
    content.appendChild(bar);

    const actions = createElement("div", "carte-actions");

    const edit = createElement("button", "small-button", "✏️ Modifier");
    edit.type = "button";
    edit.addEventListener("click", () => openGoalEditor(goal.id));

    const remove = createElement("button", "small-button delete", "🗑️ Supprimer");
    remove.type = "button";
    remove.addEventListener("click", () => deleteGoal(goal.id));

    actions.append(edit, remove);
    content.appendChild(actions);

    content.appendChild(createElement("p", "steps-title", "Mes sous-étapes"));

    const list = createElement("ul", "step-list");

    goal.steps.forEach((step, index) => {
      const item = createElement("li", "step-item");

      const previousStepsDone = goal.steps
        .slice(0, index)
        .every(s => s.done);

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(step.done);
      checkbox.disabled =
        Boolean(goal.progressive) && !previousStepsDone && !step.done;
      checkbox.setAttribute("aria-label", "Terminer " + step.title);

      checkbox.addEventListener("change", () => {
        if (goal.progressive && !checkbox.checked) {
          goal.steps.slice(index).forEach(s => s.done = false);
        } else {
          step.done = checkbox.checked;
        }

        saveGoals();
        render();
      });

      item.appendChild(checkbox);

      const textArea = createElement("div", "step-text");
      if (step.done) textArea.classList.add("completed");
      if (checkbox.disabled) textArea.classList.add("locked");

      textArea.appendChild(createElement("span", "", step.title));

      if (step.deadline) {
        textArea.appendChild(createElement(
          "span", "step-deadline",
          "Échéance : " + formatDate(step.deadline)
        ));
      }

      item.appendChild(textArea);

      const tools = createElement("div", "step-tools");

      const editStep = createElement("button", "", "✏️");
      editStep.type = "button";
      editStep.title = "Modifier la sous-étape";
      editStep.addEventListener("click", () =>
        openStepEditor(goal.id, step.id)
      );

      const deleteStep = createElement("button", "", "✕");
      deleteStep.type = "button";
      deleteStep.title = "Supprimer la sous-étape";
      deleteStep.addEventListener("click", () =>
        deleteStepItem(goal.id, step.id)
      );

      tools.append(editStep, deleteStep);
      item.appendChild(tools);
      list.appendChild(item);
    });

    content.appendChild(list);

    const addForm = createElement("form", "add-step-form");
    const stepInput = document.createElement("input");
    stepInput.type = "text";
    stepInput.placeholder = "Nouvelle sous-étape...";
    stepInput.maxLength = 150;
    stepInput.required = true;
    stepInput.setAttribute("aria-label", "Nouvelle sous-étape");

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.setAttribute("aria-label", "Échéance de la sous-étape");

    const addButton = createElement("button", "", "+");
    addButton.type = "submit";
    addButton.title = "Ajouter une sous-étape";

    addForm.append(stepInput, dateInput, addButton);

    addForm.addEventListener("submit", event => {
      event.preventDefault();

      const title = stepInput.value.trim();
      if (!title) return;

      goal.steps.push({
        id: crypto.randomUUID(),
        title,
        deadline: dateInput.value,
        done: false
      });

      saveGoals();
      render();
    });

    content.appendChild(addForm);
    card.appendChild(content);
    goalList.appendChild(card);
  });

  updateGlobalProgress();
}

function render() {
  renderGoals();
}

// Ajouter un objectif
document.getElementById("addGoalBtn").addEventListener("click", () => {
  editingGoalId = null;
  document.getElementById("goalForm").reset();
  document.getElementById("goalDialogTitle").textContent =
    "Nouvel objectif";
  goalDialog.showModal();
});

// Modifier un objectif
function openGoalEditor(id) {
  const goal = goals.find(g => g.id === id);
  if (!goal) return;

  editingGoalId = id;

  document.getElementById("goalDialogTitle").textContent =
    "Modifier mon objectif";

  document.getElementById("goalTitle").value = goal.title;
  document.getElementById("goalCategory").value = goal.category;
  document.getElementById("goalDeadline").value = goal.deadline || "";
  document.getElementById("goalImage").value = goal.image || "";
  document.getElementById("goalProgressive").checked =
    Boolean(goal.progressive);

  goalDialog.showModal();
}

document.getElementById("goalForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = document.getElementById("goalTitle").value.trim();
  const category = document.getElementById("goalCategory").value;
  const deadline = document.getElementById("goalDeadline").value;
  const image = document.getElementById("goalImage").value.trim();
  const progressive =
    document.getElementById("goalProgressive").checked;

  if (!title) return;

  if (image && !/^https?:\/\//i.test(image)) {
    alert("L'image doit avoir une adresse commençant par https:// ou http://");
    return;
  }

  if (editingGoalId) {
    const goal = goals.find(g => g.id === editingGoalId);
    if (!goal) return;

    goal.title = title;
    goal.category = category;
    goal.deadline = deadline;
    goal.image = image;
    goal.progressive = progressive;
  } else {
    goals.unshift({
      id: crypto.randomUUID(),
      title,
      category,
      deadline,
      image,
      progressive,
      steps: []
    });
  }

  saveGoals();
  goalDialog.close();
  render();
});

document.getElementById("cancelGoal").addEventListener("click", () => {
  goalDialog.close();
});

// Supprimer un objectif
function deleteGoal(id) {
  const goal = goals.find(g => g.id === id);
  if (!goal) return;

  if (!confirm(`Supprimer "${goal.title}" et toutes ses sous-étapes ?`)) {
    return;
  }

  goals = goals.filter(g => g.id !== id);
  saveGoals();
  render();
}

// Modifier une sous-étape
function openStepEditor(goalId, stepId) {
  editingGoalId = goalId;
  editingStepId = stepId;

  const goal = goals.find(g => g.id === goalId);
  const step = goal?.steps.find(s => s.id === stepId);
  if (!step) return;

  document.getElementById("stepTitle").value = step.title;
  document.getElementById("stepDeadline").value = step.deadline || "";

  stepDialog.showModal();
}

document.getElementById("stepForm").addEventListener("submit", event => {
  event.preventDefault();

  const goal = goals.find(g => g.id === editingGoalId);
  const step = goal?.steps.find(s => s.id === editingStepId);
  if (!step) return;

  step.title = document.getElementById("stepTitle").value.trim();
  step.deadline = document.getElementById("stepDeadline").value;

  saveGoals();
  stepDialog.close();
  render();
});

document.getElementById("cancelStep").addEventListener("click", () => {
  stepDialog.close();
});

// Supprimer une sous-étape
function deleteStepItem(goalId, stepId) {
  const goal = goals.find(g => g.id === goalId);
  if (!goal) return;

  if (!confirm("Supprimer cette sous-étape ?")) return;

  goal.steps = goal.steps.filter(s => s.id !== stepId);
  saveGoals();
  render();
}

// Filtre des catégories
document.getElementById("categoryFilter")
  .addEventListener("change", render);

// Première affichage
render();
