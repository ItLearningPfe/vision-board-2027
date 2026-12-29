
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

  let session = null;
  let refreshPromise = null;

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
  }

  async function signIn(email, password) {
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

  async function signOut() {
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
    }
  }

  window.visionCloud = Object.freeze({
    signIn,
    readVault,
    writeVault,
    signOut
  });
})();
