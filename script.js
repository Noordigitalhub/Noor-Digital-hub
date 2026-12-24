"use strict";

const STORAGE = {
  projects: "noorProjects",
  history: "noorHistory",
  settings: "noorSettings",
  inquiries: "noorInquiries"
};

const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");
const sidebar = document.getElementById("sidebar");
const toast = document.getElementById("toast");

function readStore(key, fallback = []) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function getProjects() { return readStore(STORAGE.projects, []); }
function getHistory() { return readStore(STORAGE.history, []); }

function navigate(pageId) {
  const target = document.getElementById(`page-${pageId}`);
  if (!target) return;
  pages.forEach(page => page.classList.toggle("active", page === target));
  navLinks.forEach(link => link.classList.toggle("active", link.dataset.page === pageId));
  sidebar.classList.remove("open");
  history.replaceState(null, "", `#${pageId}`);
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (pageId === "projects") renderProjects();
  if (pageId === "history") renderHistory();
}

navLinks.forEach(link => link.addEventListener("click", () => navigate(link.dataset.page)));
document.querySelectorAll("[data-go]").forEach(el => el.addEventListener("click", () => navigate(el.dataset.go)));
document.getElementById("menuBtn").addEventListener("click", () => sidebar.classList.toggle("open"));

document.querySelectorAll("main").forEach(() => {});

window.addEventListener("hashchange", () => {
  const pageId = location.hash.slice(1);
  if (pageId) navigate(pageId);
});

function addHistory(action, detail = "") {
  const items = getHistory();
  items.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), action, detail, createdAt: new Date().toISOString() });
  writeStore(STORAGE.history, items.slice(0, 40));
}

function saveProject(type, name, content) {
  if (!content || !content.trim()) {
    showToast("Generate a result before saving.");
    return;
  }
  const projects = getProjects();
  projects.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    type,
    name,
    content,
    createdAt: new Date().toISOString()
  });
  writeStore(STORAGE.projects, projects);
  addHistory("Project saved", `${type} — ${name}`);
  updateProjectCount();
  showToast("Saved to My Projects.");
}

document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", async () => {
    const output = document.querySelector(button.dataset.copy);
    if (!output || !output.value.trim()) { showToast("Nothing to copy yet."); return; }
    try {
      await navigator.clipboard.writeText(output.value);
      showToast("Copied to clipboard.");
      addHistory("Prompt copied", output.value.slice(0, 80));
    } catch (_) {
      output.select();
      document.execCommand("copy");
      showToast("Copied to clipboard.");
    }
  });
});

document.querySelectorAll("[data-save]").forEach(button => {
  button.addEventListener("click", () => {
    const output = document.querySelector(button.dataset.output);
    saveProject(button.dataset.save, button.dataset.save, output ? output.value : "");
  });
});

function bindForm(formId, outputId, builder, historyName) {
  const form = document.getElementById(formId);
  const output = document.getElementById(outputId);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const result = builder(data);
    output.value = result;
    addHistory(historyName, result.slice(0, 100));
    output.scrollIntoView({ block: "nearest", behavior: "smooth" });
    showToast("Prompt generated.");
  });
}

bindForm("imageForm", "imageOutput", data => `SUBJECT\n${data.subject}\n\nSTYLE\n${data.style}, premium AI-generated visual\n\nLIGHTING\n${data.lighting}\n\nBACKGROUND\n${data.background || "Clean, intentional environment"}\n\nCOMPOSITION\n${data.composition}\n\nADDITIONAL DETAILS\n${data.details || "High detail, refined textures, balanced color palette"}\n\nQUALITY\nUltra-high resolution, crisp focus, polished commercial finish, no distortion, no text, no watermark.`, "Image prompt generated");

bindForm("videoForm", "videoOutput", data => `VIDEO CONCEPT\n${data.concept}\n\nFORMAT\n${data.duration} | ${data.tone} visual tone\n\nSCENE PLAN\nCreate ${data.scenes} distinct scenes with a strong narrative arc:\n1. Immediate visual hook\n2. Establish context and product or idea\n3. Reveal key benefit or story moment\n4. Emotional or visual climax\n5. Clear final brand message\n\nCAMERA DIRECTION\n${data.camera}; smooth motion; intentional transitions; consistent subject framing.\n\nVOICEOVER\n${data.voiceover || "Write a natural, concise voiceover that builds curiosity and ends with a strong call to action."}\n\nPRODUCTION NOTES\nPremium color grading, coherent pacing, realistic motion, polished sound design, no on-screen text errors.`, "Video prompt generated");

