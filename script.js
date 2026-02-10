// Food Chat Application with Shopping Cart
class FoodChatApp {
    constructor() {
        console.log("🍽️ Starting Food Chat App with Shopping Cart...");
        
        this.userType = this.detectUserType();
        console.log("👤 User type:", this.userType);
        
        this.messagesRef = null;
        this.cart = this.loadCartFromStorage();
        this.setupUI();
        this.waitForDatabase();
        this.setupKeyboardShortcuts();
    }
    
    detectUserType() {
        const path = window.location.pathname.toLowerCase();
        if (path.includes('seller.html')) return 'seller';
        if (path.includes('buyer.html')) return 'buyer';
        return 'buyer';
    }
    
    setupUI() {
        console.log("🎨 Setting up UI...");
        
        // Enable inputs
        this.enableInputs();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Setup quick actions
        this.setupQuickActions();
        
        // Setup cart
        this.setupCart();
        
        // Update cart display
        this.updateCartDisplay();
    }
    
    enableInputs() {
        const buyerInput = document.getElementById('messageInput');
        const sellerInput = document.getElementById('sellerInput');
        
        if (buyerInput) {
            buyerInput.disabled = false;
            setTimeout(() => buyerInput.focus(), 500);
        }
        
        if (sellerInput) {
            sellerInput.disabled = false;
            setTimeout(() => sellerInput.focus(), 500);
        }
    }
    
    waitForDatabase() {
        console.log("⏳ Waiting for database...");
        
        const checkInterval = setInterval(() => {
            if (window.database) {
                clearInterval(checkInterval);
                console.log("✅ Database found!");
                this.initializeChat();
            }
        }, 500);
        
        // Timeout after 10 seconds
        setTimeout(() => {
            clearInterval(checkInterval);
            if (!window.database) {
                console.error("❌ Database not found!");
                this.showErrorMessage("Cannot connect to chat server. Please refresh.");
            }
        }, 10000);
    }
    
    initializeChat() {
        console.log("🚀 Initializing chat features...");
        
        // Setup Firebase references
        this.messagesRef = window.database.ref('messages');
        
        // Load existing messages
        this.loadMessages();
        
        // Setup real-time listener
        this.setupMessageListener();
        
        // Send welcome message
        this.sendWelcomeMessage();
        
        console.log("✅ Chat initialized!");
    }
    
    setupMessageListener() {
        this.messagesRef.limitToLast(100).on('child_added', (snapshot) => {
            const message = snapshot.val();
            this.displayMessage(message);
        });
    }
    
    loadMessages() {
        // Load last 50 messages
        this.messagesRef.limitToLast(50).once('value').then((snapshot) => {
            snapshot.forEach((childSnapshot) => {
                const message = childSnapshot.val();
                this.displayMessage(message);
            });
        });
    }
    
    displayMessage(message) {
        if (!message) return;
        
        // Handle different message types
        if (message.type === 'order') {
            this.displayOrderMessage(message);
            return;
        }
        
        if (message.type === 'food_item' && this.userType === 'buyer') {
            this.displayFoodItemMessage(message);
            return;
        }
        
        if (message.type === 'food_item' && this.userType === 'seller') {
            this.displayFoodItemSentConfirmation(message);
            return;
        }
        
        // Regular text message
        if (!message.text) return;
        
        const buyerContainer = document.getElementById('messagesContainer');
        const sellerContainer = document.getElementById('sellerMessages');
        
        const messageDiv = document.createElement('div');
        const isOwnMessage = message.sender === this.userType;
        messageDiv.className = `message ${isOwnMessage ? 'sent' : 'received'}`;
        
        // Format time
        const time = new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        // Format text with line breaks
        const formattedText = message.text.replace(/\n/g, '<br>');
        
        messageDiv.innerHTML = `
            <div class="message-bubble">
                ${formattedText}
                <span class="message-time">${time}</span>
            </div>
        `;
        
        // Add to appropriate container
        if (buyerContainer && this.userType === 'buyer') {
            buyerContainer.appendChild(messageDiv);
            buyerContainer.scrollTop = buyerContainer.scrollHeight;
        }
        
        if (sellerContainer && this.userType === 'seller') {
            sellerContainer.appendChild(messageDiv);
            sellerContainer.scrollTop = sellerContainer.scrollHeight;
        }
    }
    
