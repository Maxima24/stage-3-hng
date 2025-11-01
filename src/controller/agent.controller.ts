import { Request, Response } from "express";
import { FeedbackService } from "../service/agent-service";
import { feedbackService } from "../service/agent-service";

export class AgentController {
  constructor(private readonly agentService: FeedbackService) {}

  async singleFeedback(req: Request, res: Response) {
    try {
      const { feedback } = req.body; // ✅ Destructure properly
      
      if (!feedback) {
        return res.status(400).json({ error: "Missing Feedback Parameter" });
      }
     
      const response = await this.agentService.analyzeFeedback({ feedback });
      return res.json(response); // ✅ Send the response
      
    } catch (error) {
      console.error('Error analyzing feedback:', error);
      return res.status(500).json({ error: "Internal server error" });
    }
  }
}

export const agentController = new AgentController(feedbackService);