bindForm("promptForm", "promptOutput", data => `ROLE\nAct as a senior ${data.type.toLowerCase()} specialist with exceptional creative judgment.\n\nOBJECTIVE\n${data.instruction}\n\nTARGET AUDIENCE\n${data.audience || "The intended audience for this project"}\n\nTONE AND STYLE\n${data.tone}; clear, original, emotionally engaging and highly polished.\n\nLANGUAGE\nRespond in ${data.language}.\n\nREQUIREMENTS\n- Translate the objective into a complete and practical result\n- Maintain accuracy and avoid generic filler\n- Organize the response with clear headings\n- Include concrete details, strong structure and useful recommendations\n- Preserve a consistent premium brand voice\n\nDELIVERABLE\nProduce the strongest possible version, including rationale for key creative decisions where useful.`, "Master prompt generated");

bindForm("agentForm", "agentOutput", data => `AGENT NAME\n${data.name}\n\nROLE\n${data.role}\n\nSYSTEM INSTRUCTIONS\n${data.instructions}\n\nRESPONSE STYLE\n${data.style}\n\nAVAILABLE WORKSPACE\nPrimary tool: ${data.tools}\n\nBEHAVIOR RULES\n- Ask clarifying questions only when essential\n- State assumptions explicitly\n- Deliver structured, accurate and actionable responses\n- Never claim to perform unavailable external actions\n- Preserve the user's goals and brand voice\n\nSUCCESS STANDARD\nThe agent should complete the task with clarity, consistency and premium quality.`, "AI agent brief created");

bindForm("websiteForm", "websiteOutput", data => `PROJECT\n${data.business}\n\nWEBSITE TYPE\n${data.type}\n\nVISUAL DIRECTION\n${data.style}; premium 3D-inspired or modern interface; strong hierarchy; accessible typography; responsive desktop, tablet and mobile layouts.\n\nINFORMATION ARCHITECTURE\n${data.pages || "Home, About, Services, Portfolio or Products, Testimonials, Contact"}\n\nBRAND NOTES\n${data.notes || "Professional, memorable and conversion-focused"}\n\nBUILD REQUIREMENTS\n- Clear navigation and compelling hero section\n- Consistent visual language and reusable components\n- SEO-friendly page structure and metadata\n- Fast-loading, responsive, accessible implementation\n- Strong calls to action and polished interaction states\n\nRECOMMENDED SECTIONS\nHeader, hero, value proposition, services or products, social proof, process, featured work, FAQ and contact.`, "Website brief created");

bindForm("appForm", "appOutput", data => `ANDROID APP CONCEPT\n${data.concept}\n\nCATEGORY\n${data.category}\n\nDESIGN THEME\n${data.theme || "Modern, clear and premium"}\n\nCORE FEATURES\n${data.features || "Onboarding, dashboard, profile, notifications and settings"}\n\nPRODUCT REQUIREMENTS\n- Material-inspired responsive interface\n- Intuitive navigation and accessible components\n- Offline-safe loading and clear error states\n- Secure account and data practices\n- Scalable architecture for future features\n\nMVP SCREEN FLOW\nSplash/onboarding → Sign in → Dashboard → Core feature flow → History or profile → Settings.\n\nSUCCESS METRICS\nActivation, task completion, retention, performance and user satisfaction.`, "Android app brief created");

bindForm("ugcForm", "ugcOutput", data => `UGC AD CONCEPT\nProduct or service: ${data.product}\n\nCREATOR STYLE\n${data.creator}\n\nHOOK STRUCTURE\n${data.hook}\n\nTARGET AUDIENCE\n${data.audience || "The core customer segment"}\n\nSCRIPT FORMAT\n0–3 seconds: Pattern interrupt and authentic hook\n3–8 seconds: Introduce a relatable problem or desire\n8–18 seconds: Demonstrate the product and reveal key benefit\n18–25 seconds: Add social proof or practical detail\n25–30 seconds: Strong call to action — ${data.cta || "Learn more or shop now"}\n\nDIRECTION\nNatural delivery, believable reactions, close-up demonstrations, bright practical lighting, minimal overproduction and no exaggerated claims.\n\nON-SCREEN TEXT\nUse short benefit-led captions that match the spoken message.`, "UGC ad created");

