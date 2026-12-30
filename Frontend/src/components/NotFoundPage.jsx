import React from "react";
import { Link } from "react-router";
import "./status.scss";

/**
 * Fallback 404 screen for unmatched client-side routes.
 */
const NotFoundPage = () => (
  <div className="error-boundary">
    <div className="error-boundary__card">
      <h1 className="error-boundary__title">404 — Page Not Found</h1>
      <p className="error-boundary__message">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="error-boundary__actions">
        <Link
          to="/"
          className="button primary-button"
          style={{ textDecoration: "none" }}
        >
          Go Home
        </Link>
      </div>
    </div>
  </div>
);

export default NotFoundPage;
