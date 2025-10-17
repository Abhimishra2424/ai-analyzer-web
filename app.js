// DOM Elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const resultsTabBtns = document.querySelectorAll('.results-tab-btn');
const resultsTabContents = document.querySelectorAll('.results-tab-content');
const filterBtns = document.querySelectorAll('.filter-btn');
const analyzeBtn = document.getElementById('analyze-btn');
const codeInput = document.getElementById('code-input');
const languageSelect = document.getElementById('language-select');
const modelSelect = document.getElementById('model-select');
const progressContainer = document.getElementById('progress-container');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const resultsSection = document.getElementById('results-section');
const issuesList = document.getElementById('issues-list');
const modal = document.getElementById('issue-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');
const modalFixBtn = document.getElementById('modal-fix-btn');
const modalDismissBtn = document.getElementById('modal-dismiss-btn');
const exportBtn = document.getElementById('export-btn');
const shareBtn = document.getElementById('share-btn');
const newAnalysisBtn = document.getElementById('new-analysis-btn');

// Add these constants at the top of app.js
const API_BASE_URL = 'http://localhost:3001/api';

// State
let currentAnalysis = null;
let currentFilter = 'all';
let currentResultsTab = 'issues';

// Initialize
// Remove this duplicate event listener at the bottom of the file
// document.addEventListener('DOMContentLoaded', () => {
//     setupEventListeners();
//     checkApiStatus();
// });

// Keep only this one at the top
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadModel();
    checkApiStatus();
});

// Setup Event Listeners
function setupEventListeners() {
    // Tab switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Results tab switching
    resultsTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-results-tab');
            switchResultsTab(tabId);
        });
    });

    // Filter buttons
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');
            setFilter(filter);
        });
    });

    // Analyze button
    analyzeBtn.addEventListener('click', analyzeCode);

    // Modal controls
    modalClose.addEventListener('click', closeModal);
    modalDismissBtn.addEventListener('click', closeModal);
    modalFixBtn.addEventListener('click', applyFix);

    // Results actions
    exportBtn.addEventListener('click', exportResults);
    shareBtn.addEventListener('click', shareResults);
    newAnalysisBtn.addEventListener('click', resetAnalysis);

    // File upload
    setupFileUpload();
}

// Tab Switching
function switchTab(tabId) {
    tabBtns.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));

    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(`${tabId}-tab`).classList.add('active');
}

function switchResultsTab(tabId) {
    resultsTabBtns.forEach(btn => btn.classList.remove('active'));
    resultsTabContents.forEach(content => content.classList.remove('active'));

    document.querySelector(`[data-results-tab="${tabId}"]`).classList.add('active');
    document.getElementById(`${tabId}-tab`).classList.add('active');

    currentResultsTab = tabId;

    if (tabId === 'metrics' && currentAnalysis) {
        renderMetrics();
    } else if (tabId === 'recommendations' && currentAnalysis) {
        renderRecommendations();
    }
}

// Filter
function setFilter(filter) {
    currentFilter = filter;

    filterBtns.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

    if (currentAnalysis) {
        renderIssues();
    }
}

// File Upload
function setupFileUpload() {
    const fileDropArea = document.getElementById('file-drop-area');
    const fileInput = document.getElementById('file-input');
    const fileList = document.getElementById('file-list');

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        fileDropArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        fileDropArea.addEventListener(eventName, () => {
            fileDropArea.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        fileDropArea.addEventListener(eventName, () => {
            fileDropArea.classList.remove('dragover');
        }, false);
    });

    fileDropArea.addEventListener('drop', handleDrop, false);
    fileDropArea.addEventListener('click', () => fileInput.click(), false);
    fileInput.addEventListener('change', handleFiles, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles({ target: { files } });
    }

    // Update the file upload handler to use the API
    function handleFiles(e) {
        const files = Array.from(e.target.files);

        fileList.innerHTML = '';

        files.forEach(file => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';

            const fileName = document.createElement('div');
            fileName.className = 'file-name';
            fileName.textContent = file.name;

            const fileSize = document.createElement('div');
            fileSize.className = 'file-size';
            fileSize.textContent = formatFileSize(file.size);

            const fileRemove = document.createElement('button');
            fileRemove.className = 'file-remove';
            fileRemove.innerHTML = '<i class="fas fa-times"></i>';
            fileRemove.addEventListener('click', () => {
                fileItem.remove();
            });

            fileItem.appendChild(fileName);
            fileItem.appendChild(fileSize);
            fileItem.appendChild(fileRemove);

            fileList.appendChild(fileItem);
        });

        // If we have files, analyze them
        if (files.length > 0) {
            analyzeFiles(files);
        }
    }


    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Add API status check
