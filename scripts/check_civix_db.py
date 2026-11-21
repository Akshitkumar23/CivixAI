import sqlite3

try:
    conn = sqlite3.connect("data/civix.db")
    cur = conn.cursor()
    cur.execute("PRAGMA quick_check;")
    print("quick_check:", cur.fetchall())
except Exception as e:
    print("Error:", e)
