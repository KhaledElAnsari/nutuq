// Burger menu on narrow screens (the CSS shows the button below 560px). Opens and closes the header nav.
const header = document.querySelector("header.top");
const button = header?.querySelector(".menu-toggle");
if (button) {
  const set = (open) => { header.classList.toggle("open", open); button.setAttribute("aria-expanded", String(open)); };
  button.addEventListener("click", () => set(!header.classList.contains("open")));
  header.querySelector("nav").addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  document.addEventListener("click", (e) => { if (!header.contains(e.target)) set(false); });
}
