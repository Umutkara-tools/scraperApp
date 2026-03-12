let lastData = null;
let htmlMode = false;
let rawFormattedText = ""; 
let currentMatchIndex = -1;

async function fetchData(isFull) {
    const url = document.getElementById('url').value;
    const main_sel = document.getElementById('main_sel').value;
    const title_sel = document.getElementById('title_sel').value;
    const img_sel = document.getElementById('img_sel').value;
    const rating_sel = document.getElementById('rating_sel').value;
    const lang_sel = document.getElementById('lang_sel').value;
    const status = document.getElementById('status');

    if (!url) { status.innerText = "⚠️ Önce bir URL girin!"; return null; }
    if (isFull && !main_sel) { status.innerText = "⚠️ Liste Seçicisi şart!"; return null; }

    status.innerText = "⏳ İstek atılıyor...";
    try {
        const resp = await fetch('/scrape', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, main_sel, title_sel, img_sel, rating_sel, lang_sel })
        });
        const data = await resp.json();
        lastData = data;
        return data;
    } catch (e) {
        status.innerText = "❌ Bağlantı koptu!";
        return null;
    }
}

document.getElementById('scrapeBtn').onclick = async () => {
    const grid = document.getElementById('resultsGrid');
    const data = await fetchData(true);
    if (!data || data.error) return;

    grid.innerHTML = "";
    document.getElementById('status').innerText = `✅ ${data.count} öğe yüklendi.`;
    
    data.results.forEach(item => {
        const ratingBadge = item.rating ? `<div class="badge rating-badge">⭐ ${item.rating}</div>` : '';
        const langBadge = item.lang ? `<div class="badge lang-badge">${item.lang}</div>` : '';
        grid.innerHTML += `
            <div class="card-item">
                ${ratingBadge} ${langBadge}
                <img src="${item.poster || ''}" onerror="this.src='https://via.placeholder.com/150x160?text=Resim+Yok'">
                <div class="card-title">${item.title || 'Seçilmedi'}</div>
            </div>`;
    });
};

document.getElementById('consoleBtn').onclick = async () => {
    if (!lastData) await fetchData(false);
    updateConsole();
    document.getElementById('consoleModal').classList.remove('hidden');
};

document.getElementById('viewHtmlBtn').onclick = function() {
    htmlMode = !htmlMode;
    this.style.color = htmlMode ? "var(--accent)" : "var(--text-dim)";
    document.getElementById('modalTitle').innerText = htmlMode ? "HTML" : "JSON";
    
    const sContainer = document.getElementById('searchContainer');
    if(htmlMode) sContainer.classList.remove('hidden');
    else sContainer.classList.add('hidden');
    
    updateConsole();
};

document.getElementById('searchInput').oninput = function() {
    performSearch(this.value);
};

document.getElementById('searchInput').onkeydown = function(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        if (e.shiftKey) navigateMatch(-1);
        else navigateMatch(1);
    }
};

document.getElementById('prevMatch').onclick = () => navigateMatch(-1);
document.getElementById('nextMatch').onclick = () => navigateMatch(1);

function performSearch(query) {
    const output = document.getElementById('jsonOutput');
    const countDisplay = document.getElementById('searchCount');
    currentMatchIndex = -1;
    
    if (!query) {
        output.textContent = rawFormattedText;
        countDisplay.innerText = "0/0";
        return;
    }

    let safeText = rawFormattedText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const regex = new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    const matches = safeText.match(regex);
    
    if (matches) {
        let count = 0;
        const highlighted = safeText.replace(regex, (match) => {
            return `<mark id="match-${count++}" class="search-highlight" style="background: #334155; color: white; border-radius: 2px;">${match}</mark>`;
        });
        output.innerHTML = highlighted;
        countDisplay.innerText = `0/${matches.length}`;
        navigateMatch(1); 
    } else {
        output.textContent = rawFormattedText;
        countDisplay.innerText = "0/0";
    }
}

function navigateMatch(direction) {
    const countDisplay = document.getElementById('searchCount');
    const matches = document.querySelectorAll('.search-highlight');
    if (matches.length === 0) return;

    if (currentMatchIndex >= 0 && matches[currentMatchIndex]) {
        matches[currentMatchIndex].style.background = "#334155";
    }

    currentMatchIndex += direction;
    if (currentMatchIndex >= matches.length) currentMatchIndex = 0;
    if (currentMatchIndex < 0) currentMatchIndex = matches.length - 1;

    const activeMatch = matches[currentMatchIndex];
    activeMatch.style.background = "#3b82f6";
    activeMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    countDisplay.innerText = `${currentMatchIndex + 1}/${matches.length}`;
}

function updateConsole() {
    const output = document.getElementById('jsonOutput');
    if (!lastData) return;
    
    if (htmlMode && lastData.debug_html) {
        rawFormattedText = "";
        lastData.debug_html.forEach((html, i) => {
            let pretty = html.replace(/>\s+</g, '><').replace(/</g, '\n<').replace(/>/g, '>\n').replace(/\n\s*\n/g, '\n');
            rawFormattedText += `\n/* ITEM ${i+1} */\n${pretty}\n`;
        });
        output.textContent = rawFormattedText;
    } else {
        rawFormattedText = JSON.stringify({ count: lastData.count, results: lastData.results }, null, 4);
        output.textContent = rawFormattedText;
    }
    
    currentMatchIndex = -1;
    document.getElementById('searchInput').value = "";
    document.getElementById('searchCount').innerText = "0/0";
}

document.getElementById('closeModal').onclick = () => {
    document.getElementById('consoleModal').classList.add('hidden');
    document.querySelector('.modal-content').classList.remove('full-screen');
    htmlMode = false;
    document.getElementById('viewHtmlBtn').style.color = "var(--text-dim)";
    document.getElementById('searchContainer').classList.add('hidden');
};

document.getElementById('copyBtn').onclick = () => {
    navigator.clipboard.writeText(rawFormattedText).then(() => {
        const toast = document.createElement('div');
        toast.className = 'copy-success';
        toast.innerText = 'Kopyalandı! ✓';
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2000);
    });
};

document.getElementById('fullScreenBtn').onclick = () => document.querySelector('.modal-content').classList.toggle('full-screen');

