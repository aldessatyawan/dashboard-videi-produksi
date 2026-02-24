<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Surety Analytics Dashboard</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.0/font/bootstrap-icons.css">
    <link rel="stylesheet" href="style.css">
</head>
<body>

<div id="loader" class="loader-overlay" style="display:none;">
    <div class="text-center">
        <div class="spinner-grow text-primary" role="status" style="width: 3rem; height: 3rem;"></div>
        <p class="mt-3 fw-bold text-primary-gradient">Sinkronisasi Data...</p>
    </div>
</div>

<div class="container-fluid py-4 px-lg-5">
    <header class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
            <h1 class="fw-800 mb-0">Insurance<span class="text-primary-gradient">BI.</span></h1>
            <p class="text-secondary fw-500 mb-0">Production Dashboard Intelligence</p>
        </div>
        
        <div class="d-flex align-items-center gap-3">
            <div class="source-selector shadow-sm">
                <label class="filter-label mb-1">DATA SOURCE (CSV)</label>
                <select id="selectDataSource" class="form-select form-select-sm border-0 fw-bold text-primary">
                    <?php
                    $files = glob("*.csv");
                    if (empty($files)) {
                        echo "<option disabled>Tidak ada file CSV</option>";
                    } else {
                        foreach ($files as $file) {
                            echo "<option value='$file'>$file</option>";
                        }
                    }
                    ?>
                </select>
            </div>
            <div id="dataStatus" class="status-pill shadow-sm">
                <span class="dot"></span> <span id="recordCount">0</span> Polis
            </div>
            <button onclick="resetFilters()" class="btn btn-light rounded-circle shadow-sm p-2" title="Reset Filters">
                <i class="bi bi-arrow-clockwise fs-5"></i>
            </button>
        </div>
    </header>

    <section class="filter-card mb-4 shadow-sm border">
        <div class="row g-3">
            <div class="col-6 col-md-3">
                <label class="filter-label">Region / Cabang</label>
                <select id="filterBranch" class="form-select custom-select"></select>
            </div>
            <div class="col-6 col-md-3">
                <label class="filter-label">Marketing Officer</label>
                <select id="filterMO" class="form-select custom-select"></select>
            </div>
            <div class="col-6 col-md-3">
                <label class="filter-label">Currency</label>
                <select id="filterCurrency" class="form-select custom-select"></select>
            </div>
            <div class="col-6 col-md-3">
                <label class="filter-label">Year Period</label>
                <select id="filterYear" class="form-select custom-select"></select>
            </div>
        </div>
    </section>

    <div class="row g-4 mb-5">
        <div class="col-md-3">
            <div class="card kpi-card border-0 h-100">
                <div class="card-body">
                    <div class="kpi-icon bg-soft-blue mb-3"><i class="bi bi-wallet2"></i></div>
                    <p class="text-muted small fw-bold mb-1">TOTAL GROSS PREMIUM</p>
                    <h3 id="kpiPremium" class="fw-800 mb-0">-</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card kpi-card border-0 h-100">
                <div class="card-body">
                    <div class="kpi-icon bg-soft-purple mb-3"><i class="bi bi-shield-shaded"></i></div>
                    <p class="text-muted small fw-bold mb-1">TOTAL TSI (100%)</p>
                    <h3 id="kpiTSI" class="fw-800 mb-0">-</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card kpi-card border-0 h-100">
                <div class="card-body">
                    <div class="kpi-icon bg-soft-orange mb-3"><i class="bi bi-shield-check"></i></div>
                    <p class="text-muted small fw-bold mb-1">POLICY ON RISK (TSI)</p>
                    <h3 id="kpiTsiOnRisk" class="fw-800 mb-0 text-orange">-</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="card kpi-card border-0 h-100">
                <div class="card-body">
                    <div class="kpi-icon bg-soft-green mb-3"><i class="bi bi-shield-exclamation"></i></div>
                    <p class="text-muted small fw-bold mb-1">POLICY OFF RISK (TSI)</p>
                    <h3 id="kpiTsiOffRisk" class="fw-800 mb-0 text-success">-</h3>
                </div>
            </div>
        </div>
    </div>

    <div class="row g-4 mb-4">
        <div class="col-lg-8">
            <div class="card chart-card border-0 p-4 shadow-sm">
                <h5 class="fw-bold mb-4">Monthly Production Trend</h5>
                <div class="chart-container" style="height: 350px;">
                    <canvas id="trendChart"></canvas>
                </div>
            </div>
        </div>
        <div class="col-lg-4">
            <div class="card chart-card border-0 p-4 shadow-sm">
                <h5 class="fw-bold mb-4">Product Distribution (TOC)</h5>
                <div class="chart-container" style="height: 350px;">
                    <canvas id="productChart"></canvas>
                </div>
            </div>
        </div>
    </div>

    <div class="row mb-5">
        <div class="col-12">
            <div class="card table-card border-0 p-4 shadow-sm">
                <h5 class="fw-bold mb-4">MO Performance Leaderboard</h5>
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead class="table-light">
                            <tr>
                                <th>Marketing Officer</th>
                                <th>Policies</th>
                                <th>Total Premium</th>
                                <th>Main Branch</th>
                            </tr>
                        </thead>
                        <tbody id="moTableBody"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.3.2/papaparse.min.js"></script>
<script src="script.js"></script>
</body>
</html>