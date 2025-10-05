// DocCraft AI Content Script
// Injects the floating panel into Google Docs and handles text selection/interaction

class DocCraftAI {
  constructor() {
    this.panel = null;
    this.isPanelVisible = false;
    this.selectionToolbar = null;
    this.currentSelection = '';
    this.apiBaseUrl = 'http://localhost:3000'; // Change to your production URL
    
    this.init();
  }

  init() {
    // Wait for Google Docs to be ready
    this.waitForGoogleDocs(() => {
      this.createPanel();
      this.setupEventListeners();
      this.setupSelectionHandling();
    });
  }

  waitForGoogleDocs(callback) {
    const checkInterval = setInterval(() => {
      if (document.querySelector('.docs-texteventtarget-iframe')) {
        clearInterval(checkInterval);
        callback();
      }
    }, 100);
  }

  createPanel() {
    // Create shadow DOM container to avoid CSS conflicts
    const container = document.createElement('div');
    container.id = 'doccraft-container';
    container.style.cssText = `
      position: fixed;
      top: 0;
      right: 0;
      width: 400px;
      height: 100vh;
      z-index: 9999;
      pointer-events: none;
    `;

    // Create shadow root
    const shadowRoot = container.attachShadow({ mode: 'open' });
    
    // Load panel HTML
    this.loadPanelHTML(shadowRoot);
    
    document.body.appendChild(container);
    this.panel = shadowRoot;
  }

  async loadPanelHTML(shadowRoot) {
    try {
      // Use the enhanced fallback HTML directly
      const html = this.createEnhancedFallbackHTML();
      
      // Create a temporary container to parse HTML
      const temp = document.createElement('div');
      temp.innerHTML = html;
      
      // Inject enhanced CSS
      this.injectEnhancedCSS(shadowRoot);
      
      // Inject HTML content
      shadowRoot.appendChild(temp.firstElementChild);
      
      // Initialize panel JavaScript
      this.initializePanel();
    } catch (error) {
      console.error('Error loading panel:', error);
      // Create a minimal fallback panel
      this.createMinimalPanel(shadowRoot);
    }
  }

