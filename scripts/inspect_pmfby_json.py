import json

with open("src/lib/schemes.json", "r", encoding="utf-8") as f:
    data = json.load(f)

for s in data["schemes"]:
    if s["id"] == "dbtbharat_central_schemes_pradhan_mantri_fasal_bima_yojna":
        print("PMFBY in schemes.json keys:", list(s.keys()))
        print("documents field:", s.get("documents"))
        print("document_requirements field:", s.get("document_requirements"))
        print("required_documents field:", s.get("required_documents"))
