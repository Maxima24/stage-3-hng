import { mastra } from "../mastra";
import { logger } from "../utils/logger";

export interface FeedbackAnalysis {
  category: 'BUG' | 'FEATURE_REQUEST' | 'IMPROVEMENT' | 'PRAISE' | 'COMPLAINT';
  sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  affectedFeature: string | null;
  summary: string;
  keyPoints: string[];
  suggestedAction: string;
  originalFeedback: string;
  metadata?: {
    userEmail?: string;
    userId?: string;
    source?: string;
    timestamp: string;
  };
} 


export interface FeedbackRequest {
  feedback: string;
  userEmail?: string;
  userId?: string;
  source?: string;
}
export class FeedbackService {
  private mastra;
  private logger
  constructor(){
    this.mastra = mastra
    this.logger = logger
  }
 

  async analyzeFeedback(dto: FeedbackRequest): Promise<FeedbackAnalysis> {
    try {
      // Get the Mastra agent
      const agent = await this.mastra.getAgent('feedbackAnalyzerAgent');

      // Generate analysis using the agent
      const response = await agent.generate(
        `Analyze this product feedback and provide structured output: "${dto.feedback}"`
      );

      // Parse the response
      let analysis: Partial<FeedbackAnalysis>;
      try {
        // Try to extract JSON from the response
        const jsonMatch = response.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          analysis = JSON.parse(jsonMatch[0]);
        } else {
          // If no JSON, parse from text response
          analysis = this.parseTextResponse(response.text, dto.feedback);
        }
      } catch (parseError) {
        this.logger.error('Failed to parse agent response:', response.text);
        analysis = this.getDefaultAnalysis(dto.feedback);
      }

      // Construct final response
      const result: FeedbackAnalysis = {
        category: analysis.category || 'IMPROVEMENT',
        sentiment: analysis.sentiment || 'NEUTRAL',
        priority: analysis.priority || 'MEDIUM',
        affectedFeature: analysis.affectedFeature || null,
        summary: analysis.summary || 'Feedback received',
        keyPoints: analysis.keyPoints || [],
        suggestedAction: analysis.suggestedAction || 'Review and prioritize',
        originalFeedback: dto.feedback,
        metadata: {
          userEmail: dto?.userEmail!,
          userId: dto?.userId!,
          source: dto?.source!,
          timestamp: new Date().toISOString(),
        },
      };

      return result;
    } catch (error) {
      this.logger.error('Error analyzing feedback:', error);
      throw error;
    }
  }

  async analyzeBatch(feedbacks: FeedbackRequest[]) {
    const analyses = await Promise.allSettled(
      feedbacks.map((item) => this.analyzeFeedback(item))
    );

    return {
      results: analyses.map((result, index) => {
        if (result.status === 'fulfilled') {
          return {
            success: true,
            analysis: result.value,
          };
        } else {
          return {
            success: false,
            error: result.reason?.message || 'Analysis failed',
            originalFeedback: feedbacks[index]?.feedback,
          };
        }
      }),
      total: analyses.length,
      successful: analyses.filter((a) => a.status === 'fulfilled').length,
    };
  }

  private parseTextResponse(text: string, originalFeedback: string): Partial<FeedbackAnalysis> {
    // Simple text parsing fallback
    const lowerText = text.toLowerCase();
    
    let category: FeedbackAnalysis['category'] = 'IMPROVEMENT';
    if (lowerText.includes('bug') || lowerText.includes('error') || lowerText.includes('crash')) {
      category = 'BUG';
    } else if (lowerText.includes('feature') || lowerText.includes('add')) {
      category = 'FEATURE_REQUEST';
    } else if (lowerText.includes('love') || lowerText.includes('great') || lowerText.includes('excellent')) {
      category = 'PRAISE';
    } else if (lowerText.includes('terrible') || lowerText.includes('hate') || lowerText.includes('worst')) {
      category = 'COMPLAINT';
    }

    const sentiment: FeedbackAnalysis['sentiment'] = 
      category === 'PRAISE' ? 'POSITIVE' : 
      category === 'COMPLAINT' ? 'NEGATIVE' : 'NEUTRAL';

    const priority: FeedbackAnalysis['priority'] = 
      category === 'BUG' ? 'HIGH' : 'MEDIUM';

    return {
      category,
      sentiment,
      priority,
      affectedFeature: null,
      summary: text.substring(0, 200),
      keyPoints: [originalFeedback],
      suggestedAction: 'Review feedback',
    };
  }

  private getDefaultAnalysis(feedback: string): Partial<FeedbackAnalysis> {
    return {
      category: 'IMPROVEMENT',
      sentiment: 'NEUTRAL',
      priority: 'MEDIUM',
      affectedFeature: null,
      summary: 'Feedback received',
      keyPoints: [feedback],
      suggestedAction: 'Review and prioritize',
    };
  }
}
 export const feedbackService = new FeedbackService()