from src.predict import model

TEST_MESSAGES = [
    # Familiar examples from the training dataset
    "I want to book an appointment",
    "How can I find a doctor",
    "I want to cancel my appointment",
    "Good morning",
    "Show me my appointments",

    # New wording to test generalization
    "Can I switch my doctor's visit to Friday?",
    "Show me the medical staff",
    "I need to review my bookings",
    "Good evening",
    "Where can I find the clinic phone number?",
    "What medicine should I take for a fever?",

    # An unrelated question
    "Tell me a joke about computers",
]


def main():
    print("=" * 70)
    print("HEALTH-BOT CLASSIFIER DIAGNOSTICS")
    print("=" * 70)

    for message in TEST_MESSAGES:
        probabilities = model.predict_proba([message])[0]
        classes = model.classes_

        ranked = sorted(
            zip(classes, probabilities),
            key=lambda item: item[1],
            reverse=True,
        )[:3]

        print(f"\nMessage: {message}")
        for rank, (intent, score) in enumerate(ranked, start=1):
            print(f"  {rank}. {intent:<25} {score:.2%}")

        print(f"  Probability sum: {probabilities.sum():.4f}")


if __name__ == "__main__":
    main()
