import Resume from "../models/Resume.js";
import { resumeData } from "../schemas/resume.js";
import { parseResume } from "../services/analyzerClient.js";
import { AppError } from "../utils/AppError.js";
import { assertRoomForResume } from "../utils/resumeLimit.js";

const contentFields = resumeData.pick({
  professional_summary: true,
  skills: true,
  personal_info: true,
  experience: true,
  project: true,
  education: true,
});

// POST: /api/resumes/import
// The PDF's text is sorted into fields by our own analyzer; nothing goes to an outside service.
export const importResume = async (req, res) => {
  await assertRoomForResume(req.userId);
  const parsed = await parseResume(req.body.resumeText);
  // content fields only (never visibility or template), within the same limits as a normal save
  const content = contentFields.parse(parsed);
  delete content.personal_info?.image;

  const found = ["experience", "education", "project", "skills"].some((key) => content[key]?.length);
  if (!found && !content.professional_summary) {
    throw new AppError(422, "IMPORT_EMPTY", "No resume sections were found. The PDF needs headings such as Experience, Education or Skills.");
  }

  const resume = await Resume.create({ ...content, userId: req.userId, title: req.body.title });
  return res.status(201).json({ resumeId: resume._id });
};
