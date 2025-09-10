import os
import google.generativeai as genai
from google.generativeai.types import GenerationConfig
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import base64
from typing import Optional
from openai import AsyncOpenAI

load_dotenv()

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class GenerationRequest(BaseModel):
    prompt: str
    model: str
    gemini_api_key: Optional[str] = None
    siliconflow_api_key: Optional[str] = None

@app.get("/")
def read_root():
    return {"Hello": "World"}

async def generate_with_gemini(prompt: str, api_key: str):
    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-1.5-flash')
        response = await model.generate_content_async(
            f"Generate a photorealistic image of: {prompt}",
            generation_config=GenerationConfig(candidate_count=4)
        )
        image_urls = []
        for candidate in response.candidates:
            if candidate.content and candidate.content.parts:
                image_parts = [p for p in candidate.content.parts if p.inline_data]
                if image_parts:
                    part = image_parts[0]
                    image_data = part.inline_data.data
                    mime_type = part.inline_data.mime_type
                    base64_image = base64.b64encode(image_data).decode('utf-8')
                    data_uri = f"data:{mime_type};base64,{base64_image}"
                    image_urls.append(data_uri)
        return image_urls
    except Exception as e:
        error_message = str(e)
        print(f"ERROR: Gemini API error: {error_message}")
        if "API_KEY_INVALID" in error_message:
            raise HTTPException(status_code=401, detail="The provided Gemini API Key is invalid.")
        if "location is not supported" in error_message:
            raise HTTPException(status_code=400, detail="User location is not supported for the Gemini API.")
        raise HTTPException(status_code=500, detail=f"Error with Gemini API: {e}")

async def generate_with_siliconflow(prompt: str, api_key: str):
    try:
        client = AsyncOpenAI(api_key=api_key, base_url="https://api.siliconflow.cn/v1")
        response = await client.images.generate(
            model="Kwai-Kolors/Kolors",
            prompt=prompt,
            n=4,
            response_format="b64_json"
        )
        # Directly return the raw response for debugging
        return response.model_dump()
    except Exception as e:
        print(f"ERROR: Silicon Flow API error: {e}")
        # Attempt to parse a more specific error from the exception if possible
        if hasattr(e, 'response') and hasattr(e.response, 'json'):
            error_detail = e.response.json()
            raise HTTPException(status_code=e.response.status_code, detail=error_detail)
        raise HTTPException(status_code=500, detail=f"An error occurred with the Silicon Flow API: {str(e)}")

@app.post("/api/generate")
async def generate_image(request: GenerationRequest):
    image_urls = []
    try:
        if request.model == 'gemini':
            if not request.gemini_api_key:
                raise HTTPException(status_code=400, detail="Gemini API key is required.")
            image_urls = await generate_with_gemini(request.prompt, request.gemini_api_key)
        elif request.model == 'siliconflow':
            if not request.siliconflow_api_key:
                raise HTTPException(status_code=400, detail="Silicon Flow API key is required.")
            image_urls = await generate_with_siliconflow(request.prompt, request.siliconflow_api_key)
        else:
            raise HTTPException(status_code=400, detail="Invalid model selected.")

        # Fill with placeholders if generation returns fewer than 4 images
        while len(image_urls) < 4:
            image_urls.append(f"https://via.placeholder.com/512/000000/FFFFFF?text=Failed")

        return {"image_urls": image_urls}

    except HTTPException as e:
        # Re-raise HTTPExceptions to be sent to the client
        raise e
    except Exception as e:
        # Catch any other unexpected errors
        print(f"Error during image generation: {e}")
        raise HTTPException(status_code=500, detail="An unexpected error occurred during image generation.")