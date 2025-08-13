import os
import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from jose import JWTError, jwt
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Futsal Booking API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database setup
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)
db = client.futsal_booking

# Collections
grounds_collection = db.grounds
bookings_collection = db.bookings
admins_collection = db.admins

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "your-secret-key-here"
ALGORITHM = "HS256"
security = HTTPBearer()

# Pydantic models
class TimeSlot(BaseModel):
    time: str  # e.g., "09:00-10:00"
    price: float

class Ground(BaseModel):
    id: Optional[str] = None
    name: str
    location: str
    description: str
    image: str
    time_slots: List[TimeSlot]
    owner_id: str

class GroundResponse(BaseModel):
    id: str
    name: str
    location: str
    description: str
    image: str
    time_slots: List[TimeSlot]

class BookingRequest(BaseModel):
    user_name: str
    user_phone: str
    user_email: EmailStr
    ground_id: str
    date: str  # YYYY-MM-DD format
    time_slot: str  # e.g., "09:00-10:00"

class Booking(BaseModel):
    id: Optional[str] = None
    user_name: str
    user_phone: str
    user_email: str
    ground_id: str
    date: str
    time_slot: str
    booking_time: datetime
    status: str = "confirmed"

class AdminLogin(BaseModel):
    username: str
    password: str

class AdminCreate(BaseModel):
    username: str
    password: str
    email: EmailStr

class AvailableSlot(BaseModel):
    time: str
    price: float
    is_available: bool

# Utility functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    admin = await admins_collection.find_one({"username": username})
    if admin is None:
        raise HTTPException(status_code=401, detail="Admin not found")
    return admin

# Initialize sample data
async def init_sample_data():
    try:
        # Check if data already exists
        existing_grounds = await grounds_collection.count_documents({})
        if existing_grounds > 0:
            logger.info("Sample data already exists")
            return

        # Sample futsal grounds with time slots
        sample_grounds = [
            {
                "id": str(uuid.uuid4()),
                "name": "Elite Futsal Arena",
                "location": "Downtown Sports Complex",
                "description": "Professional indoor futsal court with premium artificial turf and LED lighting",
                "image": "https://images.unsplash.com/photo-1695950695168-f4038b55a9ca?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwxfHxmdXRzYWwlMjBncm91bmR8ZW58MHx8fHwxNzU1MTAxNjMwfDA&ixlib=rb-4.1.0&q=85",
                "time_slots": [
                    {"time": "06:00-07:00", "price": 50.0},
                    {"time": "07:00-08:00", "price": 60.0},
                    {"time": "08:00-09:00", "price": 70.0},
                    {"time": "09:00-10:00", "price": 80.0},
                    {"time": "10:00-11:00", "price": 80.0},
                    {"time": "11:00-12:00", "price": 80.0},
                    {"time": "18:00-19:00", "price": 100.0},
                    {"time": "19:00-20:00", "price": 120.0},
                    {"time": "20:00-21:00", "price": 120.0},
                    {"time": "21:00-22:00", "price": 100.0}
                ],
                "owner_id": "admin1"
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Green Valley Football Ground",
                "location": "Green Valley Park",
                "description": "Outdoor football ground with natural grass and floodlights",
                "image": "https://images.unsplash.com/photo-1495143881214-47a7d7f2e7fa?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxmdXRzYWwlMjBncm91bmR8ZW58MHx8fHwxNzU1MTAxNjMwfDA&ixlib=rb-4.1.0&q=85",
                "time_slots": [
                    {"time": "05:00-06:30", "price": 80.0},
                    {"time": "06:30-08:00", "price": 100.0},
                    {"time": "08:00-09:30", "price": 120.0},
                    {"time": "17:00-18:30", "price": 150.0},
                    {"time": "18:30-20:00", "price": 180.0},
                    {"time": "20:00-21:30", "price": 180.0},
                    {"time": "21:30-23:00", "price": 150.0}
                ],
                "owner_id": "admin2"
            },
            {
                "id": str(uuid.uuid4()),
                "name": "City Sports Center",
                "location": "Central Business District",
                "description": "Multi-sport facility with professional futsal court and spectator seating",
                "image": "https://images.unsplash.com/photo-1510526292299-20af3f62d453?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwxfHxmb290YmFsbCUyMGNvdXJ0fGVufDB8fHx8MTc1NTEwMTYzNnww&ixlib=rb-4.1.0&q=85",
                "time_slots": [
                    {"time": "07:00-08:00", "price": 90.0},
                    {"time": "08:00-09:00", "price": 90.0},
                    {"time": "09:00-10:00", "price": 90.0},
                    {"time": "10:00-11:00", "price": 90.0},
                    {"time": "11:00-12:00", "price": 90.0},
                    {"time": "16:00-17:00", "price": 110.0},
                    {"time": "17:00-18:00", "price": 130.0},
                    {"time": "18:00-19:00", "price": 150.0},
                    {"time": "19:00-20:00", "price": 150.0},
                    {"time": "20:00-21:00", "price": 130.0}
                ],
                "owner_id": "admin1"
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Night Hawks Arena",
                "location": "Sports District",
                "description": "Modern futsal ground with excellent night lighting for evening matches",
                "image": "https://images.unsplash.com/photo-1517747614396-d21a78b850e8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODF8MHwxfHNlYXJjaHwzfHxmb290YmFsbCUyMGNvdXJ0fGVufDB8fHx8MTc1NTEwMTYzNnww&ixlib=rb-4.1.0&q=85",
                "time_slots": [
                    {"time": "17:00-18:30", "price": 120.0},
                    {"time": "18:30-20:00", "price": 140.0},
                    {"time": "20:00-21:30", "price": 160.0},
                    {"time": "21:30-23:00", "price": 140.0},
                    {"time": "23:00-00:30", "price": 120.0}
                ],
                "owner_id": "admin3"
            }
        ]

        # Insert sample grounds
        await grounds_collection.insert_many(sample_grounds)
        logger.info(f"Inserted {len(sample_grounds)} sample grounds")

        # Create sample admin users
        sample_admins = [
            {
                "username": "admin1",
                "password": hash_password("admin123"),
                "email": "admin1@futsalbooking.com"
            },
            {
                "username": "admin2", 
                "password": hash_password("admin123"),
                "email": "admin2@futsalbooking.com"
            },
            {
                "username": "admin3",
                "password": hash_password("admin123"), 
                "email": "admin3@futsalbooking.com"
            }
        ]

        await admins_collection.insert_many(sample_admins)
        logger.info(f"Created {len(sample_admins)} admin users")

    except Exception as e:
        logger.error(f"Error initializing sample data: {e}")

