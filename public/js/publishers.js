function updatePublisher(form) {
    const data = {
        name: document.getElementById("name").value,
    };
    updateRecord(`/publishers/${form.dataset.id}`, data, "/publishers");
}

function deletePublisher(button) {
    deleteRecord(`/publishers/${button.dataset.id}`, "Видалити цього видавця?");
}
