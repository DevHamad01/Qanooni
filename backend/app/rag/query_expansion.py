"""Deterministic Roman-Urdu -> English legal query expansion.

Roman Urdu ("thana FIR nahi likh raha") is how most Pakistanis type, but BM25 and the English
cross-encoder cannot match it against English statutes. The agent's analyze step translates with
the LLM; this glossary gives the same benefit to LLM-free paths (law search, fallbacks) at zero cost.
"""

from __future__ import annotations

import re

GLOSSARY: dict[str, str] = {
    "tankhwah": "salary wages",
    "tankhwa": "salary wages",
    "tankha": "salary wages",
    "salary": "salary wages",
    "naukri": "employment job",
    "mulazmat": "employment",
    "nikal": "terminated dismissed",
    "nikala": "terminated dismissed",
    "company": "employer",
    "malik": "employer owner landlord",
    "maalik": "employer owner landlord",
    "thana": "police station",
    "thanay": "police station",
    "thane": "police station",
    "police": "police",
    "darj": "register",
    "parcha": "FIR",
    "giraftar": "arrest",
    "girftar": "arrest",
    "talaq": "talaq divorce",
    "khula": "khula dissolution of marriage",
    "shohar": "husband",
    "shauhar": "husband",
    "biwi": "wife",
    "nikah": "marriage nikah",
    "doosri": "second",
    "shadi": "marriage",
    "haq": "right",
    "mehr": "dower",
    "nafqa": "maintenance",
    "kharcha": "maintenance",
    "bachay": "children custody",
    "bachon": "children custody",
    "bacha": "child custody",
    "hizanat": "custody",
    "kiraya": "rent",
    "kirayedar": "tenant",
    "kirayadar": "tenant",
    "makan": "house premises landlord",
    "advance": "security deposit advance",
    "zamanat": "bail security",
    "nikalna": "eviction",
    "zameen": "land property",
    "jaidad": "property",
    "plot": "plot property",
    "qabza": "illegal dispossession occupation",
    "wirasat": "inheritance",
    "virasat": "inheritance",
    "hissa": "share inheritance",
    "behan": "sister",
    "dhoka": "fraud cheating",
    "dhokay": "fraud cheating",
    "fraud": "fraud cheating",
    "paisay": "money",
    "dhamki": "threat criminal intimidation",
    "blackmail": "blackmail",
    "tasveer": "pictures images",
    "tasveerein": "pictures images",
    "photos": "pictures images",
    "harass": "harassment",
    "tang": "harassment",
    "maar": "assault hurt",
    "maarpeet": "domestic violence assault",
    "tashadud": "violence torture",
    "wapas": "return refund",
    "kharab": "defective",
    "dukan": "shop seller",
    "cheez": "product goods",
    "muahida": "agreement contract",
    "agreement": "agreement contract",
    "wakeel": "lawyer",
    "adalat": "court",
    "case": "case",
    "muqadma": "case suit",
    "nahi": "",
    "kya": "",
    "karoon": "",
    "karna": "",
    "hai": "",
}

_WORD = re.compile(r"[a-zA-Z]+")


def expand_query(query: str) -> str | None:
    """Return an English expansion if the query looks like Roman Urdu, else None."""
    words = [w.lower() for w in _WORD.findall(query)]
    hits = [w for w in words if w in GLOSSARY]
    # require at least one non-English-looking term so plain English queries are left untouched
    roman_markers = {
        "nahi",
        "kya",
        "hai",
        "karoon",
        "karna",
        "ka",
        "ki",
        "ke",
        "mera",
        "meri",
        "mere",
        "rahe",
        "raha",
        "de",
        "se",
    }
    if not hits or not (set(words) & roman_markers or len(hits) >= 2):
        return None
    expansion = " ".join(GLOSSARY[w] for w in hits if GLOSSARY[w])
    return expansion or None
