// src/analyzer/advanced-ml-model.js
const tf = require('@tensorflow/tfjs-node');
const natural = require('natural');

class AdvancedMLCodeAnalyzer {
  constructor(config) {
    this.config = config;
    this.model = null;
    this.tokenizer = new natural.WordTokenizer();
    this.vocabulary = new Map(); // Use Map for better performance
    this.vocabularyArray = [];
    this.labelEncoder = new Map();
    this.maxSequenceLength = config.maxSequenceLength;
  }

  async createAdvancedModel() {
    console.log('🧠 Creating Advanced ML Model...');

    // Input layer
    const input = tf.input({ shape: [this.maxSequenceLength] });

    // Embedding layer with pre-trained embeddings
    const embedding = tf.layers.embedding({
      inputDim: this.config.vocabularySize,
      outputDim: this.config.embeddingDim,
      inputLength: this.maxSequenceLength,
      embeddingsInitializer: 'glorotUniform',
      maskZero: true,
      name: 'embedding'
    })(input);

    // Positional encoding
    const positionalEncoding = this.addPositionalEncoding(embedding);

    // Multi-head attention mechanism
    const attention = this.addMultiHeadAttention(positionalEncoding, this.config.attentionHeads);

    // Bidirectional LSTM layers
    const lstm1 = tf.layers.bidirectional({
      layer: tf.layers.lstm({
        units: this.config.lstmUnits[0],
        returnSequences: true,
        dropout: this.config.dropoutRate,
        recurrentDropout: this.config.dropoutRate,
        name: 'lstm_1'
      }),
      name: 'bidirectional_1'
    })(attention);

    // Layer normalization
    const norm1 = tf.layers.layerNormalization({ name: 'norm_1' })(lstm1);

    // Residual connection
    const residual1 = tf.layers.add({ name: 'residual_1' })([norm1, positionalEncoding]);

    const lstm2 = tf.layers.bidirectional({
      layer: tf.layers.lstm({
        units: this.config.lstmUnits[1],
        returnSequences: true,
        dropout: this.config.dropoutRate,
        recurrentDropout: this.config.dropoutRate,
        name: 'lstm_2'
      }),
      name: 'bidirectional_2'
    })(residual1);

    const norm2 = tf.layers.layerNormalization({ name: 'norm_2' })(lstm2);

    // Global attention pooling
    const globalAttention = this.addGlobalAttention(norm2);

    // Dense layers with dropout
    const dense1 = tf.layers.dense({
      units: 128,
      activation: 'relu',
      name: 'dense_1'
    })(globalAttention);

    const dropout1 = tf.layers.dropout({
      rate: this.config.dropoutRate,
      name: 'dropout_1'
    })(dense1);

    const dense2 = tf.layers.dense({
      units: 64,
      activation: 'relu',
      name: 'dense_2'
    })(dropout1);

    const dropout2 = tf.layers.dropout({
      rate: this.config.dropoutRate,
      name: 'dropout_2'
    })(dense2);

    // Output layer with softmax
    const output = tf.layers.dense({
      units: 5, // 5 classes: critical, high, medium, low, safe
      activation: 'softmax',
      name: 'output'
    })(dropout2);

    // Create model
    this.model = tf.model({ inputs: input, outputs: output });

    // Compile with advanced optimizer
    this.model.compile({
      optimizer: tf.train.adam({
        learningRate: this.config.learningRate,
        beta1: 0.9,
        beta2: 0.999,
        epsilon: 1e-8
      }),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy', 'precision', 'recall', 'auc'],
      weightedMetrics: ['accuracy', 'precision', 'recall']
    });

    console.log('✅ Advanced model architecture created');
  }

  addPositionalEncoding(embedding) {
    // Add positional encoding to capture sequence order
    const seqLen = this.maxSequenceLength;
    const embedDim = this.config.embeddingDim;

    const positions = tf.range(0, seqLen, 1, 'int32');
    const depths = tf.range(0, embedDim, 1, 'int32');

    const angleRates = tf.pow(10000, tf.div(depths, embedDim));
    const angleRads = tf.mul(positions.reshape([-1, 1]), angleRates.reshape([1, -1]));

    const sines = tf.sin(angleRads);
    const cosines = tf.cos(angleRads);

    const posEncoding = tf.concat([sines, cosines], 1);

    return tf.add(embedding, posEncoding);
  }

