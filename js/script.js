// Minecraft 2D Game Engine
class MinecraftGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;
        
        // Game constants
        this.BLOCK_SIZE = 32;
        this.WORLD_WIDTH = 150;
        this.WORLD_HEIGHT = 40;
        this.GRAVITY = 0.5;
        this.JUMP_FORCE = -12;
        this.MOVE_SPEED = 5;
        
        // Camera
        this.camera = { x: 0, y: 0 };
        
        // World data
        this.world = [];
        this.player = {
            x: 400,
            y: 300,
            width: 24,
            height: 32,
            velX: 0,
            velY: 0,
            onGround: false,
            health: 10
        };
        
        // Input handling
        this.keys = {};
        this.mouse = { x: 0, y: 0, leftPressed: false, rightPressed: false };
        
        // Block types
        this.BLOCK_TYPES = {
            AIR: 0,
            GRASS: 1,
            DIRT: 2,
            STONE: 3,
            WOOD: 4
        };
        
        // Block colors
        this.BLOCK_COLORS = {
            [this.BLOCK_TYPES.GRASS]: '#32CD32',
            [this.BLOCK_TYPES.DIRT]: '#8B4513',
            [this.BLOCK_TYPES.STONE]: '#808080',
            [this.BLOCK_TYPES.WOOD]: '#DEB887'
        };
        
        // Inventory
        this.inventory = {
            [this.BLOCK_TYPES.GRASS]: 64,
            [this.BLOCK_TYPES.DIRT]: 32,
            [this.BLOCK_TYPES.STONE]: 16,
            [this.BLOCK_TYPES.WOOD]: 8
        };
        
        this.selectedBlock = this.BLOCK_TYPES.GRASS;
        
        // Initialize the game
        this.setupEventListeners();
        this.generateWorld();
        this.updateInventoryUI();
        this.updateHealthUI();
        this.gameLoop();
    }
    
    setupEventListeners() {
        // Keyboard input
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            
            // Number keys for inventory selection
            if (e.key >= '1' && e.key <= '4') {
                const blockTypes = [this.BLOCK_TYPES.GRASS, this.BLOCK_TYPES.DIRT, this.BLOCK_TYPES.STONE, this.BLOCK_TYPES.WOOD];
                this.selectedBlock = blockTypes[parseInt(e.key) - 1];
                this.updateInventorySelection();
            }
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse input
        this.canvas.addEventListener('mousedown', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
            
            if (e.button === 0) { // Left click
                this.mouse.leftPressed = true;
                this.breakBlock();
            } else if (e.button === 2) { // Right click
                this.mouse.rightPressed = true;
                this.placeBlock();
            }
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) this.mouse.leftPressed = false;
            if (e.button === 2) this.mouse.rightPressed = false;
        });
        
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Inventory slot clicks
        document.querySelectorAll('.inventory-slot').forEach((slot, index) => {
            slot.addEventListener('click', () => {
                const blockTypes = [this.BLOCK_TYPES.GRASS, this.BLOCK_TYPES.DIRT, this.BLOCK_TYPES.STONE, this.BLOCK_TYPES.WOOD];
                this.selectedBlock = blockTypes[index];
                this.updateInventorySelection();
            });
        });
    }

    generateWorld() {
        // Initialize world with air
        this.world = [];
        for (let y = 0; y < this.WORLD_HEIGHT; y++) {
            this.world[y] = [];
            for (let x = 0; x < this.WORLD_WIDTH; x++) {
                this.world[y][x] = this.BLOCK_TYPES.AIR;
            }
        }
        
        // Generate terrain with rolling hills
        for (let x = 0; x < this.WORLD_WIDTH; x++) {
            // Create height variation using sine waves for rolling hills
            const baseHeight = this.WORLD_HEIGHT - 10;
            const noise1 = Math.sin(x * 0.02) * 3;
            const noise2 = Math.sin(x * 0.05) * 2;
            const noise3 = Math.sin(x * 0.1) * 1;
            const height = Math.floor(baseHeight + noise1 + noise2 + noise3);
            
            // Place grass on top
            if (height >= 0 && height < this.WORLD_HEIGHT) {
                this.world[height][x] = this.BLOCK_TYPES.GRASS;
                
                // Place dirt layers below grass
                for (let y = height + 1; y < height + 4 && y < this.WORLD_HEIGHT; y++) {
                    this.world[y][x] = this.BLOCK_TYPES.DIRT;
                }
                
                // Place stone at the bottom layers
                for (let y = height + 4; y < this.WORLD_HEIGHT; y++) {
                    this.world[y][x] = this.BLOCK_TYPES.STONE;
                }
            }
        }
        
        // Add some random wood blocks (trees)
        for (let i = 0; i < 20; i++) {
            const x = Math.floor(Math.random() * this.WORLD_WIDTH);
            let y = 0;
            
            // Find the ground level
            while (y < this.WORLD_HEIGHT - 1 && this.world[y][x] === this.BLOCK_TYPES.AIR) {
                y++;
            }
            
            // Place wood blocks above ground
            if (y > 3) {
                for (let treeY = y - 3; treeY < y; treeY++) {
                    this.world[treeY][x] = this.BLOCK_TYPES.WOOD;
                }
            }
        }
    }

    updatePlayer() {
        // Handle input
        if (this.keys['a'] || this.keys['arrowleft']) {
            this.player.velX = -this.MOVE_SPEED;
        } else if (this.keys['d'] || this.keys['arrowright']) {
            this.player.velX = this.MOVE_SPEED;
        } else {
            this.player.velX *= 0.8; // Friction
        }
        
        // Jump
        if ((this.keys['w'] || this.keys[' '] || this.keys['arrowup']) && this.player.onGround) {
            this.player.velY = this.JUMP_FORCE;
            this.player.onGround = false;
        }
        
        // Apply gravity
        this.player.velY += this.GRAVITY;
        
        // Update position
        this.player.x += this.player.velX;
        this.player.y += this.player.velY;
        
        // Collision detection
        this.handleCollisions();
        
        // Update camera to follow player
        this.camera.x = this.player.x - this.canvas.width / 2;
        this.camera.y = this.player.y - this.canvas.height / 2;
        
        // Keep camera within world bounds
        this.camera.x = Math.max(0, Math.min(this.camera.x, this.WORLD_WIDTH * this.BLOCK_SIZE - this.canvas.width));
        this.camera.y = Math.max(0, Math.min(this.camera.y, this.WORLD_HEIGHT * this.BLOCK_SIZE - this.canvas.height));
    }
    
    handleCollisions() {
        const playerLeft = this.player.x;
        const playerRight = this.player.x + this.player.width;
        const playerTop = this.player.y;
        const playerBottom = this.player.y + this.player.height;
        
        // Get the blocks around the player
        const leftTile = Math.floor(playerLeft / this.BLOCK_SIZE);
        const rightTile = Math.floor(playerRight / this.BLOCK_SIZE);
        const topTile = Math.floor(playerTop / this.BLOCK_SIZE);
        const bottomTile = Math.floor(playerBottom / this.BLOCK_SIZE);
        
        this.player.onGround = false;
        
        // Check collisions with blocks
        for (let y = topTile; y <= bottomTile; y++) {
            for (let x = leftTile; x <= rightTile; x++) {
                if (this.isValidPosition(x, y) && this.world[y][x] !== this.BLOCK_TYPES.AIR) {
                    const blockLeft = x * this.BLOCK_SIZE;
                    const blockRight = (x + 1) * this.BLOCK_SIZE;
                    const blockTop = y * this.BLOCK_SIZE;
                    const blockBottom = (y + 1) * this.BLOCK_SIZE;
                    
                    // Check if player is colliding with this block
                    if (playerLeft < blockRight && playerRight > blockLeft &&
                        playerTop < blockBottom && playerBottom > blockTop) {
                        
                        // Vertical collision
                        if (this.player.velY > 0 && playerTop < blockTop) {
                            // Landing on top of block
                            this.player.y = blockTop - this.player.height;
                            this.player.velY = 0;
                            this.player.onGround = true;
                        } else if (this.player.velY < 0 && playerBottom > blockBottom) {
                            // Hitting block from below
                            this.player.y = blockBottom;
                            this.player.velY = 0;
                        }
                        
                        // Horizontal collision
                        if (this.player.velX > 0 && playerLeft < blockLeft) {
                            // Moving right into block
                            this.player.x = blockLeft - this.player.width;
                            this.player.velX = 0;
                        } else if (this.player.velX < 0 && playerRight > blockRight) {
                            // Moving left into block
                            this.player.x = blockRight;
                            this.player.velX = 0;
                        }
                    }
                }
            }
        }
        
        // Keep player within world bounds
        if (this.player.x < 0) {
            this.player.x = 0;
            this.player.velX = 0;
        }
        if (this.player.x + this.player.width > this.WORLD_WIDTH * this.BLOCK_SIZE) {
            this.player.x = this.WORLD_WIDTH * this.BLOCK_SIZE - this.player.width;
            this.player.velX = 0;
        }
        
        // Death condition
        if (this.player.y > this.WORLD_HEIGHT * this.BLOCK_SIZE) {
            this.respawnPlayer();
        }
    }

    breakBlock() {
        const worldX = Math.floor((this.mouse.x + this.camera.x) / this.BLOCK_SIZE);
        const worldY = Math.floor((this.mouse.y + this.camera.y) / this.BLOCK_SIZE);
        
        if (this.isValidPosition(worldX, worldY) && this.world[worldY][worldX] !== this.BLOCK_TYPES.AIR) {
            // Check if block is within reach
            const blockCenterX = worldX * this.BLOCK_SIZE + this.BLOCK_SIZE / 2;
            const blockCenterY = worldY * this.BLOCK_SIZE + this.BLOCK_SIZE / 2;
            const playerCenterX = this.player.x + this.player.width / 2;
            const playerCenterY = this.player.y + this.player.height / 2;
            
            const distance = Math.sqrt(
                Math.pow(blockCenterX - playerCenterX, 2) +
                Math.pow(blockCenterY - playerCenterY, 2)
            );
            
            if (distance <= 150) { // Reach distance
                const blockType = this.world[worldY][worldX];
                this.world[worldY][worldX] = this.BLOCK_TYPES.AIR;
                
                // Add to inventory
                if (this.inventory[blockType] !== undefined) {
                    this.inventory[blockType]++;
                    this.updateInventoryUI();
                }
            }
        }
    }
    
    placeBlock() {
        if (this.inventory[this.selectedBlock] > 0) {
            const worldX = Math.floor((this.mouse.x + this.camera.x) / this.BLOCK_SIZE);
            const worldY = Math.floor((this.mouse.y + this.camera.y) / this.BLOCK_SIZE);
            
            if (this.isValidPosition(worldX, worldY) && this.world[worldY][worldX] === this.BLOCK_TYPES.AIR) {
                // Check if block is within reach
                const blockCenterX = worldX * this.BLOCK_SIZE + this.BLOCK_SIZE / 2;
                const blockCenterY = worldY * this.BLOCK_SIZE + this.BLOCK_SIZE / 2;
                const playerCenterX = this.player.x + this.player.width / 2;
                const playerCenterY = this.player.y + this.player.height / 2;
                
                const distance = Math.sqrt(
                    Math.pow(blockCenterX - playerCenterX, 2) +
                    Math.pow(blockCenterY - playerCenterY, 2)
                );
                
                if (distance <= 150) { // Reach distance
                    // Make sure we're not placing a block inside the player
                    const playerLeft = this.player.x;
                    const playerRight = this.player.x + this.player.width;
                    const playerTop = this.player.y;
                    const playerBottom = this.player.y + this.player.height;
                    
                    const blockLeft = worldX * this.BLOCK_SIZE;
                    const blockRight = (worldX + 1) * this.BLOCK_SIZE;
                    const blockTop = worldY * this.BLOCK_SIZE;
                    const blockBottom = (worldY + 1) * this.BLOCK_SIZE;
                    
                    if (!(playerLeft < blockRight && playerRight > blockLeft &&
                          playerTop < blockBottom && playerBottom > blockTop)) {
                        this.world[worldY][worldX] = this.selectedBlock;
                        this.inventory[this.selectedBlock]--;
                        this.updateInventoryUI();
                    }
                }
            }
        }
    }
    
    isValidPosition(x, y) {
        return x >= 0 && x < this.WORLD_WIDTH && y >= 0 && y < this.WORLD_HEIGHT;
    }
    
    respawnPlayer() {
        this.player.x = 400;
        this.player.y = 200;
        this.player.velX = 0;
        this.player.velY = 0;
        this.player.health = Math.max(0, this.player.health - 1);
        this.updateHealthUI();
    }

    render() {
        // Clear canvas with sky blue background
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw world blocks
        const startX = Math.floor(this.camera.x / this.BLOCK_SIZE);
        const endX = Math.min(startX + Math.ceil(this.canvas.width / this.BLOCK_SIZE) + 1, this.WORLD_WIDTH);
        const startY = Math.floor(this.camera.y / this.BLOCK_SIZE);
        const endY = Math.min(startY + Math.ceil(this.canvas.height / this.BLOCK_SIZE) + 1, this.WORLD_HEIGHT);
        
        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                if (this.isValidPosition(x, y) && this.world[y][x] !== this.BLOCK_TYPES.AIR) {
                    const blockX = x * this.BLOCK_SIZE - this.camera.x;
                    const blockY = y * this.BLOCK_SIZE - this.camera.y;
                    
                    // Draw block
                    this.ctx.fillStyle = this.BLOCK_COLORS[this.world[y][x]];
                    this.ctx.fillRect(blockX, blockY, this.BLOCK_SIZE, this.BLOCK_SIZE);
                    
                    // Draw block border
                    this.ctx.strokeStyle = '#000000';
                    this.ctx.lineWidth = 1;
                    this.ctx.strokeRect(blockX, blockY, this.BLOCK_SIZE, this.BLOCK_SIZE);
                    
                    // Add texture effect
                    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                    this.ctx.fillRect(blockX, blockY, this.BLOCK_SIZE / 2, this.BLOCK_SIZE / 2);
                    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
                    this.ctx.fillRect(blockX + this.BLOCK_SIZE / 2, blockY + this.BLOCK_SIZE / 2, this.BLOCK_SIZE / 2, this.BLOCK_SIZE / 2);
                }
            }
        }
        
        // Draw player
        const playerScreenX = this.player.x - this.camera.x;
        const playerScreenY = this.player.y - this.camera.y;
        
        // Player body
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(playerScreenX + 4, playerScreenY + 8, 16, 24);
        
        // Player head
        this.ctx.fillStyle = '#FDBCB4';
        this.ctx.fillRect(playerScreenX + 6, playerScreenY, 12, 12);
        
        // Player eyes
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(playerScreenX + 8, playerScreenY + 3, 2, 2);
        this.ctx.fillRect(playerScreenX + 14, playerScreenY + 3, 2, 2);
        
        // Player arms
        this.ctx.fillStyle = '#FDBCB4';
        this.ctx.fillRect(playerScreenX, playerScreenY + 12, 4, 12);
        this.ctx.fillRect(playerScreenX + 20, playerScreenY + 12, 4, 12);
        
        // Player legs
        this.ctx.fillStyle = '#0000FF';
        this.ctx.fillRect(playerScreenX + 6, playerScreenY + 24, 5, 8);
        this.ctx.fillRect(playerScreenX + 13, playerScreenY + 24, 5, 8);
        
        // Draw outline around player
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(playerScreenX, playerScreenY, this.player.width, this.player.height);
    }
    
    updateInventoryUI() {
        const blockCounts = ['grass-count', 'dirt-count', 'stone-count', 'wood-count'];
        const blockTypes = [this.BLOCK_TYPES.GRASS, this.BLOCK_TYPES.DIRT, this.BLOCK_TYPES.STONE, this.BLOCK_TYPES.WOOD];
        
        blockCounts.forEach((countId, index) => {
            const element = document.getElementById(countId);
            if (element) {
                element.textContent = this.inventory[blockTypes[index]];
            }
        });
    }
    
    updateInventorySelection() {
        document.querySelectorAll('.inventory-slot').forEach(slot => slot.classList.remove('selected'));
        
        const blockTypes = [this.BLOCK_TYPES.GRASS, this.BLOCK_TYPES.DIRT, this.BLOCK_TYPES.STONE, this.BLOCK_TYPES.WOOD];
        const selectedIndex = blockTypes.indexOf(this.selectedBlock);
        
        if (selectedIndex >= 0) {
            const slots = document.querySelectorAll('.inventory-slot');
            if (slots[selectedIndex]) {
                slots[selectedIndex].classList.add('selected');
            }
        }
    }
    
    updateHealthUI() {
        const heartsContainer = document.getElementById('hearts');
        if (heartsContainer) {
            heartsContainer.innerHTML = '';
            for (let i = 0; i < this.player.health; i++) {
                const heart = document.createElement('div');
                heart.className = 'heart';
                heartsContainer.appendChild(heart);
            }
        }
    }
    
    gameLoop() {
        this.updatePlayer();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Initialize the game and website functionality
document.addEventListener('DOMContentLoaded', function() {
    // Smooth scrolling for navigation links
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
    
    // Create floating blocks animation in hero section
    function createFloatingBlocks() {
        const blocksContainer = document.getElementById('blocks');
        const blockEmojis = ['🌱', '🟤', '⬜', '🟨'];
        const blockCount = 15;

        for (let i = 0; i < blockCount; i++) {
            const block = document.createElement('div');
            block.className = 'floating-block';
            block.textContent = blockEmojis[Math.floor(Math.random() * blockEmojis.length)];
            
            // Random positioning
            block.style.left = Math.random() * 100 + '%';
            block.style.top = Math.random() * 100 + '%';
            
            // Random animation delay
            block.style.animationDelay = Math.random() * 4 + 's';
            
            blocksContainer.appendChild(block);
        }
    }
    
    // Initialize floating blocks
    createFloatingBlocks();
    
    // Initialize the Minecraft 2D game
    let game = null;
    const gameCanvas = document.getElementById('gameCanvas');
    
    if (gameCanvas) {
        // Initialize game when the game section becomes visible
        const gameObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !game) {
                    game = new MinecraftGame('gameCanvas');
                    gameObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        
        gameObserver.observe(gameCanvas.parentElement);
    }
    
    // CTA Button interaction - scroll to game
    const ctaButton = document.querySelector('.cta-button');
    if (ctaButton) {
        ctaButton.addEventListener('click', function() {
            const gameSection = document.getElementById('game');
            if (gameSection) {
                gameSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    }
    
    // Navigation background change on scroll
    window.addEventListener('scroll', function() {
        const nav = document.querySelector('.nav-container');
        const scrolled = window.pageYOffset;
        
        if (scrolled > 100) {
            nav.style.backgroundColor = 'rgba(34, 139, 34, 0.95)';
        } else {
            nav.style.backgroundColor = 'var(--secondary-bg)';
        }
    });
    
    console.log('Minecraft 2D initialized!');
    console.log('Use WASD or arrow keys to move, mouse to break/place blocks.');
    console.log('Press 1-4 to select different block types.');
});

// Block crafting messages
const minecraftMessages = [
    "World generating...",
    "Grass blocks ready for placement...", 
    "Mining operations active...",
    "New chunks loaded...",
    "Player position updated...",
    "Inventory synchronized...",
    "Physics engine running...",
    "Collision detection optimized..."
];

// Display random Minecraft messages in console
setInterval(() => {
    const message = minecraftMessages[Math.floor(Math.random() * minecraftMessages.length)];
    console.log(`%c[MINECRAFT 2D]: ${message}`, 'color: #32CD32; font-family: monospace; font-weight: bold;');
}, 8000);
