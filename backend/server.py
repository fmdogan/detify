from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta, timezone
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import asyncio
from contextlib import asynccontextmanager
from pymongo.mongo_client import MongoClient
from pymongo.server_api import ServerApi

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
# mongo_url = os.getenv('MONGO_URL', 'mongodb://localhost:27017/')
# client = AsyncIOMotorClient(mongo_url)
# db = client[os.getenv('DB_NAME', 'dietitian_app')]

# geçici tlsAllowInvalidCertificates kaldırılacak, gerçek çözüm bulunacak
# https://www.mongodb.com/community/forums/t/ssl-handshake-failed-with-motor-and-mongodb-atlas/175150
# kendi mongodb uri'si eklenecek
uri = "mongodb+srv://fatihmd47_db_user:KDDCPQz0iq7Ll1mJ@cluster0.zvc3s2j.mongodb.net/?appName=Cluster0"
client = MongoClient(uri, server_api=ServerApi('1'), tlsAllowInvalidCertificates=True)
print("***** CLIENT= " + str(client.address))
db = client.get_database("detify")
try:
    client.admin.command("ping")
    print("Connected to MongoDB successfully")
except Exception as e:
    print(f"Error connecting to MongoDB: {e}")

# Emergent LLM Key
EMERGENT_LLM_KEY = os.getenv('EMERGENT_LLM_KEY', '')

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create the main app
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup and shutdown tasks."""
    try:
        # Attempt to run DB seeding on startup (seed_database is defined later)
        try:
            await seed_database()
        except Exception as e:
            logging.getLogger(__name__).error(f"Startup seed failed: {e}")
        yield
    finally:
        # Ensure DB client is closed on shutdown
        client.close()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    weight: float  # kg
    height: float  # cm
    age: int
    target_weight: float  # kg
    language: str = "tr"  # tr, en, de
    daily_water_goal: float = 0  # calculated based on weight
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserProfileCreate(BaseModel):
    weight: float
    height: float
    age: int
    target_weight: float
    language: str = "tr"

class MealPlan(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    day: int  # 1-7
    meal_type: str  # breakfast, lunch, dinner, snack
    name: dict  # {"tr": "...", "en": "...", "de": "..."}
    description: dict
    ingredients: dict
    calories: int
    youtube_search_query: str

class Exercise(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category: str  # cardio, strength, flexibility, hiit
    name: dict
    description: dict
    duration_minutes: int
    calories_burned: int
    youtube_search_query: str

class FastingSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    start_time: datetime
    status: str = "active"  # active, completed, cancelled
    created_at: datetime = Field(default_factory=datetime.utcnow)

class FastingSessionCreate(BaseModel):
    user_id: str

class WaterLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    amount_ml: int = 250  # default glass
    logged_at: datetime = Field(default_factory=datetime.utcnow)

class WaterLogCreate(BaseModel):
    user_id: str
    amount_ml: int = 250

class MealAnalysisRequest(BaseModel):
    user_id: str
    image_base64: str
    language: str = "tr"

class MealAnalysis(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    image_base64: str
    analysis: dict  # {calories, diet_suitable, suggestions, exercise_needed}
    language: str
    analyzed_at: datetime = Field(default_factory=datetime.utcnow)

class MotivationImage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    image_url: str
    category: str = "body_goals"

# ==================== USER PROFILE ====================

@api_router.post("/users/profile", response_model=UserProfile)
async def create_user_profile(profile: UserProfileCreate):
    # Calculate daily water goal (30ml per kg)
    daily_water = profile.weight * 30
    
    profile_dict = profile.model_dump()
    profile_dict['daily_water_goal'] = daily_water
    user_profile = UserProfile(**profile_dict)
    try:
        db.get_collection("users").insert_one(user_profile.model_dump())
    except Exception as e:
        logger.error(f"Error inserting user profile: {e}")
        raise HTTPException(status_code=500, detail="Failed to create user profile")
    return user_profile

@api_router.get("/users/profile/{user_id}", response_model=UserProfile)
async def get_user_profile(user_id: str):
    user = db.get_collection("users").find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserProfile(**user)

@api_router.put("/users/profile/{user_id}", response_model=UserProfile)
async def update_user_profile(user_id: str, profile: UserProfileCreate):
    user = db.get_collection("users").find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    daily_water = profile.weight * 30
    update_data = profile.model_dump()
    update_data['daily_water_goal'] = daily_water

    db.get_collection("users").update_one({"id": user_id}, {"$set": update_data})

    updated_user = db.get_collection("users").find_one({"id": user_id})
    return UserProfile(**updated_user)

# ==================== MEAL PLANS ====================

@api_router.get("/meal-plans", response_model=List[MealPlan])
async def get_meal_plans(language: str = "tr"):
    plans = list(db.get_collection("meal_plans").find().limit(1000))
    return [MealPlan(**plan) for plan in plans]

@api_router.get("/meal-plans/day/{day}", response_model=List[MealPlan])
async def get_meal_plans_by_day(day: int):
    try:
        if day < 1 or day > 7:
            raise HTTPException(status_code=400, detail="Day must be between 1 and 7")

        plans = list(db.get_collection("meal_plans").find({"day": day}).limit(1000))
        return [MealPlan(**plan) for plan in plans]
    except Exception as e:
        logging.error(f"Error get_meal_plans_by_day: {str(e)}")
        raise HTTPException(status_code=500, detail=f"get_meal_plans_by_day failed: {str(e)}")


# ==================== EXERCISES ====================

@api_router.get("/exercises", response_model=List[Exercise])
async def get_exercises(category: Optional[str] = None):
    query = {"category": category} if category else {}
    exercises = list(db.get_collection("exercises").find(query).limit(1000))
    return [Exercise(**ex) for ex in exercises]

@api_router.get("/exercises/categories")
async def get_exercise_categories():
    categories = db.get_collection("exercises").distinct("category")
    return {"categories": categories}

# ==================== FASTING ====================

@api_router.post("/fasting/start", response_model=FastingSession)
async def start_fasting(session: FastingSessionCreate):
    # Check if there's already an active session
    existing = db.get_collection("fasting_sessions").find_one({
        "user_id": session.user_id,
        "status": "active"
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Already have an active fasting session")
    
    session_data = session.model_dump()
    session_data['start_time'] = datetime.now(timezone.utc)
    new_session = FastingSession(**session_data)
    db.get_collection("fasting_sessions").insert_one(new_session.model_dump())
    return new_session

@api_router.get("/fasting/status/{user_id}")
async def get_fasting_status(user_id: str):
    session = db.get_collection("fasting_sessions").find_one({
        "user_id": user_id,
        "status": "active"
    })
    
    if not session:
        return {"active": False, "session": None}
    
    start_time = session['start_time']
    start_time = start_time.replace(tzinfo=timezone.utc) if start_time.tzinfo is None else start_time
    elapsed = datetime.now(timezone.utc) - start_time
    elapsed_hours = elapsed.total_seconds() / 3600
    
    return {
        "active": True,
        "session": FastingSession(**session),
        "elapsed_hours": elapsed_hours,
        "fat_burning_started": elapsed_hours >= 3
    }

@api_router.post("/fasting/stop/{session_id}")
async def stop_fasting(session_id: str):
    result = db.get_collection("fasting_sessions").update_one(
        {"id": session_id},
        {"$set": {"status": "completed"}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return {"message": "Fasting session completed"}

# ==================== WATER TRACKING ====================

@api_router.post("/water/log", response_model=WaterLog)
async def log_water(log: WaterLogCreate):
    water_log = WaterLog(**log.model_dump())
    db.get_collection("water_logs").insert_one(water_log.model_dump())
    return water_log

@api_router.get("/water/today/{user_id}")
async def get_today_water(user_id: str):
    try:
        today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

        logs = list(db.get_collection("water_logs").find({
            "user_id": user_id,
            "logged_at": {"$gte": today_start}
        }).limit(1000))

        total_ml = sum([log['amount_ml'] for log in logs])

        # Get user's daily goal
        user = db.get_collection("users").find_one({"id": user_id})
        goal_ml = user.get('daily_water_goal', 2000) if user else 2000

        return {
            "total_ml": total_ml,
            "goal_ml": goal_ml,
            "percentage": (total_ml / goal_ml * 100) if goal_ml > 0 else 0,
            "glasses": len(logs)
        }
    except Exception as e:
        logging.error(f"Error get_today_water: {str(e)}")
        raise HTTPException(status_code=500, detail=f"get_today_water failed: {str(e)}")


# ==================== AI MEAL ANALYSIS ====================

@api_router.post("/ai/analyze-meal", response_model=MealAnalysis)
async def analyze_meal(request: MealAnalysisRequest):
    try:
        # Create prompts based on language
        prompts = {
            "tr": f"""Bu yemek fotoğrafını analiz et ve şu bilgileri ver:
