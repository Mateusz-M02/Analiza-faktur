function isValidDate(value) {
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(value);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}
function validate(invoice) {
    const errors = [];

    if (!invoice || typeof invoice !== "object" || Array.isArray(invoice)) {
        return ["Niepoprawny rekord."];
    }

    if (typeof invoice.id !== "string" || !invoice.id.trim()) {
        errors.push("Niepoprawny identyfikator.");
    }

    if (!Number.isFinite(invoice.kwota) || invoice.kwota <= 0) {
        errors.push("Niepoprawna kwota.");
    }

    if (typeof invoice.oplacona !== "boolean") {
        errors.push("Niepoprawny status płatności.");
    }

    if (!isValidDate(invoice.termin)) {
        errors.push("Niepoprawna data płatności.");
    }

    return errors;
}
function analyzeInvoices(invoices) {
    const overdue = [];
    const invalid = [];
    let total = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const invoice of invoices) {
        const errors = validate(invoice);

        if (errors.length > 0) {
            invalid.push({ invoice, errors });
            continue;
        }

        const deadline = new Date(invoice.termin + "T00:00:00");

        if (!invoice.oplacona && deadline < today) {
            overdue.push(invoice);
            total += invoice.kwota;
        }
    }

    return { overdue, invalid, total };
}
function displayResults(result) {
    document.getElementById("overdueCount").textContent = result.overdue.length;
    document.getElementById("invalidCount").textContent = result.invalid.length;
    document.getElementById("totalAmount").textContent = result.total.toFixed(2) + " zł";

    const overdueTable = document.getElementById("overdueTable");
    const invalidTable = document.getElementById("invalidTable");

    overdueTable.textContent = "";
    invalidTable.textContent = "";

    for (const invoice of result.overdue) {
        const row = overdueTable.insertRow();

        row.insertCell().textContent = invoice.id;
        row.insertCell().textContent = invoice.termin;
        row.insertCell().textContent = invoice.kwota.toFixed(2) + " zł";
    }

    for (const item of result.invalid) {
        const row = invalidTable.insertRow();

        row.insertCell().textContent =
            typeof item.invoice?.id === "string" && item.invoice.id.trim()
                ? item.invoice.id
                : "Brak poprawnego ID";

        row.insertCell().textContent = item.errors.join(" ");
    }

    document.getElementById("results").hidden = false;
}
const fileInput = document.getElementById("fileInput");
fileInput.addEventListener("change", async function () {
    const file = fileInput.files[0];

    if (!file) {
        return;
    }
    document.getElementById("errorMessage").textContent = "";
    document.getElementById("results").hidden = true;
    try {
        const text = await file.text();
        const invoices = JSON.parse(text);

        if (!Array.isArray(invoices)) {
            throw new Error("Plik JSON musi zawierać tablice");
        }
        console.log("Wczytano faktury: ", invoices);
        const result = analyzeInvoices(invoices);

        console.log("Zaległe faktury:", result.overdue);
        console.log("Bledne rekordy:", result.invalid);
        console.log("Łączna kwota:", result.total.toFixed(2));
        displayResults(result);

    } catch (error) {
        console.error("Błąd wczytywania danych:", error.message);

        document.getElementById("errorMessage").textContent =
            "Błąd wczytywania danych: " + error.message;
    }
});