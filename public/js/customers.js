function updateCustomer(form) {
    const data = {
        last_name: document.getElementById("last_name").value,
        first_name: document.getElementById("first_name").value,
        middle_name: document.getElementById("middle_name").value,
        phone: document.getElementById("phone").value,
        email: document.getElementById("email").value,
    };
    updateRecord(`/customers/${form.dataset.id}`, data, "/customers");
}

function deleteCustomer(button) {
    deleteRecord(`/customers/${button.dataset.id}`, "Видалити цього клієнта?");
}
