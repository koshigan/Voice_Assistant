import speech_recognition as sr
from gtts import gTTS
from playsound import playsound
import os
from gpt4all import GPT4All

# Load model
model = GPT4All(r"C:\Users\ASUS\AppData\Local\nomic.ai\GPT4All\llama-3.2-3b-instruct-q4_0.gguf")

recognizer = sr.Recognizer()
recognizer.pause_threshold = 1.0  # Increased to allow brief pauses without cutting you off

print("🔥 Bilingual AI Assistant Started (Replies in English)... Say 'stop' to exit")

# Simple Tamil detection function
def is_tamil(text):
    tamil_words = ["tamil", "pesu", "enna", "unga", "irukku", "saptiya", "va", "po", "seri"]
    for word in tamil_words:
        if word in text.lower():
            return True
    return False

with model.chat_session():
    while True:
        try:
            with sr.Microphone() as source:
                print("\n🎤 Listening...")
                recognizer.adjust_for_ambient_noise(source, duration=0.5)
                # timeout=None waits indefinitely for you to start speaking
                # phrase_time_limit=15 allows you up to 15 seconds to finish your sentence
                audio = recognizer.listen(source, timeout=None, phrase_time_limit=15)

            text = recognizer.recognize_google(audio)
            print("🧑 You:", text)

            # Exit
            if "stop" in text.lower():
                tts = gTTS("Goodbye bro!", lang='en')
                tts.save("bye.mp3")
                playsound("bye.mp3")
                os.remove("bye.mp3")
                break

            # 🔥 LANGUAGE DETECTION
            if is_tamil(text):
                prompt = "The user spoke in Tanglish/Tamil. Reply in easy-to-understand simple English: " + text
                lang = 'en'
                print("🌐 Detected: Tamil (Replying in English for better understanding)")
            else:
                prompt = text
                lang = 'en'
                print("🌐 Detected: English")

            # AI response
            response = model.generate(prompt, max_tokens=60, temp=0.7)
            print("🤖 AI:", response)

            # 🔊 Speak in correct language
            tts = gTTS(response, lang=lang, slow=False)
            tts.save("response.mp3")

            playsound("response.mp3")
            os.remove("response.mp3")

        except Exception as e:
            print("⚠️ Error:", e)