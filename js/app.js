
import { supabase, isConfigured } from "./supabaseClient.js";

const $ = (id) => document.getElementById(id);

const authView = $("authView");
const albumView = $("albumView");
const authForm = $("authForm");
const authMessage = $("authMessage");
const gallery = $("gallery");
const emptyState = $("emptyState");
const photoInput = $("photoInput");
const uploadStatus = $("uploadStatus");
const accountArea = $("accountArea");

let currentUser = null;
let photos = [];
let activeFilter = "all";
let lightboxIndex = 0;
let creatingAccount = false;
let loadingPhotos = false;

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3500);
}

function showAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.style.color = isError
    ? "#a44d4d"
    : "var(--rose-dark)";
}

function friendlyError(error) {
  const message = error?.message || "Erro inesperado.";
  const lower = message.toLowerCase();

  if (lower.includes("invalid login"))
    return "E-mail ou senha incorretos.";

  if (lower.includes("already registered"))
    return "Este e-mail já possui uma conta.";

  if (lower.includes("email not confirmed"))
    return "Confirme seu e-mail antes de entrar.";

  return message;
}

function setLoggedIn(user) {
  if (!user) return;

  currentUser = user;

  authView.classList.add("hidden");
  albumView.classList.remove("hidden");
  accountArea.classList.remove("hidden");

  $("userEmail").textContent = user.email || "";

  loadPhotos();
}

function setLoggedOut() {
  currentUser = null;
  photos = [];

  authView.classList.remove("hidden");
  albumView.classList.add("hidden");
  accountArea.classList.add("hidden");

  gallery.innerHTML = "";
  emptyState.classList.add("hidden");
}

if (!isConfigured) {
  showAuthMessage(
    "Configure o Supabase em js/supabaseClient.js.",
    true
  );

  $("authSubmit").disabled = true;
}

// Alternar entre login e cadastro

$("toggleAuth").addEventListener("click", () => {
  creatingAccount = !creatingAccount;

  $("authSubmit").textContent = creatingAccount
    ? "Criar minha conta"
    : "Entrar no nosso álbum";

  $("toggleAuth").textContent = creatingAccount
    ? "Já tem conta? Entrar"
    : "Ainda não tem conta? Criar conta";

  $("password").autocomplete = creatingAccount
    ? "new-password"
    : "current-password";

  showAuthMessage("");
});

// Login e cadastro

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabase) return;

  const email = $("email").value.trim();
  const password = $("password").value;

  $("authSubmit").disabled = true;

  try {
    if (creatingAccount) {
      showAuthMessage("Criando sua conta...");

      const { data, error } = await supabase.auth.signUp({
        email,
        password
      });

      if (error) throw error;

      if (data.session && data.user) {
        setLoggedIn(data.user);
      } else {
        showAuthMessage(
          "Conta criada! Confira seu e-mail para confirmar o cadastro."
        );
      }

    } else {
      showAuthMessage("Entrando...");

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      setLoggedIn(data.user);
    }

  } catch (error) {
    showAuthMessage(friendlyError(error), true);

  } finally {
    $("authSubmit").disabled = false;
  }
});

// Sair da conta

$("logoutBtn").addEventListener("click", async () => {
  if (!supabase) return;

  const { error } = await supabase.auth.signOut();

  if (error) {
    toast("Erro ao sair: " + error.message);
    return;
  }

  setLoggedOut();
});

// Gerar URL temporária para imagens privadas

async function signedPhotoUrl(path) {
  const { data, error } = await supabase.storage
    .from("couple-photos")
    .createSignedUrl(path, 3600);

  if (error) throw error;

  return data.signedUrl;
}

// Carregar fotografias do banco

async function loadPhotos() {
  if (!currentUser || !supabase || loadingPhotos) return;

  loadingPhotos = true;

  gallery.innerHTML =
    '<p class="message">Carregando nossas lembranças...</p>';

  try {
    const { data, error } = await supabase
      .from("memories")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    photos = data || [];

    await renderGallery();

  } catch (error) {
    console.error("Erro ao carregar fotos:", error);

    gallery.innerHTML = "";

    toast("Erro ao carregar fotografias: " + error.message);

  } finally {
    loadingPhotos = false;
  }
}

// Mostrar galeria

