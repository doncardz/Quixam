# ❄️ QUIXAM — 8-Bit Retro Exam Reviewer

> **Insert a PDF reviewer. Level up for your exam.**  
> **Quixam** transforms any multiple-choice PDF reviewer into an interactive, untimed **8-bit retro game quiz quest** — wrapped in a cozy animated Christmas pixel theme with falling snow, chiptune music, instant answer checking, and smart explanations.

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=1a1c2c)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-38BDF8?style=for-the-badge&logo=tailwind-css&logoColor=1a1c2c)
![PDF.js](https://img.shields.io/badge/PDF.js-pdfjs--dist-E43B44?style=for-the-badge)
![Untimed](https://img.shields.io/badge/Mode-Untimed_Study-38B764?style=for-the-badge)

---

## ✨ Why Quixam?

Reading walls of static PDF pages before exams is exhausting. **Quixam** turns your PDF study guides into a responsive arcade arena that tests your memory actively, explains every mistake immediately, and keeps study sessions fun — **with zero backend, zero login, and zero timer pressure.**

---

## 🎮 Key Features

- **📄 Smart PDF Question & Answer Parser**
  - Extracts text, font metadata, colors, and highlights directly in the browser using `pdfjs-dist`.
  - Automatically detects correct answers marked via:
    - **Bold fonts** (`Calibri-Bold`, `Arial-Bold`, `Helvetica-Bold`, etc.)
    - **Colored text** (e.g., green/red/blue answer choices)
    - **Yellow / colored PDF highlights** & highlight annotations
    - **Explicit markers** (`Answer: B`, `Ans. B`, `*A.`, `✓ B.`, `(correct)`, full-text `Answer: Polymorphism`)
    - **Trailing `Answer Key` sections** (`1. B`, `2) C`, `3 - A`, etc.)
  - Includes a built-in **Sample Deck** (5 OOP & Data Structures questions) so you can play immediately without a PDF, plus a **Paste Answer Key** shortcut for blank exam sheets.

- **🎄 Animated 8-Bit Christmas Edition UI**
  - Custom HTML5 `<canvas>` pixel winter landscape featuring falling pixel snow, twinkling Christmas lights garland, crescent moon, snow-capped pine trees with ornaments, pixel snowman, gift boxes, Santa hat logo, and candy-cane card borders.
  - Retro `'Press Start 2P'` + `'Space Mono'` typography with crisp pixel borders (`border-4`) and tactile arcade buttons.

- **🎵 Synthesized 8-Bit Chiptune Audio (Web Audio API)**
  - Toggleable **8-Bit Christmas BGM** medley (*Jingle Bells* + *We Wish You a Merry Christmas*) with automatic volume ducking.
  - Instant audio feedback: celebratory **8-bit coin/victory chime** on correct answers and a classic **8-bit "loser" sad trombone** (*wah-wah-wah-waaaah*) when you miss.

- **🔀 Randomized Questions & Color-Coded Progress Bar**
  - Every run shuffles question order with Fisher-Yates randomization so you learn concepts instead of memorizing positions.
  - Clickable per-question segmented progress bar shows **Emerald Green** for correct answers and **Crimson Red** for wrong answers, alongside live `✓ Correct`, `✖ Wrong`, `XP`, and combo **Streak (`★x2`, `★x3`)** counters.

- **💡 Instant Explanations & Smart Hints**
  - Miss a question? Quixam immediately displays a **`» WHY [X] IS CORRECT:`** dialogue box explaining why the right answer matches the prompt.
  - Stuck before guessing? Toggle **`[ ? HINT ]`** for a clue that helps you think without spoiling the letter.

- **⌨️ Arcade Controls & Auto-Save**
  - Keyboard shortcuts: `A`–`D` (or `1`–`4`) to answer, `H` for hint, `←` / `→` to navigate, plus a compact **`JUMP X/Y ▼`** stage-selector popover.
  - Session progress syncs automatically to `localStorage` and wipes cleanly when starting a new PDF.

---

## 📝 Supported PDF Reviewer Formats

Quixam parses standard exam reviewers out of the box, including combinations like:

```text
1. Which sorting algorithm has an average time complexity of O(n log n)?
A. Bubble Sort
B. Merge Sort
C. Insertion Sort
D. Selection Sort
Answer: B
Explanation: Merge Sort divides the array recursively and merges in linear time.

Q2: Which HTTP method retrieves data without side effects?
a) POST
b) DELETE
*c) GET
d) PATCH
```

*(Also supports bolded choices, highlighted choices, colored answer text, inline choices, and an `Answer Key:` section at the end of the PDF.)*

---

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | React 18 + Vite 6 |
| **Styling** | Tailwind CSS 3 + Custom 8-Bit Pixel Utilities |
| **PDF Engine** | `pdfjs-dist` (with locally bundled Vite worker) |
| **Audio** | Pure Web Audio API (zero external audio files) |
| **Persistence** | Browser `localStorage` |

---

## 📂 Project Structure

```text
QUIXAM/
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── App.jsx                         # Session state, localStorage sync & screen flow
    ├── index.css                       # Pixel borders, candy-cane trim & retro utilities
    ├── data/
    │   └── sampleDeck.js               # 5 built-in OOP & Data Structures sample questions
    ├── utils/
    │   ├── pdfParser.js                # PDF extraction, visual/text answer detection, shuffle & explanations
    │   ├── soundEffects.js             # 8-bit Xmas BGM medley + victory/loser chiptune SFX
    │   └── storage.js                  # Clean localStorage session helpers
    └── components/
        ├── LivePixelBackground.jsx     # Animated 8-bit snowy Christmas canvas scene
        ├── PdfUploader.jsx             # Title screen, PDF dropzone & Sample Deck launcher
        ├── QuizArena.jsx               # HUD, red/green progress bar, choices, hints & jump popover
        └── ResultScreen.jsx            # Rank summary, correct/wrong stats & missed-question review log
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+ and **npm**

### Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/doncardz/Quixam.git
cd Quixam

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open **http://localhost:5173/** in your browser, drop a PDF reviewer (or click **Load Sample Deck**), toggle **♫ XMAS BGM**, and start reviewing!

### Production Build

```bash
npm run build
npm run preview
```

---

## 🎄 Built for Stress-Free Exam Grinding

No timers. No accounts. Just crisp 8-bit snow, chiptune beats, and active recall. Good luck on your exams! ⭐