# Startup event
@app.on_event("startup")
async def startup_event():
    await init_sample_data()

# Public API endpoints (no auth required)
@app.get("/api/grounds", response_model=List[GroundResponse])
async def get_all_grounds():
    """Get all available futsal grounds"""
    try:
        grounds_cursor = grounds_collection.find({})
        grounds = []
        async for ground in grounds_cursor:
            ground["id"] = ground.get("id", str(ground["_id"]))
            grounds.append(GroundResponse(**ground))
        return grounds
    except Exception as e:
        logger.error(f"Error fetching grounds: {e}")
        raise HTTPException(status_code=500, detail="Error fetching grounds")

@app.get("/api/grounds/{ground_id}")
async def get_ground_details(ground_id: str):
    """Get details of a specific ground"""
    try:
        ground = await grounds_collection.find_one({"id": ground_id})
        if not ground:
            raise HTTPException(status_code=404, detail="Ground not found")
        ground["id"] = ground.get("id", str(ground["_id"]))
        return GroundResponse(**ground)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching ground details: {e}")
        raise HTTPException(status_code=500, detail="Error fetching ground details")

@app.get("/api/grounds/{ground_id}/availability/{date}")
async def get_availability(ground_id: str, date: str):
    """Get available time slots for a ground on a specific date"""
    try:
        # Get ground details
        ground = await grounds_collection.find_one({"id": ground_id})
        if not ground:
            raise HTTPException(status_code=404, detail="Ground not found")

        # Get existing bookings for this date
        bookings = await bookings_collection.find({
            "ground_id": ground_id,
            "date": date,
            "status": "confirmed"
        }).to_list(None)

        booked_slots = {booking["time_slot"] for booking in bookings}

        # Create availability list
        availability = []
        for slot in ground["time_slots"]:
            availability.append(AvailableSlot(
                time=slot["time"],
                price=slot["price"],
                is_available=slot["time"] not in booked_slots
            ))

        return {"date": date, "slots": availability}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching availability: {e}")
        raise HTTPException(status_code=500, detail="Error fetching availability")

