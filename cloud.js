
(() => {
  const config = window.VISION_SUPABASE;

  if (!config) {
    throw new Error("Configuration Supabase manquante.");
  }

  const baseURL = new URL(config.url);

  if (baseURL.protocol !== "https:" ||
      !baseURL.hostname.endsWith(".supabase.co") ||
      !config.key.startsWith("sb_publishable_")) {
    throw new Error("Configuration Supabase invalide.");
  }

  const base = baseURL.origin;
  const IMAGE_BUCKET = "project-images";

  
let session = null;
let refreshPromise = null;
let rememberSession = false;

const SESSION_KEY =
  "visionBoard2027Session:" + base;

function saveSession() {
  if (rememberSession && session) {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(session)
    );
  }
}

function forgetSession() {
  localStorage.removeItem(SESSION_KEY);
  rememberSession = false;
}

function rememberCurrentSession() {
  rememberSession = true;
  saveSession();
}

async function restoreSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);

    if (!raw) return null;

    const stored = JSON.parse(raw);

    if (
      !stored.user?.id ||
      !stored.refreshToken ||
      !stored.accessToken ||
      !Number.isFinite(stored.expiresAt)
    ) {
      throw new Error("Session invalide.");
    }

    session = stored;
    rememberSession = true;

    // Vérifier et renouveler la connexion.
    session.expiresAt = 0;

    await getAccessToken();

    return session.user;

  } catch (error) {
    session = null;
    forgetSession();
    return null;
  }
}


  async function request(path, options = {}, token = null) {
    const headers = {
      apikey: config.key,
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    if (token) {
      headers.Authorization = "Bearer " + token;
    }

    const response = await fetch(base + path, {
      ...options,
      headers,
      cache: "no-store"
    });

    const text = await response.text();

    let result;

    try {
      result = text ? JSON.parse(text) : null;
    } catch {
      throw new Error("Réponse Supabase invalide.");
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error("Connexion refusée ou expirée.");
      }

      if (response.status === 409) {
        throw new Error("Une autre sauvegarde existe déjà.");
      }

      throw new Error(
        result?.message ||
        result?.msg ||
        "Erreur Supabase : " + response.status
      );
    }

    return result;
  }

  function storeSession(result, fallbackUser = null) {
    const user = result.user || fallbackUser;

    if (!user?.id || !result.access_token ||
        !result.refresh_token ||
        !Number.isFinite(result.expires_in)) {
      throw new Error("Session Supabase invalide.");
    }

   
session = {
  user,
  accessToken: result.access_token,
  refreshToken: result.refresh_token,
  expiresAt: Date.now() + result.expires_in * 1000
};

saveSession();
}

  async function signIn(email, password) {
  forgetSession();
  session = null;

    const result = await request(
      "/auth/v1/token?grant_type=password",
      {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      }
    );

    storeSession(result);

    return session.user;
  }

  async function getAccessToken() {
    if (!session) {
      throw new Error("Tu dois te connecter.");
    }

    if (Date.now() < session.expiresAt - 60000) {
      return session.accessToken;
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        const oldUser = session.user;

        const result = await request(
          "/auth/v1/token?grant_type=refresh_token",
          {
            method: "POST",
            body: JSON.stringify({
              refresh_token: session.refreshToken
            })
          }
        );

        if (result.user && result.user.id !== oldUser.id) {
          throw new Error("Utilisateur inattendu.");
        }

        storeSession(result, oldUser);

        return session.accessToken;
      })();
    }

    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  }

  async function readVault() {
    const token = await getAccessToken();
    const id = encodeURIComponent(session.user.id);

    const result = await request(
      "/rest/v1/vision_board" +
      "?user_id=eq." + id +
      "&select=vault,revision",
      {
        method: "GET"
      },
      token
    );

    if (!Array.isArray(result)) {
      throw new Error("Sauvegarde Supabase invalide.");
    }

    return result[0] || null;
  }

  async function writeVault(vault, expectedRevision = null) {
    const token = await getAccessToken();
    const userId = session.user.id;

    let result;

    if (expectedRevision === null) {
      result = await request(
        "/rest/v1/vision_board",
        {
          method: "POST",
          headers: {
            Prefer: "return=representation"
          },
          body: JSON.stringify({
            user_id: userId,
            vault
          })
        },
        token
      );

    } else {
      result = await request(
        "/rest/v1/vision_board" +
        "?user_id=eq." + encodeURIComponent(userId) +
        "&revision=eq." + encodeURIComponent(expectedRevision),
        {
          method: "PATCH",
          headers: {
            Prefer: "return=representation"
          },
          body: JSON.stringify({
            vault
          })
        },
        token
      );
    }

    if (!Array.isArray(result) || !result.length) {
      throw new Error(
        "Une sauvegarde plus récente existe sur un autre appareil."
      );
    }

    return result[0];
  }

  // =====================================
  // GESTION DES PHOTOS DES PROJETS
  // =====================================

  function encodePath(path) {
    return path.split("/")
      .map(encodeURIComponent)
      .join("/");
  }

  function validateImagePath(path) {
    if (!session || typeof path !== "string") {
      throw new Error("Chemin de photo invalide.");
    }

    const parts = path.split("/");

    if (
      parts.length !== 2 ||
      parts[0] !== session.user.id ||
      !/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(parts[1])
    ) {
      throw new Error("Accès à cette photo non autorisé.");
    }
  }

  // Ajouter une photo dans Supabase Storage
  async function uploadProjectImage(file) {
    const token = await getAccessToken();

    const extensions = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp"
    };

    if (!(file instanceof Blob) || !extensions[file.type]) {
      throw new Error("Format de photo non accepté.");
    }

    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      throw new Error("La photo doit faire moins de 5 Mo.");
    }

    const extension = extensions[file.type];

    const path =
      session.user.id + "/" +
      crypto.randomUUID() + "." + extension;

    await request(
      "/storage/v1/object/" +
      IMAGE_BUCKET + "/" + encodePath(path),
      {
        method: "POST",
        headers: {
          "Content-Type": file.type,
          "x-upsert": "false"
        },
        body: file
      },
      token
    );

    return path;
  }

  // Récupérer une photo privée
  async function getProjectImage(path) {
    const token = await getAccessToken();

    validateImagePath(path);

    const response = await fetch(
      base + "/storage/v1/object/authenticated/" +
      IMAGE_BUCKET + "/" + encodePath(path),
      {
        method: "GET",
        headers: {
          apikey: config.key,
          Authorization: "Bearer " + token
        },
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error("Impossible de charger la photo.");
    }

    return await response.blob();
  }

  // Supprimer une ancienne photo
  async function deleteProjectImage(path) {
    const token = await getAccessToken();

    validateImagePath(path);

    await request(
      "/storage/v1/object/" + IMAGE_BUCKET,
      {
        method: "DELETE",
        body: JSON.stringify({
          prefixes: [path]
        })
      },
      token
    );
  }


async function signOut() {
  forgetSession();

  try {
    if (session) {
      const token = await getAccessToken();

      await request(
        "/auth/v1/logout?scope=local",
        { method: "POST" },
        token
      );
    }
  } finally {
    session = null;
    forgetSession();
  }
}


  
window.visionCloud = Object.freeze({
  signIn,
  readVault,
  writeVault,
  signOut,
  restoreSession,
  rememberCurrentSession,
  forgetSession,
  uploadProjectImage,
  getProjectImage,
  deleteProjectImage
});
})();