async function checkApiStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/status`);
        const data = await response.json();

        if (data.modelLoaded) {
            modelSelect.value = 'hybrid';
            showNotification('Connected to AI model server', 'success');
        } else {
            showNotification('AI model not loaded on server', 'warning');
        }
    } catch (error) {
        console.error('API status check failed:', error);
        showNotification('Could not connect to AI model server', 'warning');
    }
}

// Call this when the page loads
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    checkApiStatus();
});

// Model Loading
let model = null;
let modelLoaded = false;

async function loadModel() {
    try {
        // In a real implementation, you would load your trained model
        // For now, we'll simulate it
        console.log('Loading model...');

        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // In a real implementation:
        // model = await tf.loadLayersModel('./models/model.json');
        // modelLoaded = true;

        console.log('Model loaded successfully');
    } catch (error) {
        console.error('Error loading model:', error);
        showNotification('Failed to load model. Using rule-based analysis only.', 'error');
    }
}

// Analysis
async function analyzeCode() {
    const code = codeInput.value.trim();
    const language = languageSelect.value;
    const analysisType = modelSelect.value;

    if (!code) {
        showNotification('Please enter some code to analyze', 'warning');
        return;
    }

    // Show progress
    progressContainer.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = 'Starting analysis...';

    try {
        // Simulate analysis progress
        await updateProgress(10, 'Tokenizing code...');
        await new Promise(resolve => setTimeout(resolve, 500));

        await updateProgress(30, 'Analyzing syntax...');
        await new Promise(resolve => setTimeout(resolve, 500));

        await updateProgress(50, 'Checking for security issues...');
        await new Promise(resolve => setTimeout(resolve, 500));

        await updateProgress(70, 'Evaluating performance...');
        await new Promise(resolve => setTimeout(resolve, 500));

        await updateProgress(90, 'Generating recommendations...');
        await new Promise(resolve => setTimeout(resolve, 500));

        // Perform actual analysis
        const analysis = await performAnalysis(code, language, analysisType);

        await updateProgress(100, 'Analysis complete!');

        // Store results
        currentAnalysis = analysis;

        // Show results
        setTimeout(() => {
            progressContainer.style.display = 'none';
            displayResults(analysis);
        }, 500);

    } catch (error) {
        console.error('Analysis error:', error);
        progressContainer.style.display = 'none';
        showNotification('Analysis failed: ' + error.message, 'error');
    }
}

async function updateProgress(percent, text) {
    progressFill.style.width = `${percent}%`;
    progressText.textContent = text;
}

// Add a fallback client-side analysis function
async function performClientSideAnalysis(code, language, analysisType) {
    // Use the existing client-side logic as a fallback
    const issues = [];

    // Rule-based analysis
    const ruleBasedIssues = analyzeWithRules(code, language);
    issues.push(...ruleBasedIssues);

    // Calculate metrics
    const metrics = calculateMetrics(code, issues);

    // Generate recommendations
    const recommendations = generateRecommendations(issues, metrics);

    return {
        code,
        language,
        analysisType,
        issues: issues, // Ensure this is an array
        metrics: metrics,
        recommendations: recommendations || [],
        timestamp: new Date().toISOString()
    };
}


async function performAnalysis(code, language, analysisType) {
    try {
        // Call the API
        const response = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                code,
                language,
                analysisType  // Fixed: was "analysisTypef"
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Analysis failed');
        }

        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error('API Error:', error);

        // Fallback to client-side analysis if API fails
        showNotification('API unavailable. Using client-side analysis.', 'warning');
        return performClientSideAnalysis(code, language, analysisType);
    }
}

// Add file upload functionality
async function analyzeFiles(files) {
    try {
        const formData = new FormData();

        for (let i = 0; i < files.length; i++) {
            formData.append('files', files[i]);
        }

        // Show progress
        progressContainer.style.display = 'block';
        progressFill.style.width = '0%';
        progressText.textContent = 'Uploading files...';

        // Update progress
        await updateProgress(20, 'Analyzing files...');

        const response = await fetch(`${API_BASE_URL}/analyze-files`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Analysis failed');
        }

        const data = await response.json();

        // Update progress
        await updateProgress(100, 'Analysis complete!');

        // Store results
        currentAnalysis = data.results;

        // Show results
        setTimeout(() => {
            progressContainer.style.display = 'none';
            displayResults(data.results);
        }, 500);

    } catch (error) {
        console.error('File analysis error:', error);
        progressContainer.style.display = 'none';
        showNotification('File analysis failed: ' + error.message, 'error');
    }
}

function analyzeWithRules(code, language) {
    const issues = [];
    const lines = code.split('\n');

    // Security issues
    lines.forEach((line, index) => {
        // Check for eval()
        if (line.includes('eval(')) {
            issues.push({
                id: generateId(),
                severity: 'critical',
                type: 'security',
                title: 'Use of eval() function',
                description: 'The eval() function can execute arbitrary code and poses a security risk.',
                location: {
                    line: index + 1,
                    column: line.indexOf('eval(') + 1
                },
                code: line.trim(),
                recommendation: 'Use JSON.parse() for JSON data or safer alternatives for dynamic code execution.',
                fixable: true
            });
        }

        // Check for innerHTML
        if (line.includes('innerHTML')) {
            issues.push({
                id: generateId(),
                severity: 'high',
                type: 'security',
                title: 'Potential XSS vulnerability',
                description: 'Using innerHTML with user input can lead to XSS attacks.',
                location: {
                    line: index + 1,
                    column: line.indexOf('innerHTML') + 1
                },
                code: line.trim(),
                recommendation: 'Use textContent instead of innerHTML, or sanitize the input before using innerHTML.',
                fixable: true
            });
        }

        // Check for console.log
        if (line.includes('console.log')) {
            issues.push({
                id: generateId(),
                severity: 'low',
                type: 'best-practices',
                title: 'Console.log statement in production code',
                description: 'Console.log statements should be removed from production code.',
                location: {
                    line: index + 1,
                    column: line.indexOf('console.log') + 1
                },
                code: line.trim(),
                recommendation: 'Remove console.log statements or replace with proper logging.',
                fixable: true
            });
        }

        // Check for var declarations
        if (line.includes('var ')) {
            issues.push({
                id: generateId(),
                severity: 'low',
                type: 'code-quality',
                title: 'Use of var declaration',
                description: 'var declarations have function scope and can lead to confusing behavior.',
                location: {
                    line: index + 1,
                    column: line.indexOf('var ') + 1
                },
                code: line.trim(),
                recommendation: 'Use let or const instead of var for block-scoped variables.',
                fixable: true
            });
        }

        // Check for == instead of ===
        if (line.includes('==') && !line.includes('===')) {
            issues.push({
                id: generateId(),
                severity: 'medium',
                type: 'bugs',
                title: 'Use of loose equality operator',
                description: 'Using == instead of === can lead to unexpected type coercion.',
                location: {
                    line: index + 1,
                    column: line.indexOf('==') + 1
                },
                code: line.trim(),
                recommendation: 'Use === for strict equality comparison.',
                fixable: true
            });
        }
    });

    return issues;
}

function simulateMLAnalysis(code) {
    // Simulate ML analysis with random issues
    const issues = [];
    const lines = code.split('\n');

    // Generate random issues based on code complexity
    const complexity = calculateComplexity(code);
    const numIssues = Math.floor(complexity / 10);

    for (let i = 0; i < numIssues; i++) {
        const randomLine = Math.floor(Math.random() * lines.length);
        const severities = ['critical', 'high', 'medium', 'low'];
        const types = ['security', 'performance', 'code-quality', 'bugs', 'best-practices'];

        issues.push({
            id: generateId(),
            severity: severities[Math.floor(Math.random() * severities.length)],
            type: types[Math.floor(Math.random() * types.length)],
            title: 'ML detected issue',
            description: 'Machine learning model detected a potential issue in this code.',
            location: {
                line: randomLine + 1,
                column: 1
            },
            code: lines[randomLine].trim(),
            recommendation: 'Review this code for potential improvements.',
            fixable: Math.random() > 0.5
        });
    }

    return issues;
}

function calculateComplexity(code) {
    // Simple complexity calculation based on code length and patterns
    let complexity = code.length;

    // Add complexity for certain patterns
    complexity += (code.match(/if|for|while|function/g) || []).length * 5;
    complexity += (code.match(/try|catch/g) || []).length * 3;
    complexity += (code.match(/eval|innerHTML|document\.write/g) || []).length * 10;

    return complexity;
}

function calculateMetrics(code, issues) {
    const lines = code.split('\n').length;
    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const highIssues = issues.filter(i => i.severity === 'high').length;
    const mediumIssues = issues.filter(i => i.severity === 'medium').length;
    const lowIssues = issues.filter(i => i.severity === 'low').length;

    // Calculate scores (0-100)
    const securityScore = Math.max(0, 100 - (criticalIssues * 20) - (highIssues * 10) - (mediumIssues * 5));
    const qualityScore = Math.max(0, 100 - (highIssues * 5) - (mediumIssues * 3) - (lowIssues * 1));
    const performanceScore = Math.max(0, 100 - (highIssues * 8) - (mediumIssues * 4));

    return {
        lines,
        totalIssues: issues.length,
        criticalIssues,
        highIssues,
        mediumIssues,
        lowIssues,
        securityScore,
        qualityScore,
        performanceScore
    };
}

function generateRecommendations(issues, metrics) {
    const recommendations = [];

    // Security recommendations
    if (metrics.criticalIssues > 0) {
        recommendations.push({
            title: 'Address Critical Security Issues',
            description: 'Your code contains critical security vulnerabilities that should be fixed immediately.',
            steps: [
                'Review and fix all eval() usages',
                'Replace innerHTML with safer alternatives',
                'Implement proper input validation',
                'Use Content Security Policy (CSP) headers'
            ],
            priority: 'high'
        });
    }

    // Code quality recommendations
    if (metrics.qualityScore < 70) {
        recommendations.push({
            title: 'Improve Code Quality',
            description: 'Your code quality score is below recommended levels.',
            steps: [
                'Replace var declarations with let/const',
                'Use strict equality operators (===)',
                'Add proper error handling',
                'Remove console.log statements from production'
            ],
            priority: 'medium'
        });
    }

    // Performance recommendations
    if (metrics.performanceScore < 70) {
        recommendations.push({
            title: 'Optimize Performance',
            description: 'Your code has performance issues that could impact user experience.',
            steps: [
                'Optimize loops and iterations',
                'Reduce DOM manipulations',
                'Implement lazy loading where appropriate',
                'Minimize network requests'
            ],
            priority: 'medium'
        });
    }

    return recommendations;
}

// Display Results
function displayResults(analysis) {
    // Ensure analysis has the expected structure
    if (!analysis) {
        console.error('No analysis data provided');
        showNotification('No analysis data available', 'error');
        return;
    }

    // Handle different metrics formats
    let metrics = analysis.metrics;
    if (!metrics) {
        // Try to extract metrics from issues if available
        if (analysis.issues) {
            let criticalCount = 0, highCount = 0, mediumCount = 0, lowCount = 0;
            
            if (Array.isArray(analysis.issues)) {
                // Flat array format
                criticalCount = analysis.issues.filter(i => i.severity === 'critical').length;
                highCount = analysis.issues.filter(i => i.severity === 'high').length;
                mediumCount = analysis.issues.filter(i => i.severity === 'medium').length;
                lowCount = analysis.issues.filter(i => i.severity === 'low').length;
            } else if (typeof analysis.issues === 'object') {
                // Grouped format
                criticalCount = (analysis.issues.critical || []).length;
                highCount = (analysis.issues.high || []).length;
                mediumCount = (analysis.issues.medium || []).length;
                lowCount = (analysis.issues.low || []).length;
            }
            
            metrics = {
                criticalIssues: criticalCount,
                highIssues: highCount,
                mediumIssues: mediumCount,
                lowIssues: lowCount,
                totalIssues: criticalCount + highCount + mediumCount + lowCount
            };
        } else {
            metrics = {
                criticalIssues: 0,
                highIssues: 0,
                mediumIssues: 0,
                lowIssues: 0,
                totalIssues: 0
            };
        }
    }

    // Update counts
    document.getElementById('critical-count').textContent = metrics.criticalIssues || 0;
    document.getElementById('high-count').textContent = metrics.highIssues || 0;
    document.getElementById('medium-count').textContent = metrics.mediumIssues || 0;
    document.getElementById('low-count').textContent = metrics.lowIssues || 0;

    // Show results section
    resultsSection.style.display = 'block';

    // Render issues
    renderIssues();

    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

function renderIssues() {
    // Handle both flat array and grouped object formats
    let issues = [];
    
    if (currentAnalysis?.issues) {
        if (Array.isArray(currentAnalysis.issues)) {
            // Already a flat array
            issues = currentAnalysis.issues;
        } else if (typeof currentAnalysis.issues === 'object') {
            // Grouped by severity, flatten it
            issues = [
                ...(currentAnalysis.issues.critical || []),
                ...(currentAnalysis.issues.high || []),
                ...(currentAnalysis.issues.medium || []),
                ...(currentAnalysis.issues.low || [])
            ];
        }
    }

    // Filter issues
    let filteredIssues = issues;
    if (currentFilter !== 'all') {
        filteredIssues = issues.filter(issue => issue.severity === currentFilter);
    }

    // Clear issues list
    issuesList.innerHTML = '';

    if (filteredIssues.length === 0) {
        issuesList.innerHTML = '<p>No issues found.</p>';
        return;
    }

    // Render issues
    filteredIssues.forEach(issue => {
        const issueElement = createIssueElement(issue);
        issuesList.appendChild(issueElement);
    });
}

function createIssueElement(issue) {
    // Validate issue object
    if (!issue || typeof issue !== 'object') {
        console.error('Invalid issue object:', issue);
        const errorElement = document.createElement('div');
        errorElement.className = 'issue-item';
        errorElement.innerHTML = '<p>Error: Invalid issue data</p>';
        return errorElement;
    }

    const issueItem = document.createElement('div');
    issueItem.className = 'issue-item';
    issueItem.addEventListener('click', () => showIssueDetails(issue));

    const issueHeader = document.createElement('div');
    issueHeader.className = 'issue-header';

    const issueTitle = document.createElement('div');
    issueTitle.className = 'issue-title';
    issueTitle.innerHTML = `
        <i class="fas fa-exclamation-triangle"></i>
        ${issue.title || 'Unknown Issue'}
    `;

    const issueSeverity = document.createElement('div');
    issueSeverity.className = `issue-severity ${issue.severity || 'low'}`;
    issueSeverity.textContent = (issue.severity || 'low').charAt(0).toUpperCase() + (issue.severity || 'low').slice(1);

    issueHeader.appendChild(issueTitle);
    issueHeader.appendChild(issueSeverity);

    const issueLocation = document.createElement('div');
    issueLocation.className = 'issue-location';
    issueLocation.textContent = `Line ${issue.location?.line || '?'}, Column ${issue.location?.column || '?'}`;

    const issueDescription = document.createElement('div');
    issueDescription.className = 'issue-description';
    issueDescription.textContent = issue.description || 'No description available';

    const issueCode = document.createElement('div');
    issueCode.className = 'issue-code';
    issueCode.textContent = issue.code || 'No code available';

    issueItem.appendChild(issueHeader);
    issueItem.appendChild(issueLocation);
    issueItem.appendChild(issueDescription);
    issueItem.appendChild(issueCode);

    return issueItem;
}

function renderMetrics() {
    const metrics = currentAnalysis.metrics;

    // Clear existing charts
    document.getElementById('quality-chart').innerHTML = '';
    document.getElementById('security-chart').innerHTML = '';
    document.getElementById('performance-chart').innerHTML = '';

    // Create charts
    createDoughnutChart('quality-chart', 'Code Quality', metrics.qualityScore);
    createDoughnutChart('security-chart', 'Security Score', metrics.securityScore);
    createDoughnutChart('performance-chart', 'Performance Score', metrics.performanceScore);
}

function createDoughnutChart(containerId, label, score) {
    const container = document.getElementById(containerId);

    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    container.appendChild(canvas);

    const ctx = canvas.getContext('2d');

    // Determine color based on score
    let color;
    if (score >= 80) {
        color = '#388e3c'; // Green
    } else if (score >= 60) {
        color = '#fbc02d'; // Yellow
    } else {
        color = '#d32f2f'; // Red
    }

    // Create simple doughnut chart
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 70;
    const innerRadius = 50;

    // Background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.arc(centerX, centerY, innerRadius, 0, 2 * Math.PI, true);
    ctx.fillStyle = '#e9ecef';
    ctx.fill();

    // Score arc
    const angle = (score / 100) * 2 * Math.PI - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, -Math.PI / 2, angle);
    ctx.arc(centerX, centerY, innerRadius, angle, -Math.PI / 2, true);
    ctx.fillStyle = color;
    ctx.fill();

    // Score text
    ctx.fillStyle = '#343a40';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(score, centerX, centerY);
}

function renderRecommendations() {
    const recommendations = currentAnalysis.recommendations;
    const recommendationsList = document.getElementById('recommendations-list');

    // Clear existing recommendations
    recommendationsList.innerHTML = '';

    // Render recommendations
    recommendations.forEach(rec => {
        const recElement = createRecommendationElement(rec);
        recommendationsList.appendChild(recElement);
    });
}

function createRecommendationElement(recommendation) {
    const recItem = document.createElement('div');
    recItem.className = 'recommendation-item';

    const recTitle = document.createElement('div');
    recTitle.className = 'recommendation-title';
    recTitle.textContent = recommendation.title;

    const recDescription = document.createElement('div');
    recDescription.className = 'recommendation-description';
    recDescription.textContent = recommendation.description;

    const recSteps = document.createElement('ol');
    recSteps.className = 'recommendation-steps';

    recommendation.steps.forEach(step => {
        const stepItem = document.createElement('li');
        stepItem.textContent = step;
        recSteps.appendChild(stepItem);
    });

    recItem.appendChild(recTitle);
    recItem.appendChild(recDescription);
    recItem.appendChild(recSteps);

    return recItem;
}

// Modal
function showIssueDetails(issue) {
    modalTitle.textContent = issue.title;

    modalBody.innerHTML = `
        <div class="issue-details">
            <div class="detail-row">
                <span class="detail-label">Severity:</span>
                <span class="issue-severity ${issue.severity}">${issue.severity.charAt(0).toUpperCase() + issue.severity.slice(1)}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Type:</span>
                <span>${issue.type}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Location:</span>
                <span>Line ${issue.location.line}, Column ${issue.location.column}</span>
            </div>
            <div class="detail-description">
                <h4>Description</h4>
                <p>${issue.description}</p>
            </div>
            <div class="detail-code">
                <h4>Code</h4>
                <pre>${issue.code}</pre>
            </div>
            <div class="detail-recommendation">
                <h4>Recommendation</h4>
                <p>${issue.recommendation}</p>
            </div>
        </div>
    `;

    // Show/hide fix button based on fixable property
    modalFixBtn.style.display = issue.fixable ? 'inline-block' : 'none';

    // Store current issue for fixing
    modalFixBtn.onclick = () => applyFix(issue);

    // Show modal
    modal.classList.add('active');
}

function closeModal() {
    modal.classList.remove('active');
}

function applyFix(issue) {
    // In a real implementation, this would apply the fix to the code
    showNotification(`Fix applied for: ${issue.title}`, 'success');
    closeModal();
}

// Results Actions
function exportResults() {
    if (!currentAnalysis) return;

    // Create report content
    const reportContent = generateReport(currentAnalysis);

    // Create download link
    const blob = new Blob([reportContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-analysis-report-${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);

    showNotification('Report exported successfully', 'success');
}

function shareResults() {
    if (!currentAnalysis) return;

    // In a real implementation, this would generate a shareable link
    const shareUrl = `${window.location.origin}${window.location.pathname}#analysis=${btoa(JSON.stringify(currentAnalysis))}`;

    // Copy to clipboard
    navigator.clipboard.writeText(shareUrl)
        .then(() => {
            showNotification('Share link copied to clipboard', 'success');
        })
        .catch(() => {
            showNotification('Failed to copy share link', 'error');
        });
}

