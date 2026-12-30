
(() => {
  "use strict";

  const OLD_VAULT = "visionBoard2027Encrypted";

  const KEYS = [
    "visionBoard2027Goals",
    "visionBoard2027Habits",
    "visionBoard2027Savings"
  ];

  const RECOVERY = "visionBoard2027Recovery:";
  const DRAFT = "visionBoard2027CloudDraft:";

  const enc = new TextEncoder();
  const dec = new TextDecoder();

  const content = document.getElementById("visionContent");

  if (!content) return;

  content.hidden = true;

  let cloud = window.visionCloud;

  let user = null;
  let row = null;
  let source = null;
  let key = null;
  let salt = null;

  let data = {};
  let queue = Promise.resolve();
  let revision = 0;
  let saved = 0;

  let draftKey = null;
  let ready = false;
  let importBusy = false;
  let scriptsStarted = false;

  // PAGE DE CONNEXION

  const login = document.createElement("section");

  login.id = "vaultLogin";
  login.className = "vault-login";

  login.innerHTML = `
    <div class="panel">

      <div class="vault-icon">🔐</div>

      <h1>Vision Board 2027</h1>

      <p class="muted">
        Mon espace personnel · Synchronisation sécurisée
      </p>

      <form id="cloudForm" class="vault-form">

        <label for="cloudEmail">
          Adresse e-mail
        </label>

        <input id="cloudEmail"
               type="email"
               autocomplete="username"
               required>

        <label for="cloudPassword">
          Mot de passe Supabase
        </label>

        <input id="cloudPassword"
               type="password"
               autocomplete="current-password"
               required>

        <button id="cloudSubmit" class="primary-button">
          Me connecter
        </button>

      </form>

      <form id="vaultForm"
            class="vault-form"
            style="display:none">

        <p id="vaultInstructions"></p>

        <label for="vaultPassword">
          Mot de passe du coffre chiffré
        </label>

        <input id="vaultPassword"
               type="password"
               maxlength="200"
               required>

        <div id="vaultConfirmGroup" hidden>

          <label for="vaultConfirm">
            Confirmer le mot de passe du coffre
          </label>

          <input id="vaultConfirm"
                 type="password"
                 maxlength="200"
                 autocomplete="new-password">

        </div>
<label class="remember-device">
  <input id="rememberDevice" type="checkbox">
  Se souvenir de moi sur cet appareil
</label>
        <button id="vaultSubmit"
                type="submit"
                class="primary-button">
          Ouvrir mon espace
        </button>

        <button id="cloudBack"
                type="button"
                class="secondary-button">
          Changer de compte
        </button>

      </form>

      <p id="vaultError" role="alert"></p>

      <div id="loginBackups"
           class="savings-buttons"
           style="display:none">
      </div>

      <p class="muted">
        Rêver · Planifier · Réaliser
      </p>

    </div>
  `;

  document.body.prepend(login);

  // BARRE DE NAVIGATION SECURISEE

  const toolbar = document.createElement("div");

  toolbar.className = "vault-toolbar";

  toolbar.innerHTML = `
    <span id="vaultSaveStatus" role="status">
      🔒 Coffre chiffré
    </span>

    <button id="vaultRetry" hidden>
      Réessayer la sauvegarde
    </button>

    <button id="vaultLock">
      🔒 Verrouiller
    </button>
  `;

  content.prepend(toolbar);

  const $ = id => document.getElementById(id);

  const msg = text => {
    $("vaultError").textContent = text;
  };

  // MEMORISATION DE L'APPAREIL

  function openDeviceDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(
        "VisionBoard2027Device", 1
      );

      request.onupgradeneeded = () => {
        request.result.createObjectStore("keys");
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function deviceStorage(action, value) {
    const db = await openDeviceDB();

    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(
          "keys", "readwrite"
        );

        const store = tx.objectStore("keys");

        let request;

        if (action === "save") {
          request = store.put(value, "device");
        } else if (action === "read") {
          request = store.get("device");
        } else {
          request = store.delete("device");
        }

        tx.oncomplete = () => resolve(request.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }

  async function rememberDevice() {
    await deviceStorage("save", {
      userId: user.id,
      key: key,
      salt: to64(salt)
    });

    cloud.rememberCurrentSession();
  }

  async function forgetDevice() {
    cloud.forgetSession();
    await deviceStorage("delete");
  }

  // FONCTIONS DE CHIFFREMENT

  function to64(bytes) {
    let binary = "";

    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }

    return btoa(binary);
  }

  function from64(value) {
    if (typeof value !== "string") {
      throw new Error("Coffre invalide.");
    }

    return Uint8Array.from(
      atob(value),
      c => c.charCodeAt(0)
    );
  }

  function verifyEnvelope(vault) {
    if (
      !vault ||
      vault.version !== 1 ||
      from64(vault.salt).length !== 16 ||
      from64(vault.iv).length !== 12 ||
      from64(vault.content).length < 16
    ) {
      throw new Error("Format de coffre incompatible.");
    }
  }

  function validateData(value) {
    if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      throw new Error("Sauvegarde invalide.");
    }

    for (const [name, raw] of Object.entries(value)) {

      if (!KEYS.includes(name) || typeof raw !== "string") {
        throw new Error("Données incompatibles.");
      }

      const parsed = JSON.parse(raw);

      if (name === KEYS[2]) {

        if (
          !parsed ||
          !Number.isSafeInteger(parsed.target) ||
          parsed.target <= 0 ||
          !Array.isArray(parsed.transactions) ||
          !Array.isArray(parsed.plans)
        ) {
          throw new Error("Données de tirelire invalides.");
        }

      } else if (!Array.isArray(parsed)) {
        throw new Error("Objectifs ou habitudes invalides.");
      }

    }

    return value;
  }

  async function makeKey(password, currentSalt) {

    const material = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: currentSalt,
        iterations: 600000,
        hash: "SHA-256"
      },
      material,
      {
        name: "AES-GCM",
        length: 256
      },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function decrypt(vault, password) {

    verifyEnvelope(vault);

    const currentSalt = from64(vault.salt);

    const currentKey = await makeKey(
      password,
      currentSalt
    );

    const bytes = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: from64(vault.iv)
      },
      currentKey,
      from64(vault.content)
    );

    return {
      data: validateData(JSON.parse(dec.decode(bytes))),
      key: currentKey,
      salt: currentSalt
    };
  }

  async function encrypt(snapshot) {

    const iv = crypto.getRandomValues(
      new Uint8Array(12)
    );

    const bytes = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv
      },
      key,
      enc.encode(snapshot)
    );

    return {
      version: 1,
      salt: to64(salt),
      iv: to64(iv),
      content: to64(new Uint8Array(bytes))
    };
  }

  function sameVault(a, b) {
    return (
      !!a &&
      !!b &&
      a.version === b.version &&
      a.salt === b.salt &&
      a.iv === b.iv &&
      a.content === b.content
    );
  }

  // RECUPERATION DES ANCIENNES DONNEES

  function readOldData() {

    const old = {};

    for (const name of KEYS) {

      const raw = localStorage.getItem(name);

      if (raw !== null) {
        old[name] = raw;
      }
    }

    return old;
  }

  function archive(vault) {

    verifyEnvelope(vault);

    const name = RECOVERY + crypto.randomUUID();

    const raw = JSON.stringify(vault);

    localStorage.setItem(name, raw);

    if (localStorage.getItem(name) !== raw) {
      throw new Error(
        "Copie de récupération non enregistrée."
      );
    }

    return name;
  }

  function updateRecoveryButtons() {

    for (const container of [
      toolbar,
      $("loginBackups")
    ]) {

      container.querySelectorAll("[data-recovery]")
        .forEach(b => b.remove());

      const names = Object.keys(localStorage).filter(
        n =>
          n === OLD_VAULT ||
          n.startsWith(RECOVERY) ||
          (
            user &&
            n.startsWith(DRAFT + user.id + ":")
          )
      );

      names.forEach((name, i) => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "secondary-button";
        button.dataset.recovery = "1";

        button.textContent =
          name === OLD_VAULT
            ? "📥 Ancien coffre"
            : "📥 Récupération " + (i + 1);

        button.onclick = () => {

          const raw = localStorage.getItem(name);

          if (raw) {
            download(
              raw,
              "VisionBoard2027-recuperation-" + (i + 1)
            );
          } else {
            alert("Cette copie n'est plus disponible.");
          }

        };

        container.appendChild(button);

      });

    }

  }

  function download(raw, filename = "VisionBoard2027") {

    const url = URL.createObjectURL(
      new Blob([raw], {
        type: "application/json"
      })
    );

    const a = document.createElement("a");

    a.href = url;

    a.download =
      filename +
      "-" +
      new Date().toISOString().slice(0, 10) +
      ".json";

    document.body.appendChild(a);

    a.click();

    a.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );

  }

  // SYNCHRONISATION SUPABASE

  async function put(vault, expected) {

    try {

      return await cloud.writeVault(vault, expected);

    } catch (error) {

      try {

        const latest = await cloud.readVault();

        if (
          latest &&
          sameVault(latest.vault, vault)
        ) {
          return latest;
        }

      } catch (_) {}

      throw error;
    }
  }

  function scheduleSave() {

    if (!key || !user) return;

    const snapshot = JSON.stringify(data);

    const next = ++revision;

    $("vaultSaveStatus").textContent =
      "☁️ Synchronisation en cours…";

    $("vaultRetry").hidden = true;

    queue = queue.catch(() => {}).then(async () => {

      const vault = await encrypt(snapshot);

      // Copie chiffrée locale avant envoi en ligne.

      localStorage.setItem(
        draftKey,
        JSON.stringify(vault)
      );

      row = await put(
        vault,
        row ? row.revision : null
      );

      saved = next;

      try {
        localStorage.removeItem(draftKey);
      } catch (_) {}

      if (saved === revision) {

        $("vaultSaveStatus").textContent =
          "☁️ Synchronisé avec Supabase";

        $("vaultRetry").hidden = true;

      }

    });

    queue.catch(error => {

      if (next !== revision) return;

      $("vaultSaveStatus").textContent =
        "⚠️ Non synchronisé : " + error.message;

      $("vaultRetry").hidden = false;

      updateRecoveryButtons();

    });

  }

  window.visionStorage = {

    getItem(name) {

      if (!key) {
        throw new Error("Coffre verrouillé.");
      }

      return Object.prototype.hasOwnProperty.call(
        data,
        name
      )
        ? data[name]
        : null;

    },

    setItem(name, value) {

      if (!key || !KEYS.includes(name)) {
        throw new Error("Écriture non autorisée.");
      }

      const raw = String(value);

      if (data[name] === raw) return;

      data[name] = raw;

      scheduleSave();

    }

  };

  // CHARGEMENT DE L'APPLICATION

  function loadScript(src) {

    return new Promise((resolve, reject) => {

      const s = document.createElement("script");

      s.src = src;

      s.onload = resolve;

      s.onerror = () => reject(
        new Error("Impossible de charger " + src)
      );

      document.body.appendChild(s);

    });

  }

  async function startApplication() {

    scriptsStarted = true;

    await loadScript("app.js?v=secure-cloud3");

    await loadScript("habits.js?v=secure-cloud1");

    await loadScript("savings.js?v=secure-cloud1");

    ready = true;

    login.hidden = true;

    content.hidden = false;

    updateRecoveryButtons();

  }

  function showVaultForm() {

    $("cloudForm").style.display = "none";

    $("vaultForm").style.display = "flex";

    $("loginBackups").style.display = "flex";

    const fresh = !source;

    $("vaultConfirmGroup").hidden = !fresh;

    $("vaultConfirm").required = fresh;

    $("vaultPassword").minLength = fresh ? 12 : 1;

    $("vaultPassword").autocomplete =
      fresh ? "new-password" : "current-password";

    $("vaultInstructions").textContent = fresh
      ? "Choisis une nouvelle phrase secrète de 12 caractères minimum, différente du mot de passe Supabase."
      : "Entre le mot de passe de ton coffre existant. Ce mot de passe reste sur ton appareil.";

    updateRecoveryButtons();

  }

  // CONNEXION SUPABASE

  $("cloudForm").onsubmit = async event => {

    event.preventDefault();

    msg("");

    $("cloudSubmit").disabled = true;

    try {

      if (!cloud) {
        throw new Error(
          "cloud.js ou supabase-config.js n'est pas chargé."
        );
      }

      if (!crypto.subtle) {
        throw new Error(
          "Ouvre l'application en HTTPS."
        );
      }

      user = await cloud.signIn(
        $("cloudEmail").value,
        $("cloudPassword").value
      );

      row = await cloud.readVault();

      draftKey =
        DRAFT +
        user.id +
        ":" +
        crypto.randomUUID();

      const oldRaw = localStorage.getItem(
        OLD_VAULT
      );

      source = row
        ? row.vault
        : (oldRaw ? JSON.parse(oldRaw) : null);

      showVaultForm();

    } catch (error) {

      msg(error.message);

    } finally {

      $("cloudPassword").value = "";

      $("cloudSubmit").disabled = false;

    }

  };

  // OUVERTURE DU COFFRE

  $("vaultForm").onsubmit = async event => {

    event.preventDefault();

    msg("");

    $("vaultSubmit").disabled = true;

    try {

      const password = $("vaultPassword").value;

      if (source) {

        const opened = await decrypt(
          source,
          password
        );

        key = opened.key;
        salt = opened.salt;
        data = opened.data;

      } else {

        if (
          password.length < 12 ||
          password !== $("vaultConfirm").value
        ) {
          throw new Error(
            "Les mots de passe doivent correspondre et contenir au moins 12 caractères."
          );
        }

        salt = crypto.getRandomValues(
          new Uint8Array(16)
        );

        key = await makeKey(password, salt);

        data = {};

      }

      const oldData = validateData(
        readOldData()
      );

      if (Object.keys(oldData).length) {

        const combined = {
          ...data,
          ...oldData
        };

        const different = Object.keys(oldData).some(
          n => data[n] !== oldData[n]
        );

        if (different) {

          const recovery = await encrypt(
            JSON.stringify(combined)
          );

          archive(recovery);

        }

        if (!row) {

          for (const name of KEYS) {

            if (
              !(name in data) &&
              name in oldData
            ) {
              data[name] = oldData[name];
            }

          }

        }

      }

      if (!row) {

        if (!confirm(
          "Enregistrer ce coffre chiffré dans ton compte Supabase ? L'ancien coffre local restera intact."
        )) {
          throw new Error("Migration annulée.");
        }

        const vault = await encrypt(
          JSON.stringify(data)
        );

        row = await put(vault, null);

        source = row.vault;

      }

      // Nettoyage des anciennes données en clair
      // uniquement après sauvegarde.

      if (
        Object.keys(oldData).length &&
        JSON.stringify(readOldData()) ===
          JSON.stringify(oldData)
      ) {

        for (const name of Object.keys(oldData)) {

          localStorage.removeItem(name);

        }

      }

      $("vaultSaveStatus").textContent =
        "☁️ Synchronisé avec Supabase";

      try {
        if ($("rememberDevice").checked) {
          await rememberDevice();
        } else {
          await forgetDevice();
        }
      } catch (error) {
        cloud.forgetSession();

        alert(
          "Cet appareil n'a pas pu être mémorisé. " +
          "Tu peux continuer à utiliser ton espace."
        );
      }

      await startApplication();

    } catch (error) {

      msg(
        scriptsStarted
          ? error.message +
            " — Actualise la page avant de réessayer."
          : (
              error.name === "OperationError"
                ? "Mot de passe du coffre incorrect ou fichier endommagé."
                : error.message
            )
      );

      if (!ready && !scriptsStarted) {

        key = null;

        data = {};

      }

    } finally {

      $("vaultPassword").value = "";

      $("vaultConfirm").value = "";

      if (!ready && !scriptsStarted) {
        $("vaultSubmit").disabled = false;
      }

    }

  };

  // VERROUILLAGE ET DECONNEXION

  async function lock() {

    try {

      await queue;

      if (
        saved !== revision ||
        importBusy
      ) {
        throw new Error("Sauvegarde incomplète.");
      }

    } catch (_) {

      alert(
        "Sauvegarde non terminée. Exporte une copie avant de quitter."
      );

      return;

    }

    try {

     await forgetDevice();

if (user) {
  await cloud.signOut();
}

    } catch (_) {}

    location.reload();

  }

  $("vaultRetry").onclick = scheduleSave;

  $("vaultLock").onclick = lock;

  $("cloudBack").onclick = lock;

  window.addEventListener(
    "beforeunload",
    event => {

      if (
        revision !== saved ||
        importBusy
      ) {

        event.preventDefault();

        event.returnValue = "";

      }

    }
  );

  // EXPORT DES SAUVEGARDES

  async function exportBackup() {

    try {

      if (key && ready) {

        download(
          JSON.stringify(
            await encrypt(JSON.stringify(data))
          )
        );

      } else if (row) {

        download(
          JSON.stringify(row.vault)
        );

      } else if (source) {

        download(
          JSON.stringify(source)
        );

      } else {

        alert("Aucune sauvegarde disponible.");

      }

    } catch (error) {

      alert(
        "Export impossible : " + error.message
      );

    }

  }

  // IMPORT DES SAUVEGARDES

  const dialog = document.createElement("dialog");

  dialog.innerHTML = `
    <form id="backupForm" class="dialog-form">

      <h2>Restaurer une sauvegarde</h2>

      <p class="muted">
        L'import remplace le coffre en ligne sur tous les appareils.
        Une copie de l'ancien coffre en ligne sera conservée
        sur cet appareil.
      </p>

      <label for="backupFile">
        Fichier JSON chiffré
      </label>

      <input id="backupFile"
             type="file"
             accept=".json,application/json"
             required>

      <label for="backupPassword">
        Mot de passe du fichier
      </label>

      <input id="backupPassword"
             type="password"
             required
             autocomplete="off">

      <p id="backupError" role="alert"></p>

      <div class="dialog-actions">

        <button type="button"
                id="cancelBackup"
                class="secondary-button">
          Annuler
        </button>

        <button id="confirmBackup"
                class="primary-button">
          Restaurer
        </button>

      </div>

    </form>
  `;

  document.body.appendChild(dialog);

  dialog.addEventListener("cancel", e => {

    if (importBusy) {
      e.preventDefault();
    }

  });

  function openBackup() {

    if (!user || importBusy) return;

    $("backupForm").reset();

    $("backupError").textContent = "";

    dialog.showModal();

  }

  $("cancelBackup").onclick = () => {

    if (!importBusy) {
      dialog.close();
    }

  };

  $("backupForm").onsubmit = async event => {

    event.preventDefault();

    if (importBusy) return;

    importBusy = true;

    $("confirmBackup").disabled = true;

    $("cancelBackup").disabled = true;

    $("backupError").textContent = "";

    try {

      await queue;

      if (revision !== saved) {
        throw new Error(
          "Exporte les modifications non synchronisées avant de restaurer."
        );
      }

      const file = $("backupFile").files[0];

      if (!file || file.size > 8000000) {
        throw new Error(
          "Fichier absent ou trop volumineux."
        );
      }

      const vault = JSON.parse(
        await file.text()
      );

      await decrypt(
        vault,
        $("backupPassword").value
      );

      if (!confirm(
        "Remplacer le coffre Supabase par cette sauvegarde sur tous les appareils ?"
      )) {
        return;
      }

      if (row) {

        archive(row.vault);

      }

      row = await put(
        vault,
        row ? row.revision : null
      );

      importBusy = false;

      alert(
        "Sauvegarde restaurée. Reconnecte-toi avec le mot de passe du fichier importé."
      );

   try {
  await forgetDevice();
  await cloud.signOut();
} catch (_) {}

      location.reload();

    } catch (error) {

      $("backupError").textContent =
        error.name === "OperationError"
          ? "Mot de passe du fichier incorrect ou fichier endommagé."
          : error.message;

      updateRecoveryButtons();

    } finally {

      importBusy = false;

      $("backupPassword").value = "";

      $("confirmBackup").disabled = false;

      $("cancelBackup").disabled = false;

    }

  };

  // BOUTONS EXPORTER ET IMPORTER

  for (const container of [
    toolbar,
    $("loginBackups")
  ]) {

    const exp = document.createElement("button");

    exp.type = "button";
    exp.className = "secondary-button";
    exp.textContent = "📥 Exporter";
    exp.onclick = exportBackup;

    const imp = document.createElement("button");

    imp.type = "button";
    imp.className = "secondary-button";
    imp.textContent = "📤 Importer";
    imp.onclick = openBackup;

    container.append(exp, imp);

  }

  // CONNEXION AUTOMATIQUE

  async function autoLogin() {
    $("cloudSubmit").disabled = true;

    try {
      const remembered = await deviceStorage("read");

      if (!remembered) return;

      user = await cloud.restoreSession();

      if (!user) {
        await forgetDevice();
        return;
      }

      row = await cloud.readVault();

      draftKey =
        DRAFT + user.id + ":" + crypto.randomUUID();

      const oldRaw = localStorage.getItem(OLD_VAULT);

      source = row
        ? row.vault
        : (oldRaw ? JSON.parse(oldRaw) : null);

      showVaultForm();

      if (
        !row ||
        remembered.userId !== user.id ||
        remembered.salt !== row.vault.salt ||
        Object.keys(readOldData()).length
      ) {
        await forgetDevice();
        return;
      }

      verifyEnvelope(row.vault);

      const bytes = await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: from64(row.vault.iv)
        },
        remembered.key,
        from64(row.vault.content)
      );

      data = validateData(
        JSON.parse(dec.decode(bytes))
      );

      key = remembered.key;
      salt = from64(row.vault.salt);

      $("vaultSaveStatus").textContent =
        "☁️ Synchronisé avec Supabase";

      await startApplication();

    } catch (error) {
      if (!scriptsStarted) {
        key = null;
        data = {};

        try {
          await forgetDevice();
        } catch (_) {}

        msg("Reconnecte-toi pour ouvrir ton espace.");
      } else {
        msg("Actualise la page avant de réessayer.");
      }
    } finally {
      $("cloudSubmit").disabled = false;
    }
  }

  autoLogin();

})();
