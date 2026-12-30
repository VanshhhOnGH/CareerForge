import React from "react";
import { Link } from "react-router";
import "../style/info.scss";

const PrivacyPolicy = () => {
  return (
    <div className="info-page">
      <div className="info-page__container">
        <Link to="/" className="info-page__back">
          &larr; Back to Home
        </Link>

        <header className="info-page__header">
          <h1>Privacy Policy</h1>
          <p>Last updated: December 2026</p>
        </header>

        <section className="info-page__section">
          <h2>1. Information We Collect</h2>
          <p>
            CareerForge collects only the information needed to generate your personalized interview preparation plans and tailored resumes:
          </p>
          <ul>
            <li><strong>Account Details:</strong> Your username, email address, and securely hashed password.</li>
            <li><strong>Career Inputs:</strong> Job descriptions, self-descriptions, and uploaded resume text extracted from your PDF files.</li>
            <li><strong>Generated Content:</strong> Your interview reports, match scores, skill gaps, preparation roadmaps, and titles.</li>
          </ul>
        </section>

        <section className="info-page__section">
          <h2>2. How We Use Your Information</h2>
          <ul>
            <li>To authenticate your account and keep your session secure using HTTP-only cookies.</li>
            <li>To analyze your profile against your target job description using Google Gemini AI.</li>
            <li>To generate downloadable, single-page ATS-friendly PDF resumes.</li>
            <li>To store your recent interview plans so you can revisit them anytime.</li>
          </ul>
        </section>

        <section className="info-page__section">
          <h2>3. Third-Party AI Processing</h2>
          <p>
            Your resume text, self-description, and job description are sent to the Google Gemini API solely to generate your interview plan and resume content. Please avoid uploading sensitive personal identifiers such as government ID numbers, bank details, or private passwords.
          </p>
        </section>

        <section className="info-page__section">
          <h2>4. Data Security &amp; Retention</h2>
          <p>
            Passwords are encrypted with bcrypt before storage, and API routes require valid JWT authentication. Your uploaded PDF files are processed in memory and are not permanently stored as raw files on the server.
          </p>
        </section>

        <section className="info-page__section">
          <h2>5. Contact</h2>
          <p>
            If you have questions about how your data is handled, visit our{" "}
            <Link to="/help-center">Help Center</Link>.
          </p>
        </section>
      </div>

      <footer className="info-page__footer">
        <Link to="/privacy-policy" className="active">Privacy Policy</Link>
        <Link to="/terms-of-service">Terms of Service</Link>
        <Link to="/help-center">Help Center</Link>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
