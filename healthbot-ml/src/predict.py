from pathlib import Path
import re

import joblib


PROJECT_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = PROJECT_DIR / "models" / "intent_classifier.joblib"

CONFIDENCE_THRESHOLD = 0.15

# Basic phrase screening only; this is not a validated emergency detector.
EMERGENCY_PHRASES = (
    "chest pain",
    "severe bleeding",
    "struggling to breathe",
    "difficulty breathing",
    "cannot breathe",
    "can't breathe",
    "unconscious",
    "having a stroke",
    "medical emergency",
    "collapsed suddenly",
    "call 911",
    "call an ambulance",
    "heart attack",
    "not breathing",
    "throat is closing",
)

# Requests that explicitly ask to find or recommend a doctor.
DOCTOR_ACTIONS = re.compile(
    r"\b(find|search for|look for|looking for|"
    r"suggest|recommend|show|list|browse|"
    r"help me find|help me choose)\b"
)

DOCTOR_TERMS = re.compile(
    r"\b(doctor|doctors|physician|physicians|"
    r"specialist|specialists|pediatrician|pediatricians|"
    r"cardiologist|cardiologists|dermatologist|"
    r"neurologist|surgeon|surgeons|"
    r"general medicine|general practitioner|"
    r"general practitioners|dentist|dentists|"
    r"gynecologist|ophthalmologist|psychiatrist|"
    r"medical staff|clinic doctor|clinic doctors)\b"
)

# Common doctor-specialty requests, including requests without the word "doctor".
SPECIALTY_TERMS = re.compile(
    r"\b(pediatrics|paediatrics|pediatric|paediatric|"
    r"cardiology|cardiologist|dermatology|dermatologist|"
    r"neurology|neurologist|orthopedics|orthopaedics|"
    r"gynecology|gynaecology|gynecologist|gynaecologist|"
    r"general medicine|general practitioner|"
    r"dentistry|dentist|ophthalmology|ophthalmologist|"
    r"psychiatry|psychiatrist|surgeon|surgery)\b"
)

# Clinic service and checkup discovery requests.
SERVICE_TERMS = re.compile(
    r"\b(service|services|checkup|check-up|"
    r"health check|health checkup|child health|"
    r"vaccination|vaccine|x-ray|xray|"
    r"blood test|lab test|laboratory|"
    r"screening|physical examination)\b"
)

SERVICE_ACTIONS = re.compile(
    r"\b(find|search|show|list|browse|"
    r"suggest|recommend|available|offer|offers|"
    r"provide|provides|have|has|explore|"
    r"what|which|tell me about)\b"
)


def load_model():
    """Load the trained scikit-learn intent classifier."""
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Trained model not found at {MODEL_PATH}. "
            "Run: python -m src.train"
        )

    return joblib.load(MODEL_PATH)


model = load_model()


def predict_intent(message: str) -> dict:
    """Route clear clinic requests before using ML classification."""
    if not isinstance(message, str) or not message.strip():
        return {
            "intent": "unknown",
            "confidence": 0.0,
            "handled": False,
            "reason": "empty_message",
        }

    cleaned_message = message.strip()
    normalized = " ".join(cleaned_message.lower().split())

    # 1. Emergency screening has the highest priority.
    if any(phrase in normalized for phrase in EMERGENCY_PHRASES):
        return {
            "intent": "emergency",
            "confidence": 1.0,
            "handled": True,
            "reason": "emergency_safety_screen",
        }

    # 2. Service discovery should take priority over doctor matching.
    # Examples: "Find a Child Health Checkup",
    #           "Find a General Checkup service".
    has_service_term = bool(SERVICE_TERMS.search(normalized))
    has_service_action = bool(SERVICE_ACTIONS.search(normalized))

    if has_service_term and has_service_action:
        return {
            "intent": "services_info",
            "confidence": 1.0,
            "handled": True,
            "reason": "clinic_service_rule",
        }

    # 3. Explicit doctor and specialty search requests.
    has_doctor_action = bool(DOCTOR_ACTIONS.search(normalized))
    has_doctor_term = bool(DOCTOR_TERMS.search(normalized))
    has_specialty = bool(SPECIALTY_TERMS.search(normalized))

    if (
        has_doctor_action
        and (has_doctor_term or has_specialty)
    ):
        return {
            "intent": "find_doctor",
            "confidence": 1.0,
            "handled": True,
            "reason": "doctor_search_rule",
        }

    # 4. Fall back to the trained ML model for other messages.
    probabilities = model.predict_proba([cleaned_message])[0]
    classes = model.classes_

    best_index = probabilities.argmax()
    predicted_intent = str(classes[best_index])
    confidence = float(probabilities[best_index])

    if confidence < CONFIDENCE_THRESHOLD:
        return {
            "intent": "unknown",
            "confidence": round(confidence, 4),
            "handled": False,
            "reason": "low_confidence",
        }

    if predicted_intent == "out_of_scope":
        return {
            "intent": "out_of_scope",
            "confidence": round(confidence, 4),
            "handled": False,
            "reason": "out_of_scope_intent",
        }

    return {
        "intent": predicted_intent,
        "confidence": round(confidence, 4),
        "handled": True,
        "reason": "model_prediction",
    }


def main():
    print("=" * 55)
    print("CAREPOINT HEALTH-BOT: INTENT PREDICTION TEST")
    print("=" * 55)
    print("Type a message to test the classifier.")
    print("Type 'exit' to stop.\n")

    while True:
        try:
            message = input("Patient: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nExiting.")
            break

        if message.lower() == "exit":
            break

        result = predict_intent(message)

        print(f"Intent:     {result['intent']}")
        print(f"Confidence: {result['confidence']:.2%}")
        print(f"Handled:    {result['handled']}")
        print(f"Reason:     {result['reason']}\n")


if __name__ == "__main__":
    main()
