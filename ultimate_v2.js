// ============================================================================
// 🔥 ULTIMATE HELL DASHBOARD V2 - JAVASCRIPT 😈
// ============================================================================

let DATA = null;
let filteredContent = [];
let selectedGenres = new Set();
let currentTypeFilter = 'all'; // 'all', 'anime', 'manga', 'manhwa', 'manhua'
let searchQuery = '';

// ============================================================================
// LOAD DATA
// ============================================================================

async function loadData() {
    try {
        const response = await fetch('combined_data.json');
        DATA = await response.json();
        
        console.log(`🔥 SUMMONED ${DATA.content.length} ENTRIES FROM HELL`);
        
        filteredContent = [...DATA.content];
        
        hideLoading();
        initDashboard();
    } catch (error) {
        console.error('❌ FAILED TO SUMMON DATA:', error);
        document.getElementById('loadingIndicator').textContent = 
            '😈 THE PORTAL FAILED TO OPEN... Refresh to try again.';
    }
}

function hideLoading() {
    document.getElementById('loadingIndicator').style.display = 'none';
}

// ============================================================================
// INITIALIZE DASHBOARD
// ============================================================================

function initDashboard() {
    populateGenreCheckboxes();
    updateStats();
    renderTop50();
    renderBrowseTable();
    createGenreChart();
    createComparisonChart();
    createDistributionChart();
    createTypeChart();
    createScatterChart();
}

// ============================================================================
// TYPE FILTER (ANIME / MANGA / MANHWA / MANHUA)
// ============================================================================

function setTypeFilter(type) {
    currentTypeFilter = type;
    
    // Update button states
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Filter content
    filterContent();
    
    console.log(`🔥 Type filter: ${type.toUpperCase()}`);
}

function getContentCategory(item) {
    if (item.ct === 'anime') return 'anime';
    if (item.t === 'Manga') return 'manga';
    if (item.t === 'Manhwa') return 'manhwa';
    if (item.t === 'Manhua') return 'manhua';
    return 'other';
}

// ============================================================================
// RANDOM CONTENT BY TYPE
// ============================================================================

function randomContent(type) {
    // Filter by type
    let pool = DATA.content.filter(item => {
        const category = getContentCategory(item);
        return category === type;
    });
    
    if (pool.length === 0) {
        alert(`😈 NO ${type.toUpperCase()} FOUND IN HELL!`);
        return;
    }
    
    // Pick random
    const randomIndex = Math.floor(Math.random() * pool.length);
    const random = pool[randomIndex];
    
    console.log(`🔥 RANDOM ${type.toUpperCase()}: ${random.n}`);
    
    showDetail(random);
}

// ============================================================================
// FUZZY SEARCH WITH LIVE DROPDOWN
// ============================================================================

function liveSearch(query) {
    searchQuery = query;
    
    const dropdown = document.getElementById('searchDropdown');
    
    if (!query || query.length < 2) {
        dropdown.classList.remove('active');
        dropdown.innerHTML = '';
        return;
    }
    
    // Get fuzzy matches
    const matches = fuzzySearch(query, DATA.content, 15);
    
    if (matches.length === 0) {
        dropdown.innerHTML = `
            <div class="search-result-item" style="text-align: center; color: var(--flame-orange);">
                😈 NO MATCHES FOUND IN HELL 🔥
            </div>
        `;
        dropdown.classList.add('active');
        return;
    }
    
    // Render dropdown results
    dropdown.innerHTML = matches.map(item => {
        const typeIcon = item.ct === 'anime' ? '📺' : '📚';
        const genres = item.g.slice(0, 3).join(', ');
        const year = item.y || 'Unknown';
        
        return `
            <div class="search-result-item" onclick='selectSearchResult(${JSON.stringify(item).replace(/'/g, "&#39;")})'>
                <div class="search-result-title">
                    ${typeIcon} ${item.n}
                </div>
                <div class="search-result-meta">
                    ⭐ ${item.s.toFixed(2)}/10 • ${item.t} • ${year}
                </div>
                <div class="search-result-genres">
                    ${genres}${item.g.length > 3 ? ' +' + (item.g.length - 3) : ''}
                </div>
            </div>
        `;
    }).join('');
    
    dropdown.classList.add('active');
}

