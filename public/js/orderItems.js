async function updateItem(button) {
    const quantity = document.getElementById(`quantity-${button.dataset.id}`).value;
    if (!window.confirm("Змінити кількість у цій позиції?")) {
        return;
    }
    try {
        await makeRequest(`/orders/${button.dataset.order}/items/${button.dataset.id}`, "PUT", { quantity });
        window.location.reload();
    } catch (error) {
        showMessage(error.message);
    }
}

function deleteItem(button) {
    deleteRecord(`/orders/${button.dataset.order}/items/${button.dataset.id}`, "Видалити цю позицію?");
}
