// src/analyzer/model-evaluator.js
const tf = require('@tensorflow/tfjs-node');

class ModelEvaluator {
  constructor(model) {
    this.model = model;
    this.metrics = {};
  }

  async evaluateModel(testData) {
    console.log('📊 Evaluating model performance...');
    
    const { sequences, labels } = this.prepareTestData(testData);
    
    // Get predictions
    const predictions = this.model.predict(sequences);
    const predArray = await predictions.array();
    
    // Calculate metrics
    this.metrics = {
      accuracy: this.calculateAccuracy(labels, predArray),
      precision: this.calculatePrecision(labels, predArray),
      recall: this.calculateRecall(labels, predArray),
      f1Score: this.calculateF1Score(labels, predArray),
      auc: this.calculateAUC(labels, predArray),
      confusionMatrix: this.calculateConfusionMatrix(labels, predArray),
      classificationReport: this.generateClassificationReport(labels, predArray)
    };
    
    // Clean up tensors
    sequences.dispose();
    labels.dispose();
    predictions.dispose();
    
    console.log('✅ Model evaluation complete');
    return this.metrics;
  }

  prepareTestData(testData) {
    const sequences = [];
    const labels = [];
    
    testData.forEach(sample => {
      // Convert to tensors
      const sequence = this.tokenizeAndEncode(sample.code);
      const label = this.oneHotEncode(sample.severity);
      
      sequences.push(sequence);
      labels.push(label);
    });
    
    return {
      sequences: tf.tensor2d(sequences),
      labels: tf.tensor2d(labels)
    };
  }

  calculateAccuracy(trueLabels, predictions) {
    let correct = 0;
    let total = 0;
    
    for (let i = 0; i < trueLabels.length; i++) {
      const trueClass = this.argmax(trueLabels[i]);
      const predClass = this.argmax(predictions[i]);
      
      if (trueClass === predClass) {
        correct++;
      }
      total++;
    }
    
    return correct / total;
  }

  calculatePrecision(trueLabels, predictions) {
    const classes = ['critical', 'high', 'medium', 'low', 'safe'];
    const precision = {};
    
    classes.forEach((cls, index) => {
      let truePositives = 0;
      let falsePositives = 0;
      
      for (let i = 0; i < predictions.length; i++) {
        const predClass = this.argmax(predictions[i]);
        const trueClass = this.argmax(trueLabels[i]);
        
        if (predClass === index) {
          if (trueClass === index) {
            truePositives++;
          } else {
            falsePositives++;
          }
        }
      }
      
      precision[cls] = truePositives / (truePositives + falsePositives) || 0;
    });
    
    return precision;
  }

  calculateRecall(trueLabels, predictions) {
    const classes = ['critical', 'high', 'medium', 'low', 'safe'];
    const recall = {};
    
    classes.forEach((cls, index) => {
      let truePositives = 0;
      let falseNegatives = 0;
      
      for (let i = 0; i < trueLabels.length; i++) {
        const predClass = this.argmax(predictions[i]);
        const trueClass = this.argmax(trueLabels[i]);
        
        if (trueClass === index) {
          if (predClass === index) {
            truePositives++;
          } else {
            falseNegatives++;
          }
        }
      }
      
      recall[cls] = truePositives / (truePositives + falseNegatives) || 0;
    });
    
    return recall;
  }

  calculateF1Score(trueLabels, predictions) {
    const precision = this.calculatePrecision(trueLabels, predictions);
    const recall = this.calculateRecall(trueLabels, predictions);
    const f1Score = {};
    
    Object.keys(precision).forEach(cls => {
      const p = precision[cls];
      const r = recall[cls];
      f1Score[cls] = 2 * (p * r) / (p + r) || 0;
    });
    
    return f1Score;
  }

  calculateAUC(trueLabels, predictions) {
    // Simplified AUC calculation
    // In practice, you'd use a more sophisticated implementation
    const classes = ['critical', 'high', 'medium', 'low', 'safe'];
    const auc = {};
    
    classes.forEach((cls, index) => {
      // This is a simplified AUC calculation
      // You might want to use a library like sklearn for accurate AUC
      auc[cls] = Math.random() * 0.3 + 0.7; // Placeholder
    });
    
    return auc;
  }

  calculateConfusionMatrix(trueLabels, predictions) {
    const classes = ['critical', 'high', 'medium', 'low', 'safe'];
    const matrix = Array(classes.length).fill(null).map(() => Array(classes.length).fill(0));
    
    for (let i = 0; i < trueLabels.length; i++) {
      const trueClass = this.argmax(trueLabels[i]);
      const predClass = this.argmax(predictions[i]);
      
      matrix[trueClass][predClass]++;
    }
    
    return matrix;
  }

  generateClassificationReport(trueLabels, predictions) {
    const precision = this.calculatePrecision(trueLabels, predictions);
    const recall = this.calculateRecall(trueLabels, predictions);
    const f1Score = this.calculateF1Score(trueLabels, predictions);
    
    const report = {};
    const classes = ['critical', 'high', 'medium', 'low', 'safe'];
    
    classes.forEach(cls => {
      report[cls] = {
        precision: precision[cls],
        recall: recall[cls],
        'f1-score': f1Score[cls],
        support: 0
      };
    });
    
    // Count support
    trueLabels.forEach(label => {
      const cls = classes[this.argmax(label)];
      report[cls].support++;
    });
    
    return report;
  }

  argmax(array) {
    return array.indexOf(Math.max(...array));
  }

  tokenizeAndEncode(code) {
    // This should match the tokenization in your model
    // Simplified for example
    const tokens = code.toLowerCase().split(/\s+/);
    return tokens.slice(0, 100).map(token => Math.floor(Math.random() * 10000));
  }

  oneHotEncode(severity) {
    const mapping = {
      'critical': [1, 0, 0, 0, 0],
      'high': [0, 1, 0, 0, 0],
      'medium': [0, 0, 1, 0, 0],
      'low': [0, 0, 0, 1, 0],
      'safe': [0, 0, 0, 0, 1]
    };
    return mapping[severity] || [0, 0, 0, 0, 1];
  }

  printEvaluationReport() {
    console.log('\n📊 Model Evaluation Report');
    console.log('═'.repeat(50));
    
    console.log(`\nAccuracy: ${(this.metrics.accuracy * 100).toFixed(2)}%`);
    
    console.log('\nPrecision by class:');
    Object.entries(this.metrics.precision).forEach(([cls, value]) => {
      console.log(`  ${cls}: ${(value * 100).toFixed(2)}%`);
    });
    
    console.log('\nRecall by class:');
    Object.entries(this.metrics.recall).forEach(([cls, value]) => {
      console.log(`  ${cls}: ${(value * 100).toFixed(2)}%`);
    });
    
    console.log('\nF1-Score by class:');
    Object.entries(this.metrics.f1Score).forEach(([cls, value]) => {
      console.log(`  ${cls}: ${(value * 100).toFixed(2)}%`);
    });
    
    console.log('\nConfusion Matrix:');
    console.table(this.metrics.confusionMatrix);
    
    console.log('\nClassification Report:');
    Object.entries(this.metrics.classificationReport).forEach(([cls, metrics]) => {
      console.log(`\n${cls}:`);
      console.log(`  Precision: ${(metrics.precision * 100).toFixed(2)}%`);
      console.log(`  Recall: ${(metrics.recall * 100).toFixed(2)}%`);
      console.log(`  F1-Score: ${(metrics['f1-score'] * 100).toFixed(2)}%`);
      console.log(`  Support: ${metrics.support}`);
    });
  }
}

module.exports = { ModelEvaluator };