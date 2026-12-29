function updateOrder(form) {
    const fields = [
        "recipient_last_name", "recipient_first_name", "recipient_middle_name", "recipient_phone",
        "recipient_email", "delivery_city", "delivery_addr", "comment", "customer_id",
    ];
    const data = {};
    fields.forEach((field) => {
        data[field] = document.getElementById(field).value;
    });
    data.no_call = document.getElementById("no_call").checked;
    updateRecord(`/orders/${form.dataset.id}`, data, "/orders");
}

function deleteOrder(button) {
    deleteRecord(`/orders/${button.dataset.id}`, "Видалити це замовлення?");
}

const STATUS_QUESTIONS = {
    pay: "Позначити замовлення як оплачене?",
    ship: "Позначити замовлення як відправлене?",
    receive: "Позначити замовлення як отримане?",
    cancel: "Скасувати це замовлення? Якщо воно вже оплачене, кошти потрібно повернути клієнту.",
    return: "Позначити замовлення як повернене?",
};

async function changeOrderStatus(button) {
    if (!window.confirm(STATUS_QUESTIONS[button.dataset.action])) {
        return;
    }
    try {
        await makeRequest(`/orders/${button.dataset.id}/${button.dataset.action}`, "POST");
        window.location.reload();
    } catch (error) {
        showMessage(error.message);
    }
}
