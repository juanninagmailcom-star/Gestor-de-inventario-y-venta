const root = document.documentElement;
const toggle = document.getElementById("themeToggle");
const menu = document.getElementById("menu");

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const emptyMessage = document.getElementById("emptyMessage");
const items = document.querySelectorAll(".card, .product");
const groups = document.querySelectorAll(".products__group");
const products = document.querySelectorAll(".product");

const authModal = document.getElementById("authModal");
const authClose = document.getElementById("authClose");
const authTitle = document.getElementById("authTitle");
const authNotice = document.getElementById("authNotice");
const authButton = document.getElementById("authButton");
const userName = document.getElementById("userName");
const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginError = document.getElementById("loginError");
const registerForm = document.getElementById("registerForm");
const registerName = document.getElementById("registerName");
const registerEmail = document.getElementById("registerEmail");
const registerPassword = document.getElementById("registerPassword");
const registerConfirm = document.getElementById("registerConfirm");
const registerError = document.getElementById("registerError");
const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

const cartModal = document.getElementById("cartModal");
const cartClose = document.getElementById("cartClose");
const cartButton = document.getElementById("cartButton");
const cartCount = document.getElementById("cartCount");
const cartList = document.getElementById("cartList");
const cartFooter = document.getElementById("cartFooter");
const cartTotal = document.getElementById("cartTotal");
const cartClear = document.getElementById("cartClear");
const cartCheckout = document.getElementById("cartCheckout");

const WHATSAPP = "59170000000";
let cart = load("cart", []);
let openCartAfterLogin = false;

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function clean(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(number) {
  return "Bs. " + number.toFixed(2).replace(/\.00$/, "");
}

function isDark() {
  return root.dataset.theme === "dark";
}

function updateLabel() {
  toggle.textContent = isDark() ? "Modo claro" : "Modo oscuro";
}

const savedTheme = localStorage.getItem("theme");
if (savedTheme) {
  root.dataset.theme = savedTheme;
}
updateLabel();

toggle.addEventListener("click", function () {
  root.dataset.theme = isDark() ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
  updateLabel();
});

menu.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", function () {
    menu.classList.remove("header__menu--open");
  });
});

function itemText(item) {
  const title = item.querySelector(".card__title, .product__name").textContent;
  const text = item.querySelector(".card__text, .product__spec").textContent;
  const group = item.closest(".products__group");
  const groupName = group ? group.querySelector(".products__title").textContent : "";
  return clean(title + " " + text + " " + groupName);
}

function runSearch() {
  const rawTerm = searchInput.value.trim();
  const words = clean(rawTerm)
    .split(" ")
    .filter(Boolean)
    .map(function (word) {
      return word.replace(/s$/, "");
    });
  let visible = 0;

  items.forEach(function (item) {
    const text = itemText(item);
    const match = words.every(function (word) {
      return text.includes(word);
    });
    item.classList.toggle("card--hidden", !match);
    if (match) {
      visible++;
    }
  });

  groups.forEach(function (group) {
    group.hidden = !group.querySelector(".product:not(.card--hidden)");
  });

  emptyMessage.textContent = "No se encontraron productos para “" + rawTerm + "”.";
  emptyMessage.hidden = visible > 0;
  return visible;
}

searchInput.addEventListener("input", runSearch);

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (searchInput.value.trim() === "") {
    runSearch();
    return;
  }

  const visible = runSearch();
  const target =
    visible === 0
      ? emptyMessage
      : document.querySelector(".product:not(.card--hidden)") ||
        document.querySelector(".card:not(.card--hidden)");
  target.scrollIntoView({ behavior: "smooth", block: "center" });
});

async function findImage(query) {
  const cache = load("images", {});
  if (cache[query]) {
    return cache[query];
  }

  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=search&gsrnamespace=6&gsrlimit=6" +
    "&gsrsearch=" + encodeURIComponent(query + " filetype:bitmap") +
    "&prop=imageinfo&iiprop=url&iiurlwidth=400";

  const response = await fetch(url);
  const data = await response.json();
  if (!data.query) {
    return null;
  }

  const pages = Object.values(data.query.pages).sort(function (a, b) {
    return a.index - b.index;
  });
  const page = pages.find(function (item) {
    return item.imageinfo && item.imageinfo[0].thumburl;
  });
  if (!page) {
    return null;
  }

  const image = {
    src: page.imageinfo[0].thumburl,
    title: page.title.replace("File:", "").replace(/\.[^.]+$/, "")
  };
  cache[query] = image;
  save("images", cache);
  return image;
}

