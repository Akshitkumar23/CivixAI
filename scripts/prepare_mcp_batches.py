import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

for batch_num in range(1, 7):
    sql_path = PROJECT_ROOT / "d1" / f"b_{batch_num}.sql"
    with open(sql_path, "r", encoding="utf-8") as f:
        sql = f.read()

    js_code = (
        "async () => {\n"
        f"  const sql = {json.dumps(sql)};\n"
        "  const res = await cloudflare.request({\n"
        "    method: 'POST',\n"
        "    path: `/accounts/${accountId}/d1/database/c4cacfb5-bbca-40e6-8262-02aaa6516805/query`,\n"
        "    body: { sql }\n"
        "  });\n"
        "  return {\n"
        "    success: res.success,\n"
        "    statements_executed: res.result?.length,\n"
        "    first_status: res.result?.[0]?.success,\n"
        "    last_status: res.result?.[res.result?.length - 1]?.success\n"
        "  };\n"
        "}\n"
    )

    out_js = PROJECT_ROOT / "d1" / f"run_b{batch_num}.js"
    with open(out_js, "w", encoding="utf-8") as f:
        f.write(js_code)
    print(f"Generated {out_js} ({len(js_code)} chars)")
