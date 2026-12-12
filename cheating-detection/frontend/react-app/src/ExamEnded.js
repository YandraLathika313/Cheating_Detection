import React from "react";

function ExamEnded() {
  return (
    <div style={{ textAlign: "center", marginTop: "100px", color: "red" }}>
      <h1>❌ Exam Terminated</h1>
      <p>Suspicious activity detected.</p>
      <p>Your exam has been auto-submitted.</p>
    </div>
  );
}

export default ExamEnded;
