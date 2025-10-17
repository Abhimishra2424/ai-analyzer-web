const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Import your analyzer
const { CompleteCodeAnalyzer } = require('./src/analyzer/index');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// File upload handling
const upload = multer({ dest: 'uploads/' });

// Initialize the analyzer
let analyzer = null;

// In server.js, update the initializeAnalyzer function
async function initializeAnalyzer() {
    try {
        analyzer = new CompleteCodeAnalyzer();
        await analyzer.initialize();

        // Check if model is already trained
        if (analyzer.isModelTrained) {
            console.log('✅ Using existing trained model');
        } else {
            console.log('🏋️ Model not trained, training with basic data...');
            // Train with basic data as shown above
        }
    } catch (error) {
        console.error('❌ Failed to initialize analyzer:', error);
        console.log('⚠️ Server will run with rule-based analysis only');
    }
}

// Routes
app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        modelLoaded: analyzer ? analyzer.isModelTrained : false
    });
});

app.post('/api/analyze', async (req, res) => {
    try {
        const { code, language, analysisType } = req.body;

        if (!code) {
            return res.status(400).json({ error: 'No code provided' });
        }

        if (!analyzer) {
            return res.status(503).json({ error: 'Analyzer not initialized' });
        }

        // Create a mock project data structure
        const projectData = {
            totalFiles: 1,
            files: {
                'temp.js': {
                    path: 'temp.js',
                    content: code,
                    lines: code.split('\n').length,
                    size: Buffer.byteLength(code, 'utf8')
                }
            }
        };

        // Analyze the code
        const results = await analyzer.analyzeProject(projectData);

        // Return the results
        res.json({
            success: true,
            results: {
                code,
                language: language || 'javascript',
                analysisType: analysisType || 'hybrid',
                issues: results.combined,
                metrics: {
                    totalIssues: Object.values(results.combined).reduce((sum, issues) => sum + issues.length, 0),
                    criticalIssues: results.combined.critical.length,
                    highIssues: results.combined.high.length,
                    mediumIssues: results.combined.medium.length,
                    lowIssues: results.combined.low.length,
                    // Calculate scores
                    securityScore: Math.max(0, 100 - (results.combined.critical.length * 20) - (results.combined.high.length * 10)),
                    qualityScore: Math.max(0, 100 - (results.combined.high.length * 5) - (results.combined.medium.length * 3)),
                    performanceScore: Math.max(0, 100 - (results.combined.high.length * 8) - (results.combined.medium.length * 4))
                },
                recommendations: generateRecommendations(results.combined),
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({
            error: 'Analysis failed',
            message: error.message
        });
    }
});

app.post('/api/analyze-files', upload.array('files'), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files provided' });
        }

        if (!analyzer) {
            return res.status(503).json({ error: 'Analyzer not initialized' });
        }

        // Create project data from uploaded files
        const projectData = {
            totalFiles: req.files.length,
            files: {}
        };

        // Process each file
        for (const file of req.files) {
            try {
                const content = fs.readFileSync(file.path, 'utf8');
                projectData.files[file.originalname] = {
                    path: file.originalname,
                    content: content,
                    lines: content.split('\n').length,
                    size: file.size
                };

                // Clean up temp file
                fs.unlinkSync(file.path);
            } catch (error) {
                console.error(`Error reading file ${file.originalname}:`, error);
            }
        }

        // Analyze the project
        const results = await analyzer.analyzeProject(projectData);

        // Return the results
        res.json({
            success: true,
            results: {
                files: Object.keys(projectData.files),
                issues: results.combined,
                metrics: {
                    totalFiles: projectData.totalFiles,
                    totalLines: Object.values(projectData.files).reduce((sum, f) => sum + f.lines, 0),
                    totalIssues: Object.values(results.combined).reduce((sum, issues) => sum + issues.length, 0),
                    criticalIssues: results.combined.critical.length,
                    highIssues: results.combined.high.length,
                    mediumIssues: results.combined.medium.length,
                    lowIssues: results.combined.low.length,
                    securityScore: Math.max(0, 100 - (results.combined.critical.length * 20) - (results.combined.high.length * 10)),
                    qualityScore: Math.max(0, 100 - (results.combined.high.length * 5) - (results.combined.medium.length * 3)),
                    performanceScore: Math.max(0, 100 - (results.combined.high.length * 8) - (results.combined.medium.length * 4))
                },
                recommendations: generateRecommendations(results.combined),
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({
            error: 'Analysis failed',
            message: error.message
        });
    }
});

// Helper function to generate recommendations
function generateRecommendations(issues) {
    const recommendations = [];

    // Security recommendations
    if (issues.critical.length > 0) {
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
    if (issues.high.length > 2) {
        recommendations.push({
            title: 'Improve Code Quality',
            description: 'Your code has multiple high-priority issues that should be addressed.',
            steps: [
                'Replace var declarations with let/const',
                'Use strict equality operators (===)',
                'Add proper error handling',
                'Remove console.log statements from production'
            ],
            priority: 'medium'
        });
    }

    return recommendations;
}

// Start server
initializeAnalyzer().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 AI Analyzer API server running on port ${PORT}`);
    });
});