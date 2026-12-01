const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const JWT_SECRET = process.env.JWT_SECRET || 'rahasia_zifa_laundry_super_aman';

// Helper pengirim email OTP
const sendResetEmail = async (toEmail, otpCode) => {
    if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASS) {
        console.log(`\n========================================`);
        console.log(`[DEV MODE - SMTP BELUM DISET]`);
        console.log(`Kode OTP Reset Password untuk ${toEmail}: ${otpCode}`);
        console.log(`========================================\n`);
        return;
    }

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.SMTP_EMAIL,
            pass: process.env.SMTP_PASS, // Gunakan App Password Google (16 digit)
        },
    });

    await transporter.sendMail({
        from: `"Zifa Laundry POS" <${process.env.SMTP_EMAIL}>`,
        to: toEmail,
        subject: 'Kode Verifikasi Reset Kata Sandi - Zifa Laundry',
        html: `
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
                <h2 style="color: #0f172a; margin-top: 0;">Reset Kata Sandi Staf</h2>
                <p style="color: #334155; font-size: 14px;">Kami menerima permintaan untuk mengatur ulang kata sandi akun <strong>Zifa Laundry POS</strong> Anda. Gunakan kode verifikasi berikut:</p>
                <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; text-align: center; margin: 20px 0;">
                    <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #2563eb;">${otpCode}</span>
                </div>
                <p style="color: #64748b; font-size: 12px;">Kode ini bersifat rahasia, hanya berlaku sekali pakai selama <strong>15 menit</strong>. Abaikan email ini jika Anda tidak merasa meminta pengaturan ulang kata sandi.</p>
            </div>
        `,
    });
};

