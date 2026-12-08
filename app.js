
// ==================================================
// NAVIDAD SECRETA 2026
// Conexión con Supabase
// PIN privado de 4 cifras
// ==================================================

const SUPABASE_URL = "https://kmgmdmzcyrvssfxxnpfs.supabase.co";
const PUBLISHABLE_KEY = "sb_publishable_tUfbr1SIu2Befc1KSKBDyw_J5GsDr1E";

const API_URL = `${SUPABASE_URL}/functions/v1/navidad-api`;

// ==================================================
// 1. ELEMENTOS HTML
// ==================================================

const registrationForm = document.getElementById("registrationForm");
const nameInput = document.getElementById("name");
const giftFields = document.getElementById("giftFields");
const addGiftButton = document.getElementById("addGift");
const message = document.getElementById("message");

const privateCode = document.getElementById("privateCode");
const revealButton = document.getElementById("reveal");
const result = document.getElementById("result");

// Configurar el campo para PIN de cuatro cifras
privateCode.type = "text";
privateCode.inputMode = "numeric";
privateCode.maxLength = 4;
privateCode.placeholder = "Ejemplo: 4821";
privateCode.autocomplete = "off";

// ==================================================
// 2. CONEXIÓN CON SUPABASE
// ==================================================

async function apiRequest(data, adminPassword = null) {
  const headers = {
    "Content-Type": "application/json",
    "apikey": PUBLISHABLE_KEY
  };

  if (adminPassword) {
    headers["x-admin-password"] = adminPassword;
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(data)
  });

  let responseData;

  try {
    responseData = await response.json();
  } catch {
    throw new Error("No se recibió una respuesta válida del servidor.");
  }

  if (!response.ok) {
    throw new Error(responseData.error || "Ocurrió un error.");
  }

  return responseData;
}

// ==================================================
// 3. MENSAJES
// ==================================================

function showMessage(text, type = "info") {
  message.textContent = text;
  message.className = type;
}

// ==================================================
// 4. AGREGAR REGALOS
// ==================================================

function createGiftField(number) {
  const container = document.createElement("div");
  container.className = "gift";

  const label = document.createElement("label");
  label.textContent = `Regalo ${number}`;

  const description = document.createElement("input");
  description.type = "text";
  description.placeholder = "Nombre del regalo";
  description.maxLength = 200;
  description.required = true;

  const notes = document.createElement("textarea");
  notes.placeholder = "Descripción, talla, color...";
  notes.maxLength = 500;

  const image = document.createElement("input");
  image.type = "url";
  image.placeholder = "Enlace de una foto (opcional)";

  const imageLabel = document.createElement("small");
  imageLabel.textContent =
    "Puedes agregar un enlace público de imagen.";

  container.append(label, description, notes, image, imageLabel);

  return container;
}

addGiftButton.addEventListener("click", () => {
  const currentGifts = giftFields.querySelectorAll(".gift").length;

  if (currentGifts >= 4) {
    showMessage("Puedes registrar máximo 4 regalos.", "error");
    return;
  }

  giftFields.appendChild(createGiftField(currentGifts + 1));
});

// ==================================================
// 5. REGISTRO DE PARTICIPANTES
// ==================================================

registrationForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const giftContainers = [...giftFields.querySelectorAll(".gift")];

  if (!name) {
    showMessage("Escribe tu nombre.", "error");
    return;
  }

  if (giftContainers.length < 1 || giftContainers.length > 4) {
    showMessage("Debes agregar entre 1 y 4 regalos.", "error");
    return;
  }

  const gifts = [];

  for (const container of giftContainers) {
    const inputs = container.querySelectorAll("input");
    const notes = container.querySelector("textarea");

    const description = inputs[0].value.trim();
    const imageUrl = inputs[1]?.type === "url"
      ? inputs[1].value.trim()
      : "";

    if (!description) {
      showMessage("Completa el nombre de todos tus regalos.", "error");
      return;
    }

    if (imageUrl) {
      try {
        const parsed = new URL(imageUrl);

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error();
        }
      } catch {
        showMessage("Revisa el enlace de una de tus imágenes.", "error");
        return;
      }
    }

    gifts.push({
      description,
      notes: notes.value.trim(),
      image_url: imageUrl || null
    });
  }

  showMessage("Guardando tu registro...", "info");

  const submitButton = registrationForm.querySelector(
    'button[type="submit"]'
  );

  submitButton.disabled = true;

  try {
    const data = await apiRequest({
      action: "register",
      name,
      gifts
    });

    if (!data.private_code || !/^\d{4}$/.test(data.private_code)) {
      throw new Error(
        "El registro se guardó, pero el servidor no devolvió un PIN válido. Contacta al administrador antes de volver a registrarte."
      );
    }

    result.textContent = "";

    const title = document.createElement("h3");
    title.textContent = "¡Registro completado! 🎄";

    const explanation = document.createElement("p");
    explanation.textContent =
      "Este es tu PIN privado de cuatro cifras. Guárdalo: lo necesitarás para descubrir a quién debes regalar.";

    const code = document.createElement("p");
    code.textContent = data.private_code;
    code.style.fontSize = "2rem";
    code.style.letterSpacing = "8px";
    code.style.fontWeight = "bold";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copiar mi PIN";

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(data.private_code);
        copyButton.textContent = "¡PIN copiado!";
      } catch {
        alert("Tu PIN es: " + data.private_code);
      }
    });

    result.append(title, explanation, code, copyButton);

    showMessage(
      "¡Ya estás participando! Guarda muy bien tu PIN.",
      "success"
    );

    registrationForm.reset();
    giftFields.innerHTML = "";
    giftFields.appendChild(createGiftField(1));

  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    submitButton.disabled = false;
  }
});

