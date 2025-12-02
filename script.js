document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const carElement = document.getElementById('car');
    const playground = document.getElementById('playground');
    const playgroundViewport = document.getElementById('playground-viewport');
    const trailLine = document.getElementById('trail-line');
    const terminalPanel = document.getElementById('terminal-panel');
    const pinStatesContainer = document.getElementById('pin-states-container');
    const codeEditor = document.getElementById('code-editor');

    // State Objects
    let car = {};
    let camera = { x: 0, y: 0, scale: 1.0 };
    let simulation = {
        trailPoints: [],
        animationFrameId: null,
        recenterIntervalId: null,
        isCodeRunning: false,
        manualControlActive: false,
    };
    
    // Variable to track time for delta-time calculation
    let lastTime = 0;

    const logToTerminal = (message) => {
        const terminal = document.getElementById('terminal');
        terminal.innerHTML += `<p>[${new Date().toLocaleTimeString()}] ${message}</p>`;
        terminal.scrollTop = terminal.scrollHeight;
    };
    
    const virtualArduino = {
        pins: {}, motorPinMapping: { leftFwd: 9, leftRev: 10, rightFwd: 5, rightRev: 6 },
        setup() { this.pins = {}; for (let i=0; i<14; i++) this.pins[i] = {mode:'INPUT',state:'LOW'}; this.updatePinDisplay(); logToTerminal("Arduino initialized."); },
        pinMode(pin, mode) { if(this.pins[pin]){ this.pins[pin].mode = mode.toUpperCase(); this.updatePinDisplay(); logToTerminal(`Pin ${pin} mode set to ${mode}.`);} },
        digitalWrite(pin, state) { if(this.pins[pin] && this.pins[pin].mode === 'OUTPUT'){ this.pins[pin].state = state.toUpperCase(); this.updateMotorsFromPins(); this.updatePinDisplay();} },
        updateMotorsFromPins() { const get = (p) => this.pins[p]?.state==='HIGH'; setMotorState(get(this.motorPinMapping.leftFwd)?1:(get(this.motorPinMapping.leftRev)?-1:0), get(this.motorPinMapping.rightFwd)?1:(get(this.motorPinMapping.rightRev)?-1:0)); },
        updatePinDisplay() {
            let html='<ul>';
            for (let i=0; i<14; i++) {
                html+=`<li><b>Pin ${i}:</b> M=${this.pins[i].mode[0]} S=${this.pins[i].state[0]}</li>`;
            }
            pinStatesContainer.innerHTML = html+'</ul>';
        },
        delay(ms) { logToTerminal(`Delaying for ${ms}ms...`); return new Promise(r => setTimeout(r, ms)); }
    };

    function resetSimulation() {
        logToTerminal("Initializing simulation...");
        if (simulation.animationFrameId) cancelAnimationFrame(simulation.animationFrameId);
        if (simulation.recenterIntervalId) clearInterval(simulation.recenterIntervalId);
        
        Object.assign(car, {
            x: 0, y: 0, angle: 0, width: 24, height: 42,
            speed: 100,
            turnSpeed: 180,
            motors: { left: 0, right: 0 }
        });
        
        camera = { x: 0, y: 0, scale: 1.0 };
        simulation.trailPoints = [];
        simulation.isCodeRunning = false;
        simulation.manualControlActive = false;
        codeEditor.value = '';
        virtualArduino.setup();
        recenterCamera(true);
        lastTime = performance.now();
        simulation.animationFrameId = requestAnimationFrame(mainLoop);
        simulation.recenterIntervalId = setInterval(() => recenterCamera(false), 1000);
        logToTerminal("Simulation ready. Physics are now frame-rate independent.");
    }
    
    function recenterCamera(instant = false) {
        camera.x = car.x;
        camera.y = car.y;
        if (instant) {
            playground.style.transition = 'none';
        }
        updatePlaygroundTransform();
        if (instant) {
            setTimeout(() => {
                playground.style.transition = 'transform 1.5s cubic-bezier(0.4, 0, 0.2, 1)';
            }, 50);
        }
    }

    function updatePlaygroundTransform() {
        const viewportWidth = playgroundViewport.clientWidth;
        const viewportHeight = playgroundViewport.clientHeight;
        const translateX = -camera.x * camera.scale + viewportWidth / 2;
        const translateY = -camera.y * camera.scale + viewportHeight / 2;
        playground.style.transform = `translate(${translateX}px, ${translateY}px) scale(${camera.scale})`;
    }

    function mainLoop(currentTime) {
        simulation.animationFrameId = requestAnimationFrame(mainLoop);
        const deltaTime = (currentTime - lastTime) / 1000;
        lastTime = currentTime;

        if (deltaTime > 0.1) return;

        const { left, right } = car.motors;
        const linearVelocity = ((left + right) / 2) * car.speed;
        const angularVelocity = ((right - left) / 2) * car.turnSpeed;
        
        car.angle += angularVelocity * deltaTime;
        const rad = car.angle * (Math.PI / 180);
        car.x += Math.sin(rad) * linearVelocity * deltaTime;
        car.y -= Math.cos(rad) * linearVelocity * deltaTime;

        carElement.style.transform = `translate(${car.x - car.width/2}px, ${car.y - car.height/2}px) rotate(${car.angle}deg)`;
        
        const now = Date.now();
        if (linearVelocity !== 0 || angularVelocity !== 0) {
            simulation.trailPoints.push({ x: car.x, y: car.y, time: now });
        }
        simulation.trailPoints = simulation.trailPoints.filter(p => now - p.time < 15000);
        trailLine.setAttribute('points', simulation.trailPoints.map(p => `${p.x},${p.y}`).join(' '));
    }
    
    function setMotorState(left, right) {
        if (car.motors.left !== left || car.motors.right !== right) {
            logToTerminal(`Motors: L=${left}, R=${right}`);
        }
        car.motors.left = left;
        car.motors.right = right;
    }

    // New calibration functions from version 2
    async function measureCircleTime(type) {
        if (simulation.isCodeRunning) { logToTerminal("Cannot calibrate while code is running."); return; }
        logToTerminal(`Starting automatic calibration for: ${type.toUpperCase()}`);
        if (simulation.recenterIntervalId) clearInterval(simulation.recenterIntervalId);
        Object.assign(car, { x: 0, y: 0, angle: 0, motors: { left: 0, right: 0 } });
        recenterCamera(true);
        const ANGLE_THRESHOLD = 5.0;
        const PROXIMITY_THRESHOLD = 5.0;
        const startTime = Date.now();
        let state = 0;
        if (type === 'pivot') { setMotorState(-1, 1); } else if (type === 'arc') { setMotorState(0, 1); }
        while (true) {
            await new Promise(resolve => setTimeout(resolve, 20));
            const distance = Math.sqrt(car.x**2 + car.y**2);
            const currentAngle = (car.angle % 360 + 360) % 360;
            if (type === 'pivot') {
                if (state === 0 && currentAngle > 180) { state = 1; logToTerminal("Pivot halfway complete..."); }
                if (state === 1 && currentAngle < ANGLE_THRESHOLD) { break; }
            } else if (type === 'arc') {
                if (state === 0 && distance > 20 && currentAngle > 180) { state = 1; logToTerminal("Arc halfway complete..."); }
                if (state === 1 && distance < PROXIMITY_THRESHOLD && currentAngle < ANGLE_THRESHOLD) { break; }
            }
            if (Date.now() - startTime > 15000) {
                logToTerminal("ERROR: Calibration timed out.");
                setMotorState(0, 0);
                simulation.recenterIntervalId = setInterval(() => recenterCamera(false), 1000);
                return;
            }
        }
        const duration = Date.now() - startTime;
        logToTerminal(`SUCCESS: Measured ${type.toUpperCase()} time: ${duration} ms`);
        setMotorState(0, 0);
        simulation.recenterIntervalId = setInterval(() => recenterCamera(false), 1000);
    }
    
    // ================================================================
    // CODE TO CONNECT TO BRIDGE AND PARSE COMMANDS FROM N8N
    // ================================================================
    
    /**
     * Connects to the SSE bridge server to receive commands.
     */
    const connectToBridge = () => {
        logToTerminal("Connecting to command bridge at http://localhost:3000/events...");
        
        const eventSource = new EventSource('http://localhost:3000/events');

        eventSource.onmessage = async (event) => {
    const data = JSON.parse(event.data);
    
    if (data.code) {
        logToTerminal("Executing new voice command code...");
        
        const code = data.code;
        const api = {
            pinMode: virtualArduino.pinMode.bind(virtualArduino),
            digitalWrite: virtualArduino.digitalWrite.bind(virtualArduino),
            delay: virtualArduino.delay,
            logToTerminal: logToTerminal,
            HIGH: 'HIGH',
            LOW: 'LOW',
            OUTPUT: 'OUTPUT',
            INPUT: 'INPUT'
        };

        try {
            const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
            await (new AsyncFunction(...Object.keys(api), code))(...Object.values(api));
            logToTerminal("Voice command code finished.");
        } catch (e) {
            logToTerminal(`ERROR: ${e.message}`);
        } finally {
            simulation.isCodeRunning = false;
            setMotorState(0, 0);
            virtualArduino.updateMotorsFromPins();
        }
    } else if (data.message) {
        logToTerminal(`[Bridge] ${data.message}`);
    }
};;

        eventSource.onerror = (err) => {
            logToTerminal("Bridge connection failed. Is sse-bridge.js running? Retrying in 5s...");
            console.error("EventSource failed:", err);
            eventSource.close();
            setTimeout(connectToBridge, 5000);
        };
    };

    /**
     * Parses a single command instruction like "MOTOR1Forward 1000".
     * @param {string} commandStr The individual command.
     * @returns {object|null} A parsed command object or null.
     */
    function parseSingleCommand(commandStr) {
        if (!commandStr) return null;
        // Updated Regex to match "MOTOR1Forward 1000" format
        const match = commandStr.trim().match(/^MOTOR(1|2)(Forward|Reverse)\s+(\d+)$/);
        if (!match) {
            logToTerminal(`Error: Invalid command format: "${commandStr}"`);
            return null;
        }
        return {
            motor: match[1] === '1' ? 'left' : 'right', // 'left' or 'right'
            dir: match[2] === 'Forward' ? 1 : -1,       // 1 for forward, -1 for reverse
            dur: parseInt(match[3], 10),
        };
    }

    /**
     * Asynchronously parses and executes a semicolon-separated command string from the LLM.
     * @param {string} commandString The full string, e.g., "MOTOR1Forward 1000;MOTOR2Forward 1000;"
     */
    async function parseAndExecuteCommandString(commandString) {
        if (simulation.isCodeRunning) {
            logToTerminal("Warning: A command is already running. Voice command ignored.");
            return;
        }
        simulation.isCodeRunning = true;
        logToTerminal("Executing new voice command sequence...");
        
        const commands = commandString.trim().replace(/\n/g, ';').split(';').filter(c => c);

        for (let i = 0; i < commands.length; i++) {
            if (!simulation.isCodeRunning) { // Allows manual stop
                logToTerminal("Command execution stopped manually.");
                break;
            }

            const cmd1 = parseSingleCommand(commands[i]);
            if (!cmd1) continue;

            let motorStates = { left: 0, right: 0 };
            let duration = cmd1.dur;
            motorStates[cmd1.motor] = cmd1.dir;
            
            const cmd2 = (i + 1 < commands.length) ? parseSingleCommand(commands[i + 1]) : null;

            if (cmd2 && cmd2.motor !== cmd1.motor) {
                // Two-motor maneuver (e.g., forward, turn)
                motorStates[cmd2.motor] = cmd2.dir;
                duration = Math.max(cmd1.dur, cmd2.dur);
                i++; // Skip next command as we've processed it
                logToTerminal(`> Maneuver: Left=${motorStates.left}, Right=${motorStates.right} for ${duration}ms`);
            } else {
                // Single-motor maneuver
                logToTerminal(`> Maneuver: ${cmd1.motor} ${cmd1.dir > 0 ? 'Fwd':'Rev'} for ${duration}ms`);
            }
            
            setMotorState(motorStates.left, motorStates.right);
            await new Promise(resolve => setTimeout(resolve, duration));
        }

        setMotorState(0, 0); // Stop motors after sequence
        logToTerminal("Voice command sequence finished.");
        simulation.isCodeRunning = false;
    }
    
    // ================================================================
    // END OF NEW CODE
    // ================================================================

    // --- Event Listeners ---
    const keyboardToggle = document.getElementById('keyboard-toggle');
    const activeKeys = new Set();
    
    function updateMotorsFromKeys() {
        if (!keyboardToggle.checked || simulation.isCodeRunning) return;
        const forward = activeKeys.has('ArrowUp');
        const backward = activeKeys.has('ArrowDown');
        const left = activeKeys.has('ArrowLeft');
        const right = activeKeys.has('ArrowRight');
        let targetMotors = { left: 0, right: 0 };
        if (forward && !backward) {
            if (left && !right) { targetMotors = { left: 1, right: 0 }; } 
            else if (right && !left) { targetMotors = { left: 0, right: 1 }; } 
            else { targetMotors = { left: 1, right: 1 }; }
        } else if (backward && !forward) {
            if (left && !right) { targetMotors = { left: -1, right: 0 }; } 
            else if (right && !left) { targetMotors = { left: 0, right: -1 }; } 
            else { targetMotors = { left: -1, right: -1 }; }
        } else if (left && !right) { targetMotors = { left: 1, right: -1 };
        } else if (right && !left) { targetMotors = { left: -1, right: 1 }; }
        setMotorState(targetMotors.left, targetMotors.right);
    }

    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            activeKeys.add(e.key);
            updateMotorsFromKeys();
        }
    });
    window.addEventListener('keyup', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            activeKeys.delete(e.key);
            updateMotorsFromKeys();
        }
    });
    window.addEventListener('blur', () => { activeKeys.clear(); updateMotorsFromKeys(); });
    
    const manualControlMap = { 'forward-btn':[1,1], 'backward-btn':[-1,-1], 'left-btn':[-1,1], 'right-btn':[1,-1] };
    Object.entries(manualControlMap).forEach(([id, state]) => {
        const btn=document.getElementById(id);
        btn.addEventListener('mousedown', () => { if(simulation.isCodeRunning)return; simulation.manualControlActive=true; setMotorState(...state); });
        btn.addEventListener('touchstart', (e) => { e.preventDefault(); if(simulation.isCodeRunning)return; simulation.manualControlActive=true; setMotorState(...state); });
    });
    document.body.addEventListener('mouseup', () => { if(simulation.manualControlActive){ setMotorState(0,0); simulation.manualActive = false; } });
    document.body.addEventListener('touchend', () => { if(simulation.manualControlActive){ setMotorState(0,0); simulation.manualActive = false; } });
    
    document.getElementById('toggle-terminal-btn').addEventListener('click', () => terminalPanel.classList.toggle('visible'));
    document.getElementById('recenter-btn').addEventListener('click', () => recenterCamera(false));
    document.getElementById('calibrate-pivot-btn').addEventListener('click', () => measureCircleTime('pivot')); // Added from version 2
    document.getElementById('calibrate-arc-btn').addEventListener('click', () => measureCircleTime('arc'));     // Added from version 2
    document.getElementById('stop-btn').addEventListener('click', () => { if(simulation.isCodeRunning)logToTerminal("Manual stop pressed."); simulation.isCodeRunning=false; setMotorState(0,0); });
    document.getElementById('reset-sim-btn').addEventListener('click', resetSimulation);
    document.getElementById('zoom-in-btn').addEventListener('click', () => { camera.scale=Math.min(5.0,camera.scale+0.2); recenterCamera(true); });
    document.getElementById('zoom-out-btn').addEventListener('click', () => { camera.scale=Math.max(0.2,camera.scale-0.2); recenterCamera(true); });
    
    document.getElementById('run-code-btn').addEventListener('click', async () => {
        if(simulation.isCodeRunning)return;
        simulation.isCodeRunning=true;
        logToTerminal("Executing IDE code...");
        const code = codeEditor.value;
        const api = {pinMode:virtualArduino.pinMode.bind(virtualArduino),digitalWrite:virtualArduino.digitalWrite.bind(virtualArduino),delay:virtualArduino.delay,logToTerminal:logToTerminal,HIGH:'HIGH',LOW:'LOW',OUTPUT:'OUTPUT',INPUT:'INPUT'};
        try {
            const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
            await (new AsyncFunction(...Object.keys(api), code))(...Object.values(api));
            logToTerminal("IDE code finished.");
        } catch (e) { logToTerminal(`ERROR: ${e.message}`); }
        finally { simulation.isCodeRunning=false; setMotorState(0,0); virtualArduino.updateMotorsFromPins(); }
    });

    // --- Initial Setup ---
    resetSimulation();
    connectToBridge(); // Start listening for commands from n8n
});