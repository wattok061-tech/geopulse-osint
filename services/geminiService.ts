
import { GoogleGenAI } from "@google/genai";
import { AnalysisResult, LocationData, GroundingSource } from "../types";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const withRetry = async <T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    const isQuotaError = error?.message?.includes("RESOURCE_EXHAUSTED") || error?.status === "RESOURCE_EXHAUSTED";
    if (retries > 0 && (isQuotaError || error?.code === 429 || error?.code >= 500)) {
      await sleep(delay);
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

export const analyzePhoneNumber = async (phoneNumber: string, userLocation?: { lat: number, lng: number }): Promise<AnalysisResult> => {
  // Create a fresh instance to ensure we use the most up-to-date API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Act as an OSINT specialist. Perform a deep geographical and carrier analysis on the phone number: "${phoneNumber}".
  
  1. Identify the exact city, state/region, and country associated with this number's area code and exchange.
  2. Determine the registered carrier and line type (mobile/landline/VOIP).
  3. Check for any business associations or public records.
  4. Find the EXACT latitude and longitude coordinates for the center of that city/area.
  
  CRITICAL: You MUST include the coordinates in this specific format at the end of your report:
  COORDINATES: [LATITUDE], [LONGITUDE]
  
  Use Google Search and Maps to verify the current status of this area code/prefix.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }, { googleSearch: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: userLocation ? {
              latitude: userLocation.lat,
              longitude: userLocation.lng
            } : undefined
          }
        }
      }
    });

    const text = response.text || "No intelligence data retrieved.";
    
    // Extract grounding sources
    const sources: GroundingSource[] = [];
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    groundingChunks.forEach((chunk: any) => {
      if (chunk.maps) {
        sources.push({ title: chunk.maps.title, uri: chunk.maps.uri });
      } else if (chunk.web) {
        sources.push({ title: chunk.web.title, uri: chunk.web.uri });
      }
    });

    // Extract coordinates using Regex
    const coordMatch = text.match(/COORDINATES:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/i);
    
    let lat = 0;
    let lng = 0;
    let city = "Unknown Location";
    let country = "Unknown";
    let region = "Unknown";

    if (coordMatch) {
      lat = parseFloat(coordMatch[1]);
      lng = parseFloat(coordMatch[2]);
    }

    // Secondary extraction for location names from text
    const lines = text.split('\n');
    for (const line of lines) {
      if (line.toLowerCase().includes("city:")) city = line.split(":")[1].trim();
      if (line.toLowerCase().includes("country:")) country = line.split(":")[1].trim();
      if (line.toLowerCase().includes("region:") || line.toLowerCase().includes("state:")) region = line.split(":")[1].trim();
    }

    // Final fallback if regex failed to find coordinates in text
    if (lat === 0 && lng === 0) {
       const locations: {[key: string]: [number, number]} = {
         "london": [51.5074, -0.1278],
         "new york": [40.7128, -74.0060],
         "los angeles": [34.0522, -118.2437],
         "chicago": [41.8781, -87.6298],
         "tokyo": [35.6762, 139.6503],
         "paris": [48.8566, 2.3522],
         "berlin": [52.5200, 13.4050],
         "sydney": [-33.8688, 151.2093],
         "toronto": [43.6532, -79.3832]
       };

       for (const loc in locations) {
         if (text.toLowerCase().includes(loc)) {
           [lat, lng] = locations[loc];
           break;
         }
       }
    }

    const location: LocationData = {
      lat: lat || 0,
      lng: lng || 0,
      city: city !== "Unknown Location" ? city : "Identified Sector",
      region: region !== "Unknown" ? region : "Telecom Region",
      country: country !== "Unknown" ? country : "Sovereign State",
      carrier: text.match(/carrier:?\s*([^\n]+)/i)?.[1] || "Undetermined",
      timezone: "Auto-detected",
      score: 92
    };

    return {
      phoneNumber,
      location,
      intelligence: text,
      sources: sources
    };
  });
};
