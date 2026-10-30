from sklearn.metrics import accuracy_score, classification_report

from src.predict import predict_intent


# These phrases are intended to be different from the training examples.
# Review them against data/intents.json before treating results as independent.
KNOWN_INTENT_TESTS = [
    ("Could you arrange a consultation for me?", "book_appointment"),
    ("I need to make a medical visit reservation", "book_appointment"),
    ("Please delete my upcoming doctor visit", "cancel_appointment"),
    ("I won't be able to attend my scheduled consultation", "cancel_appointment"),
    ("Move my visit to a different date", "reschedule_appointment"),
    ("Could my appointment be shifted to next week?", "reschedule_appointment"),
    ("Which physicians can I choose from?", "find_doctor"),
    ("I'd like to explore the doctors' profiles", "find_doctor"),
    ("When does your medical center open?", "clinic_info"),
    ("How do I reach the clinic?", "clinic_info"),
    ("What care options are available here?", "services_info"),
    ("Tell me which medical specialties you provide", "services_info"),
    ("I cannot get into my patient account", "account_access"),
    ("My sign-in isn't working", "account_access"),
    ("Where do I edit my patient information?", "profile_help"),
    ("I need to change my phone number in my profile", "profile_help"),
    ("List the visits I have coming up", "view_appointments"),
    ("When am I scheduled to see the doctor?", "view_appointments"),
    ("Hey there, Health-Bot", "greeting"),
    ("Good afternoon to you", "greeting"),
    ("I appreciate the information", "thanks"),
    ("You've been very helpful, thank you", "thanks"),
    ("Can you explain what seasonal allergies are?", "medical_advice"),
    ("What are common reasons for a sore throat?", "medical_advice"),
    ("I have crushing chest pain right now", "emergency"),
    ("A person is unconscious and will not respond", "emergency"),
]

OUT_OF_SCOPE_TESTS = [
    "Tell me a joke about computers",
    "Write a poem about the ocean",
    "Who won a football match yesterday?",
    "Help me debug a Python program",
    "What is the capital of France?",
    "Tell me a bedtime story",
    "Can you recommend a new laptop?",
    "Explain how a car engine works",
]


def main():
    print("=" * 72)
    print("CAREPOINT HEALTH-BOT: UNSEEN-PHRASE EVALUATION")
    print("=" * 72)
    print("Check these phrases against the training data before interpreting")
    print("the results as an independent evaluation.\n")

    expected = []
    predicted = []
    rejected_known = 0

    print("KNOWN-INTENT TESTS")
    print("-" * 72)

    for message, expected_intent in KNOWN_INTENT_TESTS:
        result = predict_intent(message)
        actual_intent = result["intent"]

        expected.append(expected_intent)
        predicted.append(actual_intent)

        if not result["handled"]:
            rejected_known += 1

        status = "PASS" if actual_intent == expected_intent else "CHECK"

        print(f"[{status}] {message}")
        print(
            f"       Expected: {expected_intent} | "
            f"Predicted: {actual_intent} | "
            f"Confidence: {result['confidence']:.2%}"
        )

    print("\nKNOWN-INTENT SUMMARY")
    print("-" * 72)
    print(f"Total phrases: {len(KNOWN_INTENT_TESTS)}")
    print(
        "Accuracy including rejected messages: "
        f"{accuracy_score(expected, predicted):.2%}"
    )
    print(f"Rejected as unknown: {rejected_known}")

    print("\nClassification report:")
    print(
        classification_report(
            expected,
            predicted,
            labels=sorted({label for _, label in KNOWN_INTENT_TESTS}),
            zero_division=0,
        )
    )

    print("OUT-OF-SCOPE TESTS")
    print("-" * 72)

    rejected_count = 0

    for message in OUT_OF_SCOPE_TESTS:
        result = predict_intent(message)
        rejected = not result["handled"]

        if rejected:
            rejected_count += 1

        status = "REJECTED" if rejected else "ACCEPTED - REVIEW"

        print(
            f"[{status}] {message}\n"
            f"       Intent: {result['intent']} | "
            f"Confidence: {result['confidence']:.2%}"
        )

    print("\nOUT-OF-SCOPE SUMMARY")
    print("-" * 72)
    print(f"Total phrases: {len(OUT_OF_SCOPE_TESTS)}")
    print(f"Rejected: {rejected_count}")
    print(
        "Rejection rate: "
        f"{rejected_count / len(OUT_OF_SCOPE_TESTS):.2%}"
    )
    print("\nEvaluation finished. Review every CHECK and ACCEPTED - REVIEW.")


if __name__ == "__main__":
    main()