bindForm("contentForm", "contentOutput", data => `CAMPAIGN BRIEF\nTopic: ${data.topic}\n\nFORMAT\n${data.format}\n\nPRIMARY AUDIENCE\n${data.audience || "The core target audience"}\n\nOBJECTIVE\n${data.goal}\n\nVOICE\n${data.voice}\n\nCONTENT PILLARS\n1. Problem or audience insight\n2. Educational value\n3. Brand or product proof\n4. Emotional story\n5. Clear next action\n\nPROPOSED DELIVERABLES\n- Primary campaign message\n- Supporting headline options\n- Core narrative outline\n- Platform-specific adaptation\n- Call-to-action variants\n- Suggested publishing cadence\n\nQUALITY STANDARD\nOriginal, specific, human and consistent; avoid unsupported claims and vague filler.`, "Content plan created");

bindForm("youtubeForm", "youtubeOutput", data => `TITLE OPTIONS\n1. ${data.topic}: The Complete ${data.format} Guide\n2. How to Master ${data.topic} in 2026\n3. ${data.topic} — What Everyone Should Know\n\nDESCRIPTION\nIn this ${data.format.toLowerCase()} video, discover a clear and practical look at ${data.topic}. Designed for ${data.audience || "viewers interested in the subject"}, the video explains the essential ideas, common mistakes and actionable next steps.\n\nWHAT YOU'LL LEARN\n• The key fundamentals\n• A clear step-by-step approach\n• Practical examples and expert insights\n• Common pitfalls to avoid\n\nCALL TO ACTION\n${data.cta || "Subscribe for more useful creative and business content"}.\n\nHASHTAG SUGGESTIONS\n#YouTube #${data.topic.replace(/[^a-z0-Z0-9 ]/g, "").split(" ").slice(0, 3).join("")} #Learn #Guide\n\nPUBLISHING NOTES\nUse a high-energy hook in the first 10 seconds and provide an honest, useful takeaway.`, "YouTube package created");

bindForm("facebookForm", "facebookOutput", data => `DRAFT\n${data.purpose}\n\nHOOK\nStart with a clear question or relatable moment that gives readers a reason to pause.\n\nMAIN MESSAGE\nCreate a ${data.type.toLowerCase()} post with a ${data.tone.toLowerCase()} tone. Explain the main idea in a concise, human way, provide one useful detail or story, and invite genuine discussion.\n\nCALL TO ACTION\nAsk readers to comment, share or take a specific next step.\n\nKEYWORDS\n${data.keywords || "community, story, useful"}\n\nFORMATTING\nUse short paragraphs, natural spacing and 3–5 relevant hashtags only.`, "Facebook post created");

bindForm("documentForm", "documentOutput", data => `DOCUMENT TYPE\n${data.type}\n\nPURPOSE\n${data.purpose}\n\nSOURCE INFORMATION\n${data.details}\n\nTONE\n${data.tone}\n\nDOCUMENT OUTLINE\n1. Header and clear document identity\n2. Compelling opening summary or objective\n3. Main experience, evidence or findings\n4. Specific achievements and measurable outcomes\n5. Supporting qualifications or recommendation\n6. Conclusion, next step or call to action\n\nWRITING REQUIREMENTS\n- Use accurate, specific and verifiable information\n- Avoid exaggeration and unsupported claims\n- Preserve a confident, polished voice\n- Use concise, scannable structure\n- Proofread for grammar and consistency\n\nDELIVERABLE\nCreate a complete draft with professional formatting that can be reviewed and customized.`, "Document draft created");

const modalBackdrop = document.getElementById("modalBackdrop");
const editForm = document.getElementById("editForm");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function formatDate(date) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(date));
}

function updateProjectCount() {
  document.getElementById("heroProjectCount").textContent = getProjects().length;
  renderRecentProjects();
}

function renderRecentProjects() {
  const holder = document.getElementById("recentProjects");
  const projects = getProjects();
  if (!projects.length) {
    holder.innerHTML = `<div class="empty-state"><div><span>＋</span><strong>No projects yet</strong><p>Create and save your first prompt.</p></div></div>`;
    return;
  }
  holder.innerHTML = projects.slice(0, 3).map(project => `<div class="recent-item"><div class="recent-item-icon">✦</div><div><strong>${escapeHtml(project.name)}</strong><small>${escapeHtml(project.type)}</small></div><time>${formatDate(project.createdAt)}</time></div>`).join("");
}

