const $ = (id) => document.getElementById(id);
const toggle = $("languageToggle"), form = $("bookingForm"), toast = $("toast");
const pickup = $("pickup"), destination = $("destination"), when = $("when"), rideTime = $("rideTime");
let language = "en", request = null, toastTimer;

// Storage can be blocked (private mode), so never let it break the page.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} }
};
const text = (en, ml) => (language === "en" ? en : ml);

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4000);
}

function renderRequest() {
  if (!request) return;
  const time = request.time
    ? new Date(request.time).toLocaleString(language === "ml" ? "ml-IN" : "en-IN", { dateStyle: "medium", timeStyle: "short" })
    : text("Now", "ഇപ്പോൾ");
  const message = text("Hello, I need an auto.", "നമസ്കാരം, എനിക്ക് ഒരു ഓട്ടോ വേണം.") + "\n" +
    `${text("District", "ജില്ല")}: ${districtName(request.district)}\n${text("From", "എവിടെ നിന്ന്")}: ${request.from}\n${text("To", "എവിടേക്ക്")}: ${request.to}\n` +
    `${text("When", "സമയം")}: ${time}\n${text("Passengers", "യാത്രക്കാർ")}: ${request.passengers}`;
  $("summary").textContent = message;
  $("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(message);
}

function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.querySelectorAll("[data-en][data-ml]").forEach((el) => { el.innerHTML = el.dataset[next]; });
  document.querySelectorAll("[data-en-placeholder]").forEach((el) => {
    el.placeholder = el.dataset[next === "en" ? "enPlaceholder" : "mlPlaceholder"];
  });
  toggle.textContent = next === "en" ? "മലയാളം" : "English";
  store.set("language", next);
  renderRequest();
  renderTracker();
  renderLists();
}

function localNow() {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// Simulated progress: there is no real GPS without a backend.
let progress = 0, trackTimer;
function renderTracker() {
  $("liveLocation").href = "https://wa.me/?text=" + encodeURIComponent(text("Please share your live location here on WhatsApp.", "ദയവായി വാട്സ്ആപ്പിൽ ലൈവ് ലൊക്കേഷൻ പങ്കിടാമോ?"));
  $("auto").style.left = `${progress}%`;
  $("trackStatus").textContent = progress >= 100 ? text("Demo: auto has arrived at pickup.", "ഡെമോ: ഓട്ടോ എത്തി.")
    : progress < 20 ? text("Demo: driver accepted.", "ഡെമോ: ഡ്രൈവർ സ്വീകരിച്ചു.")
    : text(`Demo: on the way, about ${Math.ceil((100 - progress) / 20)} min.`, `ഡെമോ: വരുന്നു, ഏകദേശം ${Math.ceil((100 - progress) / 20)} മിനിറ്റ്.`);
}
function stopTracking() {
  clearInterval(trackTimer);
  progress = 0;
  $("tracker").hidden = true;
}
$("track").addEventListener("click", () => {
  stopTracking();
  $("tracker").hidden = false;
  renderTracker();
  trackTimer = setInterval(() => {
    progress += 5;
    renderTracker();
    if (progress >= 100) clearInterval(trackTimer);
  }, 1000);
});

// Any edit makes the prepared message out of date.
function clearResult() {
  request = null;
  $("result").hidden = true;
  stopTracking();
  renderLists();
  destination.setCustomValidity("");
  rideTime.setCustomValidity("");
}

toggle.addEventListener("click", () => setLanguage(language === "en" ? "ml" : "en"));
form.addEventListener("input", clearResult);
when.addEventListener("change", () => {
  const later = when.value === "later";
  $("timeField").hidden = !later;
  rideTime.required = later;
  rideTime.min = localNow();
  clearResult();
});
$("swap").addEventListener("click", () => {
  [pickup.value, destination.value] = [destination.value, pickup.value];
  clearResult();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearResult();
  const from = pickup.value.trim(), to = destination.value.trim();
  if (!from || !to) return showToast(text("Enter both locations.", "രണ്ട് സ്ഥലങ്ങളും നൽകൂ."));
  if (from.toLowerCase() === to.toLowerCase()) {
    destination.setCustomValidity(text("Drop must differ from pickup.", "രണ്ട് സ്ഥലങ്ങളും വ്യത്യസ്തമായിരിക്കണം."));
    return destination.reportValidity();
  }
  const later = when.value === "later";
  if (later && new Date(rideTime.value) < new Date()) {
    rideTime.setCustomValidity(text("Choose a future time.", "വരാനിരിക്കുന്ന സമയം തിരഞ്ഞെടുക്കൂ."));
    return rideTime.reportValidity();
  }
  request = { district: $("district").value, from, to, passengers: $("passengers").value, time: later ? rideTime.value : "" };
  store.set("pickup", from);
  store.set("destination", to);
  renderRequest();
  renderTracker();
  $("result").hidden = false;
  trips = [{ ...request, made: Date.now() }, ...trips].slice(0, 10);
  saveLists();
  $("result").scrollIntoView({ block: "nearest" });
});

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("summary").textContent);
    showToast(text("Message copied", "സന്ദേശം പകർത്തി"));
  } catch {
    showToast(text("Couldn't copy. Select the text instead.", "പകർത്താനായില്ല. ടെക്സ്റ്റ് സെലക്ട് ചെയ്യൂ."));
  }
});

