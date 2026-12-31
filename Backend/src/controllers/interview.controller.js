const mongoose = require("mongoose");
const pdfParse = require("pdf-parse");
const {
  generateInterviewReport,
  generateResumePdf,
} = require("../services/ai.service");
const interviewReportModel = require("../models/interviewReport.model");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { deriveReportTitle } = require("../utils/reportTitle");

/**
 * Validates that a route parameter is a valid MongoDB ObjectId before querying.
 */
function assertValidObjectId(id, label = "interview report ID") {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
}

/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
const generateInterViewReportController = asyncHandler(async (req, res) => {
  let resumeText = "";

  if (req.file) {
    try {
      const { CanvasFactory } = require("pdf-parse/worker");
      const parser = new pdfParse.PDFParse({
        data: Uint8Array.from(req.file.buffer),
        CanvasFactory,
      });
      const resumeContent = await parser.getText();
      resumeText = resumeContent.text || "";
    } catch (parseError) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[PDF PARSE ERROR]", parseError);
      }
      throw new ApiError(
        400,
        "Could not read the uploaded resume file. Please upload a valid, text-based PDF."
      );
    }
  }

  const { selfDescription = "", jobDescription = "" } = req.body;

  if (!jobDescription.trim()) {
    throw new ApiError(400, "Please enter a target job description.");
  }

  if (!req.file && !selfDescription.trim()) {
    throw new ApiError(400, "Please upload a resume or enter your self-description.");
  }

  const interViewReportByAi = await generateInterviewReport({
    resume: resumeText,
    selfDescription,
    jobDescription,
  });

  // Always guarantee a meaningful title even if the AI leaves it blank
  const title = deriveReportTitle({
    title: interViewReportByAi.title,
    jobDescription,
    selfDescription,
    resume: resumeText,
  });

  const interviewReport = await interviewReportModel.create({
    user: req.user.id,
    resume: resumeText,
    selfDescription,
    jobDescription,
    ...interViewReportByAi,
    title,
  });

  res.status(201).json({
    success: true,
    message: "Interview report generated successfully.",
    interviewReport,
  });
});

/**
 * @description Controller to get interview report by interviewId.
 */
const getInterviewReportByIdController = asyncHandler(async (req, res) => {
  const { interviewId } = req.params;
  assertValidObjectId(interviewId);

  const interviewReport = await interviewReportModel.findOne({
    _id: interviewId,
    user: req.user.id,
  });

  if (!interviewReport) {
    throw new ApiError(404, "Interview report not found.");
  }

  // Ensure older saved reports without a title also display a meaningful title
  const reportObj = interviewReport.toObject();
  reportObj.title = deriveReportTitle(reportObj);

  res.status(200).json({
    success: true,
    message: "Interview report fetched successfully.",
    interviewReport: reportObj,
  });
});

/**
 * @description Controller to get all interview reports of logged in user.
 */
const getAllInterviewReportsController = asyncHandler(async (req, res) => {
  // Fetch source text fields only on the server so older reports without `title`
  // can receive a derived title without leaking large text blobs to the list response.
  const rawReports = await interviewReportModel
    .find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .select(
      "-__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan",
    );

  const interviewReports = rawReports.map((doc) => {
    const report = doc.toObject();
    const title = deriveReportTitle(report);
    delete report.resume;
    delete report.selfDescription;
    delete report.jobDescription;
    return {
      ...report,
      title,
    };
  });

  res.status(200).json({
    success: true,
    message: "Interview reports fetched successfully.",
    interviewReports,
  });
});

/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
const generateResumePdfController = asyncHandler(async (req, res) => {
  const { interviewReportId } = req.params;
  assertValidObjectId(interviewReportId);

  // Scope lookup to the authenticated user so users can only export their own reports
  const interviewReport = await interviewReportModel.findOne({
    _id: interviewReportId,
    user: req.user.id,
  });

  if (!interviewReport) {
    throw new ApiError(404, "Interview report not found.");
  }

  const { resume, jobDescription, selfDescription } = interviewReport;

  const pdfBuffer = await generateResumePdf({
    resume,
    jobDescription,
    selfDescription,
  });

  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`,
  });

  res.send(pdfBuffer);
});

/**
 * @description Controller to delete an interview report belonging to the logged in user.
 */
const deleteInterviewReportController = asyncHandler(async (req, res) => {
  const { interviewId } = req.params;
  assertValidObjectId(interviewId);

  const deletedReport = await interviewReportModel.findOneAndDelete({
    _id: interviewId,
    user: req.user.id,
  });

  if (!deletedReport) {
    throw new ApiError(404, "Interview report not found.");
  }

  res.status(200).json({
    success: true,
    message: "Interview report deleted successfully.",
    deletedId: interviewId,
  });
});

module.exports = {
  generateInterViewReportController,
  getInterviewReportByIdController,
  getAllInterviewReportsController,
  generateResumePdfController,
  deleteInterviewReportController,
};
