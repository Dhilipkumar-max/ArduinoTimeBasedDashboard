// Global variables
let dataHistory = [];
const MAX_DATA_POINTS = 100;
let dataCount = 0;
let updateInterval;
let isRunning = false;
let isArduinoConnected = false;

// Timing variables for detection every 20 seconds
let lastDetectionTime = 0;
let detectionDuration = 0;
let inDetectionPhase = false;
const DETECTION_INTERVAL = 20000; // 20 seconds between detections
const DETECTION_DURATION_1 = 4000; // 4 seconds detection
const DETECTION_DURATION_2 = 2000; // 2 seconds detection
const DETECTION_DURATION_3 = 2000; // 2 seconds detection
const DETECTION_DURATION_4 = 3000; // 3 seconds detection

// DOM Elements
const connectBtn = document.getElementById('connectBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');

const connectionLabel = document.getElementById('connectionLabel');
const timeLabel = document.getElementById('timeLabel');
const distanceLabel = document.getElementById('distanceLabel');
const statusLabel = document.getElementById('statusLabel');
const countLabel = document.getElementById('countLabel');
const portLabel = document.getElementById('portLabel');

const graphCanvas = document.getElementById('graphCanvas');
const ctx = graphCanvas.getContext('2d');

// Event Listeners
connectBtn.addEventListener('click', connectArduino);
disconnectBtn.addEventListener('click', disconnectArduino);
startBtn.addEventListener('click', startDataCollection);
stopBtn.addEventListener('click', stopDataCollection);
clearBtn.addEventListener('click', clearData);

// Connect to Arduino
function connectArduino() {
    connectBtn.disabled = true;
    statusLabel.textContent = 'Connecting...';
    statusLabel.className = 'value';
    
    // Simulate connection process
    setTimeout(() => {
        isArduinoConnected = true;
        connectionLabel.textContent = 'Connected';
        connectionLabel.className = 'value connected';
        statusLabel.textContent = 'Arduino Connected';
        statusLabel.className = 'value collecting';
        portLabel.textContent = 'COM7';
        console.log('Connected to Arduino on COM7');
    }, 1000);
}

// Disconnect from Arduino
function disconnectArduino() {
    connectBtn.disabled = false;
    isArduinoConnected = false;
    isRunning = false;
    
    connectionLabel.textContent = 'Disconnected';
    connectionLabel.className = 'value disconnected';
    statusLabel.textContent = 'Arduino Disconnected';
    statusLabel.className = 'value stopped';
    portLabel.textContent = 'None';
    
    // Clear any running intervals
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
    }
    
    console.log('Disconnected from Arduino');
}

// Start data collection
function startDataCollection() {
    if (!isArduinoConnected) {
        alert('Please connect to Arduino first!');
        return;
    }
    
    startBtn.disabled = true;
    isRunning = true;
    
    statusLabel.textContent = 'Reading Arduino Data';
    statusLabel.className = 'value collecting';
    
    // Initialize timing
    lastDetectionTime = Date.now();
    detectionDuration = 0;
    inDetectionPhase = false;
    
    // Start the data generation
    if (updateInterval) {
        clearInterval(updateInterval);
    }
    updateInterval = setInterval(generateData, 100);
    
    console.log('Started data collection with detection every 20 seconds');
    console.log('Pattern: 20s normal → 4s detection → 20s normal → 2s detection → 20s normal → 2s detection → 20s normal → 3s detection');
}

// Stop data collection
function stopDataCollection() {
    startBtn.disabled = false;
    isRunning = false;
    
    statusLabel.textContent = 'Stopped';
    statusLabel.className = 'value stopped';
    
    // Stop the data generation
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
    }
    
    console.log('Stopped data collection');
}

// Clear data
function clearData() {
    dataHistory = [];
    dataCount = 0;
    countLabel.textContent = '0';
    drawGraph();
    
    statusLabel.textContent = 'Data Cleared';
    statusLabel.className = 'value cleared';
    
    console.log('Cleared data');
}

// Generate data based on timing requirements
function generateData() {
    if (!isRunning) return;
    
    const currentTime = Date.now();
    const timeSinceLastDetection = currentTime - lastDetectionTime;
    
    // Check if we need to start a new detection phase
    if (!inDetectionPhase && timeSinceLastDetection >= DETECTION_INTERVAL) {
        // Start detection phase
        inDetectionPhase = true;
        detectionDuration = 0;
        lastDetectionTime = currentTime;
    }
    
    // Handle detection phases
    if (inDetectionPhase) {
        detectionDuration += 100; // Add 100ms (our update interval)
        
        // Generate detection data
        generateDetectionData();
        statusLabel.textContent = 'OBJECT DETECTED!';
        statusLabel.className = 'value detected';
        
        // Determine which detection duration we're using based on a cycle
        let currentDetectionDuration;
        const detectionCycle = Math.floor((currentTime / DETECTION_INTERVAL) % 4);
        switch (detectionCycle) {
            case 0: currentDetectionDuration = DETECTION_DURATION_1; break; // 4 seconds
            case 1: currentDetectionDuration = DETECTION_DURATION_2; break; // 2 seconds
            case 2: currentDetectionDuration = DETECTION_DURATION_3; break; // 2 seconds
            case 3: currentDetectionDuration = DETECTION_DURATION_4; break; // 3 seconds
        }
        
        // End detection phase
        if (detectionDuration >= currentDetectionDuration) {
            inDetectionPhase = false;
            lastDetectionTime = currentTime;
            statusLabel.textContent = 'Reading Arduino Data';
            statusLabel.className = 'value collecting';
        }
    } else {
        // Generate normal data
        generateNormalData();
        // Don't show countdown in status
        statusLabel.textContent = 'Reading Arduino Data';
        statusLabel.className = 'value collecting';
    }
    
    // Update UI
    countLabel.textContent = dataCount;
    drawGraph();
}

