import frappe
from frappe.model.document import Document
from frappe.utils import getdate


class TrackerCheck(Document):
    def validate(self):
        habit = frappe.get_doc("Tracker Habit", self.habit)
        if habit.owner != self.owner:
            frappe.throw("Not permitted", frappe.PermissionError)
        date = getdate(self.checked_date)
        if habit.frequency == "WEEKLY":
            if date.weekday() != int(habit.day_of_week):
                frappe.throw("This habit can only be checked on its selected weekday")
        if habit.frequency == "MONTHLY":
            if date.day != habit.day_of_month:
                frappe.throw("This habit can only be checked on its selected day of month")
        self.check_key = f"{self.habit}:{date.isoformat()}"
