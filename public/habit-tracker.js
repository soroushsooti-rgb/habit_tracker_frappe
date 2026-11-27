Vue.createApp({
    delimiters: ["[[", "]]"],

    data() {
        return {
            form: {
                name: "",
                frequency: "DAILY",
                reminderTime: "",
                dayOfWeek: 5,
                dayOfMonth: "",
            },
            habits: [],
            checks: [],
            checksReady: false,
            loadingHabits: false,
            habitLoadError: "",
            formError: "",
            listError: "",
            logoutError: "",
            logoutPending: false,
            createPending: false,
            deletePending: false,
            habitToDelete: null,
            pendingChecks: {},
        }
    },

    mounted() {
        this.loadHabits()
    },

    methods: {
        async loadHabits() {
            if (this.loadingHabits) return
            this.loadingHabits = true
            this.checksReady = false
            this.habitLoadError = ""
            try {
                const result = await callFrappe("habit_tracker.api.state")
                const data = result.message
                if (!Array.isArray(data?.habits) || !Array.isArray(data?.checks)) {
                    throw requestError("invalidResponse")
                }
                this.habits = data.habits
                this.checks = data.checks
                this.checksReady = true
            } catch (error) {
                this.showError(error, "habitLoadError", "دریافت عادت‌ها و وضعیت تیک‌ها انجام نشد.")
            } finally {
                this.loadingHabits = false
            }
        },

        async createHabit() {
            if (this.createPending || this.loadingHabits) return
            this.formError = ""
            const title = this.form.name.trim()
            if (!title) {
                this.formError = "نام عادت را وارد کنید."
                return
            }

            const details = { title: title, frequency: this.form.frequency }
            if (this.form.frequency === "DAILY") {
                if (!this.form.reminderTime) {
                    this.formError = "ساعت یادآوری را وارد کنید."
                    return
                }
                details.reminder_time = this.form.reminderTime
            } else if (this.form.frequency === "WEEKLY") {
                details.day_of_week = String(this.form.dayOfWeek)
            } else if (this.form.frequency === "MONTHLY") {
                const day = this.form.dayOfMonth
                if (!Number.isInteger(day) || day < 1 || day > 31) {
                    this.formError = "روز ماه باید عددی بین ۱ تا ۳۱ باشد."
                    return
                }
                details.day_of_month = day
            }

            this.createPending = true
            try {
                const result = await callFrappe("habit_tracker.api.create_habit", details)
                if (typeof result.message?.name !== "string" || !result.message.name) {
                    throw requestError("invalidResponse")
                }
                this.habits.unshift({ name: result.message.name, title: title })
                this.form.name = ""
                this.form.reminderTime = ""
                this.form.dayOfWeek = 5
                this.form.dayOfMonth = ""
            } catch (error) {
                this.showError(error, "formError", "ساخت عادت انجام نشد. نام و زمان‌بندی را بررسی کنید.")
            } finally {
                this.createPending = false
            }
        },

        askToDelete(habit) {
            this.habitToDelete = habit
            this.$refs.deleteDialog.showModal()
        },

        async confirmDelete() {
            if (!this.habitToDelete || this.deletePending) return
            const name = this.habitToDelete.name
            this.deletePending = true
            this.listError = ""
            this.$refs.deleteDialog.close()
            try {
                const result = await callFrappe("habit_tracker.api.delete_habit", { name: name })
                if (result.message?.deleted !== true) throw requestError("invalidResponse")
                this.habits = this.habits.filter(habit => habit.name !== name)
                this.checks = this.checks.filter(check => check.habit !== name)
            } catch (error) {
                this.showError(error, "listError", "حذف عادت انجام نشد.")
            } finally {
                this.deletePending = false
            }
        },

        isChecked(name) {
            const pending = this.pendingChecks[name]
            if (pending !== undefined) return pending.checked
            return this.checks.some(check => check.habit === name)
        },

        async toggleCheck(name, checked) {
            if (!this.checksReady || this.pendingChecks[name]) return
            this.listError = ""
            this.pendingChecks[name] = { checked: checked }
            try {
                const result = await callFrappe("habit_tracker.api.set_check", { habit: name, checked: checked })
                if (result.message?.updated !== true) throw requestError("invalidResponse")
                if (checked) {
                    this.checks.push({ habit: name })
                } else {
                    this.checks = this.checks.filter(check => check.habit !== name)
                }
            } catch (error) {
                this.showError(error, "listError", "ثبت تیک انجام نشد. زمان‌بندی عادت را بررسی کنید.")
            } finally {
                delete this.pendingChecks[name]
            }
        },

        async logout() {
            if (this.logoutPending) return
            this.logoutPending = true
            this.logoutError = ""
            try {
                await callFrappe("logout", {})
                window.location.replace("/habit-login")
            } catch (error) {
                this.showError(error, "logoutError", "خروج از حساب انجام نشد.")
            } finally {
                this.logoutPending = false
            }
        },

        showError(error, field, message) {
            if (error.kind === "AuthenticationError" || error.status === 401) {
                window.location.replace("/habit-login?session-expired=1")
                return
            }
            this[field] = requestErrorMessage(error, message)
        },
    },
}).mount("#app")