  createEnhancedFallbackHTML() {
    return `
      <!-- Floating Button -->
      <div id="doccraft-floating-button" class="floating-button">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="logoGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#7c4dff"/>
              <stop offset="100%" stop-color="#6a39ff"/>
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#logoGradient)"/>
          <path d="M8 12h8M8 16h5M8 8h8" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      </div>

      <!-- Floating Panel -->
      <div id="doccraft-panel" class="floating-panel hidden">
        <div class="panel-header">
          <div class="brand">
            <span class="brand__logo" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" role="img" aria-label="Logo">
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#7c4dff"/>
                    <stop offset="100%" stop-color="#6a39ff"/>
                  </linearGradient>
                </defs>
                <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#g)"/>
                <path d="M8 12h8M8 16h5M8 8h8" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="brand__name">DocCraft AI</span>
          </div>
          <div class="header-actions">
            <button class="btn btn-icon" id="themeToggle" aria-label="Toggle theme" title="Theme">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor"/>
              </svg>
            </button>
            <button class="btn btn-icon" id="closePanel" aria-label="Close panel" title="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="nav-tabs">
          <button class="nav-tab active" data-section="generate">Write</button>
          <button class="nav-tab" data-section="synonyms">Synonyms</button>
          <button class="nav-tab" data-section="humanize">Humanize</button>
        </div>

        <div class="panel-content">
          <!-- Generate Section -->
          <div class="section active" id="generate-section">
            <div class="input-row">
              <label for="generateInput" class="label">What do you want to write about?</label>
              <div class="grow actions-inline">
                <textarea id="generateInput" class="field" rows="5" placeholder="e.g., benefits of renewable energy"></textarea>
                <div class="chips">
                  <button class="chip" data-style="clear">Clear</button>
                  <button class="chip" data-style="sample">Sample</button>
                </div>
              </div>
            </div>

            <div class="toggles">
              <label class="switch">
                <input type="checkbox" id="smartMode" checked />
                <span class="slider"></span>
                <span class="switch__label">Smart mode</span>
              </label>
              <label class="switch">
                <input type="checkbox" id="autoCopy" />
                <span class="slider"></span>
                <span class="switch__label">Auto-copy result</span>
              </label>
            </div>

            <div class="actions">
              <button id="generateBtn" class="btn btn-primary">
                <span class="btn__icon" aria-hidden="true">✨</span> Generate
              </button>
              <button id="insertBtn" class="btn btn-ghost" style="display: none;">Insert</button>
            </div>
          </div>

          <!-- Synonyms Section -->
          <div class="section" id="synonyms-section">
            <div class="input-row">
              <label for="synonymsInput" class="label">Find synonyms for:</label>
              <div class="grow actions-inline">
                <textarea id="synonymsInput" class="field" rows="3" placeholder="e.g., beautiful"></textarea>
                <div class="chips">
                  <button class="chip" data-style="clear">Clear</button>
                </div>
              </div>
            </div>

            <div class="actions">
              <button id="synonymsBtn" class="btn btn-primary">
                <span class="btn__icon" aria-hidden="true">🔍</span> Find Synonyms
              </button>
            </div>
          </div>

          <!-- Humanize Section -->
          <div class="section" id="humanize-section">
            <div class="input-row">
              <label for="humanizeInput" class="label">Text to humanize:</label>
              <div class="grow actions-inline">
                <textarea id="humanizeInput" class="field" rows="5" placeholder="Paste your text here"></textarea>
                <div class="chips">
                  <button class="chip" data-style="clear">Clear</button>
                </div>
              </div>
            </div>

            <div class="actions">
              <button id="humanizeBtn" class="btn btn-primary">
                <span class="btn__icon" aria-hidden="true">🤖</span> Humanize
              </button>
              <button id="insertHumanizedBtn" class="btn btn-ghost" style="display: none;">Insert</button>
            </div>
          </div>
        </div>

        <div class="panel--result" id="resultPanel" hidden>
          <div class="panel__header">
            <h2 class="panel__title">Result</h2>
            <div class="panel__tools">
              <button class="btn btn-icon" id="copyBtn" title="Copy" aria-label="Copy">
                <svg width="16" height="16" viewBox="0 0 24 24"><path d="M8 8h10v12H8zM6 16H4V4h12v2" fill="currentColor"/></svg>
              </button>
            </div>
          </div>
          <div class="result" id="resultText" tabindex="0"></div>
        </div>

        <footer class="app__footer">
          <span class="muted">Tip: ⌘/Ctrl + Enter to run</span>
          <a class="link" href="#" id="helpLink">Help</a>
        </footer>
      </div>

      <div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
    `;
  }

