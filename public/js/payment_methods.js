function updatePaymentMethod(form) {
    const data = {
        name: document.getElementById("name").value,
        min_order_total: document.getElementById("min_order_total").value,
    };
    updateRecord(`/payment_methods/${form.dataset.id}`, data, "/payment_methods");
}

function deletePaymentMethod(button) {
    deleteRecord(`/payment_methods/${button.dataset.id}`, "Видалити цей спосіб оплати?");
}
