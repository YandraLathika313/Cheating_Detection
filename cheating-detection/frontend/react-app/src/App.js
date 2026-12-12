import React, { useState, useEffect, useRef, useCallback } from "react";

function App() {
  /* ======================= STATE VARIABLES ======================= */
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [pasteCount, setPasteCount] = useState(0);
  const [idleWarnings, setIdleWarnings] = useState(0);
  const [pauseMonitoring, setPauseMonitoring] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [examPaused, setExamPaused] = useState(false);
  const [pauseTimeLeft, setPauseTimeLeft] = useState(0);

  const [mlResult, setMlResult] = useState(null);

  const violationLevel = useRef(0);
  const idleTimer = useRef(null);
  const lastCopiedText = useRef("");
  const pauseIntervalRef = useRef(null);

  /* ======================= ANIMATED BAR STATES ======================= */
  const [animatedBars, setAnimatedBars] = useState({
    tab: 0,
    paste: 0,
    idle: 0,
    ml: 0
  });

  const animateBar = (key, target) => {
    setAnimatedBars(prev => ({
      ...prev,
      [key]: prev[key] + (target - prev[key]) * 0.1
    }));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      animateBar("tab", Math.min(tabSwitchCount * 10, 100));
      animateBar("paste", Math.min(pasteCount * 20, 100));
      animateBar("idle", Math.min(idleWarnings * 40, 100));
      animateBar("ml", mlResult ? Math.min(mlResult.confidence, 100) : 0);
    }, 30);
    return () => clearInterval(interval);
  }, [tabSwitchCount, pasteCount, idleWarnings, mlResult]);

  /* ======================= TAB SWITCH ======================= */
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden")
        setTabSwitchCount(prev => prev + 1);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  /* ======================= TRACK COPY ======================= */
  useEffect(() => {
    const handleCopy = () =>
      (lastCopiedText.current = window.getSelection().toString());
    document.addEventListener("copy", handleCopy);
    return () => document.removeEventListener("copy", handleCopy);
  }, []);

  /* ======================= SMART PASTE ======================= */
  useEffect(() => {
    const handlePaste = e => {
      const pastedText = e.clipboardData.getData("text");
      if (pastedText !== lastCopiedText.current)
        setPasteCount(prev => prev + 1);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, []);

  /* ======================= PAUSE FUNCTION WITH TIMER ======================= */
  const pauseExam = useCallback((duration, message) => {
    alert(message);
    setExamPaused(true);
    setPauseMonitoring(true);

    const seconds = duration / 1000;
    setPauseTimeLeft(seconds);

    pauseIntervalRef.current = setInterval(() => {
      setPauseTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(pauseIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimeout(() => {
      setExamPaused(false);
      setPauseMonitoring(false);
      setPauseTimeLeft(0);
      clearInterval(pauseIntervalRef.current);
      alert("✅ Exam Resumed");
    }, duration);
  }, []);

  /* ======================= VIOLATION SYSTEM ======================= */
  const triggerViolation = useCallback(() => {
    violationLevel.current += 1;

    if (violationLevel.current === 1)
      pauseExam(20000, "⚠ Exam Paused for 20 seconds");
    else if (violationLevel.current === 2)
      pauseExam(30000, "⚠ Exam Paused for 30 seconds");
    else {
      alert("❌ EXAM TERMINATED");
      window.location.href = "/ended";
    }
  }, [pauseExam]);

  /* ======================= IDLE ======================= */
  const handleIdle = useCallback(() => {
    setIdleWarnings(prev => {
      const next = prev + 1;
      if (next === 1) alert("⚠ Idle for 10 seconds");
      else if (next === 2) alert("⚠⚠ FINAL WARNING");
      else triggerViolation();
      return next;
    });
  }, [triggerViolation]);

  const resetIdleTimer = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(handleIdle, 10000);
  }, [handleIdle]);

  useEffect(() => {
    resetIdleTimer();
    window.addEventListener("mousemove", resetIdleTimer);
    window.addEventListener("keydown", resetIdleTimer);
    window.addEventListener("click", resetIdleTimer);
    return () => {
      clearTimeout(idleTimer.current);
      window.removeEventListener("mousemove", resetIdleTimer);
      window.removeEventListener("keydown", resetIdleTimer);
      window.removeEventListener("click", resetIdleTimer);
    };
  }, [resetIdleTimer]);

  /* ======================= MOCK ML CHECK ======================= */
  const checkCheating = useCallback(() => {
    if (pauseMonitoring) return;

    let cheatingScore = 0;
    if (tabSwitchCount > 2) cheatingScore += 1;
    if (pasteCount > 0) cheatingScore += 1;
    if (idleWarnings > 1) cheatingScore += 1;

    const prediction = cheatingScore >= 2 ? 1 : 0;
    const confidence = Math.min(
      100,
      cheatingScore * 25 + Math.random() * 25
    ).toFixed(2);

    setMlResult({ prediction, confidence, model: "RandomForest" });

    if (prediction === 1 && violationLevel.current >= 3)
      triggerViolation();
  }, [tabSwitchCount, pasteCount, idleWarnings, pauseMonitoring, triggerViolation]);

  useEffect(() => {
    const interval = setInterval(checkCheating, 5000);
    return () => clearInterval(interval);
  }, [checkCheating]);

  /* ======================= STYLING ======================= */
  const bg = darkMode
    ? "linear-gradient(135deg, #0f2027, #203a43, #2c5364)"
    : "linear-gradient(135deg, #18b350, #96d7da)";

  const glassCard = {
    backdropFilter: "blur(18px)",
    background: darkMode ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.12)",
    borderRadius: "22px",
    padding: "22px",
    color: darkMode ? "#fff" : "#333",
    boxShadow: darkMode
      ? "0 12px 35px rgba(0,0,0,0.45)"
      : "0 12px 35px rgba(0,0,0,0.25)",
    minWidth: "220px",
    transition: "all 0.3s ease",
    cursor: "default"
  };

  const progressBar = percent => ({
    width: `${Math.min(percent, 100)}%`,
    height: "10px",
    borderRadius: "10px",
    background: "linear-gradient(90deg, #ff4e50, #f9d423)",
    boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
    transition: "width 0.1s linear"
  });

  return (
    <div style={{ minHeight: "100vh", padding: "40px", background: bg, color: darkMode ? "#fff" : "#333", fontFamily: "'Poppins', sans-serif" }}>
      {/* ================= LIGHT/DARK TOGGLE ================= */}
      <button
        onClick={() => setDarkMode(prev => !prev)}
        style={{
          position: "fixed",
          top: "20px",
          left: "20px",
          padding: "10px 16px",
          borderRadius: "12px",
          border: "none",
          cursor: "pointer",
          fontWeight: "600",
          background: darkMode ? "#fff" : "#333",
          color: darkMode ? "#333" : "#fff",
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          transition: "all 0.3s ease"
        }}
      >
        {darkMode ? "🌙 Dark Mode" : "☀ Light Mode"}
      </button>

      <h1 style={{ fontSize: "2.7rem", marginBottom: "25px", textShadow: "2px 2px 8px rgba(0,0,0,0.5)" }}>
        🧠 AI-Based Online Exam Monitoring
      </h1>

      {/* TIMER BOX */}
      {examPaused && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            background: "rgba(255,255,255,0.15)",
            backdropFilter: "blur(12px)",
            padding: "14px 20px",
            borderRadius: "16px",
            boxShadow: "0 8px 25px rgba(0,0,0,0.4)",
            color: "#fff",
            fontWeight: "600",
            fontSize: "1rem"
          }}
        >
          ⏳ Resume in: <span style={{ fontSize: "1.2rem" }}>{pauseTimeLeft}s</span>
        </div>
      )}

      <textarea
        disabled={examPaused}
        rows={6}
        placeholder="Type your answer here..."
        style={{
          width: "100%",
          marginTop: "32px",
          padding: "20px",
          borderRadius: "18px",
          border: "none",
          fontSize: "1rem",
          outline: "none",
          background: darkMode ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.25)",
          color: darkMode ? "#fff" : "#333",
          boxShadow: "inset 0 6px 18px rgba(0,0,0,0.25)",
          transition: "all 0.3s"
        }}
      />

      {/* Cards */}
      <div style={{ display: "flex", gap: "22px", flexWrap: "wrap", marginTop: "45px" }}>
        {[
          { label: "🔄 Tab Switch", value: tabSwitchCount, bar: animatedBars.tab },
          { label: "📋 Paste Events", value: pasteCount, bar: animatedBars.paste },
          { label: "⚠ Idle Warnings", value: idleWarnings, bar: animatedBars.idle },
          {
            label: "🤖 ML Prediction",
            value: mlResult ? (mlResult.prediction === 1 ? "Cheating Detected" : "Normal") : "Waiting...",
            bar: animatedBars.ml,
            extra: mlResult ? `Confidence: ${mlResult.confidence}%\nModel: ${mlResult.model}` : ""
          }
        ].map((card, idx) => (
          <div key={idx} style={{ ...glassCard }}>
            <h3 style={{ marginBottom: "10px" }}>{card.label}</h3>
            <p style={{ fontSize: "1.7rem", fontWeight: "700" }}>{card.value}</p>
            <div style={{ marginTop: "10px", width: "100%", background: "rgba(255,255,255,0.15)", borderRadius: "10px", overflow: "hidden" }}>
              <div style={progressBar(card.bar)}></div>
            </div>
            {card.extra && <p style={{ fontSize: "0.9rem", marginTop: "8px", whiteSpace: "pre-line" }}>{card.extra}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
export default App;