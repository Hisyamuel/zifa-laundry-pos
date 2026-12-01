document.addEventListener('DOMContentLoaded', () => {
    let currentPage = 1;
    const itemsPerPage = 6;
    let allData = [];

    fetchRiwayat();

    document.getElementById('btn-terapkan').addEventListener('click', () => {
        currentPage = 1;
        fetchRiwayat();
    });

    document.getElementById('input-date').addEventListener('change', () => {
        currentPage = 1;
        fetchRiwayat();
    });

    document.getElementById('select-status').addEventListener('change', () => {
        currentPage = 1;
        fetchRiwayat();
    });

    let timeoutId;
    const inputSearch = document.getElementById('input-search');
    inputSearch.addEventListener('input', () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
            currentPage = 1;
            fetchRiwayat();
        }, 500);
    });

    inputSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            clearTimeout(timeoutId);
            currentPage = 1;
            fetchRiwayat();
        }
    });

    function hasActiveFilter() {
        const searchValue = document.getElementById('input-search').value.trim();
        const dateValue = document.getElementById('input-date').value;
        const statusValue = document.getElementById('select-status').value;
        return Boolean(searchValue || dateValue || (statusValue && statusValue !== 'Semua status'));
    }

    function parseOrderDate(dateString) {
        if (!dateString) return null;
        const hasTimezone = /([zZ]|[+-]\d{2}:\d{2})$/.test(dateString);
        const normalized = hasTimezone ? dateString : dateString + 'Z';
        const parsed = new Date(normalized);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    function getWibYearMonth(dateObj) {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Jakarta',
            year: 'numeric',
            month: '2-digit'
        }).formatToParts(dateObj);
        const year = parts.find(p => p.type === 'year')?.value;
        const month = parts.find(p => p.type === 'month')?.value;
        return `${year}-${month}`;
    }

    function formatDateTime(dateString) {
        const date = parseOrderDate(dateString);
        if (!date) return '-';

        const datePart = date.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: 'Asia/Jakarta'
        });
        const timePart = date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Asia/Jakarta'
        }).replace('.', ':');

        return `${datePart} · ${timePart} WIB`;
    }

    function formatRupiah(angka) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(angka);
    }

    function getStatusBadgeClass(status) {
        switch (status) {
            case 'Dicuci':
            case 'Dikeringkan':
            case 'Disetrika':
                return 'bd o';
            case 'Siap Ambil':
                return 'bd o text-blue border-blue';
            case 'Selesai':
                return 'bd k';
            default:
                return 'bd o';
        }
    }

    async function fetchRiwayat() {
        try {
            const searchValue = document.getElementById('input-search').value.trim();
            const dateValue = document.getElementById('input-date').value;
            const statusValue = document.getElementById('select-status').value;
            const isFiltering = hasActiveFilter();

            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

            let url = new URL('/api/orders', window.location.origin);

            if (searchValue) url.searchParams.append('search', searchValue);
            if (dateValue) url.searchParams.append('date', dateValue);
            if (statusValue && statusValue !== 'Semua status') url.searchParams.append('status', statusValue);
            if (!isFiltering) url.searchParams.append('startDate', startOfMonth.toISOString());

            const response = await fetch(url);
            const result = await response.json();

            if (response.ok) {
                const rawData = result.data || [];

                if (!isFiltering) {
                    const currentWibMonth = getWibYearMonth(now);
                    allData = rawData.filter(item => {
                        const itemDate = parseOrderDate(
                            item.waktu_masuk || item.transaction_date || item.waktu_selesai
                        );
                        // Jika API belum mengirim tanggal masuk untuk pesanan yang masih aktif, tetap tampilkan
                        if (!itemDate) return true;
                        return getWibYearMonth(itemDate) === currentWibMonth;
                    });
                } else {
                    allData = rawData;
                }

                renderPage(currentPage);
            } else {
                console.error('Gagal mengambil data riwayat:', result.message);
            }
        } catch (error) {
            console.error('Koneksi server gagal:', error);
        }
    }

    function renderPage(page) {
        const startIndex = (page - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const dataForPage = allData.slice(startIndex, endIndex);

        renderTable(dataForPage);
        renderPagination(allData.length, page);
    }

    function renderTable(data) {
        const tbody = document.getElementById('table-riwayat-body');
        tbody.innerHTML = '';

        if (!data || data.length === 0) {
            const emptyText = hasActiveFilter()
                ? 'Tidak ada transaksi yang cocok dengan filter atau pencarian.'
                : 'Belum ada transaksi pada bulan ini. Gunakan filter atau pencarian di atas untuk mengecek riwayat bulan sebelumnya.';

            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:20px; color: var(--mu);">${emptyText}</td></tr>`;
            return;
        }

        data.forEach(item => {
            const badgeClass = getStatusBadgeClass(item.status);
            const waktuTampil = item.status === 'Selesai' && item.waktu_selesai
                ? formatDateTime(item.waktu_selesai)
                : formatDateTime(item.waktu_masuk || item.transaction_date);

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.resi}</td>
                <td>${waktuTampil}</td>
                <td>${item.pelanggan}</td>
                <td>${item.layanan}</td>
                <td><span class="${badgeClass}">${item.status}</span></td>
                <td>${formatRupiah(item.total)}</td>
                <td>${item.pembayaran}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderPagination(total, page) {
        const totalPages = Math.ceil(total / itemsPerPage);
        let paginationContainer = document.getElementById('pagination-container');

        if (!paginationContainer) {
            paginationContainer = document.createElement('div');
            paginationContainer.id = 'pagination-container';
            paginationContainer.className = 'pagination-container';

            const twContainer = document.querySelector('.tw');
            twContainer.insertAdjacentElement('afterend', paginationContainer);
        }

        paginationContainer.innerHTML = '';

        if (total === 0) return;

        for (let i = 1; i <= totalPages; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.textContent = i;
            pageBtn.className = i === page ? 'page-btn active' : 'page-btn';

            pageBtn.addEventListener('click', () => {
                currentPage = i;
                renderPage(currentPage);
            });

            paginationContainer.appendChild(pageBtn);
        }
    }
});