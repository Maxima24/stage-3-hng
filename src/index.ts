import express, { Request, Response } from "express";
import * as dotenv from "dotenv"
import {router} from "./routes/agent.route"
// import {logger} from "@/utils/logger";
dotenv.config()
const app = express();
const port = 3456;
app.use(express.json())
app.use('/api/agent', router)
// app.use(logger.requestLogger())
app.get("/", (req: Request, res: Response) => {
  res.send("Hello, world!");
});
// app.use(logger.errorHandler());
app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});