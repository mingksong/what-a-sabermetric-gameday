# MLB Gameday Tracker - Chrome Extension

A real-time MLB game tracker Chrome Extension that lives in your browser's side panel. Track live games with pitch-by-pitch updates, strike zone visualization, win probability charts, box scores, and advanced analytics — all without leaving your current tab.

## Screenshots

| Schedule | Live View | At-Bat Detail |
|:---:|:---:|:---:|
| ![Schedule](screenshots/2.png) | ![Live View](screenshots/1.png) | ![At-Bat Detail](screenshots/3.png) |
| Browse daily MLB schedule with scores and venues | Live scoreboard, strike zone, pitch sequence, and WPA scenario analysis | Detailed at-bat view with batter vs pitcher matchup and pitch-by-pitch breakdown |

| Scenario & Win Probability | Pitching Analysis | Umpire Accuracy |
|:---:|:---:|:---:|
| ![Scenario & WP](screenshots/4.png) | ![Analysis](screenshots/5.png) | ![Umpire](screenshots/6.png) |
| WPA-based scenario analysis with leverage index and win probability chart | Pitcher arsenal breakdown with usage%, velocity, and whiff rate | Umpire accuracy visualization with missed call locations by team |

## Features

- **Live Game Tracking**: Real-time pitch-by-pitch updates from MLB Stats API
- **Strike Zone Visualization**: SVG-rendered strike zone with pitch location dots, colored by pitch type
- **Win Probability Chart**: Live win probability graph updated after every at-bat
- **Box Score**: Traditional box score with batting and pitching lines
- **Pitching Analysis**: Arsenal breakdown with velocity, whiff rate, and chase rate
- **First Pitch Analysis**: Batter-by-batter first pitch tendencies
- **Batted Ball Log**: Exit velocity, launch angle, and distance for balls in play
- **Umpire Accuracy**: Strike/ball call accuracy visualization by team
- **Scenario Analysis**: WPA-based scenario analysis with leverage index and run expectancy
- **Dark/Light Theme**: Toggle between dark and light modes
- **Configurable Polling**: Choose 5s, 10s, or 15s refresh intervals
- **Side Panel**: Persists across tab navigation — always available

## Prerequisites

- **Google Chrome** (version 114 or later, for Side Panel API support)
- **Node.js** (version 18 or later)
- **npm** (comes with Node.js)

## Installation

### Step 1: Clone or Download the Repository

```bash
git clone <repository-url> mlb-gameday-extension
cd mlb-gameday-extension
```

Or download and extract the ZIP file, then navigate to the folder.

### Step 2: Install Dependencies

```bash
npm install
```

This installs React, Tailwind CSS, Lucide icons, TypeScript, and all build tools.

### Step 3: Build the Extension

```bash
npm run build
```

This compiles TypeScript, bundles the React app, and outputs everything to the `dist/` folder. You should see output like:

```
vite v8.x.x building for production...
✓ 30+ modules transformed.
dist/index.html
dist/background.js
dist/assets/main-XXXXXXXX.js
dist/assets/main-XXXXXXXX.css
✓ built in X.XXs
```

### Step 4: Load the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** by toggling the switch in the top-right corner
3. Click **"Load unpacked"** button in the top-left
4. Navigate to the `dist/` folder inside your project directory and select it
5. The "MLB Gameday Tracker" extension should now appear in your extensions list

### Step 5: Open the Side Panel

1. Click the **MLB Gameday Tracker icon** in the Chrome toolbar (puzzle piece area)
   - If you don't see it, click the puzzle piece icon to find it in the extensions dropdown
   - You can pin it by clicking the pin icon next to it
2. Clicking the extension icon opens the **Side Panel** on the right side of your browser
3. The side panel shows today's MLB schedule automatically

## Usage

### Browsing the Schedule

- The extension opens to today's MLB game schedule
- Use the **left/right arrows** next to the date to navigate between days
- Each game card shows:
  - Team abbreviations and scores
  - Game status (scheduled time, in progress, or final)
  - Current inning for live games

### Watching a Live Game

1. **Click any game card** to enter the live view
2. The top shows the live scoreboard with inning-by-inning scores
3. Use the **tab bar** to switch between views:
   - **Live**: Strike zone + current at-bat details + win probability chart
   - **Box**: Full box score with batting and pitching stats
   - **Analysis**: Pitching arsenal, first pitch analysis, batted ball log
   - **Umpire**: Umpire accuracy chart with team-by-team breakdown
4. Click the **back arrow** in the header to return to the schedule

### Changing Settings

1. Click the **gear icon** in the top-right corner of the header
2. **Poll Interval**: Choose how frequently the extension fetches new data:
   - **5 seconds**: Most responsive, ideal for critical game moments
   - **10 seconds**: Good balance (default)
   - **15 seconds**: Lower bandwidth usage
3. **Theme**: Toggle between Dark mode and Light mode
4. Click anywhere outside the settings panel to close it

### Understanding the Views

#### Strike Zone
- Each dot represents a pitch, colored by pitch type (Four-Seam = red, Slider = blue, etc.)
- The white rectangle is the strike zone
- Larger dots indicate the most recent pitch

#### Win Probability Chart
- Shows home team win probability (0-100%) over the course of the game
- Each point represents the state after an at-bat
- Hover information shows the specific probability at each point

