from app.auth.hashing import hash_password, verify_password

password = "Varun@123"

hashed_password = hash_password(password)

print(f"Original Password : {password}")
print(f"Hashed Password   : {hashed_password}")

print("\nVerification:")
print(verify_password(password, hashed_password))