products.forEach(async function (product) {
  const placeholder = product.querySelector(".product__placeholder");
  const img = product.querySelector(".product__image");

  try {
    const image = await findImage(product.dataset.query);
    if (!image) {
      placeholder.textContent = "Sin imagen";
      return;
    }
    img.addEventListener("load", function () {
      img.hidden = false;
      placeholder.hidden = true;
    });
    img.addEventListener("error", function () {
      placeholder.textContent = "Sin imagen";
    });
    img.alt = product.querySelector(".product__name").textContent + " (" + image.title + ")";
    img.src = image.src;
  } catch (error) {
    placeholder.textContent = "Sin imagen";
  }
});

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validPassword(password) {
  return password.length >= 6 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

async function hashPassword(email, password) {
  const data = new TextEncoder().encode(email + ":" + password);
  const buffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buffer))
    .map(function (byte) {
      return byte.toString(16).padStart(2, "0");
    })
    .join("");
}

function currentUser() {
  const email = load("session", null);
  return load("users", []).find(function (user) {
    return user.email === email;
  }) || null;
}

function updateUserUI() {
  const user = currentUser();
  userName.hidden = !user;
  userName.textContent = user ? "Hola, " + user.name.split(" ")[0] : "";
  authButton.textContent = user ? "Salir" : "Ingresar";
}

function showMode(mode) {
  loginForm.hidden = mode !== "login";
  registerForm.hidden = mode !== "register";
  authTitle.textContent = mode === "login" ? "Ingresar" : "Crear cuenta";
  loginError.textContent = "";
  registerError.textContent = "";
}

function openAuth(mode, notice) {
  showMode(mode);
  authNotice.hidden = !notice;
  authNotice.textContent = notice || "";
  authModal.showModal();
}

function finishLogin() {
  updateUserUI();
  authModal.close();
  if (openCartAfterLogin) {
    openCartAfterLogin = false;
    openCart();
  }
}

authButton.addEventListener("click", function () {
  if (currentUser()) {
    localStorage.removeItem("session");
    updateUserUI();
  } else {
    openAuth("login");
  }
});

showRegister.addEventListener("click", function () {
  showMode("register");
});

showLogin.addEventListener("click", function () {
  showMode("login");
});

authClose.addEventListener("click", function () {
  openCartAfterLogin = false;
  authModal.close();
});

registerForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  registerError.textContent = "";

  const name = registerName.value.trim();
  const email = registerEmail.value.trim().toLowerCase();
  const password = registerPassword.value;
  const users = load("users", []);

  if (name.length < 2) {
    registerError.textContent = "Escribe tu nombre (mínimo 2 letras).";
  } else if (!validEmail(email)) {
    registerError.textContent = "Escribe un correo válido, por ejemplo nombre@correo.com.";
  } else if (!validPassword(password)) {
    registerError.textContent = "La contraseña debe tener mínimo 6 caracteres, con letras y números.";
  } else if (password !== registerConfirm.value) {
    registerError.textContent = "Las contraseñas no coinciden.";
  } else if (users.some(function (user) { return user.email === email; })) {
    registerError.textContent = "Ya existe una cuenta con ese correo. Ingresa con ella.";
  } else {
    try {
      const hash = await hashPassword(email, password);
      users.push({ name: name, email: email, hash: hash });
      save("users", users);
      save("session", email);
      registerForm.reset();
      finishLogin();
    } catch (error) {
      registerError.textContent = "No se pudo guardar la cuenta. Abre la página desde su enlace https.";
    }
  }
});

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  loginError.textContent = "";

  const email = loginEmail.value.trim().toLowerCase();
  const password = loginPassword.value;

  if (!validEmail(email) || password === "") {
    loginError.textContent = "Escribe tu correo y tu contraseña.";
    return;
  }

  try {
    const hash = await hashPassword(email, password);
    const user = load("users", []).find(function (item) {
      return item.email === email && item.hash === hash;
    });

    if (!user) {
      loginError.textContent = "Correo o contraseña incorrectos.";
      return;
    }

    save("session", email);
    loginForm.reset();
    finishLogin();
  } catch (error) {
    loginError.textContent = "No se pudo validar. Abre la página desde su enlace https.";
  }
});

