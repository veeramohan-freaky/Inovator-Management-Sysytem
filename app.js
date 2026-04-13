const API_URL = 'http://localhost:5000';
let products = [];
let currentSort = 'default';

// DOM Elements
const productsTable = document.getElementById('products-table');
const productsList = document.getElementById('products-list');
const addProductForm = document.getElementById('add-product-form');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const statTotal = document.getElementById('stat-total');
const statLowStock = document.getElementById('stat-low-stock');
const loadingIndicator = document.getElementById('loading-indicator');
const emptyState = document.getElementById('empty-state');
const toastContainer = document.getElementById('toast-container');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
});

// Event Listeners
addProductForm.addEventListener('submit', handleAddProduct);
searchInput.addEventListener('input', renderProducts);
sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderProducts();
});

// Fetch Data
async function fetchProducts() {
    showLoading();
    try {
        const response = await fetch(`${API_URL}/get-products`);
        if (!response.ok) throw new Error('Failed to fetch data');
        products = await response.json();
        renderProducts();
    } catch (error) {
        showToast('Error connecting to Server. Is Flask running?', 'error');
        hideLoading();
    }
}

// Add Product
async function handleAddProduct(e) {
    e.preventDefault();
    
    const name = document.getElementById('product-name').value.trim();
    const quantity = parseInt(document.getElementById('product-quantity').value);
    const price = parseFloat(document.getElementById('product-price').value);

    try {
        const response = await fetch(`${API_URL}/add-product`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, quantity, price })
        });
        
        if (response.ok) {
            showToast('Product added successfully!', 'success');
            addProductForm.reset();
            fetchProducts();
        } else {
            const err = await response.json();
            throw new Error(err.error || 'Failed to add product');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Update Quantity
window.updateQuantity = async function(id, currentQuantity) {
    const newQuantity = prompt(`Enter new quantity for this product:`, currentQuantity);
    
    if (newQuantity === null) return; // User cancelled
    
    const parsedQuantity = parseInt(newQuantity);
    if (isNaN(parsedQuantity) || parsedQuantity < 0) {
        showToast('Please enter a valid positive number.', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/update-product/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: parsedQuantity })
        });
        
        if (response.ok) {
            showToast('Quantity updated successfully!', 'success');
            fetchProducts();
        } else {
            const err = await response.json();
            throw new Error(err.error || 'Failed to update');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
};

// Delete Product
window.deleteProduct = async function(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    
    try {
        const response = await fetch(`${API_URL}/delete-product/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('Product deleted successfully!', 'success');
            fetchProducts();
        } else {
            const err = await response.json();
            throw new Error(err.error || 'Failed to delete');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
};

// Render logic with Filtering and Sorting
function renderProducts() {
    const searchTerm = searchInput.value.toLowerCase();
    
    let filteredProducts = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm)
    );

    // Sorting
    if (currentSort === 'price-asc') {
        filteredProducts.sort((a, b) => a.price - b.price);
    } else if (currentSort === 'price-desc') {
        filteredProducts.sort((a, b) => b.price - a.price);
    } else if (currentSort === 'quantity-asc') {
        filteredProducts.sort((a, b) => a.quantity - b.quantity);
    } else if (currentSort === 'quantity-desc') {
        filteredProducts.sort((a, b) => b.quantity - a.quantity);
    }

    // Update Stats
    statTotal.textContent = products.length;
    statLowStock.textContent = products.filter(p => p.quantity < 10).length;

    hideLoading();

    if (filteredProducts.length === 0) {
        productsTable.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    productsTable.classList.remove('hidden');
    emptyState.classList.add('hidden');
    productsList.innerHTML = '';

    filteredProducts.forEach(product => {
        const isLowStock = product.quantity < 10;
        const statusBadge = isLowStock 
            ? `<span class="badge badge-low-stock">Low Stock</span>` 
            : `<span class="badge badge-in-stock">In Stock</span>`;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${product.id}</td>
            <td><strong>${escapeHTML(product.name)}</strong></td>
            <td>${product.quantity}</td>
            <td>$${product.price.toFixed(2)}</td>
            <td>${statusBadge}</td>
            <td class="actions">
                <button class="btn btn-sm btn-action-edit" onclick="updateQuantity(${product.id}, ${product.quantity})">Update</button>
                <button class="btn btn-sm btn-action-delete" onclick="deleteProduct(${product.id})">Delete</button>
            </td>
        `;
        productsList.appendChild(tr);
    });
}

// Utility: HTML Escaper for basic XSS protection
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag])
    );
}

// UI Helpers
function showLoading() {
    loadingIndicator.classList.remove('hidden');
    productsTable.classList.add('hidden');
    emptyState.classList.add('hidden');
}

function hideLoading() {
    loadingIndicator.classList.add('hidden');
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? '✅' : '❌';
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
