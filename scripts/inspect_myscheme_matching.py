import json
import sqlite3

# Inspect myscheme_details.db
conn = sqlite3.connect('data/snapshots/myscheme_details.db')
cur = conn.cursor()
cur.execute("PRAGMA table_info(myscheme_snapshots)")
print("myscheme_snapshots columns:", [r[1] for r in cur.fetchall()])
cur.execute("SELECT count(*) FROM myscheme_snapshots")
print("myscheme_snapshots count:", cur.fetchone()[0])
cur.execute("SELECT * FROM myscheme_snapshots LIMIT 2")
for r in cur.fetchall():
    print("Sample row:", str(r)[:200])
conn.close()

# Inspect myscheme_773_raw.json keys
with open('data/snapshots/myscheme_773_raw.json', 'r', encoding='utf-8') as f:
    myscheme_773 = json.load(f)

print(f"\nmyscheme_773 keys count: {len(myscheme_773)}")
sample_keys = list(myscheme_773.keys())[:10]
print("Sample keys in myscheme_773:", sample_keys)

# Check if slug or schemeName in myscheme_773 can match target canonical names or pids
name_to_key = {}
for k, v in myscheme_773.items():
    try:
        en = v['data']['data']['en']
        name = en.get('schemeName') or en.get('basicDetails', {}).get('schemeName')
        slug = v['data']['data'].get('slug')
        if name:
            name_to_key[name.strip().lower()] = k
        if slug:
            name_to_key[slug.strip().lower()] = k
    except Exception:
        pass

print(f"Total mapped names/slugs from myscheme_773: {len(name_to_key)}")

# Now check against the 458 target records
backup_conn = sqlite3.connect('data/civix_pre_purification_phase12.db')
b_cur = backup_conn.cursor()
b_cur.execute("SELECT programme_id, canonical_name FROM programme_discovery WHERE benefit_summary = 'AVAILABLE_IN_SOURCE'")
targets = b_cur.fetchall()
backup_conn.close()

matched_by_name = 0
for pid, cname in targets:
    cn_clean = cname.strip().lower()
    if cn_clean in name_to_key:
        matched_by_name += 1
    elif any(k in cn_clean for k in ['ayushman', 'pm-jay', 'mudra', 'atal vayo', 'kisan']):
        # test partial
        pass

print(f"Targets matched in myscheme_773 by schemeName/slug: {matched_by_name}")
