import crypto from "node:crypto";
import bcrypt from "bcrypt";

export const QUESTIONS = [
  { id: "first-school", text: "What was the name of your first school?" },
  { id: "first-pet", text: "What was the name of your first pet?" },
  { id: "childhood-friend", text: "What is the first name of your childhood best friend?" },
  { id: "first-teacher", text: "What was the surname of your favourite teacher?" },
  { id: "parents-met", text: "In which town did your parents meet?" },
  { id: "first-windows", text: "Which Windows version did you first use?" },
];

// Capitals and extra spaces don't matter.
const normalize = (answer) => answer.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");

export const hashAnswers = (items) =>
  Promise.all(
    items.map(async ({ questionId, answer }) => ({
      questionId,
      answerHash: await bcrypt.hash(normalize(answer), 10),
    })),
  );

// Compared when there is no real hash, so unknown accounts take about as long as real ones.
const dummyHash = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), 10);

export const answersMatch = async (stored, given) => {
  const results = await Promise.all(
    [0, 1].map((i) => {
      const item = given.find((g) => g.questionId === stored?.[i]?.questionId);
      return bcrypt.compare(normalize(item?.answer ?? ""), stored?.[i]?.answerHash ?? dummyHash);
    }),
  );
  return stored?.length === 2 && results.every(Boolean);
};

// Stable made-up questions for unknown emails, so they look like real accounts.
export const decoyQuestionIds = (email) => {
  const digest = crypto.createHmac("sha256", process.env.JWT_SECRET).update(email.toLowerCase()).digest();
  const first = digest[0] % QUESTIONS.length;
  const second = (first + 1 + (digest[1] % (QUESTIONS.length - 1))) % QUESTIONS.length;
  return [QUESTIONS[first].id, QUESTIONS[second].id];
};
