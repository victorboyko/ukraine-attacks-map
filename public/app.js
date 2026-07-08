// Ukraine War Monitor - Map and Data Flow Script (with Internationalization)

// State management
let currentMode = 'live'; // 'live' or 'demo'
let currentLang = 'en'; // 'en' or 'uk'
let allAttacks = [];
let filteredAttacks = [];
let activeAttackId = null;
let map = null;
let markerLayerGroup = null;
const mapMarkers = {}; // Keep track of marker instances by attack ID

// Geocoding and translation dictionary for Ukrainian locations
const LOCATION_TRANSLATIONS = {
    'Kyiv': 'Київ',
    'Kyiv Oblast': 'Київська область',
    'Kharkiv': 'Харків',
    'Kharkiv Oblast': 'Харківська область',
    'Odesa': 'Одеса',
    'Odesa Oblast': 'Одеська область',
    'Dnipro': 'Дніпро',
    'Dnipropetrovsk': 'Дніпропетровська область',
    'Dnipropetrovsk Oblast': 'Дніпропетровська область',
    'Kryvyi Rih': 'Кривий Ріг',
    'Nikopol': 'Нікополь',
    'Zaporizhzhia': 'Запоріжжя',
    'Zaporizhzhia Oblast': 'Запорізька область',
    'Kherson': 'Херсон',
    'Kherson Oblast': 'Херсонська область',
    'Mykolaiv': 'Миколаїв',
    'Mykolaiv Oblast': 'Миколаївська область',
    'Ochakiv': 'Очаків',
    'Sumy': 'Суми',
    'Sumy Oblast': 'Сумська область',
    'Chernihiv': 'Чернігів',
    'Chernihiv Oblast': 'Чернігівська область',
    'Poltava': 'Полтава',
    'Poltava Oblast': 'Полтавська область',
    'Kremenchuk': 'Кременчук',
    'Lviv': 'Львів',
    'Lviv Oblast': 'Львівська область',
    'Donetsk': 'Донецьк',
    'Donetsk Oblast': 'Донецька область',
    'Kramatorsk': 'Краматорськ',
    'Pokrovsk': 'Покровськ',
    'Sloviansk': 'Слов\'янськ',
    'Luhansk': 'Луганськ',
    'Luhansk Oblast': 'Луганська область',
    'Kupiansk': 'Куп\'янськ',
    'Chuhuiv': 'Чугуїв',
    'Vinnytsia': 'Вінниця',
    'Vinnytsia Oblast': 'Вінницька область',
    'Zhytomyr': 'Житомир',
    'Zhytomyr Oblast': 'Житомирська область',
    'Kirovohrad': 'Кіровоградська область',
    'Kirovohrad Oblast': 'Кіровоградська область',
    'Kropyvnytskyi': 'Кропивницький',
    'Khmelnytskyi': 'Хмельницький',
    'Khmelnytskyi Oblast': 'Хмельницька область',
    'Ternopil': 'Тернопіль',
    'Ternopil Oblast': 'Тернопільська область',
    'Rivne': 'Рівне',
    'Rivne Oblast': 'Рівненська область',
    'Volyn': 'Волинь',
    'Volyn Oblast': 'Волинська область',
    'Lutsk': 'Луцьк',
    'Zakarpattia': 'Закарпаття',
    'Zakarpattia Oblast': 'Закарпатська область',
    'Uzhhorod': 'Ужгород',
    'Ivano-Frankivsk': 'Івано-Франківськ',
    'Ivano-Frankivsk Oblast': 'Івано-Франківська область',
    'Cherkasy': 'Черкаси',
    'Cherkasy Oblast': 'Черкаська область',
    'Uman': 'Умань',
    'Chernivtsi': 'Чернівці',
    'Chernivtsi Oblast': 'Чернівецька область',
    'Snihurivka': 'Снігурівка',
    'Beryslav': 'Берислав',
    'Vovchansk': 'Вовчанськ',
    'Marganets': 'Марганець',
}