  addMultiHeadAttention(input, numHeads) {
    try {
      // Try to use the built-in multi-head attention if available
      return tf.layers.multiHeadAttention({
        numHeads: numHeads,
        keyDim: this.config.embeddingDim / numHeads,
        name: 'multi_head_attention'
      })(input, input);
    } catch (error) {
      console.warn('Multi-head attention not available, using simplified attention');

      // Fallback to simplified attention mechanism
      const attention = tf.layers.dense({
        units: this.config.embeddingDim,
        activation: 'tanh',
        name: 'simplified_attention'
      })(input);

      return attention;
    }
  }

addGlobalAttention(input) {
  try {
    // Global attention pooling
    const attention = tf.layers.dense({
      units: 1,
      activation: 'tanh',
      name: 'global_attention'
    })(input);
    
    const weights = tf.layers.softmax({
      axis: 1,
      name: 'attention_weights'
    })(attention);
    
    return tf.layers.dot([weights, input], axes=[[1], [1]], name='global_pooling');
  } catch (error) {
    console.warn('Global attention not available, using global max pooling');
    
    // Fallback to global max pooling
    return tf.layers.globalMaxPooling1d({ name: 'global_max_pool' })(input);
  }
}

  async trainAdvancedModel(trainingData) {
    console.log('🏋️ Training Advanced Model...');

    // Prepare data with augmentation
    const { sequences, labels, weights } = this.prepareAdvancedTrainingData(trainingData);

    // Create custom callbacks
    const callbacks = [
      new tf.callbacks.EarlyStopping({
        monitor: 'val_loss',
        patience: this.config.earlyStoppingPatience,
        restoreBestWeights: true
      }),
      new tf.callbacks.ReduceLROnPlateau({
        monitor: 'val_loss',
        factor: 0.5,
        patience: 5,
        minLR: 1e-6
      }),
      new tf.callbacks.CSVLogger('./training-log.csv')
    ];

    // Add our custom ModelCheckpoint callback
    const checkpointCallback = new ModelCheckpoint(this.config.modelPath, {
      saveBestOnly: true,
      monitor: 'val_accuracy'
    });

    // Set the model reference for the callback
    checkpointCallback.model = this.model;
    callbacks.push(checkpointCallback);

    // Train with class weights for imbalanced data
    const classWeights = this.calculateClassWeights(trainingData);

    await this.model.fit(sequences, labels, {
      epochs: this.config.epochs,
      batchSize: this.config.batchSize,
      validationSplit: this.config.validationSplit,
      callbacks: callbacks,
      classWeight: classWeights,
      sampleWeight: weights,
      shuffle: true,
      verbose: 1
    });

    console.log('✅ Advanced model training complete');
  }

  prepareAdvancedTrainingData(trainingData) {
    console.log('📊 Preparing advanced training data...');

    // Build enhanced vocabulary
    this.buildAdvancedVocabulary(trainingData);

    const sequences = [];
    const labels = [];
    const weights = [];

    // Data augmentation
    const augmentedData = this.augmentTrainingData(trainingData);

    augmentedData.forEach(sample => {
      // Tokenize and encode
      const tokens = this.advancedTokenize(sample.code);
      const sequence = this.tokensToSequence(tokens);
      const paddedSequence = this.padSequence(sequence);

      // One-hot encode labels
      const label = this.oneHotEncode(sample.severity);

      // Calculate sample weight based on severity importance
      const weight = this.calculateSampleWeight(sample);

      sequences.push(paddedSequence);
      labels.push(label);
      weights.push(weight);
    });

    return {
      sequences: tf.tensor2d(sequences),
      labels: tf.tensor2d(labels),
      weights: tf.tensor1d(weights)
    };
  }

  buildAdvancedVocabulary(trainingData) {
    this.vocabulary.clear();

    // Include code-specific tokens
    const codeTokens = [
      'function', 'class', 'const', 'let', 'var', 'if', 'else', 'for', 'while',
      'return', 'await', 'async', 'try', 'catch', 'throw', 'new', 'this',
      'eval', 'innerHTML', 'document', 'window', 'console', 'require', 'import',
      'export', 'default', 'from', 'as', '=>', '===', '!==', '==', '!=',
      'null', 'undefined', 'true', 'false', '0', '1', '2', '3', '4', '5',
      '(', ')', '{', '}', '[', ']', ';', ',', '.', ':', '"', "'", '`'
    ];

    codeTokens.forEach(token => this.vocabulary.set(token, this.vocabulary.size));

    // Extract tokens from training data
    trainingData.forEach(sample => {
      const tokens = this.advancedTokenize(sample.code);
      tokens.forEach(token => {
        if (!this.vocabulary.has(token) && this.vocabulary.size < this.config.vocabularySize) {
          this.vocabulary.set(token, this.vocabulary.size);
        }
      });
    });

    // Convert to array for faster lookup
    this.vocabularyArray = Array.from(this.vocabulary.keys());

    console.log(`📚 Advanced vocabulary size: ${this.vocabulary.size}`);
  }

