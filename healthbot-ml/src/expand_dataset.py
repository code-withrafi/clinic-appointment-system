import json
from pathlib import Path


DATA_PATH = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "intents.json"
)

ADDITIONAL_PATTERNS = {
    "greeting": [
        "Hello, I am a patient at CarePoint",
        "Hi, I have a question",
        "Good evening",
        "Hey Health-Bot",
        "Can you assist me today",
        "Hello there, I need help",
        "Hi, how can you help me",
        "I would like some help please",
    ],
    "thanks": [
        "Thanks for the information",
        "That answers my question",
        "I appreciate the help",
        "You have been very helpful",
        "Thanks for answering my question",
        "That is all I needed, thanks",
        "Perfect, thank you for your time",
        "I understand now, thank you",
    ],
    "book_appointment": [
        "How do I arrange a doctor's visit",
        "I need to book a consultation online",
        "Can you help me get an appointment",
        "I want to visit one of your doctors",
        "How can I reserve a consultation",
        "I would like to schedule a checkup",
        "Where do I start booking a visit",
        "I need to arrange a medical consultation",
    ],
    "find_doctor": [
        "Which doctors can I choose from",
        "I am looking for a clinic doctor",
        "Where is the list of medical professionals",
        "Can I search for a physician",
        "I want to know which doctors are available",
        "How do I browse your specialists",
        "Please show the list of clinic physicians",
        "Where can I explore doctor profiles",
    ],
    "cancel_appointment": [
        "I need to call off my doctor visit",
        "How can I remove my current booking",
        "Please help me cancel a scheduled visit",
        "I want to give up my appointment slot",
        "Can I cancel the visit I booked",
        "I need to cancel a medical consultation",
        "What is the process for cancelling a visit",
        "I will not be able to attend my booking",
    ],
    "reschedule_appointment": [
        "Can I move my doctor visit to Friday",
        "I want to change my booking date",
        "How can I switch to another time slot",
        "I need to rearrange my clinic visit",
        "Can I postpone my doctor's appointment",
        "I would like to change the time I booked",
        "How do I select a different appointment date",
        "Can my scheduled visit be moved",
    ],
    "view_appointments": [
        "Where can I check my booked visits",
        "Show me the appointments I have scheduled",
        "I need to know when my visit is",
        "Can I review my appointment records",
        "How can I check my next doctor visit",
        "Where are my existing bookings displayed",
        "I want to see all my clinic visits",
        "Can I check whether my appointment is confirmed",
    ],
    "account_access": [
        "I need help getting into CarePoint",
        "Where can I access my patient account",
        "How do I enter my account",
        "I cannot access the patient portal",
        "I need to open a new patient account",
        "How can I get to the sign in screen",
        "I want to create a CarePoint login",
        "My account login is not working",
    ],
    "profile_help": [
        "Where do I find my patient details",
        "How can I see the information on my account",
        "I want to review my registered details",
        "How do I open my profile page",
        "Can I check the information in my profile",
        "Where can I manage my personal details",
        "I need to view my patient information",
        "How do I find my account profile",
    ],
    "services_info": [
        "Can I see what care services are offered",
        "Where is the clinic service list",
        "I want to browse the medical services",
        "What kinds of services can I find here",
        "Show me the healthcare services page",
        "How can I learn about your medical departments",
        "Where can I read about CarePoint services",
        "I would like to explore your clinic offerings",
    ],
    "clinic_info": [
        "What time does CarePoint start operating",
        "How can I find your clinic address online",
        "Where can I get the clinic phone number",
        "What time do you finish for the day",
        "I need directions to the clinic",
        "Where are your contact details listed",
        "How can I find out when the clinic is open",
        "Can you tell me how to contact clinic staff",
    ],
    "medical_advice": [
        "Can you tell me what is wrong with me",
        "Should I take medicine for my symptoms",
        "What does this symptom mean",
        "Can you recommend a drug for my pain",
        "I want advice about a health problem",
        "Can you tell me which treatment is appropriate",
        "What should I take when I feel unwell",
        "Can you help me understand my symptoms",
    ],
    "emergency": [
        "I have sudden severe difficulty breathing",
        "A person near me is unconscious",
        "Someone is bleeding heavily",
        "I may be experiencing a stroke",
        "I am experiencing a life threatening emergency",
        "Someone has collapsed and will not wake up",
        "I need urgent help for severe chest pain",
        "A person cannot breathe",
    ],
}


def normalize(text: str) -> str:
    return " ".join(text.casefold().split())


def main():
    with DATA_PATH.open("r", encoding="utf-8") as file:
        dataset = json.load(file)

    intents_by_tag = {
        intent["tag"]: intent
        for intent in dataset["intents"]
    }

    missing_tags = set(ADDITIONAL_PATTERNS) - set(intents_by_tag)
    if missing_tags:
        raise ValueError(f"Dataset is missing intents: {missing_tags}")

    added = 0

    for tag, new_patterns in ADDITIONAL_PATTERNS.items():
        intent = intents_by_tag[tag]
        existing = {
            normalize(pattern)
            for pattern in intent["patterns"]
        }

        for pattern in new_patterns:
            key = normalize(pattern)

            if key not in existing:
                intent["patterns"].append(pattern)
                existing.add(key)
                added += 1

    with DATA_PATH.open("w", encoding="utf-8") as file:
        json.dump(
            dataset,
            file,
            indent=2,
            ensure_ascii=False,
        )
        file.write("\n")

    total = sum(
        len(intent["patterns"])
        for intent in dataset["intents"]
    )

    print(f"New examples added: {added}")
    print(f"Total examples: {total}")
    print(f"Total intents: {len(dataset['intents'])}")
    print("Dataset expansion completed.")


if __name__ == "__main__":
    main()
