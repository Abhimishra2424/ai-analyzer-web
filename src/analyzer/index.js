const fs = require('fs');
const path = require('path');
const CONFIG = require('../../config/analyzer-config');
const { RuleEngine } = require('./rule-engine');
const { AdvancedMLCodeAnalyzer } = require('./advanced-ml-model');
const { EnhancedTrainingDataGenerator } = require('./enhanced-data-generator');
const { ModelEvaluator } = require('./model-evaluator');
const { ContinuousLearning } = require('./continuous-learning');


class CompleteCodeAnalyzer {
  constructor() {
    try {
      this.ruleEngine = new RuleEngine(CONFIG.rules);
    } catch (error) {
      console.error('Failed to initialize RuleEngine:', error.message);
      this.ruleEngine = null;
    }

    try {
      this.mlModel = new AdvancedMLCodeAnalyzer(CONFIG.model);
    } catch (error) {
      console.error('Failed to initialize AdvancedMLCodeAnalyzer:', error.message);
      this.mlModel = null;
    }

    try {
      this.dataGenerator = new EnhancedTrainingDataGenerator();
    } catch (error) {
      console.error('Failed to initialize EnhancedTrainingDataGenerator:', error.message);
      this.dataGenerator = null;
    }

    try {
      this.evaluator = new ModelEvaluator();
    } catch (error) {
      console.error('Failed to initialize ModelEvaluator:', error.message);
      this.evaluator = null;
    }

    try {
      this.continuousLearning = new ContinuousLearning(this);
    } catch (error) {
      console.error('Failed to initialize ContinuousLearning:', error.message);
      this.continuousLearning = null;
    }

    this.isModelTrained = false;
  }

