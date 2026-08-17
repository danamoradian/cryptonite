import { useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import Navbar from "./components/Navbar";
import AboutPage from "./pages/AboutPage";
import AiRecommendationPage from "./pages/AiRecommendationPage";
import HomePage from "./pages/HomePage";
import LiveReportsPage from "./pages/LiveReportsPage";

export default function App() {
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <>
      <Navbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <Routes>
        <Route
          path="/"
          element={<HomePage searchTerm={searchTerm} />}
        />

        <Route
          path="/live-reports"
          element={<LiveReportsPage />}
        />

        <Route
          path="/ai-recommendation"
          element={<AiRecommendationPage />}
        />

        <Route path="/about" element={<AboutPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}