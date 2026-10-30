from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src.predict import predict_intent


app = FastAPI(
    title="CarePoint Health-Bot API",
    description=(
        "An NLP and machine-learning intent classifier for "
        "the CarePoint Clinic Appointment System."
    ),
    version="1.0.0",
)

# Local development frontend origins.
# Add your actual frontend origin here if it uses a different port.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class PredictRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=1000,
        description="The message submitted to Health-Bot.",
    )


class PredictResponse(BaseModel):
    intent: str
    confidence: float = Field(ge=0.0, le=1.0)
    handled: bool
    reason: str


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    model_loaded: bool


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "CarePoint Health-Bot API",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    # Importing predict_intent loads the model at startup.
    return HealthResponse(
        status="ok",
        service="CarePoint Health-Bot",
        model_loaded=True,
    )


@app.post(
    "/predict",
    response_model=PredictResponse,
    tags=["Prediction"],
)
def predict(request: PredictRequest):
    result = predict_intent(request.message)

    return PredictResponse(
        intent=result["intent"],
        confidence=result["confidence"],
        handled=result["handled"],
        reason=result["reason"],
    )
