Vue.createApp({
    delimiters: ["[[", "]]"],

    data() {
        return {
            loginUsername: "",
            loginPassword: "",
            loginPending: false,
            loginError: new URLSearchParams(window.location.search).has("session-expired")
                ? "نشست شما تمام شده است. دوباره وارد شوید."
                : "",
            needsFrappeLogin: false,
            registerUsername: "",
            registerEmail: "",
            registerPassword: "",
            registerPending: false,
            registerError: "",
            registerMessage: "",
        }
    },

    methods: {
        async login() {
            if (this.loginPending) return
            this.loginError = ""
            this.needsFrappeLogin = false

            const username = this.loginUsername.trim()
            if (!username || !this.loginPassword) {
                this.loginError = "نام کاربری یا ایمیل و رمز عبور را وارد کنید."
                return
            }

            this.loginPending = true
            try {
                const result = await callFrappe("login", {
                    usr: username,
                    pwd: this.loginPassword,
                })
                if (result.message === "Logged In" || result.message === "No App") {
                    window.location.replace("/habit-tracker")
                } else {
                    this.loginError = "ورود به یک مرحلهٔ دیگر نیاز دارد."
                    this.needsFrappeLogin = true
                }
            } catch (error) {
                if (error.kind === "AuthenticationError" || error.status === 401) {
                    this.loginError = "ورود انجام نشد. ایمیل یا نام کاربری و رمز را بررسی کنید."
                } else {
                    this.loginError = requestErrorMessage(error, "ورود انجام نشد. دوباره امتحان کنید.")
                }
            } finally {
                this.loginPending = false
            }
        },

        async register() {
            if (this.registerPending) return
            this.registerError = ""
            this.registerMessage = ""

            const username = this.registerUsername.trim()
            const email = this.registerEmail.trim()
            if (!username || !email || !this.registerPassword) {
                this.registerError = "نام کاربری، ایمیل و رمز عبور را وارد کنید."
                return
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                this.registerError = "ایمیل را به شکل درست وارد کنید."
                return
            }

            this.registerPending = true
            try {
                const result = await callFrappe("habit_tracker.api.register", {
                    username: username,
                    email: email,
                    password: this.registerPassword,
                })
                if (result.message?.registered !== true) {
                    throw requestError("invalidResponse")
                }
                this.registerUsername = ""
                this.registerEmail = ""
                this.registerPassword = ""
                this.registerMessage = "ثبت‌نام انجام شد. حالا می‌توانید وارد شوید."
            } catch (error) {
                this.registerError = requestErrorMessage(
                    error, "ثبت‌نام انجام نشد. نام کاربری، ایمیل و رمز را بررسی کنید."
                )
            } finally {
                this.registerPending = false
            }
        },
    },
}).mount("#app")
