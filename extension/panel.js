(() => {
  const $ = (sel, root = document) => root.querySelector(sel);

  const generateInput = $("#generateInput");
  const synonymsInput = $("#synonymsInput");
  const humanizeInput = $("#humanizeInput");
  const resultPanel = $("#resultPanel");
  const resultText = $("#resultText");
  const generateBtn = $("#generateBtn");
  const synonymsBtn = $("#synonymsBtn");
  const humanizeBtn = $("#humanizeBtn");
  const insertBtn = $("#insertBtn");
  const insertHumanizedBtn = $("#insertHumanizedBtn");
  const copyBtn = $("#copyBtn");
  const smartMode = $("#smartMode");
  const autoCopy = $("#autoCopy");
  const chips = document.querySelectorAll(".chip");
  const themeToggle = $("#themeToggle");
  const settingsBtn = $("#settingsBtn");
  const settingsModal = $("#settingsModal");
  const accentPicker = $("#accentPicker");
  const densityPicker = $("#densityPicker");
  const toast = $("#toast");
  const navTabs = document.querySelectorAll(".nav-tab");

  // --- State & Prefs ---
  const prefs = {
    theme: localStorage.getItem("theme") || "auto",     // 'auto' | 'light' | 'dark'
    accent: localStorage.getItem("accent") || "violet", // matches data-accent values
    density: localStorage.getItem("density") || "cozy"
  };

  const applyTheme = () => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = prefs.theme === "auto" ? (prefersDark ? "dark" : "light") : prefs.theme;
    document.documentElement.dataset.theme = theme;
    document.body.setAttribute("data-accent", prefs.accent);
    document.body.setAttribute("data-density", prefs.density);
  };
  applyTheme();

  // --- Helpers ---
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1400);
  }

  function showResult(text) {
    resultText.textContent = text.trim();
    resultPanel.hidden = !text.trim();
    if (autoCopy.checked && text.trim()) {
      navigator.clipboard?.writeText(text.trim()).then(() => showToast("Copied"));
    }
    // animate focus ring flash
    resultText.style.boxShadow = "0 0 0 3px var(--ring)";
    setTimeout(() => resultText.style.boxShadow = "", 220);
  }

  function setLoading(loading) {
    const app = document.querySelector('.app');
    if (loading) {
      app.classList.add('loading');
    } else {
      app.classList.remove('loading');
    }
  }

  // --- Navigation ---
  function switchSection(sectionName) {
    // Update navigation tabs
    navTabs.forEach(tab => tab.classList.remove('active'));
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

    // Update content sections
    document.querySelectorAll('.section').forEach(section => {
      section.classList.remove('active');
    });
    document.getElementById(`${sectionName}-section`).classList.add('active');
  }

  // --- API Functions ---
  async function makeAPIRequest(endpoint, data) {
    const response = await fetch(`http://localhost:3000${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  }

  // --- Demo "improve" / "summarize" logic (replace with your real logic) ---
  function improveText(input, smart) {
    if (!input.trim()) return "";
    const trimmed = input.trim();
    let improved = trimmed
      .replace(/\bi\b/g, "I")
      .replace(/\s{2,}/g, " ")
      .replace(/\b(u)\b/gi, "you");
    if (smart) {
      improved = improved.replace(/very|really/gi, "").replace(/\s{2,}/g, " ");
    }
    // Capitalize start
    improved = improved.charAt(0).toUpperCase() + improved.slice(1);
    // Add period if missing
    if (!/[.!?]$/.test(improved)) improved += ".";
    return improved;
  }

  function summarizeText(input) {
    if (!input.trim()) return "";
    const sentences = input.split(/[.!?]\s+/).filter(Boolean);
    const first = sentences[0] || "";
    const last = sentences[sentences.length - 1] || "";
    const sum = [first, last].filter(Boolean).join(". ");
    return (sum || input).trim() + ".";
  }

  // --- Event Handlers ---
  async function handleGenerate() {
    const prompt = generateInput.value.trim();
    if (!prompt) {
      showToast('Please enter what you want to write about');
      return;
    }

    setLoading(true);
    showResult('Generating your paragraph...');

    try {
      const response = await makeAPIRequest('/api/generate', {
        prompt: prompt
      });

      if (response.text) {
        showResult(response.text);
        insertBtn.style.display = 'inline-flex';
      } else {
        showResult('Failed to generate text');
      }
    } catch (error) {
      showResult(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleSynonyms() {
    const text = synonymsInput.value.trim();
    if (!text) {
      showToast('Please enter a word or phrase');
      return;
    }

    setLoading(true);
    showResult('Finding synonyms...');

    try {
      const response = await makeAPIRequest('/api/synonyms', {
        text: text
      });

      if (response.synonyms && response.synonyms.length > 0) {
        const synonymsList = response.synonyms.map(s => `${s.word}: ${s.definition}`).join('\n');
        showResult(synonymsList);
      } else {
        showResult('No synonyms found');
      }
    } catch (error) {
      showResult(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleHumanize() {
    const text = humanizeInput.value.trim();
    if (!text) {
      showToast('Please enter text to humanize');
      return;
    }

    setLoading(true);
    showResult('Humanizing your text...');

    try {
      const response = await makeAPIRequest('/api/humanize', {
        text: text,
        warmth: 5,
        clarity: 5
      });

      if (response.text) {
        showResult(response.text);
        insertHumanizedBtn.style.display = 'inline-flex';
      } else {
        showResult('Failed to humanize text');
      }
    } catch (error) {
      showResult(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  function insertText() {
    const text = resultText.textContent;
    if (!text || text.includes('Error') || text.includes('...')) return;

    // Send message to content script to insert text
    window.postMessage({
      type: 'insertText',
      text: text
    }, '*');

    showToast('Text inserted!');
  }

  // --- Events ---
  generateBtn.addEventListener("click", handleGenerate);
  synonymsBtn.addEventListener("click", handleSynonyms);
  humanizeBtn.addEventListener("click", handleHumanize);
  insertBtn.addEventListener("click", insertText);
  insertHumanizedBtn.addEventListener("click", insertText);

  copyBtn.addEventListener("click", () => {
    if (!resultText.textContent.trim()) return;
    navigator.clipboard?.writeText(resultText.textContent.trim()).then(() => showToast("Copied"));
  });

  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      const type = chip.dataset.style;
      if (type === "clear") {
        generateInput.value = "";
        synonymsInput.value = "";
        humanizeInput.value = "";
        showResult("");
      } else if (type === "sample") {
        generateInput.value = "benefits of renewable energy";
      }
      generateInput.focus();
    });
  });

  // Navigation tabs
  navTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      switchSection(e.target.dataset.section);
    });
  });

  // keyboard shortcut: Cmd/Ctrl + Enter
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      const activeSection = document.querySelector('.section.active');
      if (activeSection.id === 'generate-section') {
        handleGenerate();
      } else if (activeSection.id === 'synonyms-section') {
        handleSynonyms();
      } else if (activeSection.id === 'humanize-section') {
        handleHumanize();
      }
    }
  });

  // Theme toggle: auto → dark → light
  themeToggle.addEventListener("click", () => {
    prefs.theme = prefs.theme === "auto" ? "dark" : prefs.theme === "dark" ? "light" : "auto";
    localStorage.setItem("theme", prefs.theme);
    showToast(`Theme: ${prefs.theme}`);
    applyTheme();
  });

  // Settings modal + save
  settingsBtn.addEventListener("click", () => {
    accentPicker.value = prefs.accent;
    densityPicker.value = prefs.density;
    settingsModal.showModal();
  });

  $("#saveSettings").addEventListener("click", (e) => {
    e.preventDefault();
    prefs.accent = accentPicker.value;
    prefs.density = densityPicker.value;
    localStorage.setItem("accent", prefs.accent);
    localStorage.setItem("density", prefs.density);
    applyTheme();
    settingsModal.close();
    showToast("Settings saved");
  });

  // Listen for selection changes from content script
  window.addEventListener('message', (event) => {
    if (event.data.type === 'selectionChanged') {
      const text = event.data.text;
      if (text) {
        synonymsInput.value = text;
        humanizeInput.value = text;
      }
    }
  });

  // Accessibility niceties: focus result when shown
  const observer = new MutationObserver(() => {
    if (!resultPanel.hidden) resultText.focus();
  });
  observer.observe(resultPanel, { attributes: true, attributeFilter: ["hidden"] });
})();