    displayFoodItemMessage(message) {
        const buyerContainer = document.getElementById('messagesContainer');
        if (!buyerContainer) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message received';
        
        messageDiv.innerHTML = `
            <div class="message-bubble">
                <div class="food-item-recommendation" 
                     data-name="${message.name}" 
                     data-price="${message.price}" 
                     data-icon="${message.icon}">
                    <div class="food-item-content">
                        <span class="food-icon">${message.icon}</span>
                        <div class="food-details">
                            <strong>${message.name}</strong>
                            <span class="food-price">Rp ${parseInt(message.price).toLocaleString('id-ID')}</span>
                        </div>
                        <button class="add-to-cart-btn">
                            <i class="fas fa-cart-plus"></i> Add to Cart
                        </button>
                    </div>
                    <p class="food-hint"><i class="fas fa-star"></i> Recommended by seller</p>
                </div>
                <span class="message-time">${new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
        `;
        
        buyerContainer.appendChild(messageDiv);
        buyerContainer.scrollTop = buyerContainer.scrollHeight;
        
        // Add click event
        const foodItem = messageDiv.querySelector('.food-item-recommendation');
        const addToCartBtn = messageDiv.querySelector('.add-to-cart-btn');
        
        const addToCart = () => {
            this.addToCart(message.name, message.price, message.icon);
            foodItem.style.background = 'rgba(102, 126, 234, 0.15)';
            foodItem.style.border = '2px solid var(--primary)';
            setTimeout(() => {
                foodItem.style.background = '';
                foodItem.style.border = '';
            }, 500);
        };
        
        foodItem.addEventListener('click', (e) => {
            if (!e.target.classList.contains('add-to-cart-btn') && 
                !e.target.closest('.add-to-cart-btn')) {
                addToCart();
            }
        });
        
        addToCartBtn.addEventListener('click', addToCart);
    }
    
    displayFoodItemSentConfirmation(message) {
        const sellerContainer = document.getElementById('sellerMessages');
        if (!sellerContainer) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message sent';
        
        messageDiv.innerHTML = `
            <div class="message-bubble">
                <div class="food-item-preview">
                    <div class="food-item-content">
                        <span class="food-icon">${message.icon}</span>
                        <div class="food-details">
                            <strong>${message.name}</strong>
                            <span class="food-price">Rp ${parseInt(message.price).toLocaleString('id-ID')}</span>
                        </div>
                    </div>
                    <p class="food-hint"><i class="fas fa-check-circle"></i> Sent to buyer as recommendation</p>
                </div>
                <span class="message-time">${new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
        `;
        
        sellerContainer.appendChild(messageDiv);
        sellerContainer.scrollTop = sellerContainer.scrollHeight;
    }
    
    displayOrderMessage(message) {
        try {
            const orderData = JSON.parse(message.text);
            const buyerContainer = document.getElementById('messagesContainer');
            const sellerContainer = document.getElementById('sellerMessages');
            
            const messageDiv = document.createElement('div');
            const isOwnMessage = message.sender === this.userType;
            messageDiv.className = `message ${isOwnMessage ? 'sent' : 'received'}`;
            
            // Format time
            const time = new Date(message.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            let html = `
                <div class="message-bubble">
                    <div class="order-summary">
                        <h4><i class="fas fa-shopping-cart"></i> ${isOwnMessage ? 'YOUR ORDER' : 'NEW ORDER'} #${orderData.orderId}</h4>
                        <div class="order-items">
            `;
            
            orderData.items.forEach(item => {
                const total = item.price * item.quantity;
                html += `
                    <div class="order-item">
                        <span>${item.quantity}x ${item.name}</span>
                        <span>Rp ${total.toLocaleString('id-ID')}</span>
                    </div>
                `;
            });
            
            html += `
                        </div>
                        <div class="order-total">
                            <span>TOTAL</span>
                            <span>Rp ${orderData.total.toLocaleString('id-ID')}</span>
                        </div>
                        <p style="margin-top: 10px; font-size: 0.9em; color: #666;">
                            <i class="fas fa-clock"></i> ${isOwnMessage ? 'Order placed at' : 'Received at'} ${new Date(orderData.timestamp).toLocaleTimeString()}
                        </p>
                    </div>
                    <span class="message-time">${time}</span>
                </div>
            `;
            
            messageDiv.innerHTML = html;
            
            // Add to appropriate container
            if (buyerContainer && this.userType === 'buyer') {
                buyerContainer.appendChild(messageDiv);
                buyerContainer.scrollTop = buyerContainer.scrollHeight;
            }
            
            if (sellerContainer && this.userType === 'seller') {
                sellerContainer.appendChild(messageDiv);
                sellerContainer.scrollTop = sellerContainer.scrollHeight;
            }
        } catch (error) {
            console.error('Error displaying order:', error);
            // Fallback to regular message display
            this.displayMessage({
                ...message,
                type: 'text'
            });
        }
    }
    
    setupEventListeners() {
        // Buyer send button
        const sendBtn = document.getElementById('sendBtn');
        const buyerInput = document.getElementById('messageInput');
        
        if (sendBtn && buyerInput) {
            sendBtn.addEventListener('click', () => this.sendMessageFromInput('buyer', buyerInput));
            buyerInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessageFromInput('buyer', buyerInput);
            });
        }
        
