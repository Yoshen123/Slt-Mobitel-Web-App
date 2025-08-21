const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const port = 3000;

// Enhanced CORS configuration for iframe support
const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        // List of allowed origins
        const allowedOrigins = [
            'http://localhost:3000',
            'http://localhost:8080',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:8080',
            'https://your-domain.com',
            'https://your-ai-chat-domain.com'
        ];
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true, // Allow cookies and credentials
    optionsSuccessStatus: 200, // Support legacy browsers
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Origin',
        'X-Requested-With',
        'Content-Type',
        'Accept',
        'Authorization',
        'Cache-Control',
        'X-Frame-Options'
    ]
};

// Apply CORS middleware
app.use(cors(corsOptions));

// Additional security headers for iframe support
app.use((req, res, next) => {
    // Allow iframe embedding from specific origins
    res.setHeader('X-Frame-Options', 'SAMEORIGIN'); // or 'DENY' for no iframes
    
    // Content Security Policy for iframe support
    res.setHeader('Content-Security-Policy', 
        "frame-ancestors 'self' https://your-domain.com https://localhost:*"
    );
    
    // Additional security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    next();
});

// Middleware
app.use(express.json());
app.use(express.static('public')); // Serve static files

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
}

// Existing endpoints
app.get('/api/hello', (req, res) => {
    res.json({ 
        message: 'Hello from the backend!',
        origin: req.get('Origin'),
        timestamp: new Date().toISOString()
    });
});

// Enhanced log-query endpoint with CORS handling
app.post('/api/log-query', (req, res) => {
    try {
        const { query, timestamp, userAgent, sessionId } = req.body;
        
        if (!query) {
            return res.status(400).json({ 
                error: 'Query is required',
                success: false 
            });
        }

        const logEntry = {
            timestamp: timestamp || new Date().toISOString(),
            query: query.trim(),
            userAgent: userAgent || req.get('User-Agent'),
            sessionId: sessionId || 'anonymous',
            ip: req.ip || req.connection.remoteAddress,
            origin: req.get('Origin') || 'unknown'
        };

        console.log(`[${logEntry.timestamp}] User Query from ${logEntry.origin}:`, logEntry.query);

        const logFileName = `queries-${new Date().toISOString().split('T')[0]}.log`;
        const logFilePath = path.join(logsDir, logFileName);
        const logLine = JSON.stringify(logEntry) + '\n';
        
        fs.appendFile(logFilePath, logLine, (err) => {
            if (err) {
                console.error('Error writing to log file:', err);
            }
        });

        res.json({ 
            message: 'Query logged successfully',
            success: true,
            logId: Date.now().toString(),
            allowedOrigin: req.get('Origin')
        });

    } catch (error) {
        console.error('Error logging query:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            success: false 
        });
    }
});

// New endpoint to serve iframe content
app.get('/iframe-content', (req, res) => {
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AI Chat Assistant</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                margin: 0;
                padding: 20px;
                background-color: #f8f9fa;
            }
            .chat-container {
                max-width: 100%;
                background: white;
                border-radius: 8px;
                padding: 20px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .message {
                margin: 10px 0;
                padding: 10px;
                border-radius: 4px;
                background-color: #e9ecef;
            }
            input[type="text"] {
                width: 100%;
                padding: 10px;
                border: 1px solid #ddd;
                border-radius: 4px;
                margin-top: 10px;
            }
            button {
                background-color: #007bff;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 4px;
                cursor: pointer;
                margin-top: 10px;
            }
        </style>
    </head>
    <body>
        <div class="chat-container">
            <h3>AI Chat Assistant</h3>
            <div id="messages">
                <div class="message">Welcome! How can I help you today?</div>
            </div>
            <input type="text" id="messageInput" placeholder="Type your message...">
            <button onclick="sendMessage()">Send</button>
        </div>
        
        <script>
            function sendMessage() {
                const input = document.getElementById('messageInput');
                const message = input.value.trim();
                
                if (message) {
                    // Add message to chat
                    const messagesDiv = document.getElementById('messages');
                    const messageDiv = document.createElement('div');
                    messageDiv.className = 'message';
                    messageDiv.textContent = 'You: ' + message;
                    messagesDiv.appendChild(messageDiv);
                    
                    // Log the query to parent server
                    fetch('/api/log-query', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            query: message,
                            timestamp: new Date().toISOString(),
                            sessionId: 'iframe_session_' + Date.now()
                        })
                    }).catch(console.error);
                    
                    // Simulate AI response
                    setTimeout(() => {
                        const responseDiv = document.createElement('div');
                        responseDiv.className = 'message';
                        responseDiv.textContent = 'AI: Thank you for your message: "' + message + '"';
                        messagesDiv.appendChild(responseDiv);
                        messagesDiv.scrollTop = messagesDiv.scrollHeight;
                    }, 1000);
                    
                    input.value = '';
                }
            }
            
            // Allow Enter key to send message
            document.getElementById('messageInput').addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    sendMessage();
                }
            });
        </script>
    </body>
    </html>
    `;
    
    res.setHeader('Content-Type', 'text/html');
    res.send(htmlContent);
});

// CORS preflight handler
app.options('*', cors(corsOptions));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        cors: 'enabled'
    });
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
    console.log(`CORS enabled for iframe support`);
    console.log(`Iframe content available at: http://localhost:${port}/iframe-content`);
});