  createFallbackPanelHTML() {
    return `
      <div id="doccraft-panel" class="panel">
        <div class="panel-header">
          <div class="panel-title">
            <h2>DocCraft AI</h2>
            <span class="subtitle">AI Writing Assistant</span>
          </div>
          <div class="panel-controls">
            <button id="close-panel" class="control-btn">×</button>
          </div>
        </div>
        <div class="tabs">
          <button class="tab active" data-tab="generate">✍️ Write</button>
          <button class="tab" data-tab="synonyms">📚 Synonyms</button>
          <button class="tab" data-tab="humanize">🤖 Humanize</button>
        </div>
        <div class="tab-contents">
          <div id="generate-content" class="tab-content active">
            <div class="content-section">
              <label for="generate-input">What would you like to write about?</label>
              <textarea id="generate-input" class="input-textarea" placeholder="Enter your topic..."></textarea>
              <button id="generate-btn" class="action-btn primary">✨ Generate Paragraph</button>
            </div>
            <div class="output-section">
              <label>Generated Text:</label>
              <div id="generate-output" class="output">Your generated text will appear here...</div>
              <button id="insert-btn" class="action-btn secondary" style="display: none;">📝 Insert into Document</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  injectEnhancedCSS(shadowRoot) {
    const enhancedCSS = `
      :root{
        --bg: #0b0c10;
        --panel: #111218;
        --text: #e7e9ee;
        --muted: #a0a6b4;
        --border: #202231;
        --ring: #6e6eff33;
        --accent-500: #7c4dff;
        --accent-400: #8d67ff;
        --accent-600: #6a39ff;
        --radius-lg: 14px;
        --radius-md: 10px;
        --radius-sm: 8px;
        --shadow-1: 0 6px 20px rgba(0,0,0,.25);
        --shadow-2: 0 10px 30px rgba(0,0,0,.35);
        --focus: 0 0 0 3px var(--ring);
        --space-1: 6px;
        --space-2: 10px;
        --space-3: 14px;
        --space-4: 18px;
        --space-5: 22px;
        --line: 1.2;
        --font: "Inter", system-ui, -apple-system, Segoe UI, Roboto, "Helvetica Neue", Arial, "Apple Color Emoji", "Segoe UI Emoji";
      }

      @media (prefers-color-scheme: light){
        :root{
          --bg:#f6f7fb;
          --panel:#ffffff;
          --text:#101217;
          --muted:#5c6475;
          --border:#e9ecf3;
          --ring:#7c4dff33;
          --shadow-1: 0 8px 24px rgba(16,18,23,.06);
          --shadow-2: 0 16px 40px rgba(16,18,23,.08);
        }
      }

      *{ box-sizing:border-box }
      html,body{ margin:0; padding:0; }
      body{
        font-family:var(--font);
        color:var(--text);
        background:linear-gradient(145deg, var(--bg), #0f1020);
        min-height: 100vh;
      }

      /* Floating Button */
      .floating-button {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 56px;
        height: 56px;
        background: linear-gradient(135deg, var(--accent-400), var(--accent-600));
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(124, 77, 255, 0.4);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        z-index: 10000;
        border: none;
        outline: none;
      }

      .floating-button:hover {
        transform: translateY(-2px) scale(1.05);
        box-shadow: 0 12px 32px rgba(124, 77, 255, 0.5);
      }

      .floating-button:active {
        transform: translateY(0) scale(0.95);
      }

      .floating-button svg {
        color: white;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
      }

      /* Floating Panel */
      .floating-panel {
        position: fixed;
        bottom: 90px;
        right: 20px;
        width: 380px;
        max-height: 80vh;
        background: linear-gradient(180deg, color-mix(in srgb, var(--panel) 92%, transparent), var(--panel));
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-2);
        z-index: 10001;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        transform: translateY(20px);
        opacity: 0;
        pointer-events: none;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .floating-panel.show {
        transform: translateY(0);
        opacity: 1;
        pointer-events: auto;
      }

      .floating-panel.hidden {
        display: none;
      }

      .panel-header{
        display:flex; align-items:center; justify-content:space-between;
        padding: var(--space-4);
        border-bottom: 1px solid var(--border);
      }

      .brand{ display:flex; align-items:center; gap:10px; font-weight:600; }
      .brand__logo{
        display:grid; place-items:center;
        width:32px; height:32px; border-radius:10px;
        color:white;
        background: radial-gradient(120% 120% at 10% 0%, var(--accent-400), var(--accent-600));
        box-shadow: inset 0 1px 0 rgba(255,255,255,.2), 0 6px 18px rgba(124,77,255,.35);
      }
      .brand__name{ letter-spacing:.2px; }

      .header-actions{ display:flex; gap:8px; }

      /* Navigation Tabs */
      .nav-tabs{
        display:flex; gap:8px; margin: 0 var(--space-4) var(--space-4);
        background: color-mix(in srgb, var(--panel) 94%, transparent);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        padding: 4px;
      }

      .nav-tab{
        flex:1; padding:8px 12px; border:none; background:transparent;
        border-radius: var(--radius-sm); font-size:13px; font-weight:500;
        color:var(--muted); cursor:pointer; transition:all .18s ease;
      }
      .nav-tab:hover{ color:var(--text); background:color-mix(in srgb, var(--accent-500) 15%, transparent); }
      .nav-tab.active{ background:var(--accent-500); color:white; }

      /* Panel Content */
      .panel-content {
        flex: 1;
        overflow-y: auto;
        padding: 0 var(--space-4) var(--space-4);
      }

      /* Sections */
      .section{ display:none; }
      .section.active{ display:block; }

      /* Inputs */
      .label{ display:block; font-size:12px; color:var(--muted); margin-bottom:6px; }
      .field{
        width:100%;
        background: color-mix(in srgb, var(--panel) 94%, transparent);
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: var(--radius-md);
        padding: 12px 12px;
        outline: none;
        transition: box-shadow .18s ease, border-color .18s ease, background .18s ease;
      }
      .field:focus{ box-shadow: var(--focus); border-color: color-mix(in srgb, var(--accent-500) 40%, var(--border)); }

      textarea.field{ resize: vertical; min-height: 110px; line-height: 1.45; }

      .input-row{ margin-bottom: var(--space-3); }
      .grow{ display:flex; flex-direction:column; gap:8px; }
      .actions-inline{ display:flex; flex-direction:column; gap:8px; }

      /* Chips */
      .chips{ display:flex; gap:8px; margin-top:8px; }
      .chip{
        border:1px dashed var(--border);
        font-size:12px;
        padding:6px 10px;
        border-radius: 999px;
        background: transparent;
        color: var(--muted);
        cursor: pointer;
        transition: transform .12s ease, border-color .18s ease, color .18s ease;
      }
      .chip:hover{ transform: translateY(-1px); color:var(--text); border-color: color-mix(in srgb, var(--accent-500) 35%, var(--border)); }

      /* Switches */
      .toggles{ display:flex; gap:16px; align-items:center; margin-top: var(--space-3); flex-wrap: wrap;}
      .switch{ display:inline-flex; align-items:center; gap:10px; cursor:pointer; }
      .switch input{ display:none; }
      .slider{
        width:40px; height:24px; background:#13141a; border:1px solid var(--border); border-radius:999px; position:relative;
        box-shadow: inset 0 1px 2px rgba(0,0,0,.25);
        transition: background .2s ease, border-color .2s ease;
      }
      .slider::after{
        content:"";
        position:absolute; top:50%; left:3px; transform:translateY(-50%);
        width:18px; height:18px; border-radius:50%;
        background:linear-gradient(180deg,#fff,#dfe4ee);
        box-shadow: 0 2px 8px rgba(0,0,0,.25);
        transition: left .2s ease;
      }
      .switch input:checked + .slider{
        background: color-mix(in srgb, var(--accent-500) 35%, #13141a);
        border-color: color-mix(in srgb, var(--accent-500) 50%, var(--border));
      }
      .switch input:checked + .slider::after{ left:19px; }
      .switch__label{ font-size:12px; color:var(--muted); }

      /* Buttons */
      .btn{
        border:1px solid var(--border);
        background: color-mix(in srgb, var(--panel) 96%, transparent);
        color: var(--text);
        padding: 10px 12px;
        border-radius: var(--radius-md);
        font-weight: 600;
        letter-spacing:.2px;
        cursor: pointer;
        line-height: var(--line);
        transition: transform .08s ease, box-shadow .2s ease, border-color .2s ease, background .2s ease;
      }
      .btn:hover{ transform: translateY(-1px); box-shadow: var(--shadow-1); }
      .btn:focus-visible{ outline:none; box-shadow: var(--focus); }

      .btn-primary{
        background: linear-gradient(180deg, var(--accent-400), var(--accent-600));
        color: #fff; border: none;
        box-shadow: 0 8px 20px color-mix(in srgb, var(--accent-500) 35%, transparent);
      }
      .btn-ghost{
        background: transparent;
      }
      .btn-icon{
        width:34px; height:34px; display:grid; place-items:center;
        padding:0; border-radius:12px;
      }
      .btn__icon{ margin-right:8px; }

      .actions{ display:flex; gap:10px; margin-top: var(--space-3); }

      .panel--result .result{
        white-space: pre-wrap;
        background: color-mix(in srgb, var(--panel) 94%, transparent);
        border:1px dashed var(--border);
        border-radius: var(--radius-md);
        padding:12px;
        min-height: 60px;
      }

      /* Footer */
      .app__footer{
        display:flex; align-items:center; justify-content:space-between;
        padding: var(--space-3) var(--space-4);
        color:var(--muted); font-size:12px;
        border-top: 1px solid var(--border);
      }
      .link{ color: var(--accent-400); text-decoration: none; }
      .link:hover{ text-decoration: underline; }

      /* Toast */
      .toast{
        position: fixed; inset:auto 16px 16px auto;
        background: var(--panel); color: var(--text);
        border:1px solid var(--border);
        padding:10px 14px; border-radius:12px; box-shadow: var(--shadow-2);
        opacity:0; transform: translateY(8px);
        transition: opacity .2s ease, transform .2s ease;
        pointer-events: none;
        font-size: 12.5px;
        z-index: 10002;
      }
      .toast.show{ opacity:1; transform: translateY(0); }

      /* Responsive adjustments */
      @media (max-width: 480px) {
        .floating-panel {
          width: calc(100vw - 40px);
          right: 20px;
          left: 20px;
        }
        
        .floating-button {
          bottom: 20px;
          right: 20px;
        }
      }

      /* Animation for panel appearance */
      @keyframes slideInUp {
        from {
          transform: translateY(20px);
          opacity: 0;
        }
        to {
          transform: translateY(0);
          opacity: 1;
        }
      }

      .floating-panel.show {
        animation: slideInUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      }
    `;
    
    const style = document.createElement('style');
    style.textContent = enhancedCSS;
    shadowRoot.appendChild(style);
  }

  injectFallbackCSS(shadowRoot) {
    const fallbackCSS = `
      .panel {
        position: fixed;
        top: 0;
        right: 0;
        width: 400px;
        height: 100vh;
        background: #ffffff;
        border-left: 1px solid #e0e0e0;
        box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
      }
      .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 20px;
        border-bottom: 1px solid #e0e0e0;
        background: #f8f9fa;
      }
      .panel-title h2 {
        font-size: 18px;
        font-weight: 500;
        color: #1a1a1a;
        margin: 0;
      }
      .subtitle {
        font-size: 12px;
        color: #666;
        display: block;
        margin-top: 2px;
      }
      .control-btn {
        width: 32px;
        height: 32px;
        border: none;
        background: #f0f0f0;
        border-radius: 6px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: bold;
        color: #666;
      }
      .tabs {
        display: flex;
        background: #f8f9fa;
        border-bottom: 1px solid #e0e0e0;
      }
      .tab {
        flex: 1;
        padding: 12px 8px;
        border: none;
        background: transparent;
        cursor: pointer;
        font-size: 12px;
        color: #666;
        border-bottom: 2px solid transparent;
      }
      .tab.active {
        color: #1a73e8;
        border-bottom-color: #1a73e8;
        background: #fff;
      }
      .tab-contents {
        flex: 1;
        overflow-y: auto;
        padding: 20px;
      }
      .tab-content {
        display: none;
      }
      .tab-content.active {
        display: block;
      }
      .content-section {
        margin-bottom: 24px;
      }
      .input-label {
        display: block;
        font-weight: 500;
        color: #333;
        margin-bottom: 8px;
        font-size: 13px;
      }
      .input-textarea {
        width: 100%;
        padding: 12px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 14px;
        font-family: inherit;
        resize: vertical;
        min-height: 60px;
      }
      .action-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border: none;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        margin-top: 12px;
      }
      .action-btn.primary {
        background: #1a73e8;
        color: white;
      }
      .action-btn.secondary {
        background: #f0f0f0;
        color: #333;
        border: 1px solid #ddd;
      }
      .output-section {
        margin-top: 24px;
        padding-top: 20px;
        border-top: 1px solid #e0e0e0;
      }
      .output {
        min-height: 120px;
        padding: 12px;
        background: #f8f9fa;
        border: 1px solid #e0e0e0;
        border-radius: 6px;
        font-size: 14px;
        line-height: 1.5;
        color: #333;
        white-space: pre-wrap;
        word-wrap: break-word;
        overflow-y: auto;
        max-height: 300px;
      }
    `;
    
    const style = document.createElement('style');
    style.textContent = fallbackCSS;
    shadowRoot.appendChild(style);
  }

  createMinimalPanel(shadowRoot) {
    const minimalHTML = `
      <div id="doccraft-panel" style="
        position: fixed;
        top: 0;
        right: 0;
        width: 300px;
        height: 100vh;
        background: white;
        border-left: 1px solid #ccc;
        padding: 20px;
        font-family: Arial, sans-serif;
        z-index: 10000;
      ">
        <h3>DocCraft AI</h3>
        <p>Extension is loading...</p>
        <button onclick="this.parentElement.style.display='none'">Close</button>
      </div>
    `;
    
    const temp = document.createElement('div');
    temp.innerHTML = minimalHTML;
    shadowRoot.appendChild(temp.firstElementChild);
  }

  initializePanel() {
    const panelElement = this.panel.querySelector('#doccraft-panel');
    if (!panelElement) return;

    // Make panel interactive
    panelElement.style.pointerEvents = 'auto';
    
    // Add event listeners
    this.setupPanelEventListeners();
  }

  setupPanelEventListeners() {
    const floatingButton = this.panel.querySelector('#doccraft-floating-button');
    const closeBtn = this.panel.querySelector('#closePanel');
    const generateBtn = this.panel.querySelector('#generateBtn');
    const synonymsBtn = this.panel.querySelector('#synonymsBtn');
    const humanizeBtn = this.panel.querySelector('#humanizeBtn');
    const insertBtn = this.panel.querySelector('#insertBtn');
    const insertHumanizedBtn = this.panel.querySelector('#insertHumanizedBtn');
    const copyBtn = this.panel.querySelector('#copyBtn');
    const themeToggle = this.panel.querySelector('#themeToggle');
    const chips = this.panel.querySelectorAll('.chip');
    const navTabs = this.panel.querySelectorAll('.nav-tab');

    // Floating button toggle
    if (floatingButton) {
      floatingButton.addEventListener('click', () => this.togglePanel());
    }

    // Close panel
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hidePanel());
    }

    // Generate functionality
    if (generateBtn) {
      generateBtn.addEventListener('click', () => this.handleGenerate());
    }

    if (synonymsBtn) {
      synonymsBtn.addEventListener('click', () => this.handleSynonyms());
    }

    if (humanizeBtn) {
      humanizeBtn.addEventListener('click', () => this.handleHumanize());
    }

    if (insertBtn) {
      insertBtn.addEventListener('click', () => this.insertText());
    }

    if (insertHumanizedBtn) {
      insertHumanizedBtn.addEventListener('click', () => this.insertText());
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => this.copyResult());
    }

    // Theme toggle
    if (themeToggle) {
      themeToggle.addEventListener('click', () => this.toggleTheme());
    }

    // Chips functionality
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        const type = chip.dataset.style;
        if (type === "clear") {
          this.clearInputs();
        } else if (type === "sample") {
          this.setSampleText();
        }
      });
    });

    // Navigation tabs
    navTabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.section);
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        const activeSection = this.panel.querySelector('.section.active');
        if (activeSection && activeSection.id === 'generate-section') {
          this.handleGenerate();
        } else if (activeSection && activeSection.id === 'synonyms-section') {
          this.handleSynonyms();
        } else if (activeSection && activeSection.id === 'humanize-section') {
          this.handleHumanize();
        }
      }
    });
  }

  setupEventListeners() {
    // Listen for messages from service worker
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'showPanel') {
        this.showPanel();
      } else if (request.action === 'contextMenuAction') {
        this.handleContextMenuAction(request.type);
      }
    });

    // Handle keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        this.togglePanel();
      }
    });
  }

  setupSelectionHandling() {
    document.addEventListener('selectionchange', () => {
      this.updateSelection();
    });

    document.addEventListener('mouseup', () => {
      setTimeout(() => this.updateSelection(), 100);
    });
  }

  updateSelection() {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    if (selectedText && selectedText.length > 0) {
      this.currentSelection = selectedText;
      this.showSelectionToolbar();
      this.updatePanelWithSelection(selectedText);
    } else {
      this.hideSelectionToolbar();
      this.currentSelection = '';
    }
  }

  showSelectionToolbar() {
    if (this.selectionToolbar) {
      this.selectionToolbar.remove();
    }

    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    this.selectionToolbar = document.createElement('div');
    this.selectionToolbar.id = 'doccraft-selection-toolbar';
    this.selectionToolbar.style.cssText = `
      position: fixed;
      top: ${rect.top - 40}px;
      left: ${rect.left}px;
      background: #fff;
      border: 1px solid #ddd;
      border-radius: 4px;
      padding: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      z-index: 10000;
      display: flex;
      gap: 8px;
    `;

    const synonymsBtn = document.createElement('button');
    synonymsBtn.textContent = 'Synonyms';
    synonymsBtn.addEventListener('click', () => this.handleSynonyms());
    synonymsBtn.style.cssText = 'padding: 4px 8px; border: none; background: #f0f0f0; border-radius: 3px; cursor: pointer;';

    const humanizeBtn = document.createElement('button');
    humanizeBtn.textContent = 'Humanize';
    humanizeBtn.addEventListener('click', () => this.handleHumanize());
    humanizeBtn.style.cssText = 'padding: 4px 8px; border: none; background: #f0f0f0; border-radius: 3px; cursor: pointer;';

    this.selectionToolbar.appendChild(synonymsBtn);
    this.selectionToolbar.appendChild(humanizeBtn);

    document.body.appendChild(this.selectionToolbar);

    // Auto-hide after 3 seconds
    setTimeout(() => this.hideSelectionToolbar(), 3000);
  }

  hideSelectionToolbar() {
    if (this.selectionToolbar) {
      this.selectionToolbar.remove();
      this.selectionToolbar = null;
    }
  }

  updatePanelWithSelection(text) {
    const synonymsInput = this.panel.querySelector('#synonyms-input');
    const humanizeInput = this.panel.querySelector('#humanize-input');
    
    if (synonymsInput) synonymsInput.value = text;
    if (humanizeInput) humanizeInput.value = text;
  }

  togglePanel() {
    if (this.isPanelVisible) {
      this.hidePanel();
    } else {
      this.showPanel();
    }
  }

  showPanel() {
    const panel = this.panel.querySelector('#doccraft-panel');
    if (panel) {
      panel.classList.remove('hidden');
      setTimeout(() => {
        panel.classList.add('show');
        this.isPanelVisible = true;
      }, 10);
    }
  }

  hidePanel() {
    const panel = this.panel.querySelector('#doccraft-panel');
    if (panel) {
      panel.classList.remove('show');
      setTimeout(() => {
        panel.classList.add('hidden');
        this.isPanelVisible = false;
      }, 300);
    }
  }

  switchTab(tabName) {
    const tabs = this.panel.querySelectorAll('.nav-tab');
    const sections = this.panel.querySelectorAll('.section');

    tabs.forEach(tab => tab.classList.remove('active'));
    sections.forEach(section => section.classList.remove('active'));

    const activeTab = this.panel.querySelector(`[data-section="${tabName}"]`);
    const activeSection = this.panel.querySelector(`#${tabName}-section`);

    if (activeTab) activeTab.classList.add('active');
    if (activeSection) activeSection.classList.add('active');
  }

  async handleGenerate() {
    const input = this.panel.querySelector('#generateInput');
    const resultPanel = this.panel.querySelector('#resultPanel');
    const resultText = this.panel.querySelector('#resultText');
    const insertBtn = this.panel.querySelector('#insertBtn');
    
    if (!input || !resultText) return;

    const prompt = input.value.trim();
    if (!prompt) {
      this.showToast('Please enter what you want to write about');
      return;
    }

    resultText.textContent = 'Generating your paragraph...';
    if (resultPanel) resultPanel.hidden = false;
    
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();
      if (data.text) {
        resultText.textContent = data.text;
        if (insertBtn) insertBtn.style.display = 'inline-flex';
      } else {
        resultText.textContent = 'Failed to generate text';
      }
    } catch (error) {
      resultText.textContent = 'Error: ' + error.message;
    }
  }

