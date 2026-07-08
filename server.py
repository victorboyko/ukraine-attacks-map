import http.server
import socketserver
import urllib.request
import xml.etree.ElementTree as ET
import re
import json
import os
import email.utils
from datetime import datetime, timezone

PORT = 8080
DIRECTORY = "public"

# Word-to-number dictionary for extracting casualties from text
WORD_TO_NUM = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
    'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
    'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14,
    'fifteen': 15, 'sixteen': 16, 'seventeen': 17, 'eighteen': 18,
    'nineteen': 19, 'twenty': 20, 'a': 1, 'an': 1, 'another': 1
}

# Coordinate mapping for major Ukrainian regions and cities
# Includes lat/lon coordinates to plot markers on the map
UKRAINE_LOCATIONS = {
    # Key Cities / Oblasts
    'Kyiv': (50.4501, 30.5234),
    'Kyiv Oblast': (50.4501, 30.5234),
    'Kharkiv': (49.9935, 36.2304),
    'Kharkiv Oblast': (49.9935, 36.2304),
    'Odesa': (46.4825, 30.7233),
    'Odesa Oblast': (46.4825, 30.7233),
    'Dnipro': (48.4647, 35.0462),
    'Dnipropetrovsk': (48.4647, 35.0462),
    'Dnipropetrovsk Oblast': (48.4647, 35.0462),
    'Kryvyi Rih': (47.9105, 33.3918),
    'Nikopol': (47.5675, 34.3983),
    'Zaporizhzhia': (47.8388, 35.1396),
    'Zaporizhzhia Oblast': (47.8388, 35.1396),
    'Kherson': (46.6354, 32.6169),
    'Kherson Oblast': (46.6354, 32.6169),
    'Mykolaiv': (46.9750, 31.9946),
    'Mykolaiv Oblast': (46.9750, 31.9946),
    'Ochakiv': (46.6186, 31.5478),
    'Sumy': (50.9077, 34.7981),
    'Sumy Oblast': (50.9077, 34.7981),
    'Chernihiv': (51.4982, 31.2893),
    'Chernihiv Oblast': (51.4982, 31.2893),
    'Poltava': (49.5883, 34.5514),
    'Poltava Oblast': (49.5883, 34.5514),
    'Kremenchuk': (49.0630, 33.4113),
    'Lviv': (49.8397, 24.0297),
    'Lviv Oblast': (49.8397, 24.0297),
    'Donetsk': (48.0159, 37.8028),
    'Donetsk Oblast': (48.0159, 37.8028),
    'Kramatorsk': (48.7209, 37.5556),
    'Pokrovsk': (48.2827, 37.1812),
    'Sloviansk': (48.8524, 37.6084),
    'Luhansk': (48.5740, 39.3078),
    'Luhansk Oblast': (48.5740, 39.3078),
    'Kupiansk': (49.7114, 37.6169),
    'Chuhuiv': (49.8356, 36.6863),
    'Vinnytsia': (49.2331, 28.4682),
    'Vinnytsia Oblast': (49.2331, 28.4682),
    'Zhytomyr': (50.2547, 28.6587),
    'Zhytomyr Oblast': (50.2547, 28.6587),
    'Kirovohrad': (48.5079, 32.2623),
    'Kirovohrad Oblast': (48.5079, 32.2623),
    'Kropyvnytskyi': (48.5079, 32.2623),
    'Khmelnytskyi': (49.4230, 26.9871),
    'Khmelnytskyi Oblast': (49.4230, 26.9871),
    'Ternopil': (49.5535, 25.5948),
    'Ternopil Oblast': (49.5535, 25.5948),
    'Rivne': (50.6199, 26.2516),
    'Rivne Oblast': (50.6199, 26.2516),
    'Volyn': (50.7472, 25.3254),
    'Volyn Oblast': (50.7472, 25.3254),
    'Lutsk': (50.7472, 25.3254),
    'Zakarpattia': (48.6208, 22.2879),
    'Zakarpattia Oblast': (48.6208, 22.2879),
    'Uzhhorod': (48.6208, 22.2879),
    'Ivano-Frankivsk': (48.9215, 24.7097),
    'Ivano-Frankivsk Oblast': (48.9215, 24.7097),
    'Cherkasy': (49.4444, 32.0598),
    'Cherkasy Oblast': (49.4444, 32.0598),
    'Uman': (48.7487, 30.2215),
    'Chernivtsi': (48.2917, 25.9352),
    'Chernivtsi Oblast': (48.2917, 25.9352),
    'Snihurivka': (47.0694, 32.8094),
    'Beryslav': (46.8407, 33.4267),
    'Vovchansk': (50.2911, 36.9369),
    'Marganets': (47.6625, 34.6297),
}

def parse_number(text):
    text = text.lower().strip()
    if text.isdigit():
        return int(text)
    return WORD_TO_NUM.get(text, 0)

def extract_casualties(title, desc=""):
    combined = (title + " " + desc).lower()
    
    killed = 0
    injured = 0
    
    # Common patterns for killed/deceased
    killed_patterns = [
        r'(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:people|person|civilian|civilians|child|children|woman|women|man|men)?\s*(?:killed|dead|died|deaths|fatalities)',
        r'(?:kills|killed)\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten)',
        r'death toll rises to\s*(\d+)'
    ]
    
    # Common patterns for injured/wounded
    injured_patterns = [
        r'(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:people|person|civilian|civilians|child|children|woman|women|man|men)?\s*(?:injured|wounded|hospitalised|hospitalized)',
        r'(?:injures|injured|wounds|wounded)\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten)'
    ]
    
    for pattern in killed_patterns:
        match = re.search(pattern, combined)
        if match:
            num = parse_number(match.group(1))
            if num > 0:
                killed = max(killed, num)
                
    for pattern in injured_patterns:
        match = re.search(pattern, combined)
        if match:
            num = parse_number(match.group(1))
            if num > 0:
                injured = max(injured, num)
                
    return killed, injured