  advancedTokenize(code) {
    // Enhanced tokenization for code
    let tokens = [];

    // Split by common delimiters
    const parts = code.split(/([{}()\[\];,.\s"'`])/);

    parts.forEach(part => {
      if (part.trim()) {
        // Further split camelCase and snake_case
        const subTokens = part.split(/(?=[A-Z])|[_]/);
        tokens = tokens.concat(subTokens.filter(t => t.length > 0));
      } else if (part) {
        tokens.push(part);
      }
    });

    return tokens;
  }

  tokensToSequence(tokens) {
    return tokens.map(token => {
      const index = this.vocabulary.get(token);
      return index !== undefined ? index + 1 : 0; // 0 for unknown tokens
    });
  }

  padSequence(sequence) {
    if (sequence.length >= this.maxSequenceLength) {
      return sequence.slice(0, this.maxSequenceLength);
    }

    return [...sequence, ...new Array(this.maxSequenceLength - sequence.length).fill(0)];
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

  calculateSampleWeight(sample) {
    // Weight critical issues higher
    const weights = {
      'critical': 3.0,
      'high': 2.0,
      'medium': 1.5,
      'low': 1.0,
      'safe': 0.5
    };
    return weights[sample.severity] || 1.0;
  }

  calculateClassWeights(trainingData) {
    const counts = {
      'critical': 0,
      'high': 0,
      'medium': 0,
      'low': 0,
      'safe': 0
    };

    trainingData.forEach(sample => {
      counts[sample.severity] = (counts[sample.severity] || 0) + 1;
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const weights = {};

    Object.entries(counts).forEach(([severity, count]) => {
      weights[severity] = total / (5 * count);
    });

    return weights;
  }

  augmentTrainingData(trainingData) {
    if (!this.config.augmentTrainingData) return trainingData;

    const augmented = [...trainingData];

    trainingData.forEach(sample => {
      // Add noise injection
      if (Math.random() < this.config.noiseInjection) {
        augmented.push(this.addNoise(sample));
      }

      // Code shuffling
      if (this.config.codeShuffling && Math.random() < 0.3) {
        augmented.push(this.shuffleCode(sample));
      }
    });

    return augmented;
  }

  addNoise(sample) {
    // Add random noise to code
    const noiseTypes = ['remove_token', 'add_token', 'replace_token'];
    const noiseType = noiseTypes[Math.floor(Math.random() * noiseTypes.length)];

    let code = sample.code;
    const tokens = this.advancedTokenize(code);

    switch (noiseType) {
      case 'remove_token':
        if (tokens.length > 1) {
          const removeIndex = Math.floor(Math.random() * tokens.length);
          tokens.splice(removeIndex, 1);
          code = tokens.join('');
        }
        break;

      case 'add_token':
        const randomToken = this.vocabularyArray[Math.floor(Math.random() * this.vocabularyArray.length)];
        const insertIndex = Math.floor(Math.random() * (tokens.length + 1));
        tokens.splice(insertIndex, 0, randomToken);
        code = tokens.join('');
        break;

      case 'replace_token':
        if (tokens.length > 0) {
          const replaceIndex = Math.floor(Math.random() * tokens.length);
          const randomToken = this.vocabularyArray[Math.floor(Math.random() * this.vocabularyArray.length)];
          tokens[replaceIndex] = randomToken;
          code = tokens.join('');
        }
        break;
    }

    return {
      ...sample,
      code: code,
      augmented: true
    };
  }

  shuffleCode(sample) {
    // Shuffle non-critical parts of code
    const lines = sample.code.split('\n');

    // Only shuffle lines that don't contain critical structures
    const shuffleableLines = lines.filter(line =>
      !line.includes('function') &&
      !line.includes('class') &&
      !line.includes('if') &&
      !line.includes('for') &&
      !line.includes('while')
    );

    if (shuffleableLines.length > 1) {
      // Fisher-Yates shuffle
      for (let i = shuffleableLines.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffleableLines[i], shuffleableLines[j]] = [shuffleableLines[j], shuffleableLines[i]];
      }
    }

    return {
      ...sample,
      code: lines.join('\n'),
      augmented: true
    };
  }

  async analyzeWithConfidence(code) {
    if (!this.model) {
      throw new Error('Model not trained yet');
    }

    const tokens = this.advancedTokenize(code);
    const sequence = this.tokensToSequence(tokens);
    const paddedSequence = this.padSequence(sequence);
    const input = tf.tensor2d([paddedSequence]);

    try {
      const prediction = this.model.predict(input);
      const probabilities = await prediction.array();

      // Get top predictions
      const sortedIndices = this.getTopKIndices(probabilities[0], 3);
      const topPredictions = sortedIndices.map(idx => ({
        severity: this.indexToSeverity(idx),
        probability: probabilities[0][idx]
      }));

      // Calculate confidence
      const maxProb = Math.max(...probabilities[0]);
      const entropy = this.calculateEntropy(probabilities[0]);
      const confidence = 1 - (entropy / Math.log(5)); // Normalize to 0-1

      input.dispose();
      prediction.dispose();

      return {
        severity: this.indexToSeverity(sortedIndices[0]),
        confidence: confidence,
        probability: maxProb,
        topPredictions: topPredictions,
        entropy: entropy
      };
    } catch (error) {
      input.dispose();
      throw error;
    }
  }

  getTopKIndices(arr, k) {
    return arr
      .map((value, index) => ({ value, index }))
      .sort((a, b) => b.value - a.value)
      .slice(0, k)
      .map(item => item.index);
  }

  indexToSeverity(index) {
    const severities = ['critical', 'high', 'medium', 'low', 'safe'];
    return severities[index] || 'low';
  }

  calculateEntropy(probabilities) {
    return -probabilities.reduce((sum, p) => {
      if (p > 0) {
        return sum + p * Math.log(p);
      }
      return sum;
    }, 0);
  }

  async saveAdvancedModel(modelPath) {
    if (!fs.existsSync(modelPath)) {
      fs.mkdirSync(modelPath, { recursive: true });
    }

    // Save model
    await this.model.save(`file://${modelPath}`);

    // Save vocabulary
    fs.writeFileSync(
      path.join(modelPath, 'vocabulary.json'),
      JSON.stringify(Array.from(this.vocabulary.entries()))
    );

    // Save tokenizer config
    fs.writeFileSync(
      path.join(modelPath, 'tokenizer-config.json'),
      JSON.stringify({
        maxSequenceLength: this.maxSequenceLength,
        vocabularySize: this.vocabulary.size
      })
    );

    // Save model metadata
    fs.writeFileSync(
      path.join(modelPath, 'metadata.json'),
      JSON.stringify({
        version: '2.0',
        architecture: 'bidirectional-lstm-with-attention',
        vocabularySize: this.vocabulary.size,
        maxSequenceLength: this.maxSequenceLength,
        embeddingDim: this.config.embeddingDim,
        trainedAt: new Date().toISOString()
      })
    );

    console.log(`✅ Advanced model saved to ${modelPath}`);
  }

  async loadAdvancedModel(modelPath) {
    try {
      // Load model
      this.model = await tf.loadLayersModel(`file://${modelPath}/model.json`);

      // Load vocabulary
      const vocabData = JSON.parse(
        fs.readFileSync(path.join(modelPath, 'vocabulary.json'), 'utf8')
      );
      this.vocabulary = new Map(vocabData);
      this.vocabularyArray = Array.from(this.vocabulary.keys());

      // Load tokenizer config
      const tokenizerConfig = JSON.parse(
        fs.readFileSync(path.join(modelPath, 'tokenizer-config.json'), 'utf8')
      );
      this.maxSequenceLength = tokenizerConfig.maxSequenceLength;

      // Load metadata
      const metadata = JSON.parse(
        fs.readFileSync(path.join(modelPath, 'metadata.json'), 'utf8')
      );

      console.log(`✅ Advanced model loaded from ${modelPath}`);
      console.log(`📊 Model version: ${metadata.version}`);
      console.log(`📚 Vocabulary size: ${this.vocabulary.size}`);

      return true;
    } catch (error) {
      console.error('❌ Failed to load advanced model:', error);
      return false;
    }
  }
}

// Custom ModelCheckpoint callback that doesn't extend tf.callbacks.Callback
class ModelCheckpoint {
  constructor(filepath, options = {}) {
    this.filepath = filepath;
    this.saveBestOnly = options.saveBestOnly || false;
    this.monitor = options.monitor || 'val_accuracy';
    this.best = options.best || -Infinity;
  }

  async onEpochEnd(epoch, logs) {
    const current = logs[this.monitor];

    if (this.saveBestOnly && current <= this.best) {
      return;
    }

    this.best = current;

    // Save the model using the model's save method
    // This assumes the model is passed to the callback
    if (this.model) {
      await this.model.save(`file://${this.filepath}`);
      console.log(`✅ Model checkpoint saved at epoch ${epoch + 1}`);
    }
  }
}

module.exports = { AdvancedMLCodeAnalyzer, ModelCheckpoint };