// src/analyzer/enhanced-data-generator.js
const fs = require('fs');
const path = require('path');

class EnhancedTrainingDataGenerator {
  constructor() {
    this.samples = [];
    this.codePatterns = new Map();
    this.severityDistribution = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      safe: 0
    };
  }

  // Generate comprehensive training data
  generateComprehensiveDataset(projectData) {
    console.log('📊 Generating comprehensive training dataset...');
    
    // Clear existing data
    this.samples = [];
    this.codePatterns.clear();
    
    // Process project files
    Object.values(projectData.files).forEach(file => {
      this.processFile(file);
    });
    
    // Add synthetic examples for better coverage
    this.addSyntheticExamples();
    
    // Add edge cases and corner cases
    this.addEdgeCases();
    
    // Balance the dataset
    this.balanceDataset();
    
    // Calculate statistics
    this.calculateStatistics();
    
    return this.samples;
  }

  processFile(file) {
    const lines = file.content.split('\n');
    
    lines.forEach((line, index) => {
      // Skip empty lines and comments
      if (line.trim().length === 0 || line.trim().startsWith('//')) {
        return;
      }
      
      // Analyze line for patterns
      const analysis = this.analyzeLine(line);
      
      if (analysis.hasIssue) {
        this.samples.push({
          code: line,
          severity: analysis.severity,
          type: analysis.type,
          file: file.path,
          line: index + 1,
          context: this.getContext(lines, index),
          patterns: analysis.patterns,
          complexity: this.calculateComplexity(line),
          fixable: analysis.fixable,
          confidence: analysis.confidence
        });
      } else {
        // Add safe code examples
        if (Math.random() < 0.1) { // Sample 10% of safe code
          this.samples.push({
            code: line,
            severity: 'safe',
            type: 'best-practices',
            file: file.path,
            line: index + 1,
            context: this.getContext(lines, index),
            patterns: analysis.patterns,
            complexity: this.calculateComplexity(line),
            fixable: false,
            confidence: 0.9
          });
        }
      }
    });
  }

  analyzeLine(line) {
    const analysis = {
      hasIssue: false,
      severity: 'low',
      type: 'best-practices',
      patterns: [],
      fixable: true,
      confidence: 0.5
    };
    
    // Security patterns
    const securityPatterns = [
      {
        pattern: /eval\s*\(/g,
        severity: 'critical',
        type: 'security',
        message: 'Use of eval() function',
        fixable: true,
        confidence: 0.95
      },
      {
        pattern: /innerHTML\s*=/g,
        severity: 'high',
        type: 'security',
        message: 'Potential XSS vulnerability',
        fixable: true,
        confidence: 0.9
      },
      {
        pattern: /document\.write\s*\(/g,
        severity: 'high',
        type: 'security',
        message: 'document.write() usage',
        fixable: true,
        confidence: 0.85
      },
      {
        pattern: /Function\s*\(\s*["']/g,
        severity: 'high',
        type: 'security',
        message: 'Function constructor',
        fixable: true,
        confidence: 0.9
      }
    ];
    
    // Performance patterns
    const performancePatterns = [
      {
        pattern: /for\s*\(\s*.*\s+in\s+.*\s*\)/g,
        severity: 'medium',
        type: 'performance',
        message: 'for...in on array',
        fixable: true,
        confidence: 0.8
      },
      {
        pattern: /while\s*\(\s*true\s*\)/g,
        severity: 'high',
        type: 'performance',
        message: 'Infinite loop',
        fixable: true,
        confidence: 0.95
      },
      {
        pattern: /setInterval\s*\(\s*["']/g,
        severity: 'medium',
        type: 'performance',
        message: 'setInterval with string',
        fixable: true,
        confidence: 0.85
      }
    ];
    
    // Code quality patterns
    const qualityPatterns = [
      {
        pattern: /var\s+/g,
        severity: 'low',
        type: 'code-quality',
        message: 'var declaration',
        fixable: true,
        confidence: 0.7
      },
      {
        pattern: /==\s*null/g,
        severity: 'medium',
        type: 'bugs',
        message: 'Loose equality',
        fixable: true,
        confidence: 0.8
      },
      {
        pattern: /catch\s*\(\s*\w*\s*\)\s*{\s*}/g,
        severity: 'medium',
        type: 'bugs',
        message: 'Empty catch block',
        fixable: true,
        confidence: 0.85
      },
      {
        pattern: /console\.log\s*\(/g,
        severity: 'low',
        type: 'best-practices',
        message: 'Console.log in production',
        fixable: true,
        confidence: 0.6
      }
    ];
    
    // Check all patterns
    const allPatterns = [...securityPatterns, ...performancePatterns, ...qualityPatterns];
    
    for (const patternConfig of allPatterns) {
      if (patternConfig.pattern.test(line)) {
        analysis.hasIssue = true;
        analysis.severity = this.getHigherSeverity(analysis.severity, patternConfig.severity);
        analysis.type = patternConfig.type;
        analysis.fixable = patternConfig.fixable;
        analysis.confidence = Math.max(analysis.confidence, patternConfig.confidence);
        analysis.patterns.push(patternConfig);
      }
    }
    
    return analysis;
  }

  getHigherSeverity(sev1, sev2) {
    const severityOrder = { critical: 4, high: 3, medium: 2, low: 1, safe: 0 };
    return severityOrder[sev1] > severityOrder[sev2] ? sev1 : sev2;
  }

  getContext(lines, currentIndex) {
    const contextSize = 2;
    const start = Math.max(0, currentIndex - contextSize);
    const end = Math.min(lines.length, currentIndex + contextSize + 1);
    
    return {
      before: lines.slice(start, currentIndex),
      after: lines.slice(currentIndex + 1, end),
      full: lines.slice(start, end)
    };
  }

  calculateComplexity(line) {
    let complexity = 1;
    
    // Add complexity for various constructs
    complexity += (line.match(/if|for|while|function|try|catch/g) || []).length * 2;
    complexity += (line.match(/[{}()\[\]]/g) || []).length;
    complexity += (line.match(/&&|\|\||!/g) || []).length;
    complexity += (line.match(/\+|-|\*|\/|%/g) || []).length;
    
    return complexity;
  }

  addSyntheticExamples() {
    console.log('🔧 Adding synthetic examples...');
    
    const syntheticExamples = [
      // Critical security issues
      {
        code: 'eval(userInput)',
        severity: 'critical',
        type: 'security',
        context: { before: ['const userInput = "malicious code"'], after: [] },
        patterns: [{ pattern: /eval\s*\(/, confidence: 0.95 }],
        complexity: 3,
        fixable: true,
        confidence: 0.95,
        synthetic: true
      },
      
      // High priority issues
      {
        code: 'element.innerHTML = userContent',
        severity: 'high',
        type: 'security',
        context: { before: ['const element = document.getElementById("test")'], after: [] },
        patterns: [{ pattern: /innerHTML\s*=/, confidence: 0.9 }],
        complexity: 2,
        fixable: true,
        confidence: 0.9,
        synthetic: true
      },
      
      // Medium priority issues
      {
        code: 'for (key in array) { console.log(array[key]); }',
        severity: 'medium',
        type: 'performance',
        context: { before: ['const array = [1, 2, 3]'], after: [] },
        patterns: [{ pattern: /for\s*\(\s*.*\s+in\s+.*\s*\)/, confidence: 0.8 }],
        complexity: 3,
        fixable: true,
        confidence: 0.8,
        synthetic: true
      },
      
      // Low priority issues
      {
        code: 'var oldVariable = 5',
        severity: 'low',
        type: 'code-quality',
        context: { before: [], after: ['console.log(oldVariable)'] },
        patterns: [{ pattern: /var\s+/, confidence: 0.7 }],
        complexity: 1,
        fixable: true,
        confidence: 0.7,
        synthetic: true
      },
      
      // Safe code examples
      {
        code: 'const result = await fetchData()',
        severity: 'safe',
        type: 'best-practices',
        context: { before: [], after: ['console.log(result)'] },
        patterns: [],
        complexity: 2,
        fixable: false,
        confidence: 0.9,
        synthetic: true
      }
    ];
    
    // Add variations of each example
    syntheticExamples.forEach(example => {
      this.samples.push(example);
      
      // Add variations
      this.addVariations(example);
    });
  }

  addVariations(example) {
    // Create variations by changing variable names, values, etc.
    const variations = [
      this.changeVariableNames(example),
      this.changeValues(example),
      this.changeStructure(example)
    ];
    
    variations.forEach(variation => {
      if (variation && Math.random() < 0.3) { // 30% chance to add variation
        this.samples.push({
          ...variation,
          synthetic: true,
          variation: true
        });
      }
    });
  }

  changeVariableNames(example) {
    const nameMap = {
      'userInput': 'userData',
      'userContent': 'htmlContent',
      'element': 'div',
      'array': 'items',
      'oldVariable': 'legacyVar',
      'result': 'response'
    };
    
    let code = example.code;
    let changed = false;
    
    Object.entries(nameMap).forEach(([oldName, newName]) => {
      if (code.includes(oldName)) {
        code = code.replace(new RegExp(oldName, 'g'), newName);
        changed = true;
      }
    });
    
    return changed ? { ...example, code } : null;
  }

  changeValues(example) {
    const valueMap = {
      '"malicious code"': '"test data"',
      '"test"': '"example"',
      '5': '10',
      '[1, 2, 3]': '[4, 5, 6]'
    };
    
    let code = example.code;
    let changed = false;
    
    Object.entries(valueMap).forEach(([oldValue, newValue]) => {
      if (code.includes(oldValue)) {
        code = code.replace(oldValue, newValue);
        changed = true;
      }
    });
    
    return changed ? { ...example, code } : null;
  }

  changeStructure(example) {
    // Add minor structural changes
    let code = example.code;
    
    // Add/remove whitespace
    if (Math.random() < 0.5) {
      code = code.replace(/\s+/g, ' ');
    }
    
    // Add/remove semicolons
    if (Math.random() < 0.5 && !code.endsWith(';')) {
      code += ';';
    }
    
    return code !== example.code ? { ...example, code } : null;
  }

  addEdgeCases() {
    console.log('🎯 Adding edge cases...');
    
    const edgeCases = [
      // Empty code
      {
        code: '',
        severity: 'safe',
        type: 'best-practices',
        context: { before: [], after: [] },
        patterns: [],
        complexity: 0,
        fixable: false,
        confidence: 0.5,
        edgeCase: true
      },
      
      // Very long line
      {
        code: 'const veryLongVariableNameThatExceedsNormalLimits = "this is a very long string that might cause issues with some parsers and analyzers";',
        severity: 'low',
        type: 'code-quality',
        context: { before: [], after: [] },
        patterns: [],
        complexity: 1,
        fixable: true,
        confidence: 0.6,
        edgeCase: true
      },
      
      // Nested code
      {
        code: 'if (condition1) { if (condition2) { if (condition3) { doSomething(); } } }',
        severity: 'medium',
        type: 'code-quality',
        context: { before: [], after: [] },
        patterns: [],
        complexity: 6,
        fixable: true,
        confidence: 0.7,
        edgeCase: true
      },
      
      // Regex complexity
      {
        code: 'const complexRegex = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;',
        severity: 'low',
        type: 'code-quality',
        context: { before: [], after: [] },
        patterns: [],
        complexity: 4,
        fixable: false,
        confidence: 0.5,
        edgeCase: true
      }
    ];
    
    this.samples.push(...edgeCases);
  }

  balanceDataset() {
    console.log('⚖️ Balancing dataset...');
    
    // Calculate current distribution
    const distribution = {};
    this.samples.forEach(sample => {
      distribution[sample.severity] = (distribution[sample.severity] || 0) + 1;
    });
    
    // Target distribution (more balanced)
    const targetDistribution = {
      critical: Math.max(distribution.critical, 100),
      high: Math.max(distribution.high, 200),
      medium: Math.max(distribution.medium, 300),
      low: Math.max(distribution.low, 200),
      safe: Math.max(distribution.safe, 200)
    };
    
    // Oversample underrepresented classes
    Object.entries(targetDistribution).forEach(([severity, target]) => {
      const current = distribution[severity] || 0;
      const needed = target - current;
      
      if (needed > 0) {
        const samplesToDuplicate = this.samples.filter(s => s.severity === severity);
        
        for (let i = 0; i < needed && samplesToDuplicate.length > 0; i++) {
          const sample = samplesToDuplicate[i % samplesToDuplicate.length];
          this.samples.push({
            ...sample,
            id: this.generateId(),
            duplicated: true
          });
        }
      }
    });
    
    // Shuffle the dataset
    this.shuffleDataset();
  }

  shuffleDataset() {
    for (let i = this.samples.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.samples[i], this.samples[j]] = [this.samples[j], this.samples[i]];
    }
  }

  calculateStatistics() {
    console.log('📈 Calculating dataset statistics...');
    
    this.severityDistribution = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      safe: 0
    };
    
    const typeDistribution = {};
    const complexityDistribution = { min: Infinity, max: -Infinity, avg: 0 };
    
    this.samples.forEach(sample => {
      // Severity distribution
      this.severityDistribution[sample.severity]++;
      
      // Type distribution
      typeDistribution[sample.type] = (typeDistribution[sample.type] || 0) + 1;
      
      // Complexity distribution
      complexityDistribution.min = Math.min(complexityDistribution.min, sample.complexity);
      complexityDistribution.max = Math.max(complexityDistribution.max, sample.complexity);
      complexityDistribution.avg += sample.complexity;
    });
    
    complexityDistribution.avg /= this.samples.length;
    
    console.log('📊 Dataset Statistics:');
    console.log(`  Total samples: ${this.samples.length}`);
    console.log(`  Severity distribution:`, this.severityDistribution);
    console.log(`  Type distribution:`, typeDistribution);
    console.log(`  Complexity: min=${complexityDistribution.min}, max=${complexityDistribution.max}, avg=${complexityDistribution.avg.toFixed(2)}`);
  }

  generateId() {
    return Math.random().toString(36).substr(2, 9);
  }

  saveEnhancedData(dataPath) {
    const dir = path.dirname(dataPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    const dataToSave = {
      version: '2.0',
      generatedAt: new Date().toISOString(),
      statistics: {
        totalSamples: this.samples.length,
        severityDistribution: this.severityDistribution
      },
      samples: this.samples
    };
    
    fs.writeFileSync(dataPath, JSON.stringify(dataToSave, null, 2));
    console.log(`✅ Enhanced training data saved to ${dataPath}`);
  }

  loadEnhancedData(dataPath) {
    if (fs.existsSync(dataPath)) {
      const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      this.samples = data.samples || [];
      this.severityDistribution = data.statistics?.severityDistribution || {};
      console.log(`✅ Enhanced training data loaded from ${dataPath} (${this.samples.length} samples)`);
    }
  }
}

module.exports = { EnhancedTrainingDataGenerator };