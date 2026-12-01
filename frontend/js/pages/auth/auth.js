document.addEventListener("DOMContentLoaded", () => {
    const tabLogin = document.getElementById("tab-login");
    const tabRegister = document.getElementById("tab-register");
    const formLogin = document.getElementById("form-login");
    const formRegister = document.getElementById("form-register");
    const authTitle = document.getElementById("auth-title");
    const authSubtitle = document.getElementById("auth-subtitle");
    const formTrack = document.getElementById("form-track");
    const formWrapper = document.querySelector(".form-slider-wrapper");

    // Elemen Pop-Up Modal Reset Kata Sandi
    const modalReset = document.getElementById("modal-reset-password");
    const btnOpenForgot = document.getElementById("btn-open-forgot");
    const btnCloseResetModal = document.getElementById("btn-close-reset-modal");
    const btnCancelReset = document.getElementById("btn-cancel-reset");
    const formResetPassword = document.getElementById("form-reset-password");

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

    async function parseResponseSafely(response) {
        const rawText = await response.text();
        try {
            return JSON.parse(rawText);
        } catch {
            return {
                status: 'error',
                message: `Server bermasalah (HTTP ${response.status}). Silakan coba lagi.`
            };
        }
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

    // --- BUKA & TUTUP POP-UP MODAL RESET PASSWORD ---
    const openResetModal = () => {
        clearAllErrors();
        resetAllPasswordVisibility();
        formResetPassword.reset();

        const typedLoginEmail = document.getElementById("login-email").value.trim();
        if (typedLoginEmail) {
            document.getElementById("reset-email").value = typedLoginEmail;
        }

        modalReset.classList.add("show-modal");
        modalReset.setAttribute("aria-hidden", "false");
    };

    const closeResetModal = () => {
        clearAllErrors();
        resetAllPasswordVisibility();
        modalReset.classList.remove("show-modal");
        modalReset.setAttribute("aria-hidden", "true");
    };

    btnOpenForgot.addEventListener("click", openResetModal);
    btnCloseResetModal.addEventListener("click", closeResetModal);
    btnCancelReset.addEventListener("click", closeResetModal);

    modalReset.addEventListener("click", (e) => {
        if (e.target === modalReset) closeResetModal();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modalReset.classList.contains("show-modal")) {
            closeResetModal();
        }
    });

    // --- Pola Regex ---
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const capitalizeNameRegex = /^([A-Z][^\s]*\s*)+$/;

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

            const result = await parseResponseSafely(response);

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

            const result = await parseResponseSafely(response);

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

    // --- PROSES SIMPAN KATA SANDI BARU (POP-UP MODAL) ---
    formResetPassword.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAllErrors();

        let isValid = true;
        const email = document.getElementById("reset-email").value.trim();
        const newPassword = document.getElementById("reset-new-password").value;
        const confirmPassword = document.getElementById("reset-confirm-password").value;

        if (!emailRegex.test(email)) {
            showFieldError("err-reset-email", "Format email tidak valid.");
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
            const btnSubmit = formResetPassword.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Menyimpan...";
            btnSubmit.disabled = true;

            const response = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, newPassword })
            });

            const result = await parseResponseSafely(response);

            if (response.ok && result.status === 'success') {
                showToast(result.message, 'success');
                document.getElementById("login-email").value = email;
                document.getElementById("login-password").value = "";
                closeResetModal();
            } else {
                showToast(result.message || 'Gagal memperbarui kata sandi.', 'error');
            }
        } catch (error) {
            console.error("Kesalahan jaringan:", error);
            showToast("Gagal terhubung ke server backend Zifa Laundry.", 'error');
        } finally {
            const btnSubmit = formResetPassword.querySelector('button[type="submit"]');
            btnSubmit.textContent = "Simpan Sandi";
            btnSubmit.disabled = false;
        }
    });
});