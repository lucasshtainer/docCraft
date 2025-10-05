# DocCraft AI

A powerful AI writing assistant for Google Docs with a modern floating widget interface, similar to Grammarly.

## 🚀 Features

- **Floating Widget Interface**: Bottom-right positioned button with slide-up panel
- **AI Content Generation**: Generate high-quality content from prompts
- **Smart Synonyms**: Find alternative words with definitions and examples
- **Text Humanization**: Make AI-generated text sound more natural
- **Modern UI**: Beautiful, responsive design with dark/light theme support
- **Smart Interactions**: Auto-populates inputs when you select text
- **Keyboard Shortcuts**: Cmd/Ctrl + Enter to run actions
- **Real-time Integration**: Works seamlessly within Google Docs

## 📁 Project Structure

```
doccraft-ai/
├── extension/           # Chrome Extension
│   ├── manifest.json   # Extension configuration
│   ├── content.js      # Content script with floating widget
│   ├── panel.js        # Panel functionality
│   ├── service_worker.js # Background service
│   └── assets/         # Icons and images
├── server/             # Node.js Backend
│   ├── server.js       # Main server file
│   ├── services/       # AI service integration
│   └── middleware/     # Request validation
└── README.md
```

## 🛠️ Setup

### Prerequisites

- Node.js (v14 or higher)
- OpenAI API key
- Chrome browser

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/lucasshtainer/docCraft.git
   cd docCraft
   ```

2. **Set up the server**
   ```bash
   cd server
   npm install
   ```

3. **Configure API key**
   - Create a `key.txt` file in the `server/` directory
   - Add your OpenAI API key to the file
   - Also create a `key.txt` file in the `extension/` directory with the same key

4. **Start the server**
   ```bash
   npm start
   ```

5. **Load the extension**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `extension/` folder

## 🎯 Usage

### In Google Docs

1. **Open Google Docs** and create a new document
2. **Look for the floating button** in the bottom-right corner
3. **Click the button** to open the DocCraft AI panel
4. **Choose your feature**:
   - **Write**: Generate content from prompts
   - **Synonyms**: Find alternative words
   - **Humanize**: Make text more natural

### Features

- **Generate Content**: Enter a topic and get AI-generated paragraphs
- **Find Synonyms**: Type a word to get alternatives with definitions
- **Humanize Text**: Paste AI text to make it sound more natural
- **Smart Selection**: Select text in Google Docs to auto-populate inputs
- **Keyboard Shortcuts**: Use Cmd/Ctrl + Enter for quick actions

## 🔧 API Integration

The extension connects to a local Node.js server that handles AI requests:

- **Generate**: `POST /api/generate` - Generate content from prompts
- **Synonyms**: `POST /api/synonyms` - Find word alternatives
- **Humanize**: `POST /api/humanize` - Make text more natural

## 🎨 Customization

### Themes
- **Light/Dark Mode**: Automatic based on system preference
- **Accent Colors**: Violet (default), Teal, Blue, Amber, Pink
- **Density**: Cozy, Compact, Comfortable

### Settings
- Click the settings button in the panel header
- Customize accent colors and interface density
- Toggle between light and dark themes

## 🔒 Security

- API keys are stored locally in `key.txt` files
- No data is sent to external servers except OpenAI
- All processing happens on your local machine
- Keys are excluded from version control

## 🚀 Development

### Running in Development

1. **Start the server**:
   ```bash
   cd server
   npm start
   ```

2. **Load the extension** in Chrome developer mode

3. **Make changes** to the extension files

4. **Reload the extension** in Chrome to see changes

### Building for Production

1. **Test the extension** thoroughly
2. **Package the extension**:
   - Zip the `extension/` folder
   - Upload to Chrome Web Store

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/lucasshtainer/docCraft/issues) page
2. Create a new issue with detailed information
3. Include steps to reproduce any bugs

## 🙏 Acknowledgments

- OpenAI for the powerful GPT API
- Google Docs for the excellent platform
- The open-source community for inspiration

---

**Made with ❤️ for better writing**