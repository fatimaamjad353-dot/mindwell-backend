# src/ai-service/main.py - Python FastAPI Service
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import torch
import pickle
import re
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from textblob import TextBlob
import os

app = FastAPI(title="MindWell AI Diagnosis Service")

# ─────────────────────────────────────────
# Load Sidra's trained model
# ─────────────────────────────────────────
MODEL_PATH = "./psych_diag_model"
ENCODER_PATH = "diag_encoder.pkl"

print("Loading diagnosis model...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_PATH)
model.eval()

with open(ENCODER_PATH, "rb") as f:
    label_encoder = pickle.load(f)

print(f"Model loaded. Ready for {len(label_encoder.classes_)} diagnoses.")

MAX_LENGTH = 128

# ─────────────────────────────────────────
# Normalize function (copied from Sidra's script)
# ─────────────────────────────────────────
FIGURATIVE_MAP = {
    r"above the sky": "extremely happy and full of energy",
    r"rock bottom": "feeling hopeless and at my lowest point",
    r"falling apart": "feeling overwhelmed and unable to cope",
    r"losing my mind": "feeling extremely anxious and confused",
    r"dead inside": "feeling emotionally numb and empty",
    r"bilkul theek nahi": "not feeling well at all",
    r"dil ghabra raha": "feeling anxious and restless",
    r"neend nahi aati": "unable to sleep suffering from insomnia",
}

def normalize_sentence(text: str) -> str:
    original = text.strip()
    corrected = str(TextBlob(original).correct())
    normalized = corrected.lower()
    for pattern, replacement in FIGURATIVE_MAP.items():
        normalized = re.sub(pattern, replacement, normalized, flags=re.IGNORECASE)
    return normalized.strip().capitalize()

# ─────────────────────────────────────────
# Request/Response Models
# ─────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    text: str
    user_id: str = None  # optional, for tracking

class AnalyzeResponse(BaseModel):
    success: bool
    diagnosis: str
    confidence: float
    top3: list
    normalized_text: str

# ─────────────────────────────────────────
# API Endpoints
# ─────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "healthy", "model_loaded": True}

@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest):
    try:
        # Normalize input
        normalized = normalize_sentence(request.text)
        
        # Tokenize
        inputs = tokenizer(
            normalized,
            return_tensors="pt",
            truncation=True,
            max_length=MAX_LENGTH
        )
        
        # Predict
        with torch.no_grad():
            outputs = model(**inputs)
            probs = torch.softmax(outputs.logits, dim=-1)[0]
            top_idx = probs.argsort(descending=True)[:3].tolist()
            top_names = [label_encoder.inverse_transform([i])[0] for i in top_idx]
            top_confs = [probs[i].item() * 100 for i in top_idx]
        
        return AnalyzeResponse(
            success=True,
            diagnosis=top_names[0],
            confidence=top_confs[0],
            top3=[{"name": n, "confidence": c} for n, c in zip(top_names, top_confs)],
            normalized_text=normalized
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5001)