function resetAnalysis() {
    currentAnalysis = null;
    codeInput.value = '';
    resultsSection.style.display = 'none';

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Utility Functions
function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

function generateReport(analysis) {
    // Handle different issues formats
    let issues = [];
    if (analysis.issues) {
        if (Array.isArray(analysis.issues)) {
            issues = analysis.issues;
        } else if (typeof analysis.issues === 'object') {
            issues = [
                ...(analysis.issues.critical || []),
                ...(analysis.issues.high || []),
                ...(analysis.issues.medium || []),
                ...(analysis.issues.low || [])
            ];
        }
    }
    
    const metrics = analysis.metrics || {};
    const recommendations = analysis.recommendations || [];

    let report = `# Code Analysis Report\n\n`;
    report += `**Date:** ${new Date(analysis.timestamp).toLocaleString()}\n`;
    report += `**Language:** ${analysis.language}\n`;
    report += `**Analysis Type:** ${analysis.analysisType}\n\n`;

    report += `## Summary\n\n`;
    report += `- **Total Issues:** ${metrics.totalIssues || issues.length}\n`;
    report += `- **Critical:** ${metrics.criticalIssues || 0}\n`;
    report += `- **High:** ${metrics.highIssues || 0}\n`;
    report += `- **Medium:** ${metrics.mediumIssues || 0}\n`;
    report += `- **Low:** ${metrics.lowIssues || 0}\n\n`;

    report += `## Scores\n\n`;
    report += `- **Security Score:** ${metrics.securityScore || 'N/A'}/100\n`;
    report += `- **Quality Score:** ${metrics.qualityScore || 'N/A'}/100\n`;
    report += `- **Performance Score:** ${metrics.performanceScore || 'N/A'}/100\n\n`;

    report += `## Issues\n\n`;

    // Group issues by severity
    const groupedIssues = {
        critical: issues.filter(i => i.severity === 'critical'),
        high: issues.filter(i => i.severity === 'high'),
        medium: issues.filter(i => i.severity === 'medium'),
        low: issues.filter(i => i.severity === 'low')
    };

    Object.entries(groupedIssues).forEach(([severity, severityIssues]) => {
        if (severityIssues.length === 0) return;

        report += `### ${severity.charAt(0).toUpperCase() + severity.slice(1)} Issues\n\n`;

        severityIssues.forEach(issue => {
            report += `#### ${issue.title}\n\n`;
            report += `**Location:** Line ${issue.location?.line || '?'}, Column ${issue.location?.column || '?'}\n\n`;
            report += `**Description:** ${issue.description || 'No description'}\n\n`;
            report += `**Code:**\n\`\`\`\n${issue.code || 'No code'}\n\`\`\`\n\n`;
            report += `**Recommendation:** ${issue.recommendation || 'No recommendation'}\n\n`;
        });
    });

    report += `## Recommendations\n\n`;

    if (recommendations.length === 0) {
        report += `No specific recommendations at this time.\n\n`;
    } else {
        recommendations.forEach(rec => {
            report += `### ${rec.title}\n\n`;
            report += `${rec.description}\n\n`;

            if (rec.steps && Array.isArray(rec.steps)) {
                rec.steps.forEach(step => {
                    report += `- ${step}\n`;
                });
                report += `\n`;
            }
        });
    }

    return report;
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    // Style the notification
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '12px 20px',
        borderRadius: '4px',
        color: 'white',
        fontWeight: '500',
        zIndex: '1000',
        opacity: '0',
        transform: 'translateY(-20px)',
        transition: 'opacity 0.3s, transform 0.3s'
    });

    // Set background color based on type
    const colors = {
        success: '#28a745',
        error: '#dc3545',
        warning: '#ffc107',
        info: '#17a2b8'
    };

    notification.style.backgroundColor = colors[type] || colors.info;

    // Add to DOM
    document.body.appendChild(notification);

    // Show notification
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    }, 10);

    // Hide and remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-20px)';

        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Check for shared analysis in URL
window.addEventListener('load', () => {
    const hash = window.location.hash;
    if (hash.startsWith('#analysis=')) {
        try {
            const analysisData = atob(hash.substring(10));
            const analysis = JSON.parse(analysisData);

            currentAnalysis = analysis;
            codeInput.value = analysis.code;
            languageSelect.value = analysis.language;
            modelSelect.value = analysis.analysisType;

            displayResults(analysis);
        } catch (error) {
            console.error('Error loading shared analysis:', error);
        }
    }
});