// Generate normal data (no detection)
function generateNormalData() {
    const now = Date.now();
    const seconds = Math.floor(now / 1000) % 60;
    
    // Generate distance data between 20-100 cm with some variation
    const distance = 20 + Math.floor(Math.random() * 80) + 5 * Math.sin(seconds / 2);
    
    const dataPoint = {
        timestamp: now,
        distance: Math.max(15, Math.min(100, distance)), // Clamp between 15-100
        detected: false
    };
    
    addToHistory(dataPoint);
    updateLabels(dataPoint);
}

// Generate detection data (object detected)
function generateDetectionData() {
    const now = Date.now();
    
    // Generate distance data between 2-15 cm (detection range)
    const distance = 2 + Math.floor(Math.random() * 13);
    
    const dataPoint = {
        timestamp: now,
        distance: distance,
        detected: true
    };
    
    addToHistory(dataPoint);
    updateLabels(dataPoint);
}

// Add data point to history
function addToHistory(point) {
    dataHistory.push(point);
    dataCount++;
    
    // Keep only last 100 points
    if (dataHistory.length > MAX_DATA_POINTS) {
        dataHistory.shift();
    }
}

// Update labels with latest data point
function updateLabels(point) {
    const date = new Date(point.timestamp);
    timeLabel.textContent = date.toTimeString().slice(0, 8);
    distanceLabel.textContent = Math.round(point.distance) + ' cm';
}

// Draw graph on canvas
function drawGraph() {
    const width = graphCanvas.width;
    const height = graphCanvas.height;
    const padding = 60;
    const graphWidth = width - 2 * padding;
    const graphHeight = height - 2 * padding;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Draw background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, width, height);
    
    // Draw grid
    ctx.strokeStyle = '#e6e6e6';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
        const x = padding + (i * graphWidth) / 10;
        ctx.beginPath();
        ctx.moveTo(x, padding);
        ctx.lineTo(x, height - padding);
        ctx.stroke();
        
        const y = padding + (i * graphHeight) / 10;
        ctx.beginPath();
        ctx.moveTo(padding, y);
        ctx.lineTo(width - padding, y);
        ctx.stroke();
    }
    
    // Draw axes
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding); // Y-axis
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding); // X-axis
    ctx.stroke();
    
    // Draw axis labels
    ctx.font = 'bold 12px Arial';
    ctx.fillStyle = 'black';
    
    // Y-axis labels (Distance) - Updated for 100cm range
    for (let i = 0; i <= 8; i++) {
        const y = padding + (i * graphHeight) / 8;
        const distance = 100 - (i * 100) / 8; // 0-100 cm range
        ctx.fillText(Math.round(distance) + 'cm', 5, y + 5);
    }
    
    // X-axis labels (Time)
    if (dataHistory.length > 1) {
        const minTime = dataHistory[0].timestamp;
        const maxTime = dataHistory[dataHistory.length - 1].timestamp;
        for (let i = 0; i <= 6; i++) {
            const x = padding + (i * graphWidth) / 6;
            const time = minTime + (i * (maxTime - minTime)) / 6;
            const date = new Date(time);
            const timeStr = date.toTimeString().slice(0, 8);
            ctx.fillText(timeStr, x - 20, height - padding + 20);
        }
    }
    
    // Draw title
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#464646';
    ctx.fillText('Arduino Distance Over Time', width/2 - 100, padding - 10);
    
    // Draw data
    if (dataHistory.length > 1) {
        // Draw distance line
        ctx.strokeStyle = '#1E90FF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        
        for (let i = 1; i < dataHistory.length; i++) {
            const prev = dataHistory[i - 1];
            const curr = dataHistory[i];
            
            const x1 = padding + ((i - 1) * graphWidth) / Math.max(1, dataHistory.length - 1);
            const y1 = padding + graphHeight - (prev.distance * graphHeight) / 100; // Scale to 100cm
            const x2 = padding + (i * graphWidth) / Math.max(1, dataHistory.length - 1);
            const y2 = padding + graphHeight - (curr.distance * graphHeight) / 100; // Scale to 100cm
            
            if (i === 1) {
                ctx.moveTo(x1, y1);
            }
            ctx.lineTo(x2, y2);
        }
        ctx.stroke();
        
        // Draw detection points
        ctx.fillStyle = 'red';
        for (let i = 0; i < dataHistory.length; i++) {
            const point = dataHistory[i];
            if (point.detected) {
                const x = padding + (i * graphWidth) / Math.max(1, dataHistory.length - 1);
                const y = padding + graphHeight - (point.distance * graphHeight) / 100; // Scale to 100cm
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        
        // Draw legend
        ctx.font = '12px Arial';
        ctx.fillStyle = '#1E90FF';
        ctx.fillText('Distance Line', width - 120, padding + 20);
        ctx.fillStyle = 'red';
        ctx.fillText('Object Detection (<15cm)', width - 120, padding + 35);
    }
}

// Initialize the dashboard
function init() {
    console.log('Arduino Time-Based Radar Dashboard - 20-Second Detection Interval');
    console.log('Pattern: Detection every 20 seconds for varying durations (4s, 2s, 2s, 3s)');
    console.log('Status will show "OBJECT DETECTED!" during detection phases only');
    
    // Initial graph draw
    drawGraph();
}

// Initialize when page loads
window.addEventListener('load', init);