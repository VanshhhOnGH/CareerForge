import React from "react";
import { Link } from "react-router";
import "../style/info.scss";

const FAQS = [
  {
    q: "How do I generate an interview plan?",
    a: "On the Home page, paste the target job description and either upload your resume PDF (max 3MB) or enter a short self-description. Then click 'Generate My Interview Strategy' to create your tailored report.",
  },
  {
    q: "Why does downloading my resume PDF take a few seconds or fail?",
    a: "PDF generation uses AI to craft a tailored single-page resume and renders it via headless Chromium. If the AI free-tier rate limit is hit or your connection drops temporarily, you will see an error banner — simply wait a moment and try again.",
  },
  {
    q: "What file formats are supported for resume upload?",
    a: "Upload a text-based PDF file up to 3MB for the best results. Scanned image-only PDFs cannot be parsed for text, so use a self-description if you do not have a selectable-text PDF.",
  },
  {
    q: "Will my generated resume fit on one page?",
    a: "Yes. CareerForge instructs the AI to keep content concise and enforces single-page A4 print layout rules so your downloaded resume fits cleanly on 1 page.",
  },
  {
    q: "How are titles in 'My Recent Interview Plans' created?",
    a: "Titles are automatically generated from your target job description, self-description, or resume so you can quickly identify each interview plan.",
  },
];

const HelpCenter = () => {
  return (
    <div className="info-page">
      <div className="info-page__container">
        <Link to="/" className="info-page__back">
          &larr; Back to Home
        </Link>

        <header className="info-page__header">
          <h1>Help Center</h1>
          <p>Quick answers and troubleshooting tips for CareerForge.</p>
        </header>

        <section className="info-page__section">
          <h2>Frequently Asked Questions</h2>
          <div className="info-page__faq-list">
            {FAQS.map((item, idx) => (
              <details key={idx} className="info-page__faq-item" open={idx === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="info-page__section">
          <h2>Need More Help?</h2>
          <div className="info-page__contact-box">
            If you continue running into issues, make sure your internet connection is active and try refreshing the page. For persistent errors in development, check the backend console logs for detailed diagnostic messages.
          </div>
        </section>
      </div>

      <footer className="info-page__footer">
        <Link to="/privacy-policy">Privacy Policy</Link>
        <Link to="/terms-of-service">Terms of Service</Link>
        <Link to="/help-center" className="active">Help Center</Link>
      </footer>
    </div>
  );
};

export default HelpCenter;
