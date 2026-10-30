from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from src.train import load_dataset

import numpy as np

THRESHOLDS = [0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40]


def main():
    texts, labels = load_dataset()

    X_train, X_test, y_train, y_test = train_test_split(
        texts,
        labels,
        test_size=0.25,
        random_state=42,
        stratify=labels,
    )

    model = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    lowercase=True,
                    strip_accents="unicode",
                    ngram_range=(1, 2),
                    sublinear_tf=True,
                ),
            ),
            (
                "classifier",
                LogisticRegression(
                    max_iter=2000,
                    class_weight="balanced",
                    random_state=42,
                ),
            ),
        ]
    )

    model.fit(X_train, y_train)

    y_test = np.array(y_test)

    probabilities = model.predict_proba(X_test)
    class_names = model.classes_

    predicted_indices = probabilities.argmax(axis=1)
    predictions = class_names[predicted_indices]
    confidence = probabilities.max(axis=1)

    print("=" * 72)
    print("HEALTH-BOT CONFIDENCE THRESHOLD ANALYSIS")
    print("=" * 72)
    print(f"Test examples: {len(y_test)}")
    print(f"Top-1 accuracy before rejection: "
          f"{accuracy_score(y_test, predictions):.2%}")

    print(
        f"\n{'Threshold':<12}"
        f"{'Accepted':<12}"
        f"{'Coverage':<12}"
        f"{'Accepted accuracy':<20}"
    )
    print("-" * 56)

    for threshold in THRESHOLDS:
        accepted = confidence >= threshold
        accepted_count = int(accepted.sum())
        coverage = accepted.mean()

        if accepted_count:
            accepted_accuracy = accuracy_score(
                y_test[accepted],
                predictions[accepted],
            )
            accuracy_text = f"{accepted_accuracy:.2%}"
        else:
            accuracy_text = "N/A"

        print(
            f"{threshold:<12.2f}"
            f"{accepted_count:<12}"
            f"{coverage:<12.2%}"
            f"{accuracy_text:<20}"
        )

    print(
        "\nInterpretation: thresholds are compared on the same held-out "
        "examples. A high accepted accuracy with very low coverage may "
        "still make a poor chatbot."
    )


if __name__ == "__main__":
    main()
