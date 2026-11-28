"""Pure helpers (no third-party imports) so they can be unit-tested anywhere."""
import hashlib, hmac, os, re

def hash_pw(p: str) -> str:
    salt = os.urandom(16)
    return salt.hex() + "$" + hashlib.pbkdf2_hmac("sha256", p.encode(), salt, 100_000).hex()

def check_pw(p: str, stored: str) -> bool:
    try:
        salt, h = stored.split("$")
        calc = hashlib.pbkdf2_hmac("sha256", p.encode(), bytes.fromhex(salt), 100_000).hex()
    except Exception:
        return False
    return hmac.compare_digest(calc, h)

def unit_price(tiers, qty):
    """Bulk price for qty, or None if qty is below the smallest tier."""
    best = None
    for t in sorted(tiers, key=lambda t: t["min_qty"]):
        if qty >= t["min_qty"]:
            best = t["price"]
    return best

STOP = set("need want find with and for the that have has any some please show give looking supplier suppliers buy from who can you our are".split())

def keywords(text: str, limit=6):
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    out = []
    for w in words:
        if len(w) >= 3 and w not in STOP and w not in out:
            out.append(w)
    return out[:limit]

def keep_valid(items, valid_ids, limit=5):
    """Keep only AI items whose id really exists in our data (anti-hallucination)."""
    out, seen = [], set()
    for it in items if isinstance(items, list) else []:
        try:
            i = int(it.get("id"))
        except Exception:
            continue
        if i in valid_ids and i not in seen:
            seen.add(i)
            out.append({"id": i, "reason": str(it.get("reason", ""))[:300]})
    return out[:limit]
