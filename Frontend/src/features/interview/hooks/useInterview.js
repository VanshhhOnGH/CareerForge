import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf, deleteInterviewReport } from "../services/interview.api"
import { useContext, useEffect } from "react"
import { InterviewContext } from "../interview.context"
import { useParams } from "react-router"
import { parseApiError } from "../../../utils/apiError"


export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const { loading, setLoading, pdfLoading, setPdfLoading, report, setReport, reports, setReports, error, setError } = context

    const clearError = () => setError(null)

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        setError(null)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (err) {
            const message = await parseApiError(err, "Failed to generate interview report.")
            setError(message)
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReportById = async (id) => {
        setLoading(true)
        setError(null)
        try {
            const response = await getInterviewReportById(id)
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (err) {
            const message = await parseApiError(err, "Failed to load interview report.")
            setError(message)
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReports = async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await getAllInterviewReports()
            setReports(response.interviewReports)
            return response.interviewReports
        } catch (err) {
            const message = await parseApiError(err, "Failed to load your recent interview plans.")
            setError(message)
            return []
        } finally {
            setLoading(false)
        }
    }

    const getResumePdf = async (interviewReportId) => {
        setPdfLoading(true)
        setError(null)
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([ response ], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            // Free browser memory once the download is triggered
            window.URL.revokeObjectURL(url)
        } catch (err) {
            const message = await parseApiError(err, "Failed to generate resume PDF. Please try again.")
            setError(message)
        } finally {
            setPdfLoading(false)
        }
    }

    const deleteReport = async (id) => {
        setError(null)
        try {
            await deleteInterviewReport(id)
            setReports((prev) => prev.filter((item) => item._id !== id))
            return true
        } catch (err) {
            const message = await parseApiError(err, "Failed to delete interview report.")
            setError(message)
            return false
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [ interviewId ])

    return { loading, pdfLoading, report, reports, error, clearError, generateReport, getReportById, getReports, getResumePdf, deleteReport }

}