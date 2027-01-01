import { analyze } from "../services/analyzerClient.js";

// POST: /api/analysis
// Rule-based feedback from the Python analyzer. The same service sorts imported PDF text.
export const analyzeResume = async (req, res) => {
  const analysis = await analyze(req.body);
  return res.status(200).json({ analysis });
};
