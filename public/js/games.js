function updateGame(form) {
    const data = {
        publisher_id: document.getElementById("publisher_id").value,
        name: document.getElementById("name").value,
        article_num: document.getElementById("article_num").value,
        barcode: document.getElementById("barcode").value,
        price: document.getElementById("price").value,
        stock_quantity: document.getElementById("stock_quantity").value,
        language: document.getElementById("language").value,
        min_players_num: document.getElementById("min_players_num").value,
        max_players_num: document.getElementById("max_players_num").value,
        min_age: document.getElementById("min_age").value,
        main_section: document.getElementById("main_section").value,
        added_date: document.getElementById("added_date").value,
    };
    updateRecord(`/games/${form.dataset.id}`, data, "/games");
}

function deleteGame(button) {
    deleteRecord(`/games/${button.dataset.id}`, "Видалити цю гру?");
}
