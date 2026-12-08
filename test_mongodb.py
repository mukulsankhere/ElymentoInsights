
from backend.database import db, test_connection

test_connection()

# Insert a test document
result = db["connection_test"].insert_one({
    "message": "ElymentoInsights connected to MongoDB Atlas",
    "status": "success"
})

print("Inserted document ID:", result.inserted_id)

# Read the document back
document = db["connection_test"].find_one(
    {"_id": result.inserted_id}
)

print("Retrieved document:", document)