        // Seller send button
        const sellerSendBtn = document.getElementById('sellerSendBtn');
        const sellerInput = document.getElementById('sellerInput');
        
        if (sellerSendBtn && sellerInput) {
            sellerSendBtn.addEventListener('click', () => this.sendMessageFromInput('seller', sellerInput));
            sellerInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessageFromInput('seller', sellerInput);
            });
        }
        
        // Quick actions for buyer (already handled in setupQuickActions)
    }
    
    setupQuickActions() {
        // Buyer quick actions
        document.querySelectorAll('.quick-action').forEach(button => {
            button.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.handleQuickAction(action);
            });
        });
        
        // Seller quick replies
        document.querySelectorAll('.quick-reply-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const type = e.currentTarget.dataset.type;
                this.sendQuickReply(type);
            });
        });
        
        // Seller food buttons
        document.querySelectorAll('.food-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const foodType = e.currentTarget.dataset.food;
                this.sendFoodRecommendation(foodType);
            });
        });
        
        // Clickable menu items for seller - UPDATED
        document.querySelectorAll('.menu-item.clickable').forEach(item => {
            item.addEventListener('click', (e) => {
                const itemName = e.currentTarget.dataset.item;
                const itemPrice = e.currentTarget.dataset.price;
                
                // Send text message to buyer
                const priceFormatted = parseInt(itemPrice).toLocaleString('id-ID');
                const textMessage = `🍽️ **${itemName}** - Rp ${priceFormatted}\n\nThis is one of our popular items. Would you like to add it to your cart?`;
                this.sendMessage(textMessage, 'seller');
                
                // Send special food item message that will appear as clickable
                setTimeout(() => {
                    this.sendFoodItemToBuyer(itemName, itemPrice, '🍽️');
                }, 500);
                
                // Visual feedback - light blue instead of green
                e.currentTarget.style.background = 'rgba(102, 126, 234, 0.1)';
                e.currentTarget.style.transform = 'translateX(5px)';
                setTimeout(() => {
                    e.currentTarget.style.background = '';
                    e.currentTarget.style.transform = '';
                }, 500);
            });
        });
        
        // Admin controls
        const resetBtn = document.getElementById('resetChatBtn');
        const clearBtn = document.getElementById('clearMessagesBtn');
        const testBtn = document.getElementById('testMessageBtn');
        
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.showConfirmationDialog(
                    'Reset All Chat',
                    '⚠️ WARNING: This will delete ALL chat messages from the database!<br><br>This action cannot be undone.',
                    () => this.resetChat()
                );
            });
        }
        
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.showConfirmationDialog(
                    'Clear Messages',
                    'Clear all messages from the screen?<br><br>Messages will remain in the database.',
                    () => this.clearLocalMessages()
                );
            });
        }
        
        if (testBtn) {
            testBtn.addEventListener('click', () => {
                this.sendTestMessage();
            });
        }
    }
    
    sendFoodItemToBuyer(name, price, icon = '🍽️') {
        const foodItemData = {
            type: 'food_item',
            name: name,
            price: price,
            icon: icon,
            text: `🍽️ **${name}** - Rp ${parseInt(price).toLocaleString('id-ID')}`,
            sender: 'seller',
            timestamp: Date.now()
        };
        
        this.messagesRef.push(foodItemData)
            .then(() => console.log("✅ Food item sent to buyer"))
            .catch(error => {
                console.error("❌ Error sending food item:", error);
                this.showErrorMessage("Failed to send food item");
            });
    }
    
    // ===== SHOPPING CART SYSTEM =====
    setupCart() {
        // Cart toggle button
        const cartToggleBtn = document.getElementById('cartToggleBtn');
        const closeCartBtn = document.getElementById('closeCartBtn');
        const cartOverlay = document.getElementById('cartOverlay');
        const checkoutBtn = document.getElementById('checkoutBtn');
        const clearCartBtn = document.getElementById('clearCartBtn');
        
        if (cartToggleBtn) {
            cartToggleBtn.addEventListener('click', () => this.toggleCart());
        }
        
        if (closeCartBtn) {
            closeCartBtn.addEventListener('click', () => this.closeCart());
        }
        
        if (cartOverlay) {
            cartOverlay.addEventListener('click', () => this.closeCart());
        }
        
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => this.checkoutOrder());
        }
        
        if (clearCartBtn) {
            clearCartBtn.addEventListener('click', () => this.clearCart());
        }
    }
    
    loadCartFromStorage() {
        const savedCart = localStorage.getItem('foodChatCart');
        if (savedCart) {
            try {
                return JSON.parse(savedCart);
            } catch (error) {
                console.error('Error loading cart:', error);
            }
        }
        return [];
    }
    
    saveCartToStorage() {
        localStorage.setItem('foodChatCart', JSON.stringify(this.cart));
    }
    
    addToCart(itemName, itemPrice, itemIcon = '🍽️') {
        const existingItem = this.cart.find(item => item.name === itemName);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.cart.push({
                id: Date.now(),
                name: itemName,
                price: parseInt(itemPrice),
                quantity: 1,
                icon: itemIcon,
                timestamp: Date.now()
            });
        }
        
        this.saveCartToStorage();
        this.updateCartDisplay();
        this.showSuccessMessage(`Added ${itemName} to cart!`);
        
        // Open cart if closed
        if (this.userType === 'buyer') {
            this.openCart();
        }
    }
    
    removeFromCart(itemId) {
        this.cart = this.cart.filter(item => item.id !== itemId);
        this.saveCartToStorage();
        this.updateCartDisplay();
    }
    
    updateQuantity(itemId, newQuantity) {
        if (newQuantity < 1) {
            this.removeFromCart(itemId);
            return;
        }
        
        const item = this.cart.find(item => item.id === itemId);
        if (item) {
            item.quantity = newQuantity;
            this.saveCartToStorage();
            this.updateCartDisplay();
        }
    }
    
    calculateCartTotal() {
        let subtotal = 0;
        this.cart.forEach(item => {
            subtotal += item.price * item.quantity;
        });
        
        const serviceFee = 2000;
        const total = subtotal + serviceFee;
        
        return { subtotal, serviceFee, total };
    }
    
    updateCartDisplay() {
        const cartCount = document.getElementById('cartCount');
        const cartItems = document.getElementById('cartItems');
        const cartSubtotal = document.getElementById('cartSubtotal');
        const cartServiceFee = document.getElementById('cartServiceFee');
        const cartTotal = document.getElementById('cartTotal');
        const checkoutBtn = document.getElementById('checkoutBtn');
        
        if (cartCount) {
            const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
            cartCount.textContent = totalItems;
        }
        
        if (cartItems) {
            if (this.cart.length === 0) {
                cartItems.innerHTML = `
                    <div class="empty-cart">
                        <i class="fas fa-shopping-basket"></i>
                        <p>Your cart is empty</p>
                        <small>Add items from food recommendations</small>
                    </div>
                `;
            } else {
                let itemsHTML = '';
                this.cart.forEach(item => {
                    const itemTotal = item.price * item.quantity;
                    itemsHTML += `
                        <div class="cart-item">
                            <div class="cart-item-image">
                                ${item.icon}
                            </div>
                            <div class="cart-item-details">
                                <div class="cart-item-name">${item.name}</div>
                                <div class="cart-item-price">Rp ${item.price.toLocaleString('id-ID')} each</div>
                            </div>
                            <div class="cart-item-controls">
                                <button class="quantity-btn decrease" data-id="${item.id}">-</button>
                                <span class="quantity-display">${item.quantity}</span>
                                <button class="quantity-btn increase" data-id="${item.id}">+</button>
                                <button class="remove-item" data-id="${item.id}" title="Remove">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    `;
                });
                cartItems.innerHTML = itemsHTML;
                
                // Add event listeners to quantity buttons
                cartItems.querySelectorAll('.quantity-btn.decrease').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const itemId = parseInt(e.currentTarget.dataset.id);
                        const item = this.cart.find(item => item.id === itemId);
                        if (item) {
                            this.updateQuantity(itemId, item.quantity - 1);
                        }
                    });
                });
                
                cartItems.querySelectorAll('.quantity-btn.increase').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const itemId = parseInt(e.currentTarget.dataset.id);
                        const item = this.cart.find(item => item.id === itemId);
                        if (item) {
                            this.updateQuantity(itemId, item.quantity + 1);
                        }
                    });
                });
                
                cartItems.querySelectorAll('.remove-item').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const itemId = parseInt(e.currentTarget.dataset.id);
                        this.removeFromCart(itemId);
                    });
                });
            }
        }
        
        if (cartSubtotal && cartServiceFee && cartTotal) {
            const totals = this.calculateCartTotal();
            cartSubtotal.textContent = `Rp ${totals.subtotal.toLocaleString('id-ID')}`;
            cartServiceFee.textContent = `Rp ${totals.serviceFee.toLocaleString('id-ID')}`;
            cartTotal.textContent = `Rp ${totals.total.toLocaleString('id-ID')}`;
        }
        
        if (checkoutBtn) {
            checkoutBtn.disabled = this.cart.length === 0;
        }
    }
    
    toggleCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        
        if (cartSidebar && cartOverlay) {
            cartSidebar.classList.toggle('open');
            cartOverlay.classList.toggle('active');
            
            // Update cart display when opening
            if (cartSidebar.classList.contains('open')) {
                this.updateCartDisplay();
            }
        }
    }
    
    openCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        
        if (cartSidebar && cartOverlay) {
            cartSidebar.classList.add('open');
            cartOverlay.classList.add('active');
            this.updateCartDisplay();
        }
    }
    
    closeCart() {
        const cartSidebar = document.getElementById('cartSidebar');
        const cartOverlay = document.getElementById('cartOverlay');
        
        if (cartSidebar && cartOverlay) {
            cartSidebar.classList.remove('open');
            cartOverlay.classList.remove('active');
        }
    }
    
    clearCart() {
        if (this.cart.length === 0) {
            this.showErrorMessage('Cart is already empty!');
            return;
        }
        
        this.showConfirmationDialog(
            'Clear Cart',
            'Remove all items from your cart?',
            () => {
                this.cart = [];
                this.saveCartToStorage();
                this.updateCartDisplay();
                this.showSuccessMessage('Cart cleared!');
            }
        );
    }
    
    checkoutOrder() {
        if (this.cart.length === 0) {
            this.showErrorMessage('Add items to cart first!');
            return;
        }
        
        this.showConfirmationDialog(
            'Confirm Order',
            'Send this order to the seller?<br><br>You can add notes in the chat after sending.',
            () => {
                this.sendOrderToSeller();
                this.closeCart();
            }
        );
    }
    
    sendOrderToSeller() {
        const orderId = 'ORD' + Date.now().toString().slice(-6);
        const totals = this.calculateCartTotal();
        
        const orderData = {
            orderId: orderId,
            items: this.cart.map(item => ({
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                total: item.price * item.quantity
            })),
            subtotal: totals.subtotal,
            serviceFee: totals.serviceFee,
            total: totals.total,
            timestamp: Date.now(),
            status: 'pending'
        };
        
        // Send order as special message
        this.sendMessage(JSON.stringify(orderData), 'buyer', 'order');
        
        // Clear cart after successful order
        this.cart = [];
        this.saveCartToStorage();
        this.updateCartDisplay();
        
        this.showSuccessMessage('Order sent to seller!');
        
        // Send follow-up message
        setTimeout(() => {
            this.sendMessage(`I've placed an order (#${orderId}). Please confirm when it's ready!`, 'buyer');
        }, 1000);
    }
    
    // ===== CHAT MESSAGING =====
    sendMessageFromInput(sender, inputElement) {
        const text = inputElement.value.trim();
        if (text && this.messagesRef) {
            this.sendMessage(text, sender);
            inputElement.value = '';
            inputElement.focus();
        }
    }
    
    sendMessage(text, sender, type = 'text') {
        console.log(`📤 Sending message from ${sender}:`, text);
        
        const message = {
            text: text,
            sender: sender,
            timestamp: Date.now(),
            type: type
        };
        
        this.messagesRef.push(message)
            .then(() => console.log("✅ Message sent!"))
            .catch(error => {
                console.error("❌ Send error:", error);
                this.showErrorMessage("Failed to send message: " + error.message);
            });
    }
    
    handleQuickAction(action) {
        let message = '';
        
        switch(action) {
            case 'recommendation':
                message = "Can you recommend something good to eat today?";
                break;
            case 'menu':
                message = "Can you show me the menu?";
                break;
            case 'offer':
                message = "What's today's special offer?";
                break;
            case 'cart':
                this.openCart();
                return;
        }
        
        if (message) {
            this.sendMessage(message, 'buyer');
        }
    }
    
    sendQuickReply(type) {
        let message = '';
        
        switch(type) {
            case 'greeting':
                message = "Hello! Welcome to our food store! 🍽️\nHow can I help you today?";
                break;
            case 'menu':
                message = "📋 **OUR MENU** 📋\n\n🍚 Nasi Padang:\n• Nasi Rendang - Rp 17,000\n• Nasi Ayam Bakar - Rp 16,000\n• Nasi Ayam Goreng - Rp 15,000\n\n🍰 Desserts:\n• Chocolate Cake - Rp 25,000\n• Pudding - Rp 18,000\n\n💰 Budget Meals:\n• Nasi Telur - Rp 12,000\n• Mie Goreng - Rp 13,000";
                break;
            case 'busy':
                message = "⏰ **NOTICE** ⏰\n\nWe're currently in our busy hours. Delivery might take 30-45 minutes. Thank you for your patience! 🙏";
                break;
            case 'thanks':
                message = "🙏 **THANK YOU!** 🙏\n\nThank you for your order! We appreciate your business! 💖";
                break;
        }
        
        if (message) {
            this.sendMessage(message, 'seller');
        }
    }
    
    sendFoodRecommendation(foodType) {
        const recommendations = {
            'nasi padang': {
                text: `🍚 **NASI PADANG RECOMMENDATIONS** 🍚\n\n1. **Padang A - Nasi Rendang** - Rp 17,000\n   • Tender beef rendang with spices\n   • Served with rice and vegetables\n\n2. **Padang X - Nasi Ayam Bakar** - Rp 16,000\n   • Grilled chicken with special sauce\n   • Comes with rice and sambal\n\n3. **Warteg - Nasi Ayam Goreng** - Rp 15,000\n   • Crispy fried chicken\n   • Rice, tempe, tofu, and vegetables\n\n⭐ **Most Popular**: Nasi Rendang!\n⏰ **Preparation**: 10-15 minutes`,
                items: [
                    { name: 'Nasi Rendang', price: 17000, icon: '🍚' },
                    { name: 'Nasi Ayam Bakar', price: 16000, icon: '🍗' },
                    { name: 'Nasi Ayam Goreng', price: 15000, icon: '🍗' }
                ]
            },
            
            'something sweet': {
                text: `🍰 **SWEET TREATS & DESSERTS** 🍰\n\n• **Chocolate Cake** - Rp 25,000\n  Rich chocolate layers with frosting\n\n• **Pudding Special** - Rp 18,000\n  Caramel pudding with cream\n\n• **Pancake with Honey** - Rp 22,000\n  Fluffy pancakes with honey drizzle\n\n• **Ice Cream Sundae** - Rp 15,000\n  3 scoops with chocolate sauce\n\n🎯 **Best Seller**: Chocolate Cake!`,
                items: [
                    { name: 'Chocolate Cake', price: 25000, icon: '🍰' },
                    { name: 'Pudding Special', price: 18000, icon: '🍮' },
                    { name: 'Pancake with Honey', price: 22000, icon: '🥞' }
                ]
            },
            
            'best offer': {
                text: `🔥 **🔥 TODAY'S BEST OFFER! 🔥** 🔥\n\n🎉 **NASI PADANG SPECIAL + FREE DRINK** 🎉\n\n💰 **Only Rp 25,000** (Originally Rp 30,000)\n✅ Save Rp 5,000!\n\n📦 **INCLUDES:**\n1. Nasi Padang with your choice:\n   • Rendang OR Ayam Bakar OR Ayam Goreng\n2. 2 side dishes\n3. FREE Soft Drink\n4. Special sambal\n\n⏰ **LIMITED TIME OFFER!**\n📅 Today only until 10 PM\n\n🚀 **ORDER NOW TO GET THIS DEAL!**`,
                items: [
                    { name: 'Nasi Padang Special', price: 25000, icon: '🔥' }
                ]
            },
            
            'simple and cheap': {
                text: `💰 **SIMPLE & BUDGET-FRIENDLY** 💰\n\n• **Nasi Telur** - Rp 12,000\n  Rice with fried egg and vegetables\n\n• **Nasi Putih + Sayur** - Rp 10,000\n  Rice with mixed vegetables\n\n• **Sandwich** - Rp 15,000\n  Chicken/egg sandwich with mayo\n\n• **Mie Goreng** - Rp 13,000\n  Fried noodles with vegetables\n\n💡 **Great Value**: Nasi Telur combo!`,
                items: [
                    { name: 'Nasi Telur', price: 12000, icon: '🍳' },
                    { name: 'Sandwich', price: 15000, icon: '🥪' }
                ]
            }
        };
        
        const recommendation = recommendations[foodType];
        if (recommendation) {
            // Send the recommendation message
            this.sendMessage(recommendation.text, 'seller');
            
            // Send each food item as clickable for buyer
            if (this.userType === 'seller') {
                setTimeout(() => {
                    recommendation.items.forEach(item => {
                        this.sendFoodItemToBuyer(item.name, item.price, item.icon);
                    });
                }, 1500);
            }
        } else {
            this.sendMessage(`I recommend trying our ${foodType}!`, 'seller');
        }
    }
    
    sendWelcomeMessage() {
        // Only send if no messages yet
        setTimeout(() => {
            const buyerContainer = document.getElementById('messagesContainer');
            const sellerContainer = document.getElementById('sellerMessages');
            
            const hasMessages = (buyerContainer && buyerContainer.children.length > 1) ||
                               (sellerContainer && sellerContainer.children.length > 1);
            
            if (!hasMessages) {
                if (this.userType === 'buyer') {
                    this.sendMessage("👋 Hello! I'd like to order some food. What do you recommend today?", 'buyer');
                } else {
                    this.sendMessage("👋 Welcome to Food Store Chat! I'm ready to help you with your order.", 'seller');
                }
            }
        }, 2000);
    }
    
    // ===== ADMIN FUNCTIONS =====
    resetChat() {
        if (this.messagesRef) {
            this.showConfirmationDialog(
                'Final Confirmation',
                '🚨 <strong>LAST WARNING!</strong> 🚨<br><br>This will PERMANENTLY delete ALL chat messages from the database.<br><br><strong>This action cannot be undone!</strong>',
                () => {
                    this.messagesRef.remove()
                        .then(() => {
                            console.log('✅ Chat reset successfully!');
                            this.showSuccessMessage('Chat has been reset!');
                            
                            // Clear local messages
                            this.clearLocalMessages();
                            
                            // Send welcome message
                            setTimeout(() => {
                                if (this.userType === 'seller') {
                                    this.sendMessage('Chat has been reset. Welcome! 👋', 'seller');
                                }
                            }, 1000);
                        })
                        .catch(error => {
                            console.error('❌ Reset error:', error);
                            this.showErrorMessage('Error resetting chat: ' + error.message);
                        });
                },
                true
            );
        }
    }
    
    clearLocalMessages() {
        const buyerContainer = document.getElementById('messagesContainer');
        const sellerContainer = document.getElementById('sellerMessages');
        
        if (buyerContainer) {
            buyerContainer.innerHTML = `
                <div class="welcome-message">
                    <div class="welcome-bubble">
                        <i class="fas fa-broom welcome-icon"></i>
                        <h3>Chat Cleared</h3>
                        <p>Messages have been cleared. Start a new conversation!</p>
                    </div>
                </div>
            `;
        }
        
        if (sellerContainer) {
            sellerContainer.innerHTML = `
                <div class="welcome-message">
                    <div class="welcome-bubble">
                        <i class="fas fa-broom welcome-icon"></i>
                        <h3>Chat Cleared</h3>
                        <p>Messages have been cleared. Ready for new customers!</p>
                    </div>
                </div>
            `;
        }
        
        console.log('✅ Local messages cleared!');
        this.showSuccessMessage('Messages cleared from screen!');
    }
    
    sendTestMessage() {
        const testMessages = [
            "✅ This is a test message! System is working.",
            "🎯 Test: Food ordering chat is operational!",
            "📱 Test message from seller interface",
            "🍔 Test: Ready to take your order!"
        ];
        
        const randomMsg = testMessages[Math.floor(Math.random() * testMessages.length)];
        this.sendMessage(randomMsg, this.userType);
        this.showSuccessMessage('Test message sent!');
    }
    
    // ===== UI HELPER FUNCTIONS =====
    showConfirmationDialog(title, message, onConfirm, showCancel = true) {
        const dialog = document.createElement('div');
        dialog.className = 'confirmation-dialog';
        dialog.innerHTML = `
            <div class="confirmation-box">
                <h3><i class="fas fa-exclamation-triangle"></i> ${title}</h3>
                <p>${message}</p>
                <div class="confirmation-actions">
                    ${showCancel ? '<button class="confirm-btn cancel">Cancel</button>' : ''}
                    <button class="confirm-btn danger">Confirm</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        const confirmBtn = dialog.querySelector('.confirm-btn.danger');
        const cancelBtn = dialog.querySelector('.confirm-btn.cancel');
        
        confirmBtn.addEventListener('click', () => {
            document.body.removeChild(dialog);
            if (onConfirm) onConfirm();
        });
        
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                document.body.removeChild(dialog);
            });
        }
        
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) {
                document.body.removeChild(dialog);
            }
        });
    }
    
    showSuccessMessage(text) {
        this.showMessage(text, 'success');
    }
    
    showErrorMessage(text) {
        this.showMessage(text, 'error');
    }
    
    showMessage(text, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = type === 'error' ? 'error-message' : 'success-message';
        messageDiv.innerHTML = `
            <i class="fas fa-${type === 'error' ? 'exclamation-circle' : 'check-circle'}"></i>
            ${text}
        `;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            if (messageDiv.parentNode) {
                document.body.removeChild(messageDiv);
            }
        }, 5000);
    }
    
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.altKey && e.key === 'r' && this.userType === 'seller') {
                e.preventDefault();
                this.showConfirmationDialog(
                    'Keyboard Shortcut',
                    'Reset all chat messages?',
                    () => this.resetChat()
                );
            }
            
            if (e.ctrlKey && e.altKey && e.key === 'c' && this.userType === 'seller') {
                e.preventDefault();
                this.clearLocalMessages();
            }
            
            if (e.ctrlKey && e.altKey && e.key === 't' && this.userType === 'seller') {
                e.preventDefault();
                this.sendTestMessage();
            }
            
            // Cart toggle shortcut (C key)
            if (e.key === 'c' && e.altKey && this.userType === 'buyer') {
                e.preventDefault();
                this.toggleCart();
            }
        });
    }
}

// Initialize app when page loads
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Page loaded, starting Food Chat App...");
    window.foodChatApp = new FoodChatApp();
});