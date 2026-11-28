const sheetURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSztBiOrLFMqZs_7g2TGdM1UxlnKoTbO7WtaQdFiODdqNe9YcVWr_rZx7ojWIqTKzychK_i1DohWD1w/pub?output=csv&gid=284553090";

function isValidHttpUrl(string) {
    try {
        const url = new URL(string);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch (_) {
        return false;
    }
}

function formatImageUrl(url) {
    if (!url) return "";

    const trimmedUrl = url.trim();
    const driveMatch = trimmedUrl.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/);

    if (driveMatch && driveMatch[1]) {
        return `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w400`;
    }

    return trimmedUrl;
}

async function fetchSheetData() {
    try {
        const response = await fetch(sheetURL);
        if (!response.ok) {
            throw new Error(`Erreur HTTP : ${response.status}`);
        }

        const csvText = await response.text();
        return parseCSV(csvText);
    } catch (error) {
        console.error("Erreur lors de la récupération des données :", error);
        return [];
    }
}

function parseCSV(csv) {
    const lines = csv.split(/\r?\n/);
    const result = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
            .map(col => col.replace(/^"|"$/g, '').trim());

        if (columns.length >= 5) {
            const numberMatch = columns[2].match(/(\d+)$/);
            const number = numberMatch ? parseInt(numberMatch[1], 10) : 0;

            result.push({
                date: columns[0],
                year: columns[1],
                number: number,
                link: columns[3],
                image: formatImageUrl(columns[4])
            });
        }
    }
    return result;
}

function renderCaroussel(data) {
    const container = document.querySelector(".carroussel-elements");
    if (!container) return;

    container.innerHTML = "";

    if (!data.length) {
        const message = document.createElement("p");
        message.textContent = "Aucun numéro disponible pour le moment.";
        container.appendChild(message);
        return;
    }

    const fragment = document.createDocumentFragment();

    data.forEach(item => {
        if (!isValidHttpUrl(item.link)) return;

        const card = document.createElement("a");
        card.href = item.link;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.className = "card-magazine";

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "card-magazine-image";

        const img = document.createElement("img");
        img.src = item.image;
        img.alt = `Numéro ${item.number}`;
        img.loading = "lazy";
        img.onerror = function () {
            this.onerror = null;
            this.src = `https://placehold.co/165x230/aabbcc/ffffff?text=n°${item.number}`;
        };

        const caption = document.createElement("p");
        caption.textContent = `${item.date} ${item.year}`;

        imgWrapper.appendChild(img);
        card.appendChild(imgWrapper);
        card.appendChild(caption);
        fragment.appendChild(card);
    });

    container.appendChild(fragment);
}

async function initCaroussel() {
    const data = await fetchSheetData();
    const validSortedData = data
        .filter(item => item.link && item.image)
        .sort((a, b) => b.number - a.number);

    renderCaroussel(validSortedData);
}

initCaroussel();