async function renderGallery() {
  const visiblePhotos = activeFilter === "favorites"
    ? photos.filter(photo => photo.favorite)
    : photos;

  $("photoCount").textContent =
    `${photos.length} ${
      photos.length === 1
        ? "lembrança guardada"
        : "lembranças guardadas"
    }`;

  gallery.innerHTML = "";

  emptyState.classList.toggle(
    "hidden",
    photos.length !== 0
  );

  if (photos.length === 0) return;

  if (visiblePhotos.length === 0) {
    gallery.innerHTML =
      '<p class="message">Nenhuma foto favorita ainda.</p>';
    return;
  }

  for (const photo of visiblePhotos) {
    const card = document.createElement("article");
    card.className = "photo-card";

    const imageWrap = document.createElement("div");
    imageWrap.className = "photo-image-wrap";

    const img = document.createElement("img");
    img.className = "photo-image";
    img.alt = photo.caption || "Nossa lembrança";
    img.loading = "lazy";

    try {
      img.src = await signedPhotoUrl(photo.storage_path);
    } catch (error) {
      console.error("Erro na imagem:", error);

      img.alt = "Erro ao carregar fotografia";
      img.title = error.message;
    }

    img.addEventListener("click", () => {
      openLightbox(photo.id);
    });

    const tools = document.createElement("div");
    tools.className = "photo-tools";

    const favorite = document.createElement("button");
    favorite.className =
      "icon-button" + (photo.favorite ? " favorite" : "");

    favorite.textContent = photo.favorite ? "♥" : "♡";
    favorite.title = "Favoritar";

    favorite.addEventListener("click", () => {
      toggleFavorite(photo);
    });

    const remove = document.createElement("button");
    remove.className = "icon-button";
    remove.textContent = "×";
    remove.title = "Remover fotografia";

    remove.addEventListener("click", () => {
      deletePhoto(photo);
    });

    tools.append(favorite, remove);
    imageWrap.append(img, tools);

    const info = document.createElement("div");
    info.className = "photo-info";

    const caption = document.createElement("h3");
    caption.className = "photo-caption";
    caption.textContent =
      photo.caption || "Um momento especial";

    const date = document.createElement("div");
    date.className = "photo-date";

    date.textContent = photo.taken_on
      ? formatDate(photo.taken_on)
      : "UMA LEMBRANÇA NOSSA";

    const actions = document.createElement("div");
    actions.className = "photo-actions";

    const edit = document.createElement("button");
    edit.textContent = "Editar legenda";

    edit.addEventListener("click", () => {
      editCaption(photo);
    });

    const download = document.createElement("button");
    download.textContent = "↓ Baixar foto";

    download.addEventListener("click", () => {
      downloadPhoto(photo);
    });

    actions.append(edit, download);
    info.append(caption, date, actions);

    card.append(imageWrap, info);

    gallery.append(card);
  }
}

// Formatar data

function formatDate(value) {
  return new Date(value + "T12:00:00")
    .toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    })
    .toUpperCase();
}

// Favoritar fotografia

async function toggleFavorite(photo) {
  const { error } = await supabase
    .from("memories")
    .update({
      favorite: !photo.favorite
    })
    .eq("id", photo.id);

  if (error) {
    toast("Erro ao favoritar: " + error.message);
    return;
  }

  photo.favorite = !photo.favorite;

  await renderGallery();
}

// Editar legenda e data

async function editCaption(photo) {
  const caption = prompt(
    "Escreva uma legenda:",
    photo.caption || ""
  );

  if (caption === null) return;

  const takenOn = prompt(
    "Data da lembrança (AAAA-MM-DD):",
    photo.taken_on || ""
  );

  if (takenOn === null) return;

  if (
    takenOn &&
    !/^\d{4}-\d{2}-\d{2}$/.test(takenOn)
  ) {
    toast("Use o formato AAAA-MM-DD.");
    return;
  }

  const { error } = await supabase
    .from("memories")
    .update({
      caption: caption.trim(),
      taken_on: takenOn || null
    })
    .eq("id", photo.id);

  if (error) {
    toast("Erro ao editar: " + error.message);
    return;
  }

  photo.caption = caption.trim();
  photo.taken_on = takenOn || null;

  await renderGallery();

  toast("Legenda atualizada ❤️");
}

// Remover fotografia

async function deletePhoto(photo) {
  const confirmed = confirm(
    "Deseja realmente remover esta fotografia do álbum?"
  );

  if (!confirmed) return;

  const { error: storageError } = await supabase.storage
    .from("couple-photos")
    .remove([photo.storage_path]);

  if (storageError) {
    toast("Erro ao remover imagem: " + storageError.message);
    return;
  }

  const { error } = await supabase
    .from("memories")
    .delete()
    .eq("id", photo.id);

  if (error) {
    toast("Erro ao remover registro: " + error.message);
    return;
  }

  photos = photos.filter(item => item.id !== photo.id);

  await renderGallery();

  toast("Fotografia removida.");
}

