import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.core.facts.resolver import resolve_fact, _lookup_in_facts

profile = {'occupation.type': 'street_vendor', 'occupation': 'street_vendor', 'person.age': 32}
print("Lookup:", _lookup_in_facts(profile, "occupation.type"))
res = resolve_fact("occupation.type", profile)
print("Resolve fact:", res)