  async handleSynonyms() {
    const input = this.panel.querySelector('#synonymsInput');
    const resultPanel = this.panel.querySelector('#resultPanel');
    const resultText = this.panel.querySelector('#resultText');
    
    if (!input || !resultText) return;

    const text = input.value.trim() || this.currentSelection;
    if (!text) {
      this.showToast('Please enter a word or phrase');
      return;
    }

    resultText.textContent = 'Finding synonyms...';
    if (resultPanel) resultPanel.hidden = false;
    
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/synonyms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      const data = await response.json();
      if (data.synonyms && data.synonyms.length > 0) {
        const synonymsList = data.synonyms.map(s => `${s.word}: ${s.definition}`).join('\n');
        resultText.textContent = synonymsList;
      } else {
        resultText.textContent = 'No synonyms found';
      }
    } catch (error) {
      resultText.textContent = 'Error: ' + error.message;
    }
  }

  displaySynonyms(synonyms, container) {
    container.innerHTML = '';
    
    if (synonyms.length === 0) {
      container.textContent = 'No synonyms found';
      return;
    }

    const list = document.createElement('ul');
    synonyms.forEach(synonym => {
      const li = document.createElement('li');
      li.innerHTML = `
        <strong>${synonym.word}</strong>: ${synonym.definition}
        <br><em>Example: ${synonym.example}</em>
      `;
      li.style.cssText = 'margin-bottom: 8px; padding: 8px; background: #f9f9f9; border-radius: 4px;';
      list.appendChild(li);
    });
    
    container.appendChild(list);
  }

  async handleHumanize() {
    const input = this.panel.querySelector('#humanizeInput');
    const resultPanel = this.panel.querySelector('#resultPanel');
    const resultText = this.panel.querySelector('#resultText');
    const insertHumanizedBtn = this.panel.querySelector('#insertHumanizedBtn');
    
    if (!input || !resultText) return;

    const text = input.value.trim() || this.currentSelection;
    if (!text) {
      this.showToast('Please enter text to humanize');
      return;
    }

    resultText.textContent = 'Humanizing your text...';
    if (resultPanel) resultPanel.hidden = false;
    
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/humanize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, warmth: 5, clarity: 5 })
      });

      const data = await response.json();
      if (data.text) {
        resultText.textContent = data.text;
        if (insertHumanizedBtn) insertHumanizedBtn.style.display = 'inline-flex';
      } else {
        resultText.textContent = 'Failed to humanize text';
      }
    } catch (error) {
      resultText.textContent = 'Error: ' + error.message;
    }
  }

  insertText() {
    const resultText = this.panel.querySelector('#resultText');
    if (!resultText) return;

    const text = resultText.textContent;
    if (!text || text.includes('Error') || text.includes('...')) return;

    // Insert text into Google Docs
    this.insertTextIntoDocs(text);
    this.showToast('Text inserted!');
  }

  insertTextIntoDocs(text) {
    // Try to insert at current cursor position or replace selection
    const selection = window.getSelection();
    
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(text));
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      // Fallback: try to simulate typing
      document.execCommand('insertText', false, text);
    }
  }

  handleContextMenuAction(type) {
    if (type === 'synonyms') {
      this.switchTab('synonyms');
      this.showPanel();
    } else if (type === 'humanize') {
      this.switchTab('humanize');
      this.showPanel();
    }
  }

  // Helper methods for floating widget functionality
  copyResult() {
    const resultText = this.panel.querySelector('#resultText');
    if (!resultText || !resultText.textContent.trim()) return;
    
    navigator.clipboard?.writeText(resultText.textContent.trim()).then(() => {
      this.showToast("Copied");
    });
  }

  toggleTheme() {
    // Simple theme toggle - you can enhance this
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    body.setAttribute('data-theme', newTheme);
    this.showToast(`Theme: ${newTheme}`);
  }

  clearInputs() {
    const generateInput = this.panel.querySelector('#generateInput');
    const synonymsInput = this.panel.querySelector('#synonymsInput');
    const humanizeInput = this.panel.querySelector('#humanizeInput');
    const resultPanel = this.panel.querySelector('#resultPanel');
    
    if (generateInput) generateInput.value = "";
    if (synonymsInput) synonymsInput.value = "";
    if (humanizeInput) humanizeInput.value = "";
    if (resultPanel) resultPanel.hidden = true;
  }

  setSampleText() {
    const generateInput = this.panel.querySelector('#generateInput');
    if (generateInput) {
      generateInput.value = "benefits of renewable energy";
    }
  }

  showToast(message) {
    const toast = this.panel.querySelector('#toast');
    if (toast) {
      toast.textContent = message;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 1400);
    }
  }
}

// Initialize DocCraft AI when the page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new DocCraftAI());
} else {
  new DocCraftAI();
}
