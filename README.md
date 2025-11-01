# Feedback Analyzer API

An intelligent product feedback analysis system powered by AI that categorizes, analyzes sentiment, prioritizes, and provides actionable insights from customer feedback.

## 🚀 Features

- **Multi-Category Classification**: Automatically categorizes feedback into BUG, FEATURE_REQUEST, IMPROVEMENT, PRAISE, COMPLAINT, QUESTION, or OTHER
- **Sentiment Analysis**: Determines sentiment (POSITIVE, NEGATIVE, NEUTRAL, MIXED) with confidence scores
- **Priority Assessment**: Assigns priority levels (CRITICAL, HIGH, MEDIUM, LOW) based on impact and urgency
- **User Impact Evaluation**: Analyzes scope, frequency, and disruption level
- **Actionable Recommendations**: Provides specific next steps for Engineering, Product, Support, Documentation, and Communication teams
- **Pattern Recognition**: Identifies recurring issues and trending topics using conversation memory
- **Rich Metadata**: Tags, complexity assessment, effort estimation, and business value ratings

## 🏗️ Architecture

This project consists of two main components:

1. **Express API Server** (Port 3456): REST API for external clients
2. **Mastra AI Server** (Port 4111): AI agent and tool execution engine

### Tech Stack

- **Runtime**: Node.js with TypeScript
- **API Framework**: Express.js
- **AI Framework**: Mastra AI
- **AI Model**: Google Gemini 2.0 Flash
- **Memory**: LibSQL (SQLite-based)
- **Validation**: Zod schemas
- **Development**: tsx/ts-node-dev with hot reload

## 📋 Prerequisites

- Node.js 18+ 
- npm or pnpm
- Google Generative AI API Key

## 🔧 Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd stage-3-backend-reviseed
```

2. **Install dependencies**
```bash
npm install
# or
pnpm install
```

3. **Set up environment variables**

Create a `.env` file in the root directory:

```env
# Google AI API Key
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here

# Server Configuration
PORT=3456

# Mastra Configuration (optional)
MASTRA_CLOUD_ACCESS_TOKEN=your_token_here
```

4. **Initialize the database**

The LibSQL database will be automatically created at `./mastra.db` on first run.

## 🚀 Getting Started

### Development Mode

Run both servers concurrently:

```bash
# Terminal 1: Start Mastra AI Server
npm run mastra:dev
# or
mastra dev

# Terminal 2: Start Express API Server
npm run dev
```

### Production Mode

```bash
# Build the project
npm run build

# Start production server
npm start
```

## 📡 API Endpoints

### Express API (Port 3456)

#### Analyze Feedback
```http
POST http://localhost:3456/api/agent/FeedbackAnalyzerAgent
Content-Type: application/json

{
  "feedback": "The app crashes when I upload files larger than 5MB"
}
```

**Response Example:**
```json
{
  "category": "BUG",
  "sentiment": {
    "label": "NEGATIVE",
    "confidence": 90,
    "reasoning": "User expresses frustration about app crashing"
  },
  "priority": {
    "level": "HIGH",
    "reasoning": "Affects core functionality with no workaround"
  },
  "affectedFeatures": ["File Upload", "Storage"],
  "keyInsights": [
    "App crashes consistently when uploading files over 5MB",
    "No error message or graceful degradation",
    "User unable to complete critical workflow"
  ],
  "userImpact": {
    "scope": "MANY",
    "frequency": "ALWAYS",
    "disruption": "BLOCKING"
  },
  "recommendations": {
    "engineering": "Implement file size validation and chunked upload",
    "product": "Set clear file size limits in UI",
    "support": "Contact affected users with workaround",
    "documentation": "Add file size limits to help docs",
    "communication": "Notify users of upcoming fix"
  },
  "patterns": {
    "isRecurring": true,
    "relatedFeedback": ["Similar upload issues reported 3 times this week"],
    "trend": "Increasing reports of upload problems",
    "correlations": "May be related to recent storage migration"
  },
  "tags": ["upload", "crash", "file-size", "storage", "high-priority"],
  "metadata": {
    "complexity": "MODERATE",
    "estimatedEffort": "MEDIUM",
    "businessValue": "HIGH"
  }
}
```

### Mastra API (Port 4111)

#### Direct Agent Call
```http
POST http://localhost:4111/api/agents/FeedbackAnalyzerAgent/generate
Content-Type: application/json

{
  "messages": [
    {
      "role": "user",
      "content": "The product was absolutely nice, would definitely recommend it"
    }
  ]
}
```

#### Direct Tool Execution
```http
POST http://localhost:4111/api/tools/analyze-feedback/execute
Content-Type: application/json

