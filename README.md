# 🍅 Pomodoro & Todo Focus

A beautiful Chrome extension that replaces your New Tab with a powerful Pomodoro timer, task manager, website blocker, and ambient focus sounds — all in one stunning interface.

![Pomodoro & Todo Focus](public/icons/icon128.png)

## ✨ Features

### ⏱️ Pomodoro Timer
- **25/5/15** minute intervals (Focus / Short Break / Long Break)
- Beautiful animated timer circle with real-time countdown
- Desktop notifications when sessions complete
- Persistent timer — continues running across tabs via Chrome alarms

### ✅ Todo List
- Create, edit, and delete tasks
- Track estimated vs. actual Pomodoro sessions per task
- Mark tasks as complete with satisfying animations
- Data persists across browser sessions

### 🚫 Website Blocker
- Block distracting websites during focus sessions (Facebook, YouTube, Twitter, etc.)
- Add/remove sites from your custom blocklist
- Automatic blocking — activates when Pomodoro starts, deactivates when it ends
- Friendly "blocked" page with motivational message

### 🎵 Ambient Focus Sounds
- **6 ambient soundscapes**: Drizzle, Ocean, Forest, Campfire, White Noise, Café
- All generated procedurally via Web Audio API (no external files needed)
- Volume control with smooth playback
- Play/pause with floating music button

### 📊 Focus Report Dashboard
- **Today / Week / Total** focus time statistics
- 28-day heatmap timeline
- Weekly & monthly bar charts
- Mini calendar with focus highlights
- Focus goals with progress bars
- Task completion tracking
- Streak counter 🔥

### 🌐 Multi-language Support
- English 🇬🇧
- Vietnamese 🇻🇳
- Auto-detects browser language

### 🌙 Dark / Light Theme
- Toggle between dark and light modes
- Preferences saved automatically

## 🚀 Installation

### From Chrome Web Store
*(Coming soon)*

### Manual Installation (Developer Mode)
1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run build
   ```
4. Open Chrome and go to `chrome://extensions/`
5. Enable **Developer Mode** (top right toggle)
6. Click **Load unpacked** and select the `dist` folder

## 🛠️ Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Create distribution zip
npm run zip
```

## 📦 Project Structure

```
pomodoro-extension/
├── public/
│   ├── _locales/           # Chrome i18n (en, vi)
│   │   ├── en/messages.json
│   │   └── vi/messages.json
│   ├── icons/              # Extension icons (16, 32, 48, 128)
│   ├── background.js       # Service worker (website blocker + alarms)
│   ├── block.html          # Blocked website page
│   └── manifest.json       # Chrome Extension manifest v3
├── src/
│   ├── components/
│   │   ├── BlockWebsite.jsx
│   │   ├── FocusSoundPlayer.jsx
│   │   ├── ReportModal.jsx
│   │   └── TodoList.jsx
│   ├── hooks/
│   │   └── useSound.js
│   ├── utils/
│   │   └── storage.js
│   ├── App.jsx
│   ├── i18n.js
│   └── index.css
├── index.html
├── vite.config.js
└── package.json
```

## 🔒 Privacy Policy

This extension:
- **Does NOT collect** any personal data
- **Does NOT transmit** any data to external servers
- All data (tasks, settings, focus history) is stored **locally** in Chrome's `chrome.storage.local`
- No analytics, no tracking, no cookies

## 📝 Permissions Explained

| Permission | Why it's needed |
|---|---|
| `storage` | Save tasks, settings, focus history, and blocklist locally |
| `declarativeNetRequest` | Block distracting websites during Pomodoro sessions |
| `declarativeNetRequestWithHostAccess` | Apply blocking rules to all URLs |
| `alarms` | Keep the Pomodoro timer running in the background across tabs |
| `<all_urls>` (host) | Required by `declarativeNetRequest` to redirect blocked sites |

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

Made with ❤️ for productivity enthusiasts.
