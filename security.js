
(() => {
  const VAULT = "visionBoard2027Encrypted";

  const KEYS = [
    "visionBoard2027Goals",
    "visionBoard2027Habits",
    "visionBoard2027Savings"
  ];

  const ITERATIONS = 600000;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const content = document.getElementById("visionContent");
  if (!content) return;

  let encryptionKey = null;
  let salt = null;
  let data = {};
  let knownRaw = null;
  let queue = Promise.resolve();
  let revision = 0;
  let savedRevision = 0;

  const login = document.createElement("section");
  login.id = "vaultLogin";
  login.className = "vault-login";

  login.innerHTML = `
    <div class="panel">
      <div class="vault-icon">🔐</div>

      <h1>Vision Board 2027</h1>
      <p class="muted">Mon espace personnel</p>

      <form id="vaultForm" class="vault-form">

        <p id="vaultInstructions"></p>

        <label for="vaultPassword">Mot de passe</label>
        <input id="vaultPassword" type="password"
               required maxlength="200">

        <div id="vaultConfirmGroup" hidden>
          <label for="vaultConfirm">Confirmer le mot de passe</label>
          <input id="vaultConfirm" type="password"
                 maxlength="200" autocomplete="new-password">
        </div>

        <button id="vaultSubmit" type="submit"
                class="primary-button">
          Accéder à mon espace
        </button>

        <p id="vaultError" role="alert"></p>
      </form>

      <p class="muted">
        Rêver · Planifier · Réaliser
      </p>
    </div>
  `;

  document.body.prepend(login);

  const toolbar = document.createElement("div");
  toolbar.className = "vault-toolbar";

  toolbar.innerHTML = `
    <span id="vaultSaveStatus" role="status">🔒 Coffre chiffré</span>
    <button id="vaultRetry" hidden>Réessayer la sauvegarde</button>
    <button id="vaultLock">🔒 Verrouiller</button>
  `;

  content.prepend(toolbar);

  const $ = id => document.getElementById(id);

  function toBase64(bytes) {
    let binary = "";

    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
  }

  function fromBase64(value) {
    return Uint8Array.from(atob(value), c => c.charCodeAt(0));
  }

  async function makeKey(password, currentSalt) {
    const material = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: currentSalt,
        iterations: ITERATIONS,
        hash: "SHA-256"
      },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encrypt(snapshot) {
    const iv = crypto.getRandomValues(new Uint8Array(12));

    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      encryptionKey,
      encoder.encode(snapshot)
    );

    return JSON.stringify({
      version: 1,
      salt: toBase64(salt),
      iv: toBase64(iv),
      content: toBase64(new Uint8Array(encrypted))
    });
  }

  async function decrypt(vault) {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: fromBase64(vault.iv)
      },
      encryptionKey,
      fromBase64(vault.content)
    );

    return decoder.decode(decrypted);
  }

  async function writeVault(snapshot) {
    const raw = await encrypt(snapshot);

    if (localStorage.getItem(VAULT) !== knownRaw) {
      throw new Error(
        "Le coffre a changé dans un autre onglet. " +
        "Ferme les autres onglets avant de continuer."
      );
    }

    localStorage.setItem(VAULT, raw);
    knownRaw = raw;
  }

  function scheduleSave() {
    const snapshot = JSON.stringify(data);
    const currentRevision = ++revision;

    $("vaultSaveStatus").textContent = "Sauvegarde en cours…";
    $("vaultRetry").hidden = true;

    queue = queue.catch(() => {}).then(async () => {
      await writeVault(snapshot);
      savedRevision = currentRevision;

      if (savedRevision === revision) {
        $("vaultSaveStatus").textContent =
          "🔒 Sauvegarde chiffrée enregistrée";
      }
    });

    queue.catch(error => {
      $("vaultSaveStatus").textContent =
        "⚠️ Sauvegarde non terminée : " + error.message;

      $("vaultRetry").hidden = false;
    });
  }

  window.visionStorage = {
    getItem(name) {
      if (!encryptionKey) {
        throw new Error("Coffre verrouillé");
      }

      return Object.prototype.hasOwnProperty.call(data, name)
        ? data[name]
        : null;
    },

    setItem(name, value) {
      if (!encryptionKey || !KEYS.includes(name)) {
        throw new Error("Écriture non autorisée");
      }

      const text = String(value);

      if (data[name] === text) return;

      data[name] = text;
      scheduleSave();
    }
  };

  function readOldData() {
    const oldData = {};

    KEYS.forEach(name => {
      const value = localStorage.getItem(name);

      if (value !== null) {
        oldData[name] = value;
      }
    });

    return oldData;
  }

  function migrateCleanup() {
    const oldData = readOldData();

    for (const name of Object.keys(oldData)) {
      if (data[name] !== oldData[name]) {
        throw new Error(
          "Une ancienne sauvegarde différente existe encore. " +
          "Ne supprime aucune donnée et demande de l'aide."
        );
      }
    }

    for (const name of Object.keys(oldData)) {
      localStorage.removeItem(name);
    }
  }

  async function unlock(password) {
    const existing = localStorage.getItem(VAULT);
    knownRaw = existing;

    if (existing) {
      const vault = JSON.parse(existing);

      if (vault.version !== 1) {
        throw new Error("Version de coffre incompatible.");
      }

      salt = fromBase64(vault.salt);
      encryptionKey = await makeKey(password, salt);

      const plain = await decrypt(vault);
      data = JSON.parse(plain);

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Sauvegarde invalide.");
      }

    } else {
      salt = crypto.getRandomValues(new Uint8Array(16));
      encryptionKey = await makeKey(password, salt);

      data = readOldData();

      const snapshot = JSON.stringify(data);

      await writeVault(snapshot);

      // Vérification avant suppression des anciennes données.
      const saved = JSON.parse(localStorage.getItem(VAULT));
      const verified = await decrypt(saved);

      if (verified !== snapshot) {
        throw new Error("Vérification de la migration impossible.");
      }
    }

    migrateCleanup();
  }

  function loadScript(source) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = source;
      script.onload = resolve;
      script.onerror = () => reject(
        new Error("Impossible de charger " + source)
      );

      document.body.appendChild(script);
    });
  }

  async function startApplication() {
    await loadScript("app.js?v=secure1");
    await loadScript("habits.js?v=secure1");
    await loadScript("savings.js?v=secure1");

    await queue;

    login.hidden = true;
    content.hidden = false;
  }

  let firstUse;

  try {
    firstUse = !localStorage.getItem(VAULT);
  } catch {
    $("vaultError").textContent =
      "Le stockage du navigateur est inaccessible.";
    $("vaultSubmit").disabled = true;
    return;
  }

  if (firstUse) {
    $("vaultInstructions").textContent =
      "Première connexion : choisis un mot de passe d'au moins 12 caractères.";

    $("vaultPassword").autocomplete = "new-password";
    $("vaultPassword").minLength = 12;
    $("vaultConfirmGroup").hidden = false;
    $("vaultConfirm").required = true;
    $("vaultSubmit").textContent = "Créer mon espace sécurisé";

  } else {
    $("vaultInstructions").textContent =
      "Entre ton mot de passe pour retrouver tes données.";

    $("vaultPassword").autocomplete = "current-password";
  }

  $("vaultForm").onsubmit = async event => {
    event.preventDefault();

    let password = $("vaultPassword").value;

    $("vaultError").textContent = "";

    if (firstUse && password.length < 12) {
      $("vaultError").textContent =
        "Choisis au moins 12 caractères.";
      return;
    }

    if (firstUse && password !== $("vaultConfirm").value) {
      $("vaultError").textContent =
        "Les mots de passe ne correspondent pas.";
      return;
    }

    if (!window.crypto || !crypto.subtle) {
      $("vaultError").textContent =
        "Ouvre ton application avec une adresse https://.";
      return;
    }

    $("vaultSubmit").disabled = true;
    $("vaultSubmit").textContent = "Ouverture du coffre…";

    try {
      await unlock(password);

    } catch (error) {
      encryptionKey = null;
      data = {};

      $("vaultError").textContent =
        error.name === "OperationError"
          ? "Mot de passe incorrect ou coffre endommagé."
          : error.message;

      $("vaultSubmit").disabled = false;
      $("vaultSubmit").textContent = "Réessayer";
      return;

    } finally {
      password = "";
      $("vaultPassword").value = "";
      $("vaultConfirm").value = "";
    }

    try {
      await startApplication();

    } catch (error) {
      $("vaultError").textContent =
        error.message + ". Actualise la page.";
    }
  };

  $("vaultRetry").onclick = scheduleSave;

  $("vaultLock").onclick = async () => {
    try {
      await queue;

      if (savedRevision !== revision) {
        throw new Error("Sauvegarde incomplète");
      }

      location.reload();

    } catch {
      alert("Attends une sauvegarde réussie avant de verrouiller.");
    }
  };

  window.addEventListener("beforeunload", event => {
    if (savedRevision !== revision) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
})();
