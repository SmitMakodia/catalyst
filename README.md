
# 🎙️ CATALYST: Voice-Powered Zero-Shot Task Automation Engine

[![n8n](https://img.shields.io/badge/n8n-Workflow%20Automation-FF6D5A?logo=n8n&logoColor=white)](https://n8n.io/)
[![Google Gemini](https://img.shields.io/badge/Google-Gemini%202.0-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![AssemblyAI](https://img.shields.io/badge/AssemblyAI-Speech--to--Text-00D9FF)](https://www.assemblyai.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Node.js](https://img.shields.io/badge/Node.js-SSE%20Bridge-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

An end-to-end, event-driven system that translates **natural language voice commands** into **executable JavaScript code** for a virtual robot car. CATALYST demonstrates the power of **Zero-Shot LLM Prompting**, **Workflow Orchestration**, and **Real-Time Event Streaming** to achieve intelligent task automation without any prior training on specific commands.

---

## 🎥 Project Demo

> **Click the image below to watch the full walkthrough:**

[![Watch the video](https://img.youtube.com/vi/qUxfRfyD4wU/0.jpg)](https://youtu.be/qUxfRfyD4wU)


---

## 🏗️ System Architecture

CATALYST follows a **three-layer microservice architecture** separating Voice Processing, AI Code Generation, and Real-Time Execution.

```mermaid
graph TD
    subgraph User_Interface_Layer
        A[User Voice Input] -->|HTTP POST| B[Controller HTML]
        B -->|Audio Binary| C[n8n Webhook]
    end

    subgraph AI_Processing_Layer
        C -->|Binary Upload| D[AssemblyAI Upload API]
        D -->|Audio URL| E[AssemblyAI Transcription API]
        E -->|Polling Wait 10s| F[Transcription Status Check]
        F -->|Text Command| G[Google Gemini 2.0 Flash LLM]
        G -->|Zero-Shot Prompt| H[Generated JavaScript Code]
    end

    subgraph Execution_Layer
        H -->|Code String| I[Code Parser & Validator]
        I -->|Clean JS| J[HTTP POST to SSE Bridge]
        J -->|Server-Sent Event| K[Virtual Arduino Simulator]
        K -->|Execute Code| L[Physics Engine]
        L -->|Visual Feedback| M[Canvas Renderer]
    end

    subgraph Monitoring_Layer
        K -.->|Terminal Logs| N[Real-Time Console]
        L -.->|Trail SVG| O[Movement Visualization]
    end
```

---

## 🚀 Key Features

### 1. **Voice-to-Code Pipeline**
- **AssemblyAI Integration:** Converts spoken commands (e.g., *"drive in a square"*) into text with industry-leading accuracy.
- **Zero-Shot LLM Prompting:** Google Gemini 2.0 Flash generates valid JavaScript **without any fine-tuning**, using a 2,000+ word system prompt that enforces:
  - Calibrated physics timings (e.g., 90° pivot = 490ms)
  - Single-line code output (no functions or Arduino C syntax)
  - Strict pin-level motor control logic

### 2. **Advanced Workflow Orchestration (n8n)**
- **Event-Driven Architecture:** 14-node workflow handles:
  - Webhook reception → Binary data extraction → API chaining → LLM inference → HTTP POST
- **Error Handling:** Conditional branching validates command presence before processing
- **Async Processing:** Uses `Wait` nodes to poll AssemblyAI transcription status (10s intervals)

### 3. **Real-Time Communication Bridge**
- **Server-Sent Events (SSE):** Node.js Express server maintains persistent connections to push generated code to the frontend **instantly**
- **Decoupled Architecture:** n8n backend and JavaScript frontend communicate via HTTP + SSE (no direct coupling)

### 4. **Physics-Based Virtual Robot Simulator**
- **Frame-Rate Independent Motion:** Uses `requestAnimationFrame` with delta-time calculations for consistent movement across devices
- **Calibrated Kinematics:** 
  - Stationary Pivot: 490ms for 90°, 1960ms for 360°
  - Wide Arc Turn: 4015ms for full circle
  - Linear movement: 100 px/s forward velocity
- **Visual Debugging:** SVG trail rendering, real-time pin state display, terminal logging

### 5. **Virtual Arduino Environment**
- **14-Pin Simulation:** Tracks `pinMode` and `digitalWrite` states for digital pins 0-13
- **Motor Abstraction:** Maps 4 control pins (9, 10, 5, 6) to differential drive logic
- **Async Delay Support:** Implements `await delay(ms)` for time-based control sequences

---

## 🛠️ Tech Stack

| Component | Technology | Use Case |
|:----------|:-----------|:---------|
| **Workflow Engine** | n8n.io | Orchestrates API calls, data transformation, error handling |
| **Speech-to-Text** | AssemblyAI | Converts audio to text via REST API |
| **LLM** | Google Gemini 2.0 Flash | Zero-shot code generation with structured prompting |
| **Backend** | Node.js + Express | SSE bridge for real-time code streaming |
| **Frontend** | Vanilla JavaScript (ES6+) | Physics engine, Arduino simulator, UI rendering |
| **Styling** | CSS3 (Grid, Flexbox) | Responsive control panel and viewport |

---

## 💻 Installation & Setup

### Prerequisites

1. **n8n** installed (Docker or npm: `npm install n8n -g`)
2. **Node.js** (v16+ for ES6 module support)
3. **API Keys:**
   - [AssemblyAI API Key](https://www.assemblyai.com/dashboard/signup) (Free tier: 100 hrs/month)
   - [Google Gemini API Key](https://ai.google.dev/) (Free tier available)

---

### Step 1: Clone the Repository

```
git clone https://github.com/yourusername/CATALYST.git
cd CATALYST
```

---

### Step 2: Import n8n Workflow

1. Start n8n:
   ```
   n8n start
   ```
2. Open [http://localhost:5678](http://localhost:5678)
3. Go to **Workflows** → **Import from File**
4. Select `CATALYST.json` from the repo
5. **Configure Credentials:**
   - Add your **AssemblyAI API Key** in HTTP Request nodes (Headers: `Authorization: YOUR_KEY`)
   - Add your **Google Gemini API Key** in the `Google Gemini Chat Model` node

---

### Step 3: Start the SSE Bridge Server

```
cd backend
node sse-bridge.js
```

The server will start on `http://localhost:3000` and listen for:
- `/command` (POST) - Receives generated code from n8n
- `/events` (GET) - Streams code to frontend via SSE

---

### Step 4: Launch the Simulator

Open `index.html` in a modern browser (Chrome/Edge recommended):

```
# Option 1: Use VS Code Live Server extension
# Option 2: Use Python HTTP server
python -m http.server 8080
# Then navigate to http://localhost:8080
```

---

### Step 5: Test Voice Commands

1. Open `controller.html` in another browser tab
2. Click **"Start Recording"**
3. Speak a command (e.g., *"move forward 2 seconds"* or *"drive in a circle"*)
4. Click **"Stop Recording"**
5. Watch the n8n workflow execute and the robot respond in real-time!

---

## 📂 Project Structure

```
CATALYST/
├── frontend/
│   ├── index.html              # Main simulator viewport
│   ├── controller.html         # Voice/text input interface
│   ├── script.js               # Physics engine + Arduino VM (18KB)
│   └── style.css               # UI styling (Grid layout)
├── backend/
│   └── sse-bridge.js           # Node.js SSE server
├── workflows/
│   └── CATALYST.json           # n8n workflow (14 nodes)
├── docs/
│   ├── PROMPT_ENGINEERING.md   # LLM system prompt design
│   └── CALIBRATION_GUIDE.md    # Physics tuning methodology
└── README.md                   # This file
```

---

## 🎯 Example Commands You Can Try

| Voice Command | Generated Code (Simplified) | Result |
|:--------------|:-----------------------------|:-------|
| *"Move forward 2 seconds"* | `pinMode(9,OUTPUT);digitalWrite(9,HIGH);...await delay(2000);...` | Car drives straight for 2s |
| *"Turn left 90 degrees"* | `pinMode(9,OUTPUT);pinMode(6,OUTPUT);digitalWrite(9,HIGH);digitalWrite(6,HIGH);await delay(490);...` | Stationary pivot turn |
| *"Drive in a square"* | `logToTerminal("Square");...await delay(1000);...await delay(490);...` (4x loop) | Executes 4 forward + turn cycles |
| *"Do a figure eight"* | `const t=4015;while(true){digitalWrite(9,HIGH);await delay(t);digitalWrite(5,HIGH);await delay(t);}` | Infinite arc pattern |

---

## 🧪 Testing & Calibration

### Manual Calibration (Built-In)
The simulator includes auto-calibration buttons:
1. Click **"Calibrate Pivot"** → Measures time for 360° stationary turn
2. Click **"Calibrate Arc"** → Measures time for 360° wide circle
3. Update the LLM prompt in n8n with new timings if hardware changes

### Testing Text Commands (No Voice)
In `controller.html`:
- Type commands directly in the textarea
- Click **"Send Text Command"**
- Bypasses AssemblyAI for faster iteration

---

## 📈 Performance Metrics

- **End-to-End Latency:** 4.7s - 11.6s (voice → code → execution)
  - AssemblyAI transcription: ~3-5s
  - Gemini inference: ~1-3s
  - Network + SSE: <1s
- **Code Generation Success Rate:** ~92% (valid JavaScript on first try)
- **Physics Accuracy:** ±3% deviation on calibrated movements

---

## 🔐 Security & Best Practices

✅ **Implemented:**
- API keys stored in n8n credentials (not in JSON)
- CORS restricted to `localhost:8080`
- Code sandboxing via `AsyncFunction` (no `eval`)

⚠️ **For Production:**
- Enable webhook authentication in n8n
- Use HTTPS for all API calls
- Implement rate limiting on SSE bridge
- Sanitize LLM outputs before execution

---

## 🚧 Known Limitations & Future Work

### Current Limitations
- **Latency:** 5-10s delay not suitable for time-critical tasks (e.g., obstacle avoidance)
- **English-Only:** AssemblyAI and Gemini prompts are English-centric
- **Cloud Dependency:** Requires internet for AssemblyAI + Gemini APIs
- **Complex Commands:** Struggles with multi-conditional logic (e.g., *"move until you see red"*)

### Planned Improvements
- [ ] **Edge Deployment:** Run Whisper (local STT) + Gemma-7B (local LLM) for <2s latency
- [ ] **Physical Robot Integration:** Connect to Arduino/ESP32 via WebSerial API
- [ ] **Multi-Modal Input:** Add gesture control via MediaPipe hand tracking
- [ ] **Memory System:** Implement conversation history for context-aware commands
- [ ] **Multi-Language Support:** Train custom Whisper model for Hindi/Spanish/etc.

---
