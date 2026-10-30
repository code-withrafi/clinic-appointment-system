import json
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline


# Project paths
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = PROJECT_DIR / "data" / "intents.json"
MODEL_DIR = PROJECT_DIR / "models"
MODEL_PATH = MODEL_DIR / "intent_classifier.joblib"


def load_dataset():
    """Load example messages and their intent labels."""
    with DATA_PATH.open("r", encoding="utf-8") as file:
        dataset = json.load(file)

    texts = []
    labels = []

    for intent in dataset["intents"]:
        for pattern in intent["patterns"]:
            texts.append(pattern)
            labels.append(intent["tag"])

    if not texts:
        raise ValueError("The training dataset contains no examples.")

    if len(set(labels)) < 2:
        raise ValueError("At least two distinct intents are required.")

    return texts, labels


def main():
    texts, labels = load_dataset()

    print("=" * 60)
    print("CAREPOINT HEALTH-BOT: INTENT CLASSIFIER TRAINING")
    print("=" * 60)
    print(f"Total examples: {len(texts)}")
    print(f"Number of intents: {len(set(labels))}")

    # Keep examples from every intent in both subsets.
    X_train, X_test, y_train, y_test = train_test_split(
        texts,
        labels,
        test_size=0.25,
        random_state=42,
        stratify=labels,
    )

    print(f"Training examples: {len(X_train)}")
    print(f"Testing examples: {len(X_test)}")

    # TF-IDF extracts individual words and two-word phrases.
    # Logistic Regression learns to classify their feature patterns.
    evaluation_model = Pipeline(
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

    print("\nTraining evaluation model...")
    evaluation_model.fit(X_train, y_train)

    # Evaluate only on examples excluded from model training.
    predictions = evaluation_model.predict(X_test)
    accuracy = accuracy_score(y_test, predictions)

    print("\n" + "=" * 60)
    print("EVALUATION RESULTS (75/25 SPLIT)")
    print("=" * 60)
    print(f"Test accuracy: {accuracy:.2%}")

    print("\nClassification report:")
    print(
        classification_report(
            y_test,
            predictions,
            labels=sorted(set(labels)),
            zero_division=0,
        )
    )

    class_names = sorted(set(labels))
    matrix = confusion_matrix(
        y_test,
        predictions,
        labels=class_names,
    )

    print("Confusion matrix (rows = actual, columns = predicted):")
    print("Classes:", class_names)
    print(matrix)

    # Keep the held-out evaluation above separate from final model training.
    # Train the deployment model on all available examples only after evaluation.
    final_model = Pipeline(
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

    print("\n" + "=" * 60)
    print("FINAL DEPLOYMENT MODEL")
    print("=" * 60)
    print("Training final deployment model on all examples...")
    final_model.fit(texts, labels)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(final_model, MODEL_PATH)

    print(f"Final model saved to: {MODEL_PATH}")
    print(f"Final training examples: {len(texts)}")
    print("Training and evaluation completed successfully.")


if __name__ == "__main__":
    main()