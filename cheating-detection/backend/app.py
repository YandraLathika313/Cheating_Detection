from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import joblib


app = Flask(__name__)
CORS(app)


model = joblib.load("model.pkl")
scaler = joblib.load("scaler.pkl")

def rule_engine(data):
    reasons = []

    # HARD RULES – EXAM TERMINATION
    if data["Tab_Window_Switch_Count"] > 3:
        reasons.append("Too many tab switches")

    if data["App_Switch_Count"] > 2:
        reasons.append("Excessive app switching")

    if data["Paste_Event"] > 2:
        reasons.append("Multiple copy-paste detected")

    if data["Rapid_Typing_Flag"] == 1 and data["Typing_Speed_char_per_sec"] > 4.5:
        reasons.append("Unnatural fast typing")

    if data["Avg_Switch_Interval_sec"] < 10:
        reasons.append("Rapid window switching")

    if data["Cheating_Risk_Score"] > 0.85:
        reasons.append("Very high cheating risk")

    if reasons:
        return "TERMINATE", reasons

    # SOFT RULES – WARNING
    suspicion = 0

    if data["Longest_Pause_sec"] > 30:
        suspicion += 1
    if data["Idle_Time_sec"] > 20:
        suspicion += 1
    if data["Answer_Change_Count"] > 5:
        suspicion += 1

    # Difficulty-based timing
    if data["Difficulty_Level"] == 0 and data["Response_Time_sec"] < 5:
        suspicion += 1
    elif data["Difficulty_Level"] == 1 and data["Response_Time_sec"] < 8:
        suspicion += 1
    elif data["Difficulty_Level"] == 2 and data["Response_Time_sec"] < 12:
        suspicion += 1

    if data["Typing_Speed_char_per_sec"] < 1:
        suspicion += 1

    if data["Cheating_Risk_Score"] >= 0.6:
        suspicion += 1

    if suspicion >= 3:
        return "WARNING", ["Multiple suspicious behaviors"]

    return "ALLOW", []
@app.route("/")
def home():
    return "Cheating Detection Backend is Running"

@app.route("/check", methods=["POST"])
def check():
    data = request.json

    features = np.array([[
        data["Response_Time_sec"],
        data["Idle_Time_sec"],
        data["Longest_Pause_sec"],
        data["Typing_Speed_char_per_sec"],
        data["Rapid_Typing_Flag"],
        data["Tab_Window_Switch_Count"],
        data["Avg_Switch_Interval_sec"],
        data["App_Switch_Count"],
        data["Answer_Change_Count"],
        data["Paste_Event"],
        data["Difficulty_Level"],
        data["Cheating_Risk_Score"],
        data["Score"]
    ]])

    features_scaled = scaler.transform(features)

    ml_pred = model.predict(features_scaled)[0]
    ml_prob = model.predict_proba(features_scaled)[0][1]

    status, reasons = rule_engine(data)

    if status == "TERMINATE":
        return jsonify({
            "status": "terminated",
            "reasons": reasons
        })

    if status == "WARNING":
        return jsonify({
            "status": "warning",
            "ml_risk": float(ml_prob)
        })

    return jsonify({
        "status": "continue",
        "ml_risk": float(ml_prob)
    })

if __name__ == "__main__":
    app.run(debug=True)