function selectSearchResult(item) {
    showDetail(item);
    document.getElementById('searchDropdown').classList.remove('active');
    document.getElementById('searchBar').value = '';
}

function showDropdown() {
    const query = document.getElementById('searchBar').value;
    if (query && query.length >= 2) {
        liveSearch(query);
    }
}

// FUZZY SEARCH ALGORITHM
function fuzzySearch(query, items, limit) {
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/);
    
    const scored = items.map(item => {
        const nameLower = item.n.toLowerCase();
        let score = 0;
        
        // 1. EXACT MATCH (highest priority)
        if (nameLower === queryLower) {
            score += 10000;
        }
        
        // 2. STARTS WITH (very high priority)
        if (nameLower.startsWith(queryLower)) {
            score += 5000;
        }
        
        // 3. CONTAINS AS SUBSTRING (high priority)
        if (nameLower.includes(queryLower)) {
            score += 2000;
        }
        
        // 4. WORD MATCHING (each word found)
        queryWords.forEach(word => {
            if (nameLower.includes(word)) {
                score += 500;
            }
        });
        
        // 5. FIRST LETTERS OF WORDS
        const nameWords = nameLower.split(/\s+/);
        const firstLetters = nameWords.map(w => w[0]).join('');
        if (firstLetters.includes(queryLower)) {
            score += 300;
        }
        
        // 6. CHARACTER SEQUENCE MATCHING
        let queryIndex = 0;
        for (let i = 0; i < nameLower.length && queryIndex < queryLower.length; i++) {
            if (nameLower[i] === queryLower[queryIndex]) {
                queryIndex++;
                score += 10;
            }
        }
        
        // 7. LEVENSHTEIN DISTANCE (for typos)
        const distance = levenshteinDistance(nameLower, queryLower);
        if (distance <= 3) {
            score += 200 - (distance * 50);
        }
        
        // 8. BOOST BY RATING (slightly prefer higher rated)
        score += item.s * 5;
        
        return { item, score };
    });
    
    return scored
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(s => s.item);
}

function levenshteinDistance(a, b) {
    const matrix = [];
    
    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }
    
    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }
    
    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    
    return matrix[b.length][a.length];
}

// ============================================================================
// GENRE FILTERING
// ============================================================================

function populateGenreCheckboxes() {
    const container = document.getElementById('genreCheckboxes');
    
    DATA.genres.forEach(genre => {
        const count = DATA.genre_counts[genre] || 0;
        const label = document.createElement('label');
        label.className = 'genre-checkbox';
        label.innerHTML = `
            <input type="checkbox" 
                   value="${genre}" 
                   onchange="toggleGenre('${genre.replace(/'/g, "\\'")}')">
            <span>${genre}</span>
            <span class="popularity-badge">${count.toLocaleString()}</span>
        `;
        container.appendChild(label);
    });
}

function toggleGenre(genre) {
    if (selectedGenres.has(genre)) {
        selectedGenres.delete(genre);
    } else {
        selectedGenres.add(genre);
    }
    
    updateCheckboxStyles();
    filterContent();
    updateFilterInfo();
}

function updateCheckboxStyles() {
    document.querySelectorAll('.genre-checkbox').forEach(label => {
        const checkbox = label.querySelector('input[type="checkbox"]');
        if (checkbox.checked) {
            label.classList.add('selected');
        } else {
            label.classList.remove('selected');
        }
    });
}

function updateFilterInfo() {
    const info = document.getElementById('filterInfo');
    
    if (selectedGenres.size === 0) {
        info.innerHTML = 'Select genres to filter. Content must have ALL selected genres.';
    } else {
        const genreList = Array.from(selectedGenres).join(', ');
        info.innerHTML = `
            <strong>Filtering by: ${genreList}</strong><br>
            Must have <strong>ALL</strong> of these genres • Results: ${filteredContent.length.toLocaleString()}
        `;
    }
}

// ============================================================================
// MAIN FILTER FUNCTION
// ============================================================================