{
  "feedback": "The product was absolutely nice",
  "previousFeedback": []
}
```

#### Agent-to-Agent (JSON-RPC)
```http
POST http://localhost:4111/a2a/FeedbackAnalyzerAgent
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": "test-001",
  "method": "tools/call",
  "params": {
    "name": "analyze-feedback",
    "arguments": {
      "feedback": "The product was absolutely nice"
    }
  }
}
```

## 📁 Project Structure

```
stage-3-backend-reviseed/
├── src/
│   ├── controller/
│   │   └── agent.controller.ts      # Express route controllers
│   ├── service/
│   │   └── agent-service.ts         # Business logic & Mastra integration
│   ├── routes/
│   │   └── agent.route.ts           # API route definitions
│   ├── agents/
│   │   └── feedback-analyzer.ts     # Mastra agent configuration
│   ├── tools/
│   │   └── feedback-analyzer-tool.ts # AI tool implementation
│   ├── utils/
│   │   └── logger.ts                # Logging utilities
│   └── server.ts                    # Express server entry point
├── mastra.config.ts                 # Mastra configuration
├── tsconfig.json                    # TypeScript configuration
├── package.json                     # Dependencies and scripts
├── .env                            # Environment variables
└── mastra.db                       # SQLite database (auto-generated)
```

## 🔍 Classification Categories

### Feedback Types
- **BUG**: Technical issues, crashes, errors, broken functionality
- **FEATURE_REQUEST**: Requests for new features not currently available
- **IMPROVEMENT**: Enhancements to existing features
- **PRAISE**: Positive feedback and appreciation
- **COMPLAINT**: Dissatisfaction not related to bugs
- **QUESTION**: Clarification or help requests
- **OTHER**: Uncategorized feedback

### Priority Levels
- **CRITICAL**: System down, data loss, security issues, affects all users
- **HIGH**: Major functionality broken, affects >20% of users
- **MEDIUM**: Moderate impact, workarounds available
- **LOW**: Minor issues, nice-to-have features

### Sentiment Labels
- **POSITIVE**: Satisfied, happy users
- **NEGATIVE**: Frustrated, disappointed users
- **NEUTRAL**: Factual statements, no strong emotion
- **MIXED**: Contains both positive and negative elements

## 🧪 Testing

### Using cURL
```bash
curl -X POST http://localhost:3456/api/agent/FeedbackAnalyzerAgent \
  -H "Content-Type: application/json" \
  -d '{"feedback": "Love the new dashboard! Very intuitive."}'
```

### Using Postman/Thunder Client
Import the following collection:
- Base URL: `http://localhost:3456`
- Endpoint: `POST /api/agent/FeedbackAnalyzerAgent`
- Body: `{"feedback": "your feedback text"}`

### Mastra Playground
Visit `http://localhost:4111/` to interact with the agent through the UI.

## 🐛 Troubleshooting

### Module Resolution Errors
If you see "Cannot find module" errors:
```bash
npm install --save-dev tsconfig-paths
```

Update your dev script in `package.json`:
```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts"
  }
}
```

### Port Already in Use
If port 3456 or 4111 is already in use:
- Change `PORT` in `.env` for Express server
- Mastra port can be changed in `mastra.config.ts`

### Database Errors
If you encounter database issues:
```bash
rm mastra.db  # Delete the database
# Restart servers to recreate
```

### AI Model Errors
- Verify your `GOOGLE_GENERATIVE_AI_API_KEY` is valid
- Check API quota limits in Google Cloud Console
- Ensure you have the Generative AI API enabled

## 📊 Memory & Context

The agent uses LibSQL for persistent memory storage:
- Stores last 20 messages per conversation
- Enables pattern recognition across feedback
- Identifies recurring issues automatically

To reset memory:
```bash
rm mastra.db
```

## 🔐 Security Considerations

- Never commit `.env` file to version control
- Rotate API keys regularly
- Implement rate limiting for production
- Add authentication/authorization for API endpoints
- Validate and sanitize all input data

## 🚢 Deployment

### Docker (Recommended)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3456
CMD ["npm", "start"]
```

### Environment Variables for Production
```env
NODE_ENV=production
PORT=3456
GOOGLE_GENERATIVE_AI_API_KEY=your_production_key
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Authors

Your Name - [@Maxima24]

## 🙏 Acknowledgments

- [Mastra AI](https://mastra.ai) - AI framework
- [Google Gemini](https://ai.google.dev/) - AI model
- [Express.js](https://expressjs.com/) - Web framework

## 📧 Support

For support, email support@yourcompany.com or open an issue in the repository.

---

**Built with ❤️ using Mastra AI and Express.js**