// --- LOGIKA LOGIN ---
const login = async (req, res) => {
    const { email, password, role } = req.body;

    try {
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .eq('role', role.toLowerCase())
            .maybeSingle();

        if (error || !user) {
            return res.status(401).json({ status: 'error', message: 'Email atau status peran salah.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ status: 'error', message: 'Kata sandi salah.' });
        }

        let userName = '';
        if (user.role === 'owner') {
            const { data: ownerData } = await supabase.from('owner').select('name').eq('owner_id', user.user_id).single();
            userName = ownerData ? ownerData.name : 'Owner';
        } else if (user.role === 'employee') {
            const { data: empData } = await supabase.from('employee').select('name, account_status').eq('employee_id', user.user_id).single();

            if (empData && empData.account_status === 'Menunggu persetujuan') {
                return res.status(403).json({ status: 'error', message: 'Akun Anda masih menunggu persetujuan Owner.' });
            }
            if (empData && empData.account_status === 'Nonaktif') {
                return res.status(403).json({ status: 'error', message: 'Akun Anda telah dinonaktifkan.' });
            }
            userName = empData ? empData.name : 'Employee';
        }

        const token = jwt.sign({ id: user.user_id, role: user.role }, JWT_SECRET, { expiresIn: '12h' });

        return res.status(200).json({
            status: 'success',
            message: 'Login berhasil',
            data: {
                token: token,
                user: {
                    role: user.role === 'owner' ? 'Owner' : 'Employee',
                    name: userName
                }
            }
        });

    } catch (error) {
        console.error('Error saat login:', error);
        return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan internal server.' });
    }
};

// --- LOGIKA DAFTAR (KHUSUS EMPLOYEE) ---
const register = async (req, res) => {
    const { name, email, password, phone } = req.body;

    try {
        const { data: existUser } = await supabase.from('users').select('email').eq('email', email).maybeSingle();
        if (existUser) {
            return res.status(400).json({ status: 'error', message: 'Email sudah terdaftar. Silakan gunakan email lain.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const userId = 'EMP-' + Date.now();

        const { error: userErr } = await supabase.from('users').insert([{
            user_id: userId,
            email: email,
            password: hashedPassword,
            role: 'employee'
        }]);
        if (userErr) throw userErr;

        const { error: empErr } = await supabase.from('employee').insert([{
            employee_id: userId,
            name: name,
            phone_number: phone || '-',
            account_status: 'Menunggu persetujuan'
        }]);
        if (empErr) throw empErr;

        return res.status(201).json({ status: 'success', message: 'Pendaftaran berhasil. Silakan tunggu persetujuan Owner.' });

    } catch (error) {
        console.error('Error saat register:', error);
        return res.status(500).json({ status: 'error', message: 'Gagal mendaftarkan akun.' });
    }
};

// --- LOGIKA LUPA KATA SANDI (KIRIM OTP) ---
const forgotPassword = async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ status: 'error', message: 'Email wajib diisi.' });
    }

    try {
        const { data: user, error } = await supabase
            .from('users')
            .select('user_id, email, role')
            .eq('email', email.trim())
            .maybeSingle();

        if (error || !user) {
            return res.status(404).json({ status: 'error', message: 'Email tidak terdaftar pada sistem.' });
        }

        // Jika employee berstatus Nonaktif, tolak permintaan reset
        if (user.role === 'employee') {
            const { data: empData } = await supabase
                .from('employee')
                .select('account_status')
                .eq('employee_id', user.user_id)
                .single();

            if (empData && empData.account_status === 'Nonaktif') {
                return res.status(403).json({ status: 'error', message: 'Akun Anda telah dinonaktifkan. Hubungi Owner.' });
            }
        }

        // Cek jeda 60 detik agar tidak spam pengiriman OTP
        const { data: recentReset } = await supabase
            .from('password_resets')
            .select('created_at')
            .eq('user_id', user.user_id)
            .eq('used', false)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (recentReset) {
            const diffSeconds = (Date.now() - new Date(recentReset.created_at).getTime()) / 1000;
            if (diffSeconds < 60) {
                return res.status(429).json({
                    status: 'error',
                    message: `Harap tunggu ${Math.ceil(60 - diffSeconds)} detik sebelum meminta kode baru.`
                });
            }
        }

        // Nonaktifkan token lama yang belum terpakai
        await supabase
            .from('password_resets')
            .update({ used: true })
            .eq('user_id', user.user_id)
            .eq('used', false);

        // Buat 6 digit OTP acak & simpan bentuk hash SHA-256
        const otpCode = crypto.randomInt(100000, 999999).toString();
        const tokenHash = crypto.createHash('sha256').update(otpCode).digest('hex');
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 menit

        const { error: insertErr } = await supabase.from('password_resets').insert([{
            user_id: user.user_id,
            token_hash: tokenHash,
            expires_at: expiresAt,
            used: false,
            attempts: 0
        }]);

        if (insertErr) throw insertErr;

        await sendResetEmail(user.email, otpCode);

        return res.status(200).json({
            status: 'success',
            message: 'Kode verifikasi 6 digit telah dikirim ke email Anda.'
        });

    } catch (error) {
        console.error('Error saat forgotPassword:', error);
        return res.status(500).json({ status: 'error', message: 'Gagal memproses permintaan reset kata sandi.' });
    }
};

// --- LOGIKA RESET KATA SANDI (VERIFIKASI OTP & SIMPAN SANDI BARU) ---
const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
        return res.status(400).json({ status: 'error', message: 'Email, kode OTP, dan kata sandi baru wajib diisi.' });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ status: 'error', message: 'Kata sandi baru wajib minimal 8 karakter.' });
    }

    try {
        const { data: user } = await supabase
            .from('users')
            .select('user_id')
            .eq('email', email.trim())
            .maybeSingle();

        if (!user) {
            return res.status(404).json({ status: 'error', message: 'Akun tidak ditemukan.' });
        }

        const { data: resetRecord } = await supabase
            .from('password_resets')
            .select('*')
            .eq('user_id', user.user_id)
            .eq('used', false)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (!resetRecord) {
            return res.status(400).json({ status: 'error', message: 'Tidak ada permintaan reset aktif. Silakan kirim ulang kode.' });
        }

        if (new Date() > new Date(resetRecord.expires_at)) {
            await supabase.from('password_resets').update({ used: true }).eq('reset_id', resetRecord.reset_id);
            return res.status(400).json({ status: 'error', message: 'Kode OTP sudah kedaluwarsa. Silakan minta kode baru.' });
        }

        const inputHash = crypto.createHash('sha256').update(otp.trim()).digest('hex');
        if (inputHash !== resetRecord.token_hash) {
            const nextAttempts = (resetRecord.attempts || 0) + 1;
            const isMaxed = nextAttempts >= 5;

            await supabase
                .from('password_resets')
                .update({ attempts: nextAttempts, used: isMaxed })
                .eq('reset_id', resetRecord.reset_id);

            if (isMaxed) {
                return res.status(400).json({ status: 'error', message: 'Terlalu banyak percobaan salah. Silakan minta kode OTP baru.' });
            }

            return res.status(400).json({
                status: 'error',
                message: `Kode OTP salah. Sisa percobaan: ${5 - nextAttempts} kali.`
            });
        }

        // Hash kata sandi baru & perbarui di tabel users
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        const { error: updatePassErr } = await supabase
            .from('users')
            .update({ password: hashedPassword })
            .eq('user_id', user.user_id);

        if (updatePassErr) throw updatePassErr;

        // Tandai token telah digunakan
        await supabase
            .from('password_resets')
            .update({ used: true })
            .eq('reset_id', resetRecord.reset_id);

        return res.status(200).json({
            status: 'success',
            message: 'Kata sandi berhasil diperbarui. Silakan masuk kembali.'
        });

    } catch (error) {
        console.error('Error saat resetPassword:', error);
        return res.status(500).json({ status: 'error', message: 'Gagal memperbarui kata sandi.' });
    }
};

module.exports = { login, register, forgotPassword, resetPassword };