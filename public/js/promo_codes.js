function updatePromoCode(form) {
    const data = {
        promo_text: document.getElementById("promo_text").value,
        discount_percent: document.getElementById("discount_percent").value,
        valid_until: document.getElementById("valid_until").value,
    };
    updateRecord(`/promo_codes/${form.dataset.id}`, data, "/promo_codes");
}

function deletePromoCode(button) {
    deleteRecord(`/promo_codes/${button.dataset.id}`, "Видалити цей промокод?");
}
