#!/bin/bash
# agriSakha AI - Quick Reference Commands

# ============================================================
# SETUP COMMANDS
# ============================================================

# 1. Install Dependencies
cd backend && pip install -r requirements.txt
cd ../ai-service && pip install -r requirements.txt
cd ../frontend && npm install
cd ..

# 2. Database Setup
psql -U postgres -c "CREATE DATABASE agridb;"
cd backend && psql -U postgres -d agridb -f database/schema.sql

# ============================================================
# STARTUP COMMANDS (Run in separate terminals)
# ============================================================

# Terminal 1: AI Service (Port 8001)
cd ai-service
python -m uvicorn main:app --reload --port 8001

# Terminal 2: Backend (Port 8000)
cd backend
python -m uvicorn main:app --reload --port 8000

# Terminal 3: Frontend (Port 5173)
cd frontend
npm run dev

# Terminal 4 (Optional): Access Frontend
start http://localhost:5173

# ============================================================
# HEALTH CHECKS
# ============================================================

# Backend Health
curl http://localhost:8000/

# AI Service Health
curl http://localhost:8001/

# ============================================================
# CROP RECOMMENDATION API
# ============================================================

curl -X POST http://localhost:8000/crop/predict \
  -H "Content-Type: application/json" \
  -d '{
    "farm_name": "Test Farm",
    "location": "Chennai",
    "farm_type": "field",
    "field_area_ha": 2.5,
    "crop_name": "Paddy",
    "ph": 6.8,
    "rainfall_mm": 1200,
    "npk": {"N": 45, "P": 20, "K": 30}
  }'

# ============================================================
# DISEASE DETECTION API
# ============================================================

curl -X POST http://localhost:8000/disease/scan \
  -F "image=@tests/test_disease.png" \
  -F "farm_name=Test Farm" \
  -F "location=Chennai" \
  -F "crop_name=Paddy"

# ============================================================
# FERTILIZER PLANNING API
# ============================================================

curl -X POST http://localhost:8000/fertilizer/plan \
  -H "Content-Type: application/json" \
  -d '{
    "farm_name": "Test Farm",
    "location": "Chennai",
    "crop_name": "Paddy",
    "growth_stage": "vegetative",
    "current_npk": {"N": 40, "P": 15, "K": 20}
  }'

# ============================================================
# LIFECYCLE GENERATION API
# ============================================================

curl -X POST http://localhost:8000/lifecycle/generate \
  -H "Content-Type: application/json" \
  -d '{
    "farm_name": "Test Farm",
    "location": "Chennai",
    "farm_type": "field",
    "crop_name": "Paddy",
    "sowing_date": "2024-06-15"
  }'

# ============================================================
# AI ASSISTANT CHATBOX API
# ============================================================

curl -X POST http://localhost:8000/assistant/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "How do I grow paddy?",
    "farm_name": "Test Farm",
    "location": "Chennai",
    "crop_name": "Paddy"
  }'

# Test Tamil:
curl -X POST http://localhost:8000/assistant/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "பயிர் சுழற்சி பற்றி சொல்லுங்கள்",
    "farm_name": "Test Farm",
    "location": "Chennai",
    "crop_name": "Paddy"
  }'

# ============================================================
# WEATHER API
# ============================================================

curl http://localhost:8000/weather?location=Chennai

# ============================================================
# DASHBOARD API
# ============================================================

curl http://localhost:8000/dashboard/overview?farm_name=Test%20Farm

# ============================================================
# NOTIFICATIONS API
# ============================================================

curl http://localhost:8000/notifications?farm_name=Test%20Farm

# ============================================================
# TIMELINE APIS
# ============================================================

# Get today's tasks
curl http://localhost:8000/timeline/today?farm_name=Test%20Farm

# Infer current state from image
curl -X POST http://localhost:8000/timeline/infer-current \
  -F "farm_name=Test Farm" \
  -F "location=Chennai" \
  -F "crop_name=Paddy" \
  -F "farm_type=field" \
  -F "field_summary=Field looks healthy" \
  -F "image=@path/to/image.jpg"

# Submit task with photo
curl -X POST http://localhost:8000/timeline/task/submit \
  -F "image=@path/to/evidence.jpg" \
  -F "farm_name=Test Farm" \
  -F "location=Chennai" \
  -F "crop_name=Paddy" \
  -F "task_title=Irrigate field" \
  -F "task_date=2024-06-15" \
  -F "farmer_note=Completed irrigation"

# ============================================================
# SOIL REPORT UPLOAD API
# ============================================================

curl -X POST http://localhost:8000/soil/upload \
  -F "file=@soil_report.pdf" \
  -F "farm_name=Test Farm" \
  -F "location=Chennai" \
  -F "farm_type=field"

# ============================================================
# TESTING COMMANDS
# ============================================================

# Run all backend tests
cd tests
python test_e2e_backend.py

# ============================================================
# DEBUGGING & LOG VIEW
# ============================================================

# View backend logs (on Linux/Mac)
tail -f backend.log

# Clear Django/Python cache
find . -type d -name __pycache__ -exec rm -r {} +

# Check Python environment
python --version
pip list

# Check Node environment
node --version
npm --version

# ============================================================
# DATABASE COMMANDS
# ============================================================

# Connect to database
psql -U postgres -d agridb

# View all tables
\dt