  ensureDirectories() {
    const dirs = [
      CONFIG.model.modelPath,
      path.dirname(CONFIG.model.dataPath),
      CONFIG.report.outputDir
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        try {
          fs.mkdirSync(dir, { recursive: true });
          console.log(`Created directory: ${dir}`);
        } catch (error) {
          console.error(`Failed to create directory ${dir}:`, error.message);
        }
      }
    });
  }

  async initialize() {
    console.log('🚀 Initializing Enhanced AI Analyzer...');

    try {
      // Create necessary directories
      this.ensureDirectories();

      // Try to load existing model
      if (this.mlModel && fs.existsSync(CONFIG.model.modelPath)) {
        this.isModelTrained = await this.mlModel.loadAdvancedModel(CONFIG.model.modelPath);
      }

      if (!this.isModelTrained && this.mlModel) {
        await this.mlModel.createAdvancedModel();
        console.log('✅ New advanced model created');
      }

      // Load feedback data
      if (this.continuousLearning) {
        this.continuousLearning.loadFeedback();
      }

      console.log('✅ Enhanced AI Analyzer initialized');
    } catch (error) {
      console.error('❌ Failed to initialize analyzer:', error.message);
    }
  }

  async trainModel(projectData) {
    if (this.isModelTrained) {
      console.log('Model already trained');
      return;
    }

    if (!this.dataGenerator || !this.mlModel) {
      console.error('❌ Cannot train model: required components not available');
      return;
    }

    console.log('🏋️ Training enhanced AI model...');

    try {
      // Generate comprehensive training data
      const trainingData = this.dataGenerator.generateComprehensiveDataset(projectData);

      // Train the advanced model
      await this.mlModel.trainAdvancedModel(trainingData);

      // Save the model
      await this.mlModel.saveAdvancedModel(CONFIG.model.modelPath);

      // Save training data
      this.dataGenerator.saveEnhancedData(CONFIG.model.dataPath);

      // Evaluate the model if evaluator is available
      if (this.evaluator) {
        const testData = trainingData.slice(0, Math.floor(trainingData.length * 0.2)); // 20% for testing
        const metrics = await this.evaluator.evaluateModel(testData);
        this.evaluator.printEvaluationReport();
      }

      this.isModelTrained = true;
      console.log('✅ Enhanced model training complete');
    } catch (error) {
      console.error('❌ Model training failed:', error.message);
    }
  }

  async analyzeProject(projectData) {
    console.log('🔍 Analyzing project with enhanced AI...');

    const results = {
      timestamp: new Date().toISOString(),
      summary: {
        totalFiles: projectData.totalFiles,
        totalLines: Object.values(projectData.files).reduce((sum, f) => sum + f.lines, 0)
      },
      ruleBased: null,
      mlBased: null,
      combined: null,
      confidence: 0
    };

    // Rule-based analysis
    if (this.ruleEngine) {
      console.log('📋 Running rule-based analysis...');
      results.ruleBased = this.ruleEngine.analyze(projectData);
    } else {
      console.log('⚠️ Rule engine not available');
      results.ruleBased = { critical: [], high: [], medium: [], low: [] };
    }

    // ML-based analysis
    if (this.isModelTrained && this.mlModel) {
      console.log('🧠 Running enhanced ML-based analysis...');
      results.mlBased = await this.enhancedMLAnalyze(projectData);
    } else {
      console.log('⚠️ ML model not trained yet, using rule-based only');
      results.mlBased = { message: 'Model not trained' };
    }

    // Combine results with confidence scoring
    results.combined = this.combineResultsWithConfidence(results.ruleBased, results.mlBased);

    // Calculate overall confidence
    results.confidence = this.calculateOverallConfidence(results);

    return results;
  }

  async enhancedMLAnalyze(projectData) {
    if (!this.mlModel) {
      console.warn('ML model not available, returning empty results');
      return {
        critical: [],
        high: [],
        medium: [],
        low: [],
        safe: [],
        averageConfidence: 0
      };
    }

    try {
      const issues = {
        critical: [],
        high: [],
        medium: [],
        low: [],
        safe: []
      };

      let totalConfidence = 0;
      let analysisCount = 0;

      for (const file of Object.values(projectData.files)) {
        const lines = file.content.split('\n');

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (line.trim().length === 0) continue;

          try {
            const analysis = await this.mlModel.analyzeWithConfidence(line);

            // Only add issues with high confidence
            if (analysis.confidence > 0.7 && analysis.severity !== 'safe') {
              issues[analysis.severity].push({
                file: file.path,
                line: i + 1,
                message: `ML detected ${analysis.severity} severity issue`,
                code: line.trim(),
                confidence: analysis.confidence,
                probability: analysis.probability,
                topPredictions: analysis.topPredictions,
                source: 'ml-enhanced'
              });
            }

            totalConfidence += analysis.confidence;
            analysisCount++;
          } catch (error) {
            console.warn(`ML analysis failed for line: ${line.substring(0, 50)}...`);
          }
        }
      }

      // Add average confidence to results
      issues.averageConfidence = analysisCount > 0 ? totalConfidence / analysisCount : 0;

      return issues;
    } catch (error) {
      console.error('Enhanced ML analysis failed:', error.message);
      return {
        critical: [],
        high: [],
        medium: [],
        low: [],
        safe: [],
        averageConfidence: 0
      };
    }
  }
  // Add fallback methods for other functions
  async collectFeedback(issueId, feedback) {
    if (this.continuousLearning) {
      return await this.continuousLearning.collectFeedback(issueId, feedback);
    } else {
      console.warn('Continuous learning not available');
    }
  }

  getModelMetrics() {
    if (this.evaluator) {
      return this.evaluator.metrics;
    } else {
      console.warn('Model evaluator not available');
      return {};
    }
  }

  getLearningStatistics() {
    if (this.continuousLearning) {
      return this.continuousLearning.getFeedbackStatistics();
    } else {
      console.warn('Continuous learning not available');
      return {};
    }
  }

  combineResultsWithConfidence(ruleBased, mlBased) {
    const combined = {
      critical: [...(ruleBased.critical || [])],
      high: [...(ruleBased.high || [])],
      medium: [...(ruleBased.medium || [])],
      low: [...(ruleBased.low || [])]
    };

    // Add ML results with confidence weighting
    if (mlBased && !mlBased.message) {
      Object.keys(mlBased).forEach(severity => {
        if (severity !== 'averageConfidence' && Array.isArray(mlBased[severity])) {
          mlBased[severity].forEach(issue => {
            // Only add if confidence is high enough
            if (issue.confidence > 0.6) {
              const exists = combined[severity].some(existing =>
                existing.file === issue.file &&
                existing.line === issue.line &&
                existing.code === issue.code
              );

              if (!exists) {
                combined[severity].push({
                  ...issue,
                  source: 'ml-enhanced'
                });
              }
            }
          });
        }
      });
    }

    // Sort by confidence and severity
    Object.keys(combined).forEach(severity => {
      if (combined[severity] && Array.isArray(combined[severity])) {
        combined[severity].sort((a, b) => {
          // First by severity priority, then by confidence
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          const severityDiff = (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0);

          if (severityDiff !== 0) return severityDiff;

          // Then by confidence
          return (b.confidence || 0) - (a.confidence || 0);
        });
      }
    });

    return combined;
  }

  calculateOverallConfidence(results) {
    let totalConfidence = 0;
    let totalIssues = 0;

    Object.values(results.combined).forEach(issues => {
      issues.forEach(issue => {
        if (issue.confidence) {
          totalConfidence += issue.confidence;
          totalIssues++;
        }
      });
    });

    return totalIssues > 0 ? totalConfidence / totalIssues : 0.5;
  }

  // Add method to collect user feedback
  async collectFeedback(issueId, feedback) {
    await this.continuousLearning.collectFeedback(issueId, feedback);
  }

  // Add method to get model performance metrics
  getModelMetrics() {
    return this.evaluator.metrics;
  }

  // Add method to get learning statistics
  getLearningStatistics() {
    return this.continuousLearning.getFeedbackStatistics();
  }
}

module.exports = { CompleteCodeAnalyzer };