def extract_location(title, desc=""):
    combined = title + " " + desc
    
    found_locs = []
    for loc, coords in UKRAINE_LOCATIONS.items():
        if re.search(r'\b' + re.escape(loc) + r'\b', combined, re.IGNORECASE):
            found_locs.append((loc, coords))
            
    if found_locs:
        # Sort by length of the location string descending so that we match specific cities first
        # e.g., "Kryvyi Rih" preferred over just "Rih" (if applicable) or "Kyiv Oblast" over "Kyiv"
        found_locs.sort(key=lambda x: len(x[0]), reverse=True)
        return found_locs[0][0], found_locs[0][1]
    return None, None

def get_live_attacks():
    url = "https://www.pravda.com.ua/eng/rss/"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    )
    
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
    except Exception as e:
        print(f"Error fetching live feed: {e}")
        return []

    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        print(f"XML parsing error: {e}")
        return []

    channel = root.find('channel')
    if channel is None:
        return []

    attacks = []
    now = datetime.now(timezone.utc)
    id_counter = 1

    # Filter keywords to verify if an article is about an attack/strike
    attack_keywords = [
        'attack', 'strike', 'shelling', 'shell', 'missile', 'drone', 'bomb', 'blast',
        'explosion', 'hit', 'fire', 'destroys', 'damage', 'killed', 'injured', 'wounded',
        'dead', 'died', 'death', 'casualty', 'casualties', 'shahed', 'iskander', 's-300',
        's-400', 'glide bomb', 'artillery'
    ]

    for item in channel.findall('item'):
        title = item.find('title')
        title_text = title.text if title is not None else ""
        
        link = item.find('link')
        link_text = link.text if link is not None else ""
        
        pubDate = item.find('pubDate')
        pubDate_text = pubDate.text if pubDate is not None else ""
        
        description = item.find('description')
        desc_text = description.text if description is not None else ""
        if desc_text:
            # Strip HTML tags from description if any
            desc_text = re.sub('<[^<]+?>', '', desc_text)
        
        # Check if the news item is related to a military attack or strike
        is_attack = any(k in title_text.lower() or k in desc_text.lower() for k in attack_keywords)
        if not is_attack:
            continue

        # Parse date and filter for last 24 hours
        dt = None
        if pubDate_text:
            try:
                dt_tuple = email.utils.parsedate_tz(pubDate_text)
                if dt_tuple:
                    dt = datetime.fromtimestamp(email.utils.mktime_tz(dt_tuple), timezone.utc)
            except Exception:
                pass

        hours_ago = None
        if dt:
            hours_ago = (now - dt).total_seconds() / 3600
        
        # Only include items from the last 24 hours
        if hours_ago is None or hours_ago > 24:
            continue

        location, coords = extract_location(title_text, desc_text)
        if not location:
            # If it's a general strike without specific matched city, we default to Ukraine (Kiev or center)
            # but let's skip for map clarity or put it in Kyiv with a note.
            # Skipping keeps the map clean and accurate to the requested places.
            continue

        killed, injured = extract_casualties(title_text, desc_text)

        attacks.append({
            'id': f"live-{id_counter}",
            'title': title_text,
            'description': desc_text or title_text,
            'link': link_text,
            'pubDate': pubDate_text,
            'hours_ago': round(hours_ago, 1),
            'location': location,
            'lat': coords[0],
            'lng': coords[1],
            'killed': killed,
            'injured': injured
        })
        id_counter += 1

    return attacks

class AttackTrackerHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/attacks':
            try:
                attacks_data = get_live_attacks()
                response_json = json.dumps({
                    'status': 'success',
                    'count': len(attacks_data),
                    'attacks': attacks_data
                }).encode('utf-8')
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Length', str(len(response_json)))
                self.end_headers()
                self.wfile.write(response_json)
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                err_resp = json.dumps({'status': 'error', 'message': str(e)}).encode('utf-8')
                self.wfile.write(err_resp)
            return

        # Map root to index.html
        if self.path == '/':
            self.path = '/index.html'

        # Force serving files from the public subdirectory
        # Resolve the relative path and check if it's within the public folder
        clean_path = self.path.lstrip('/')
        file_path = os.path.join(DIRECTORY, clean_path)
        
        if os.path.exists(file_path) and os.path.isfile(file_path):
            self.send_response(200)
            
            # Simple content type resolution
            if file_path.endswith('.html'):
                self.send_header('Content-Type', 'text/html; charset=utf-8')
            elif file_path.endswith('.css'):
                self.send_header('Content-Type', 'text/css; charset=utf-8')
            elif file_path.endswith('.js'):
                self.send_header('Content-Type', 'application/javascript; charset=utf-8')
            elif file_path.endswith('.png'):
                self.send_header('Content-Type', 'image/png')
            
            self.end_headers()
            with open(file_path, 'rb') as fh:
                self.wfile.write(fh.read())
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"404 Not Found")

def main():
    # Make sure public directory exists
    os.makedirs(DIRECTORY, exist_ok=True)
    
    # Run the server
    handler = AttackTrackerHandler
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        print(f"Ukraine Attack Tracker Map running at http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")

if __name__ == '__main__':
    main()
