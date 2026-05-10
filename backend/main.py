from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.services.osint import get_osint
from backend.utils.parser import parse_iocs

app = FastAPI()

# =========================
# CORS
# =========================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# REQUEST MODEL (INI KUNCINYA 🔥)
# =========================
class IOCRequest(BaseModel):
    input_text: str

# =========================
# ROOT
# =========================
@app.get("/")
def root():
    return {"message": "IOC Analyzer API Running"}

# =========================
# ANALYZE
# =========================
@app.post("/analyze")
def analyze(req: IOCRequest):
    iocs = parse_iocs(req.input_text)

    results = []

    for item in iocs:
        ioc = item["ioc"]
        ioc_type = item["type"]

        data = get_osint(ioc, ioc_type)
        results.append(data)

    return results