from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

app = FastAPI()

# Enable CORS for the frontend app (running on localhost or phone)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("GROQ_API_KEY")
if api_key:
    client = Groq(api_key=api_key)
    print("Groq Client initialized successfully via .env.")
else:
    print("WARNING: GROQ_API_KEY not found in .env")
    client = None

# Simple Tamil detection function
def is_tamil(text):
    tamil_words = ["tamil", "pesu", "enna", "unga", "irukku", "saptiya", "va", "po", "seri", "vanakkam", "nalla", "epdi"]
    for word in tamil_words:
        if word in text.lower():
            return True
    return False

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str
    detected_language: str

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    if not client:
        raise HTTPException(status_code=500, detail="Groq Client is not loaded. Check your API key.")
        
    text = request.message
    
    # Language detection logic stringing to system prompts
    if is_tamil(text):
        system_prompt = "You are a helpful, very concise AI assistant named Hina. The user will speak in Tanglish/Tamil. Reply in easy-to-understand simple English. Keep your answer under 2 sentences."
        lang_detected = 'tamil'
    else:
        system_prompt = "You are a helpful, very concise AI assistant named Hina. Keep your answer under 2 sentences."
        lang_detected = 'english'
        
    try:
        # Generate AI response using Groq Cloud API
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": text}
            ],
            model="llama-3.1-8b-instant",
            temperature=0.7,
            max_tokens=100
        )
        
        response = chat_completion.choices[0].message.content
            
        print(f"User: {text}")
        print(f"AI: {response.strip()}")
        
        return ChatResponse(reply=response.strip(), detected_language=lang_detected)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    # Host 0.0.0.0 is crucial so your phone can reach this backend
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
