import requests
import json
import re

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
MODEL = "llama3.1:8b"  # 🔥 WAJIB SESUAI

def ai_analyze(ioc, ioc_type, vt, otx, abuse):

    prompt = f"""
You are a cybersecurity analyst.

Analyze the following IOC and return ONLY JSON.

IOC: {ioc}
Type: {ioc_type}

VirusTotal:
{json.dumps(vt)}

OTX:
{json.dumps(otx)}

AbuseIPDB:
{json.dumps(abuse)}

STRICT FORMAT:
{{
  "risk": "HIGH/MEDIUM/LOW",
  "threat_type": "...",
  "mitre_attack": [
    {{"id":"Txxxx","name":"..."}}
  ],
  "summary": "...",
  "recommendation": "..."
}}

NO explanation. ONLY JSON.
"""

    try:
        res = requests.post(OLLAMA_URL, json={
            "model": MODEL,
            "prompt": prompt,
            "stream": False
        })

        print("STATUS:", res.status_code)
        print("RAW TEXT:", res.text)

        data = res.json()

        raw = data.get("response", "").strip()

        print("RAW AI:", raw)

        # 🔥 ambil JSON doang
        match = re.search(r"\{.*\}", raw, re.DOTALL)

        if match:
            return json.loads(match.group())

        raise Exception("JSON not found in AI response")

    except Exception as e:
        print("AI ERROR:", e)

        return {
            "risk": "UNKNOWN",
            "threat_type": "-",
            "mitre_attack": [],
            "summary": "AI failed",
            "recommendation": "-"
        }