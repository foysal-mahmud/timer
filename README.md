# Focus Timer

A beautiful, animated focus timer application for study sessions. Features a full-screen animated clock with glassmorphism design, preset time cards, and alarm notifications.

## Features

- 🎨 **Beautiful Animated UI**: Full-screen timer with glassmorphism cards and smooth animations
- ⏱️ **Preset Time Cards**: Quick selection for 15, 20, 30, 45, 60, and 90 minutes
- 🔔 **Alarm Warning**: Visual and audio alerts when timer finishes
- 💾 **LocalStorage Persistence**: Timer state persists across page reloads
- 📱 **Fully Responsive**: Works perfectly on mobile, tablet, and desktop
- 🌓 **Dark Mode Support**: Automatic dark/light mode switching
- ⚠️ **Confirmation Modals**: Prevents accidental resets or navigation
- 🎯 **Last Minute Alert**: Red animated border appears in the last minute

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production

```bash
npm run build
npm start
```

## Project Structure

```
timer/
├── app/
│   ├── layout.tsx      # Root layout with theme support
│   ├── page.tsx        # Main timer page
│   └── globals.css     # Global styles
├── public/
│   └── audio/
│       └── alarm.mp3   # Alarm sound file
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

## Customization

### Changing Alarm Sound

Replace the file at `public/audio/alarm.mp3` with your own audio file. Supported formats: MP3, WAV, OGG.

### Adding Custom Preset Times

Edit the `PRESET_TIMES` array in `app/page.tsx`:

```typescript
const PRESET_TIMES = [
  { label: '15 min', minutes: 15 },
  // Add your custom times here
];
```

### Adjusting Alarm Warning Time

Change the alarm threshold in `app/page.tsx`:

```typescript
const isAlarm = timeLeft !== null && timeLeft <= 60 && timeLeft > 0; // Last 1 minute
```

## Technologies Used

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **Lucide React** - Icons

## License

© 2025 Foysal Mahmud
