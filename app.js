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

const makeSteps = (names) => names.map((title) => ({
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
const expandedGoals = new Set();

const goalList = document.getElementById("goalList");
const goalDialog = document.getElementById("goalDialog");
const stepDialog = document.getElementById("stepDialog");

function saveGoals() {
  window.visionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(goals)
  );
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function formatDate(date) {
  if (!date) return "";

  return new Date(
    date + "T12:00:00"
  ).toLocaleDateString("fr-FR");
}

function getProgress(goal) {
  const total = goal.steps.length;
  const completed = goal.steps.filter(s => s.done).length;

  return {
    total,
    completed,
    percent: total
      ? Math.round(completed / total * 100)
      : 0
  };
}

function updateGlobalProgress() {
  const allSteps = goals.flatMap(g => g.steps);
  const completed = allSteps.filter(s => s.done).length;
  const total = allSteps.length;

  const percent = total
    ? Math.round(completed / total * 100)
    : 0;

  document.getElementById("globalPercent").textContent =
    percent + " %";

  document.getElementById("globalCount").textContent =
    `${completed} / ${total} étapes terminées`;

  document.getElementById("globalBar").style.width =
    percent + "%";
}

// =====================================
// GESTION DES PHOTOS
// =====================================

const photoInput =
  document.getElementById("goalImage");

const photoPreview =
  document.getElementById("goalImagePreview");

const photoHint =
  document.getElementById("goalImageName");

const photoForm =
  document.getElementById("goalForm");

let photoBusy = false;
let previewURL = null;
let previewVersion = 0;
let photoRenderVersion = 0;

const cardPhotoURLs = new Set();

// =====================================
// CADRAGE INTERACTIF DES PHOTOS
// =====================================

const photoEditor =
  document.getElementById("photoEditor");

const photoCropFrame =
  document.getElementById("photoCropFrame");

const photoZoom =
  document.getElementById("photoZoom");

const photoZoomValue =
  document.getElementById("photoZoomValue");

let photoCrop = {
  x: 50,
  y: 50,
  zoom: 1
};

let photoDrag = null;

function clampCrop(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeCrop(crop) {
  return {
    x: clampCrop(Number(crop?.x ?? 50) || 0, 0, 100),
    y: clampCrop(Number(crop?.y ?? 50) || 0, 0, 100),
    zoom: clampCrop(Number(crop?.zoom) || 1, 1, 3)
  };
}

function applyPhotoCrop(image, crop) {
  const position = normalizeCrop(crop);

  image.style.objectFit = "cover";

  image.style.objectPosition =
    `${position.x}% ${position.y}%`;

  image.style.transformOrigin =
    `${position.x}% ${position.y}%`;

  image.style.transform =
    `scale(${position.zoom})`;
}

function updatePhotoCrop() {
  photoCrop = normalizeCrop(photoCrop);

  applyPhotoCrop(photoPreview, photoCrop);

  photoZoom.value = photoCrop.zoom;

  photoZoomValue.textContent =
    Math.round(photoCrop.zoom * 100) + " %";
}

function resetPhotoCrop(crop = null) {
  photoCrop = normalizeCrop(crop);
  photoDrag = null;
  updatePhotoCrop();
}

// Curseur de zoom

photoZoom.addEventListener("input", () => {
  photoCrop.zoom = Number(photoZoom.value);
  updatePhotoCrop();
});

// Bouton dézoomer

document.getElementById("photoZoomOut")
  .addEventListener("click", () => {
    photoCrop.zoom -= 0.1;
    updatePhotoCrop();
  });

// Bouton zoomer

document.getElementById("photoZoomIn")
  .addEventListener("click", () => {
    photoCrop.zoom += 0.1;
    updatePhotoCrop();
  });

// Réinitialisation du cadrage

document.getElementById("photoResetCrop")
  .addEventListener("click", () => {
    resetPhotoCrop();
  });

// Déplacement de la photo

photoCropFrame.addEventListener(
  "pointerdown",
  event => {

    if (
      photoBusy ||
      photoPreview.hidden ||
      !photoPreview.naturalWidth ||
      photoDrag ||
      event.button !== 0
    ) return;

    event.preventDefault();

    photoDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      cropX: photoCrop.x,
      cropY: photoCrop.y
    };

    photoCropFrame.setPointerCapture(
      event.pointerId
    );
  }
);

photoCropFrame.addEventListener(
  "pointermove",
  event => {

    if (
      !photoDrag ||
      photoDrag.pointerId !== event.pointerId
    ) return;

    const width = photoPreview.clientWidth;
    const height = photoPreview.clientHeight;

    const ratio = Math.max(
      width / photoPreview.naturalWidth,
      height / photoPreview.naturalHeight
    );

    const imageWidth =
      photoPreview.naturalWidth *
      ratio * photoCrop.zoom;

    const imageHeight =
      photoPreview.naturalHeight *
      ratio * photoCrop.zoom;

    const overflowX = imageWidth - width;
    const overflowY = imageHeight - height;

    const dx = event.clientX - photoDrag.startX;
    const dy = event.clientY - photoDrag.startY;

    if (overflowX > 0) {
      photoCrop.x =
        photoDrag.cropX - dx / overflowX * 100;
    }

    if (overflowY > 0) {
      photoCrop.y =
        photoDrag.cropY - dy / overflowY * 100;
    }

    updatePhotoCrop();
  }
);

function stopPhotoDrag(event) {
  if (
    photoDrag &&
    photoDrag.pointerId === event.pointerId
  ) {
    photoDrag = null;
  }
}

photoCropFrame.addEventListener(
  "pointerup", stopPhotoDrag
);

photoCropFrame.addEventListener(
  "pointercancel", stopPhotoDrag
);

photoCropFrame.addEventListener(
  "lostpointercapture", stopPhotoDrag
);

function clearPreview() {
  previewVersion++;

  if (previewURL) {
    URL.revokeObjectURL(previewURL);
  }

  previewURL = null;

   photoPreview.removeAttribute("src");
  photoPreview.hidden = true;
  photoEditor.hidden = true;
  resetPhotoCrop();
}

function resetPhotoPicker(goal = null) {
  photoInput.value = "";
  clearPreview();

  resetPhotoCrop(goal?.imageCrop);

  photoHint.textContent =
    "Depuis mon téléphone ou mon ordinateur";

  const version = previewVersion;

  if (goal?.imagePath) {
    window.visionCloud
      .getProjectImage(goal.imagePath)
      .then(blob => {
        if (version !== previewVersion) return;

        previewURL = URL.createObjectURL(blob);
        photoPreview.src = previewURL;
        photoPreview.hidden = false;
photoEditor.hidden = false;
updatePhotoCrop();
photoEditor.hidden = false;
updatePhotoCrop();
      })
      .catch(() => {
        if (version === previewVersion) {
          photoHint.textContent =
            "Photo actuelle indisponible. Tu peux en choisir une nouvelle.";
        }
      });

  } else if (goal) {
    photoPreview.src =
      goal.image ||
      images[goal.category] ||
      images.Maison;

    photoPreview.hidden = false;
photoEditor.hidden = false;
updatePhotoCrop();
  }
}

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];

  if (!file) return;

  clearPreview();

  previewURL = URL.createObjectURL(file);
  photoPreview.src = previewURL;
  photoPreview.hidden = false;

  photoHint.textContent = file.name;
});