@app.post("/api/bookings")
async def create_booking(booking_request: BookingRequest):
    """Create a new booking"""
    try:
        # Validate ground exists
        ground = await grounds_collection.find_one({"id": booking_request.ground_id})
        if not ground:
            raise HTTPException(status_code=404, detail="Ground not found")

        # Check if time slot is valid for this ground
        valid_slots = [slot["time"] for slot in ground["time_slots"]]
        if booking_request.time_slot not in valid_slots:
            raise HTTPException(status_code=400, detail="Invalid time slot for this ground")

        # Check if slot is already booked
        existing_booking = await bookings_collection.find_one({
            "ground_id": booking_request.ground_id,
            "date": booking_request.date,
            "time_slot": booking_request.time_slot,
            "status": "confirmed"
        })

        if existing_booking:
            raise HTTPException(status_code=409, detail="Time slot already booked")

        # Create booking
        booking = Booking(
            id=str(uuid.uuid4()),
            user_name=booking_request.user_name,
            user_phone=booking_request.user_phone,
            user_email=booking_request.user_email,
            ground_id=booking_request.ground_id,
            date=booking_request.date,
            time_slot=booking_request.time_slot,
            booking_time=datetime.utcnow()
        )

        # Insert booking
        booking_dict = booking.dict()
        await bookings_collection.insert_one(booking_dict)

        return {
            "message": "Booking confirmed successfully",
            "booking_id": booking.id,
            "ground_name": ground["name"],
            "date": booking.date,
            "time_slot": booking.time_slot
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating booking: {e}")
        raise HTTPException(status_code=500, detail="Error creating booking")

# Admin authentication endpoints
@app.post("/api/admin/login")
async def admin_login(login_data: AdminLogin):
    """Admin login"""
    try:
        admin = await admins_collection.find_one({"username": login_data.username})
        if not admin or not verify_password(login_data.password, admin["password"]):
            raise HTTPException(status_code=401, detail="Invalid credentials")

        access_token = create_access_token(data={"sub": admin["username"]})
        return {"access_token": access_token, "token_type": "bearer"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during admin login: {e}")
        raise HTTPException(status_code=500, detail="Login error")

# Protected admin endpoints
@app.get("/api/admin/bookings")
async def get_admin_bookings(admin = Depends(get_current_admin)):
    """Get all bookings for admin"""
    try:
        bookings_cursor = bookings_collection.find({})
        bookings = []
        async for booking in bookings_cursor:
            # Get ground name
            ground = await grounds_collection.find_one({"id": booking["ground_id"]})
            booking["ground_name"] = ground["name"] if ground else "Unknown Ground"
            booking["id"] = booking.get("id", str(booking["_id"]))
            bookings.append(booking)
        return bookings
    except Exception as e:
        logger.error(f"Error fetching admin bookings: {e}")
        raise HTTPException(status_code=500, detail="Error fetching bookings")

@app.get("/api/admin/grounds")
async def get_admin_grounds(admin = Depends(get_current_admin)):
    """Get grounds owned by admin"""
    try:
        grounds_cursor = grounds_collection.find({"owner_id": admin["username"]})
        grounds = []
        async for ground in grounds_cursor:
            ground["id"] = ground.get("id", str(ground["_id"]))
            grounds.append(ground)
        return grounds
    except Exception as e:
        logger.error(f"Error fetching admin grounds: {e}")
        raise HTTPException(status_code=500, detail="Error fetching admin grounds")

@app.post("/api/admin/grounds")
async def create_ground(ground: Ground, admin = Depends(get_current_admin)):
    """Create a new ground"""
    try:
        ground.id = str(uuid.uuid4())
        ground.owner_id = admin["username"]
        ground_dict = ground.dict()
        await grounds_collection.insert_one(ground_dict)
        return {"message": "Ground created successfully", "ground_id": ground.id}
    except Exception as e:
        logger.error(f"Error creating ground: {e}")
        raise HTTPException(status_code=500, detail="Error creating ground")

@app.put("/api/admin/grounds/{ground_id}")
async def update_ground(ground_id: str, ground_update: Ground, admin = Depends(get_current_admin)):
    """Update a ground"""
    try:
        # Check if ground belongs to admin
        existing_ground = await grounds_collection.find_one({
            "id": ground_id,
            "owner_id": admin["username"]
        })
        
        if not existing_ground:
            raise HTTPException(status_code=404, detail="Ground not found or not owned by you")

        ground_update.id = ground_id
        ground_update.owner_id = admin["username"]
        
        await grounds_collection.update_one(
            {"id": ground_id},
            {"$set": ground_update.dict()}
        )
        
        return {"message": "Ground updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating ground: {e}")
        raise HTTPException(status_code=500, detail="Error updating ground")

@app.delete("/api/admin/grounds/{ground_id}")
async def delete_ground(ground_id: str, admin = Depends(get_current_admin)):
    """Delete a ground"""
    try:
        # Check if ground belongs to admin
        existing_ground = await grounds_collection.find_one({
            "id": ground_id,
            "owner_id": admin["username"] 
        })
        
        if not existing_ground:
            raise HTTPException(status_code=404, detail="Ground not found or not owned by you")

        await grounds_collection.delete_one({"id": ground_id})
        # Also delete related bookings
        await bookings_collection.delete_many({"ground_id": ground_id})
        
        return {"message": "Ground deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting ground: {e}")
        raise HTTPException(status_code=500, detail="Error deleting ground")

@app.get("/")
async def root():
    return {"message": "Futsal Booking API is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)