1. Tahmini kalori miktarı
2. Diyet için uygunluğu (1-10 arası puan)
3. Ne eklemeli veya çıkarmalı öneriler
4. Bu yemeği denglemek için kaç dakika egzersiz yapmalı

Cevabını JSON formatında ver:
{{
  "calories": sayı,
  "diet_score": 1-10 arası,
  "suggestions": "öneriler",
  "exercise_minutes": sayı
}}""",
            "en": f"""Analyze this meal photo and provide:
1. Estimated calories
2. Diet suitability (score 1-10)
3. What to add or remove
4. How many minutes of exercise to balance this meal

Respond in JSON format:
{{
  "calories": number,
  "diet_score": 1-10,
  "suggestions": "suggestions",
  "exercise_minutes": number
}}""",
            "de": f"""Analysiere dieses Essensfoto und gib an:
1. Geschätzte Kalorien
2. Diäteignung (Bewertung 1-10)
3. Was hinzufügen oder entfernen
4. Wie viele Minuten Bewegung, um diese Mahlzeit auszugleichen

Antworte im JSON-Format:
{{
  "calories": Zahl,
  "diet_score": 1-10,
  "suggestions": "Vorschläge",
  "exercise_minutes": Zahl
}}"""
        }
        
        prompt = prompts.get(request.language, prompts["tr"])
        
        # Create chat instance
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"meal_analysis_{request.user_id}_{datetime.now(timezone.utc).timestamp()}",
            system_message="You are a nutrition expert. Always respond with valid JSON."
        ).with_model("openai", "gpt-4o-mini")
        
        # Create image content
        image_content = ImageContent(image_base64=request.image_base64)
        
        # Send message with image
        user_message = UserMessage(
            text=prompt,
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Parse response
        import json
        try:
            # Try to extract JSON from response
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            
            analysis_data = json.loads(response_text)
        except:
            # Fallback if parsing fails
            analysis_data = {
                "calories": 500,
                "diet_score": 7,
                "suggestions": response[:200],
                "exercise_minutes": 30
            }
        
        # Create analysis record
        analysis = MealAnalysis(
            user_id=request.user_id,
            image_base64=request.image_base64,
            analysis=analysis_data,
            language=request.language
        )

        db.get_collection("meal_analyses").insert_one(analysis.model_dump())
        return analysis
        
    except Exception as e:
        logging.error(f"Error analyzing meal: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@api_router.get("/ai/meal-history/{user_id}")
async def get_meal_analysis_history(user_id: str, limit: int = 10):
    analyses = list(db.get_collection("meal_analyses").find(
        {"user_id": user_id}
    ).sort("analyzed_at", -1).limit(limit))
    
    return [{"id": a['id'], "analyzed_at": a['analyzed_at'], "analysis": a['analysis']} for a in analyses]

# ==================== MOTIVATION IMAGES ====================

@api_router.get("/motivation/images", response_model=List[MotivationImage])
async def get_motivation_images():
    images = list(db.get_collection("motivation_images").find().limit(1000))
    return [MotivationImage(**img) for img in images]

@api_router.post("/motivation/images", response_model=MotivationImage)
async def add_motivation_image(image_url: str):
    motivation_img = MotivationImage(image_url=image_url)
    db.get_collection("motivation_images").insert_one(motivation_img.model_dump())
    return motivation_img

# ==================== SUBSCRIPTION (MOCK) ====================

@api_router.get("/subscription/status/{user_id}")
async def get_subscription_status(user_id: str):
    # Mock subscription - always active for now
    return {
        "active": True,
        "plan": "premium",
        "price": "80 TL/month",
        "next_billing_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "features": [
            "Unlimited meal plans",
            "AI meal analysis",
            "AI emotional support chat",
            "Exercise programs",
            "Fasting tracker",
            "Water reminder",
            "Motivation gallery"
        ]
    }

# ==================== AI EMOTIONAL SUPPORT CHAT ====================

class ChatMessage(BaseModel):
    user_id: str
    message: str
    language: str = "tr"

class FoodWishRequest(BaseModel):
    user_id: str
    food_wish: str
    meal_type: str  # breakfast, lunch, dinner, snack
    language: str = "tr"

class FridgeAnalysisRequest(BaseModel):
    user_id: str
    fridge_items: str  # comma separated or description
    meal_type: str
    target_protein: int = 60
    language: str = "tr"
    image_base64: Optional[str] = None

# ==================== NE İSTERSEN ONU YE ====================

@api_router.post("/ai/food-wish")
async def analyze_food_wish(request: FoodWishRequest):
    try:
        prompts = {
            "tr": f"Kullanıcı '{request.food_wish}' yemek istiyor ({request.meal_type} için). Eğer sağlıksız bir yiyecekse, sağlıklı alternatif tarif ver. Eğer zaten sağlıklıysa, onu öner ve neden iyi olduğunu açıkla. Kısa ve net cevap ver.",
            "en": f"User wants to eat '{request.food_wish}' (for {request.meal_type}). If it's unhealthy, provide healthy alternative recipe. If already healthy, recommend it and explain why it's good. Keep response short.",
            "de": f"Benutzer möchte '{request.food_wish}' essen (für {request.meal_type}). Wenn ungesund, geben Sie ein gesundes alternatives Rezept. Wenn bereits gesund, empfehlen Sie es und erklären Sie warum. Kurze Antwort."
        }
        
        prompt = prompts.get(request.language, prompts["tr"])
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"food_wish_{request.user_id}",
            system_message="You are a nutritionist. Give practical, healthy food suggestions."
        ).with_model("openai", "gpt-4o-mini")
        
        response = await chat.send_message(UserMessage(text=prompt))
        
        return {
            "suggestion": response,
            "food_wish": request.food_wish,
            "meal_type": request.meal_type
        }
        
    except Exception as e:
        logging.error(f"Error in food wish: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==================== BUZDOLABINDA NE VAR ====================

@api_router.post("/ai/fridge-analysis")
async def analyze_fridge(request: FridgeAnalysisRequest):
    try:
        prompts = {
            "tr": f"Buzdolabında: {request.fridge_items}. {request.meal_type} için sağlıklı bir öğün öner. Hedef protein: {request.target_protein}g. Eğer yetersizse, eksik olanları belirt. JSON formatında ver: {{\"meal_suggestion\": \"...\", \"protein_amount\": sayı, \"is_sufficient\": true/false, \"missing_items\": \"...\"}}",
            "en": f"Fridge contains: {request.fridge_items}. Suggest healthy meal for {request.meal_type}. Target protein: {request.target_protein}g. If insufficient, specify what's missing. JSON format: {{\"meal_suggestion\": \"...\", \"protein_amount\": number, \"is_sufficient\": true/false, \"missing_items\": \"...\"}}",
            "de": f"Kühlschrank enthält: {request.fridge_items}. Schlagen Sie eine gesunde Mahlzeit für {request.meal_type} vor. Zielprotein: {request.target_protein}g. Falls unzureichend, geben Sie an, was fehlt. JSON-Format."
        }
        
        prompt = prompts.get(request.language, prompts["tr"])
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"fridge_{request.user_id}_{datetime.now(timezone.utc).timestamp()}",
            system_message="You are a nutritionist analyzing fridge contents. Always respond with valid JSON."
        ).with_model("openai", "gpt-4o-mini")
        
        # If image provided, use it
        if request.image_base64:
            image_content = ImageContent(image_base64=request.image_base64)
            user_message = UserMessage(text=prompt, file_contents=[image_content])
        else:
            user_message = UserMessage(text=prompt)
        
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        import json
        try:
            response_text = response.strip()
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            
            analysis = json.loads(response_text)
        except:
            analysis = {
                "meal_suggestion": response[:200],
                "protein_amount": 0,
                "is_sufficient": False,
                "missing_items": "Could not parse response"
            }
        
        return analysis
        
    except Exception as e:
        logging.error(f"Error in fridge analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/ai/chat")
async def ai_chat(chat_msg: ChatMessage):
    try:
        prompts = {
            "tr": "Sen bir diyetisyen ve duygusal destek uzmanısın. Kullanıcıların duygusal yeme problemleriyle ilgili konuşmalarını dinle ve yardımcı ol. Empatik, destekleyici ve motive edici ol. Kısa ve öz cevaplar ver.",
            "en": "You are a dietitian and emotional support specialist. Listen to users' emotional eating problems and help them. Be empathetic, supportive and motivating. Give short and concise answers.",
            "de": "Sie sind Ernährungsberater und emotionaler Unterstützungsspezialist. Hören Sie sich die emotionalen Essprobleme der Benutzer an und helfen Sie ihnen. Seien Sie einfühlsam, unterstützend und motivierend. Geben Sie kurze und prägnante Antworten."
        }
        
        system_message = prompts.get(chat_msg.language, prompts["tr"])
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"emotional_support_{chat_msg.user_id}",
            system_message=system_message
        ).with_model("openai", "gpt-4o-mini")
        
        user_message = UserMessage(text=chat_msg.message)
        response = await chat.send_message(user_message)
        
        return {
            "message": response,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        
    except Exception as e:
        logging.error(f"Error in AI chat: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

# ==================== ÖDEM ATICI İÇERİKLER ====================

@api_router.get("/edema-foods")
async def get_edema_foods(language: str = "tr"):
    """Get edema-reducing foods and beverages"""
    foods = {
        "tr": {
            "teas": [
                {"name": "Yeşil Çay", "description": "Antioksidan açısından zengin, ödem atmaya yardımcı", "how_to_use": "Günde 2-3 fincan"},
                {"name": "Maydanoz Çayı", "description": "Doğal diüretik, vücut fazla sıvı atılmasını destekler", "how_to_use": "Günde 1-2 fincan"},
                {"name": "Rezene Çayı", "description": "Sindirim ve ödem azaltmaya yardımcı", "how_to_use": "Öğünlerden sonra 1 fincan"},
                {"name": "Zencefil Çayı", "description": "Anti-inflamatuar, ödem ve şişkinliği azaltır", "how_to_use": "Günde 2 fincan"},
                {"name": "Atkuyruğu Çayı", "description": "Güçlü diüretik etki, idrar söktürücü", "how_to_use": "Günde 1 fincan"}
            ],
            "yogurts": [
                {"name": "Probiyotikli Kefir", "description": "Bağırsak sağlığı, sindirim ve ödem azaltma", "protein": "8g/100ml"},
                {"name": "Yoğurt (Tam Yağlı)", "description": "Probiyotik açısından zengin, sindirimi destekler", "protein": "3.5g/100g"},
                {"name": "Ayran", "description": "Probiyotik ve mineraller, ödem azaltır", "protein": "2g/100ml"}
            ],
            "probiotics": [
                {"name": "Lactobacillus Acidophilus", "benefits": "Bağırsak sağlığı, şişkinliği azaltır", "dosage": "1-10 milyar CFU/gün"},
                {"name": "Bifidobacterium", "benefits": "Sindirim sistemi dengesi, ödem kontrolü", "dosage": "5-10 milyar CFU/gün"},
                {"name": "Probiyotik Karışım Tozu", "benefits": "Genel bağırsak sağlığı ve ödem azaltma", "dosage": "1 ölçek/gün"}
            ],
            "foods": [
                {"name": "Salatalık", "description": "Yüksek su içeriği, doğal diüretik", "serving": "Sınırsız"},
                {"name": "Ispanak", "description": "Magnezyum ve potasyum açısından zengin", "serving": "2 kase/gün"},
                {"name": "Ananas", "description": "Bromelain enzimi, anti-inflamatuar", "serving": "1 dilim/gün"},
                {"name": "Havuç", "description": "Potasyum içeriği ödem azaltır", "serving": "1-2 adet/gün"}
            ]
        },
        "en": {
            "teas": [
                {"name": "Green Tea", "description": "Rich in antioxidants, helps reduce edema", "how_to_use": "2-3 cups/day"},
                {"name": "Parsley Tea", "description": "Natural diuretic, supports fluid elimination", "how_to_use": "1-2 cups/day"},
                {"name": "Fennel Tea", "description": "Aids digestion and edema reduction", "how_to_use": "1 cup after meals"},
                {"name": "Ginger Tea", "description": "Anti-inflammatory, reduces edema", "how_to_use": "2 cups/day"},
                {"name": "Horsetail Tea", "description": "Strong diuretic effect", "how_to_use": "1 cup/day"}
            ],
            "yogurts": [
                {"name": "Probiotic Kefir", "description": "Gut health, digestion and edema reduction", "protein": "8g/100ml"},
                {"name": "Full-Fat Yogurt", "description": "Rich in probiotics", "protein": "3.5g/100g"},
                {"name": "Ayran (Yogurt Drink)", "description": "Probiotics and minerals", "protein": "2g/100ml"}
            ],
            "probiotics": [
                {"name": "Lactobacillus Acidophilus", "benefits": "Gut health, reduces bloating", "dosage": "1-10 billion CFU/day"},
                {"name": "Bifidobacterium", "benefits": "Digestive balance, edema control", "dosage": "5-10 billion CFU/day"},
                {"name": "Probiotic Mix Powder", "benefits": "Overall gut health", "dosage": "1 scoop/day"}
            ],
            "foods": [
                {"name": "Cucumber", "description": "High water content, natural diuretic", "serving": "Unlimited"},
                {"name": "Spinach", "description": "Rich in magnesium and potassium", "serving": "2 cups/day"},
                {"name": "Pineapple", "description": "Bromelain enzyme, anti-inflammatory", "serving": "1 slice/day"},
                {"name": "Carrot", "description": "Potassium reduces edema", "serving": "1-2 pieces/day"}
            ]
        },
        "de": {
            "teas": [
                {"name": "Grüner Tee", "description": "Reich an Antioxidantien", "how_to_use": "2-3 Tassen/Tag"},
                {"name": "Petersilientee", "description": "Natürliches Diuretikum", "how_to_use": "1-2 Tassen/Tag"},
                {"name": "Fencheltee", "description": "Hilft bei Verdauung", "how_to_use": "1 Tasse nach Mahlzeiten"},
                {"name": "Ingwertee", "description": "Entzündungshemmend", "how_to_use": "2 Tassen/Tag"},
                {"name": "Schachtelhalmtee", "description": "Starke harntreibende Wirkung", "how_to_use": "1 Tasse/Tag"}
            ],
            "yogurts": [
                {"name": "Probiotischer Kefir", "description": "Darmgesundheit", "protein": "8g/100ml"},
                {"name": "Vollfett-Joghurt", "description": "Reich an Probiotika", "protein": "3.5g/100g"},
                {"name": "Ayran", "description": "Probiotika und Mineralien", "protein": "2g/100ml"}
            ],
            "probiotics": [
                {"name": "Lactobacillus Acidophilus", "benefits": "Darmgesundheit", "dosage": "1-10 Milliarden KBE/Tag"},
                {"name": "Bifidobacterium", "benefits": "Verdauungsbalance", "dosage": "5-10 Milliarden KBE/Tag"},
                {"name": "Probiotisches Pulver", "benefits": "Allgemeine Darmgesundheit", "dosage": "1 Messlöffel/Tag"}
            ],
            "foods": [
                {"name": "Gurke", "description": "Hoher Wassergehalt", "serving": "Unbegrenzt"},
                {"name": "Spinat", "description": "Reich an Magnesium", "serving": "2 Tassen/Tag"},
                {"name": "Ananas", "description": "Bromelain-Enzym", "serving": "1 Scheibe/Tag"},
                {"name": "Karotte", "description": "Kalium reduziert Ödeme", "serving": "1-2 Stück/Tag"}
            ]
        }
    }
    
    return foods.get(language, foods["tr"])

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

async def shutdown_db_client():
    client.close()

# ==================== SEED DATA ====================

async def seed_database():
    """Seed initial data if database is empty"""
    try:
        # Check if meal plans exist
        meal_count = db.get_collection("meal_plans").count_documents({})
        if meal_count == 0:
            await seed_meal_plans()
        
        # Check if exercises exist
        exercise_count = db.get_collection("exercises").count_documents({})
        if exercise_count == 0:
            await seed_exercises()
        
        # Check if motivation images exist
        motivation_count = db.get_collection("motivation_images").count_documents({})
        if motivation_count == 0:
            await seed_motivation_images()
        
        logger.info("Database seeding completed")
    except Exception as e:
        logger.error(f"Error seeding database: {str(e)}")

async def seed_meal_plans():
    """Seed 7 days of unique meal plans"""
    meal_plans = []
    
    # Day 1
    meal_plans.extend([
        MealPlan(
            day=1,
            meal_type="breakfast",
            name={"tr": "Yulaf Ezmesi ve Meyve", "en": "Oatmeal with Fruit", "de": "Haferflocken mit Obst"},
            description={"tr": "Yulaf ezmesi, muz, ceviz ve bal", "en": "Oatmeal, banana, walnuts and honey", "de": "Haferflocken, Banane, Walnüsse und Honig"},
            ingredients={"tr": "50g yulaf, 1 muz, 5 ceviz, 1 çay kaşığı bal", "en": "50g oats, 1 banana, 5 walnuts, 1 tsp honey", "de": "50g Haferflocken, 1 Banane, 5 Walnüsse, 1 TL Honig"},
            calories=350,
            youtube_search_query="healthy oatmeal breakfast recipe"
        ),
        MealPlan(
            day=1,
            meal_type="lunch",
            name={"tr": "Izgara Tavuk ve Salata", "en": "Grilled Chicken Salad", "de": "Gegrillter Hähnchensalat"},
            description={"tr": "Izgara tavuk göğsü, karışık yeşillikler, zeytinyağı sosu", "en": "Grilled chicken breast, mixed greens, olive oil dressing", "de": "Gegrillte Hähnchenbrust, gemischtes Grün, Olivenöl-Dressing"},
            ingredients={"tr": "150g tavuk, 2 kase salata, 1 yemek kaşığı zeytinyağı", "en": "150g chicken, 2 cups salad, 1 tbsp olive oil", "de": "150g Hähnchen, 2 Tassen Salat, 1 EL Olivenöl"},
            calories=400,
            youtube_search_query="grilled chicken salad recipe"
        ),
        MealPlan(
            day=1,
            meal_type="snack",
            name={"tr": "Fındık ve Elma", "en": "Almonds and Apple", "de": "Mandeln und Apfel"},
            description={"tr": "10 badem ve 1 orta boy elma", "en": "10 almonds and 1 medium apple", "de": "10 Mandeln und 1 mittelgroßer Apfel"},
            ingredients={"tr": "10 badem, 1 elma", "en": "10 almonds, 1 apple", "de": "10 Mandeln, 1 Apfel"},
            calories=150,
            youtube_search_query="healthy snack ideas"
        ),
        MealPlan(
            day=1,
            meal_type="dinner",
            name={"tr": "Fırında Somon ve Sebzeler", "en": "Baked Salmon with Vegetables", "de": "Gebackener Lachs mit Gemüse"},
            description={"tr": "Fırında somon fileto, buharda sebzeler", "en": "Baked salmon fillet, steamed vegetables", "de": "Gebackenes Lachsfilet, gedünstetes Gemüse"},
            ingredients={"tr": "150g somon, 2 kase sebze, limon", "en": "150g salmon, 2 cups vegetables, lemon", "de": "150g Lachs, 2 Tassen Gemüse, Zitrone"},
            calories=450,
            youtube_search_query="baked salmon recipe healthy"
        )
    ])
    
    # Day 2
    meal_plans.extend([
        MealPlan(
            day=2,
            meal_type="breakfast",
            name={"tr": "Protein Omleti", "en": "Protein Omelet", "de": "Protein-Omelett"},
            description={"tr": "3 yumurtalı omlet, sebzelerle", "en": "3-egg omelet with vegetables", "de": "Omelett aus 3 Eiern mit Gemüse"},
            ingredients={"tr": "3 yumurta, 1 domates, 1 yeşil biber, tuz", "en": "3 eggs, 1 tomato, 1 bell pepper, salt", "de": "3 Eier, 1 Tomate, 1 Paprika, Salz"},
            calories=300,
            youtube_search_query="vegetable omelet recipe"
        ),
        MealPlan(
            day=2,
            meal_type="lunch",
            name={"tr": "Ton Balıklı Wrap", "en": "Tuna Wrap", "de": "Thunfisch-Wrap"},
            description={"tr": "Kepekli tortilla, ton balığı, yeşillikler", "en": "Whole wheat tortilla, tuna, greens", "de": "Vollkorn-Tortilla, Thunfisch, Grün"},
            ingredients={"tr": "1 tortilla, 100g ton balığı, salata, yoğurt", "en": "1 tortilla, 100g tuna, lettuce, yogurt", "de": "1 Tortilla, 100g Thunfisch, Salat, Joghurt"},
            calories=380,
            youtube_search_query="healthy tuna wrap recipe"
        ),
        MealPlan(
            day=2,
            meal_type="snack",
            name={"tr": "Yoğurt ve Çilek", "en": "Yogurt with Strawberries", "de": "Joghurt mit Erdbeeren"},
            description={"tr": "Süzme yoğurt ve taze çilekler", "en": "Greek yogurt and fresh strawberries", "de": "Griechischer Joghurt und frische Erdbeeren"},
            ingredients={"tr": "150g yoğurt, 1 kase çilek", "en": "150g yogurt, 1 cup strawberries", "de": "150g Joghurt, 1 Tasse Erdbeeren"},
            calories=120,
            youtube_search_query="greek yogurt breakfast ideas"
        ),
        MealPlan(
            day=2,
            meal_type="dinner",
            name={"tr": "Hindi Köfte ve Kinoa", "en": "Turkey Meatballs with Quinoa", "de": "Truthahn-Fleischbällchen mit Quinoa"},
            description={"tr": "Hindi köfte, kinoa, pişmiş sebzeler", "en": "Turkey meatballs, quinoa, cooked vegetables", "de": "Truthahn-Fleischbällchen, Quinoa, gekochtes Gemüse"},
            ingredients={"tr": "150g hindi, 1 kase kinoa, sebzeler", "en": "150g turkey, 1 cup quinoa, vegetables", "de": "150g Truthahn, 1 Tasse Quinoa, Gemüse"},
            calories=480,
            youtube_search_query="turkey meatballs quinoa recipe"
        )
    ])
    
    # Continue for Days 3-7 with different meals
    # Day 3
    meal_plans.extend([
        MealPlan(day=3, meal_type="breakfast", name={"tr": "Smoothie Bowl", "en": "Smoothie Bowl", "de": "Smoothie-Bowl"}, 
                description={"tr": "Muz, yaban mersini, granola", "en": "Banana, blueberries, granola", "de": "Banane, Blaubeeren, Granola"}, 
                ingredients={"tr": "1 muz, 1 kase yaban mersini, 2 kaşık granola", "en": "1 banana, 1 cup blueberries, 2 tbsp granola", "de": "1 Banane, 1 Tasse Blaubeeren, 2 EL Granola"}, 
                calories=320, youtube_search_query="acai smoothie bowl recipe"),
        MealPlan(day=3, meal_type="lunch", name={"tr": "Mercimek Çorbası ve Salata", "en": "Lentil Soup and Salad", "de": "Linsensuppe und Salat"}, 
                description={"tr": "Kırmızı mercimek çorbası, mevsim salatası", "en": "Red lentil soup, seasonal salad", "de": "Rote Linsensuppe, saisonaler Salat"}, 
                ingredients={"tr": "1 kase mercimek çorbası, 1 kase salata", "en": "1 bowl lentil soup, 1 bowl salad", "de": "1 Schüssel Linsensuppe, 1 Schüssel Salat"}, 
                calories=350, youtube_search_query="red lentil soup recipe"),
        MealPlan(day=3, meal_type="snack", name={"tr": "Havuç ve Humus", "en": "Carrots and Hummus", "de": "Karotten und Hummus"}, 
                description={"tr": "Çubuk havuç ve ev yapımı humus", "en": "Carrot sticks and homemade hummus", "de": "Karottensticks und hausgemachter Hummus"}, 
                ingredients={"tr": "2 havuç, 3 kaşık humus", "en": "2 carrots, 3 tbsp hummus", "de": "2 Karotten, 3 EL Hummus"}, 
                calories=130, youtube_search_query="homemade hummus recipe"),
        MealPlan(day=3, meal_type="dinner", name={"tr": "Izgara Biftek ve Tatlı Patates", "en": "Grilled Steak and Sweet Potato", "de": "Gegrilltes Steak und Süßkartoffel"}, 
                description={"tr": "Izgara dana biftek, fırında tatlı patates", "en": "Grilled beef steak, baked sweet potato", "de": "Gegrilltes Rindersteak, gebackene Süßkartoffel"}, 
                ingredients={"tr": "120g biftek, 1 tatlı patates, yeşillikler", "en": "120g steak, 1 sweet potato, greens", "de": "120g Steak, 1 Süßkartoffel, Grün"}, 
                calories=500, youtube_search_query="grilled steak sweet potato"),
    ])
    
    # Day 4-7 (continuing with unique meals)
    meal_plans.extend([
        # Day 4
        MealPlan(day=4, meal_type="breakfast", name={"tr": "Avokado Toast", "en": "Avocado Toast", "de": "Avocado-Toast"}, description={"tr": "Tam buğday ekmeği, ezilmiş avokado", "en": "Whole wheat bread, mashed avocado", "de": "Vollkornbrot, pürierte Avocado"}, ingredients={"tr": "2 dilim ekmek, 1 avokado, limon", "en": "2 slices bread, 1 avocado, lemon", "de": "2 Scheiben Brot, 1 Avocado, Zitrone"}, calories=340, youtube_search_query="avocado toast recipe"),
        MealPlan(day=4, meal_type="lunch", name={"tr": "Tavuklu Noodle", "en": "Chicken Noodles", "de": "Hähnchen-Nudeln"}, description={"tr": "Kepekli noodle, tavuk, sebzeler", "en": "Whole wheat noodles, chicken, vegetables", "de": "Vollkorn-Nudeln, Hähnchen, Gemüse"}, ingredients={"tr": "80g noodle, 100g tavuk, karışık sebze", "en": "80g noodles, 100g chicken, mixed vegetables", "de": "80g Nudeln, 100g Hähnchen, gemischtes Gemüse"}, calories=420, youtube_search_query="chicken noodle stir fry"),
        MealPlan(day=4, meal_type="snack", name={"tr": "Protein Bar", "en": "Protein Bar", "de": "Proteinriegel"}, description={"tr": "Ev yapımı protein bar", "en": "Homemade protein bar", "de": "Hausgemachter Proteinriegel"}, ingredients={"tr": "1 protein bar", "en": "1 protein bar", "de": "1 Proteinriegel"}, calories=180, youtube_search_query="homemade protein bar recipe"),
        MealPlan(day=4, meal_type="dinner", name={"tr": "Fırında Tavuk ve Bulgur", "en": "Baked Chicken with Bulgur", "de": "Gebackenes Hähnchen mit Bulgur"}, description={"tr": "Fırında tavuk göğsü, bulgur pilavı", "en": "Baked chicken breast, bulgur pilaf", "de": "Gebackene Hähnchenbrust, Bulgur-Pilaw"}, ingredients={"tr": "150g tavuk, 1 kase bulgur, sebze", "en": "150g chicken, 1 cup bulgur, vegetables", "de": "150g Hähnchen, 1 Tasse Bulgur, Gemüse"}, calories=460, youtube_search_query="baked chicken bulgur recipe"),
        
        # Day 5
        MealPlan(day=5, meal_type="breakfast", name={"tr": "Peynir ve Zeytinli Kahvaltı", "en": "Cheese and Olive Breakfast", "de": "Käse und Oliven Frühstück"}, description={"tr": "Beyaz peynir, zeytin, domates, salatalık", "en": "White cheese, olives, tomato, cucumber", "de": "Weißer Käse, Oliven, Tomate, Gurke"}, ingredients={"tr": "50g peynir, 10 zeytin, 1 domates, salatalık", "en": "50g cheese, 10 olives, 1 tomato, cucumber", "de": "50g Käse, 10 Oliven, 1 Tomate, Gurke"}, calories=280, youtube_search_query="turkish breakfast recipe"),
        MealPlan(day=5, meal_type="lunch", name={"tr": "Levrek ve Sebze", "en": "Sea Bass and Vegetables", "de": "Seebarsch und Gemüse"}, description={"tr": "Izgara levrek, buharda sebzeler", "en": "Grilled sea bass, steamed vegetables", "de": "Gegrillter Seebarsch, gedünstetes Gemüse"}, ingredients={"tr": "150g levrek, 2 kase sebze", "en": "150g sea bass, 2 cups vegetables", "de": "150g Seebarsch, 2 Tassen Gemüse"}, calories=390, youtube_search_query="grilled sea bass recipe"),
        MealPlan(day=5, meal_type="snack", name={"tr": "Kefir ve Meyve", "en": "Kefir and Fruit", "de": "Kefir und Obst"}, description={"tr": "1 bardak kefir, meyve", "en": "1 glass kefir, fruit", "de": "1 Glas Kefir, Obst"}, ingredients={"tr": "200ml kefir, 1 kase meyve", "en": "200ml kefir, 1 cup fruit", "de": "200ml Kefir, 1 Tasse Obst"}, calories=140, youtube_search_query="kefir health benefits"),
        MealPlan(day=5, meal_type="dinner", name={"tr": "Sebzeli Köri", "en": "Vegetable Curry", "de": "Gemüse-Curry"}, description={"tr": "Karışık sebze köri, esmer pirinç", "en": "Mixed vegetable curry, brown rice", "de": "Gemischtes Gemüse-Curry, brauner Reis"}, ingredients={"tr": "2 kase sebze, 1 kase pirinç, köri", "en": "2 cups vegetables, 1 cup rice, curry", "de": "2 Tassen Gemüse, 1 Tasse Reis, Curry"}, calories=440, youtube_search_query="vegetable curry recipe"),
        
        # Day 6
        MealPlan(day=6, meal_type="breakfast", name={"tr": "Chia Puding", "en": "Chia Pudding", "de": "Chia-Pudding"}, description={"tr": "Chia tohumlu puding, badem sütü", "en": "Chia seed pudding, almond milk", "de": "Chia-Samen-Pudding, Mandelmilch"}, ingredients={"tr": "3 kaşık chia, 200ml badem sütü, meyve", "en": "3 tbsp chia, 200ml almond milk, fruit", "de": "3 EL Chia, 200ml Mandelmilch, Obst"}, calories=310, youtube_search_query="chia pudding recipe"),
        MealPlan(day=6, meal_type="lunch", name={"tr": "Falafel ve Salata", "en": "Falafel and Salad", "de": "Falafel und Salat"}, description={"tr": "Falafel, yeşil salata, tahin sosu", "en": "Falafel, green salad, tahini sauce", "de": "Falafel, grüner Salat, Tahini-Sauce"}, ingredients={"tr": "4 falafel, 2 kase salata, tahin", "en": "4 falafel, 2 cups salad, tahini", "de": "4 Falafel, 2 Tassen Salat, Tahini"}, calories=410, youtube_search_query="homemade falafel recipe"),
        MealPlan(day=6, meal_type="snack", name={"tr": "Kuruyemiş Karışımı", "en": "Trail Mix", "de": "Studentenfutter"}, description={"tr": "Badem, ceviz, kuru üzüm karışımı", "en": "Almonds, walnuts, raisins mix", "de": "Mandeln, Walnüsse, Rosinen-Mix"}, ingredients={"tr": "30g karışık kuruyemiş", "en": "30g mixed nuts", "de": "30g gemischte Nüsse"}, calories=160, youtube_search_query="healthy trail mix recipe"),
        MealPlan(day=6, meal_type="dinner", name={"tr": "Izgara Peynirli Sandviç", "en": "Grilled Cheese Sandwich", "de": "Gegrilltes Käse-Sandwich"}, description={"tr": "Kepekli ekmek, kaşar peyniri, domates", "en": "Whole wheat bread, cheddar cheese, tomato", "de": "Vollkornbrot, Cheddar-Käse, Tomate"}, ingredients={"tr": "2 dilim ekmek, 50g peynir, domates", "en": "2 slices bread, 50g cheese, tomato", "de": "2 Scheiben Brot, 50g Käse, Tomate"}, calories=380, youtube_search_query="healthy grilled cheese"),
        
        # Day 7
        MealPlan(day=7, meal_type="breakfast", name={"tr": "Menemen", "en": "Turkish Scrambled Eggs", "de": "Türkisches Rührei"}, description={"tr": "Domates, biber, yumurta", "en": "Tomato, pepper, eggs", "de": "Tomate, Paprika, Eier"}, ingredients={"tr": "2 yumurta, 1 domates, 1 biber", "en": "2 eggs, 1 tomato, 1 pepper", "de": "2 Eier, 1 Tomate, 1 Paprika"}, calories=290, youtube_search_query="menemen recipe"),
        MealPlan(day=7, meal_type="lunch", name={"tr": "Tavuk Salatası", "en": "Chicken Salad", "de": "Hähnchensalat"}, description={"tr": "Haşlanmış tavuk, mevsim yeşillikleri", "en": "Boiled chicken, seasonal greens", "de": "Gekochtes Hähnchen, saisonales Grün"}, ingredients={"tr": "120g tavuk, 2 kase salata, yoğurt sosu", "en": "120g chicken, 2 cups salad, yogurt dressing", "de": "120g Hähnchen, 2 Tassen Salat, Joghurt-Dressing"}, calories=370, youtube_search_query="chicken salad recipe"),
        MealPlan(day=7, meal_type="snack", name={"tr": "Çikolatalı Protein Shake", "en": "Chocolate Protein Shake", "de": "Schokoladen-Protein-Shake"}, description={"tr": "Protein tozu, süt, muz", "en": "Protein powder, milk, banana", "de": "Proteinpulver, Milch, Banane"}, ingredients={"tr": "1 ölçek protein, 200ml süt, 1 muz", "en": "1 scoop protein, 200ml milk, 1 banana", "de": "1 Messlöffel Protein, 200ml Milch, 1 Banane"}, calories=200, youtube_search_query="protein shake recipe"),
        MealPlan(day=7, meal_type="dinner", name={"tr": "Izgara Tavuk Göğsü ve Brokoli", "en": "Grilled Chicken Breast and Broccoli", "de": "Gegrillte Hähnchenbrust und Brokkoli"}, description={"tr": "Baharatlı tavuk, buharda brokoli", "en": "Seasoned chicken, steamed broccoli", "de": "Gewürztes Hähnchen, gedünsteter Brokkoli"}, ingredients={"tr": "150g tavuk, 2 kase brokoli", "en": "150g chicken, 2 cups broccoli", "de": "150g Hähnchen, 2 Tassen Brokkoli"}, calories=380, youtube_search_query="grilled chicken broccoli"),
    ])
    
    for plan in meal_plans:
        db.get_collection("meal_plans").insert_one(plan.model_dump())
    
    logger.info(f"Seeded {len(meal_plans)} meal plans")

async def seed_exercises():
    """Seed exercise database"""
    exercises = [
        # Cardio
        Exercise(category="cardio", name={"tr": "Koşu", "en": "Running", "de": "Laufen"}, description={"tr": "Orta tempoda koşu", "en": "Moderate pace running", "de": "Moderates Laufen"}, duration_minutes=30, calories_burned=300, youtube_search_query="running workout for beginners"),
        Exercise(category="cardio", name={"tr": "Bisiklet", "en": "Cycling", "de": "Radfahren"}, description={"tr": "Bisikletle kardiyo", "en": "Cycling cardio", "de": "Fahrrad-Cardio"}, duration_minutes=30, calories_burned=250, youtube_search_query="indoor cycling workout"),
        Exercise(category="cardio", name={"tr": "Yürüyüş", "en": "Walking", "de": "Gehen"}, description={"tr": "Hızlı tempo yürüyüş", "en": "Brisk walking", "de": "Zügiges Gehen"}, duration_minutes=45, calories_burned=200, youtube_search_query="power walking workout"),
        Exercise(category="cardio", name={"tr": "Zıplama İpi", "en": "Jump Rope", "de": "Seilspringen"}, description={"tr": "İp atlama egzersizi", "en": "Jump rope exercise", "de": "Seilspring-Übung"}, duration_minutes=20, calories_burned=280, youtube_search_query="jump rope workout"),
        
        # Strength
        Exercise(category="strength", name={"tr": "Şınav", "en": "Push-ups", "de": "Liegestütze"}, description={"tr": "Klasik şınav hareketi", "en": "Classic push-up exercise", "de": "Klassische Liegestütze"}, duration_minutes=15, calories_burned=100, youtube_search_query="perfect push up form"),
        Exercise(category="strength", name={"tr": "Squat", "en": "Squats", "de": "Kniebeugen"}, description={"tr": "Ağırlıksız squat", "en": "Bodyweight squats", "de": "Kniebeugen ohne Gewicht"}, duration_minutes=15, calories_burned=120, youtube_search_query="bodyweight squats workout"),
        Exercise(category="strength", name={"tr": "Plank", "en": "Plank", "de": "Unterarmstütz"}, description={"tr": "Karın kası için plank", "en": "Plank for core", "de": "Unterarmstütz für Bauchmuskulatur"}, duration_minutes=10, calories_burned=50, youtube_search_query="plank exercise variations"),
        Exercise(category="strength", name={"tr": "Dambıl Curl", "en": "Dumbbell Curl", "de": "Hantel-Curl"}, description={"tr": "Biceps için dambıl", "en": "Dumbbell for biceps", "de": "Hantel für Bizeps"}, duration_minutes=20, calories_burned=90, youtube_search_query="dumbbell curl workout"),
        
        # Flexibility
        Exercise(category="flexibility", name={"tr": "Yoga", "en": "Yoga", "de": "Yoga"}, description={"tr": "Esneklik için yoga", "en": "Yoga for flexibility", "de": "Yoga für Flexibilität"}, duration_minutes=30, calories_burned=150, youtube_search_query="yoga for beginners"),
        Exercise(category="flexibility", name={"tr": "Germe Egzersizleri", "en": "Stretching", "de": "Dehnübungen"}, description={"tr": "Tüm vücut germe", "en": "Full body stretching", "de": "Ganzkörper-Dehnung"}, duration_minutes=15, calories_burned=60, youtube_search_query="full body stretching routine"),
        Exercise(category="flexibility", name={"tr": "Pilates", "en": "Pilates", "de": "Pilates"}, description={"tr": "Pilates harekerleri", "en": "Pilates movements", "de": "Pilates-Übungen"}, duration_minutes=30, calories_burned=180, youtube_search_query="pilates workout"),
        
        # HIIT
        Exercise(category="hiit", name={"tr": "Burpee", "en": "Burpees", "de": "Burpees"}, description={"tr": "Yüksek yoğunluklu burpee", "en": "High intensity burpees", "de": "Hochintensive Burpees"}, duration_minutes=15, calories_burned=200, youtube_search_query="burpee workout"),
        Exercise(category="hiit", name={"tr": "Tabata", "en": "Tabata", "de": "Tabata"}, description={"tr": "20 saniye çalış 10 saniye dinlen", "en": "20 sec work 10 sec rest", "de": "20 Sek. Training 10 Sek. Pause"}, duration_minutes=20, calories_burned=250, youtube_search_query="tabata workout"),
        Exercise(category="hiit", name={"tr": "Mountain Climbers", "en": "Mountain Climbers", "de": "Bergsteiger"}, description={"tr": "Hızlı mountain climber", "en": "Fast mountain climbers", "de": "Schnelle Bergsteiger"}, duration_minutes=15, calories_burned=180, youtube_search_query="mountain climbers exercise"),
    ]
    
    for exercise in exercises:
        db.get_collection("exercises").insert_one(exercise.model_dump())
    
    logger.info(f"Seeded {len(exercises)} exercises")

async def seed_motivation_images():
    """Seed motivation images with placeholder URLs"""
    images = [
        MotivationImage(image_url="https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1623874514711-0f321325f318?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1550345332-09e3ac987658?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800", category="body_goals"),
        MotivationImage(image_url="https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800", category="body_goals"),
    ]
    
    for image in images:
        db.get_collection("motivation_images").insert_one(image.model_dump())
    
    logger.info(f"Seeded {len(images)} motivation images")

# ==================== RUN SERVER ====================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "server:app",          # module:app
        host="127.0.0.1",
        port=8000,
        reload=True            # auto-reload on code changes (great for dev)
    )