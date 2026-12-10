/* Tema claro/escuro: aplica antes de a página aparecer e guarda a escolha. */
"use strict";

(() => {
  const salvo = localStorage.getItem("tema");
  const escuro = salvo ? salvo === "escuro" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-bs-theme", escuro ? "dark" : "light");

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("tema").addEventListener("click", () => {
      const novo = document.documentElement.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-bs-theme", novo);
      localStorage.setItem("tema", novo === "dark" ? "escuro" : "claro");
    });
  });
})();
