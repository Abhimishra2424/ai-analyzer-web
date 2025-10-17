// config/analyzer-config.js - Enhanced model config
const CONFIG = {
  model: {
    // Improved architecture
    vocabularySize: 20000, // Increased vocabulary
    embeddingDim: 256, // Larger embedding dimension
    lstmUnits: [128, 64, 32], // Deeper network
    dropoutRate: 0.3, // Better regularization
    maxSequenceLength: 200, // Longer sequences
    attentionHeads: 8, // Add attention mechanism
    
    // Training improvements
    epochs: 100,
    batchSize: 64,
    validationSplit: 0.2,
    learningRate: 0.001,
    earlyStoppingPatience: 10,
    reduceLROnPlateau: true,
    
    // Advanced features
    useBidirectional: true,
    useAttention: true,
    useLayerNormalization: true,
    useResidualConnections: true,
    
    // Data augmentation
    augmentTrainingData: true,
    noiseInjection: 0.1,
    codeShuffling: true,
    
    // Model paths
    modelPath: './models/code-analyzer-v2',
    dataPath: './data/training-data-v2.json',
    tokenizerPath: './models/tokenizer.json'
  }
};

module.exports = CONFIG;