// UI text dictionaries
const UI_TRANSLATIONS = {
    'en': {
        'logo-title': 'UKRAINE WAR MONITOR',
        'logo-subtitle': 'Russian Attacks Tracker & Casualties Map',
        'timeframe': 'Last 24 Hours',
        'live-feed': 'Live Feed',
        'demo-data': 'Demo Data',
        'sync-connected': 'Connected to Live RSS Feed',
        'sync-offline': 'Offline - Failed to parse RSS feed',
        'sync-demo': 'Viewing Preloaded Historical Data',
        'sync-empty': 'Live Feed: No attacks reported in last 24h',
        'sync-failed-demo': 'Live Feed failed. Loaded Demo data.',
        'stat-attacks': 'Attacks Logged',
        'stat-deceased': 'Deceased',
        'stat-wounded': 'Wounded',
        'search-placeholder': 'Search by city or region...',
        'filter-label': 'Min Casualties:',
        'filter-all': 'All Incidents',
        'filter-1': 'At least 1 Casualty',
        'filter-5': '5+ Casualties',
        'filter-10': '10+ Casualties',
        'recent-incidents': 'Recent Incidents',
        'loading': 'Loading attack data...',
        'empty-state': 'No attacks matching the search filters found within the last 24 hours.',
        'ticker-waiting': 'Waiting for news feed...',
        'ticker-empty': 'No strikes recorded in the selected filters.',
        'ticker-label': 'LATEST REPORT:',
        'footer-scraped': 'Data scraped in real-time from <a href="https://www.pravda.com.ua/eng/" target="_blank" rel="noopener">Ukrainska Pravda English</a>.',
        'footer-legal': 'For informational purposes only.',
        'map-overlay-title': 'TERRITORY OF UKRAINE',
        'read-story': 'Read Story',
        'killed-badge': 'Killed',
        'deceased-badge': 'Deceased',
        'wounded-badge': 'Wounded',
        'no-casualties-badge': 'No Casualties',
        'hours-ago': 'h ago'
    },
    'uk': {
        'logo-title': 'МОНІТОР ВІЙНИ',
        'logo-subtitle': 'Трекер російських атак та карта втрат',
        'timeframe': 'Останні 24 години',
        'live-feed': 'Наживо',
        'demo-data': 'Demo-дані',
        'sync-connected': 'Підключено до стрічки новин',
        'sync-offline': 'Поза мережею - Помилка стрічки новин',
        'sync-demo': 'Перегляд демонстраційних даних',
        'sync-empty': 'Наживо: Немає повідомлень за 24 год.',
        'sync-failed-demo': 'Помилка стрічки. Завантажено демо-дані.',
        'stat-attacks': 'Зафіксовано атак',
        'stat-deceased': 'Загиблі',
        'stat-wounded': 'Поранені',
        'search-placeholder': 'Пошук за містом чи регіоном...',
        'filter-label': 'Мін. жертв:',
        'filter-all': 'Всі події',
        'filter-1': 'Щонайменше 1 жертва',
        'filter-5': '5+ жертв',
        'filter-10': '10+ жертв',
        'recent-incidents': 'Останні події',
        'loading': 'Завантаження даних...',
        'empty-state': 'Не знайдено подій за останні 24 години, які б відповідали фільтрам.',
        'ticker-waiting': 'Очікування новин...',
        'ticker-empty': 'Немає подій за вибраними фільтрами.',
        'ticker-label': 'ОСТАННЄ ПОВІДОМЛЕННЯ:',
        'footer-scraped': 'Дані збираються в реальному часі з <a href="https://www.pravda.com.ua/eng/" target="_blank" rel="noopener">Української Правди</a>.',
        'footer-legal': 'Тільки для ознайомлення.',
        'map-overlay-title': 'ТЕРИТОРІЯ УКРАЇНИ',
        'read-story': 'Читати новину',
        'killed-badge': 'Загинуло',
        'deceased-badge': 'Загиблі',
        'wounded-badge': 'Поранені',
        'no-casualties-badge': 'Без жертв',
        'hours-ago': 'год. тому'
    }
};

