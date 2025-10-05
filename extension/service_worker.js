// DocCraft AI Service Worker
// Handles context menu, background tasks, and message passing

class DocCraftServiceWorker {
  constructor() {
    this.init();
  }

  init() {
    this.setupContextMenus();
    this.setupMessageHandling();
    this.setupInstallation();
  }

  setupContextMenus() {
    // Create context menu items when extension is installed
    chrome.runtime.onInstalled.addListener(() => {
      // Clear existing context menus
      chrome.contextMenus.removeAll();

      // Add context menu for text selection
      chrome.contextMenus.create({
        id: 'doccraft-synonyms',
        title: 'Find Synonyms',
        contexts: ['selection'],
        documentUrlPatterns: ['https://docs.google.com/document/*']
      });

      chrome.contextMenus.create({
        id: 'doccraft-humanize',
        title: 'Humanize Selection',
        contexts: ['selection'],
        documentUrlPatterns: ['https://docs.google.com/document/*']
      });

      chrome.contextMenus.create({
        id: 'doccraft-separator',
        type: 'separator',
        contexts: ['selection'],
        documentUrlPatterns: ['https://docs.google.com/document/*']
      });

      chrome.contextMenus.create({
        id: 'doccraft-panel',
        title: 'Open DocCraft AI',
        contexts: ['all'],
        documentUrlPatterns: ['https://docs.google.com/document/*']
      });
    });

    // Handle context menu clicks
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      this.handleContextMenuClick(info, tab);
    });
  }

  setupMessageHandling() {
    // Handle messages from content scripts and popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });
  }

  setupInstallation() {
    // Handle extension installation/update
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === 'install') {
        this.handleFirstInstall();
      } else if (details.reason === 'update') {
        this.handleUpdate(details.previousVersion);
      }
    });
  }

  handleContextMenuClick(info, tab) {
    switch (info.menuItemId) {
      case 'doccraft-synonyms':
        this.sendMessageToTab(tab.id, {
          action: 'contextMenuAction',
          type: 'synonyms',
          selectedText: info.selectionText
        });
        break;

      case 'doccraft-humanize':
        this.sendMessageToTab(tab.id, {
          action: 'contextMenuAction',
          type: 'humanize',
          selectedText: info.selectionText
        });
        break;

      case 'doccraft-panel':
        this.sendMessageToTab(tab.id, {
          action: 'showPanel'
        });
        break;
    }
  }

  handleMessage(request, sender, sendResponse) {
    switch (request.action) {
      case 'getSelection':
        this.getCurrentSelection(sender.tab.id, sendResponse);
        break;

      case 'insertText':
        this.insertTextIntoDocument(sender.tab.id, request.text, sendResponse);
        break;

      case 'getTabInfo':
        this.getTabInfo(sender.tab, sendResponse);
        break;

      case 'logAnalytics':
        this.logAnalytics(request.data);
        sendResponse({ success: true });
        break;

      case 'getApiKey':
        this.getApiKey(sendResponse);
        break;

      case 'openAIChat':
        this.openAIChat(request.messages, sendResponse);
        break;

      default:
        sendResponse({ error: 'Unknown action' });
    }
  }

  async getCurrentSelection(tabId, sendResponse) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, {
        action: 'getSelection'
      });
      sendResponse({ success: true, selection: response.selection });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async insertTextIntoDocument(tabId, text, sendResponse) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, {
        action: 'insertText',
        text: text
      });
      sendResponse({ success: true, result: response.result });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  getTabInfo(tab, sendResponse) {
    const info = {
      url: tab.url,
      title: tab.title,
      isGoogleDocs: tab.url.includes('docs.google.com/document'),
      timestamp: Date.now()
    };
    sendResponse({ success: true, info });
  }

  logAnalytics(data) {
    // Analytics logging - can be extended to send to external services
    console.log('DocCraft Analytics:', {
      event: data.event,
      timestamp: Date.now(),
      data: data
    });

    // Store analytics data locally (in a real app, you'd send to analytics service)
    chrome.storage.local.get(['analytics'], (result) => {
      const analytics = result.analytics || [];
      analytics.push({
        ...data,
        timestamp: Date.now()
      });

      // Keep only last 1000 events to prevent storage bloat
      if (analytics.length > 1000) {
        analytics.splice(0, analytics.length - 1000);
      }

      chrome.storage.local.set({ analytics });
    });
  }

  sendMessageToTab(tabId, message) {
    chrome.tabs.sendMessage(tabId, message).catch(error => {
      console.error('Error sending message to tab:', error);
    });
  }

  handleFirstInstall() {
    // Show welcome message or setup instructions
    console.log('DocCraft AI installed successfully!');
    
    // Set default settings
    chrome.storage.sync.set({
      settings: {
        apiUrl: 'http://localhost:3000',
        autoInsert: true,
        showTooltips: true,
        theme: 'light'
      }
    });
  }

  handleUpdate(previousVersion) {
    console.log(`DocCraft AI updated from ${previousVersion} to current version`);
    
    // Handle any migration logic here
    this.migrateSettings(previousVersion);
  }

  migrateSettings(previousVersion) {
    // Handle settings migration between versions
    chrome.storage.sync.get(['settings'], (result) => {
      const settings = result.settings || {};
      
      // Add any new default settings for new versions
      if (!settings.apiUrl) {
        settings.apiUrl = 'http://localhost:3000';
      }
      
      chrome.storage.sync.set({ settings });
    });
  }

  async getApiKey(sendResponse) {
    try {
      const response = await fetch(chrome.runtime.getURL('key.txt'));
      
      if (!response.ok) {
        throw new Error(`Failed to load key.txt: ${response.status}`);
      }
      
      const apiKey = await response.text();
      const trimmedKey = apiKey.trim();
      
      if (!trimmedKey || trimmedKey === 'your-openai-api-key-here') {
        throw new Error('API key not configured. Please add your OpenAI API key to key.txt');
      }
      
      sendResponse({ success: true, apiKey: trimmedKey });
    } catch (error) {
      console.error('DocCraft AI: Error loading API key:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async openAIChat(messages, sendResponse) {
    try {
      // Get API key first
      const keyResponse = await this.getApiKey();
      if (!keyResponse.success) {
        sendResponse({ success: false, error: keyResponse.error });
        return;
      }

      console.log('DocCraft AI: Making OpenAI API call...');
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${keyResponse.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: messages,
          max_tokens: 1000,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('DocCraft AI: OpenAI API error:', response.status, errorText);
        throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('DocCraft AI: OpenAI API response:', data);
      
      sendResponse({ 
        success: true, 
        content: data.choices[0].message.content 
      });
    } catch (error) {
      console.error('DocCraft AI: OpenAI API error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
}

// Initialize service worker
new DocCraftServiceWorker();

// Handle extension lifecycle events
chrome.runtime.onStartup.addListener(() => {
  console.log('DocCraft AI service worker started');
});

chrome.runtime.onSuspend.addListener(() => {
  console.log('DocCraft AI service worker suspended');
});

// Handle alarms for periodic tasks
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'cleanupAnalytics') {
    // Clean up old analytics data
    chrome.storage.local.get(['analytics'], (result) => {
      const analytics = result.analytics || [];
      const cutoff = Date.now() - (30 * 24 * 60 * 60 * 1000); // 30 days
      const filtered = analytics.filter(item => item.timestamp > cutoff);
      
      chrome.storage.local.set({ analytics: filtered });
    });
  }
});

// Set up periodic cleanup alarm
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('cleanupAnalytics', {
    delayInMinutes: 60,
    periodInMinutes: 24 * 60 // Daily
  });
});
