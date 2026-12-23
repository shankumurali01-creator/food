// Food Items
const foods = [
    { id: 1, name: "Cheese Pizza", price: 199 },
    { id: 2, name: "Chicken Burger", price: 149 },
    { id: 3, name: "Chicken Biryani", price: 249 },
    { id: 4, name: "Ice Cream", price: 99 },
    { id: 5, name: "Veg Pizza", price: 179 },
    { id: 6, name: "Veg Burger", price: 119 }
];

// Shopping Cart
let cart = [];

// Add Food to Cart
function addToCart(id) {

    const food = foods.find(item => item.id === id);

    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...food,
            quantity: 1
        });
    }

    updateCart();

    alert(food.name + " added to cart!");
}

// Update Cart
function updateCart() {

    const cartItems = document.getElementById("cart-items");

    const cartCount = document.getElementById("cart-count");

    const totalElement = document.getElementById("total");

    cartItems.innerHTML = "";

    let total = 0;
    let count = 0;

    if (cart.length === 0) {
        cartItems.innerHTML = "<p>Your cart is empty.</p>";
    }

    cart.forEach(item => {

        total += item.price * item.quantity;
        count += item.quantity;

        const div = document.createElement("div");

        div.className = "cart-item";

        const name = document.createElement("span");
        name.textContent = item.name + " - ₹" + item.price;

        const quantity = document.createElement("span");
        quantity.textContent = "Qty: " + item.quantity;

        const decrease = document.createElement("button");
        decrease.textContent = "-";
        decrease.onclick = () => changeQuantity(item.id, -1);

        const increase = document.createElement("button");
        increase.textContent = "+";
        increase.onclick = () => changeQuantity(item.id, 1);

        const remove = document.createElement("button");
        remove.textContent = "Remove";
        remove.className = "remove-btn";
        remove.onclick = () => removeItem(item.id);

        div.append(name, decrease, quantity, increase, remove);

        cartItems.appendChild(div);
    });

    cartCount.textContent = count;

    totalElement.textContent = total;
}

// Change Food Quantity
function changeQuantity(id, amount) {

    const item = cart.find(food => food.id === id);

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(food => food.id !== id);
    }

    updateCart();
}

// Remove Food Item
function removeItem(id) {

    cart = cart.filter(item => item.id !== id);

    updateCart();
}

// Show Cart Section
function showCart() {

    document.getElementById("cart-section")
        .scrollIntoView({ behavior: "smooth" });
}

// Search Food Items
function searchFood() {

    const searchValue = document
        .getElementById("search")
        .value.toLowerCase();

    const cards = document.querySelectorAll(".food-card");

    let visibleCount = 0;

    cards.forEach(card => {

        const foodName = card
            .querySelector("h3")
            .textContent.toLowerCase();

        const isVisible = foodName.includes(searchValue);

        card.style.display = isVisible ? "block" : "none";

        if (isVisible) visibleCount++;
    });

    document.getElementById("no-results").hidden =
        visibleCount !== 0;
}

// Filter Food by Category
function filterFood(category) {

    const cards = document.querySelectorAll(".food-card");

    let visibleCount = 0;

    cards.forEach(card => {

        const foodCategory = card.dataset.category;

        const isVisible =
            category === "All" || foodCategory === category;

        card.style.display = isVisible ? "block" : "none";

        if (isVisible) visibleCount++;
    });

    // Clear search when selecting a category
    document.getElementById("search").value = "";

    document.getElementById("no-results").hidden =
        visibleCount !== 0;
}

// Checkout
function checkout() {

    if (cart.length === 0) {
        alert("Your shopping cart is empty!");
        return;
    }

    let total = 0;

    cart.forEach(item => {
        total += item.price * item.quantity;
    });

    alert(
        "Order placed successfully!\n" +
        "Total Amount: ₹" + total +
        "\nThank you for ordering from Foodie Hub!"
    );

    cart = [];

    updateCart();
}

// Initial Cart Display
updateCart();