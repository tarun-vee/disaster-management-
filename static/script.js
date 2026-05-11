document.addEventListener('DOMContentLoaded', function () {

    // Check which page we are on
    if (document.getElementById('warehouseForm')) {
        initWarehouseForm();
    }
    if (document.getElementById('regionForm')) {
        initRegionForm();
        loadRegionsTable();
    }
    if (document.getElementById('map')) {
        initMap();
    }
    if (document.getElementById('totalCost')) {
        loadDashboard();
    }
});

// --- Warehouse Page ---
function initWarehouseForm() {
    const form = document.getElementById('warehouseForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button');
        const spinner = document.getElementById('loading');
        const btnText = document.getElementById('btn-text');

        btn.disabled = true;
        spinner.classList.remove('d-none');
        btnText.innerText = 'Initializing...';

        const location = document.getElementById('location').value;
        const resources = document.getElementById('resources').value;

        try {
            const res = await fetch('/api/set_warehouse', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location, resources })
            });
            const data = await res.json();

            if (res.ok) {
                window.location.href = '/regions';
            } else {
                alert(data.error || 'Error setting warehouse');
            }
        } catch (err) {
            alert('Network error');
        } finally {
            btn.disabled = false;
            spinner.classList.add('d-none');
            btnText.innerText = 'Initialize System';
        }
    });
}


async function uploadDataset() {
    const fileInput = document.getElementById('datasetFile');
    const file = fileInput.files[0];

    if (!file) {
        alert('Please select a JSON file first.');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    const btn = document.querySelector('button[onclick="uploadDataset()"]');
    const originalContent = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner-border spinner-border-sm"></div>';

    try {
        const res = await fetch('/api/upload_dataset', {
            method: 'POST',
            body: formData
        });
        const result = await res.json();

        if (res.ok) {
            alert(result.message);
            // Trigger allocation automatically per user preference for automation?
            // Or let them verify map first? 
            // "automate user's dataset" implies full flow.

            if (confirm('Dataset loaded. Proceed to Allocation?')) {
                const allocRes = await fetch('/api/allocate', { method: 'POST' });
                if (allocRes.ok) window.location.href = '/dashboard';
                else window.location.href = '/map';
            } else {
                window.location.href = '/regions';
            }
        } else {
            alert(result.error);
        }
    } catch (e) {
        alert('Upload failed: ' + e.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalContent;
        fileInput.value = '';
    }
}

function downloadSample() {
    // Create a dummy sample file download
    const sample = {
        "warehouse": { "location": "Paris", "resources": 5000 },
        "regions": [
            { "name": "Lyon", "severity": 8, "demand": 1200 },
            { "name": "Marseille", "severity": 6, "demand": 2000 }
        ]
    };
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_disaster_data.json';
    a.click();
}

// --- Regions Page ---
function initRegionForm() {
    const form = document.getElementById('regionForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('regionName').value;
        const severity = document.getElementById('severityRange').value;
        const demand = document.getElementById('demand').value;

        try {
            const res = await fetch('/api/add_region', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, severity, demand })
            });
            const data = await res.json();

            if (res.ok) {
                form.reset();
                document.getElementById('severityRange').value = 5;
                document.getElementById('severityVal').innerText = 5;
                loadRegionsTable();
            } else {
                alert(data.error || 'Error adding region');
            }
        } catch (err) {
            alert('Network error');
        }
    });
}

