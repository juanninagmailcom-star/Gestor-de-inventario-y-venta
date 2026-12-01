const root = document.documentElement;
const toggle = document.getElementById("themeToggle");
const burger = document.getElementById("burger");
const menu = document.getElementById("menu");
const searchInput = document.getElementById("searchInput");
const cartCount = document.getElementById("cartCount");
const emptyMessage = document.getElementById("emptyMessage");
const cards = document.querySelectorAll(".card");
const addButtons = document.querySelectorAll(".card__button");
let total = 0;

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

burger.addEventListener("click", function () {
  menu.classList.toggle("header__menu--open");
});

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

addButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    total++;
    cartCount.textContent = total;
  });
});
