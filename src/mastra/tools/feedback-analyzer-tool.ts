import { createTool } from '@mastra/core';
import { z } from 'zod';
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

// Enhanced output schema
export const feedbackAnalysisSchema = z.object({
  category: z.enum([
    'BUG', 
    'FEATURE_REQUEST', 
    'IMPROVEMENT', 
    'PRAISE', 
    'COMPLAINT',
    'QUESTION',
    'OTHER'
  ]),
  sentiment: z.object({
    label: z.enum(['POSITIVE', 'NEGATIVE', 'NEUTRAL', 'MIXED']),
    confidence: z.number().min(0).max(100),
    reasoning: z.string()
  }),
  priority: z.object({
    level: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
    reasoning: z.string()
  }),
  affectedFeatures: z.array(z.string()),
  keyInsights: z.array(z.string()).min(2).max(5),
  userImpact: z.object({
    scope: z.enum(['SINGLE', 'FEW', 'MANY', 'ALL']),
    frequency: z.enum(['ONE_TIME', 'OCCASIONAL', 'FREQUENT', 'ALWAYS']),
    disruption: z.enum(['NONE', 'MINOR', 'MODERATE', 'SEVERE', 'BLOCKING'])
  }),
  recommendations: z.object({
    engineering: z.string().nullable(),
    product: z.string().nullable(),
    support: z.string().nullable(),
    documentation: z.string().nullable(),
    communication: z.string().nullable()
  }),
  patterns: z.object({
    isRecurring: z.boolean(),
    relatedFeedback: z.array(z.string()),
    trend: z.string().nullable(),
    correlations: z.string().nullable()
  }),
  tags: z.array(z.string()),
  metadata: z.object({
    complexity: z.enum(['SIMPLE', 'MODERATE', 'COMPLEX']),
    estimatedEffort: z.enum(['QUICK_FIX', 'SMALL', 'MEDIUM', 'LARGE']),
    businessValue: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  })
});

// Helper function to format the analysis into a friendly message
function formatFriendlyOutput(analysis: z.infer<typeof feedbackAnalysisSchema>): string {
  const priorityEmoji = {
    CRITICAL: '🔴',
    HIGH: '🟠',
    MEDIUM: '🟡',
    LOW: '🟢'
  };

  const sentimentEmoji = {
    POSITIVE: '😊',
    NEGATIVE: '😞',
    NEUTRAL: '😐',
    MIXED: '🤔'
  };

  const categoryLabels = {
    BUG: '🐛 Bug Report',
    FEATURE_REQUEST: '✨ Feature Request',
    IMPROVEMENT: '📈 Improvement',
    PRAISE: '🎉 Praise',
    COMPLAINT: '😤 Complaint',
    QUESTION: '❓ Question',
    OTHER: '📝 Other'
  };

  let output = `## Feedback Analysis\n\n`;
  
  // Category and Priority
  output += `**Type:** ${categoryLabels[analysis.category]}\n`;
  output += `**Priority:** ${priorityEmoji[analysis.priority.level]} ${analysis.priority.level}\n`;
  output += `*${analysis.priority.reasoning}*\n\n`;

  // Sentiment
  output += `**Sentiment:** ${sentimentEmoji[analysis.sentiment.label]} ${analysis.sentiment.label} (${analysis.sentiment.confidence}% confidence)\n`;
  output += `*${analysis.sentiment.reasoning}*\n\n`;

  // Key Insights
  output += `### 🔍 Key Insights\n`;
  analysis.keyInsights.forEach((insight, i) => {
    output += `${i + 1}. ${insight}\n`;
  });
  output += `\n`;

  // Affected Features
  if (analysis.affectedFeatures.length > 0) {
    output += `**Affected Areas:** ${analysis.affectedFeatures.join(', ')}\n\n`;
  }

  // User Impact
  output += `### 👥 User Impact\n`;
  output += `- **Scope:** ${analysis.userImpact.scope.replace('_', ' ').toLowerCase()} user(s)\n`;
  output += `- **Frequency:** ${analysis.userImpact.frequency.replace('_', ' ').toLowerCase()}\n`;
  output += `- **Disruption:** ${analysis.userImpact.disruption} level\n\n`;

  // Recommendations
  const hasRecommendations = Object.values(analysis.recommendations).some(r => r !== null);
  if (hasRecommendations) {
    output += `### 💡 Recommendations\n`;
    if (analysis.recommendations.engineering) {
      output += `**Engineering:** ${analysis.recommendations.engineering}\n`;
    }
    if (analysis.recommendations.product) {
      output += `**Product:** ${analysis.recommendations.product}\n`;
    }
    if (analysis.recommendations.support) {
      output += `**Support:** ${analysis.recommendations.support}\n`;
    }
    if (analysis.recommendations.documentation) {
      output += `**Documentation:** ${analysis.recommendations.documentation}\n`;
    }
    if (analysis.recommendations.communication) {
      output += `**Communication:** ${analysis.recommendations.communication}\n`;
    }
    output += `\n`;
  }

  // Patterns
  if (analysis.patterns.isRecurring || analysis.patterns.trend || analysis.patterns.correlations) {
    output += `### 📊 Pattern Analysis\n`;
    if (analysis.patterns.isRecurring) {
      output += `⚠️ This appears to be a **recurring issue**\n`;
    }
    if (analysis.patterns.trend) {
      output += `📈 **Trend:** ${analysis.patterns.trend}\n`;
    }
    if (analysis.patterns.correlations) {
      output += `🔗 **Correlations:** ${analysis.patterns.correlations}\n`;
    }
    if (analysis.patterns.relatedFeedback.length > 0) {
      output += `**Related feedback items:** ${analysis.patterns.relatedFeedback.length}\n`;
    }
    output += `\n`;
  }

  // Metadata
  output += `### 📋 Metadata\n`;
  output += `- **Complexity:** ${analysis.metadata.complexity}\n`;
  output += `- **Estimated Effort:** ${analysis.metadata.estimatedEffort.replace('_', ' ')}\n`;
  output += `- **Business Value:** ${analysis.metadata.businessValue}\n`;
  output += `- **Tags:** ${analysis.tags.join(', ')}\n`;

  return output;
}