function renderProjects() {
  const list = document.getElementById("projectList");
  const search = document.getElementById("projectSearch").value.trim().toLowerCase();
  const filter = document.getElementById("projectFilter").value;
  let projects = getProjects();
  if (filter !== "all") projects = projects.filter(project => project.type === filter);
  if (search) projects = projects.filter(project => `${project.name} ${project.type} ${project.content}`.toLowerCase().includes(search));

  if (!projects.length) {
    list.innerHTML = `<div class="empty-state panel"><div><span>⌑</span><strong>No matching projects</strong><p>Save a generated result or adjust your search.</p></div></div>`;
    return;
  }
  list.innerHTML = projects.map(project => `<article class="project-card panel"><span class="tag">${escapeHtml(project.type.toUpperCase())}</span><h3>${escapeHtml(project.name)}</h3><p>${escapeHtml(project.content)}</p><div class="project-meta"><small>${formatDate(project.createdAt)}</small><div class="project-actions"><button class="mini-btn" data-edit="${project.id}" aria-label="Edit ${escapeHtml(project.name)}">✎</button><button class="mini-btn" data-delete="${project.id}" aria-label="Delete ${escapeHtml(project.name)}">×</button></div></div></article>`).join("");

  list.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => openEditModal(button.dataset.edit)));
  list.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => deleteProject(button.dataset.delete)));
}

function refreshProjectFilter() {
  const select = document.getElementById("projectFilter");
  const types = [...new Set(getProjects().map(project => project.type))];
  const current = select.value;
  select.innerHTML = `<option value="all">All types</option>` + types.map(type => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join("");
  if (types.includes(current)) select.value = current;
}

function openEditModal(id) {
  const project = getProjects().find(item => item.id === id);
  if (!project) return;
  editForm.elements.id.value = project.id;
  editForm.elements.name.value = project.name;
  editForm.elements.content.value = project.content;
  modalBackdrop.classList.add("open");
  modalBackdrop.setAttribute("aria-hidden", "false");
}

function closeModal() {
  modalBackdrop.classList.remove("open");
  modalBackdrop.setAttribute("aria-hidden", "true");
}

document.getElementById("modalClose").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", event => { if (event.target === modalBackdrop) closeModal(); });
editForm.addEventListener("submit", event => {
  event.preventDefault();
  const projects = getProjects();
  const index = projects.findIndex(project => project.id === editForm.elements.id.value);
  if (index >= 0) {
    projects[index].name = editForm.elements.name.value.trim();
    projects[index].content = editForm.elements.content.value.trim();
    projects[index].updatedAt = new Date().toISOString();
    writeStore(STORAGE.projects, projects);
    addHistory("Project edited", projects[index].name);
    closeModal();
    refreshProjectFilter();
    renderProjects();
    updateProjectCount();
    showToast("Project updated.");
  }
});

function deleteProject(id) {
  if (!confirm("Delete this project?")) return;
  const projects = getProjects();
  const removed = projects.find(project => project.id === id);
  writeStore(STORAGE.projects, projects.filter(project => project.id !== id));
  if (removed) addHistory("Project deleted", removed.name);
  refreshProjectFilter();
  renderProjects();
  updateProjectCount();
  showToast("Project deleted.");
}

document.getElementById("projectSearch").addEventListener("input", renderProjects);
document.getElementById("projectFilter").addEventListener("change", renderProjects);

function renderHistory() {
  const holder = document.getElementById("historyList");
  const history = getHistory();
  if (!history.length) {
    holder.innerHTML = `<div class="empty-state"><div><span>↺</span><strong>No history yet</strong><p>Workspace actions will appear here.</p></div></div>`;
    return;
  }
  holder.innerHTML = history.map(item => `<div class="history-item"><div class="recent-item-icon">↗</div><div><strong>${escapeHtml(item.action)}</strong><p>${escapeHtml(item.detail || "Workspace activity")}</p></div><time>${formatDate(item.createdAt)}</time></div>`).join("");
}

document.getElementById("clearHistory").addEventListener("click", () => {
  if (!confirm("Clear all workspace history?")) return;
  writeStore(STORAGE.history, []);
  renderHistory();
  showToast("History cleared.");
});

const libraryPrompts = [
  { title: "Luxury Product Campaign", type: "IMAGE", text: "Create an editorial product visual for a refined luxury brand, cinematic lighting, premium texture and elegant negative space." },
  { title: "Founder Brand Story", type: "CONTENT", text: "Write a founder-led brand story that builds trust, reveals purpose and inspires action." },
  { title: "Conversion Landing Page", type: "WEBSITE", text: "Build a high-converting landing page with a sharp hero, benefit hierarchy, social proof and clear CTA." },
  { title: "30-Second Product Hook", type: "VIDEO", text: "Create a fast 30-second product video featuring a strong opening, visual proof and memorable ending." },
  { title: "Client Testimonial Sequence", type: "UGC", text: "Produce an authentic UGC sequence where a customer explains a problem, outcome and recommendation." },
  { title: "Expert Interview Article", type: "DOCUMENT", text: "Structure an expert interview report with key insights, questions, conclusions and a strong conclusion." }
];

function renderLibrary() {
  const grid = document.getElementById("libraryGrid");
  grid.innerHTML = libraryPrompts.map((item, index) => `<article class="library-card panel"><span class="tag">${item.type}</span><h3>${item.title}</h3><p>${item.text}</p><button class="text-btn" data-library="${index}">Use prompt →</button></article>`).join("");
  grid.querySelectorAll("[data-library]").forEach(button => button.addEventListener("click", () => {
    const item = libraryPrompts[Number(button.dataset.library)];
    navigate("prompt");
    const instruction = document.querySelector("#promptForm [name='instruction']");
    instruction.value = item.text;
    instruction.focus();
    showToast("Prompt loaded into Prompt Master.");
  }));
}

document.getElementById("contactForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const inquiries = readStore(STORAGE.inquiries, []);
  inquiries.unshift({ ...Object.fromEntries(new FormData(form).entries()), createdAt: new Date().toISOString() });
  writeStore(STORAGE.inquiries, inquiries);
  addHistory("Inquiry saved", form.elements.subject.value);
  form.reset();
  showToast("Your inquiry was saved locally.");
});

