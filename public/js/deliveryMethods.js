function updateMethod(form) {
    const data = {
        name: document.getElementById("name").value,
        cost: document.getElementById("cost").value,
        free_from_total: document.getElementById("free_from_total").value,
        delivery_days: document.getElementById("delivery_days").value,
    };
    updateRecord(`/delivery_methods/${form.dataset.id}`, data, "/delivery_methods");
}

function deleteMethod(button) {
    deleteRecord(`/delivery_methods/${button.dataset.id}`, "Видалити цей спосіб доставки?");
}
