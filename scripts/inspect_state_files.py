import os

files = [f for f in os.listdir('data/snapshots/recovered_raw') if f.startswith('state_')]
print(f"Total state files in recovered_raw: {len(files)}")
print(files[:30])
