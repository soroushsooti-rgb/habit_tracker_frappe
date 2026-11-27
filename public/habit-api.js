// Both pages use this function to talk to Frappe.
async function callFrappe(methodName, data) {
    const url = "/api/method/" + methodName
    const signal = AbortSignal.timeout(15000)
    const options = { method: "GET", signal: signal }

    // A request with data changes something, so it needs the CSRF token.
    if (data !== undefined) {
        const token = document.querySelector('meta[name="frappe-csrf-token"]').content
        options.method = "POST"
        options.headers = {
            "Content-Type": "application/json",
            "X-Frappe-CSRF-Token": token,
        }
        options.body = JSON.stringify(data)
    }

    let response
    let result
    try {
        response = await fetch(url, options)
        result = await response.json()
    } catch (error) {
        if (signal.aborted) throw requestError("timeout")
        if (!response) throw requestError("network")
    }

    if (!response.ok) {
        throw requestError(result?.exc_type, response.status)
    }
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw requestError("invalidResponse")
    }
    return result
}

function requestError(kind, status) {
    const error = new Error("Frappe request failed")
    error.kind = kind
    error.status = status
    return error
}

function requestErrorMessage(error, fallback) {
    if (error.kind === "network") {
        return "ارتباط با سرور برقرار نشد. اتصال را بررسی کنید."
    }
    if (error.kind === "timeout") {
        return "پاسخ سرور دیر رسید. پیش از تکرار، وضعیت را با تازه‌کردن صفحه بررسی کنید."
    }
    if (error.kind === "CSRFTokenError") {
        return "اعتبار این صفحه تمام شده است. صفحه را تازه کنید و دوباره امتحان کنید."
    }
    if (error.status === 429 || error.kind === "RateLimitExceededError") {
        return "تعداد تلاش‌ها زیاد است. کمی صبر کنید و دوباره امتحان کنید."
    }
    if (error.kind === "AuthenticationError" || error.status === 401) {
        return "احراز هویت انجام نشد. دوباره وارد شوید."
    }
    if (error.status === 403) {
        return "شما مجوز انجام این کار را ندارید."
    }
    if (error.status === 404 || error.kind === "DoesNotExistError") {
        return "مورد درخواستی پیدا نشد. صفحه را تازه کنید."
    }
    if (error.status >= 500 || error.kind === "invalidResponse") {
        return "سرور پاسخ قابل استفاده‌ای نداد. کمی بعد دوباره امتحان کنید."
    }
    return fallback
}