function filterContent() {
    let result = [...DATA.content];
    
    // 1. Filter by type (anime/manga/manhwa/manhua/all)
    if (currentTypeFilter !== 'all') {
        result = result.filter(item => {
            const category = getContentCategory(item);
            return category === currentTypeFilter;
        });
    }
    
    // 2. Filter by genres (AND logic)
    if (selectedGenres.size > 0) {
        result = result.filter(item => {
            return Array.from(selectedGenres).every(genre => 
                item.g.includes(genre)
            );
        });
    }
    
    filteredContent = result;
    
    // Update ALL displays
    updateStats();
    renderTop50();
    renderBrowseTable();
    updateAllCharts();
    
    console.log(`🔥 Filtered to ${filteredContent.length} entries`);
}

// ============================================================================
// STATS UPDATE
// ============================================================================

function updateStats() {
    document.getElementById('totalContent').textContent = DATA.content.length.toLocaleString();
    document.getElementById('filteredCount').textContent = filteredContent.length.toLocaleString();
    
    const avgRating = filteredContent.length > 0
        ? (filteredContent.reduce((sum, item) => sum + item.s, 0) / filteredContent.length).toFixed(2)
        : '0.00';
    document.getElementById('avgRating').textContent = avgRating;
}

// ============================================================================
// TOP 50 RANKING
// ============================================================================

function renderTop50() {
    const container = document.getElementById('top50Container');
    
    const top50 = filteredContent.slice(0, 50);
    
    if (top50.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: var(--flame-orange); font-size: 1.5rem;">
                😈 NO CONTENT FOUND WITH CURRENT FILTERS 🔥
            </div>
        `;
        return;
    }
    
    container.innerHTML = top50.map((item, index) => {
        const rank = index + 1;
        const isTop3 = rank <= 3;
        const typeIcon = item.ct === 'anime' ? '📺' : '📚';
        
        return `
            <div class="rank-item" onclick='showDetail(${JSON.stringify(item).replace(/'/g, "&#39;")})'>
                <div class="rank-number ${isTop3 ? 'top3' : ''}">
                    ${rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`}
                </div>
                <div>
                    <div class="rank-title">${item.n}</div>
                    <div style="color: var(--flame-orange); font-size: 0.95rem; margin-top: 0.3rem;">
                        ${typeIcon} ${item.t} • ${item.g.slice(0, 3).join(', ')}
                    </div>
                </div>
                <div class="rank-rating">⭐ ${item.s.toFixed(2)}/10</div>
                <a href="https://www.google.com/search?q=${encodeURIComponent(item.n)}" 
                   target="_blank" 
                   class="google-btn"
                   onclick="event.stopPropagation()">
                    🔍 Google
                </a>
            </div>
        `;
    }).join('');
}

// ============================================================================
// BROWSE TABLE
// ============================================================================

