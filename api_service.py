import requests
import math

# Use a user agent to respect Nominatim's usage policy
HEADERS = {'User-Agent': 'DisasterReliefApp/1.0'}

def get_lat_lon(location_name):
    """
    Geocoding using Nominatim API.
    Returns (lat, lon) tuple or None if not found.
    """
    try:
        url = f"https://nominatim.openstreetmap.org/search?q={location_name}&format=json&limit=1"
        response = requests.get(url, headers=HEADERS, timeout=5)
        if response.status_code == 200:
            data = response.json()
            if data:
                return float(data[0]['lat']), float(data[0]['lon'])
    except Exception as e:
        print(f"Error geocoding {location_name}: {e}")
    return None

def calculate_euclidean_distance(coord1, coord2):
    """
    Fallback approximate distance in km using Haversine formula-like estimation
    or simple Euclidean on lat/lon (sufficient for fallback).
    Using Haversine for better accuracy.
    """
    R = 6371  # Earth radius in km
    lat1, lon1 = map(math.radians, coord1)
    lat2, lon2 = map(math.radians, coord2)
    
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    return R * c

def get_road_distance(coord1, coord2):
    """
    Get driving distance using OSRM API.
    coord: (lat, lon)
    Returns distance in km.
    """
    try:
        # OSRM takes lon,lat
        url = f"http://router.project-osrm.org/route/v1/driving/{coord1[1]},{coord1[0]};{coord2[1]},{coord2[0]}?overview=false"
        response = requests.get(url, timeout=5)
        if response.status_code == 200:
            data = response.json()
            if data.get("routes"):
                # OSRM returns distance in meters
                return data["routes"][0]["distance"] / 1000.0
    except Exception as e:
        print(f"OSRM Error: {e}")
    
    print("Falling back to Euclidean distance")
    return calculate_euclidean_distance(coord1, coord2)