// Helper for localization
function getLocalizedLocation(locationName) {
    if (currentLang === 'uk') {
        return LOCATION_TRANSLATIONS[locationName] || locationName;
    }
    return locationName;
}

// Demo data for fallback or user exploration
const DEMO_ATTACKS = [
    {
        id: "demo-1",
        title: "Two people killed, six injured in Russian missile attack on Odesa port infrastructure",
        description: "Russian forces launched a ballistic missile attack on the port infrastructure of Odesa. A civilian vessel flying the flag of Palau was damaged, killing two port workers and injuring six others.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/8043126/",
        pubDate: "Wed, 08 Jul 2026 19:40:00 +0300",
        hours_ago: 1.5,
        location: "Odesa",
        lat: 46.4825,
        lng: 30.7233,
        killed: 2,
        injured: 6
    },
    {
        id: "demo-2",
        title: "Russian overnight strike on petrol station in Kharkiv leaves one injured",
        description: "A Russian guided aerial bomb struck a petrol station in Kharkiv's Shevchenkivskyi district. One employee was injured and taken to hospital; significant structural damage was reported.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/8043133/",
        pubDate: "Wed, 08 Jul 2026 18:20:00 +0300",
        hours_ago: 2.8,
        location: "Kharkiv",
        lat: 49.9935,
        lng: 36.2304,
        killed: 0,
        injured: 1
    },
    {
        id: "demo-3",
        title: "Four people injured in Russian drone attacks on Nikopol, Dnipropetrovsk Oblast",
        description: "Russian forces targeted Nikopol using kamikaze drones and heavy artillery. Four civilians were wounded, and multiple private houses, outbuildings, and power lines were damaged.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/8043123/",
        pubDate: "Wed, 08 Jul 2026 17:35:00 +0300",
        hours_ago: 3.5,
        location: "Nikopol",
        lat: 47.5675,
        lng: 34.3983,
        killed: 0,
        injured: 4
    },
    {
        id: "demo-4",
        title: "One civilian killed, two injured in Russian shelling of Kupiansk",
        description: "Russian artillery shells hit a residential neighborhood in Kupiansk, Kharkiv Oblast. A 62-year-old man was killed in his yard, and two other residents were wounded.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/8043085/",
        pubDate: "Wed, 08 Jul 2026 12:15:00 +0300",
        hours_ago: 8.8,
        location: "Kupiansk",
        lat: 49.7114,
        lng: 37.6169,
        killed: 1,
        injured: 2
    },
    {
        id: "demo-5",
        title: "Russian guided bomb attack on Zaporizhzhia outskirts damages residential block",
        description: "Russian tactical aircraft launched three guided bombs at the Zaporizhzhia district. A residential building was hit, injuring two residents and triggering a localized fire.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/09:05:00/",
        pubDate: "Wed, 08 Jul 2026 09:05:00 +0300",
        hours_ago: 12.0,
        location: "Zaporizhzhia",
        lat: 47.8388,
        lng: 35.1396,
        killed: 0,
        injured: 2
    },
    {
        id: "demo-6",
        title: "Kyiv drone attacks repelled by air defences, falling debris kills one",
        description: "Air defence forces shot down over 15 Shahed drones over Kyiv Oblast. However, falling debris in the Desnianskyi district struck a civilian vehicle, causing one fatality and injuring three others.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/04:12:00/",
        pubDate: "Wed, 08 Jul 2026 04:12:00 +0300",
        hours_ago: 16.9,
        location: "Kyiv",
        lat: 50.4501,
        lng: 30.5234,
        killed: 1,
        injured: 3
    },
    {
        id: "demo-7",
        title: "Russian artillery strikes Snihurivka in Mykolaiv Oblast, damaging agricultural plant",
        description: "Heavy shelling targeted the Snihurivka community, destroying agricultural machinery and storage sheds. No casualties were reported.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/08/01:30:00/",
        pubDate: "Wed, 08 Jul 2026 01:30:00 +0300",
        hours_ago: 19.6,
        location: "Snihurivka",
        lat: 47.0694,
        lng: 32.8094,
        killed: 0,
        injured: 0
    },
    {
        id: "demo-8",
        title: "Guided aerial bombs strike Beryslav, civilian building destroyed",
        description: "Russian forces hit Beryslav, Kherson Oblast, with guided aerial bombs. A administrative building was completely flattened, and adjacent apartments suffered broken windows. Fortunately, no residents were present.",
        link: "https://www.pravda.com.ua/eng/news/2026/07/07/23:45:00/",
        pubDate: "Tue, 07 Jul 2026 23:45:00 +0300",
        hours_ago: 21.3,
        location: "Beryslav",
        lat: 46.8407,
        lng: 33.4267,
        killed: 0,
        injured: 0
    }
];

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    initLanguage();
    initMap();
    initEventListeners();
    fetchData();
});