// ==================================================
// 6. DESCUBRIR MI AMIGO SECRETO
// ==================================================

revealButton.addEventListener("click", async () => {
  const code = privateCode.value.trim();

  if (!/^\d{4}$/.test(code)) {
    result.textContent =
      "Escribe tu PIN privado de exactamente cuatro cifras.";
    return;
  }

  result.textContent = "Consultando tu sorpresa... 🎁";
  revealButton.disabled = true;

  try {
    const data = await apiRequest({
      action: "my-result",
      private_code: code
    });

    result.textContent = "";

    if (!data.draw_completed) {
      result.textContent =
        "Todavía no se ha realizado el sorteo. ¡Vuelve pronto!";
      return;
    }

    if (!data.recipient) {
      throw new Error("No se encontró la información de tu amigo secreto.");
    }

    const title = document.createElement("h2");
    title.textContent = "¡Tu amigo secreto es...!";

    const recipientName = document.createElement("h3");
    recipientName.textContent = data.recipient.name;

    const giftsTitle = document.createElement("h3");
    giftsTitle.textContent = "Su lista de deseos 🎁";

    result.append(title, recipientName, giftsTitle);

    const recipientGifts = data.recipient.gifts || [];

    if (recipientGifts.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "Esta persona todavía no agregó regalos.";
      result.appendChild(empty);
    }

    recipientGifts.forEach((gift) => {
      const item = document.createElement("div");
      item.className = "gift-result";

      const giftName = document.createElement("h4");
      giftName.textContent = gift.description;
      item.appendChild(giftName);

      if (gift.notes) {
        const notes = document.createElement("p");
        notes.textContent = gift.notes;
        item.appendChild(notes);
      }

      if (gift.image_url) {
        const image = document.createElement("img");
        image.src = gift.image_url;
        image.alt = gift.description;
        image.style.maxWidth = "180px";
        image.style.display = "block";
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        item.appendChild(image);
      }

      result.appendChild(item);
    });

  } catch (error) {
    result.textContent = error.message;
  } finally {
    revealButton.disabled = false;
  }
});

// ==================================================
// 7. PANEL DE ADMINISTRACIÓN
// ==================================================

const adminPanel = document.createElement("section");
adminPanel.className = "panel";

adminPanel.innerHTML = `
  <h2>🔐 Administración</h2>
  <p>Panel privado para gestionar el sorteo.</p>

  <button type="button" id="adminOpen" class="secondary">
    Abrir inscripciones
  </button>

  <button type="button" id="adminClose" class="secondary">
    Cerrar inscripciones
  </button>

  <button type="button" id="adminDraw" class="primary">
    Realizar sorteo
  </button>

  <p id="adminMessage" aria-live="polite"></p>
`;

document.querySelector("main").insertBefore(
  adminPanel,
  document.querySelector("footer")
);

const adminMessage = document.getElementById("adminMessage");

async function adminAction(operation) {
  const password = prompt(
    "Introduce la contraseña de administración:"
  );

  if (password === null || password.length === 0) {
    return;
  }

  if (operation === "draw") {
    const confirmed = confirm(
      "¿Confirmas el sorteo? Las inscripciones deben estar cerradas y debe haber exactamente 6 participantes. Esta acción no se puede deshacer."
    );

    if (!confirmed) return;
  }

  adminMessage.textContent = "Procesando...";

  try {
    const data = await apiRequest({
      action: "admin",
      operation
    }, password);

    adminMessage.textContent = data.message;

    if (operation === "open" || operation === "close" || operation === "draw") {
      await checkStatus();
    }

  } catch (error) {
    adminMessage.textContent = error.message;
  }
}

document.getElementById("adminOpen").addEventListener("click", () => {
  adminAction("open");
});

document.getElementById("adminClose").addEventListener("click", () => {
  adminAction("close");
});

document.getElementById("adminDraw").addEventListener("click", () => {
  adminAction("draw");
});

// ==================================================
// 8. ESTADO DE LAS INSCRIPCIONES
// ==================================================

async function checkStatus() {
  try {
    const data = await apiRequest({ action: "status" });

    let status = document.getElementById("registrationStatus");

    if (!status) {
      status = document.createElement("p");
      status.id = "registrationStatus";
      document.querySelector(".welcome").appendChild(status);
    }

    status.textContent = data.draw_completed
      ? "🎁 ¡El sorteo ya fue realizado!"
      : data.registration_open
        ? "🎄 ¡Inscripciones abiertas!"
        : "🔒 Inscripciones cerradas.";

    const registrationDisabled =
      !data.registration_open || data.draw_completed;

    registrationForm.querySelectorAll("input, textarea, button")
      .forEach((element) => {
        element.disabled = registrationDisabled;
      });

    addGiftButton.disabled = registrationDisabled;

  } catch (error) {
    showMessage(
      "No se pudo consultar el estado de las inscripciones. " +
      error.message,
      "error"
    );
  }
}

// ==================================================
// 9. INICIAR LA PÁGINA
// ==================================================

checkStatus();