goalDialog.addEventListener("close", clearPreview);

goalDialog.addEventListener("cancel", event => {
  if (photoBusy) event.preventDefault();
});

async function compressProjectPhoto(file) {
  if (
    !file.type.startsWith("image/") ||
    file.type === "image/svg+xml"
  ) {
    throw new Error(
      "Choisis une photo JPG, PNG ou WebP."
    );
  }

  if (file.size > 30 * 1024 * 1024) {
    throw new Error(
      "Photo trop volumineuse (30 Mo maximum avant compression)."
    );
  }

  const url = URL.createObjectURL(file);

  try {
    const img = new Image();

    img.src = url;

    await img.decode();

    const ratio = Math.min(
      1,
      1200 / Math.max(
        img.naturalWidth,
        img.naturalHeight
      )
    );

    const canvas =
      document.createElement("canvas");

    canvas.width = Math.max(
      1,
      Math.round(img.naturalWidth * ratio)
    );

    canvas.height = Math.max(
      1,
      Math.round(img.naturalHeight * ratio)
    );

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.drawImage(
      img,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const blob = await new Promise(resolve =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );

    if (!blob) {
      throw new Error(
        "Impossible de compresser la photo."
      );
    }

    return blob;

  } finally {
    URL.revokeObjectURL(url);
  }
}

function renderGoals() {
  const version = ++photoRenderVersion;

  goalList.replaceChildren();

  for (const url of cardPhotoURLs) {
    URL.revokeObjectURL(url);
  }

  cardPhotoURLs.clear();

  const filter =
    document.getElementById("categoryFilter").value;

  const visibleGoals = goals.filter(g =>
    filter === "Toutes" || g.category === filter
  );

  document.getElementById("emptyMessage").hidden =
    visibleGoals.length !== 0;

  visibleGoals.forEach(goal => {
    const progress = getProgress(goal);

    const card =
      createElement("article", "carte");

    const image =
      createElement("img", "carte-image");

    image.src =
      goal.image ||
      images[goal.category] ||
      images.Maison;

    image.alt = goal.title;
    image.loading = "lazy";

    image.onerror = () => {
      image.style.display = "none";
    };

    const imageFrame =
  createElement("div", "carte-image-frame");

applyPhotoCrop(image, goal.imageCrop);

imageFrame.appendChild(image);

card.appendChild(imageFrame);

    // Charger la photo privée depuis Supabase
    if (goal.imagePath) {
      window.visionCloud
        .getProjectImage(goal.imagePath)
        .then(blob => {
          if (version !== photoRenderVersion) return;

          const url = URL.createObjectURL(blob);

          cardPhotoURLs.add(url);

          image.style.display = "";
          image.src = url;
        })
        .catch(error => {
          console.warn(
            "Photo privée indisponible",
            error
          );
        });
    }

    const content =
      createElement("div", "carte-contenu");

    content.appendChild(
      createElement("h3", "", goal.title)
    );

    content.appendChild(
      createElement(
        "p",
        "carte-meta",
        goal.category
      )
    );

    if (goal.deadline) {
      content.appendChild(
        createElement(
          "p",
          "carte-meta",
          "Échéance : " +
            formatDate(goal.deadline)
        )
      );
    }

    const summary = createElement(
      "p",
      "carte-meta",
      `${progress.completed} / ${progress.total} étapes · ${progress.percent} %`
    );

    content.appendChild(summary);

    const bar =
      createElement("div", "progression");

    const fill =
      createElement("div");

    fill.style.width = progress.percent + "%";

    bar.appendChild(fill);
    content.appendChild(bar);

    const actions =
      createElement("div", "carte-actions");

    const edit = createElement(
      "button",
      "small-button",
      "✏️ Modifier"
    );

    edit.type = "button";

    edit.addEventListener("click", () =>
      openGoalEditor(goal.id)
    );

    const remove = createElement(
      "button",
      "small-button delete",
      "🗑️ Supprimer"
    );

    remove.type = "button";

    remove.addEventListener("click", () =>
      deleteGoal(goal.id)
    );

    actions.append(edit, remove);
    
content.appendChild(actions);

// Bouton pour afficher ou masquer les sous-étapes
const isExpanded = expandedGoals.has(goal.id);

const toggleSteps = createElement(
  "button",
  "toggle-steps-button",
  (isExpanded ? "Masquer" : "Afficher") +
    " les sous-étapes (" +
    goal.steps.length +
    ")" +
    (isExpanded ? " ▴" : " ▾")
);

toggleSteps.type = "button";

toggleSteps.setAttribute(
  "aria-expanded",
  String(isExpanded)
);

toggleSteps.setAttribute(
  "aria-controls",
  "steps-" + goal.id
);

content.appendChild(toggleSteps);

// Conteneur des sous-étapes
const stepsContainer = createElement(
  "div",
  "collapsible-steps"
);

stepsContainer.id = "steps-" + goal.id;
stepsContainer.hidden = !isExpanded;

toggleSteps.addEventListener("click", () => {
  const opening = stepsContainer.hidden;

  stepsContainer.hidden = !opening;

  if (opening) {
    expandedGoals.add(goal.id);
  } else {
    expandedGoals.delete(goal.id);
  }

  toggleSteps.textContent =
    (opening ? "Masquer" : "Afficher") +
    " les sous-étapes (" +
    goal.steps.length +
    ")" +
    (opening ? " ▴" : " ▾");

  toggleSteps.setAttribute(
    "aria-expanded",
    String(opening)
  );
});

content.appendChild(stepsContainer);


    const list =
      createElement("ul", "step-list");

    goal.steps.forEach((step, index) => {
      const item =
        createElement("li", "step-item");

      const previousStepsDone = goal.steps
        .slice(0, index)
        .every(s => s.done);

      const checkbox =
        document.createElement("input");

      checkbox.type = "checkbox";
      checkbox.checked = Boolean(step.done);

      checkbox.disabled =
        Boolean(goal.progressive) &&
        !previousStepsDone &&
        !step.done;

      checkbox.setAttribute(
        "aria-label",
        "Terminer " + step.title
      );

      checkbox.addEventListener("change", () => {
        if (
          goal.progressive &&
          !checkbox.checked
        ) {
          goal.steps
            .slice(index)
            .forEach(s => s.done = false);

        } else {
          step.done = checkbox.checked;
        }

        saveGoals();
        render();
      });

      item.appendChild(checkbox);

      const textArea =
        createElement("div", "step-text");

      if (step.done) {
        textArea.classList.add("completed");
      }

      if (checkbox.disabled) {
        textArea.classList.add("locked");
      }

      textArea.appendChild(
        createElement("span", "", step.title)
      );

      if (step.deadline) {
        textArea.appendChild(
          createElement(
            "span",
            "step-deadline",
            "Échéance : " +
              formatDate(step.deadline)
          )
        );
      }

      item.appendChild(textArea);

      const tools =
        createElement("div", "step-tools");

      const editStep =
        createElement("button", "", "✏️");

      editStep.type = "button";
      editStep.title = "Modifier la sous-étape";

      editStep.addEventListener("click", () =>
        openStepEditor(goal.id, step.id)
      );

      const deleteStep =
        createElement("button", "", "✕");

      deleteStep.type = "button";
      deleteStep.title = "Supprimer la sous-étape";

      deleteStep.addEventListener("click", () =>
        deleteStepItem(goal.id, step.id)
      );

      tools.append(editStep, deleteStep);
      item.appendChild(tools);
      list.appendChild(item);
    });

    stepsContainer.appendChild(list);

    const addForm =
      createElement("form", "add-step-form");

    const stepInput =
      document.createElement("input");

    stepInput.type = "text";
    stepInput.placeholder =
      "Nouvelle sous-étape...";

    stepInput.maxLength = 150;
    stepInput.required = true;

    stepInput.setAttribute(
      "aria-label",
      "Nouvelle sous-étape"
    );

    const dateInput =
      document.createElement("input");

    dateInput.type = "date";

    dateInput.setAttribute(
      "aria-label",
      "Échéance de la sous-étape"
    );

    const addButton =
      createElement("button", "", "+");

    addButton.type = "submit";
    addButton.title = "Ajouter une sous-étape";

    addForm.append(
      stepInput,
      dateInput,
      addButton
    );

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

    stepsContainer.appendChild(addForm);
    card.appendChild(content);
    goalList.appendChild(card);
  });

  updateGlobalProgress();
}

function render() {
  renderGoals();
}

// =====================================
// AJOUTER UN OBJECTIF
// =====================================

document.getElementById("addGoalBtn")
  .addEventListener("click", () => {

    editingGoalId = null;

    document.getElementById("goalForm").reset();

    resetPhotoPicker();

    document.getElementById(
      "goalDialogTitle"
    ).textContent = "Nouvel objectif";

    goalDialog.showModal();
  });

// =====================================
// MODIFIER UN OBJECTIF
// =====================================

function openGoalEditor(id) {
  const goal = goals.find(g => g.id === id);

  if (!goal) return;

  editingGoalId = id;

  document.getElementById(
    "goalDialogTitle"
  ).textContent = "Modifier mon objectif";

  document.getElementById("goalTitle").value =
    goal.title;

  document.getElementById("goalCategory").value =
    goal.category;

  document.getElementById("goalDeadline").value =
    goal.deadline || "";

  resetPhotoPicker(goal);

  document.getElementById(
    "goalProgressive"
  ).checked = Boolean(goal.progressive);

  goalDialog.showModal();
}

// =====================================
// ENREGISTRER L'OBJECTIF ET SA PHOTO
// =====================================

photoForm.addEventListener(
  "submit",
  async event => {

    event.preventDefault();

    if (photoBusy) return;

    const title =
      document.getElementById(
        "goalTitle"
      ).value.trim();

    const category =
      document.getElementById(
        "goalCategory"
      ).value;

    const deadline =
      document.getElementById(
        "goalDeadline"
      ).value;

    const progressive =
      document.getElementById(
        "goalProgressive"
      ).checked;

    const file = photoInput.files[0];

    const goal = editingGoalId
      ? goals.find(g => g.id === editingGoalId)
      : null;

    if (!title || (editingGoalId && !goal)) {
      return;
    }

    photoBusy = true;

    const controls = [
      ...photoForm.querySelectorAll(
        "input, button, select, textarea"
      )
    ];

    const states =
      controls.map(control => control.disabled);

    controls.forEach(
      control => control.disabled = true
    );

    try {
      let image = goal?.image || "";
      let imagePath = goal?.imagePath || "";
      const oldImagePath = imagePath;

      if (file) {
        photoHint.textContent =
          "Enregistrement de la photo…";

        const compressed =
          await compressProjectPhoto(file);

        imagePath =
          await window.visionCloud
            .uploadProjectImage(compressed);

        image = "";
      }

         const fields = {
        title,
        category,
        deadline,
        progressive,
        image,
        imagePath,
        imageCrop: normalizeCrop(photoCrop)
      };

      if (goal) {
        Object.assign(goal, fields);

      } else {
        goals.unshift({
          id: crypto.randomUUID(),
          ...fields,
          steps: []
        });
      }

     
saveGoals();

goalDialog.close();

render();

await window.visionStorage.flush();

if (
  oldImagePath &&
  oldImagePath !== imagePath &&
  !goals.some(g => g.imagePath === oldImagePath)
) {
  await window.visionCloud
    .deleteProjectImage(oldImagePath);
}


    } catch (error) {
      photoHint.textContent =
        "Enregistrement non terminé. Réessaie.";

      alert(
        error.message ||
        "Impossible d'enregistrer la photo."
      );

    } finally {
      controls.forEach((control, index) => {
        control.disabled = states[index];
      });

      photoBusy = false;
    }
  }
);

document.getElementById("cancelGoal")
  .addEventListener("click", () => {

    if (!photoBusy) {
      goalDialog.close();
    }
  });

// =====================================
// SUPPRIMER UN OBJECTIF
// =====================================


async function deleteGoal(id) {
  const goal = goals.find(g => g.id === id);

  if (!goal || photoBusy) return;

  if (!confirm(
    `Supprimer définitivement "${goal.title}", sa photo et toutes ses sous-étapes ?`
  )) {
    return;
  }

  photoBusy = true;

  try {
    const oldImagePath = goal.imagePath;

    goals = goals.filter(g => g.id !== id);

    expandedGoals.delete(id);

    saveGoals();
    render();

    await window.visionStorage.flush();

    if (
      oldImagePath &&
      !goals.some(g => g.imagePath === oldImagePath)
    ) {
      await window.visionCloud
        .deleteProjectImage(oldImagePath);
    }

  } catch (error) {
    alert(
      "Suppression non entièrement terminée : " +
      error.message
    );

  } finally {
    photoBusy = false;
  }
}


// =====================================
// MODIFIER UNE SOUS-ÉTAPE
// =====================================

function openStepEditor(goalId, stepId) {
  editingGoalId = goalId;
  editingStepId = stepId;

  const goal =
    goals.find(g => g.id === goalId);

  const step =
    goal?.steps.find(s => s.id === stepId);

  if (!step) return;

  document.getElementById("stepTitle").value =
    step.title;

  document.getElementById("stepDeadline").value =
    step.deadline || "";

  stepDialog.showModal();
}

document.getElementById("stepForm")
  .addEventListener("submit", event => {

    event.preventDefault();

    const goal =
      goals.find(g => g.id === editingGoalId);

    const step =
      goal?.steps.find(s => s.id === editingStepId);

    if (!step) return;

    step.title =
      document.getElementById(
        "stepTitle"
      ).value.trim();

    step.deadline =
      document.getElementById(
        "stepDeadline"
      ).value;

    saveGoals();

    stepDialog.close();

    render();
  });

document.getElementById("cancelStep")
  .addEventListener("click", () => {
    stepDialog.close();
  });

// =====================================
// SUPPRIMER UNE SOUS-ÉTAPE
// =====================================

function deleteStepItem(goalId, stepId) {
  const goal = goals.find(g => g.id === goalId);

  if (!goal) return;

  if (!confirm("Supprimer cette sous-étape ?")) {
    return;
  }

  goal.steps =
    goal.steps.filter(s => s.id !== stepId);

  saveGoals();
  render();
}

// =====================================
// FILTRE DES CATÉGORIES
// =====================================

document.getElementById("categoryFilter")
  .addEventListener("change", render);

// PREMIER AFFICHAGE

render();
