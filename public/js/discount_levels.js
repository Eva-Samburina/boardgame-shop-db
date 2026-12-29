function updateDiscountLevel(form) {
    const data = {
        threshold_total: document.getElementById("threshold_total").value,
        discount_percent: document.getElementById("discount_percent").value,
    };
    updateRecord(`/discount_levels/${form.dataset.id}`, data, "/discount_levels");
}

function deleteDiscountLevel(button) {
    deleteRecord(`/discount_levels/${button.dataset.id}`, "Видалити цей рівень знижки?");
}
