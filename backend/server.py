from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
import pandas as pd
from io import BytesIO
import traceback

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Bay Status Options
BAY_STATUS_OPTIONS = ["OK", "Bon", "Inconnu", "Mauvais état", "À refaire"]

# Define Models
class Photo(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    base64: str
    caption: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CustomField(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    value: str

class Site(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code_etablissement: str
    enseigne: str
    adresse: str
    ville: Optional[str] = None
    code_postal: Optional[str] = None
    pays: str = "France"
    etat_baie: str = "Inconnu"  # OK, Bon, Inconnu, Mauvais état, À refaire
    # New contextual fields
    code_correspondant: Optional[str] = None  # Code du correspondant info (ex: ARI)
    donnees_telephonie: Optional[str] = None  # Données de téléphonie
    centre_cout: Optional[str] = None  # Centre de coût
    # Dynamic custom fields
    custom_fields: List[CustomField] = []
    notes: Optional[str] = None
    photos: List[Photo] = []
    derniere_visite: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class SiteCreate(BaseModel):
    code_etablissement: str
    enseigne: str
    adresse: str
    ville: Optional[str] = None
    code_postal: Optional[str] = None
    pays: str = "France"
    etat_baie: str = "Inconnu"
    code_correspondant: Optional[str] = None
    donnees_telephonie: Optional[str] = None
    centre_cout: Optional[str] = None
    notes: Optional[str] = None

class SiteUpdate(BaseModel):
    code_etablissement: Optional[str] = None
    enseigne: Optional[str] = None
    adresse: Optional[str] = None
    ville: Optional[str] = None
    code_postal: Optional[str] = None
    pays: Optional[str] = None
    etat_baie: Optional[str] = None
    code_correspondant: Optional[str] = None
    donnees_telephonie: Optional[str] = None
    centre_cout: Optional[str] = None
    notes: Optional[str] = None
    derniere_visite: Optional[datetime] = None

class CustomFieldAdd(BaseModel):
    name: str
    value: str

class CustomFieldUpdate(BaseModel):
    name: Optional[str] = None
    value: Optional[str] = None

class PhotoAdd(BaseModel):
    base64: str
    caption: Optional[str] = None

class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Site Management API", "version": "1.0"}

@api_router.get("/bay-status-options")
async def get_bay_status_options():
    """Get available bay status options"""
    return {"options": BAY_STATUS_OPTIONS}

# Sites CRUD
@api_router.post("/sites", response_model=Site)
async def create_site(site_input: SiteCreate):
    """Create a new site"""
    site_dict = site_input.model_dump()
    site_obj = Site(**site_dict)
    await db.sites.insert_one(site_obj.model_dump())
    return site_obj

@api_router.get("/sites", response_model=List[Site])
async def get_sites():
    """Get all sites"""
    sites = await db.sites.find().sort("updated_at", -1).to_list(1000)
    return [Site(**site) for site in sites]

@api_router.get("/sites/{site_id}", response_model=Site)
async def get_site(site_id: str):
    """Get a specific site by ID"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    return Site(**site)

@api_router.put("/sites/{site_id}", response_model=Site)
async def update_site(site_id: str, site_update: SiteUpdate):
    """Update a site"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    update_data = {k: v for k, v in site_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    await db.sites.update_one({"id": site_id}, {"$set": update_data})
    updated_site = await db.sites.find_one({"id": site_id})
    return Site(**updated_site)

@api_router.delete("/sites/{site_id}")
async def delete_site(site_id: str):
    """Delete a site"""
    result = await db.sites.delete_one({"id": site_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Site not found")
    return {"message": "Site deleted successfully"}

# Photos
@api_router.post("/sites/{site_id}/photos", response_model=Site)
async def add_photo_to_site(site_id: str, photo_input: PhotoAdd):
    """Add a photo to a site"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    photo = Photo(base64=photo_input.base64, caption=photo_input.caption)
    
    await db.sites.update_one(
        {"id": site_id},
        {
            "$push": {"photos": photo.model_dump()},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    updated_site = await db.sites.find_one({"id": site_id})
    return Site(**updated_site)

@api_router.delete("/sites/{site_id}/photos/{photo_id}")
async def delete_photo_from_site(site_id: str, photo_id: str):
    """Delete a photo from a site"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    await db.sites.update_one(
        {"id": site_id},
        {
            "$pull": {"photos": {"id": photo_id}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": "Photo deleted successfully"}

# Mark site as visited
@api_router.post("/sites/{site_id}/visit", response_model=Site)
async def mark_site_visited(site_id: str):
    """Mark a site as visited (update derniere_visite)"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    await db.sites.update_one(
        {"id": site_id},
        {"$set": {
            "derniere_visite": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }}
    )
    
    updated_site = await db.sites.find_one({"id": site_id})
    return Site(**updated_site)

# Custom Fields Management
@api_router.post("/sites/{site_id}/custom-fields", response_model=Site)
async def add_custom_field(site_id: str, field_input: CustomFieldAdd):
    """Add a custom field to a site"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    custom_field = CustomField(name=field_input.name, value=field_input.value)
    
    await db.sites.update_one(
        {"id": site_id},
        {
            "$push": {"custom_fields": custom_field.model_dump()},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    updated_site = await db.sites.find_one({"id": site_id})
    return Site(**updated_site)

@api_router.put("/sites/{site_id}/custom-fields/{field_id}", response_model=Site)
async def update_custom_field(site_id: str, field_id: str, field_update: CustomFieldUpdate):
    """Update a custom field"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    # Build update query for the specific custom field
    update_fields = {}
    if field_update.name is not None:
        update_fields["custom_fields.$.name"] = field_update.name
    if field_update.value is not None:
        update_fields["custom_fields.$.value"] = field_update.value
    
    if update_fields:
        update_fields["updated_at"] = datetime.utcnow()
        await db.sites.update_one(
            {"id": site_id, "custom_fields.id": field_id},
            {"$set": update_fields}
        )
    
    updated_site = await db.sites.find_one({"id": site_id})
    return Site(**updated_site)

@api_router.delete("/sites/{site_id}/custom-fields/{field_id}")
async def delete_custom_field(site_id: str, field_id: str):
    """Delete a custom field from a site"""
    site = await db.sites.find_one({"id": site_id})
    if not site:
        raise HTTPException(status_code=404, detail="Site not found")
    
    await db.sites.update_one(
        {"id": site_id},
        {
            "$pull": {"custom_fields": {"id": field_id}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": "Custom field deleted successfully"}

# Search sites
@api_router.get("/sites/search/{query}", response_model=List[Site])
async def search_sites(query: str):
    """Search sites by code, enseigne, or address"""
    search_filter = {
        "$or": [
            {"code_etablissement": {"$regex": query, "$options": "i"}},
            {"enseigne": {"$regex": query, "$options": "i"}},
            {"adresse": {"$regex": query, "$options": "i"}},
            {"ville": {"$regex": query, "$options": "i"}}
        ]
    }
    sites = await db.sites.find(search_filter).sort("updated_at", -1).to_list(100)
    return [Site(**site) for site in sites]

# Status check endpoints (kept from original)
@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

from fastapi.responses import StreamingResponse

@api_router.get("/export/excel")
async def export_excel():
    """Export all sites to an Excel file"""
    try:
        # Fetch all sites
        sites = await db.sites.find().sort("enseigne", 1).to_list(10000)
        
        if not sites:
            raise HTTPException(status_code=404, detail="No sites to export")
        
        # Collect all custom field names across all sites
        all_custom_field_names = set()
        for site in sites:
            for cf in site.get("custom_fields", []):
                all_custom_field_names.add(cf.get("name", ""))
        all_custom_field_names = sorted([n for n in all_custom_field_names if n])
        
        # Build rows
        rows = []
        for site in sites:
            row = {
                "Code Ets": site.get("code_etablissement", ""),
                "Enseigne": site.get("enseigne", ""),
                "Adresse": site.get("adresse", ""),
                "Ville": site.get("ville", "") or "",
                "Code Postal": site.get("code_postal", "") or "",
                "Pays": site.get("pays", "") or "",
                "État Baie": site.get("etat_baie", "") or "",
                "Code Correspondant (CI)": site.get("code_correspondant", "") or "",
                "Données Téléphonie": site.get("donnees_telephonie", "") or "",
                "Centre de Coût": site.get("centre_cout", "") or "",
                "Notes": site.get("notes", "") or "",
                "Nombre de Photos": len(site.get("photos", [])),
                "Dernière Visite": site.get("derniere_visite").strftime("%d/%m/%Y %H:%M") if site.get("derniere_visite") else "",
                "Créé le": site.get("created_at").strftime("%d/%m/%Y %H:%M") if site.get("created_at") else "",
                "Modifié le": site.get("updated_at").strftime("%d/%m/%Y %H:%M") if site.get("updated_at") else "",
            }
            
            # Add custom fields as separate columns
            site_custom_fields = {cf.get("name", ""): cf.get("value", "") for cf in site.get("custom_fields", [])}
            for cf_name in all_custom_field_names:
                row[cf_name] = site_custom_fields.get(cf_name, "")
            
            rows.append(row)
        
        # Create DataFrame
        df = pd.DataFrame(rows)
        
        # Write to Excel in memory
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='Sites', index=False)
            
            # Auto-size columns
            worksheet = writer.sheets['Sites']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if cell.value:
                            cell_length = len(str(cell.value))
                            if cell_length > max_length:
                                max_length = cell_length
                    except:
                        pass
                adjusted_width = min(max_length + 2, 50)  # Cap at 50
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        # Generate filename with timestamp
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        filename = f"sites_export_{timestamp}.xlsx"
        
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Export error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Export error: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