function renderBrowseTable() {
    const tbody = document.getElementById('browseTable');
    
    const display = filteredContent.slice(0, 200);
    
    if (display.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 3rem; color: var(--flame-orange);">
                    😈 NO CONTENT FOUND 🔥
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = display.map(item => {
        const typeIcon = item.ct === 'anime' ? '📺' : '📚';
        const genreDisplay = item.g.slice(0, 5).join(', ') + 
                            (item.g.length > 5 ? ` +${item.g.length - 5}` : '');
        
        return `
            <tr onclick='showDetail(${JSON.stringify(item).replace(/'/g, "&#39;")})'>
                <td><strong>${item.n}</strong></td>
                <td>⭐ ${item.s.toFixed(2)}/10</td>
                <td>${typeIcon} ${item.t}</td>
                <td><small>${genreDisplay}</small></td>
                <td>${item.y || '—'}</td>
                <td>
                    <a href="https://www.google.com/search?q=${encodeURIComponent(item.n)}" 
                       target="_blank" 
                       class="google-btn"
                       onclick="event.stopPropagation()">
                        🔍
                    </a>
                </td>
            </tr>
        `;
    }).join('');
    
    if (filteredContent.length > 200) {
        tbody.innerHTML += `
            <tr style="background: rgba(139, 0, 0, 0.3);">
                <td colspan="6" style="text-align: center; font-style: italic; color: var(--fire-yellow);">
                    Showing top 200 of ${filteredContent.length.toLocaleString()} entries 🔥
                </td>
            </tr>
        `;
    }
}

// ============================================================================
// DETAIL MODAL
// ============================================================================

function showDetail(item) {
    document.getElementById('modal').classList.add('active');
    document.getElementById('modalTitle').textContent = item.n;
    
    const typeIcon = item.ct === 'anime' ? '📺 Anime' : '📚 Manga';
    
    const content = `
        <div style="margin: 2rem 0;">
            <p style="color: var(--bone-white); line-height: 1.8; font-size: 1.2rem;">
                ${item.d}
            </p>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin: 2rem 0;">
            <div>
                <strong style="color: var(--fire-yellow);">Type:</strong><br>
                ${typeIcon} - ${item.t}
            </div>
            <div>
                <strong style="color: var(--fire-yellow);">Rating:</strong><br>
                ⭐ ${item.s.toFixed(2)} / 10.0
            </div>
            <div>
                <strong style="color: var(--fire-yellow);">Year:</strong><br>
                ${item.y || 'Unknown'}
            </div>
            ${item.e ? `
            <div>
                <strong style="color: var(--fire-yellow);">Episodes:</strong><br>
                ${item.e}
            </div>
            ` : ''}
        </div>
        <div style="margin: 2rem 0;">
            <strong style="color: var(--fire-yellow); font-size: 1.3rem;">Genres:</strong><br>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem;">
                ${item.g.map(genre => `
                    <span style="padding: 0.5rem 1rem; background: rgba(139, 0, 0, 0.5); border: 1px solid var(--blood-red); border-radius: 20px;">
                        ${genre}
                    </span>
                `).join('')}
            </div>
        </div>
        <div style="text-align: center; margin-top: 2rem;">
            <a href="https://www.google.com/search?q=${encodeURIComponent(item.n)}" 
               target="_blank" 
               class="google-btn"
               style="padding: 1rem 2rem; font-size: 1.2rem;">
                🔍 Search on Google
            </a>
        </div>
    `;
    
    document.getElementById('modalContent').innerHTML = content;
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

// ============================================================================
// CHARTS
// ============================================================================

let genreChart, comparisonChart, distributionChart, typeChart, scatterChart;

function createGenreChart() {
    const ctx = document.getElementById('genreChart').getContext('2d');
    
    const genreCounts = {};
    filteredContent.forEach(item => {
        item.g.forEach(genre => {
            genreCounts[genre] = (genreCounts[genre] || 0) + 1;
        });
    });
    
    const sorted = Object.entries(genreCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20);
    
    genreChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(([genre]) => genre),
            datasets: [{
                label: 'Count',
                data: sorted.map(([, count]) => count),
                backgroundColor: 'rgba(139, 0, 0, 0.8)',
                borderColor: 'rgba(255, 69, 0, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                },
                x: {
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                }
            },
            plugins: {
                legend: { labels: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } } },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    borderColor: 'rgba(139, 0, 0, 1)',
                    borderWidth: 2,
                    titleFont: { size: 16 },
                    bodyFont: { size: 14 }
                }
            }
        }
    });
}

