import frappe
from frappe.model.document import Document


class TrackerHabit(Document):
    def validate(self):
        self.title = (self.title or "").strip()
        if not self.title:
            frappe.throw("Habit name is required")
        if self.frequency == "DAILY":
            if not self.reminder_time:
                frappe.throw("Reminder time is required")
            self.day_of_week = None
            self.day_of_month = None
        elif self.frequency == "WEEKLY":
            if self.day_of_week not in ("0", "1", "2", "3", "4", "5", "6"):
                frappe.throw("Select a day of the week")
            self.reminder_time = None
            self.day_of_month = None
        elif self.frequency == "MONTHLY":
            day = self.day_of_month or 0
            if day < 1 or day > 31:
                frappe.throw("Day of month must be between 1 and 31")
            self.reminder_time = None
            self.day_of_week = None
        else:
            frappe.throw("Invalid frequency")
        duplicate = frappe.db.exists("Tracker Habit", {
            "owner": self.owner, "title": self.title, "name": ["!=", self.name]
        })
        if duplicate:
            frappe.throw("You already have a habit with this name")
