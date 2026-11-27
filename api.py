import frappe
from frappe.rate_limiter import rate_limit
from frappe.utils import nowdate, validate_email_address


def require_user():
    user = frappe.session.user
    if user == "Guest":
        frappe.throw("Please log in", frappe.AuthenticationError)
    return user


def owned_habit(name):
    user = require_user()
    habit = frappe.get_doc("Tracker Habit", name)
    if habit.owner != user:
        frappe.throw("Not permitted", frappe.PermissionError)
    return habit


@frappe.whitelist(allow_guest=True, methods=["POST"])
@rate_limit(limit=5, seconds=3600)
def register(username, email, password):
    if frappe.db.get_single_value("Website Settings", "disable_signup"):
        frappe.throw("Registration is disabled")

    username = username.strip()
    email = validate_email_address(email, throw=True).strip().lower()
    if not username or not password:
        frappe.throw("Username and password are required")
    if frappe.db.exists("User", {"username": username}):
        frappe.throw("Username is already registered")

    user = frappe.get_doc({
        "doctype": "User",
        "email": email,
        "username": username,
        "first_name": username,
        "new_password": password,
        "user_type": "Website User",
        "send_welcome_email": 0,
    })
    # Guests can only create a Website User through this function.
    user.insert(ignore_permissions=True)
    return {"registered": True}


@frappe.whitelist(methods=["GET"])
def state():
    user = require_user()
    habits = frappe.get_all(
        "Tracker Habit",
        filters={"owner": user},
        fields=["name", "title", "frequency", "reminder_time", "day_of_week", "day_of_month"],
        order_by="creation desc",
    )
    checks = frappe.get_all(
        "Tracker Check",
        filters={"owner": user, "checked_date": nowdate()},
        fields=["name", "habit", "checked_date"],
    )
    return {"habits": habits, "checks": checks}


@frappe.whitelist(methods=["POST"])
def create_habit(title, frequency, reminder_time=None, day_of_week=None, day_of_month=None):
    user = require_user()
    habit = frappe.get_doc({
        "doctype": "Tracker Habit",
        "owner": user,
        "title": title,
        "frequency": frequency,
        "reminder_time": reminder_time,
        "day_of_week": day_of_week,
        "day_of_month": day_of_month,
    })
    habit.insert(ignore_permissions=True)
    return {"name": habit.name}


@frappe.whitelist(methods=["POST"])
def delete_habit(name):
    habit = owned_habit(name)
    check_names = frappe.get_all(
        "Tracker Check", filters={"habit": habit.name}, pluck="name"
    )
    for check_name in check_names:
        frappe.delete_doc("Tracker Check", check_name, ignore_permissions=True)

    frappe.delete_doc("Tracker Habit", habit.name, ignore_permissions=True)
    return {"deleted": True}


@frappe.whitelist(methods=["POST"])
def set_check(habit, checked):
    habit_doc = owned_habit(habit)
    today = nowdate()
    check_name = frappe.db.exists(
        "Tracker Check", {"habit": habit_doc.name, "checked_date": today}
    )
    wants_check = str(checked).lower() in ("true", "1")

    if wants_check and not check_name:
        check = frappe.get_doc({
            "doctype": "Tracker Check",
            "habit": habit_doc.name,
            "owner": habit_doc.owner,
            "checked_date": today,
        })
        check.insert(ignore_permissions=True)
    elif not wants_check and check_name:
        frappe.delete_doc("Tracker Check", check_name, ignore_permissions=True)

    return {"updated": True}
