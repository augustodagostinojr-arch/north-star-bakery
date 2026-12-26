"use strict";

const byId = id => document.getElementById(id);
const form = document.querySelector("form");
const box = { size: 6, price: 8 };
const defaults = { guests: 6, portion: 1 };
const choices = ["guests", "portion"];
const fields = ["name", "email", "request", "pickup", "details"];
const key = "northStar.cookiePlan.v1";
const memory = byId("memory");
let previousLine = "";

function getPlan() {
  const guests = Number(byId("guests").value);
  const portion = Number(byId("portion").value);
  if (!Number.isInteger(guests) || guests < 1 || guests > 120 ||
      ![1, 2, 3].includes(portion)) return null;
  const needed = guests * portion;
  const boxes = Math.ceil(needed / box.size);
  const count = boxes * box.size;
  return { guests, portion, boxes, count, extra: count - needed, cost: boxes * box.price };
}

function updatePlan(save = false) {
  const plan = getPlan();
  const result = byId("estimate");
  byId("use").disabled = !plan;
  byId("guests").setAttribute("aria-invalid", String(!plan));
  if (!plan) {
    result.textContent = "Enter a whole number from 1 to 120.";
    memory.textContent = "";
    return;
  }
  const total = document.createElement("strong");
  total.textContent = plan.boxes + (plan.boxes === 1 ? " box" : " boxes") + " · $" + plan.cost;
  result.replaceChildren(total, plan.count + " cookies · " + plan.extra + " extra");
  if (save) {
    try {
      localStorage.setItem(key, JSON.stringify({ guests: plan.guests, portion: plan.portion }));
      memory.textContent = "Saved in this browser.";
    } catch {
      memory.textContent = "Storage unavailable. You can still use this estimate.";
    }
  }
}

function loadPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Number.isInteger(saved.guests) && saved.guests >= 1 &&
        saved.guests <= 120 && [1, 2, 3].includes(saved.portion)) {
      choices.forEach(id => byId(id).value = saved[id]);
      memory.textContent = "Restored your saved plan from this browser.";
    }
  } catch {
    memory.textContent = "Using the starting quantities.";
  }
  updatePlan();
}

function resetPlan() {
  choices.forEach(id => byId(id).value = defaults[id]);
  try {
    localStorage.removeItem(key);
    memory.textContent = "Saved plan cleared.";
  } catch {
    memory.textContent = "Reset for this visit only.";
  }
  updatePlan();
}

function addPlan() {
  const plan = getPlan();
  if (!plan) return;
  const details = byId("details");
  const line = plan.boxes + (plan.boxes === 1 ? " cookie box" : " cookie boxes") +
    " (" + plan.count + " cookies, $" + plan.cost + ")";
  const lines = details.value.split("\n").filter(item => item !== previousLine && item !== line);
  const next = [line, ...lines].join("\n").trimEnd();
  if (next.length > details.maxLength) {
    memory.textContent = "Shorten the order notes to make room for the estimate.";
    return;
  }
  previousLine = line;
  byId("request").value = "order";
  details.value = next;
  clearReview();
  ["request", "details"].forEach(validate);
  byId("pickup").focus();
}

function messageFor(id) {
  const input = byId(id);
  const value = input.value.trim();
  if (id === "name" && !value) return "Enter your name so we know who is picking up.";
  if (id === "email" && (!value || input.validity.typeMismatch || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)))
    return "Enter a complete email address, such as pat@example.com.";
  if (id === "request" && !value) return "Choose Preorder or General question.";
  if (id === "pickup" && byId("request").value === "order") {
    if (!value) return "Choose a pickup date for your preorder.";
    const date = new Date(value + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return "Choose today or a future date.";
    if (date.getDay() === 1) return "We're closed Mondays. Choose Tuesday through Sunday.";
  }
  if (id === "details" && value.length < 5) return "Use at least 5 characters to describe your request.";
  return "";
}

function validate(id) {
  const message = messageFor(id);
  byId(id + "-error").textContent = message;
  byId(id).setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}

function clearReview() {
  byId("review").hidden = true;
}

function reviewRequest(event) {
  event.preventDefault();
  clearReview();
  const errors = fields.filter(id => !validate(id));
  if (errors.length) {
    byId(errors[0]).focus();
    return;
  }
  const order = byId("request").value === "order";
  const allergy = byId("allergy").value.trim();
  byId("summary").textContent = [
    order ? "Pickup: " + byId("pickup").value : "General question",
    byId("name").value.trim() + " · " + byId("email").value.trim(),
    byId("details").value.trim(),
    allergy ? "Allergy notes: " + allergy : ""
  ].join("\n");
  byId("review").hidden = false;
  byId("review").focus();
}

fields.forEach(id => {
  const input = byId(id);
  const error = document.createElement("span");
  error.id = id + "-error";
  error.className = "error";
  error.setAttribute("aria-live", "polite");
  input.after(error);
  input.setAttribute("aria-describedby", error.id);
  input.addEventListener("input", () => {
    if (error.textContent) validate(id);
    if (id === "request") validate("pickup");
  });
});
form.noValidate = true;
form.addEventListener("submit", reviewRequest);
form.addEventListener("input", clearReview);
choices.forEach(id => byId(id).addEventListener("input", () => updatePlan(true)));
byId("reset").addEventListener("click", resetPlan);
byId("use").addEventListener("click", addPlan);
byId("planner").hidden = false;
loadPlan();