// Baixar fotografia

async function downloadPhoto(photo) {
  try {
    const { data, error } = await supabase.storage
      .from("couple-photos")
      .download(photo.storage_path);

    if (error) throw error;

    const url = URL.createObjectURL(data);

    const link = document.createElement("a");
    link.href = url;
    link.download = photo.file_name || "nossa-lembranca";

    document.body.append(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

  } catch (error) {
    toast("Erro ao baixar: " + error.message);
  }
}

// Adicionar fotografias

photoInput.addEventListener("change", async () => {
  const selectedFiles = [...photoInput.files];

  photoInput.value = "";

  if (!selectedFiles.length || !currentUser) return;

  const tooLarge = selectedFiles.find(
    file => file.size > 12 * 1024 * 1024
  );

  if (tooLarge) {
    toast("Cada foto deve ter no máximo 12 MB.");
    return;
  }

  const invalidFile = selectedFiles.find(
    file => !file.type.startsWith("image/")
  );

  if (invalidFile) {
    toast("Selecione somente imagens.");
    return;
  }

  uploadStatus.classList.remove("hidden");

  let uploadedCount = 0;

  for (let index = 0; index < selectedFiles.length; index++) {
    const file = selectedFiles[index];

    uploadStatus.textContent =
      `Enviando foto ${index + 1} de ${selectedFiles.length}...`;

    const safeName = file.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_");

    const path =
      `${currentUser.id}/${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("couple-photos")
      .upload(path, file, {
        upsert: false,
        contentType: file.type
      });

    if (uploadError) {
      toast("Erro no envio: " + uploadError.message);
      continue;
    }

    const { error: insertError } = await supabase
      .from("memories")
      .insert({
        storage_path: path,
        file_name: file.name,
        caption: file.name.replace(/\.[^.]+$/, ""),
        favorite: false,
        uploaded_by: currentUser.id
      });

    if (insertError) {
      await supabase.storage
        .from("couple-photos")
        .remove([path]);

      toast("Erro ao salvar foto: " + insertError.message);
      continue;
    }

    uploadedCount++;
  }

  uploadStatus.classList.add("hidden");

  await loadPhotos();

  toast(`${uploadedCount} fotografia(s) adicionada(s)! ❤️`);
});

// Filtros

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", async () => {
    document.querySelectorAll(".filter").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    activeFilter = button.dataset.filter;

    await renderGallery();
  });
});

// Visualização ampliada

async function openLightbox(id) {
  const list = activeFilter === "favorites"
    ? photos.filter(photo => photo.favorite)
    : photos;

  lightboxIndex = list.findIndex(photo => photo.id === id);

  $("lightbox").classList.remove("hidden");

  await showLightboxItem();
}

async function showLightboxItem() {
  const list = activeFilter === "favorites"
    ? photos.filter(photo => photo.favorite)
    : photos;

  if (!list.length) return;

  const photo = list[
    (lightboxIndex + list.length) % list.length
  ];

  try {
    $("lightboxImage").src =
      await signedPhotoUrl(photo.storage_path);

  } catch (error) {
    console.error("Erro ao abrir foto:", error);
    toast("Não foi possível abrir a fotografia.");
  }

  $("lightboxCaption").textContent =
    photo.caption || "Um momento especial";
}

function closeLightbox() {
  $("lightbox").classList.add("hidden");
  $("lightboxImage").removeAttribute("src");
}

$("closeLightbox").addEventListener("click", closeLightbox);

$("lightbox").addEventListener("click", event => {
  if (event.target === $("lightbox")) {
    closeLightbox();
  }
});

$("prevPhoto").addEventListener("click", async () => {
  lightboxIndex--;
  await showLightboxItem();
});

$("nextPhoto").addEventListener("click", async () => {
  lightboxIndex++;
  await showLightboxItem();
});

document.addEventListener("keydown", async event => {
  if ($("lightbox").classList.contains("hidden")) return;

  if (event.key === "Escape") {
    closeLightbox();
  }

  if (event.key === "ArrowLeft") {
    lightboxIndex--;
    await showLightboxItem();
  }

  if (event.key === "ArrowRight") {
    lightboxIndex++;
    await showLightboxItem();
  }
});

// Recuperar sessão do usuário

if (supabase) {
  supabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error("Erro de sessão:", error);
      return;
    }

    if (data.session?.user) {
      setLoggedIn(data.session.user);
    }
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      setLoggedIn(session.user);
    } else {
      setLoggedOut();
    }
  });
}
