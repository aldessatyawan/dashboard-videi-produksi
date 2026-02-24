let rawData = [];
let charts = {};

/**
 * Memuat file CSV dan melakukan sinkronisasi dashboard
 */
function loadData(fileName) {
    if (!fileName) return;
    
    document.getElementById('loader').style.display = 'flex';
    
    Papa.parse(fileName, {
        download: true,
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: function(results) {
            rawData = results.data;
            document.getElementById('loader').style.display = 'none';
            document.getElementById('recordCount').innerText = new Intl.NumberFormat().format(rawData.length);
            
            populateFilters();
            updateDashboard();
        },
        error: function(err) {
            document.getElementById('loader').style.display = 'none';
            alert("Gagal membaca file: " + fileName);
        }
    });
}

/**
 * Mengisi pilihan dropdown filter berdasarkan data unik dalam CSV
 */
function populateFilters() {
    const branches = [...new Set(rawData.map(d => d.BRANCH))].filter(Boolean).sort();
    const mos = [...new Set(rawData.map(d => d.MO_NAME))].filter(Boolean).sort();
    const currencies = [...new Set(rawData.map(d => d.CURRENCY))].filter(Boolean).sort();
    const years = [...new Set(rawData.map(d => {
        const dStr = String(d.DATE_INPUT || "");
        return dStr.includes('/') ? dStr.split('/')[2] : null;
    }))].filter(Boolean).sort();

    const fill = (id, list, label) => {
        const el = document.getElementById(id);
        const currentVal = el.value; // Simpan nilai lama jika ada
        el.innerHTML = `<option value="all">All ${label}</option>` + 
                       list.map(i => `<option value="${i}">${i}</option>`).join('');
        if (list.includes(currentVal)) el.value = currentVal;
    };

    fill('filterBranch', branches, 'Branches');
    fill('filterMO', mos, 'Marketing Officers');
    fill('filterCurrency', currencies, 'Currencies');
    fill('filterYear', years, 'Years');
}

/**
 * Memproses filter dan mengupdate seluruh komponen UI
 */
function updateDashboard() {
    const f = {
        branch: document.getElementById('filterBranch').value,
        mo: document.getElementById('filterMO').value,
        curr: document.getElementById('filterCurrency').value,
        year: document.getElementById('filterYear').value
    };

    const filtered = rawData.filter(d => {
        const dYear = String(d.DATE_INPUT || "").split('/')[2];
        return (f.branch === 'all' || d.BRANCH === f.branch) &&
               (f.mo === 'all' || d.MO_NAME === f.mo) &&
               (f.curr === 'all' || d.CURRENCY === f.curr) &&
               (f.year === 'all' || dYear === f.year);
    });

    renderKPIs(filtered);
    renderCharts(filtered);
    renderMOTable(filtered);
}

/**
 * Logika KPI: Premium, TSI, On Risk & Off Risk
 */
function renderKPIs(data) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let totalPremium = 0, totalTSI = 0, tsiOnRisk = 0, tsiOffRisk = 0;

    data.forEach(d => {
        const premium = parseFloat(d.PREMIUM_GROSS) || 0;
        const tsi = parseFloat(d['TSI_100%']) || 0;
        
        totalPremium += premium;
        totalTSI += tsi;

        if (d.EXPIRY) {
            const parts = String(d.EXPIRY).split('/');
            // Pastikan format Date(Year, Month-1, Day)
            const expiryDate = new Date(parts[2], parts[0] - 1, parts[1]);
            
            if (expiryDate > today) {
                tsiOnRisk += tsi; // On Risk (Kondisi 1)
            } else {
                tsiOffRisk += tsi; // Off Risk (Kondisi 2)
            }
        }
    });

    const fmt = (v) => new Intl.NumberFormat('id-ID').format(Math.round(v));
    
    document.getElementById('kpiPremium').innerText = fmt(totalPremium);
    document.getElementById('kpiTSI').innerText = fmt(totalTSI);
    document.getElementById('kpiTsiOnRisk').innerText = fmt(tsiOnRisk);
    document.getElementById('kpiTsiOffRisk').innerText = fmt(tsiOffRisk);
}

/**
 * Visualisasi Grafik
 */
function renderCharts(data) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyPremi = new Array(12).fill(0);
    const productData = {};

    data.forEach(d => {
        const m = parseInt(String(d.DATE_INPUT || "").split('/')[0]) - 1;
        if(m >= 0 && m < 12) monthlyPremi[m] += parseFloat(d.PREMIUM_GROSS || 0);
        
        if (d.TOC_DESCRIPTION) {
            productData[d.TOC_DESCRIPTION] = (productData[d.TOC_DESCRIPTION] || 0) + 1;
        }
    });

    // Trend Line
    updateChart('trendChart', 'line', months, [{
        label: 'Gross Premium',
        data: monthlyPremi,
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        fill: true,
        tension: 0.4
    }]);

    // Product Doughnut
    const topProducts = Object.entries(productData).sort((a,b) => b[1]-a[1]).slice(0, 7);
    updateChart('productChart', 'doughnut', topProducts.map(x=>x[0]), [{
        data: topProducts.map(x=>x[1]),
        backgroundColor: ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#94a3b8']
    }]);
}

function updateChart(id, type, labels, datasets) {
    if (charts[id]) charts[id].destroy();
    const ctx = document.getElementById(id).getContext('2d');
    charts[id] = new Chart(ctx, {
        type: type,
        data: { labels: labels, datasets: datasets },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });
}

/**
 * Tabel Leaderboard MO
 */
function renderMOTable(data) {
    const moList = {};
    data.forEach(d => {
        if(!moList[d.MO_NAME]) moList[d.MO_NAME] = { count: 0, premium: 0, branch: d.BRANCH };
        moList[d.MO_NAME].count++;
        moList[d.MO_NAME].premium += parseFloat(d.PREMIUM_GROSS || 0);
    });

    const sorted = Object.entries(moList).sort((a,b) => b[1].premium - a[1].premium).slice(0, 10);
    const fmt = (v) => new Intl.NumberFormat('id-ID').format(Math.round(v));
    
    document.getElementById('moTableBody').innerHTML = sorted.map(([name, val]) => `
        <tr>
            <td class="fw-600">${name}</td>
            <td><span class="badge bg-light text-dark">${val.count} Polis</span></td>
            <td class="fw-bold text-primary">${fmt(val.premium)}</td>
            <td class="text-muted small">${val.branch}</td>
        </tr>
    `).join('');
}

/**
 * Reset All Filters
 */
function resetFilters() {
    ['filterBranch', 'filterMO', 'filterCurrency', 'filterYear'].forEach(id => {
        document.getElementById(id).value = 'all';
    });
    updateDashboard();
}

/**
 * Event Listeners
 */
document.getElementById('selectDataSource').addEventListener('change', (e) => loadData(e.target.value));

['filterBranch', 'filterMO', 'filterCurrency', 'filterYear'].forEach(id => {
    document.getElementById(id).addEventListener('change', updateDashboard);
});

// Initialization
window.onload = () => {
    const initialFile = document.getElementById('selectDataSource').value;
    loadData(initialFile);
};