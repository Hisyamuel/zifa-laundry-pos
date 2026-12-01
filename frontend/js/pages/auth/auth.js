document.addEventListener("DOMContentLoaded", () => {
    const tabLogin = document.getElementById("tab-login");
    const tabRegister = document.getElementById("tab-register");
    const formLogin = document.getElementById("form-login");
    const formRegister = document.getElementById("form-register");
    const authTitle = document.getElementById("auth-title");
    const authSubtitle = document.getElementById("auth-subtitle");
    const formTrack = document.getElementById("form-track");
    const formWrapper = document.querySelector(".form-slider-wrapper");

    // Elemen Lupa / Reset Password
    const segAuthTabs = document.getElementById("seg-auth-tabs");
    const authSliderView = document.getElementById("auth-slider-view");
    const forgotPasswordView = document.getElementById("forgot-password-view");
    const btnOpenForgot = document.getElementById("btn-open-forgot");
    const btnBackToLogin = document.getElementById("btn-back-to-login");
    const formForgotStep1 = document.getElementById("form-forgot-step1");
    const formForgotStep2 = document.getElementById("form-forgot-step2");
    const btnResendOtp = document.getElementById("btn-resend-otp");

    let activeResetEmail = "";
    let resendInterval = null;

    // --- IKON SVG MATA (SHOW / HIDE PASSWORD) ---
    const eyeOpenSVG = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>`;
    const eyeClosedSVG = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>`;

    document.querySelectorAll(".toggle-password").forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-target");
            const inputEl = document.getElementById(targetId);
            if (!inputEl) return;

            const isHidden = inputEl.type === "password";
            inputEl.type = isHidden ? "text" : "password";
            btn.innerHTML = isHidden ? eyeClosedSVG : eyeOpenSVG;
            btn.setAttribute("aria-label", isHidden ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
            btn.setAttribute("title", isHidden ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
        });
    });

    const resetAllPasswordVisibility = () => {
        document.querySelectorAll(".toggle-password").forEach((btn) => {
            const targetId = btn.getAttribute("data-target");
            const inputEl = document.getElementById(targetId);
            if (inputEl) inputEl.type = "password";
            btn.innerHTML = eyeOpenSVG;
            btn.setAttribute("aria-label", "Tampilkan kata sandi");
            btn.setAttribute("title", "Tampilkan kata sandi");
        });
    };

    // --- SISTEM TOAST (Notifikasi) ---
    function showToast(message, type = 'success') {
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        container.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    const adjustHeight = (activeElement) => {
        if (formWrapper && activeElement) {
            formWrapper.style.height = activeElement.scrollHeight + "px";
        }
    };

    setTimeout(() => adjustHeight(formLogin), 50);

    const showFieldError = (idTarget, message) => {
        const errElement = document.getElementById(idTarget);
        if (errElement) {
            errElement.textContent = message;
            errElement.classList.add("active");
            // Perbarui tinggi slider apabila pesan error muncul di dalam slider
            if (formLogin.classList.contains("active")) adjustHeight(formLogin);
            if (formRegister.classList.contains("active")) adjustHeight(formRegister);
        }
    };

    const clearAllErrors = () => {
        document.querySelectorAll(".err-msg").forEach(node => {
            node.textContent = "";
            node.classList.remove("active");
        });
    };

    // --- NAVIGASI TAB MASUK & DAFTAR ---
    tabLogin.addEventListener("click", (e) => {
        e.preventDefault();
        clearAllErrors();
        resetAllPasswordVisibility();
        formLogin.reset();
        tabLogin.classList.add("on");
        tabRegister.classList.remove("on");
        formLogin.classList.add("active");
        formRegister.classList.remove("active");
        formTrack.style.transform = "translateX(0%)";
        adjustHeight(formLogin);
        authTitle.textContent = "Masuk staf";
        authSubtitle.textContent = "Khusus Owner dan Employee.";
    });

    tabRegister.addEventListener("click", (e) => {
        e.preventDefault();
        clearAllErrors();
        resetAllPasswordVisibility();
        formRegister.reset();
        tabRegister.classList.add("on");
        tabLogin.classList.remove("on");
        formRegister.classList.add("active");
        formLogin.classList.remove("active");
        formTrack.style.transform = "translateX(-50%)";
        adjustHeight(formRegister);
        authTitle.textContent = "Daftar akun";
        authSubtitle.innerHTML = "Khusus Employee. Akun aktif setelah disetujui<br>Owner.";
    });

    // --- NAVIGASI LUPA / RESET PASSWORD ---
    btnOpenForgot.addEventListener("click", () => {
        clearAllErrors();
        resetAllPasswordVisibility();
        formForgotStep1.reset();
        formForgotStep2.reset();
        formForgotStep1.classList.remove("hidden-view");
        formForgotStep2.classList.add("hidden-view");

        // Otomatis salin email jika staf sudah mengetiknya di form login
        const typedLoginEmail = document.getElementById("login-email").value.trim();
        if (typedLoginEmail) {
            document.getElementById("forgot-email").value = typedLoginEmail;
        }

        segAuthTabs.classList.add("hidden-view");
        authSliderView.classList.add("hidden-view");
        forgotPasswordView.classList.remove("hidden-view");

        authTitle.textContent = "Lupa kata sandi";
        authSubtitle.textContent = "Masukkan email terdaftar untuk menerima kode OTP.";
    });

    btnBackToLogin.addEventListener("click", () => {
        if (resendInterval) clearInterval(resendInterval);
        forgotPasswordView.classList.add("hidden-view");
        segAuthTabs.classList.remove("hidden-view");
        authSliderView.classList.remove("hidden-view");
        tabLogin.click();
    });

    const startResendCooldown = (seconds = 60) => {
        if (resendInterval) clearInterval(resendInterval);
        let remaining = seconds;
        btnResendOtp.disabled = true;
        btnResendOtp.style.opacity = "0.5";
        btnResendOtp.style.pointerEvents = "none";
        btnResendOtp.textContent = `Kirim ulang (${remaining}d)`;

        resendInterval = setInterval(() => {
            remaining--;
            if (remaining <= 0) {
                clearInterval(resendInterval);
                btnResendOtp.disabled = false;
                btnResendOtp.style.opacity = "1";
                btnResendOtp.style.pointerEvents = "auto";
                btnResendOtp.textContent = "Kirim ulang";
            } else {
                btnResendOtp.textContent = `Kirim ulang (${remaining}d)`;
            }
        }, 1000);
    };

    // --- Pola Regex ---
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const capitalizeNameRegex = /^([A-Z][^\s]*\s*)+$/;
    const otpRegex = /^[0-9]{6}$/;

    // --- PROSES LOGIN ---
    formLogin.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAllErrors();

        let isValid = true;
        const role = document.getElementById("login-role").value;
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;

        if (role === "") { showFieldError("err-login-role", "Harap pilih status peran Anda."); isValid = false; }
        if (!emailRegex.test(email)) { showFieldError("err-login-email", "Format email tidak valid."); isValid = false; }
        if (password.length < 8) { showFieldError("err-login-password", "Kata sandi salah atau kurang dari 8 karakter."); isValid = false; }

        if (!isValid) return;

        try {
            const btnSubmit = formLogin.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Mengecek...";
            btnSubmit.disabled = true;

            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, role })
            });

            const result = await response.json();

            if (response.ok && result.status === 'success') {
                localStorage.setItem('token', result.data.token);
                localStorage.setItem('role', result.data.user.role);
                localStorage.setItem('name', result.data.user.name);

                showToast(result.message, 'success');

                setTimeout(() => {
                    if (result.data.user.role === 'Owner') {
                        window.location.href = "/frontend/pages/owner/dashboard.html";
                    } else {
                        window.location.href = "/frontend/pages/employee/pesanan-baru.html";
                    }
                }, 1000);
            } else {
                showToast(result.message || 'Email, sandi, atau role salah.', 'error');
            }
        } catch (error) {
            console.error("Kesalahan jaringan:", error);
            showToast("Gagal terhubung ke server backend Zifa Laundry.", 'error');
        } finally {
            const btnSubmit = formLogin.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Masuk";
            btnSubmit.disabled = false;
        }
    });

    // --- PROSES DAFTAR (EMPLOYEE) ---
    formRegister.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAllErrors();

        let isValid = true;
        const name = document.getElementById("reg-name").value.trim();
        const email = document.getElementById("reg-email").value.trim();
        const phone = document.getElementById("reg-phone") ? document.getElementById("reg-phone").value.trim() : "-";
        const password = document.getElementById("reg-password").value;
        const confirmPassword = document.getElementById("reg-password-confirm").value;

        if (!capitalizeNameRegex.test(name)) { showFieldError("err-reg-name", "Awalan setiap kata harus huruf kapital (contoh: Samuel Budi)."); isValid = false; }
        if (!emailRegex.test(email)) { showFieldError("err-reg-email", "Format email tidak valid."); isValid = false; }
        if (password.length < 8) { showFieldError("err-reg-password", "Kata sandi wajib minimal 8 karakter."); isValid = false; }
        if (confirmPassword !== password) { showFieldError("err-reg-confirm", "Kata sandi yang diulang tidak cocok."); isValid = false; }

        if (!isValid) return;

        try {
            const btnSubmit = formRegister.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Mendaftarkan...";
            btnSubmit.disabled = true;

            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, phone })
            });

            const result = await response.json();

            if (response.ok && result.status === 'success') {
                showToast(result.message, 'success');
                setTimeout(() => tabLogin.click(), 1500);
            } else {
                showToast(result.message, 'error');
            }
        } catch (error) {
            console.error("Kesalahan jaringan:", error);
            showToast("Gagal terhubung ke server backend Zifa Laundry.", 'error');
        } finally {
            const btnSubmit = formRegister.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Buat akun";
            btnSubmit.disabled = false;
        }
    });

    // --- PROSES LUPA PASSWORD LANGKAH 1 (KIRIM OTP) ---
    const requestOtp = async (targetEmail, triggerButton, defaultLabel) => {
        try {
            triggerButton.textContent = "Mengirim...";
            triggerButton.disabled = true;

            const response = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: targetEmail })
            });

            const result = await response.json();

            if (response.ok && result.status === 'success') {
                activeResetEmail = targetEmail;
                document.getElementById("display-reset-email").textContent = targetEmail;
                formForgotStep1.classList.add("hidden-view");
                formForgotStep2.classList.remove("hidden-view");
                authTitle.textContent = "Buat sandi baru";
                authSubtitle.textContent = "Masukkan kode OTP dan kata sandi baru Anda.";
                showToast(result.message, 'success');
                startResendCooldown(60);
            } else {
                showToast(result.message || 'Gagal mengirim kode OTP.', 'error');
            }
        } catch (error) {
            console.error("Kesalahan jaringan:", error);
            showToast("Gagal terhubung ke server backend Zifa Laundry.", 'error');
        } finally {
            triggerButton.textContent = defaultLabel;
            triggerButton.disabled = false;
        }
    };

    formForgotStep1.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAllErrors();

        const email = document.getElementById("forgot-email").value.trim();
        if (!emailRegex.test(email)) {
            showFieldError("err-forgot-email", "Format email tidak valid.");
            return;
        }

        const btnSubmit = formForgotStep1.querySelector('button[type="submit"]');
        await requestOtp(email, btnSubmit, "Kirim Kode OTP");
    });

    btnResendOtp.addEventListener("click", async () => {
        if (!activeResetEmail) return;
        await requestOtp(activeResetEmail, btnResendOtp, "Kirim ulang");
    });

    // --- PROSES LUPA PASSWORD LANGKAH 2 (VERIFIKASI & SIMPAN SANDI BARU) ---
    formForgotStep2.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAllErrors();

        let isValid = true;
        const otp = document.getElementById("reset-otp").value.trim();
        const newPassword = document.getElementById("reset-new-password").value;
        const confirmPassword = document.getElementById("reset-confirm-password").value;

        if (!otpRegex.test(otp)) {
            showFieldError("err-reset-otp", "Kode OTP wajib berupa 6 digit angka.");
            isValid = false;
        }
        if (newPassword.length < 8) {
            showFieldError("err-reset-password", "Kata sandi baru wajib minimal 8 karakter.");
            isValid = false;
        }
        if (confirmPassword !== newPassword) {
            showFieldError("err-reset-confirm", "Konfirmasi kata sandi tidak cocok.");
            isValid = false;
        }

        if (!isValid) return;

        try {
            const btnSubmit = formForgotStep2.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Menyimpan...";
            btnSubmit.disabled = true;

            const response = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: activeResetEmail,
                    otp: otp,
                    newPassword: newPassword
                })
            });

            const result = await response.json();

            if (response.ok && result.status === 'success') {
                showToast(result.message, 'success');
                setTimeout(() => btnBackToLogin.click(), 1200);
            } else {
                showToast(result.message || 'Gagal mengatur ulang kata sandi.', 'error');
            }
        } catch (error) {
            console.error("Kesalahan jaringan:", error);
            showToast("Gagal terhubung ke server backend Zifa Laundry.", 'error');
        } finally {
            const btnSubmit = formForgotStep2.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Simpan Kata Sandi Baru";
            btnSubmit.disabled = false;
        }
    });
});