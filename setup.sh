#!/bin/bash

# DocCraft AI Setup Script
echo "🚀 Setting up DocCraft AI..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first:"
    echo "   https://nodejs.org/"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install server dependencies
echo "📦 Installing server dependencies..."
cd server
if [ ! -f "package.json" ]; then
    echo "❌ package.json not found in server directory"
    exit 1
fi

npm install

if [ $? -eq 0 ]; then
    echo "✅ Server dependencies installed successfully"
else
    echo "❌ Failed to install server dependencies"
    exit 1
fi

# Check for API key
if [ ! -f "key.txt" ]; then
    echo "⚠️  API key file not found. Creating template..."
    echo "your-openai-api-key-here" > key.txt
    echo "📝 Please edit server/key.txt and add your OpenAI API key"
fi

# Check extension API key
if [ ! -f "../extension/key.txt" ]; then
    echo "⚠️  Extension API key file not found. Creating template..."
    echo "your-openai-api-key-here" > ../extension/key.txt
    echo "📝 Please edit extension/key.txt and add your OpenAI API key"
fi

cd ..

echo ""
echo "🎉 Setup complete! Next steps:"
echo ""
echo "1. Add your OpenAI API key to:"
echo "   - server/key.txt"
echo "   - extension/key.txt"
echo ""
echo "2. Start the server: cd server && npm start"
echo "3. Load the extension in Chrome:"
echo "   - Go to chrome://extensions/"
echo "   - Enable Developer mode"
echo "   - Click 'Load unpacked' and select the 'extension' folder"
echo ""
echo "📖 For detailed instructions, see README.md"
echo ""
echo "🔑 Your OpenAI API key: [YOUR_API_KEY_HERE]"
echo ""
echo "⚠️  Make sure to add this key to both key.txt files!"