async function loadRegionsTable() {
    const res = await fetch('/api/get_state');
    const data = await res.json();
    const regions = data.regions || [];

    document.getElementById('regionCount').innerText = `${regions.length} Regions`;

    const tbody = document.getElementById('regionsTableBody');
    tbody.innerHTML = '';

    if (regions.length === 0) {
        tbody.innerHTML = `
            <tr id="emptyState">
                <td colspan="4" class="text-center py-5 text-secondary">
                    <i class="fas fa-map-marker-alt fa-3x mb-3 opacity-50"></i>
                    <p>No regions added yet.</p>
                </td>
            </tr>`;
        return;
    }

    regions.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="fw-bold">${r.name}</span></td>
            <td><span class="severity-badge ${getSeverityClass(r.severity)}">Level ${r.severity}</span></td>
            <td>${r.demand} units</td>
            <td><span class="text-secondary"><i class="fas fa-clock me-1"></i>Pending</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// --- Map Page ---
let map;
async function initMap() {
    // Basic default view (World)
    map = L.map('map').setView([20, 0], 2);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    const res = await fetch('/api/get_state');
    const data = await res.json();

    if (data.warehouse) {
        const w = data.warehouse;
        L.marker([w.lat, w.lon])
            .addTo(map)
            .bindPopup(`<b>Warehouse: ${w.name}</b><br>Stock: ${w.total_resources}`)
            .openPopup();

        map.setView([w.lat, w.lon], 5);
    }

    if (data.regions) {
        data.regions.forEach(r => {
            const p = L.marker([r.lat, r.lon]).addTo(map);
            p.setIcon(L.divIcon({
                className: 'custom-pin',
                html: `<div style="background-color: ${getSeverityColor(r.severity)}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white;"></div>`
            }));
            p.bindPopup(`<b>${r.name}</b><br>Severity: ${r.severity}<br>Demand: ${r.demand}`);

            // Draw line from warehouse if exists (simple visual line, not road yet)
            if (data.warehouse) {
                // If we have allocation results, we can draw routes? 
                // Or just draw straight lines for "Connected Graph" visualization
                L.polyline([[data.warehouse.lat, data.warehouse.lon], [r.lat, r.lon]], {
                    color: '#334155',
                    weight: 2,
                    opacity: 0.5,
                    dashArray: '5, 10'
                }).addTo(map);
            }
        });
    }

    // Add event listener for Run Algo
    const runBtn = document.getElementById('runAlgoBtn');
    if (runBtn) {
        runBtn.addEventListener('click', async () => {
            runBtn.disabled = true;
            runBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i> Optimizing...';

            try {
                const res = await fetch('/api/allocate', { method: 'POST' });
                const result = await res.json();

                if (res.ok) {
                    window.location.href = '/dashboard';
                } else {
                    alert(result.error);
                    runBtn.disabled = false;
                    runBtn.innerHTML = '<i class="fas fa-play me-2"></i> Run Optimization';
                }
            } catch (e) {
                alert('Error running optimization');
            }
        });
    }
}

// --- Dashboard ---
async function loadDashboard() {
    const res = await fetch('/api/get_state');
    const data = await res.json();

    if (!data.allocation_results) {
        // Redirect if no results
        window.location.href = '/map';
        return;
    }

    document.getElementById('totalCost').innerText = createCostString(data.total_transport_cost);
    document.getElementById('remainingResources').innerText = data.remaining_resources;

    const totalDemand = data.regions.reduce((sum, r) => sum + parseFloat(r.demand), 0);
    const totalAllocated = data.allocation_results.reduce((sum, r) => sum + r.allocated, 0);
    const coverage = totalDemand > 0 ? Math.round((totalAllocated / totalDemand) * 100) : 0;

    document.getElementById('coverageStat').innerText = `${coverage}%`;

    const tbody = document.getElementById('resultsBody');
    tbody.innerHTML = '';

    data.allocation_results.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="ps-4 fw-bold">${r.region_name}</td>
            <td><span class="severity-badge ${getSeverityClass(r.severity)}">Level ${r.severity}</span></td>
            <td>${r.distance === null || r.distance === undefined ? 'N/A' : r.distance.toFixed(1)}</td>
            <td>${r.demand}</td>
            <td class="${r.allocated < r.demand ? 'text-warning' : 'text-success'}">${r.allocated}</td>
            <td>${r.cost.toFixed(1)}</td>
            <td>${getStatusBadge(r.status)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function clearSystem() {
    if (confirm('Are you sure you want to reset everything?')) {
        fetch('/api/clear', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clear_warehouse: true })
        }).then(() => {
            window.location.href = '/';
        });
    }
}

// -- Helpers --
function getSeverityClass(s) {
    if (s >= 8) return 'severity-high';
    if (s >= 5) return 'severity-med';
    return 'severity-low';
}

function getSeverityColor(s) {
    if (s >= 8) return '#ef4444';
    if (s >= 5) return '#eab308';
    return '#22c55e';
}

function getStatusBadge(status) {
    if (status === 'Fully Allocated') return '<span class="badge bg-success">Fulfilled</span>';
    if (status === 'Partially Allocated') return '<span class="badge bg-warning text-dark">Partial</span>';
    if (status === 'Unreachable') return '<span class="badge bg-secondary">Unreachable</span>';
    return '<span class="badge bg-danger">Out of Stock</span>';
}

function createCostString(cost) {
    // Just a visual formatting
    return cost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
