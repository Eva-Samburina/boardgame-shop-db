async function makeRequest(url, method, data) {
    const options = { method, headers: { Accept: "application/json" } };
    if (data !== undefined) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }
    const reply = await fetch(url, options);
    if (!reply.ok) {
        const body = await reply.json();
        throw new Error(body.message);
    }
    return reply.json();
}

function showMessage(text) {
    const box = document.getElementById("message");
    box.textContent = text;
    box.classList.remove("d-none");
    window.scrollTo(0, 0);
}

async function updateRecord(url, data, backUrl) {
    if (!window.confirm("Зберегти внесені зміни?")) {
        return;
    }
    try {
        await makeRequest(url, "PUT", data);
        window.location.href = backUrl;
    } catch (error) {
        showMessage(error.message);
    }
}

async function deleteRecord(url, question) {
    if (!window.confirm(question)) {
        return;
    }
    try {
        await makeRequest(url, "DELETE");
        window.location.reload();
    } catch (error) {
        showMessage(error.message);
    }
}
