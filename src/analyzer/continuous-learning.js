// src/analyzer/continuous-learning.js
const fs = require('fs');
const path = require('path');

class ContinuousLearning {
  constructor(analyzer) {
    this.analyzer = analyzer;
    this.feedbackData = [];
    this.feedbackPath = './data/user-feedback.json';
    this.retrainThreshold = 100; // Retrain after 100 new feedback samples
  }

  async collectFeedback(issueId, userFeedback) {
    const feedback = {
      id: this.generateId(),
      issueId: issueId,
      feedback: userFeedback, // { severity: 'corrected', type: 'corrected', fixed: true/false }
      timestamp: new Date().toISOString(),
      originalPrediction: this.getOriginalPrediction(issueId)
    };
    
    this.feedbackData.push(feedback);
    this.saveFeedback();
    
    // Check if we should retrain
    if (this.feedbackData.length >= this.retrainThreshold) {
      await this.retrainWithFeedback();
    }
  }

  async retrainWithFeedback() {
    console.log('🔄 Retraining model with user feedback...');
    
    // Prepare training data with feedback
    const enhancedTrainingData = this.prepareFeedbackTrainingData();
    
    // Retrain the model
    await this.analyzer.mlModel.trainModel(enhancedTrainingData);
    
    // Save the updated model
    await this.analyzer.mlModel.saveAdvancedModel(this.analyzer.config.model.modelPath);
    
    // Clear feedback data after successful retraining
    this.feedbackData = [];
    this.saveFeedback();
    
    console.log('✅ Model retrained with user feedback');
  }

  prepareFeedbackTrainingData() {
    const trainingData = [];
    
    // Add feedback samples with higher weight
    this.feedbackData.forEach(feedback => {
      if (feedback.feedback.corrected) {
        trainingData.push({
          code: feedback.originalPrediction.code,
          severity: feedback.feedback.severity,
          type: feedback.feedback.type,
          weight: 2.0, // Higher weight for feedback
          userCorrected: true
        });
      }
    });
    
    return trainingData;
  }

  getOriginalPrediction(issueId) {
    // Retrieve the original prediction for this issue
    // This would be stored when the issue was first analyzed
    return {
      code: 'sample code',
      severity: 'medium',
      type: 'bugs'
    };
  }

  saveFeedback() {
    const dir = path.dirname(this.feedbackPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(this.feedbackPath, JSON.stringify(this.feedbackData, null, 2));
  }

  loadFeedback() {
    if (fs.existsSync(this.feedbackPath)) {
      this.feedbackData = JSON.parse(fs.readFileSync(this.feedbackPath, 'utf8'));
    }
  }

  generateId() {
    return Math.random().toString(36).substr(2, 9);
  }

  getFeedbackStatistics() {
    const stats = {
      totalFeedback: this.feedbackData.length,
      correctedIssues: this.feedbackData.filter(f => f.feedback.corrected).length,
      accuracyImprovement: 0,
      commonCorrections: {}
    };
    
    // Calculate common corrections
    this.feedbackData.forEach(feedback => {
      if (feedback.feedback.corrected) {
        const key = `${feedback.originalPrediction.severity}->${feedback.feedback.severity}`;
        stats.commonCorrections[key] = (stats.commonCorrections[key] || 0) + 1;
      }
    });
    
    return stats;
  }
}

module.exports = { ContinuousLearning };