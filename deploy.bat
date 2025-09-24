@echo off
echo 🎮 Minecraft 2D - GitHub Deployment Script
echo ==========================================

echo.
echo Step 1: Initializing Git repository...
git init

echo.
echo Step 2: Adding all files...
git add .

echo.
echo Step 3: Creating initial commit...
git commit -m "🎮 Initial commit: Minecraft 2D Browser Game

- Complete 2D Minecraft-style game engine
- Procedural world generation with rolling hills
- Physics engine with gravity and collision detection
- Block building system (break/place blocks)
- 4 block types: Grass, Dirt, Stone, Wood
- Inventory system with visual selection
- Player character with smooth movement
- Health system with heart display
- Responsive Minecraft-themed UI
- Built with vanilla JavaScript, HTML5 Canvas, CSS3

Ready to play! 🏗️⛏️"

echo.
echo Step 4: Setting up remote repository...
echo Please create a repository on GitHub first, then run:
echo git remote add origin https://github.com/YOUR_USERNAME/minecraft-2d.git
echo git branch -M main
echo git push -u origin main

echo.
echo 🎉 Repository initialized! 
echo 📝 Next steps:
echo 1. Create a new repository on GitHub.com
echo 2. Copy the repository URL
echo 3. Run the git remote add command shown above
echo 4. Run git push -u origin main

pause