const sheetURL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSztBiOrLFMqZs_7g2TGdM1UxlnKoTbO7WtaQdFiODdqNe9YcVWr_rZx7ojWIqTKzychK_i1DohWD1w/pub?output=csv&gid=284553090";

async function fetchSheetData() {
    try {
        // Appel direct sans proxy (Google gère déjà le CORS et l'UTF-8)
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
    // Gère les retours à la ligne Windows (\r\n) et Unix (\n)
    const lines = csv.split(/\r?\n/);
    const result = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Regex qui découpe par virgule SAUF à l'intérieur des guillemets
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
                image: columns[4]
            });
        }
    }
    return result;
}

function renderCaroussel(data) {
    const container = document.querySelector(".carroussel-elements");
    if (!container) return;

    container.innerHTML = "";
    const fragment = document.createDocumentFragment(); // Optimise les performances DOM

    data.forEach(item => {
        const card = document.createElement("a");
        card.href = item.link;
        card.className = "card-magazine";

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "card-magazine-image";

        const img = document.createElement("img");
        img.src = item.image;
        img.alt = `Numéro ${item.number}`;
        img.loading = "lazy"; // Chargement différé pour la performance
        img.onerror = function() {
            this.onerror = null;
            this.src = `https://placehold.co/165x230/aabbcc/ffffff?text=n°${item.number}`;
        };

        const caption = document.createElement("p");
        caption.textContent = `${item.date} ${item.year}`; // Sécurisé contre le XSS

        imgWrapper.appendChild(img);
        card.appendChild(imgWrapper);
        card.appendChild(caption);
        fragment.appendChild(card);
    });

    container.appendChild(fragment);
}

// Exécution
fetchSheetData().then(data => {
    const validSortedData = data
        .filter(item => item.link && item.image)
        .sort((a, b) => b.number - a.number); // Tri décroissant direct

    renderCaroussel(validSortedData);
});