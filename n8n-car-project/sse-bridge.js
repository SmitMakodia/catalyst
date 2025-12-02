// File: sse-bridge.js
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

let clients = [];

app.use(cors());
app.use(express.json());

// Endpoint for your Car Simulator page to connect to
app.get('/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const clientId = Date.now();
    clients.push({ id: clientId, res: res });
    console.log(`[Bridge] Car Simulator connected. Total clients: ${clients.length}`);

    // Send a welcome message to the newly connected car
    res.write(`data: ${JSON.stringify({ message: "Connection to command bridge established." })}\n\n`);

    req.on('close', () => {
        clients = clients.filter(c => c.id !== clientId);
        console.log(`[Bridge] Car Simulator disconnected. Total clients: ${clients.length}`);
    });
});

// Endpoint for your n8n workflow to send commands to
app.post('/command', (req, res) => {
    const { code } = req.body;
    if (!code) {
        return res.status(400).send({ error: 'Command "code" is required in body' });
    }

    console.log(`[Bridge] Received command from n8n. Broadcasting to clients...`);
    console.log(`[Bridge] ==> ${code}`);

    // Send the command to ALL connected car simulation pages
    clients.forEach(client => {
        client.res.write(`data: ${JSON.stringify({ code: code })}\n\n`);
    });

    res.status(200).send({ success: true, message: "Command broadcasted." });
});

app.listen(PORT, () => {
    console.log(`[Bridge] SSE Bridge Server is live on http://localhost:${PORT}`);
    console.log('Waiting for n8n to send commands to /command...');
    console.log('Waiting for car simulator to connect to /events...');
});
