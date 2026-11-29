"""
Sync script: Synchronizes relational database schemes into src/lib/schemes.json
Ensures zero disparity between backend catalogue and frontend fallback.
"""
import json
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from services.core.database import SessionLocal
from services.core.database.models import Scheme, SchemeVersion

def sync():
    session = SessionLocal()
    try:
        schemes = session.query(Scheme).filter_by(is_active=True).all()
        output_list = []

        for s in schemes:
            version = s.versions[0] if s.versions else None
            rules = version.rules if version else []
            docs = version.documents if version else []

            # Extract eligibility bounds from declarative rules
            min_age = None
            max_age = None
            max_income = None
            states = ["ALL"]
            caste_eligibility = "all"
            gender_eligibility = "all"
            occupation_eligibility = "all"
            disability_required = False

            for r in rules:
                if r.fact_key in ["person.age", "age"]:
                    if r.operator == "between":
                        try:
                            vals = json.loads(r.expected_value.replace("'", '"'))
                            min_age, max_age = vals[0], vals[1]
                        except Exception:
                            pass
                    elif r.operator in [">=", "gte"]:
                        try:
                            min_age = int(float(r.expected_value))
                        except Exception:
                            pass
                    elif r.operator in ["<=", "lte"]:
                        try:
                            max_age = int(float(r.expected_value))
                        except Exception:
                            pass
                elif r.fact_key in ["household.annual_income", "annual_income", "annual_family_income"] and r.operator in ["lte", "<="]:
                    try:
                        max_income = float(r.expected_value)
                    except ValueError:
                        pass
                elif r.fact_key in ["location.state", "state"]:
                    try:
                        if r.operator == "in":
                            states = json.loads(r.expected_value.replace("'", '"'))
                        else:
                            states = [r.expected_value.strip("'\"")]
                    except Exception:
                        states = [r.expected_value.strip("'\"")]
                elif r.fact_key in ["social.caste", "caste"] and r.operator in ["in", "=="]:
                    try:
                        caste_eligibility = json.loads(r.expected_value.replace("'", '"'))
                    except Exception:
                        caste_eligibility = r.expected_value.strip("'\"")
                elif r.fact_key in ["gender", "demographics.gender"] and r.operator in ["==", "eq"]:
                    gender_eligibility = r.expected_value.strip("'\"")
                elif r.fact_key == "is_student" and r.expected_value.lower() == "true":
                    occupation_eligibility = "student"
                elif r.fact_key in ["person.occupation", "occupation"] and r.operator in ["==", "eq", "in"]:
                    occupation_eligibility = r.expected_value.strip("'\"")
                elif r.fact_key == "health.has_disability":
                    disability_required = True

            output_list.append({
                "id": s.id,
                "name": s.canonical_name,
                "description": version.description if version else "",
                "ministry": s.authority.name if s.authority else "Government of India",
                "category": s.category.name if s.category else "General",
                "benefitType": s.programme_kind,
                "applicationUrl": version.application_url if version else "",
                "documentsRequired": [d.document_type for d in docs],
                "eligibility": {
                    "minAge": min_age,
                    "maxAge": max_age,
                    "maxIncome": max_income,
                    "states": states,
                    "casteEligibility": caste_eligibility,
                    "genderEligibility": gender_eligibility,
                    "occupationEligibility": occupation_eligibility,
                    "disabilityRequired": disability_required
                }
            })

        target_path = PROJECT_ROOT / "src" / "lib" / "schemes.json"
        with open(target_path, "w", encoding="utf-8") as f:
            json.dump({"schemes": output_list}, f, indent=2, ensure_ascii=False)

        print(f"Synced {len(output_list)} schemes to {target_path} successfully!")

    finally:
        session.close()

if __name__ == "__main__":
    sync()
