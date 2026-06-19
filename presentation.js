document.addEventListener('DOMContentLoaded', () => {
    // Mobile navigation toggle
    const mobileNavToggle = document.getElementById('mobileNavToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuLinks = mobileMenu.querySelectorAll('a');

    mobileNavToggle.addEventListener('click', () => {
        mobileNavToggle.classList.toggle('active');
        mobileMenu.classList.toggle('active');
    });

    mobileMenuLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileNavToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
        });
    });

    // Header scroll background effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(5, 5, 10, 0.96)';
            navbar.style.padding = '0.9rem 5%';
        } else {
            navbar.style.background = 'rgba(5, 5, 10, 0.85)';
            navbar.style.padding = '1.25rem 5%';
        }
    });

    // Lightbox modal logic for screenshots
    const lightbox = document.getElementById('lightbox');
    const lightboxClose = document.getElementById('lightboxClose');
    const lightboxLabel = document.getElementById('lightboxLabel');
    const lightboxIcon = document.getElementById('lightboxIcon');
    const lightboxImage = document.getElementById('lightboxImage');
    const lightboxPlaceholder = document.getElementById('lightboxPlaceholder');
    const galleryCards = document.querySelectorAll('.gallery-card');

    // FontAwesome icons matching each screenshot type
    const iconsMap = {
        'Main Menu': 'fa-solid fa-bars',
        '2D Race': 'fa-solid fa-road',
        '2D Drift': 'fa-solid fa-angles-right',
        '3D Race': 'fa-solid fa-cubes',
        '3D Drift': 'fa-solid fa-gauge',
        'Car Selection': 'fa-solid fa-car-rear',
        'Track Selection': 'fa-solid fa-map',
        'Results Screen': 'fa-solid fa-ranking-star'
    };

    galleryCards.forEach(card => {
        card.addEventListener('click', () => {
            const name = card.getAttribute('data-screenshot');
            const imgSrc = card.getAttribute('data-src'); // Used if user provides custom screenshot later

            lightboxLabel.textContent = name;
            
            if (imgSrc) {
                // Show real image
                lightboxImage.src = imgSrc;
                lightboxImage.style.display = 'block';
                lightboxPlaceholder.style.display = 'none';
            } else {
                // Show cyberpunk placeholder with appropriate icon
                lightboxImage.style.display = 'none';
                lightboxPlaceholder.style.display = 'flex';
                
                // Update icon dynamically
                if (iconsMap[name]) {
                    lightboxIcon.className = iconsMap[name];
                } else {
                    lightboxIcon.className = 'fa-solid fa-gamepad';
                }
            }

            lightbox.classList.add('active');
        });
    });

    lightboxClose.addEventListener('click', () => {
        lightbox.classList.remove('active');
    });

    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) {
            lightbox.classList.remove('active');
        }
    });

    // Add keyboard interaction for closing lightbox (ESC key)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightbox.classList.contains('active')) {
            lightbox.classList.remove('active');
        }
    });

    // Leaderboard display logic
    function formatTime(ms) {
        if (ms <= 0) return "00:00.00";
        const minutes = Math.floor(ms / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        const centiseconds = Math.floor((ms % 1000) / 10);
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
    }

    function capitalize(str) {
        return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
    }

    function getRankBadge(rank) {
        if (rank === 1) return `<span class="rank-badge rank-1">1</span>`;
        if (rank === 2) return `<span class="rank-badge rank-2">2</span>`;
        if (rank === 3) return `<span class="rank-badge rank-3">3</span>`;
        return `<span class="rank-badge rank-other">${rank}</span>`;
    }

    function populateLeaderboard(graphics, mode, tbodyId) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;

        const key = `miniracer_leaderboard_${graphics}_${mode}`;
        const data = localStorage.getItem(key);
        let records = [];

        try {
            records = data ? JSON.parse(data) : [];
        } catch (e) {
            console.error("Error parsing leaderboard data", e);
            records = [];
        }

        tbody.innerHTML = '';

        if (records.length === 0) {
            tbody.innerHTML = `<tr class="leaderboard-empty"><td colspan="6">No scores yet.</td></tr>`;
            return;
        }

        // Display top 10
        const top10 = records.slice(0, 10);
        top10.forEach((record, index) => {
            const row = document.createElement('tr');
            
            const rankTd = document.createElement('td');
            rankTd.innerHTML = getRankBadge(index + 1);
            row.appendChild(rankTd);

            const nameTd = document.createElement('td');
            nameTd.textContent = record.name;
            row.appendChild(nameTd);

            const trackTd = document.createElement('td');
            trackTd.textContent = capitalize(record.track || 'Default');
            row.appendChild(trackTd);

            const carTd = document.createElement('td');
            carTd.textContent = capitalize(record.car || 'Default');
            row.appendChild(carTd);

            const valueTd = document.createElement('td');
            if (mode === 'race') {
                valueTd.innerHTML = `<span style="color: var(--neon-cyan); font-weight: bold;">${formatTime(record.value)}</span>`;
            } else {
                valueTd.innerHTML = `<span style="color: var(--neon-pink); font-weight: bold;">${Number(record.value).toLocaleString()}</span>`;
            }
            row.appendChild(valueTd);

            const dateTd = document.createElement('td');
            dateTd.textContent = record.date || '';
            row.appendChild(dateTd);

            tbody.appendChild(row);
        });
    }

    // Populate function
    function refreshPresentationLeaderboards() {
        populateLeaderboard('2d', 'race', 'leaderboard-2d-race-body');
        populateLeaderboard('2d', 'drift', 'leaderboard-2d-drift-body');
        populateLeaderboard('3d', 'race', 'leaderboard-3d-race-body');
        populateLeaderboard('3d', 'drift', 'leaderboard-3d-drift-body');
    }

    // Populate on DOMContentLoaded
    refreshPresentationLeaderboards();

    // Also populate on window fully loaded
    window.addEventListener('load', refreshPresentationLeaderboards);

    // Refresh when clicking the Leaderboard nav links
    document.querySelectorAll('a[href="#leaderboard"]').forEach(link => {
        link.addEventListener('click', () => {
            refreshPresentationLeaderboards();
        });
    });
});
