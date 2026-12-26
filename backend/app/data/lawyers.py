"""Sample lawyer directory (demo data — not real people; replace with a verified Bar Council source)."""

from __future__ import annotations

SPECIALIZATIONS = ["Criminal", "Family", "Property", "Corporate", "Cybercrime", "Labor", "Consumer"]
CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Peshawar", "Quetta", "Faisalabad"]

LAWYERS: list[dict] = [
    {
        "id": "sadia-tariq",
        "name": "Adv. Sadia Tariq",
        "specializations": ["Family", "Property"],
        "city": "Lahore",
        "experience_years": 12,
        "rating": 4.9,
        "reviews": 87,
        "languages": ["Urdu", "English", "Punjabi"],
        "bio": "Family law matters including khula, custody, maintenance, inheritance and property disputes. "
        "Known for a compassionate, client-focused approach.",
        "fee": "Rs. 5,000 / consultation",
        "available": True,
    },
    {
        "id": "kamran-akhtar",
        "name": "Adv. Kamran Akhtar",
        "specializations": ["Criminal", "Cybercrime"],
        "city": "Islamabad",
        "experience_years": 18,
        "rating": 4.8,
        "reviews": 142,
        "languages": ["Urdu", "English"],
        "bio": "Senior criminal lawyer appearing before the High Court and Supreme Court. Handles bail, FIR "
        "quashment and cybercrime cases under PECA 2016.",
        "fee": "Rs. 8,000 / consultation",
        "available": True,
    },
    {
        "id": "fatima-noor",
        "name": "Adv. Fatima Noor",
        "specializations": ["Labor", "Consumer"],
        "city": "Karachi",
        "experience_years": 9,
        "rating": 4.7,
        "reviews": 63,
        "languages": ["Urdu", "English", "Sindhi"],
        "bio": "Labour disputes, wrongful termination, unpaid wages and consumer court claims across Sindh.",
        "fee": "Rs. 4,000 / consultation",
        "available": False,
    },
    {
        "id": "usman-ghani",
        "name": "Adv. Usman Ghani",
        "specializations": ["Property", "Corporate"],
        "city": "Lahore",
        "experience_years": 22,
        "rating": 4.9,
        "reviews": 211,
        "languages": ["Urdu", "English"],
        "bio": "Real-estate transactions, title verification, illegal dispossession, company law and commercial "
        "disputes.",
        "fee": "Rs. 12,000 / consultation",
        "available": True,
    },
    {
        "id": "hira-malik",
        "name": "Adv. Hira Malik",
        "specializations": ["Family", "Criminal"],
        "city": "Rawalpindi",
        "experience_years": 7,
        "rating": 4.6,
        "reviews": 44,
        "languages": ["Urdu", "English", "Pashto"],
        "bio": "Family court matters and protection cases; provides affordable legal guidance for women and youth.",
        "fee": "Rs. 3,000 / consultation",
        "available": True,
    },
    {
        "id": "tariq-mehmood",
        "name": "Adv. Tariq Mehmood",
        "specializations": ["Criminal", "Consumer"],
        "city": "Faisalabad",
        "experience_years": 14,
        "rating": 4.7,
        "reviews": 98,
        "languages": ["Urdu", "Punjabi"],
        "bio": "Criminal defence in Punjab courts, FIR and bail matters, and consumer protection claims.",
        "fee": "Rs. 4,500 / consultation",
        "available": True,
    },
    {
        "id": "anisa-baig",
        "name": "Adv. Anisa Baig",
        "specializations": ["Cybercrime", "Corporate"],
        "city": "Karachi",
        "experience_years": 8,
        "rating": 4.8,
        "reviews": 56,
        "languages": ["Urdu", "English"],
        "bio": "Digital law and PECA 2016 cases; advises startups on compliance, contracts and corporate structuring.",
        "fee": "Rs. 7,000 / consultation",
        "available": False,
    },
    {
        "id": "zulfiqar-ali",
        "name": "Adv. Zulfiqar Ali",
        "specializations": ["Property", "Labor"],
        "city": "Peshawar",
        "experience_years": 16,
        "rating": 4.6,
        "reviews": 77,
        "languages": ["Urdu", "Pashto", "English"],
        "bio": "Property and labour matters in Khyber Pakhtunkhwa, with deep knowledge of provincial regulations.",
        "fee": "Rs. 3,500 / consultation",
        "available": True,
    },
    {
        "id": "naveed-baloch",
        "name": "Adv. Naveed Baloch",
        "specializations": ["Criminal", "Property"],
        "city": "Quetta",
        "experience_years": 11,
        "rating": 4.5,
        "reviews": 39,
        "languages": ["Urdu", "Balochi", "English"],
        "bio": "Criminal trials and land disputes before courts in Balochistan.",
        "fee": "Rs. 3,500 / consultation",
        "available": True,
    },
]


def initials(name: str) -> str:
    parts = [p for p in name.replace("Adv.", "").split() if p]
    return "".join(p[0] for p in parts[:2]).upper()


def search_lawyers(q: str | None = None, city: str | None = None, specialization: str | None = None) -> list[dict]:
    ql = (q or "").strip().lower()
    out = []
    for lw in LAWYERS:
        if city and lw["city"].lower() != city.lower():
            continue
        if specialization and specialization not in lw["specializations"]:
            continue
        haystack = " ".join([lw["name"], lw["bio"], lw["city"], *lw["specializations"]]).lower()
        if ql and not all(tok in haystack for tok in ql.split()):
            continue
        out.append({**lw, "initials": initials(lw["name"])})
    return sorted(out, key=lambda x: (not x["available"], -x["rating"]))
