from pathlib import Path

import frappe
from werkzeug.wrappers import Response


PUBLIC_FILES = {
    "habit.css": "text/css",
    "vue.global.prod.js": "text/javascript",
    "habit-api.js": "text/javascript",
    "habit-login.js": "text/javascript",
    "habit-tracker.js": "text/javascript",
}


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get(name: str):
    if name not in PUBLIC_FILES:
        raise frappe.DoesNotExistError

    path = Path(frappe.get_app_path("habit_tracker", "public", name))
    response = Response(path.read_bytes(), content_type=PUBLIC_FILES[name] + "; charset=utf-8")
    response.headers["Cache-Control"] = "public, no-cache"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.add_etag()
    return response.make_conditional(frappe.request)
