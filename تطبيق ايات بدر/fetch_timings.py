import requests
import json

def get_timings(read_id, surah_id):
    url = f"https://www.mp3quran.net/api/v3/ayat_timing?surah={surah_id}&read={read_id}"
    try:
        response = requests.get(url)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        return {"error": str(e)}

# Bader Al-Turki ID is 254
# Let's test with Surah Al-Fatiha (1)
data = get_timings(254, 1)
print(json.dumps(data, indent=2))
