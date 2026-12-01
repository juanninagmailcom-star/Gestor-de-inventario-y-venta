const WHATSAPP = "59170000000"; // cambia por el número real (código de país + número)
const STORAGE_KEY = "emporio-cart";

const root = document.documentElement;
const toggle = document.getElementById("themeToggle");
const menu = document.getElementById("menu");
const searchInput = document.getElementById("searchInput");
const cartCount = document.getElementById("cartCount");
const cartButton = cartCount.closest("button");
const emptyMessage = document.getElementById("emptyMessage");
const cards = document.querySelectorAll(".card");
const addButtons = document.querySelectorAll(".product .card__button");

/* ---------- Tema ---------- */

function isDark() {
  return root.dataset.theme === "dark";
}

function updateLabel() {
  toggle.textContent = isDark() ? "Modo claro" : "Modo oscuro";
}

function clean(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const saved = localStorage.getItem("theme");
if (saved) {
  root.dataset.theme = saved;
}
updateLabel();

toggle.addEventListener("click", function () {
  root.dataset.theme = isDark() ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
  updateLabel();
});

/* ---------- Menú y buscador ---------- */

menu.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", function () {
    menu.classList.remove("header__menu--open");
  });
});

searchInput.addEventListener("input", function () {
  const term = clean(searchInput.value.trim());
  let visible = 0;

  cards.forEach(function (card) {
    const title = card.querySelector(".card__title").textContent;
    const text = card.querySelector(".card__text").textContent;
    const match = clean(title + " " + text).includes(term);
    card.classList.toggle("card--hidden", !match);
    if (match) {
      visible++;
    }
  });

  emptyMessage.hidden = visible > 0;
});

/* ---------- Carrito ---------- */

function loadCart() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (error) {
    /* si no se puede guardar, el carrito sigue funcionando en memoria */
  }
}

function money(value) {
  return "Bs. " + (Number.isInteger(value) ? value : value.toFixed(2));
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

let cart = loadCart();

/* Panel lateral del carrito (se crea desde aquí, no hace falta tocar el HTML) */
const overlay = el("div", "cart__overlay");
const panel = el("aside", "cart");
panel.setAttribute("aria-label", "Carrito de compras");

const head = el("div", "cart__head");
head.appendChild(el("h2", "cart__title", "Tu carrito"));
const closeButton = el("button", "cart__close", "✕");
closeButton.type = "button";
closeButton.setAttribute("aria-label", "Cerrar carrito");
head.appendChild(closeButton);

const list = el("div", "cart__list");

const foot = el("div", "cart__foot");
const totalRow = el("div", "cart__total");
totalRow.appendChild(el("span", "", "Total"));
const totalValue = el("span", "", "Bs. 0");
totalRow.appendChild(totalValue);
const sendButton = el("button", "button button--primary cart__send", "Enviar pedido por WhatsApp");
sendButton.type = "button";
const clearButton = el("button", "cart__clear", "Vaciar carrito");
clearButton.type = "button";
foot.append(totalRow, sendButton, clearButton);

panel.append(head, list, foot);
document.body.append(overlay, panel);

function openCart() {
  panel.classList.add("cart--open");
  overlay.classList.add("cart__overlay--open");
}

function closeCart() {
  panel.classList.remove("cart--open");
  overlay.classList.remove("cart__overlay--open");
}

function render() {
  const units = cart.reduce(function (sum, item) {
    return sum + item.qty;
  }, 0);
  const total = cart.reduce(function (sum, item) {
    return sum + item.price * item.qty;
  }, 0);

  cartCount.textContent = units;
  totalValue.textContent = money(total);
  foot.hidden = cart.length === 0;
  list.replaceChildren();

  if (cart.length === 0) {
    list.appendChild(el("p", "cart__empty", "Tu carrito está vacío."));
    return;
  }

  cart.forEach(function (item, index) {
    const row = el("div", "cart__item");

    const info = el("div");
    info.appendChild(el("div", "cart__name", item.name));
    info.appendChild(el("div", "cart__unit", money(item.price) + " c/u"));

    const subtotal = el("div", "cart__subtotal", money(item.price * item.qty));

    const qty = el("div", "cart__qty");
    const minus = el("button", "cart__qty-btn", "−");
    minus.type = "button";
    minus.dataset.action = "minus";
    minus.dataset.index = index;
    minus.setAttribute("aria-label", "Quitar una unidad");
    const value = el("span", "cart__qty-value", item.qty);
    const plus = el("button", "cart__qty-btn", "+");
    plus.type = "button";
    plus.dataset.action = "plus";
    plus.dataset.index = index;
    plus.setAttribute("aria-label", "Agregar una unidad");
    qty.append(minus, value, plus);

    const remove = el("button", "cart__remove", "Quitar");
    remove.type = "button";
    remove.dataset.action = "remove";
    remove.dataset.index = index;

    row.append(info, subtotal, qty, remove);
    list.appendChild(row);
  });
}

function addToCart(name, price) {
  const existing = cart.find(function (item) {
    return item.name === name;
  });
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ name: name, price: price, qty: 1 });
  }
  saveCart();
  render();

  cartCount.classList.remove("header__badge--bump");
  void cartCount.offsetWidth; /* reinicia la animación */
  cartCount.classList.add("header__badge--bump");
}

function buildMessage() {
  const lines = cart.map(function (item) {
    return "• " + item.qty + " x " + item.name + " — " + money(item.price * item.qty);
  });
  const total = cart.reduce(function (sum, item) {
    return sum + item.price * item.qty;
  }, 0);
  return "Hola Emporio, quiero hacer este pedido:\n\n" + lines.join("\n") + "\n\nTotal: " + money(total);
}

/* Botones "Agregar al carrito" de cada producto */
addButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    const product = button.closest(".product");
    const name = product.querySelector(".product__name").textContent.trim();
    const price = parseFloat(
      product.querySelector(".product__price").textContent.replace(/[^\d.,]/g, "").replace(",", ".")
    );
    if (isNaN(price)) {
      return;
    }

    addToCart(name, price);

    button.textContent = "Agregado ✓";
    button.classList.add("card__button--added");
    setTimeout(function () {
      button.textContent = "Agregar al carrito";
      button.classList.remove("card__button--added");
    }, 1000);
  });
});

/* Cantidades y quitar (delegación de eventos) */
list.addEventListener("click", function (event) {
  const target = event.target.closest("button");
  if (!target) {
    return;
  }
  const index = Number(target.dataset.index);
  const item = cart[index];
  if (!item) {
    return;
  }

  if (target.dataset.action === "plus") {
    item.qty++;
  } else if (target.dataset.action === "minus") {
    item.qty--;
    if (item.qty <= 0) {
      cart.splice(index, 1);
    }
  } else if (target.dataset.action === "remove") {
    cart.splice(index, 1);
  }

  saveCart();
  render();
});

clearButton.addEventListener("click", function () {
  cart = [];
  saveCart();
  render();
});

sendButton.addEventListener("click", function () {
  if (cart.length === 0) {
    return;
  }
  const url = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(buildMessage());
  window.open(url, "_blank", "noopener");
});

cartButton.addEventListener("click", openCart);
closeButton.addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeCart();
  }
});

render();