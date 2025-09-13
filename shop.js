// State management variables
let products = [];
let filteredProducts = [];
let cart = [];
let categories = [];

// DOM elements
const productsGrid = document.getElementById("productsGrid");
const categoryFilter = document.getElementById("categoryFilter");
const sortBy = document.getElementById("sortBy");
const searchInput = document.getElementById("search-input");
const cartCount = document.getElementById("cartCount");
const cartSummaryCount = document.getElementById("cartSummaryCount");
const cartSummaryTotal = document.getElementById("cartSummaryTotal");
const loading = document.getElementById("loading");
const noResults = document.getElementById("noResults");

// callback for initializing the app
async function init() {
  try {
    await loadProducts();
    await loadCategories();
    setupEventListeners();
    displayProducts();
    updateCartDisplay();
  } catch (error) {
    console.error("Error initializing app:", error);
    showError("Failed to load products. Please try again later.");
  }
}

// Load products from API
async function loadProducts() {
  try {
    const response = await fetch("https://fakestoreapi.com/products");
    products = await response.json();
    filteredProducts = [...products]; //means filteredProducts is a copy of products
    hideLoading();
  } catch (error) {
    hideLoading();
    throw error;
  }
}

// Load categories from API
async function loadCategories() {
  try {
    const response = await fetch(
      "https://fakestoreapi.com/products/categories"
    );
    categories = await response.json();
    populateCategories();
  } catch (error) {
    console.error("Error loading categories:", error);
  }
}

// Populate category dropdown
function populateCategories() {
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = capitalizeWords(category);
    categoryFilter.appendChild(option); // Append each option to the categoryFilter select element
  });
} // what does this function do? It populates the category filter dropdown with categories fetched from the API meaning it creates option elements for each category and appends them to the categoryFilter select element

// Setup event listeners
function setupEventListeners() {
  categoryFilter.addEventListener("change", filterAndSort);
  sortBy.addEventListener("change", filterAndSort);
  searchInput.addEventListener("input", debounce(filterAndSort, 300)); // Debounce to limit frequency of filtering meaning it waits for 300ms after user stops typing before triggering filterAndSort
}

// Filter and sort products
function filterAndSort() {
  let filtered = [...products];

  // Filter by category
  const selectedCategory = categoryFilter.value;
  if (selectedCategory !== "all") {
    filtered = filtered.filter(
      (product) => product.category === selectedCategory
    );
  }

  // Filter by search term
  const searchTerm = searchInput.value.toLowerCase().trim(); //.trim() removes whitespace from both ends of the string
  if (searchTerm) {
    filtered = filtered.filter(
      (product) =>
        product.title.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm)
    );
  }

  // Sort products
  const sortValue = sortBy.value;
  switch (sortValue) {
    case "price-low":
      filtered.sort((a, b) => a.price - b.price);
      break;
    case "price-high":
      filtered.sort((a, b) => b.price - a.price);
      break;
    case "name":
      filtered.sort((a, b) => a.title.localeCompare(b.title)); //.localeCompare for alphabetical order
      break;
    default:
      // Keep default order
      break;
  }

  filteredProducts = filtered;
  displayProducts(); //hoisted function meaning it can be called before its declaration
}

// Display products
function displayProducts() {
  if (filteredProducts.length === 0) {
    productsGrid.style.display = "none";
    noResults.style.display = "block";
    return;
  }

  productsGrid.style.display = "grid";
  noResults.style.display = "none";

  productsGrid.innerHTML = filteredProducts
    .map(
      (product) => `
    <div class="product-card" data-id="${product.id}">
      <div class="product-image">
        <img src="${product.image}" alt="${product.title}" loading="lazy">
      </div>
      <div class="product-content">
        <h3 class="product-title">${truncateText(
          product.title,
          50
        )}</h3> <!-- Truncate title to 50 characters -->
        <p class="product-category">${capitalizeWords(product.category)}</p>
        <p class="product-price">$${product.price.toFixed(2)}</p>
        <p class="product-description">${truncateText(
          product.description,
          100
        )}</p>
        
        <button class="add-to-cart-btn" onclick="addToCart(${product.id})">
          Add to Cart
        </button>
      </div>
    </div>
  `
    )
    .join("");
}

// Add product to cart
function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  const existingItem = cart.find((item) => item.id === productId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      ...product,
      quantity: 1,
    });
  }

  updateCartDisplay();
  showNotification("Product added to cart!");
}

// Remove from cart
function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  updateCartDisplay();
}

// Update cart quantity
function updateCartQuantity(productId, change) {
  const item = cart.find((item) => item.id === productId);
  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      removeFromCart(productId);
    }
  }
  updateCartDisplay();
}

// Update cart display
function updateCartDisplay() {
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  cartCount.textContent = totalItems;
  cartSummaryCount.textContent = totalItems;
  cartSummaryTotal.textContent = totalPrice.toFixed(2);
  const cartSummary = document.getElementById("cartSummary");
  if (cartSummary) {
    cartSummary.innerHTML = `
      <h2>Cart Summary</h2>
      <p>Items in Cart: <span id="cartSummaryCount">${totalItems}</span></p>
      <p>Total Price: $<span id="cartSummaryTotal">${totalPrice.toFixed(
        2
      )}</span></p>
      <div>
        ${
          cart.length === 0
            ? "<p>Your cart is empty.</p>"
            : cart
                .map(
                  (item) => `
              <div style="margin-bottom:8px;">
                <span>${item.title} (${item.quantity})</span>
                <button onclick="removeFromCart(${item.id})" style="margin-left:8px;">Remove</button>
              </div>
            `
                )
                .join("")
        }
      </div>
    `;
  }
}

// Utility functions
function capitalizeWords(str) {
  return str
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function truncateText(text, maxLength) {
  return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function hideLoading() {
  loading.style.display = "none";
}

function showError(message) {
  productsGrid.innerHTML = `
    <div class="error-message">
      <p>❌ ${message}</p>
    </div>
  `;
}

// Make functions globally available for onclick handlers
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;

// Initialize the app when DOM is loaded
document.addEventListener("DOMContentLoaded", init);
