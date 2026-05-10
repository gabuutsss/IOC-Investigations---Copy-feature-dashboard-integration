import re


def parse_iocs(text: str):
    """
    Parse multiple IOC from input text.
    Supported:
    - IP Address
    - Domain
    - URL
    """

    iocs = []
    seen = set()  # 🔥 biar ga duplicate

    # split berdasarkan newline / spasi
    lines = re.split(r"[\n\r,]+", text)

    for line in lines:
        line = line.strip()

        if not line:
            continue

        # 🔥 bersihin [.] → .
        line = line.replace("[.]", ".").replace("(.)", ".")

        # =========================
        # URL
        # =========================
        if re.match(r"^https?://", line):
            ioc_type = "url"

        # =========================
        # IP Address
        # =========================
        elif re.match(r"^\d{1,3}(\.\d{1,3}){3}$", line):
            ioc_type = "ip"

        # =========================
        # Domain (default fallback)
        # =========================
        elif re.match(r"^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$", line):
            ioc_type = "domain"

        else:
            # skip kalau bukan IOC valid
            continue

        # 🔥 hindari duplicate
        key = f"{ioc_type}:{line}"
        if key in seen:
            continue

        seen.add(key)

        iocs.append({
            "ioc": line,
            "type": ioc_type
        })

    return iocs