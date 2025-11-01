import { Router } from "express";
import { agentController } from "../controller/agent.controller";


export const router:Router = Router()

router.post("/FeedbackAnalyzerAgent",agentController.singleFeedback.bind(agentController) )