const settings = readStore(STORAGE.settings, {});
if (settings.displayName) document.querySelector(".profile-copy strong").textContent = settings.displayName;
if (settings.darkMode === false) document.body.classList.add("light-mode");
if (settings.motion === false) document.body.classList.add("no-motion");
document.getElementById("darkModeSetting").checked = settings.darkMode !== false;
document.getElementById("motionSetting").checked = settings.motion !== false;
document.getElementById("displayName").value = settings.displayName || "Noor Creator";
document.getElementById("defaultLanguage").value = settings.language || "English";

document.getElementById("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  const saved = readStore(STORAGE.settings, {});
  saved.darkMode = !document.body.classList.contains("light-mode");
  writeStore(STORAGE.settings, saved);
  document.getElementById("darkModeSetting").checked = saved.darkMode;
});

document.getElementById("saveSettings").addEventListener("click", () => {
  const saved = {
    displayName: document.getElementById("displayName").value.trim() || "Noor Creator",
    language: document.getElementById("defaultLanguage").value,
    darkMode: document.getElementById("darkModeSetting").checked,
    motion: document.getElementById("motionSetting").checked
  };
  writeStore(STORAGE.settings, saved);
  document.querySelector(".profile-copy strong").textContent = saved.displayName;
  document.body.classList.toggle("light-mode", !saved.darkMode);
  document.body.classList.toggle("no-motion", !saved.motion);
  showToast("Preferences saved.");
});

document.getElementById("clearData").addEventListener("click", () => {
  if (!confirm("Clear projects, history and saved inquiries? This cannot be undone.")) return;
  Object.values(STORAGE).forEach(key => localStorage.removeItem(key));
  refreshProjectFilter();
  renderProjects();
  renderHistory();
  updateProjectCount();
  showToast("All saved workspace data cleared.");
});

document.getElementById("notificationBtn").addEventListener("click", () => showToast("You're all caught up."));
document.getElementById("profileBtn").addEventListener("click", () => navigate("settings"));

document.getElementById("globalSearch").addEventListener("keydown", event => {
  if (event.key !== "Enter") return;
  const query = event.currentTarget.value.trim().toLowerCase();
  if (!query) return;
  const match = [...navLinks].find(link => link.textContent.toLowerCase().includes(query));
  if (match) navigate(match.dataset.page);
  else {
    navigate("projects");
    document.getElementById("projectSearch").value = query;
    renderProjects();
  }
});

document.querySelectorAll(".output-panel").forEach(panel => {
  const note = document.createElement("p");
  note.className = "api-note";
  note.textContent = "Frontend demo — an external AI API is required for real generated images, video, or text.";
  panel.appendChild(note);
});

renderLibrary();
refreshProjectFilter();
renderProjects();
renderHistory();
updateProjectCount();

const initialPage = location.hash.slice(1);
if (initialPage && document.getElementById(`page-${initialPage}`)) {
  navigate(initialPage);
}
