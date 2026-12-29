function addItemRow() {
    const row = document.getElementById("item-template").content.cloneNode(true);
    document.getElementById("items-body").appendChild(row);
}

function fillRecipient() {
    const option = document.getElementById("customer_id").selectedOptions[0];
    if (option.value === "") {
        return;
    }
    document.getElementById("recipient_last_name").value = option.dataset.last;
    document.getElementById("recipient_first_name").value = option.dataset.first;
    document.getElementById("recipient_middle_name").value = option.dataset.middle;
    document.getElementById("recipient_phone").value = option.dataset.phone;
    document.getElementById("recipient_email").value = option.dataset.email;
}

function collectOrder() {
    const fields = [
        "customer_id", "recipient_last_name", "recipient_first_name", "recipient_middle_name",
        "recipient_phone", "recipient_email", "delivery_method_id", "payment_method_id",
        "delivery_city", "delivery_addr", "promo_text", "comment",
    ];
    const data = {};
    fields.forEach((field) => {
        data[field] = document.getElementById(field).value;
    });
    data.no_call = document.getElementById("no_call").checked;
    data.items = Array.from(document.querySelectorAll("#items-body tr")).map((row) => ({
        game_id: row.querySelector(".item-game").value,
        quantity: row.querySelector(".item-quantity").value,
    }));
    return data;
}

function showCalculation(result) {
    const lines = result.lines
        .map((line) => `<tr><td>${line.name}</td><td>${line.quantity} × ${line.price}</td><td class="text-end">${line.total}</td></tr>`)
        .join("");
    const box = document.getElementById("calculation");
    box.querySelector(".card-body").innerHTML = `
        <table class="table table-sm mb-2">${lines}</table>
        <div>Сума позицій: ${result.itemsTotal} грн</div>
        <div>Знижка рівня: ${result.levelPercent} %, знижка промокоду: ${result.promoPercent} %</div>
        <div>Застосовано знижку ${result.discountPercent} %: −${result.discountSum} грн</div>
        <div>Доставка: ${result.deliveryTotal} грн</div>
        <div class="fw-bold">До сплати: ${result.totalToPay} грн</div>`;
    box.classList.remove("d-none");
}

async function calculateOrder() {
    try {
        showCalculation(await makeRequest("/orders/calculate", "POST", collectOrder()));
    } catch (error) {
        showMessage(error.message);
    }
}

async function submitOrder() {
    try {
        const result = await makeRequest("/orders/add", "POST", collectOrder());
        window.location.href = `/orders/${result.id}/items`;
    } catch (error) {
        showMessage(error.message);
    }
}

addItemRow();
