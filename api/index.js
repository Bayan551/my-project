import express from "express";
import cors from "cors";
import admin from "firebase-admin";
import dotenv from "dotenv";
import jobsRouter from "./routes/jobs.js";
import ollamaRouter from "./routes/ollama.js";

dotenv.config();

// --- Express App ---
const app = express();

// --- Firebase Admin Initialization ---
const initializeFirebase = () => {
  try {
    if (admin.apps.length > 0) return;
    const serviceAccountKey = process.env.SERVICE_ACCOUNT_KEY_JSON;

    if (!serviceAccountKey) throw new Error("SERVICE_ACCOUNT_KEY_JSON is not set.");

    admin.initializeApp({
      credential: admin.credential.cert(JSON.parse(serviceAccountKey)),
    });
  } catch (error) {
    console.error("Firebase Admin Initialization Error:", error.message);
  }
};
initializeFirebase();

// ✅ Firestore Initialization
const db = admin.firestore();

const allowedOrigins = ["https://skillbridge-omega.vercel.app", "https://skillbridge-j6m8zmmz3-bayan-idowus-projects.vercel.app", "http://localhost:8080"];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "PUT"],
    credentials: true,
  })
);

app.use(express.json());

// --- API Router ---
const apiRouter = express.Router();
apiRouter.use("/jobs", jobsRouter);
apiRouter.use("/ollama", ollamaRouter);

// --- Main App Routes ---
app.use("/api", apiRouter);

// --- Middleware ---
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(403).json({ message: "Unauthorized: No token provided" });
  }

  const idToken = authHeader.split("Bearer ")[1];
  try {
    req.user = await admin.auth().verifyIdToken(idToken);
    next();
  } catch {
    return res.status(403).json({ message: "Unauthorized: Invalid token" });
  }
};

// --- Base Route ---
app.get("/", (req, res) => {
  res.send("✅ SkillBridge API is running. Access endpoints at /api/<route>.");
});

// --- Signup Endpoint ---
app.post("/signup", async (req, res) => {
  try {
    const { email, password, displayName } = req.body;
    const userRecord = await admin.auth().createUser({ email, password, displayName });
    res.status(201).json({ message: "User created successfully", user: userRecord });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Signup failed" });
  }
});

// --- Profile Endpoint ---
app.get("/profile", verifyToken, async (req, res) => {
  try {
    const userRecord = await admin.auth().getUser(req.user.uid);
    res.json({ user: userRecord });
  } catch (err) {
    console.error("Profile fetch error:", err);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
});

// --- Skills Endpoint ---
app.post("/skills", verifyToken, async (req, res) => {
  try {
    const { skills } = req.body;
    if (!skills || !Array.isArray(skills)) {
      return res.status(400).json({ message: "Skills must be an array" });
    }

    await db.collection("users").doc(req.user.uid).set({ skills }, { merge: true });
    res.json({ message: "Skills updated successfully" });
  } catch (err) {
    console.error("Skills update error:", err);
    res.status(500).json({ message: "Failed to update skills" });
  }
});

// --- Assign Admin Role ---
app.post("/assign-admin", verifyToken, async (req, res) => {
  try {
    // Only allow existing admins to assign roles
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Only admins can assign roles" });
    }

    const { uid } = req.body;
    if (!uid) {
      return res.status(400).json({ message: "Missing UID" });
    }

    await admin.auth().setCustomUserClaims(uid, { role: "admin" });
    res.json({ message: `Admin role assigned to user ${uid}` });
  } catch (err) {
    console.error("Assign admin error:", err);
    res.status(500).json({ message: "Failed to assign admin role" });
  }
});


// --- Centralized Error Handler ---
app.use((err, req, res, next) => {
  console.error(`[${req.method}] ${req.path} - Error:`, err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: statusCode === 500 ? "An internal server error occurred." : err.message,
    error: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

// ✅ Export the Express app for Vercel
export default app;

// --- Local Server Start ---
if (process.env.VERCEL_ENV === undefined) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}