function createComparisonChart() {
    const ctx = document.getElementById('comparisonChart').getContext('2d');
    
    const counts = {
        anime: 0,
        manga: 0,
        manhwa: 0,
        manhua: 0
    };
    
    const sums = {
        anime: 0,
        manga: 0,
        manhwa: 0,
        manhua: 0
    };
    
    filteredContent.forEach(item => {
        const cat = getContentCategory(item);
        if (counts.hasOwnProperty(cat)) {
            counts[cat]++;
            sums[cat] += item.s;
        }
    });
    
    const avgs = {
        anime: counts.anime > 0 ? sums.anime / counts.anime : 0,
        manga: counts.manga > 0 ? sums.manga / counts.manga : 0,
        manhwa: counts.manhwa > 0 ? sums.manhwa / counts.manhwa : 0,
        manhua: counts.manhua > 0 ? sums.manhua / counts.manhua : 0
    };
    
    comparisonChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Anime', 'Manga', 'Manhwa', 'Manhua'],
            datasets: [
                {
                    label: 'Count',
                    data: [counts.anime, counts.manga, counts.manhwa, counts.manhua],
                    backgroundColor: 'rgba(139, 0, 0, 0.8)',
                    borderColor: 'rgba(255, 69, 0, 1)',
                    borderWidth: 2
                },
                {
                    label: 'Avg Rating',
                    data: [avgs.anime, avgs.manga, avgs.manhwa, avgs.manhua],
                    backgroundColor: 'rgba(255, 69, 0, 0.8)',
                    borderColor: 'rgba(255, 165, 0, 1)',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                },
                x: {
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                }
            },
            plugins: {
                legend: { labels: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } } }
            }
        }
    });
}

function createDistributionChart() {
    const ctx = document.getElementById('distributionChart').getContext('2d');
    
    const bins = [0, 2, 4, 6, 8, 10];
    const counts = bins.map((bin, i) => {
        if (i === bins.length - 1) return 0;
        return filteredContent.filter(item => 
            item.s >= bin && item.s < bins[i + 1]
        ).length;
    }).slice(0, -1);
    
    distributionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['0-2', '2-4', '4-6', '6-8', '8-10'],
            datasets: [{
                label: 'Count',
                data: counts,
                backgroundColor: 'rgba(255, 69, 0, 0.3)',
                borderColor: 'rgba(255, 69, 0, 1)',
                borderWidth: 3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                },
                x: {
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                }
            },
            plugins: {
                legend: { labels: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } } }
            }
        }
    });
}

function createTypeChart() {
    const ctx = document.getElementById('typeChart').getContext('2d');
    
    const typeCounts = {};
    filteredContent.forEach(item => {
        typeCounts[item.t] = (typeCounts[item.t] || 0) + 1;
    });
    
    const types = Object.keys(typeCounts);
    const counts = Object.values(typeCounts);
    
    typeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: types,
            datasets: [{
                data: counts,
                backgroundColor: [
                    'rgba(139, 0, 0, 0.8)',
                    'rgba(255, 69, 0, 0.8)',
                    'rgba(255, 165, 0, 0.8)',
                    'rgba(75, 0, 130, 0.8)',
                    'rgba(220, 20, 60, 0.8)',
                    'rgba(178, 34, 34, 0.8)'
                ],
                borderColor: 'rgba(0, 0, 0, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } }
                }
            }
        }
    });
}

function createScatterChart() {
    const ctx = document.getElementById('scatterChart').getContext('2d');
    
    const data = filteredContent.slice(0, 1000).map(item => ({
        x: item.m || Math.random() * 1000000,
        y: item.s
    }));
    
    scatterChart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Content',
                data: data,
                backgroundColor: 'rgba(255, 69, 0, 0.6)',
                borderColor: 'rgba(139, 0, 0, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: { display: true, text: 'Popularity (Members)', color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } },
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                },
                y: {
                    title: { display: true, text: 'Rating', color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } },
                    ticks: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 14 } },
                    grid: { color: 'rgba(139, 0, 0, 0.2)' }
                }
            },
            plugins: {
                legend: { labels: { color: 'rgba(245, 245, 220, 0.8)', font: { size: 16 } } }
            }
        }
    });
}

function updateAllCharts() {
    if (genreChart) genreChart.destroy();
    if (comparisonChart) comparisonChart.destroy();
    if (distributionChart) distributionChart.destroy();
    if (typeChart) typeChart.destroy();
    if (scatterChart) scatterChart.destroy();
    
    createGenreChart();
    createComparisonChart();
    createDistributionChart();
    createTypeChart();
    createScatterChart();
}

// ============================================================================
// TAB SWITCHING
// ============================================================================

function showTab(tabName) {
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');
}

// ============================================================================
// MODAL CONTROLS
// ============================================================================

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
});

// ============================================================================
// INITIALIZE ON LOAD
// ============================================================================

window.addEventListener('load', loadData);
