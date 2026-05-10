import requests
import os

from backend.config import VT_API_KEY, ABUSE_API_KEY, OTX_API_KEY
from backend.services.ai import ai_analyze


# =========================
# VIRUSTOTAL
# =========================
def vt_lookup(ioc, ioc_type):
    headers = {"x-apikey": VT_API_KEY}

    if ioc_type == "ip":
        url = f"https://www.virustotal.com/api/v3/ip_addresses/{ioc}"
    elif ioc_type == "domain":
        url = f"https://www.virustotal.com/api/v3/domains/{ioc}"
    elif ioc_type == "url":
        import base64
        url_id = base64.urlsafe_b64encode(ioc.encode()).decode().strip("=")
        url = f"https://www.virustotal.com/api/v3/urls/{url_id}"
    else:
        return {}

    try:
        res = requests.get(url, headers=headers)
        data = res.json()

        stats = data["data"]["attributes"]["last_analysis_stats"]

        # 🔥 malware family extraction (kalau ada)
        malware_family = []
        if "popular_threat_classification" in data["data"]["attributes"]:
            fam = data["data"]["attributes"]["popular_threat_classification"]
            malware_family = [
                x["value"] for x in fam.get("popular_threat_name", [])
            ]

        return {
            "malicious": stats.get("malicious", 0),
            "suspicious": stats.get("suspicious", 0),
            "harmless": stats.get("harmless", 0),
            "undetected": stats.get("undetected", 0),
            "malware_family": malware_family
        }

    except Exception as e:
        print("VT ERROR:", e)
        return {}


# =========================
# OTX ALIENVAULT
# =========================
def otx_lookup(ioc, ioc_type):
    headers = {"X-OTX-API-KEY": OTX_API_KEY}

    # ---- Base prefix per type ----
    if ioc_type == "ip":
        base = f"https://otx.alienvault.com/api/v1/indicators/IPv4/{ioc}"
    elif ioc_type == "domain":
        base = f"https://otx.alienvault.com/api/v1/indicators/domain/{ioc}"
    elif ioc_type == "url":
        base = f"https://otx.alienvault.com/api/v1/indicators/url/{ioc}"
    else:
        return {}

    def safe_get(endpoint):
        try:
            r = requests.get(f"{base}/{endpoint}", headers=headers, timeout=10)
            return r.json()
        except Exception as e:
            print(f"OTX {endpoint} ERROR:", e)
            return {}

    # ---- 1. General (pulses, tags, malware families) ----
    general     = safe_get("general")
    pulse_count = general.get("pulse_info", {}).get("count", 0)
    pulses      = general.get("pulse_info", {}).get("pulses", [])

    tags    = []
    malware = []
    for p in pulses:
        tags.extend(p.get("tags", []))
        for m in p.get("malware_families", []):
            name = m.get("display_name") or m.get("id")
            if name:
                malware.append(name)

    # ---- 2. Passive DNS ----
    passive_dns = []
    if ioc_type in ("ip", "domain"):
        dns_data = safe_get("passive_dns")
        for rec in dns_data.get("passive_dns", [])[:15]:
            passive_dns.append({
                "hostname":    rec.get("hostname", ""),
                "address":     rec.get("address", ""),
                "record_type": rec.get("record_type", ""),
                "first":       rec.get("first", ""),
                "last":        rec.get("last", "")
            })

    # ---- 3. URL List ----
    url_list = []
    url_data = safe_get("url_list")
    for u in url_data.get("url_list", [])[:10]:
        url_list.append({
            "url":    u.get("url", ""),
            "result": u.get("result", {}).get("urlworker", {}).get("http_code", ""),
            "date":   u.get("date", ""),
            "domain": u.get("domain", "")
        })

    # ---- 4. Related Files (Malware) ----
    related_files = []
    if ioc_type in ("ip", "domain"):
        mal_data = safe_get("malware")
        for f in mal_data.get("data", [])[:10]:
            related_files.append({
                "hash": f.get("hash", ""),
                "type": f.get("type", ""),
                "date": f.get("date", ""),
                "detections": f.get("detections", {})
            })

    return {
        "pulse_count":      pulse_count,
        "tags":             list(set(tags)),
        "malware_families": list(set(filter(None, malware))),
        "passive_dns":      passive_dns,
        "url_list":         url_list,
        "related_files":    related_files,
    }


# =========================
# ABUSEIPDB
# =========================
def abuse_lookup(ioc):
    url = "https://api.abuseipdb.com/api/v2/check"

    headers = {
        "Key": ABUSE_API_KEY,
        "Accept": "application/json"
    }

    params = {
        "ipAddress": ioc,
        "maxAgeInDays": 90
    }

    try:
        res = requests.get(url, headers=headers, params=params)
        data = res.json()["data"]

        return {
            "abuse_score": data.get("abuseConfidenceScore", 0),
            "country": data.get("countryCode"),
            "isp": data.get("isp"),
            "usage_type": data.get("usageType"),
            "total_reports": data.get("totalReports")
        }

    except Exception as e:
        print("ABUSE ERROR:", e)
        return {}


# =========================
# SCORING ENGINE
# =========================
def calculate_score(vt, abuse):
    vt_score = vt.get("malicious", 0) + vt.get("suspicious", 0)
    abuse_score = abuse.get("abuse_score", 0)

    score = vt_score * 5 + abuse_score
    return score


def get_verdict(score):
    if score >= 50:
        return "MALICIOUS"
    elif score >= 20:
        return "SUSPICIOUS"
    elif score > 0:
        return "LOW"
    else:
        return "CLEAN"


# =========================
# MAIN OSINT FUNCTION
# =========================
def get_osint(ioc, ioc_type):

    vt_data = vt_lookup(ioc, ioc_type)
    otx_data = otx_lookup(ioc, ioc_type)

    abuse_data = {}
    if ioc_type == "ip":
        abuse_data = abuse_lookup(ioc)

    # =========================
    # SCORING
    # =========================
    score = calculate_score(vt_data, abuse_data)
    verdict = get_verdict(score)

    # =========================
    # AI ANALYSIS
    # =========================
    ai = ai_analyze(
        ioc,
        ioc_type,
        vt_data,
        otx_data,
        abuse_data
    )

    return {
        "ioc": ioc,
        "type": ioc_type,
        "score": score,
        "verdict": verdict,
        "virustotal": vt_data,
        "otx": otx_data,
        "abuseipdb": abuse_data,
        "ai_analysis": ai
    }