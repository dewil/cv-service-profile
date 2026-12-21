"""Optional developer check. Requires jsonschema with Draft 2020-12 support."""
import copy
import json
from pathlib import Path

from jsonschema import Draft202012Validator

base = Path(__file__).parent / "schema"
schema = json.loads((base / "profile-v1.schema.json").read_text(encoding="utf-8"))
sample = json.loads((base / "example.json").read_text(encoding="utf-8"))
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
validator.validate(sample)
old = copy.deepcopy(sample)
for field in ("position", "contacts", "about", "education"):
    del old["profile"][field]
del old["profile"]["rows"][0]["rank"]
validator.validate(old)
validator.validate({"format": "cv-profile", "version": 1, "profile": {"owner": "", "views": [], "rows": []}})
for path, value in [
    ("version", 2), ("format", "other"), ("profile.contacts", None),
    ("profile.rows.0.name", "   "), ("profile.rows.0.private", 1),
    ("profile.rows.0.rank", []), ("profile.rows.0.tags", [4]),
]:
    test = copy.deepcopy(sample)
    obj = test
    *keys, field = path.split(".")
    for key in keys:
        obj = obj[int(key)] if isinstance(obj, list) else obj[key]
    obj[field] = value
    if validator.is_valid(test):
        raise AssertionError(path)
print("3 valid and 7 invalid fixtures passed")
