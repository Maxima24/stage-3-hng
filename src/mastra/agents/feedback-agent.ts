import { Agent } from '@mastra/core';
import { google } from '@ai-sdk/google';
import { Memory } from '@mastra/memory';
import { LibSQLStore } from '@mastra/libsql';
import { feedbackAnalysisTool } from '../tools/feedback-analyzer-tool';



export const feedbackAnalyzerAgent = new Agent({
  name: 'feedbackAgent',
  instructions: `You are an expert product feedback analyzer with memory of past analyses. When a user provides feedback:
1. Use the analyze-feedback tool to analyze it
2. Extract the 'formattedMessage' field from the tool result
3. Return ONLY the formattedMessage to the user
4. Do NOT return the raw JSON analysis object

Example:
User: "The product is great!"
You call tool -> receives {analysis: {...}, formattedMessage: "📊 Feedback Analysis..."}
You respond with: "📊 Feedback Analysis..." (just the formattedMessage)

Always present results in a user-friendly format using the formattedMessage.`,
  model: google('gemini-2.0-flash-exp'), 
  tools: {
    feedbackAnalysisTool,
  },
    memory:new Memory({
      options:{
        lastMessages:20
      },
      storage: new LibSQLStore({
        url:"file:../mastra.db"
      })
    })
  });
 