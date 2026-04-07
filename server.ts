import express from "express";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import { z } from "zod";

// --- Types & Schemas ---

const ActionSchema = z.object({
  action_type: z.enum(["identify_claims", "extract_limitations", "analyze_infringement"]),
  payload: z.any(),
});

type Action = z.infer<typeof ActionSchema>;

interface Task {
  id: string;
  name: string;
  description: string;
  document: string;
  groundTruth: any;
}

// --- Mock Data ---

const TASKS: Record<string, Task> = {
  "easy-claim-id": {
    id: "easy-claim-id",
    name: "Identify Independent Claims",
    description: "Identify the number of independent claims in the following text.",
    document: `
      1. A smart toaster comprising: a heating element; a network interface; and a processor configured to receive toast settings via the network interface.
      2. The smart toaster of claim 1, further comprising a crumb tray.
      3. A method for toasting bread, comprising: receiving a network command; and activating a heating element in response to the command.
    `,
    groundTruth: { independentCount: 2 }, // Claims 1 and 3
  },
  "medium-limitation-extraction": {
    id: "medium-limitation-extraction",
    name: "Extract Claim Limitations",
    description: "Extract the key technical limitations from Claim 1.",
    document: `
      1. A foldable electronic device comprising: 
         a first housing portion; 
         a second housing portion; 
         a flexible display spanning the first and second housing portions; 
         and a hinge mechanism coupling the housing portions, 
         wherein the hinge mechanism includes a friction-based damping system.
    `,
    groundTruth: {
      limitations: ["first housing portion", "second housing portion", "flexible display", "hinge mechanism", "friction-based damping system"]
    },
  },
  "hard-infringement-analysis": {
    id: "hard-infringement-analysis",
    name: "Infringement Analysis",
    description: "Determine if the 'VoterApp' infringes Claim 1.",
    document: `
      1. A decentralized voting system comprising:
         a distributed ledger;
         a plurality of nodes configured to validate transactions;
         and a cryptographic module for anonymizing voter IDs using zero-knowledge proofs.
      
      Product Description: 'VoterApp' uses a central SQL database to store votes. It uses standard SSL for security and does not use zero-knowledge proofs.
    `,
    groundTruth: { infringes: false, reason: "Missing distributed ledger and zero-knowledge proofs." },
  }
};

// --- State Management ---

let currentState = {
  taskId: "easy-claim-id",
  history: [] as string[],
  done: false,
  reward: 0,
  steps: 0,
};

// --- Server Setup ---

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // --- OpenEnv Endpoints ---

  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.post("/api/reset", (req, res) => {
    try {
      const taskId = req.body?.task_id || "easy-claim-id";
      if (!TASKS[taskId]) {
        return res.status(400).json({ error: "Invalid task ID" });
      }

      currentState = {
        taskId,
        history: [],
        done: false,
        reward: 0,
        steps: 0,
      };

      const task = TASKS[taskId];
      res.json({
        observation: {
          document_text: task.document,
          task_description: task.description,
          history: currentState.history,
        },
        reward: 0,
        done: false,
        info: { task_name: task.name }
      });
    } catch (err) {
      console.error("Error in /api/reset:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/step", (req, res) => {
    try {
      if (currentState.done) {
        return res.status(400).json({ error: "Episode already finished" });
      }

      const actionResult = ActionSchema.safeParse(req.body);
      if (!actionResult.success) {
        return res.status(400).json({ error: "Invalid action format" });
      }

      const action = actionResult.data;
      const task = TASKS[currentState.taskId];
      let stepReward = 0;
      let message = "";

      currentState.steps++;

      // --- Grader Logic ---
      if (currentState.taskId === "easy-claim-id") {
        if (action.action_type === "identify_claims") {
          const count = action.payload.count;
          if (count === task.groundTruth.independentCount) {
            stepReward = 1.0;
            currentState.done = true;
            message = "Correct! There are 2 independent claims.";
          } else {
            stepReward = 0.0;
            message = `Incorrect. You identified ${count} claims.`;
          }
        }
      } else if (currentState.taskId === "medium-limitation-extraction") {
        if (action.action_type === "extract_limitations") {
          const extracted = action.payload.limitations || [];
          const truth = task.groundTruth.limitations;
          const matches = extracted.filter((l: string) => 
            truth.some((t: string) => l.toLowerCase().includes(t.toLowerCase()))
          );
          stepReward = matches.length / truth.length;
          currentState.done = true;
          message = `Extracted ${matches.length}/${truth.length} limitations.`;
        }
      } else if (currentState.taskId === "hard-infringement-analysis") {
        if (action.action_type === "analyze_infringement") {
          const infringes = action.payload.infringes;
          if (infringes === task.groundTruth.infringes) {
            stepReward = 1.0;
            currentState.done = true;
            message = "Correct analysis.";
          } else {
            stepReward = 0.0;
            currentState.done = true;
            message = "Incorrect analysis.";
          }
        }
      }

      currentState.history.push(`Action: ${action.action_type} -> ${message}`);
      currentState.reward += stepReward;

      res.json({
        observation: {
          document_text: task.document,
          task_description: task.description,
          history: currentState.history,
        },
        reward: stepReward,
        done: currentState.done,
        info: { message, total_reward: currentState.reward }
      });
    } catch (err) {
      console.error("Error in /api/step:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/state", (req, res) => {
    res.json(currentState);
  });

  app.get("/api/openenv.yaml", (req, res) => {
    res.sendFile(path.join(process.cwd(), "openenv.yaml"));
  });

  // --- Vite / Static Serving ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`OpenEnv Server running on http://localhost:${PORT}`);
  });
}

startServer();