function cartQuantity() {
  return cart.reduce(function (sum, item) {
    return sum + item.qty;
  }, 0);
}

function cartAmount() {
  return cart.reduce(function (sum, item) {
    return sum + item.price * item.qty;
  }, 0);
}

function renderCart() {
  cartCount.textContent = cartQuantity();

  if (cart.length === 0) {
    cartList.innerHTML = '<p class="cart__empty">Tu carrito está vacío.</p>';
    cartFooter.hidden = true;
    return;
  }

  cartList.innerHTML = cart
    .map(function (item, index) {
      return (
        '<div class="cart__item">' +
        '<div class="cart__info">' +
        '<strong class="cart__name">' + escapeHtml(item.name) + "</strong>" +
        '<span class="cart__price">' + money(item.price) + " c/u</span>" +
        "</div>" +
        '<div class="cart__qty">' +
        '<button class="cart__btn" type="button" data-action="minus" data-index="' + index + '" aria-label="Quitar uno">−</button>' +
        '<span class="cart__number">' + item.qty + "</span>" +
        '<button class="cart__btn" type="button" data-action="plus" data-index="' + index + '" aria-label="Agregar uno">+</button>' +
        "</div>" +
        '<strong class="cart__subtotal">' + money(item.price * item.qty) + "</strong>" +
        '<button class="cart__remove" type="button" data-action="remove" data-index="' + index + '" aria-label="Eliminar">✕</button>' +
        "</div>"
      );
    })
    .join("");

  cartTotal.textContent = money(cartAmount());
  cartFooter.hidden = false;
}

function saveCart() {
  save("cart", cart);
  renderCart();
}

function openCart() {
  renderCart();
  cartModal.showModal();
}

products.forEach(function (product) {
  const button = product.querySelector(".card__button");

  button.addEventListener("click", function () {
    const name = product.querySelector(".product__name").textContent;
    const price = parseFloat(product.querySelector(".product__price").textContent.match(/\d+(\.\d+)?/)[0]);
    const found = cart.find(function (item) {
      return item.name === name;
    });

    if (found) {
      found.qty++;
    } else {
      cart.push({ name: name, price: price, qty: 1 });
    }
    saveCart();

    button.textContent = "Agregado ✓";
    setTimeout(function () {
      button.textContent = "Agregar al carrito";
    }, 900);
  });
});

cartList.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const index = Number(button.dataset.index);
  const action = button.dataset.action;

  if (action === "plus") {
    cart[index].qty++;
  } else if (action === "minus") {
    cart[index].qty--;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    }
  } else {
    cart.splice(index, 1);
  }
  saveCart();
});

cartButton.addEventListener("click", openCart);

cartClose.addEventListener("click", function () {
  cartModal.close();
});

cartClear.addEventListener("click", function () {
  cart = [];
  saveCart();
});

cartCheckout.addEventListener("click", function () {
  const user = currentUser();

  if (!user) {
    cartModal.close();
    openCartAfterLogin = true;
    openAuth("login", "Inicia sesión o crea tu cuenta para finalizar tu compra.");
    return;
  }

  const lines = cart.map(function (item) {
    return "- " + item.qty + " x " + item.name + " (" + money(item.price * item.qty) + ")";
  });
  const message =
    "Hola, soy " + user.name + " (" + user.email + "). Quiero hacer este pedido:\n" +
    lines.join("\n") +
    "\nTotal: " + money(cartAmount());

  window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(message), "_blank");

  cart = [];
  saveCart();
  cartList.innerHTML = '<p class="cart__empty">¡Pedido enviado! Te responderemos por WhatsApp.</p>';
});

[authModal, cartModal].forEach(function (dialog) {
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) {
      openCartAfterLogin = false;
      dialog.close();
    }
  });
});

updateUserUI();
renderCart();