// Saved lists live on this device only.
const load = (key) => { try { return JSON.parse(store.get(key)) || []; } catch { return []; } };
let drivers = load("drivers"), trips = load("trips");
const districtName = (value) => [...$("district").options].find((o) => o.value === value)?.textContent || value;
function el(tag, content, parent) {
  const node = document.createElement(tag);
  node.textContent = content;
  parent.append(node);
  return node;
}
function fill(list, items, empty, draw) {
  list.replaceChildren();
  if (!items.length) el("li", empty, list);
  items.forEach((item, i) => draw(item, el("li", "", list), i));
}
function renderLists() {
  fill($("driverList"), drivers, text("No drivers yet. Add one above.", "ഡ്രൈവർമാരെ ചേർത്തിട്ടില്ല. മുകളിൽ ചേർക്കൂ."), (d, row, i) => {
    el("strong", d.name, row);
    el("span", `${districtName(d.district)}, ${d.phone}`, row);
    el("a", text("Call", "വിളിക്കൂ"), row).href = `tel:+91${d.phone}`;
    const chat = el("a", "WhatsApp", row);
    chat.href = `https://wa.me/91${d.phone}` + (request ? "?text=" + encodeURIComponent($("summary").textContent) : "");
    chat.target = "_blank";
    chat.rel = "noopener";
    el("button", text("Remove", "നീക്കൂ"), row).onclick = () => { drivers.splice(i, 1); saveLists(); };
  });
  fill($("historyList"), trips, text("No requests yet.", "അഭ്യർത്ഥനകൾ ഇല്ല."), (t, row) => {
    el("strong", `${t.from} → ${t.to}`, row);
    el("span", `${districtName(t.district)}, ${new Date(t.made).toLocaleDateString("en-IN")}`, row);
    el("button", text("Use again", "വീണ്ടും"), row).onclick = () => {
      $("district").value = t.district;
      pickup.value = t.from;
      destination.value = t.to;
      clearResult();
      $("book").scrollIntoView();
    };
  });
  $("clearHistory").hidden = !trips.length;
}
function saveLists() {
  store.set("drivers", JSON.stringify(drivers));
  store.set("trips", JSON.stringify(trips));
  renderLists();
}
$("driverForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("dName").value.trim();
  if (!name) return;
  drivers.push({ name, phone: $("dPhone").value, district: $("dDistrict").value });
  event.target.reset();
  saveLists();
});
$("clearHistory").addEventListener("click", () => { trips = []; saveLists(); });

pickup.value = store.get("pickup") || "";
destination.value = store.get("destination") || "";
if (store.get("language") === "ml") setLanguage("ml");
else renderLists();
