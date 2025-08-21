document.addEventListener('DOMContentLoaded', () => {
    // Test CORS connection
    testCorsConnection();
    
    // Setup iframe loading
    setupIframeLoading();
    
    // Setup CORS test button
    setupCorsTestButton();
});

async function testCorsConnection() {
    try {
        const response = await fetch('http://localhost:3000/api/hello', {
            method: 'GET',
            credentials: 'include', // Include cookies if needed
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('CORS connection successful:', data);
        } else {
            console.error('CORS connection failed:', response.status);
        }
    } catch (error) {
        console.error('CORS error:', error);
    }
}

function setupIframeLoading() {
    const iframe = document.getElementById('ai-assistant');
    const spinner = document.getElementById('loading-spinner');
    const container = document.querySelector('.iframe-container');

    spinner.style.display = 'block';
    container.classList.add('iframe-loading');

    iframe.addEventListener('load', () => {
        spinner.style.display = 'none';
        container.classList.remove('iframe-loading');
        container.classList.add('iframe-loaded');
        
        logUserQuery('AI Chat Assistant iframe loaded successfully');
        console.log('Iframe loaded successfully with CORS support');
    });

    iframe.addEventListener('error', () => {
        spinner.innerHTML = '<div style="color: #dc3545; font-size: 14px; text-align: center;">Failed to load chat assistant - CORS error</div>';
        spinner.style.border = 'none';
        spinner.style.animation = 'none';
        spinner.style.width = 'auto';
        spinner.style.height = 'auto';
        
        logUserQuery('AI Chat Assistant iframe failed to load - CORS error');
    });
}

function setupCorsTestButton() {
    const testButton = document.getElementById('test-cors');
    const resultDiv = document.getElementById('cors-result');
    
    testButton.addEventListener('click', async () => {
        resultDiv.innerHTML = '<div class="text-info">Testing CORS...</div>';
        
        try {
            const response = await fetch('http://localhost:3000/api/health', {
                method: 'GET',
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                resultDiv.innerHTML = `
                    <div class="text-success">
                        ✅ CORS working correctly!<br>
                        Status: ${data.status}<br>
                        Server uptime: ${Math.round(data.uptime)}s
                    </div>
                `;
            } else {
                resultDiv.innerHTML = `<div class="text-danger">❌ CORS test failed: ${response.status}</div>`;
            }
        } catch (error) {
            resultDiv.innerHTML = `<div class="text-danger">❌ CORS error: ${error.message}</div>`;
        }
    });
}

async function logUserQuery(query, sessionId = null) {
    try {
        const response = await fetch('http://localhost:3000/api/log-query', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query,
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent,
                sessionId: sessionId || generateSessionId()
            })
        });

        const result = await response.json();
        if (result.success) {
            console.log('Query logged successfully:', result.logId);
        }
    } catch (error) {
        console.error('Error logging query:', error);
    }
}

function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}
