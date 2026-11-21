import os
import re

files = os.listdir('data/snapshots/recovered_raw')
print(f"Total files in recovered_raw: {len(files)}")

# Check a few sample files
samples = ['ayushman_bharat_v2.html', 'dbt_atal_vayo_abhyuday_yojana_avyay.html', 'dbtbharat_central_schemes_pm_kisan.html']
for s in samples:
    path = os.path.join('data/snapshots/recovered_raw', s)
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()
        print(f"\n--- {s} (length: {len(content)}) ---")
        print(content[:500])
        # search for benefit keywords
        m = re.findall(r'(?i)(?:benefit|assistance|coverage|₹|rs\.|pension|scholarship|grant)[^<\n]{10,150}', content)
        print("Matches:", m[:3])
    else:
        print(f"File {s} not found")