export const feedbackAnalysisTool = createTool({
  id: 'analyze-feedback',
  description: 'Analyzes product feedback with deep classification and actionable insights',
  inputSchema: z.object({
    feedback: z.string().describe('The feedback text to analyze'),
    previousFeedback: z.array(z.string()).optional().describe('Previous feedback for pattern detection'),
    outputFormat: z.enum(['json', 'friendly']).default('friendly').describe('Output format: json for raw data, friendly for human-readable')
  }),
  outputSchema: z.union([
    feedbackAnalysisSchema,
    z.object({ formattedAnalysis: z.string(), rawData: feedbackAnalysisSchema })
  ]),
  execute: async ({ context }) => {
    const { feedback, previousFeedback = [], outputFormat = 'friendly' } = context;
    
    const prompt = `You are an expert product feedback analyzer. Analyze the following feedback comprehensively.

${previousFeedback.length > 0 ? `
CONTEXT - Previous Related Feedback:
${previousFeedback.map((f, i) => `${i + 1}. ${f}`).join('\n')}
` : ''}

CURRENT FEEDBACK TO ANALYZE:
"${feedback}"

## ANALYSIS INSTRUCTIONS:

### 1. PRIMARY CATEGORY (Choose ONE most relevant):
- BUG: Technical issues, crashes, errors, broken functionality
- FEATURE_REQUEST: Requests for new features not currently available
- IMPROVEMENT: Enhancements to existing features
- PRAISE: Positive feedback, appreciation, compliments
- COMPLAINT: Negative experiences, dissatisfaction (not bug-related)
- QUESTION: User seeking clarification or help
- OTHER: Doesn't fit other categories

### 2. SENTIMENT ANALYSIS:
Determine sentiment (POSITIVE, NEGATIVE, NEUTRAL, MIXED) with:
- Confidence score (0-100)
- Brief reasoning for the assessment

### 3. PRIORITY LEVEL:
- CRITICAL: System down, data loss, security, affects all users
- HIGH: Major functionality broken, affects many users
- MEDIUM: Moderate impact, workarounds available
- LOW: Minor issues, nice-to-have features

Provide reasoning for priority assignment.

### 4. AFFECTED FEATURES:
List all relevant product areas, features, or modules mentioned.

### 5. KEY INSIGHTS:
Extract 2-5 clear, actionable points with specific details.

### 6. USER IMPACT:
- Scope: SINGLE, FEW, MANY, or ALL users affected
- Frequency: ONE_TIME, OCCASIONAL, FREQUENT, or ALWAYS
- Disruption: NONE, MINOR, MODERATE, SEVERE, or BLOCKING

### 7. RECOMMENDATIONS:
Provide specific next steps for:
- Engineering (technical actions)
- Product (design/product decisions)
- Support (immediate user assistance)
- Documentation (doc updates)
- Communication (user notifications)

Use null if not applicable.

### 8. PATTERN RECOGNITION:
- Is this recurring? (compare with previous feedback)
- Related feedback items?
- Trending topic?
- Correlations with recent changes?

### 9. TAGS & METADATA:
- Generate 3-7 relevant tags
- Assess complexity: SIMPLE, MODERATE, or COMPLEX
- Estimate effort: QUICK_FIX, SMALL, MEDIUM, or LARGE
- Rate business value: LOW, MEDIUM, HIGH, or CRITICAL

## CLASSIFICATION RULES:

**BUG vs IMPROVEMENT:**
- BUG = Should work but doesn't (broken)
- IMPROVEMENT = Works but could be better (enhancement)

**FEATURE_REQUEST vs IMPROVEMENT:**
- FEATURE_REQUEST = New capability not available
- IMPROVEMENT = Enhancement to existing feature

**COMPLAINT vs BUG:**
- COMPLAINT = Dissatisfaction with design/UX/business decisions
- BUG = Technical malfunction

## OUTPUT FORMAT:

JSON object (no markdown, no code blocks):

{
  "category": "BUG|FEATURE_REQUEST|IMPROVEMENT|PRAISE|COMPLAINT|QUESTION|OTHER",
  "sentiment": {
    "label": "POSITIVE|NEGATIVE|NEUTRAL|MIXED",
    "confidence": 85,
    "reasoning": "Brief explanation"
  },
  "priority": {
    "level": "CRITICAL|HIGH|MEDIUM|LOW",
    "reasoning": "Why this priority"
  },
  "affectedFeatures": ["feature1", "feature2"],
  "keyInsights": [
    "First key point with details",
    "Second key point"
  ],
  "userImpact": {
    "scope": "SINGLE|FEW|MANY|ALL",
    "frequency": "ONE_TIME|OCCASIONAL|FREQUENT|ALWAYS",
    "disruption": "NONE|MINOR|MODERATE|SEVERE|BLOCKING"
  },
  "recommendations": {
    "engineering": "Technical action or null",
    "product": "Product consideration or null",
    "support": "Support action or null",
    "documentation": "Doc update or null",
    "communication": "Communication plan or null"
  },
  "patterns": {
    "isRecurring": true|false,
    "relatedFeedback": ["related item descriptions"],
    "trend": "Trend description or null",
    "correlations": "Correlation notes or null"
  },
  "tags": ["tag1", "tag2", "tag3"],
  "metadata": {
    "complexity": "SIMPLE|MODERATE|COMPLEX",
    "estimatedEffort": "QUICK_FIX|SMALL|MEDIUM|LARGE",
    "businessValue": "LOW|MEDIUM|HIGH|CRITICAL"
  }
}

Be thorough, accurate, and actionable. Return ONLY the JSON object.`;

    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();

      // Clean up any markdown formatting
      let cleanedText = text.trim();
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/```\n?/g, '');
      }

      const parsed = JSON.parse(cleanedText);
      
      // Validate with zod schema
      const validated = feedbackAnalysisSchema.parse(parsed);
      console.log('Raw analysis:', validated);

      // Return based on requested format
      if (outputFormat === 'json') {
        return validated;
      } else {
        const friendlyOutput = formatFriendlyOutput(validated);
        console.log('Friendly output:', friendlyOutput);
        return {
          formattedAnalysis: friendlyOutput,
          rawData: validated
        };
      }
    } catch (error) {
      console.error('Error parsing feedback analysis:', error);
      
      // Fallback response with better structure
      const fallbackAnalysis = {
        category: 'OTHER' as const,
        sentiment: {
          label: 'NEUTRAL' as const,
          confidence: 50,
          reasoning: 'Unable to analyze sentiment due to parsing error'
        },
        priority: {
          level: 'MEDIUM' as const,
          reasoning: 'Default priority assigned due to analysis error'
        },
        affectedFeatures: ['Unknown'],
        keyInsights: [
          'Error occurred during analysis',
          'Manual review recommended'
        ],
        userImpact: {
          scope: 'SINGLE' as const,
          frequency: 'ONE_TIME' as const,
          disruption: 'MODERATE' as const
        },
        recommendations: {
          engineering: null,
          product: 'Manual review required',
          support: 'Contact user for clarification',
          documentation: null,
          communication: null
        },
        patterns: {
          isRecurring: false,
          relatedFeedback: [],
          trend: null,
          correlations: null
        },
        tags: ['error', 'needs-review'],
        metadata: {
          complexity: 'MODERATE' as const,
          estimatedEffort: 'SMALL' as const,
          businessValue: 'MEDIUM' as const
        }
      };

      if (outputFormat === 'json') {
        return fallbackAnalysis;
      } else {
        return {
          formattedAnalysis: formatFriendlyOutput(fallbackAnalysis),
          rawData: fallbackAnalysis
        };
      }
    }
  }
});