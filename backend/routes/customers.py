
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from backend.database import db

router = APIRouter(prefix="/api/customers", tags=["Customers"])


class CustomerCreate(BaseModel):
    name: str
    email: EmailStr
    company: str | None = None


@router.post("/")
def create_customer(customer: CustomerCreate):
    customer_data = customer.model_dump()

    result = db["customers"].insert_one(customer_data)

    return {
        "message": "Customer created successfully",
        "id": str(result.inserted_id)
    }


@router.get("/")
def get_customers():
    customers = list(
        db["customers"].find({}, {"_id": 0})
    )

    return customers