# View specific table
SELECT * FROM farms;

# Count records
SELECT COUNT(*) FROM farms;

# Exit
\q

# Backup database
pg_dump -U postgres agridb > agridb_backup.sql

# Restore database
psql -U postgres agridb < agridb_backup.sql

# ============================================================
# PORT MANAGEMENT
# ============================================================

# Windows: Find process on port 8000
netstat -ano | findstr :8000

# Kill process on Windows
taskkill /PID [PID] /F

# Linux/Mac: Find process on port 8000
lsof -i :8000

# Kill process on Linux/Mac
kill -9 [PID]

# ============================================================
# ENVIRONMENT VARIABLES (.env)
# ============================================================

# Template for backend/.env
PORT=8000
HOST=0.0.0.0
DB_NAME=agridb
DB_USER=postgres
DB_PASSWORD=thilak07
DB_HOST=localhost
DB_PORT=5432
DATABASE_URL=postgresql://postgres:thilak07@localhost:5432/agridb
WEATHER_API_KEY=YOUR_WEATHER_API_KEY
OPENWEATHER_API_KEY=YOUR_OPENWEATHER_API_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
UPLOAD_DIR=../uploads
YOLO_SERVICE_URL=http://127.0.0.1:8001/predict

# ============================================================
# COMMON ISSUES & SOLUTIONS
# ============================================================

# Issue: ModuleNotFoundError
# Solution:
pip install -r requirements.txt
python -m pip install --upgrade pip

# Issue: Port already in use
# Solution: Kill existing process
# (See PORT MANAGEMENT section above)

# Issue: Database connection refused
# Solution: Start PostgreSQL
# Windows: Services → PostgreSQL → Start
# Linux: sudo systemctl start postgresql

# Issue: Frontend not reacting to changes
# Solution: Clear npm cache
cd frontend
npm cache clean --force
rm -r node_modules package-lock.json
npm install
npm run dev

# Issue: YOLO model not found
# Solution: Model auto-downloads on first run
# Check ai-service folder for best.pt or yolov8n.pt

# ============================================================
# PERFORMANCE MONITORING
# ============================================================

# Check API response time
curl -w "\n%{time_total}s total\n" http://localhost:8000/

# Monitor resources (Linux/Mac)
top
htop

# ============================================================
# GIT COMMANDS
# ============================================================

# View changes
git status
git diff

# Commit changes
git add .
git commit -m "Fix: description"

# Push changes
git push origin main

# Pull latest
git pull origin main

# ============================================================
# USEFUL RESOURCES
# ============================================================

# Documentation Files:
# - END_TO_END_SETUP_GUIDE.md → Detailed setup
# - FRONTEND_TEST_CHECKLIST.md → Frontend tests
# - PROJECT_OVERVIEW.md → Architecture & features
# - QUICK_START.bat → Interactive setup (Windows)

# API Documentation:
# - Swagger: http://localhost:8000/docs
# - ReDoc: http://localhost:8000/redoc

# Browser DevTools:
# - F12 → Console → Check for errors
# - F12 → Network → See API calls
# - F12 → Application → View localStorage

# ============================================================
# HELPFUL ONE-LINERS
# ============================================================

# Run all services in background (Linux/Mac)
cd ai-service && python -m uvicorn main:app --port 8001 &
cd ../backend && python -m uvicorn main:app --port 8000 &
cd ../frontend && npm run dev &

# Check all services are running
curl -s http://localhost:8000/ && echo "Backend OK" || echo "Backend DOWN"
curl -s http://localhost:8001/ && echo "AI OK" || echo "AI DOWN"

# Kill all Python processes
pkill -f "uvicorn"

# Full cleanup and restart
pkill -f "uvicorn"; pkill -f "npm"; sleep 2; cd ai-service && python -m uvicorn main:app --port 8001 & cd ../backend && python -m uvicorn main:app --port 8000 & cd ../frontend && npm run dev &

# ============================================================
# QUICK TESTING SCENARIOS
# ============================================================

# Scenario 1: Test Crop Recommendation
echo "Testing Crop Recommendations..."
curl -s -X POST http://localhost:8000/crop/predict \
  -H "Content-Type: application/json" \
  -d '{"farm_name":"Test","location":"Chennai","farm_type":"field","field_area_ha":2.5,"crop_name":"Paddy","ph":6.8,"rainfall_mm":1200,"npk":{"N":45,"P":20,"K":30}}' | python -m json.tool

# Scenario 2: Test AI Chat
echo "Testing AI Chat..."
curl -s -X POST http://localhost:8000/assistant/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"How to grow paddy?","farm_name":"Test","location":"Chennai","crop_name":"Paddy"}' | python -m json.tool

# Scenario 3: Test Weather
echo "Testing Weather..."
curl -s http://localhost:8000/weather?location=Chennai | python -m json.tool

# ============================================================
# NOTES FOR DEVELOPERS
# ============================================================

# 1. Always run tests before committing
# 2. Check browser console (F12) for frontend errors
# 3. Monitor backend terminal for error logs
# 4. Use Postman/Insomnia for API testing
# 5. Keep .env credentials secure (don't commit)
# 6. Test multilingual support (Tamil/Hindi/English)
# 7. Verify voice works on Chrome/Edge
# 8. Check responsive design on mobile
# 9. Monitor database query performance
# 10. Document any new endpoints

# ============================================================