// Setup translation values
function initLanguage() {
    const savedLang = localStorage.getItem('lang');
    if (savedLang && (savedLang === 'en' || savedLang === 'uk')) {
        currentLang = savedLang;
    } else {
        const userLang = navigator.language || navigator.userLanguage;
        currentLang = userLang.toLowerCase().startsWith('uk') ? 'uk' : 'en';
    }
    
    // Set UI to localized text
    setLanguage(currentLang);
}

// Set language implementation
function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('lang', lang);
    
    // Update button active state
    document.getElementById('btn-lang-en').classList.toggle('active', lang === 'en');
    document.getElementById('btn-lang-uk').classList.toggle('active', lang === 'uk');
    
    // Update elements with data-i18n
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (UI_TRANSLATIONS[lang][key]) {
            if (key === 'footer-scraped') {
                el.innerHTML = UI_TRANSLATIONS[lang][key];
            } else {
                el.textContent = UI_TRANSLATIONS[lang][key];
            }
        }
    });

    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (UI_TRANSLATIONS[lang][key]) {
            el.setAttribute('placeholder', UI_TRANSLATIONS[lang][key]);
        }
    });

    // Sync status updates
    updateSyncText();
    
    // Re-render layout elements
    if (allAttacks.length > 0) {
        applyFilters();
    }
}

// Update status text on sidebar
function updateSyncText() {
    const syncText = document.getElementById('sync-text');
    const syncIndicator = document.getElementById('sync-indicator');
    if (!syncText) return;
    
    if (currentMode === 'demo') {
        syncText.textContent = UI_TRANSLATIONS[currentLang]['sync-demo'];
    } else {
        if (syncIndicator.classList.contains('red')) {
            syncText.textContent = UI_TRANSLATIONS[currentLang]['sync-offline'];
        } else if (allAttacks.length === 0) {
            syncText.textContent = UI_TRANSLATIONS[currentLang]['sync-empty'];
        } else {
            syncText.textContent = UI_TRANSLATIONS[currentLang]['sync-connected'];
        }
    }
}