#### Box Score
- Standard baseball box score format
- Batting: AB, R, H, RBI, BB, SO, AVG
- Pitching: IP, H, R, ER, BB, SO, ERA

#### Pitching Analysis
- **Arsenal Tab**: Pitch type breakdown with count, velocity range, whiff%, and chase%
- **First Pitch Tab**: First pitch tendencies for each batter
- **Batted Ball Tab**: Exit velocity, launch angle, distance, and trajectory

#### Umpire Accuracy
- Overall accuracy percentage
- Missed calls breakdown (balls called strikes, strikes called balls)
- Visual chart showing call accuracy by team

## Development

### Running in Development Mode

```bash
npm run dev
```

This starts a Vite dev server at `http://localhost:5173`. Note that Chrome extension APIs (`chrome.storage`, `chrome.sidePanel`) are **not available** in dev mode, so settings will fall back to `localStorage`. This is useful for UI development and testing.

### Building for Production

```bash
npm run build
```

After building, reload the extension in `chrome://extensions/` by clicking the refresh icon on the MLB Gameday Tracker card.

### Project Structure

```
mlb-gameday-extension/
├── public/
│   ├── manifest.json          # Chrome Extension manifest v3
│   ├── icon-16.png            # Extension icon (16x16)
│   ├── icon-48.png            # Extension icon (48x48)
│   └── icon-128.png           # Extension icon (128x128)
├── src/
│   ├── main.tsx               # React entry point
│   ├── App.tsx                # App shell with ThemeProvider
│   ├── background.ts          # Service worker (opens side panel)
│   ├── index.css              # Tailwind CSS entry
│   ├── contexts/
│   │   └── ThemeContext.tsx    # Dark/light theme context
│   ├── hooks/
│   │   ├── useMlbRelay.ts     # Live game data polling hook
│   │   ├── useMlbSchedule.ts  # MLB schedule fetching hook
│   │   └── useSettings.ts     # Settings persistence hook
│   ├── components/
│   │   ├── Header.tsx         # Top bar with back/settings
│   │   ├── GameCard.tsx       # Schedule game card
│   │   ├── SettingsPanel.tsx   # Settings overlay
│   │   ├── StrikeZone.tsx     # SVG strike zone
│   │   ├── WinProbChart.tsx   # SVG win probability chart
│   │   ├── BoxScore.tsx       # Box score table
│   │   ├── ScenarioPanel.tsx  # WP scenario analysis
│   │   ├── AtBatDetail.tsx    # At-bat detail panel
│   │   ├── UmpireAccuracy.tsx # Umpire accuracy chart
│   │   ├── AnalysisPanel.tsx  # Analysis tabs container
│   │   ├── PitcherArsenal.tsx # Pitch arsenal table
│   │   ├── FirstPitchChart.tsx# First pitch analysis
│   │   └── BattedBallLog.tsx  # Batted ball log
│   ├── pages/
│   │   └── GamedayPage.tsx    # Main page (schedule + live)
│   ├── types/
│   │   └── index.ts           # TypeScript interfaces
│   └── utils/
│       ├── pitchTypes.ts      # Pitch type names and colors
│       ├── umpireAccuracy.ts  # Umpire accuracy calculations
│       └── wpMatrix.ts        # Win probability estimation
├── index.html                 # Side panel HTML entry
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── .gitignore
```

## Technical Notes

- **Data Source**: MLB Stats API (`statsapi.mlb.com`) — public, no authentication required
- **No CORS Issues**: Chrome extensions with `host_permissions` can fetch cross-origin
- **Timezone**: All game times displayed in ET (Eastern Time)
- **Bundle Size**: ~75KB gzipped (React + Tailwind + SVG components, no heavy chart libraries)

### Scenario Analysis Limitations

The WPA-based scenario analysis currently uses a **simplified logistic model** for win probability estimation. Known limitations:

- **Limited base-state coverage**: Run expectancy distributions are only available for bases-empty situations (0, 1, 2 outs). When runners are on base, the model falls back to the bases-empty distribution, which underestimates run-scoring probability.
- **Approximate leverage index**: The leverage index is derived from the simplified WP model rather than a full historical play-by-play database, so values may differ from official LI calculations.
- **No extra-innings model**: The WP model does not account for extra-inning runner-on-second rules or other post-regulation scenarios.

A future version could integrate a full 288-state (8 base states x 3 outs x 12 innings) run expectancy matrix derived from historical MLB play-by-play data for more accurate scenario analysis.

## Troubleshooting

### Extension icon doesn't appear
- Go to `chrome://extensions/` and verify the extension is enabled
- Click the puzzle piece icon in the toolbar to see all extensions
- Pin the MLB Gameday Tracker extension

### Side panel doesn't open
- Make sure you're on Chrome 114+ (check `chrome://version/`)
- Try disabling and re-enabling the extension
- Check the extension's error log in `chrome://extensions/` → Details → Errors

### No games showing
- The MLB regular season typically runs April through October
- Check if you're viewing the correct date (use the arrow buttons)
- During the offseason, the schedule will be empty

### Data not updating
- Check your polling interval in settings (gear icon)
- The MLB Stats API has a slight delay (15-30 seconds) from real-time
- Try reloading the extension from `chrome://extensions/`

### Build errors
- Ensure Node.js 18+ is installed: `node --version`
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Clear the build output: `rm -rf dist && npm run build`

## License

MIT