// Initialize Leaflet Map
function initMap() {
    map = L.map('map', {
        zoomControl: false,
        attributionControl: true,
        minZoom: 5,
        maxZoom: 11
    }).setView([48.3794, 31.1656], 6);

    L.control.zoom({
        position: 'topright'
    }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    markerLayerGroup = L.layerGroup().addTo(map);
}

// Set up UI listeners
function initEventListeners() {
    const btnLive = document.getElementById('btn-live');
    const btnDemo = document.getElementById('btn-demo');
    const btnRefresh = document.getElementById('btn-refresh');
    const searchInput = document.getElementById('search-input');
    const casualtyFilter = document.getElementById('casualty-filter');
    const btnLangEn = document.getElementById('btn-lang-en');
    const btnLangUk = document.getElementById('btn-lang-uk');

    // Language buttons
    btnLangEn.addEventListener('click', () => setLanguage('en'));
    btnLangUk.addEventListener('click', () => setLanguage('uk'));

    // Live Mode Toggle
    btnLive.addEventListener('click', () => {
        if (currentMode !== 'live') {
            currentMode = 'live';
            btnLive.classList.add('active');
            btnDemo.classList.remove('active');
            
            const syncInd = document.getElementById('sync-indicator');
            syncInd.className = 'status-dot green';
            updateSyncText();
            
            fetchData();
        }
    });

    // Demo Mode Toggle
    btnDemo.addEventListener('click', () => {
        if (currentMode !== 'demo') {
            currentMode = 'demo';
            btnDemo.classList.add('active');
            btnLive.classList.remove('active');
            
            const syncInd = document.getElementById('sync-indicator');
            syncInd.className = 'status-dot orange';
            updateSyncText();
            
            loadDemoData();
        }
    });

    // Refresh Action
    btnRefresh.addEventListener('click', () => {
        if (currentMode === 'live') {
            fetchData();
        } else {
            loadDemoData();
        }
    });

    // Filters
    searchInput.addEventListener('input', applyFilters);
    casualtyFilter.addEventListener('change', applyFilters);
}

// Fetch data from backend API
function fetchData() {
    showLoading(true);
    
    const refreshIcon = document.getElementById('refresh-icon');
    refreshIcon.classList.add('fa-spin');

    fetch('/api/attacks')
        .then(response => {
            if (!response.ok) {
                throw new Error('API server error');
            }
            return response.json();
        })
        .then(data => {
            if (data.status === 'success') {
                allAttacks = data.attacks;
                
                const syncInd = document.getElementById('sync-indicator');
                syncInd.className = 'status-dot green';
                updateSyncText();
                
                applyFilters();
            } else {
                throw new Error(data.message || 'Unknown API error');
            }
        })
        .catch(err => {
            console.error('Error fetching live data:', err);
            
            const syncInd = document.getElementById('sync-indicator');
            syncInd.className = 'status-dot red';
            updateSyncText();
            
            // Fallback to demo data if we have nothing displayed
            if (allAttacks.length === 0) {
                currentMode = 'demo';
                document.getElementById('btn-live').classList.remove('active');
                document.getElementById('btn-demo').classList.add('active');
                syncInd.className = 'status-dot orange';
                updateSyncText();
                loadDemoData();
            }
        })
        .finally(() => {
            showLoading(false);
            refreshIcon.classList.remove('fa-spin');
        });
}

// Load Demo dataset
function loadDemoData() {
    showLoading(true);
    allAttacks = [...DEMO_ATTACKS];
    setTimeout(() => {
        applyFilters();
        showLoading(false);
    }, 400);
}

// Filter logic
function applyFilters() {
    const searchText = document.getElementById('search-input').value.toLowerCase().trim();
    const minCasualties = parseInt(document.getElementById('casualty-filter').value, 10);

    filteredAttacks = allAttacks.filter(attack => {
        const localizedLoc = getLocalizedLocation(attack.location).toLowerCase();
        const matchesSearch = localizedLoc.includes(searchText) || 
                              attack.title.toLowerCase().includes(searchText);
        
        const totalCasualties = attack.killed + attack.injured;
        const matchesCasualties = totalCasualties >= minCasualties;

        return matchesSearch && matchesCasualties;
    });

    filteredAttacks.sort((a, b) => a.hours_ago - b.hours_ago);

    updateStats();
    renderMapMarkers();
    renderFeedList();
    updateTicker();
}

// Update counters
function updateStats() {
    const totalAttacks = filteredAttacks.length;
    const totalDeceased = filteredAttacks.reduce((sum, item) => sum + item.killed, 0);
    const totalWounded = filteredAttacks.reduce((sum, item) => sum + item.injured, 0);

    animateCounter('stat-attacks-val', totalAttacks);
    animateCounter('stat-deceased-val', totalDeceased);
    animateCounter('stat-wounded-val', totalWounded);
}

// Count animation helper
function animateCounter(id, targetValue) {
    const el = document.getElementById(id);
    if (!el) return;
    
    const startValue = parseInt(el.innerText, 10) || 0;
    if (startValue === targetValue) return;

    const duration = 600;
    const startTime = performance.now();

    function updateCounter(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = progress * (2 - progress);
        const currentValue = Math.floor(startValue + (targetValue - startValue) * easeProgress);
        
        el.innerText = currentValue;

        if (progress < 1) {
            requestAnimationFrame(updateCounter);
        } else {
            el.innerText = targetValue;
        }
    }

    requestAnimationFrame(updateCounter);
}

// Render dynamic map markers
function renderMapMarkers() {
    markerLayerGroup.clearLayers();
    Object.keys(mapMarkers).forEach(key => delete mapMarkers[key]);

    filteredAttacks.forEach(attack => {
        const hasDeceased = attack.killed > 0;
        const hasCasualties = (attack.killed + attack.injured) > 0;
        
        let markerClass = 'pulsing-marker-icon ';
        let markerColor = '#3b82f6';
        
        if (hasDeceased) {
            markerClass += 'danger';
            markerColor = '#ef4444';
        } else if (hasCasualties) {
            markerClass += 'warning';
            markerColor = '#f97316';
        } else {
            markerClass += 'info';
        }

        const total = attack.killed + attack.injured;
        const size = Math.min(Math.max(16, 16 + (total * 2.5)), 45);

        const customIcon = L.divIcon({
            html: `<div class="${markerClass}" style="width: ${size}px; height: ${size}px; background-color: ${markerColor};"></div>`,
            className: '',
            iconSize: [size, size],
            iconAnchor: [size/2, size/2]
        });

        const marker = L.marker([attack.lat, attack.lng], { icon: customIcon });

        // Glassmorphic popup content
        const popupContent = `
            <div class="custom-popup">
                <div class="popup-location">
                    <i class="fa-solid fa-location-dot"></i>
                    <span>${getLocalizedLocation(attack.location)}</span>
                </div>
                <div class="popup-desc">${attack.title}</div>
                <div class="popup-stats">
                    ${attack.killed > 0 ? `<span class="badge deceased"><i class="fa-solid fa-skull"></i> ${attack.killed} ${UI_TRANSLATIONS[currentLang]['killed-badge']}</span>` : ''}
                    ${attack.injured > 0 ? `<span class="badge wounded"><i class="fa-solid fa-briefcase-medical"></i> ${attack.injured} ${UI_TRANSLATIONS[currentLang]['wounded-badge']}</span>` : ''}
                    ${attack.killed === 0 && attack.injured === 0 ? `<span class="badge no-casualties"><i class="fa-solid fa-check"></i> ${UI_TRANSLATIONS[currentLang]['no-casualties-badge']}</span>` : ''}
                </div>
                <div class="popup-footer">
                    <span class="popup-time">${attack.hours_ago} ${UI_TRANSLATIONS[currentLang]['hours-ago']}</span>
                    <a href="${attack.link}" target="_blank" rel="noopener" class="popup-link">
                        ${UI_TRANSLATIONS[currentLang]['read-story']} <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
            </div>
        `;

        marker.bindPopup(popupContent, {
            closeButton: true,
            offset: L.point(0, -size/4)
        });

        marker.on('click', () => {
            highlightIncidentCard(attack.id);
        });

        markerLayerGroup.addLayer(marker);
        mapMarkers[attack.id] = marker;
    });
}

// Render list of incidents in the sidebar
function renderFeedList() {
    const listContainer = document.getElementById('attack-list');
    listContainer.innerHTML = '';

    if (filteredAttacks.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-circle-exclamation"></i>
                <p>${UI_TRANSLATIONS[currentLang]['empty-state']}</p>
            </div>
        `;
        return;
    }

    filteredAttacks.forEach(attack => {
        const card = document.createElement('div');
        card.className = `incident-card ${activeAttackId === attack.id ? 'active' : ''}`;
        card.id = `card-${attack.id}`;

        const totalCasualties = attack.killed + attack.injured;

        card.innerHTML = `
            <div class="card-top">
                <span class="card-location">
                    <i class="fa-solid fa-location-crosshairs"></i>
                    ${getLocalizedLocation(attack.location)}
                </span>
                <span class="card-time">${attack.hours_ago} ${UI_TRANSLATIONS[currentLang]['hours-ago']}</span>
            </div>
            <div class="card-title">${attack.title}</div>
            <div class="card-badges">
                ${attack.killed > 0 ? `<span class="badge deceased"><i class="fa-solid fa-skull"></i> ${attack.killed} ${UI_TRANSLATIONS[currentLang]['deceased-badge']}</span>` : ''}
                ${attack.injured > 0 ? `<span class="badge wounded"><i class="fa-solid fa-briefcase-medical"></i> ${attack.injured} ${UI_TRANSLATIONS[currentLang]['wounded-badge']}</span>` : ''}
                ${totalCasualties === 0 ? `<span class="badge no-casualties">${UI_TRANSLATIONS[currentLang]['no-casualties-badge']}</span>` : ''}
            </div>
        `;

        card.addEventListener('click', () => {
            focusAttackIncident(attack);
        });

        listContainer.appendChild(card);
    });
}

// Focus camera and open popup
function focusAttackIncident(attack) {
    activeAttackId = attack.id;
    
    document.querySelectorAll('.incident-card').forEach(c => c.classList.remove('active'));
    const selectedCard = document.getElementById(`card-${attack.id}`);
    if (selectedCard) {
        selectedCard.classList.add('active');
        selectedCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    map.flyTo([attack.lat, attack.lng], 8.5, {
        animate: true,
        duration: 1.2
    });

    const marker = mapMarkers[attack.id];
    if (marker) {
        setTimeout(() => {
            marker.openPopup();
        }, 1200);
    }
}

// Highlight sidebar card
function highlightIncidentCard(id) {
    activeAttackId = id;
    document.querySelectorAll('.incident-card').forEach(c => c.classList.remove('active'));
    
    const card = document.getElementById(`card-${id}`);
    if (card) {
        card.classList.add('active');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// Update ticker at top
function updateTicker() {
    const ticker = document.getElementById('ticker-text');
    if (filteredAttacks.length === 0) {
        ticker.innerText = UI_TRANSLATIONS[currentLang]['ticker-empty'];
        return;
    }

    const reports = filteredAttacks.map(item => {
        let text = `[${getLocalizedLocation(item.location)} - ${item.hours_ago} ${UI_TRANSLATIONS[currentLang]['hours-ago']}] ${item.title}`;
        if (item.killed > 0 || item.injured > 0) {
            const killedText = currentLang === 'uk' ? 'загинуло' : 'killed';
            const woundedText = currentLang === 'uk' ? 'поранено' : 'wounded';
            text += ` (${item.killed} ${killedText}, ${item.injured} ${woundedText})`;
        }
        return text;
    });

    ticker.innerText = reports.join('   •   ');
}

// Show loader
function showLoading(isLoading) {
    const listContainer = document.getElementById('attack-list');
    if (isLoading) {
        listContainer.innerHTML = `
            <div class="loading-state">
                <i class="fa-solid fa-circle-notch fa-spin"></i>
                <p data-i18n="loading">${UI_TRANSLATIONS[currentLang]['loading']}</p>
            </div>
        `;
    }
}
